#!/usr/bin/env node

import { loadConfig } from './config';
import { Logger } from './logger';
import { HermesClient } from './hermes';
import { PythUpdater } from './pyth';

async function runSingleUpdate(): Promise<void> {
  const config = loadConfig();
  const logger = new Logger('info');
  
  logger.info('🚀 Running Single Pyth Price Update');
  logger.info('===================================');

  try {
    // Initialize clients
    const hermesClient = new HermesClient(config.hermesUrl, logger);
    const pythUpdater = new PythUpdater(config, logger);

    // Fetch latest price updates
    const { updateData, priceInfo } = await hermesClient.fetchPriceUpdates(config.priceIds);
    
    // Display prices before update
    logger.info('📊 Current Prices:');
    for (const price of priceInfo) {
      logger.info(`💰 ${price.symbol}: $${price.price.toFixed(6)} ±$${price.confidence.toFixed(6)}`);
    }

    // Submit update
    logger.info('🔄 Submitting price update to Pyth Oracle...');
    const result = await pythUpdater.updatePriceFeeds(updateData, priceInfo);

    if (result.success) {
      logger.success('✅ Single price update completed successfully!');
      logger.info('📋 Update Summary:', {
        txHash: result.txHash,
        gasUsed: result.gasUsed?.toString(),
        pricesUpdated: result.pricesUpdated,
        timestamp: new Date(result.timestamp).toISOString()
      });
    } else {
      logger.error('❌ Price update failed:', { error: result.error });
    }

  } catch (error) {
    logger.error('❌ Single update failed:', { 
      error: error instanceof Error ? error.message : String(error) 
    });
    process.exit(1);
  }
}

if (require.main === module) {
  runSingleUpdate();
}
