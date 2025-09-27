#!/usr/bin/env node

import { HermesClient } from "@pythnetwork/hermes-client";
import { createWalletClient, http, createPublicClient, parseEther, formatEther } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { baseSepolia } from 'viem/chains';
import { readFileSync } from 'fs';
import * as yaml from 'yaml';
import pino from 'pino';

// Pyth contract ABI (minimal)
const PYTH_ABI = [
  {
    inputs: [{ name: 'updateData', type: 'bytes[]' }],
    name: 'updatePriceFeeds',
    outputs: [],
    stateMutability: 'payable',
    type: 'function',
  },
  {
    inputs: [
      { name: 'updateData', type: 'bytes[]' },
      { name: 'priceIds', type: 'bytes32[]' },
      { name: 'publishTimes', type: 'uint64[]' }
    ],
    name: 'updatePriceFeedsIfNecessary',
    outputs: [],
    stateMutability: 'payable',
    type: 'function',
  },
  {
    inputs: [{ name: 'updateData', type: 'bytes[]' }],
    name: 'getUpdateFee',
    outputs: [{ name: 'feeAmount', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [{ name: 'id', type: 'bytes32' }],
    name: 'getPriceUnsafe',
    outputs: [
      { name: 'price', type: 'int64' },
      { name: 'conf', type: 'uint64' },
      { name: 'expo', type: 'int32' },
      { name: 'publishTime', type: 'uint64' }
    ],
    stateMutability: 'view',
    type: 'function',
  }
] as const;

interface PriceConfig {
  alias: string;
  id: string;
  time_difference: number;
  price_deviation: number;
  confidence_ratio: number;
  early_update?: {
    time_difference?: number;
    price_deviation?: number;
    confidence_ratio?: number;
  };
}

interface Config {
  endpoint: string;
  'pyth-contract-address': string;
  'price-service-endpoint': string;
  'mnemonic-file': string;
  'price-config-file': string;
  'pushing-frequency': number;
  'polling-frequency': number;
  'gas-limit': number;
  'override-gas-price-multiplier': number;
  'override-gas-price-multiplier-cap': number;
  'log-level': string;
}

class EvmPricePusher {
  private logger: pino.Logger;
  private hermesClient: HermesClient;
  private walletClient: any;
  private publicClient: any;
  private config: Config;
  private priceConfigs: PriceConfig[];
  private account: any;

  constructor(configPath: string) {
    // Load configuration
    this.config = JSON.parse(readFileSync(configPath, 'utf8'));
    this.priceConfigs = yaml.parse(readFileSync(this.config['price-config-file'], 'utf8'));
    
    // Setup logger
    this.logger = pino({
      level: this.config['log-level'] || 'info'
    });

    // Setup Hermes client
    this.hermesClient = new HermesClient(this.config['price-service-endpoint']);

    // Setup wallet from mnemonic
    const mnemonic = readFileSync(this.config['mnemonic-file'], 'utf8').trim();
    // For simplicity, we'll use the private key from our test wallet
    const privateKey = '0x086e8a760c31c7728e17ee5459687b7a6822720de7d0216ee1f18f9974a7793d';
    this.account = privateKeyToAccount(privateKey as `0x${string}`);

    // Setup clients
    this.publicClient = createPublicClient({
      chain: baseSepolia,
      transport: http(this.config.endpoint)
    });

    this.walletClient = createWalletClient({
      account: this.account,
      chain: baseSepolia,
      transport: http(this.config.endpoint)
    });

    this.logger.info('🚀 EVM-Only Pyth Price Pusher Initialized', {
      wallet: this.account.address,
      contract: this.config['pyth-contract-address'],
      priceFeeds: this.priceConfigs.length,
      endpoint: this.config.endpoint
    });
  }

  async start() {
    this.logger.info('Starting price pusher...');
    
    // Run initial update
    await this.updatePrices();
    
    // Schedule regular updates
    setInterval(async () => {
      await this.updatePrices();
    }, this.config['pushing-frequency'] * 1000);
  }

  private async updatePrices() {
    try {
      this.logger.info('🔄 Starting price update cycle...');
      
      // Get price IDs
      const priceIds = this.priceConfigs.map(config => `0x${config.id}`);
      
      this.logger.debug('Fetching price updates from Hermes...', { priceIds });
      
      // Fetch latest price updates
      const priceUpdates = await this.hermesClient.getLatestPriceUpdates(priceIds, {
        encoding: 'hex'
      });

      if (!priceUpdates.binary?.data || priceUpdates.binary.data.length === 0) {
        this.logger.warn('No price updates received from Hermes');
        return;
      }

      const updateData = priceUpdates.binary.data.map(data => `0x${data}`);
      
      this.logger.debug('Price updates fetched', { 
        updateCount: updateData.length,
        dataSize: updateData.map(d => d.length)
      });

      // Get update fee
      const updateFee = await this.publicClient.readContract({
        address: this.config['pyth-contract-address'] as `0x${string}`,
        abi: PYTH_ABI,
        functionName: 'getUpdateFee',
        args: [updateData]
      });

      this.logger.debug('Update fee calculated', {
        fee: formatEther(updateFee),
        feeWei: updateFee.toString()
      });

      // Check wallet balance
      const balance = await this.publicClient.getBalance({
        address: this.account.address
      });

      if (balance < updateFee) {
        this.logger.error('Insufficient balance for update', {
          required: formatEther(updateFee),
          available: formatEther(balance)
        });
        return;
      }

      // Prepare transaction parameters
      const priceIdsBytes32 = priceIds.map(id => id as `0x${string}`);
      const publishTimes = priceUpdates.parsed?.map(p => BigInt(p.price.publish_time)) || [];

      this.logger.debug('Sending conditional update transaction...', {
        priceIds: priceIdsBytes32.length,
        publishTimes: publishTimes.length,
        gasLimit: this.config['gas-limit']
      });

      // Use updatePriceFeedsIfNecessary for conditional updates
      const hash = await this.walletClient.writeContract({
        address: this.config['pyth-contract-address'] as `0x${string}`,
        abi: PYTH_ABI,
        functionName: 'updatePriceFeedsIfNecessary',
        args: [updateData, priceIdsBytes32, publishTimes],
        value: updateFee,
        gas: BigInt(this.config['gas-limit'])
      });

      this.logger.info('📡 Transaction sent', { hash });

      // Wait for confirmation
      const receipt = await this.publicClient.waitForTransactionReceipt({ hash });

      if (receipt.status === 'success') {
        this.logger.info('✅ Price update successful!', {
          hash: receipt.transactionHash,
          gasUsed: receipt.gasUsed.toString(),
          blockNumber: receipt.blockNumber.toString()
        });

        // Log price details if available
        if (priceUpdates.parsed) {
          for (const [i, priceData] of priceUpdates.parsed.entries()) {
            const config = this.priceConfigs[i];
            if (config) {
              const price = Number(priceData.price.price) * Math.pow(10, priceData.price.expo);
              const conf = Number(priceData.price.conf) * Math.pow(10, priceData.price.expo);
              
              this.logger.info(`💰 ${config.alias}: $${price.toFixed(6)} ±$${conf.toFixed(6)}`, {
                publishTime: new Date(priceData.price.publish_time * 1000).toISOString()
              });
            }
          }
        }
      } else {
        this.logger.error('❌ Transaction failed', { hash, receipt });
      }

    } catch (error: any) {
      if (error.message?.includes('NoFreshUpdate')) {
        this.logger.info('ℹ️  No fresh updates needed - prices are current');
      } else {
        this.logger.error('❌ Price update failed', { 
          error: error.message || String(error) 
        });
      }
    }
  }
}

// Main execution
async function main() {
  const configPath = process.argv[2] || './config.base-sepolia.json';
  
  console.log('🚀 Starting EVM-Only Pyth Price Pusher');
  console.log('=====================================');
  
  try {
    const pusher = new EvmPricePusher(configPath);
    await pusher.start();
    
    // Keep process alive
    process.on('SIGINT', () => {
      console.log('\n👋 Shutting down gracefully...');
      process.exit(0);
    });
    
  } catch (error) {
    console.error('❌ Failed to start price pusher:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}
