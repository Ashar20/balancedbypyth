#!/usr/bin/env node

import { loadConfig } from './config';
import { Logger } from './logger';
import { HermesClient } from './hermes';
import { PythUpdater } from './pyth';

async function debugUpdate(): Promise<void> {
  const config = loadConfig();
  const logger = new Logger('debug');
  
  logger.info('🔍 Debug Pyth Price Update');
  logger.info('==========================');

  try {
    // Use only ETH and USDC feeds (we know these work)
    const testPriceIds = [
      '0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace', // ETH/USD
      '0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a'  // USDC/USD
    ];

    // Initialize clients
    const hermesClient = new HermesClient(config.hermesUrl, logger);
    const pythUpdater = new PythUpdater(config, logger);

    // Fetch updates for just ETH and USDC
    logger.info('📡 Fetching price updates for ETH and USDC only...');
    const { updateData, priceInfo } = await hermesClient.fetchPriceUpdates(testPriceIds);
    
    logger.info('📊 Prices to update:');
    for (const price of priceInfo) {
      logger.info(`💰 ${price.symbol}: $${price.price.toFixed(6)} ±$${price.confidence.toFixed(6)}`);
    }

    logger.info('🔧 Update data details:', {
      updateDataCount: updateData.length,
      updateDataLengths: updateData.map(data => data.length),
      sampleData: updateData[0]?.slice(0, 20) + '...'
    });

    // Submit update
    logger.info('🚀 Submitting price update...');
    const result = await pythUpdater.updatePriceFeeds(updateData, priceInfo);

    if (result.success) {
      logger.success('✅ Debug update successful!');
      logger.info('📋 Result:', {
        txHash: result.txHash,
        gasUsed: result.gasUsed?.toString(),
        pricesUpdated: result.pricesUpdated
      });
    } else {
      logger.error('❌ Debug update failed:', { error: result.error });
    }

  } catch (error) {
    logger.error('❌ Debug failed:', { 
      error: error instanceof Error ? error.message : String(error) 
    });
  }
}

if (require.main === module) {
  debugUpdate();
}
