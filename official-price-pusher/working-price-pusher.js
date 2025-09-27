const axios = require('axios');
const { exec } = require('child_process');
const { promisify } = require('util');
const execAsync = promisify(exec);

const PYTH_ADDRESS = "0xA2aa501b19aff244D90cc15a4Cf739D2725B5729";
const VAULT_ADDRESS = "0xAEbca1e9aCFdb5E30171c910C9114a92405a0760";
const PRIVATE_KEY = "086e8a760c31c7728e17ee5459687b7a6822720de7d0216ee1f18f9974a7793d";
const WALLET_ADDRESS = "0xeb636Cf3a27AbF02D75Cd2FA253ac09af0FE1f90";
const RPC_URL = "https://sepolia.base.org";

// Price feed IDs
const PRICE_FEEDS = {
  ETH: "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace",
  USDC: "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a"
};

let updateCount = 0;
let successCount = 0;
let lastVaultValue = null;

async function fetchRealPriceData() {
  try {
    const priceIds = [PRICE_FEEDS.ETH, PRICE_FEEDS.USDC];
    const url = `https://hermes.pyth.network/api/latest_vaas?ids[]=${priceIds.join('&ids[]=')}`;
    
    const response = await axios.get(url);
    const data = response.data;
    
    if (data && data.length > 0) {
      return data.map(item => '0x' + Buffer.from(item, 'base64').toString('hex'));
    }
    return [];
  } catch (error) {
    console.log('❌ Error fetching price data:', error.message);
    return [];
  }
}

async function updatePythWithRealData() {
  try {
    console.log('📡 Fetching fresh price data from Hermes...');
    const priceData = await fetchRealPriceData();
    
    if (priceData.length === 0) {
      console.log('❌ No price data available');
      return false;
    }
    
    console.log('✅ Got fresh price data for ETH/USD and USDC/USD');
    console.log('   Data sizes:', priceData.map(d => d.length).join(', '), 'bytes');
    
    // Use the ETH price data (first one)
    const updateCmd = `cast send ${PYTH_ADDRESS} "updatePriceFeeds(bytes[])" "[${priceData[0]}]" --value 0.01ether --gas-price 3gwei --private-key ${PRIVATE_KEY} --rpc-url ${RPC_URL}`;
    
    console.log('🔮 Updating Pyth oracle with real price data...');
    const result = await execAsync(updateCmd);
    
    if (result.stdout.includes('transactionHash')) {
      console.log('✅ Pyth oracle updated successfully!');
      return true;
    }
    
    return false;
  } catch (error) {
    if (error.message.includes('replacement transaction underpriced')) {
      console.log('⏳ Transaction underpriced (normal - trying again next cycle)');
    } else {
      console.log('❌ Update failed:', error.message);
    }
    return false;
  }
}

async function testVaultRead() {
  try {
    // Test total assets
    const response = await axios.post(RPC_URL, {
      jsonrpc: '2.0',
      method: 'eth_call',
      params: [{
        to: VAULT_ADDRESS,
        data: '0x01e1d114' // getTotalAssets()
      }, 'latest'],
      id: 1
    });
    
    const result = response.data.result;
    if (result && result !== '0x' && result !== '0x0000000000000000000000000000000000000000000000000000000000000000') {
      const totalAssetsWei = parseInt(result, 16);
      const totalAssetsEth = (totalAssetsWei / 1e18);
      const ethPrice = 4000; // Approximate
      const totalUSD = (totalAssetsEth * ethPrice);
      
      console.log('💰 Vault Total Assets:', totalAssetsEth.toFixed(6), 'ETH');
      console.log('💵 Estimated USD Value: $' + totalUSD.toFixed(2));
      
      if (lastVaultValue !== null) {
        const change = totalUSD - lastVaultValue;
        const changePercent = ((change / lastVaultValue) * 100);
        if (Math.abs(change) > 0.01) {
          console.log('📈 Change: $' + change.toFixed(2), '(' + changePercent.toFixed(4) + '%)');
        }
      }
      
      lastVaultValue = totalUSD;
      return true;
    } else {
      console.log('❌ Vault not readable (stale prices)');
      return false;
    }
  } catch (error) {
    console.log('❌ Error reading vault:', error.message);
    return false;
  }
}

async function runUpdateCycle() {
  updateCount++;
  const timestamp = new Date().toLocaleTimeString();
  
  console.log(`\n🔄 [${timestamp}] Update Cycle #${updateCount}`);
  console.log('==========================================');
  
  // Update Pyth with real data
  const updateSuccess = await updatePythWithRealData();
  if (updateSuccess) {
    successCount++;
    
    // Wait a moment for the update to propagate
    console.log('⏳ Waiting 3 seconds for oracle update...');
    await new Promise(resolve => setTimeout(resolve, 3000));
    
    // Test vault read
    console.log('📊 Testing vault readability...');
    const vaultReadable = await testVaultRead();
    
    if (vaultReadable) {
      console.log('🎉 SUCCESS! Vault is readable with fresh prices!');
    }
  }
  
  console.log(`📊 Stats: ${successCount}/${updateCount} successful updates`);
  console.log('');
}

async function main() {
  console.log('🚀 WORKING PRICE PUSHER WITH REAL DATA');
  console.log('======================================');
  console.log('');
  console.log('🎯 Strategy: Update Pyth with actual ETH/USD price data');
  console.log('📊 Frequency: Every 60 seconds');
  console.log('💡 Purpose: Keep vault readable for monitor');
  console.log('');
  console.log('📍 Wallet:', WALLET_ADDRESS);
  console.log('🔮 Pyth Oracle:', PYTH_ADDRESS);
  console.log('🏦 Vault:', VAULT_ADDRESS);
  console.log('');
  
  // Initial update
  console.log('🚀 Starting with initial update...');
  await runUpdateCycle();
  
  // Continue every 60 seconds
  console.log('⏰ Scheduling updates every 60 seconds...');
  console.log('📊 Your monitor should now show consistent staked values!');
  console.log('🛑 Press Ctrl+C to stop');
  console.log('');
  
  const interval = setInterval(runUpdateCycle, 60000);
  
  // Handle graceful shutdown
  process.on('SIGINT', () => {
    console.log('\n🛑 Stopping price pusher...');
    console.log(`📊 Final stats: ${successCount}/${updateCount} successful updates`);
    clearInterval(interval);
    process.exit(0);
  });
}

main().catch(console.error);
