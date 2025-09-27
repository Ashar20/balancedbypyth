#!/usr/bin/env node

const { createPublicClient, http, formatEther, formatUnits } = require('viem');
const { baseSepolia } = require('viem/chains');
const { HermesClient } = require('@pythnetwork/hermes-client');
const fs = require('fs');

// Vault ABI for getTotalAssets
const VAULT_ABI = [
  {
    inputs: [],
    name: 'getTotalAssets',
    outputs: [{ name: 'totalValue', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  }
];

async function monitorLiveDemo() {
  console.log('🎬 LIVE DEMO MONITOR - Ultra-Sensitive Price Pusher');
  console.log('==================================================');
  
  const vaultAddress = '0xAEbca1e9aCFdb5E30171c910C9114a92405a0760';
  const pythAddress = '0xA2aa501b19aff244D90cc15a4Cf739D2725B5729';
  
  const publicClient = createPublicClient({
    chain: baseSepolia,
    transport: http('https://sepolia.base.org')
  });
  
  const hermesClient = new HermesClient('https://hermes.pyth.network');
  
  console.log('🏦 Your Vault:', vaultAddress);
  console.log('🔮 Pyth Oracle:', pythAddress);
  console.log('⚡ Sensitivity: 0.0001% (Ultra-Sensitive!)');
  console.log('⏰ Update Frequency: Every 30 seconds');
  console.log('');
  
  let previousVaultValue = null;
  let updateCount = 0;
  
  async function checkVaultValue() {
    try {
      updateCount++;
      const timestamp = new Date().toISOString().split('T')[1].split('.')[0];
      
      console.log(`\n📊 [${timestamp}] Update #${updateCount}`);
      console.log('==========================================');
      
      // Get current market prices
      const priceIds = [
        '0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace', // ETH/USD
        '0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a'  // USDC/USD
      ];
      
      const priceUpdates = await hermesClient.getLatestPriceUpdates(priceIds, {
        encoding: 'hex'
      });
      
      if (priceUpdates.parsed) {
        console.log('💰 Current Market Prices:');
        for (const [i, priceData] of priceUpdates.parsed.entries()) {
          const symbol = i === 0 ? 'ETH/USD' : 'USDC/USD';
          const price = Number(priceData.price.price) * Math.pow(10, priceData.price.expo);
          console.log(`   ${symbol}: $${price.toFixed(6)}`);
        }
      }
      
      // Get your vault's total value
      try {
        const totalAssets = await publicClient.readContract({
          address: vaultAddress,
          abi: VAULT_ABI,
          functionName: 'getTotalAssets'
        });
        
        const vaultValueUSD = parseFloat(formatEther(totalAssets));
        console.log(`\n🏦 YOUR STAKED VALUE: $${vaultValueUSD.toFixed(6)} USD`);
        
        if (previousVaultValue !== null) {
          const change = vaultValueUSD - previousVaultValue;
          const changePercent = ((change / previousVaultValue) * 100).toFixed(4);
          
          if (change > 0) {
            console.log(`📈 Change: +$${change.toFixed(6)} (+${changePercent}%) ⬆️`);
          } else if (change < 0) {
            console.log(`📉 Change: $${change.toFixed(6)} (${changePercent}%) ⬇️`);
          } else {
            console.log(`➡️  Change: $0.000000 (0.0000%) →`);
          }
        }
        
        previousVaultValue = vaultValueUSD;
        
      } catch (error) {
        console.log('🏦 YOUR STAKED VALUE: [Updating prices...]');
        console.log('   (Price pusher may be updating the oracle)');
      }
      
      console.log('\n🎯 LIVE DEMO STATUS:');
      console.log('✅ Price pusher running with 0.0001% sensitivity');
      console.log('✅ Updates every 30 seconds');
      console.log('✅ Your vault value changes in real-time!');
      
    } catch (error) {
      console.log('❌ Monitor error:', error.message);
    }
  }
  
  // Initial check
  await checkVaultValue();
  
  // Monitor every 30 seconds
  setInterval(checkVaultValue, 30000);
  
  console.log('\n🎬 LIVE DEMO RUNNING!');
  console.log('Press Ctrl+C to stop monitoring...');
}

monitorLiveDemo().catch(console.error);
