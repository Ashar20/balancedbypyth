#!/usr/bin/env node

import { HermesClient } from "@pythnetwork/hermes-client";
import { createWalletClient, http, createPublicClient, parseEther, formatEther } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { baseSepolia } from 'viem/chains';
import { readFileSync } from 'fs';
import * as yaml from 'yaml';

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
  }
] as const;

interface PriceConfig {
  alias: string;
  id: string;
  time_difference: number;
  price_deviation: number;
  confidence_ratio: number;
}

interface Config {
  endpoint: string;
  'pyth-contract-address': string;
  'price-service-endpoint': string;
  'price-config-file': string;
  'pushing-frequency': number;
  'gas-limit': number;
}

class SimplePythPusher {
  private hermesClient: HermesClient;
  private walletClient: any;
  private publicClient: any;
  private config: Config;
  private priceConfigs: PriceConfig[];
  private account: any;

  constructor(configPath: string) {
    console.log('🚀 Loading configuration...');
    
    // Load configuration
    this.config = JSON.parse(readFileSync(configPath, 'utf8'));
    this.priceConfigs = yaml.parse(readFileSync(this.config['price-config-file'], 'utf8'));
    
    console.log('📋 Configuration loaded:', {
      contract: this.config['pyth-contract-address'],
      priceFeeds: this.priceConfigs.length,
      endpoint: this.config.endpoint,
      frequency: this.config['pushing-frequency']
    });

    // Setup Hermes client
    this.hermesClient = new HermesClient(this.config['price-service-endpoint']);

    // Setup wallet with our test private key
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

    console.log('✅ Simple Pyth Price Pusher Initialized');
    console.log('👤 Wallet:', this.account.address);
    console.log('🏦 Contract:', this.config['pyth-contract-address']);
    console.log('📊 Price Feeds:', this.priceConfigs.map(c => c.alias).join(', '));
  }

  async start() {
    console.log('🚀 Starting price pusher...');
    
    // Check wallet balance
    const balance = await this.publicClient.getBalance({
      address: this.account.address
    });
    console.log('💰 Wallet balance:', formatEther(balance), 'ETH');
    
    // Run initial update
    await this.updatePrices();
    
    // Schedule regular updates
    setInterval(async () => {
      await this.updatePrices();
    }, this.config['pushing-frequency'] * 1000);
    
    console.log(`⏰ Updates scheduled every ${this.config['pushing-frequency']} seconds`);
  }

  private async updatePrices() {
    const timestamp = new Date().toISOString();
    console.log(`\n🔄 [${timestamp}] Starting price update cycle...`);
    
    try {
      // Get price IDs
      const priceIds = this.priceConfigs.map(config => `0x${config.id}`);
      
      console.log('📡 Fetching price updates from Hermes...');
      console.log('   Price IDs:', priceIds.map(id => id.slice(0, 10) + '...'));
      
      // Fetch latest price updates
      const priceUpdates = await this.hermesClient.getLatestPriceUpdates(priceIds, {
        encoding: 'hex'
      });

      if (!priceUpdates.binary?.data || priceUpdates.binary.data.length === 0) {
        console.log('⚠️  No price updates received from Hermes');
        return;
      }

      const updateData = priceUpdates.binary.data.map(data => `0x${data}`);
      
      console.log('✅ Price updates fetched:', {
        updateCount: updateData.length,
        totalSize: updateData.reduce((sum, d) => sum + d.length, 0)
      });

      // Log current prices if available
      if (priceUpdates.parsed) {
        console.log('📊 Current Prices:');
        for (const [i, priceData] of priceUpdates.parsed.entries()) {
          const config = this.priceConfigs[i];
          if (config) {
            const price = Number(priceData.price.price) * Math.pow(10, priceData.price.expo);
            const conf = Number(priceData.price.conf) * Math.pow(10, priceData.price.expo);
            console.log(`   💰 ${config.alias}: $${price.toFixed(6)} ±$${conf.toFixed(6)}`);
          }
        }
      }

      // Get update fee
      const updateFee = await this.publicClient.readContract({
        address: this.config['pyth-contract-address'] as `0x${string}`,
        abi: PYTH_ABI,
        functionName: 'getUpdateFee',
        args: [updateData]
      });

      console.log('💸 Update fee:', formatEther(updateFee), 'ETH');

      // Check wallet balance
      const balance = await this.publicClient.getBalance({
        address: this.account.address
      });

      if (balance < updateFee) {
        console.log('❌ Insufficient balance for update');
        console.log('   Required:', formatEther(updateFee), 'ETH');
        console.log('   Available:', formatEther(balance), 'ETH');
        return;
      }

      // Prepare transaction parameters for conditional update
      const priceIdsBytes32 = priceIds.map(id => id as `0x${string}`);
      const publishTimes = priceUpdates.parsed?.map(p => BigInt(p.price.publish_time)) || [];

      console.log('📤 Sending conditional update transaction...');
      console.log('   Gas limit:', this.config['gas-limit']);
      console.log('   Price IDs:', priceIdsBytes32.length);
      console.log('   Publish times:', publishTimes.length);

      // Use updatePriceFeedsIfNecessary for conditional updates (like official pusher)
      const hash = await this.walletClient.writeContract({
        address: this.config['pyth-contract-address'] as `0x${string}`,
        abi: PYTH_ABI,
        functionName: 'updatePriceFeedsIfNecessary',
        args: [updateData, priceIdsBytes32, publishTimes],
        value: updateFee,
        gas: BigInt(this.config['gas-limit'])
      });

      console.log('📡 Transaction sent:', hash);

      // Wait for confirmation
      console.log('⏳ Waiting for confirmation...');
      const receipt = await this.publicClient.waitForTransactionReceipt({ hash });

      if (receipt.status === 'success') {
        console.log('✅ Price update successful!');
        console.log('   TX Hash:', receipt.transactionHash);
        console.log('   Gas Used:', receipt.gasUsed.toString());
        console.log('   Block:', receipt.blockNumber.toString());
      } else {
        console.log('❌ Transaction failed');
        console.log('   Hash:', hash);
        console.log('   Receipt:', receipt);
      }

    } catch (error: any) {
      if (error.message?.includes('NoFreshUpdate')) {
        console.log('ℹ️  No fresh updates needed - prices are current');
      } else {
        console.log('❌ Price update failed:', error.message || String(error));
      }
    }
  }
}

// Main execution
async function main() {
  const configPath = process.argv[2] || './config.base-sepolia.json';
  
  console.log('🚀 Simple Pyth Price Pusher for Base Sepolia');
  console.log('===========================================');
  
  try {
    const pusher = new SimplePythPusher(configPath);
    await pusher.start();
    
    // Keep process alive
    process.on('SIGINT', () => {
      console.log('\n👋 Shutting down gracefully...');
      process.exit(0);
    });
    
    // Prevent process from exiting
    setInterval(() => {}, 1000);
    
  } catch (error) {
    console.error('❌ Failed to start price pusher:', error);
    process.exit(1);
  }
}

if (require.main === module) {
  main();
}
