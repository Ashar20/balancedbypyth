#!/usr/bin/env node
import { SchedulerService } from "./scheduler";
import dotenv from "dotenv";
import path from "path";

// Load environment variables
dotenv.config();

const config = {
  rpcUrl: process.env.RPC_URL || "https://sepolia.unichain.org",
  privateKey: process.env.PRIVATE_KEY || "0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef",
  pythContract: process.env.PYTH_CONTRACT || "0x8D254a21C1e4b4b4b4b4b4b4b4b4b4b4b4b4b4b4b",
  hermesUrl: process.env.HERMES_URL || "https://hermes.pyth.network",
  pushIntervalSec: parseInt(process.env.PUSH_INTERVAL_SEC || "300"),
  port: parseInt(process.env.PORT || "4001"),
  feedsFile: path.join(__dirname, "../feeds.json")
};

async function main() {
  console.log("Starting Pyth Price Pusher Scheduler...");
  console.log("Configuration:", {
    ...config,
    privateKey: config.privateKey.substring(0, 10) + "...",
  });

  const scheduler = new SchedulerService(config);
  
  try {
    await scheduler.start();
    console.log("Scheduler started successfully!");
  } catch (error) {
    console.error("Failed to start scheduler:", error);
    process.exit(1);
  }
}

main().catch((error) => {
  console.error("Unhandled error:", error);
  process.exit(1);
});
