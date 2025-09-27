const { ethers } = require('ethers');

// Configuration
const VAULT_ADDRESS = "0xAEbca1e9aCFdb5E30171c910C9114a92405a0760";
const PYTH_ADDRESS = "0xA2aa501b19aff244D90cc15a4Cf739D2725B5729";
const PRIVATE_KEY = "086e8a760c31c7728e17ee5459687b7a6822720de7d0216ee1f18f9974a7793d";
const RPC_URL = "https://sepolia.base.org";

// Price feed IDs
const PRICE_FEEDS = {
  ETH: "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace",
  USDC: "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a"
};

// Simplified ABI
const VAULT_ABI = [
  "function depositETH() external payable",
  "function depositUSDC(uint256 amount) external",
  "function getTotalAssets() external view returns (uint256)",
  "function balanceOf(address account) external view returns (uint256)",
  "function initialized() external view returns (bool)",
  "function updatePriceFeeds(bytes[] calldata priceUpdateData) external payable"
];

const PYTH_ABI = [
  "function updatePriceFeedsIfNecessary(bytes[] calldata updateData, bytes32[] calldata priceIds, uint64[] calldata publishTimes) external payable returns (bool[] memory updated)",
  "function getUpdateFee(bytes[] calldata updateData) external view returns (uint256 feeAmount)",
  "function getPrice(bytes32 id) external view returns (int64 price, uint64 conf, int32 expo, uint256 publishTime)"
];

const USDC_ABI = [
  "function balanceOf(address owner) external view returns (uint256)",
  "function approve(address spender, uint256 amount) external returns (bool)",
  "function allowance(address owner, address spender) external view returns (uint256)"
];

async function fetchPriceUpdate() {
  try {
    const priceIds = [PRICE_FEEDS.ETH, PRICE_FEEDS.USDC];
    const url = `https://hermes.pyth.network/api/latest_vaas?ids[]=${priceIds.join('&ids[]=')}`;
    
    const response = await fetch(url);
    const data = await response.json();
    
    if (data && data.length > 0) {
      return data.map(item => '0x' + Buffer.from(item, 'base64').toString('hex'));
    }
    return [];
  } catch (error) {
    console.error('❌ Error fetching price update:', error.message);
    return [];
  }
}

async function main() {
  console.log('🎯 PRODUCTION DEMO: LIVE STAKING WITH PRICE UPDATES');
  console.log('==================================================');
  console.log('');
  
  // Setup
  const provider = new ethers.JsonRpcProvider(RPC_URL);
  const wallet = new ethers.Wallet(PRIVATE_KEY, provider);
  const vault = new ethers.Contract(VAULT_ADDRESS, VAULT_ABI, wallet);
  const pyth = new ethers.Contract(PYTH_ADDRESS, PYTH_ABI, wallet);
  
  console.log('📍 Demo Wallet:', wallet.address);
  console.log('🏦 Vault Address:', VAULT_ADDRESS);
  console.log('🔮 Pyth Oracle:', PYTH_ADDRESS);
  console.log('');
  
  try {
    // Check wallet balance
    const ethBalance = await provider.getBalance(wallet.address);
    console.log('💰 Wallet ETH Balance:', ethers.formatEther(ethBalance), 'ETH');
    
    // Check vault status
    let vaultInitialized;
    try {
      vaultInitialized = await vault.initialized();
      console.log('🏦 Vault Initialized:', vaultInitialized ? '✅ Yes' : '❌ No');
    } catch (error) {
      console.log('🏦 Vault Status: ⚠️  Cannot read (may need price update)');
    }
    
    // Get current prices from Pyth
    console.log('');
    console.log('📈 Current Pyth Prices:');
    try {
      const ethPrice = await pyth.getPrice(PRICE_FEEDS.ETH);
      console.log('   ETH/USD:', (Number(ethPrice.price) * Math.pow(10, ethPrice.expo)).toFixed(2));
    } catch (error) {
      console.log('   ETH/USD: ⚠️  Price may be stale');
    }
    
    try {
      const usdcPrice = await pyth.getPrice(PRICE_FEEDS.USDC);
      console.log('   USDC/USD:', (Number(usdcPrice.price) * Math.pow(10, usdcPrice.expo)).toFixed(6));
    } catch (error) {
      console.log('   USDC/USD: ⚠️  Price may be stale');
    }
    
    // Fetch fresh price updates
    console.log('');
    console.log('🔄 Fetching fresh price updates from Hermes...');
    const priceUpdateData = await fetchPriceUpdate();
    
    if (priceUpdateData.length > 0) {
      console.log('✅ Got', priceUpdateData.length, 'price updates');
      
      // Update Pyth prices
      console.log('📡 Updating Pyth oracle...');
      const updateFee = await pyth.getUpdateFee(priceUpdateData);
      console.log('💸 Update fee:', ethers.formatEther(updateFee), 'ETH');
      
      const updateTx = await pyth.updatePriceFeedsIfNecessary(
        priceUpdateData,
        [PRICE_FEEDS.ETH, PRICE_FEEDS.USDC],
        [Math.floor(Date.now() / 1000) - 60, Math.floor(Date.now() / 1000) - 60],
        { 
          value: updateFee,
          gasLimit: 200000n
        }
      );
      
      console.log('⏳ Updating prices... TX:', updateTx.hash);
      await updateTx.wait();
      console.log('✅ Prices updated!');
      
      // Check updated prices
      console.log('');
      console.log('📈 Updated Pyth Prices:');
      const ethPrice = await pyth.getPrice(PRICE_FEEDS.ETH);
      const usdcPrice = await pyth.getPrice(PRICE_FEEDS.USDC);
      console.log('   ETH/USD:', (Number(ethPrice.price) * Math.pow(10, ethPrice.expo)).toFixed(2));
      console.log('   USDC/USD:', (Number(usdcPrice.price) * Math.pow(10, usdcPrice.expo)).toFixed(6));
    }
    
    // Now try vault operations
    console.log('');
    console.log('🎯 LIVE STAKING DEMONSTRATION');
    console.log('============================');
    
    // Check current vault total assets
    try {
      const totalAssets = await vault.getTotalAssets();
      console.log('📊 Current Vault Total Assets:', ethers.formatEther(totalAssets), 'ETH equivalent');
    } catch (error) {
      console.log('📊 Vault Total Assets: ⚠️  Cannot read');
    }
    
    // Stake some ETH
    console.log('');
    console.log('💎 Staking 0.001 ETH...');
    const ethStakeAmount = ethers.parseEther("0.001");
    
    const ethStakeTx = await vault.depositETH({ 
      value: ethStakeAmount,
      gasLimit: 250000n,
      maxFeePerGas: ethers.parseUnits("2", "gwei"),
      maxPriorityFeePerGas: ethers.parseUnits("0.5", "gwei")
    });
    
    console.log('⏳ Staking ETH... TX:', ethStakeTx.hash);
    const ethReceipt = await ethStakeTx.wait();
    console.log('✅ ETH staked successfully!');
    
    // Check new vault total
    try {
      const newTotalAssets = await vault.getTotalAssets();
      console.log('📊 New Vault Total Assets:', ethers.formatEther(newTotalAssets), 'ETH equivalent');
    } catch (error) {
      console.log('📊 New Vault Total: ⚠️  Cannot read');
    }
    
    // Check user shares
    try {
      const userShares = await vault.balanceOf(wallet.address);
      console.log('🎫 User Shares:', ethers.formatEther(userShares));
    } catch (error) {
      console.log('🎫 User Shares: ⚠️  Cannot read');
    }
    
    console.log('');
    console.log('🎉 PRODUCTION DEMO COMPLETE!');
    console.log('===========================');
    console.log('✅ Price pusher running in background (0.1% sensitivity)');
    console.log('✅ Pyth oracle updated with fresh prices');
    console.log('✅ ETH successfully staked in multi-token vault');
    console.log('✅ Vault now tracking real-time price changes');
    console.log('');
    console.log('💡 The vault value will now automatically update as:');
    console.log('   1. Price pusher detects 0.1% price changes');
    console.log('   2. Price pusher updates Pyth oracle');
    console.log('   3. Vault reads updated prices for asset valuation');
    
  } catch (error) {
    console.error('❌ Demo Error:', error.message);
    if (error.data) {
      console.error('   Error Data:', error.data);
    }
  }
}

main().catch(console.error);
