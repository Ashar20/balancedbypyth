const axios = require('axios');

// Configuration
const VAULT_ADDRESS = "0xAEbca1e9aCFdb5E30171c910C9114a92405a0760";
const PYTH_ADDRESS = "0xA2aa501b19aff244D90cc15a4Cf739D2725B5729";
const PRIVATE_KEY = "086e8a760c31c7728e17ee5459687b7a6822720de7d0216ee1f18f9974a7793d";
const WALLET_ADDRESS = "0xeb636Cf3a27AbF02D75Cd2FA253ac09af0FE1f90";
const RPC_URL = "https://sepolia.base.org";

// Price feed IDs
const PRICE_FEEDS = {
  ETH: "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace",
  USDC: "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a"
};

async function fetchPriceUpdate() {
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
    console.error('❌ Error fetching price update:', error.message);
    return [];
  }
}

function createUpdatePythCommand(priceUpdateData) {
  // Use updatePriceFeeds instead of updatePriceFeedsIfNecessary to force update
  const updateMethod = '0x1f73a5e3'; // updatePriceFeeds(bytes[] calldata updateData)
  
  // Encode the updateData array
  const offset = '0000000000000000000000000000000000000000000000000000000000000020'; // offset to array
  const arrayLength = '0000000000000000000000000000000000000000000000000000000000000001'; // 1 element
  const dataOffset = '0000000000000000000000000000000000000000000000000000000000000020'; // offset to first element
  const dataLength = (priceUpdateData[0].length / 2 - 1).toString(16).padStart(64, '0'); // data length
  const data = priceUpdateData[0].slice(2); // remove 0x prefix
  
  const calldata = updateMethod + offset + arrayLength + dataOffset + dataLength + data;
  
  return `curl -X POST ${RPC_URL} \\
  -H "Content-Type: application/json" \\
  -d '{
    "jsonrpc": "2.0",
    "method": "eth_sendTransaction",
    "params": [{
      "from": "${WALLET_ADDRESS}",
      "to": "${PYTH_ADDRESS}",
      "gas": "0x30d40",
      "gasPrice": "0x3b9aca00",
      "value": "0x1",
      "data": "0x${calldata}"
    }],
    "id": 1
  }'`;
}

function createStakeETHCommand() {
  return `curl -X POST ${RPC_URL} \\
  -H "Content-Type: application/json" \\
  -d '{
    "jsonrpc": "2.0",
    "method": "eth_sendTransaction",
    "params": [{
      "from": "${WALLET_ADDRESS}",
      "to": "${VAULT_ADDRESS}",
      "value": "0x38D7EA4C68000",
      "gas": "0x30d40",
      "gasPrice": "0x3b9aca00",
      "data": "0xf6326fb3"
    }],
    "id": 1
  }'`;
}

function createStakeUSDCCommand() {
  // First approve USDC, then stake
  const USDC_ADDRESS = "0x036CbD53842c5426634e7929541eC2318f3dCF7e"; // Base Sepolia USDC
  const approveAmount = "0x000000000000000000000000000000000000000000000000000000000098968"; // 1 USDC (6 decimals)
  
  const approveCommand = `curl -X POST ${RPC_URL} \\
  -H "Content-Type: application/json" \\
  -d '{
    "jsonrpc": "2.0",
    "method": "eth_sendTransaction",
    "params": [{
      "from": "${WALLET_ADDRESS}",
      "to": "${USDC_ADDRESS}",
      "gas": "0x30d40",
      "gasPrice": "0x3b9aca00",
      "data": "0x095ea7b3000000000000000000000000${VAULT_ADDRESS.slice(2)}${approveAmount.slice(2)}"
    }],
    "id": 1
  }'`;
  
  const stakeCommand = `curl -X POST ${RPC_URL} \\
  -H "Content-Type: application/json" \\
  -d '{
    "jsonrpc": "2.0",
    "method": "eth_sendTransaction",
    "params": [{
      "from": "${WALLET_ADDRESS}",
      "to": "${VAULT_ADDRESS}",
      "gas": "0x30d40",
      "gasPrice": "0x3b9aca00",
      "data": "0x5b36389c000000000000000000000000000000000000000000000000000000000098968"
    }],
    "id": 1
  }'`;
  
  return { approveCommand, stakeCommand };
}

async function main() {
  console.log('🚀 CURL COMMANDS FOR LIVE STAKING');
  console.log('=================================');
  console.log('');
  console.log('📍 Wallet:', WALLET_ADDRESS);
  console.log('🏦 Vault:', VAULT_ADDRESS);
  console.log('🔮 Pyth Oracle:', PYTH_ADDRESS);
  console.log('');
  
  // Step 1: Get fresh price updates
  console.log('📡 STEP 1: Force Pyth Oracle Update');
  console.log('==================================');
  
  const priceUpdateData = await fetchPriceUpdate();
  if (priceUpdateData.length === 0) {
    console.log('❌ Could not fetch price updates');
    return;
  }
  
  console.log('✅ Got fresh price update data');
  console.log('   Size:', priceUpdateData[0].length, 'bytes');
  console.log('');
  
  const pythUpdateCommand = createUpdatePythCommand(priceUpdateData);
  console.log('🔮 FORCE UPDATE PYTH ORACLE:');
  console.log('============================');
  console.log(pythUpdateCommand);
  console.log('');
  console.log('⚠️  Note: This uses updatePriceFeeds (not conditional) to force update');
  console.log('💡 Run this first, wait for confirmation, then run staking commands');
  console.log('');
  
  // Step 2: ETH Staking
  console.log('💎 STEP 2: Stake ETH (0.001 ETH)');
  console.log('================================');
  
  const ethStakeCommand = createStakeETHCommand();
  console.log(ethStakeCommand);
  console.log('');
  
  // Step 3: USDC Staking
  console.log('💵 STEP 3: Stake USDC (1.0 USDC)');
  console.log('================================');
  
  const { approveCommand, stakeCommand } = createStakeUSDCCommand();
  console.log('First approve USDC:');
  console.log(approveCommand);
  console.log('');
  console.log('Then stake USDC:');
  console.log(stakeCommand);
  console.log('');
  
  // Step 4: Instructions
  console.log('📋 EXECUTION ORDER:');
  console.log('===================');
  console.log('1. 🔮 Run Pyth update command first');
  console.log('2. ⏳ Wait for transaction confirmation');
  console.log('3. 💎 Run ETH staking command');
  console.log('4. 💵 Run USDC approve command');
  console.log('5. 💵 Run USDC staking command');
  console.log('');
  console.log('🎬 Your price pusher will detect the changes!');
  console.log('📊 Monitor will show real-time vault value updates!');
  console.log('');
  console.log('⚠️  IMPORTANT: These commands need proper transaction signing.');
  console.log('   For testnet, you can use foundry cast or similar tools.');
}

main().catch(console.error);
