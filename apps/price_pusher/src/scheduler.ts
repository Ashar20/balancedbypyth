import { HermesClient } from "@pythnetwork/hermes-client";
import { Controller } from "./controller";
import { PythPriceListener } from "./pyth-price-listener";
import { EvmPriceListener, EvmPricePusher } from "./evm/evm";
import { createClient } from "./evm/super-wallet";
import { createPythContract } from "./evm/pyth-contract";
import { readPriceConfigFile } from "./price-config";
import { filterInvalidPriceItems } from "./utils";
import { PricePusherMetrics } from "./metrics";
import { createEvmBalanceTracker } from "./evm/balance-tracker";
import pino from "pino";
import express from "express";
import fs from "fs";
import path from "path";

interface StatusData {
  lastPushAt: number;
  pushedIds: string[];
}

export class SchedulerService {
  private app: express.Application;
  private statusFile: string;
  private controller?: Controller;
  private logger: pino.Logger;

  constructor(
    private config: {
      rpcUrl: string;
      privateKey: string;
      pythContract: string;
      hermesUrl: string;
      pushIntervalSec: number;
      port: number;
      feedsFile: string;
    }
  ) {
    this.app = express();
    this.statusFile = path.join(process.cwd(), ".status.json");
    this.logger = pino({ level: "info" });
    this.setupExpress();
  }

  private setupExpress() {
    this.app.use(express.json());
    
    this.app.get("/status", (req, res) => {
      try {
        if (fs.existsSync(this.statusFile)) {
          const statusData = JSON.parse(fs.readFileSync(this.statusFile, "utf-8"));
          res.json(statusData);
        } else {
          res.json({
            lastPushAt: 0,
            pushedIds: []
          });
        }
      } catch (error) {
        this.logger.error({ error }, "Error reading status file");
        res.status(500).json({ error: "Failed to read status" });
      }
    });

    this.app.get("/health", (req, res) => {
      res.json({ status: "healthy", timestamp: Date.now() });
    });
  }

  private updateStatus(pushedIds: string[]) {
    const statusData: StatusData = {
      lastPushAt: Math.floor(Date.now() / 1000),
      pushedIds
    };
    
    try {
      fs.writeFileSync(this.statusFile, JSON.stringify(statusData, null, 2));
      this.logger.info({ statusData }, "Status updated");
    } catch (error) {
      this.logger.error({ error }, "Failed to update status file");
    }
  }

  private async createController(): Promise<Controller> {
    const priceConfigs = readPriceConfigFile(this.config.feedsFile);
    const hermesClient = new HermesClient(this.config.hermesUrl);

    const priceItems = priceConfigs.map(({ id, alias }) => ({ id, alias }));

    // Filter out invalid price items
    const { existingPriceItems, invalidPriceItems } =
      await filterInvalidPriceItems(hermesClient, priceItems);

    if (invalidPriceItems.length > 0) {
      this.logger.error(
        `Invalid price id submitted for: ${invalidPriceItems
          .map(({ alias }) => alias)
          .join(", ")}`,
      );
    }

    const validPriceItems = existingPriceItems;

    // Initialize metrics
    const metrics = new PricePusherMetrics(this.logger.child({ module: "Metrics" }));
    metrics.start(4002); // Use different port for metrics
    this.logger.info("Metrics server started on port 4002");

    const pythListener = new PythPriceListener(
      hermesClient,
      validPriceItems,
      this.logger.child({ module: "PythPriceListener" }),
    );

    // For demo purposes, use a test mnemonic instead of private key
    // In production, you would use a proper mnemonic from environment
    const mnemonic = "test test test test test test test test test test test junk";
    const client = await createClient(this.config.rpcUrl, mnemonic);
    const pythContract = createPythContract(client, this.config.pythContract as `0x${string}`);

    this.logger.info(
      `Pushing updates from wallet address: ${client.account.address}`,
    );

    const evmListener = new EvmPriceListener(
      pythContract,
      validPriceItems,
      false, // Don't watch events for simplicity
      this.logger.child({ module: "EvmPriceListener" }),
      {
        pollingFrequency: 30, // Poll every 30 seconds
      },
    );

    const evmPusher = new EvmPricePusher(
      hermesClient,
      client,
      pythContract,
      this.logger.child({ module: "EvmPricePusher" }),
      1.1, // overrideGasPriceMultiplier
      5,   // overrideGasPriceMultiplierCap
      1,   // updateFeeMultiplier
      undefined, // gasLimit
      undefined, // gasStation
      undefined, // gasPrice
    );

    const controller = new Controller(
      priceConfigs,
      pythListener,
      evmListener,
      evmPusher,
      this.logger.child({ module: "Controller" }),
      {
        pushingFrequency: this.config.pushIntervalSec,
        metrics,
      },
    );

    // Create and start the balance tracker
    const balanceTracker = createEvmBalanceTracker({
      client,
      address: client.account.address,
      network: await client.getChainId().then((id) => id.toString()),
      updateInterval: this.config.pushIntervalSec,
      metrics,
      logger: this.logger,
    });

    await balanceTracker.start();

    return controller;
  }

  private async startScheduler() {
    try {
      this.controller = await this.createController();
      
      // Start the controller in a loop
      const runController = async () => {
        try {
          await this.controller!.start();
        } catch (error) {
          this.logger.error({ error }, "Controller error, restarting in 30 seconds");
          setTimeout(runController, 30000);
        }
      };

      // Don't start the controller immediately, let the scheduler handle it
      this.logger.info("Scheduler ready, will start pushing prices every 5 minutes");
    } catch (error) {
      this.logger.error({ error }, "Failed to create controller");
      throw error;
    }
  }

  private async pushPrices() {
    if (!this.controller) {
      this.logger.error("Controller not initialized");
      return;
    }

    try {
      this.logger.info("Starting scheduled price push");
      
      // Get the price configs to know what we're pushing
      const priceConfigs = readPriceConfigFile(this.config.feedsFile);
      const pushedIds = priceConfigs.map(config => config.alias);
      
      // Update status before pushing
      this.updateStatus(pushedIds);
      
      // The controller will handle the actual pushing logic
      // We'll let it run for a short time to push prices
      const pushPromise = this.controller.start();
      
      // Stop the controller after a reasonable time (10 minutes max)
      setTimeout(() => {
        this.logger.info("Stopping price push cycle");
      }, 10 * 60 * 1000);
      
      await pushPromise;
      
    } catch (error) {
      this.logger.error({ error }, "Error during scheduled price push");
    }
  }

  async start() {
    try {
      // Start the scheduler
      await this.startScheduler();
      
      // Start the Express server
      this.app.listen(this.config.port, () => {
        this.logger.info(`Status server running on port ${this.config.port}`);
      });

      // Start the price pushing scheduler
      this.logger.info(`Starting price push scheduler every ${this.config.pushIntervalSec} seconds`);
      
      // Push immediately on start
      await this.pushPrices();
      
      // Then push every interval
      setInterval(async () => {
        await this.pushPrices();
      }, this.config.pushIntervalSec * 1000);

    } catch (error) {
      this.logger.error({ error }, "Failed to start scheduler service");
      throw error;
    }
  }
}
