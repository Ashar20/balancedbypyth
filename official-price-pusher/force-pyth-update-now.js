const axios = require('axios');
const { exec } = require('child_process');
const { promisify } = require('util');
const execAsync = promisify(exec);

const PYTH_ADDRESS = "0xA2aa501b19aff244D90cc15a4Cf739D2725B5729";
const VAULT_ADDRESS = "0xAEbca1e9aCFdb5E30171c910C9114a92405a0760";
const PRIVATE_KEY = "086e8a760c31c7728e17ee5459687b7a6822720de7d0216ee1f18f9974a7793d";
const WALLET_ADDRESS = "0xeb636Cf3a27AbF02D75Cd2FA253ac09af0FE1f90";
const RPC_URL = "https://sepolia.base.org";

async function testVaultRead() {
  try {
    console.log('📊 Testing vault read after update...');
    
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
      const totalAssetsEth = (totalAssetsWei / 1e18).toFixed(6);
      console.log('✅ SUCCESS! Vault readable:', totalAssetsEth, 'ETH');
      return true;
    } else {
      console.log('❌ Vault still not readable');
      return false;
    }
  } catch (error) {
    console.log('❌ Error reading vault:', error.message);
    return false;
  }
}

async function testUserShares() {
  try {
    const paddedAddress = WALLET_ADDRESS.slice(2).padStart(64, '0');
    const balanceOfData = '0x70a08231' + paddedAddress;
    
    const response = await axios.post(RPC_URL, {
      jsonrpc: '2.0',
      method: 'eth_call',
      params: [{
        to: VAULT_ADDRESS,
        data: balanceOfData
      }, 'latest'],
      id: 1
    });
    
    const result = response.data.result;
    if (result && result !== '0x' && result !== '0x0000000000000000000000000000000000000000000000000000000000000000') {
      const sharesWei = parseInt(result, 16);
      const sharesEth = (sharesWei / 1e18).toFixed(6);
      console.log('✅ User shares readable:', sharesEth);
      
      // Calculate USD value if we have total assets
      const assetsResponse = await axios.post(RPC_URL, {
        jsonrpc: '2.0',
        method: 'eth_call',
        params: [{
          to: VAULT_ADDRESS,
          data: '0x01e1d114' // getTotalAssets()
        }, 'latest'],
        id: 2
      });
      
      if (assetsResponse.data.result && assetsResponse.data.result !== '0x') {
        const totalAssetsWei = parseInt(assetsResponse.data.result, 16);
        const totalAssetsEth = totalAssetsWei / 1e18;
        const ethPrice = 4000; // Approximate current price
        const totalUSD = totalAssetsEth * ethPrice;
        console.log('💰 Estimated vault value: $' + totalUSD.toFixed(2), 'USD');
      }
      
      return true;
    } else {
      console.log('❌ User shares not readable');
      return false;
    }
  } catch (error) {
    console.log('❌ Error reading shares:', error.message);
    return false;
  }
}

async function forceUpdatePyth() {
  try {
    console.log('📡 Fetching fresh price data from Hermes...');
    
    const priceIds = [
      '0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace', // ETH/USD
      '0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a'  // USDC/USD
    ];
    
    const url = `https://hermes.pyth.network/api/latest_vaas?ids[]=${priceIds.join('&ids[]=')}`;
    const response = await axios.get(url);
    const data = response.data;
    
    if (!data || data.length === 0) {
      console.log('❌ No price data from Hermes');
      return false;
    }
    
    const hex1 = '0x' + Buffer.from(data[0], 'base64').toString('hex');
    console.log('✅ Got price data, size:', hex1.length, 'bytes');
    
    console.log('🔮 Force updating Pyth oracle...');
    
    const updateCmd = `cast send ${PYTH_ADDRESS} "updatePriceFeeds(bytes[])" "[${hex1}]" --value 0.01ether --gas-price 5gwei --private-key ${PRIVATE_KEY} --rpc-url ${RPC_URL}`;
    
    const result = await execAsync(updateCmd);
    
    if (result.stdout.includes('transactionHash')) {
      const txHash = result.stdout.split('transactionHash')[1].split('\n')[0].trim().replace(/[^\w]/g, '');
      console.log('✅ Pyth oracle updated!');
      console.log('   TX:', '0x' + txHash.slice(-64));
      return true;
    }
    
    return false;
    
  } catch (error) {
    console.log('❌ Update failed:', error.message);
    return false;
  }
}

async function main() {
  console.log('🚀 FORCE PYTH UPDATE AND TEST VAULT CONNECTION');
  console.log('===============================================');
  console.log('');
  console.log('🎯 Goal: Update Pyth oracle and test if vault becomes readable');
  console.log('');
  
  // Step 1: Test current state
  console.log('📋 STEP 1: Test current vault state');
  console.log('==================================');
  const currentlyReadable = await testVaultRead();
  
  if (currentlyReadable) {
    console.log('🎉 Vault is already readable! Testing shares...');
    await testUserShares();
    console.log('');
    console.log('✅ CONNECTION IS WORKING!');
    console.log('Your monitor should show staked values now.');
    return;
  }
  
  console.log('');
  
  // Step 2: Force update Pyth
  console.log('📋 STEP 2: Force update Pyth oracle');
  console.log('===================================');
  const updateSuccess = await forceUpdatePyth();
  
  if (!updateSuccess) {
    console.log('❌ Could not update Pyth oracle');
    return;
  }
  
  console.log('');
  console.log('⏳ Waiting 5 seconds for update to propagate...');
  await new Promise(resolve => setTimeout(resolve, 5000));
  
  // Step 3: Test vault after update
  console.log('📋 STEP 3: Test vault after Pyth update');
  console.log('=======================================');
  const nowReadable = await testVaultRead();
  
  if (nowReadable) {
    console.log('🎉 SUCCESS! Vault is now readable!');
    await testUserShares();
    console.log('');
    console.log('✅ VAULT CONNECTION FIXED!');
    console.log('=========================');
    console.log('Your monitor should now show:');
    console.log('🏦 YOUR STAKED VALUE: $XX.XX USD');
    console.log('');
    console.log('💡 The issue was stale Pyth prices.');
    console.log('🔄 Your continuous updater should keep this working.');
  } else {
    console.log('❌ Vault still not readable after update');
    console.log('💡 The vault may require even fresher prices');
  }
}

main().catch(console.error);
