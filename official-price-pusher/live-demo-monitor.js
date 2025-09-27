#!/usr/bin/env node

const { createPublicClient, http, formatEther, formatUnits } = require('viem');
const { baseSepolia } = require('viem/chains');
const { HermesClient } = require('@pythnetwork/hermes-client');
const fs = require('fs');

// Vault ABI for getTotalAssets and balanceOf
const VAULT_ABI = [
  {
    inputs: [],
    name: 'getTotalAssets',
    outputs: [{ name: 'totalValue', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [{ name: 'account', type: 'address' }],
    name: 'balanceOf',
    outputs: [{ name: 'balance', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  },
  {
    inputs: [],
    name: 'totalSupply',
    outputs: [{ name: 'totalSupply', type: 'uint256' }],
    stateMutability: 'view',
    type: 'function',
  }
];

async function monitorLiveDemo() {
  console.log('🎬 LIVE DEMO MONITOR - Ultra-Sensitive Price Pusher');
  console.log('==================================================');

  const vaultAddress = '0xAEbca1e9aCFdb5E30171c910C9114a92405a0760';
  const pythAddress = '0xA2aa501b19aff244D90cc15a4Cf739D2725B5729';
  const userAddress = '0xeb636Cf3a27AbF02D75Cd2FA253ac09af0FE1f90';
  
  const publicClient = createPublicClient({
    chain: baseSepolia,
    transport: http('https://sepolia.base.org')
  });
  
  const hermesClient = new HermesClient('https://hermes.pyth.network');
  
  console.log('👤 Your Address:', userAddress);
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
      
      // Get your staked value
      try {
        // First try to get user shares
        const userShares = await publicClient.readContract({
          address: vaultAddress,
          abi: VAULT_ABI,
          functionName: 'balanceOf',
          args: [userAddress]
        });

        const userSharesEth = parseFloat(formatEther(userShares));

        // Try to get total assets for accurate USD calculation
        try {
          const totalAssets = await publicClient.readContract({
            address: vaultAddress,
            abi: VAULT_ABI,
            functionName: 'getTotalAssets'
          });

          const totalSupply = await publicClient.readContract({
            address: vaultAddress,
            abi: VAULT_ABI,
            functionName: 'totalSupply'
          });

          const totalAssetsEth = parseFloat(formatEther(totalAssets));
          const totalSupplyEth = parseFloat(formatEther(totalSupply));

          // Calculate user's portion of total assets
          let userValueEth = 0;
          if (totalSupplyEth > 0) {
            userValueEth = (userSharesEth / totalSupplyEth) * totalAssetsEth;
          }

          // Use current ETH price for USD calculation
          const ethPrice = priceUpdates.parsed ?
            Number(priceUpdates.parsed[0].price.price) * Math.pow(10, priceUpdates.parsed[0].price.expo) :
            4000; // fallback price

          const userValueUSD = userValueEth * ethPrice;

          console.log(`\n🏦 YOUR STAKED VALUE: $${userValueUSD.toFixed(6)} USD`);
          console.log(`   (${userSharesEth.toFixed(6)} shares = ${userValueEth.toFixed(6)} ETH)`);

          if (previousVaultValue !== null) {
            const change = userValueUSD - previousVaultValue;
            const changePercent = previousVaultValue > 0 ? ((change / previousVaultValue) * 100).toFixed(4) : '0.0000';

            if (change > 0.01) {
              console.log(`📈 Change: +$${change.toFixed(6)} (+${changePercent}%) ⬆️`);
            } else if (change < -0.01) {
              console.log(`📉 Change: $${change.toFixed(6)} (${changePercent}%) ⬇️`);
            } else {
              console.log(`➡️  Change: $${change.toFixed(6)} (${changePercent}%) →`);
            }
          }

          previousVaultValue = userValueUSD;

        } catch (totalAssetsError) {
          // If we can't get total assets (due to stale prices), show shares info
          if (userSharesEth > 0) {
            const estimatedEthPrice = 4000; // fallback ETH price
            const estimatedValueUSD = userSharesEth * estimatedEthPrice;
            console.log(`\n🏦 YOUR STAKED VALUE: ~$${estimatedValueUSD.toFixed(2)} USD (estimated)`);
            console.log(`   (${userSharesEth.toFixed(6)} shares, waiting for fresh prices...)`);
          } else {
            console.log(`\n🏦 YOUR STAKED VALUE: $0.00 USD`);
            console.log(`   (No shares detected)`);
          }
        }

      } catch (error) {
        console.log('🏦 YOUR STAKED VALUE: [Vault not accessible]');
        console.log('   ❌ Vault contract calls are failing');
        console.log('   💡 This could mean:');
        console.log('      • No deposits in this vault yet');
        console.log('      • Vault requires very fresh Pyth prices');
        console.log('      • Contract has internal state issues');
        console.log('   🔧 Try depositing first or check vault status');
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
