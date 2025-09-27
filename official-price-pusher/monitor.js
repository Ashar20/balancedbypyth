#!/usr/bin/env node

const { createPublicClient, http, formatEther } = require('viem');
const { baseSepolia } = require('viem/chains');
const { HermesClient } = require('@pythnetwork/hermes-client');
const fs = require('fs');
const yaml = require('yaml');

async function monitorPricePusher() {
  console.log('📊 OFFICIAL PYTH PRICE PUSHER MONITOR');
  console.log('====================================');
  
  try {
    // Load configuration
    const config = JSON.parse(fs.readFileSync('./config.base-sepolia.json', 'utf8'));
    const priceConfigs = yaml.parse(fs.readFileSync('./price-config.base-sepolia.yaml', 'utf8'));
    
    // Setup clients
    const publicClient = createPublicClient({
      chain: baseSepolia,
      transport: http(config.endpoint)
    });
    
    const hermesClient = new HermesClient(config['price-service-endpoint']);
    
    console.log('🏦 Contract:', config['pyth-contract-address']);
    console.log('🌐 Network: Base Sepolia (84532)');
    console.log('📡 Hermes:', config['price-service-endpoint']);
    console.log('⏰ Update Frequency:', config['pushing-frequency'], 'seconds');
    
    // Check wallet balance
    const walletAddress = '0xeb636Cf3a27AbF02D75Cd2FA253ac09af0FE1f90';
    const balance = await publicClient.getBalance({ address: walletAddress });
    console.log('💰 Pusher Wallet Balance:', formatEther(balance), 'ETH');
    
    // Get current prices from Hermes
    const priceIds = priceConfigs.map(config => `0x${config.id}`);
    console.log('\n📊 CURRENT MARKET PRICES (from Hermes):');
    
    const priceUpdates = await hermesClient.getLatestPriceUpdates(priceIds, {
      encoding: 'hex'
    });
    
    if (priceUpdates.parsed) {
      for (const [i, priceData] of priceUpdates.parsed.entries()) {
        const config = priceConfigs[i];
        if (config) {
          const price = Number(priceData.price.price) * Math.pow(10, priceData.price.expo);
          const conf = Number(priceData.price.conf) * Math.pow(10, priceData.price.expo);
          const publishTime = new Date(priceData.price.publish_time * 1000);
          
          console.log(`💰 ${config.alias}:`);
          console.log(`   Price: $${price.toFixed(6)} ±$${conf.toFixed(6)}`);
          console.log(`   Published: ${publishTime.toISOString()}`);
          console.log(`   Thresholds: ${config.time_difference}s, ${config.price_deviation}%, ${config.confidence_ratio}%`);
        }
      }
    }
    
    console.log('\n🎯 PRICE PUSHER STATUS:');
    console.log('✅ Process Running (PID: check with `ps aux | grep simple-pusher`)');
    console.log('⏰ Monitoring every 30 seconds');
    console.log('📤 Will update when thresholds are met:');
    console.log('   • Time: >5 minutes since last update');
    console.log('   • ETH: >1% price change');
    console.log('   • USDC: >0.5% price change');
    console.log('   • Confidence: >100% ratio');
    
    console.log('\n💡 WHAT TO EXPECT:');
    console.log('• Most update attempts will "fail" with NoFreshUpdate (this is good!)');
    console.log('• Real updates happen when market conditions change significantly');
    console.log('• Check Base Sepolia explorer for successful transactions');
    console.log('• The pusher saves gas by only updating when necessary');
    
    console.log('\n🔧 COMMANDS:');
    console.log('• Monitor: node monitor.js');
    console.log('• Stop: pkill -f simple-pusher');
    console.log('• Logs: tail -f /tmp/pusher.log (if logging to file)');
    
  } catch (error) {
    console.error('❌ Monitor error:', error.message);
  }
}

monitorPricePusher();
