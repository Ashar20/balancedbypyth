const axios = require('axios');
const { exec } = require('child_process');
const { promisify } = require('util');
const execAsync = promisify(exec);

const PYTH_ADDRESS = "0xA2aa501b19aff244D90cc15a4Cf739D2725B5729";
const PRIVATE_KEY = "086e8a760c31c7728e17ee5459687b7a6822720de7d0216ee1f18f9974a7793d";
const RPC_URL = "https://sepolia.base.org";

// Price feed IDs
const PRICE_FEEDS = {
  ETH: "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace",
  USDC: "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a"
};

async function fetchLatestPriceData() {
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
    console.error('❌ Error fetching price data:', error.message);
    return [];
  }
}

async function updatePythOracle() {
  try {
    console.log('📡 Fetching latest price data...');
    const priceData = await fetchLatestPriceData();
    
    if (priceData.length === 0) {
      console.log('❌ No price data available');
      return false;
    }
    
    console.log('✅ Got fresh price data, updating Pyth oracle...');
    
    // Use updatePriceFeeds (not conditional) to force update
    const updateCmd = `cast send ${PYTH_ADDRESS} "updatePriceFeeds(bytes[])" "[${priceData[0]}]" --value 0.01ether --gas-price 3gwei --private-key ${PRIVATE_KEY} --rpc-url ${RPC_URL}`;
    
    const result = await execAsync(updateCmd);
    
    if (result.stdout.includes('transactionHash')) {
      const txHash = result.stdout.split('transactionHash')[1].split('\n')[0].trim();
      console.log('✅ Pyth oracle updated!');
      console.log('   Transaction:', txHash);
      return true;
    }
    
    return false;
  } catch (error) {
    console.log('❌ Update failed:', error.message.includes('replacement transaction underpriced') ? 'Transaction underpriced (trying again...)' : error.message);
    return false;
  }
}

async function main() {
  console.log('🔄 CONTINUOUS PYTH PRICE UPDATER FOR VAULT READING');
  console.log('==================================================');
  console.log('');
  console.log('🎯 Purpose: Keep Pyth oracle fresh so vault can read staked values');
  console.log('⚡ Strategy: Force update every 30 seconds regardless of price change');
  console.log('💡 This ensures your monitor can always read the vault value');
  console.log('');
  
  let updateCount = 0;
  let successCount = 0;
  
  const updateInterval = setInterval(async () => {
    updateCount++;
    const timestamp = new Date().toLocaleTimeString();
    
    console.log(`🔄 [${timestamp}] Update #${updateCount}`);
    console.log('========================================');
    
    const success = await updatePythOracle();
    if (success) {
      successCount++;
      console.log(`✅ Success! (${successCount}/${updateCount} successful updates)`);
    } else {
      console.log(`❌ Failed (${successCount}/${updateCount} successful updates)`);
    }
    
    console.log('💡 Check your monitor - vault value should now be readable!');
    console.log('');
    
  }, 30000); // Update every 30 seconds
  
  // Initial update
  console.log('🚀 Starting with initial update...');
  await updatePythOracle();
  
  console.log('');
  console.log('⏰ Continuous updates every 30 seconds...');
  console.log('📊 Check your vault monitor - it should now show staked values!');
  console.log('🛑 Press Ctrl+C to stop');
  console.log('');
  
  // Handle graceful shutdown
  process.on('SIGINT', () => {
    console.log('');
    console.log('🛑 Stopping continuous updater...');
    console.log(`📊 Final stats: ${successCount}/${updateCount} successful updates`);
    clearInterval(updateInterval);
    process.exit(0);
  });
}

main().catch(console.error);
