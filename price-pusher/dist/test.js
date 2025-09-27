#!/usr/bin/env node
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const config_1 = require("./config");
const logger_1 = require("./logger");
const hermes_1 = require("./hermes");
const pyth_1 = require("./pyth");
async function runTest() {
    const config = (0, config_1.loadConfig)();
    const logger = new logger_1.Logger('debug');
    logger.info('🧪 Running Pyth Price Pusher Test');
    logger.info('==================================');
    try {
        // Initialize clients
        const hermesClient = new hermes_1.HermesClient(config.hermesUrl, logger);
        const pythUpdater = new pyth_1.PythUpdater(config, logger);
        // Test 1: Configuration
        logger.info('📋 Test 1: Configuration');
        logger.info('Loaded configuration:', {
            priceIds: config.priceIds,
            intervalMs: config.intervalMs,
            pythContract: config.pythContract,
            hermesUrl: config.hermesUrl
        });
        // Test 2: Hermes Connection
        logger.info('🌐 Test 2: Hermes Connection');
        const hermesOk = await hermesClient.testConnection();
        if (!hermesOk)
            throw new Error('Hermes connection failed');
        // Test 3: Blockchain Connection
        logger.info('⛓️  Test 3: Blockchain Connection');
        const pythOk = await pythUpdater.testConnection();
        if (!pythOk)
            throw new Error('Blockchain connection failed');
        // Test 4: Wallet Info
        logger.info('💼 Test 4: Wallet Info');
        const walletInfo = await pythUpdater.getWalletInfo();
        logger.info('Wallet details:', {
            address: walletInfo.address,
            balance: walletInfo.balance,
            chainId: walletInfo.chainId.toString()
        });
        // Test 5: Fetch Price Data
        logger.info('💰 Test 5: Fetch Price Data');
        const { updateData, priceInfo } = await hermesClient.fetchPriceUpdates(config.priceIds);
        logger.info('Price data fetched:', {
            updateDataCount: updateData.length,
            prices: priceInfo.map(p => ({ symbol: p.symbol, price: p.price }))
        });
        // Test 6: Single Price Update (optional - costs gas)
        logger.info('🚀 Test 6: Price Update (Optional)');
        logger.warn('Skipping actual price update to save gas. Remove this check to test updates.');
        // Uncomment to test actual price update:
        // const result = await pythUpdater.updatePriceFeeds(updateData, priceInfo);
        // logger.info('Update result:', result);
        logger.success('✅ All tests passed!');
        logger.info('🎉 Pyth Price Pusher is ready to run');
    }
    catch (error) {
        logger.error('❌ Test failed:', {
            error: error instanceof Error ? error.message : String(error)
        });
        process.exit(1);
    }
}
if (require.main === module) {
    runTest();
}
