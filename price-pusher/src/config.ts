import * as dotenv from 'dotenv';
import { PythConfig } from './types';

dotenv.config();

export const PRICE_FEED_SYMBOLS: Record<string, string> = {
  '0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace': 'ETH/USD',
  '0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a': 'USDC/USD', 
  '0xe62df6c8b4a85fe1a67db44dc12de5db330f7ac66b72dc658afedf0f4a415b43': 'WBTC/USD',
  // Alternative key formats (without 0x prefix)
  'ff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace': 'ETH/USD',
  'eaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a': 'USDC/USD',
  'e62df6c8b4a85fe1a67db44dc12de5db330f7ac66b72dc658afedf0f4a415b43': 'WBTC/USD'
};

function parseEnvArray(envVar: string | undefined, defaultValue: string[] = []): string[] {
  if (!envVar) return defaultValue;
  try {
    return JSON.parse(envVar);
  } catch (error) {
    console.error(`Failed to parse ${envVar} as JSON array:`, error);
    return defaultValue;
  }
}

function validateConfig(config: PythConfig): void {
  const required = [
    'rpcUrl',
    'privateKey', 
    'pythContract',
    'hermesUrl'
  ] as const;

  for (const field of required) {
    if (!config[field]) {
      throw new Error(`Missing required configuration: ${field}`);
    }
  }

  if (config.priceIds.length === 0) {
    throw new Error('At least one price feed ID must be configured');
  }

  if (config.intervalMs < 60000) {
    throw new Error('Update interval must be at least 60 seconds');
  }

  if (!config.privateKey.startsWith('0x') && config.privateKey.length !== 64) {
    if (!config.privateKey.startsWith('0x')) {
      config.privateKey = '0x' + config.privateKey;
    }
  }
}

export function loadConfig(): PythConfig {
  const config: PythConfig = {
    rpcUrl: process.env.RPC_URL || 'https://sepolia.base.org',
    privateKey: process.env.PRIVATE_KEY || '',
    pythContract: process.env.PYTH_CONTRACT || '0xA2aa501b19aff244D90cc15a4Cf739D2725B5729',
    hermesUrl: process.env.HERMES_URL || 'https://hermes.pyth.network',
    priceIds: parseEnvArray(process.env.PRICE_IDS, [
      '0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace', // ETH/USD
      '0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a'  // USDC/USD
    ]),
    intervalMs: parseInt(process.env.INTERVAL_MS || '300000'),
    maxFeePerGasGwei: parseFloat(process.env.MAX_FEE_PER_GAS_GWEI || '2'),
    maxPriorityFeePerGasGwei: parseFloat(process.env.MAX_PRIORITY_FEE_PER_GAS_GWEI || '1'),
    gasLimit: parseInt(process.env.GAS_LIMIT || '200000'),
    logLevel: (process.env.LOG_LEVEL as 'info' | 'debug' | 'error') || 'info'
  };

  validateConfig(config);
  return config;
}
