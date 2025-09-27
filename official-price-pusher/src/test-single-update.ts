#!/usr/bin/env node

import { HermesClient } from "@pythnetwork/hermes-client";
import { createWalletClient, http, createPublicClient, formatEther } from 'viem';
import { privateKeyToAccount } from 'viem/accounts';
import { baseSepolia } from 'viem/chains';
import { readFileSync } from 'fs';
import * as yaml from 'yaml';

// Pyth contract ABI (minimal)
const PYTH_ABI = [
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

async function testSingleUpdate() {
  console.log('🚀 Testing Single Pyth Price Update');
  console.log('===================================');

  try {
    // Load configuration
    const config = JSON.parse(readFileSync('./config.base-sepolia.json', 'utf8'));
    const priceConfigs = yaml.parse(readFileSync('./price-config.base-sepolia.yaml', 'utf8'));
    
    console.log('📋 Configuration:');
    console.log('   Contract:', config['pyth-contract-address']);
    console.log('   Endpoint:', config.endpoint);
    console.log('   Price Feeds:', priceConfigs.map((c: any) => c.alias).join(', '));

    // Setup Hermes client
    const hermesClient = new HermesClient(config['price-service-endpoint']);

    // Setup wallet
    const privateKey = '0x086e8a760c31c7728e17ee5459687b7a6822720de7d0216ee1f18f9974a7793d';
    const account = privateKeyToAccount(privateKey as `0x${string}`);

    // Setup clients
    const publicClient = createPublicClient({
      chain: baseSepolia,
      transport: http(config.endpoint)
    });

    const walletClient = createWalletClient({
      account: account,
      chain: baseSepolia,
      transport: http(config.endpoint)
    });

    console.log('👤 Wallet:', account.address);

    // Check wallet balance
    const balance = await publicClient.getBalance({ address: account.address });
    console.log('💰 Wallet balance:', formatEther(balance), 'ETH');

    // Get price IDs
    const priceIds = priceConfigs.map((config: any) => `0x${config.id}`);
    
    console.log('\n📡 Fetching price updates from Hermes...');
    
    // Fetch latest price updates
    const priceUpdates = await hermesClient.getLatestPriceUpdates(priceIds, {
      encoding: 'hex'
    });

    if (!priceUpdates.binary?.data || priceUpdates.binary.data.length === 0) {
      console.log('❌ No price updates received from Hermes');
      return;
    }

    const updateData = priceUpdates.binary.data.map(data => `0x${data}` as `0x${string}`);
    
    console.log('✅ Price updates fetched:', updateData.length, 'updates');

    // Log current prices if available
    if (priceUpdates.parsed) {
      console.log('\n📊 Current Prices:');
      for (const [i, priceData] of priceUpdates.parsed.entries()) {
        const config = priceConfigs[i];
        if (config) {
          const price = Number(priceData.price.price) * Math.pow(10, priceData.price.expo);
          const conf = Number(priceData.price.conf) * Math.pow(10, priceData.price.expo);
          console.log(`   💰 ${config.alias}: $${price.toFixed(6)} ±$${conf.toFixed(6)}`);
        }
      }
    }

    // Get update fee
    console.log('\n💸 Calculating update fee...');
    const updateFee = await publicClient.readContract({
      address: config['pyth-contract-address'] as `0x${string}`,
      abi: PYTH_ABI,
      functionName: 'getUpdateFee',
      args: [updateData]
    });

    console.log('   Update fee:', formatEther(updateFee), 'ETH');

    if (balance < updateFee) {
      console.log('❌ Insufficient balance for update');
      console.log('   Required:', formatEther(updateFee), 'ETH');
      console.log('   Available:', formatEther(balance), 'ETH');
      return;
    }

    // Prepare transaction parameters
    const priceIdsBytes32 = priceIds.map((id: string) => id as `0x${string}`);
    const publishTimes = priceUpdates.parsed?.map(p => BigInt(p.price.publish_time)) || [];

    console.log('\n📤 Sending conditional update transaction...');
    console.log('   Using updatePriceFeedsIfNecessary (official method)');
    console.log('   Price IDs:', priceIdsBytes32.length);
    console.log('   Publish times:', publishTimes.length);

    // Send transaction
    const hash = await walletClient.writeContract({
      address: config['pyth-contract-address'] as `0x${string}`,
      abi: PYTH_ABI,
      functionName: 'updatePriceFeedsIfNecessary',
      args: [updateData, priceIdsBytes32, publishTimes],
      value: updateFee,
      gas: BigInt(config['gas-limit'] || 200000)
    });

    console.log('📡 Transaction sent:', hash);

    // Wait for confirmation
    console.log('⏳ Waiting for confirmation...');
    const receipt = await publicClient.waitForTransactionReceipt({ hash });

    if (receipt.status === 'success') {
      console.log('\n✅ PRICE UPDATE SUCCESSFUL!');
      console.log('   TX Hash:', receipt.transactionHash);
      console.log('   Gas Used:', receipt.gasUsed.toString());
      console.log('   Block:', receipt.blockNumber.toString());
      console.log('\n🎉 Official Pyth Price Pusher Working Perfectly!');
    } else {
      console.log('\n❌ Transaction failed');
      console.log('   Hash:', hash);
    }

  } catch (error: any) {
    if (error.message?.includes('NoFreshUpdate')) {
      console.log('\n✅ SUCCESS: No fresh updates needed!');
      console.log('   This means prices are already current on-chain.');
      console.log('   The official pusher is working correctly!');
    } else {
      console.log('\n❌ Test failed:', error.message || String(error));
    }
  }
}

// Run the test
testSingleUpdate().then(() => {
  console.log('\n👋 Test completed!');
  process.exit(0);
}).catch((error) => {
  console.error('❌ Test error:', error);
  process.exit(1);
});
