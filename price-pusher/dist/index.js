#!/usr/bin/env node
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PythPricePusher = void 0;
const config_1 = require("./config");
const logger_1 = require("./logger");
const hermes_1 = require("./hermes");
const pyth_1 = require("./pyth");
class PythPricePusher {
    config = (0, config_1.loadConfig)();
    logger = new logger_1.Logger(this.config.logLevel);
    hermesClient = new hermes_1.HermesClient(this.config.hermesUrl, this.logger);
    pythUpdater = new pyth_1.PythUpdater(this.config, this.logger);
    isRunning = false;
    updateCount = 0;
    successCount = 0;
    errorCount = 0;
    startTime = Date.now();
    constructor() {
        // Handle graceful shutdown
        process.on('SIGINT', this.shutdown.bind(this));
        process.on('SIGTERM', this.shutdown.bind(this));
        process.on('uncaughtException', (error) => {
            this.logger.error('Uncaught exception', { error: error.message, stack: error.stack });
            this.shutdown();
        });
    }
    async start() {
        this.logger.info('🚀 Starting Pyth Price Pusher Bot');
        this.logger.info('==================================');
        // Display configuration
        this.logger.info('Configuration:', {
            network: 'Base Sepolia',
            pythContract: this.config.pythContract,
            hermesUrl: this.config.hermesUrl,
            priceFeeds: this.config.priceIds.length,
            updateInterval: `${this.config.intervalMs / 1000}s`,
            gasLimit: this.config.gasLimit,
            maxFeePerGas: `${this.config.maxFeePerGasGwei} gwei`
        });
        // Test connections
        this.logger.info('🔧 Running connection tests...');
        const [hermesOk, pythOk] = await Promise.all([
            this.hermesClient.testConnection(),
            this.pythUpdater.testConnection()
        ]);
        if (!hermesOk || !pythOk) {
            this.logger.error('❌ Connection tests failed. Exiting...');
            process.exit(1);
        }
        // Display wallet info
        const walletInfo = await this.pythUpdater.getWalletInfo();
        this.logger.info('💼 Wallet Info:', {
            address: walletInfo.address,
            balance: `${walletInfo.balance} ETH`,
            chainId: walletInfo.chainId.toString()
        });
        if (parseFloat(walletInfo.balance) < 0.001) {
            this.logger.warn('⚠️  Low wallet balance! Consider funding with Base Sepolia ETH');
        }
        // Start the update loop
        this.isRunning = true;
        this.logger.success('✅ All systems ready. Starting price update loop...');
        this.logger.info('==================================================');
        // Run first update immediately
        await this.updatePrices();
        // Schedule subsequent updates
        const intervalId = setInterval(async () => {
            if (this.isRunning) {
                await this.updatePrices();
            }
        }, this.config.intervalMs);
        // Keep the process alive
        process.on('SIGINT', () => {
            clearInterval(intervalId);
            this.shutdown();
        });
    }
    async updatePrices() {
        this.updateCount++;
        try {
            this.logger.info(`🔄 Price Update #${this.updateCount} Starting...`);
            this.logger.info('==========================================');
            // Fetch latest price updates from Hermes
            const { updateData, priceInfo } = await this.hermesClient.fetchPriceUpdates(this.config.priceIds);
            // Submit updates to Pyth contract
            const result = await this.pythUpdater.updatePriceFeeds(updateData, priceInfo);
            if (result.success) {
                this.successCount++;
                this.logger.success(`✅ Update #${this.updateCount} completed successfully!`);
            }
            else {
                this.errorCount++;
                this.logger.error(`❌ Update #${this.updateCount} failed:`, { error: result.error });
            }
            // Log statistics
            const uptime = Date.now() - this.startTime;
            const successRate = this.updateCount > 0 ? (this.successCount / this.updateCount * 100).toFixed(1) : '0.0';
            this.logger.info('📊 Statistics:', {
                totalUpdates: this.updateCount,
                successful: this.successCount,
                failed: this.errorCount,
                successRate: `${successRate}%`,
                uptime: `${Math.floor(uptime / 60000)}m ${Math.floor((uptime % 60000) / 1000)}s`
            });
            this.logger.info(`⏰ Next update in ${this.config.intervalMs / 1000} seconds...`);
            this.logger.info('==========================================');
        }
        catch (error) {
            this.errorCount++;
            this.logger.error(`❌ Update #${this.updateCount} failed with unexpected error:`, {
                error: error instanceof Error ? error.message : String(error)
            });
        }
    }
    async shutdown() {
        this.logger.info('🛑 Shutting down Pyth Price Pusher...');
        this.isRunning = false;
        const uptime = Date.now() - this.startTime;
        const successRate = this.updateCount > 0 ? (this.successCount / this.updateCount * 100).toFixed(1) : '0.0';
        this.logger.info('📊 Final Statistics:', {
            totalUpdates: this.updateCount,
            successful: this.successCount,
            failed: this.errorCount,
            successRate: `${successRate}%`,
            uptime: `${Math.floor(uptime / 60000)}m ${Math.floor((uptime % 60000) / 1000)}s`
        });
        this.logger.info('👋 Goodbye!');
        process.exit(0);
    }
}
exports.PythPricePusher = PythPricePusher;
// Start the bot if this file is run directly
if (require.main === module) {
    const bot = new PythPricePusher();
    bot.start().catch((error) => {
        console.error('Failed to start Pyth Price Pusher:', error);
        process.exit(1);
    });
}
