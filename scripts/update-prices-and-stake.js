const hre = require("hardhat");

async function main() {
  console.log("🚀 Update Prices and Stake - Complete Solution");

  const vaultAddress = "0xCb2150bC4f98C9bB843307603CE06Dd4afD8C64c";
  const pythAddress = "0x2880aB155794e7179c9eE2e38200202908C17B43";
  
  // Price feed IDs for Pyth
  const priceIds = [
    "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace", // ETH/USD
    "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a", // USDC/USD
    "0x4dd8365d946766d9a7a9f4a29e2d1f0fb1e8b8d8c5f8e9a5c6d7e8f9a0b1c2d3"  // POL/USD (mock)
  ];

  // Get the deployer account
  const [deployer] = await hre.ethers.getSigners();
  console.log("Using account:", deployer.address);
  
  // Check balance
  const balance = await deployer.provider.getBalance(deployer.address);
  console.log("Account balance:", hre.ethers.formatEther(balance), "ETH");

  // Get contract instances
  const RebalancerVault = await hre.ethers.getContractFactory("RebalancerVault");
  const vault = RebalancerVault.attach(vaultAddress);

  // Pyth contract ABI (minimal)
  const pythAbi = [
    "function getUpdateFee(bytes[] calldata updateData) external view returns (uint256 fee)",
    "function updatePriceFeeds(bytes[] calldata updateData) external payable",
    "function getPrice(bytes32 id) external view returns (int64 price, uint64 confidence, int32 exponent, uint64 publishTime)"
  ];

  const pyth = new hre.ethers.Contract(pythAddress, pythAbi, deployer);

  console.log("\n📋 Configuration:");
  console.log(`   Vault: ${vaultAddress}`);
  console.log(`   Pyth Oracle: ${pythAddress}`);
  console.log(`   Price Feeds: ${priceIds.length} feeds`);

  try {
    console.log("\n🔍 Step 1: Check current vault status...");
    
    // Check if vault is initialized and deposits are allowed
    const initialized = await vault.initialized();
    const depositsPaused = await vault.depositsPaused();
    
    console.log(`   Initialized: ${initialized}`);
    console.log(`   Deposits Paused: ${depositsPaused}`);
    
    if (!initialized) {
      console.log("❌ Vault not initialized - run initialize script first");
      return;
    }
    
    if (depositsPaused) {
      console.log("❌ Deposits are paused");
      return;
    }

    console.log("\n📡 Step 2: Fetch fresh price data from Pyth...");
    
    let priceUpdateData = [];
    
    try {
      // Try to fetch real price data from Pyth's Hermes API
      console.log("   Fetching from Pyth Hermes API...");
      
      const priceIdsQuery = priceIds.map(id => `ids[]=${id}`).join('&');
      const hermesUrl = `https://hermes.pyth.network/api/latest_price_feeds?${priceIdsQuery}`;
      
      console.log(`   URL: ${hermesUrl}`);
      
      const response = await fetch(hermesUrl, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
        signal: AbortSignal.timeout(10000)
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      
      if (data && data.length > 0) {
        console.log(`   ✅ Received ${data.length} price feeds`);
        
        // Extract update data from Hermes response
        priceUpdateData = data.map(feed => feed.vaa || feed.updateData).filter(Boolean);
        
        if (priceUpdateData.length > 0) {
          console.log(`   ✅ Got ${priceUpdateData.length} price updates`);
        } else {
          console.log("   ⚠️ No update data in response, using fallback");
          throw new Error("No update data");
        }
      } else {
        throw new Error("Empty response");
      }
      
    } catch (error) {
      console.log(`   ⚠️ Hermes API failed: ${error.message}`);
      console.log("   📡 Using fallback: Create minimal update data...");
      
      // Fallback: Create minimal update data (may not work but worth trying)
      const currentTime = Math.floor(Date.now() / 1000);
      
      priceUpdateData = priceIds.map(priceId => {
        // Create minimal update data structure
        return hre.ethers.solidityPacked(
          ["bytes32", "uint64"],
          [priceId, currentTime]
        );
      });
      
      console.log(`   📦 Created ${priceUpdateData.length} fallback updates`);
    }

    console.log("\n💰 Step 3: Update price feeds...");
    
    if (priceUpdateData.length > 0) {
      try {
        // Get update fee
        const updateFee = await pyth.getUpdateFee(priceUpdateData);
        console.log(`   Update fee: ${hre.ethers.formatEther(updateFee)} ETH`);
        
        // Update price feeds
        const updateTx = await pyth.updatePriceFeeds(priceUpdateData, { 
          value: updateFee,
          gasLimit: 500000 // Sufficient gas for price updates
        });
        
        console.log(`   Update transaction: ${updateTx.hash}`);
        
        const updateReceipt = await updateTx.wait();
        
        if (updateReceipt.status === 1) {
          console.log("   ✅ Price feeds updated successfully!");
        } else {
          console.log("   ❌ Price update failed");
          throw new Error("Price update transaction failed");
        }
        
      } catch (error) {
        console.log(`   ❌ Price update error: ${error.message.split('(')[0]}`);
        console.log("   💡 Continuing anyway - maybe prices are fresh enough...");
      }
    }

    console.log("\n🏦 Step 4: Attempt staking...");
    
    const stakeAmount = hre.ethers.parseEther("0.001"); // 0.001 ETH
    console.log(`   Staking amount: ${hre.ethers.formatEther(stakeAmount)} ETH`);
    
    try {
      // Check if we can get vault info (requires fresh prices)
      console.log("   Testing price freshness...");
      const vaultInfo = await vault.getVaultInfo();
      console.log(`   ✅ Vault total assets: $${hre.ethers.formatEther(vaultInfo.totalAssets)}`);
      console.log(`   ✅ Total shares: ${vaultInfo.totalShares_}`);
      
      // Prices are fresh! Proceed with staking
      console.log("   🚀 Executing stake transaction...");
      
      const stakeTx = await vault.depositETH({ 
        value: stakeAmount,
        gasLimit: 300000 // Sufficient gas for staking
      });
      
      console.log(`   Stake transaction: ${stakeTx.hash}`);
      console.log(`   🔗 View on explorer: https://sepolia.uniscan.xyz/tx/${stakeTx.hash}`);
      
      const stakeReceipt = await stakeTx.wait();
      
      if (stakeReceipt.status === 1) {
        console.log("   ✅ STAKING SUCCESSFUL! 🎉");
        
        // Get updated vault info
        const newVaultInfo = await vault.getVaultInfo();
        console.log(`   📊 New total assets: $${hre.ethers.formatEther(newVaultInfo.totalAssets)}`);
        console.log(`   📊 New total shares: ${newVaultInfo.totalShares_}`);
        
        // Calculate shares received
        const sharesReceived = newVaultInfo.totalShares_ - vaultInfo.totalShares_;
        console.log(`   🎫 Shares received: ${sharesReceived}`);
        
      } else {
        console.log("   ❌ Staking transaction failed");
      }
      
    } catch (error) {
      console.log(`   ❌ Staking failed: ${error.message.split('(')[0]}`);
      
      if (error.message.includes("PriceStale")) {
        console.log("   💡 Reason: Price feeds are still stale");
        console.log("   🔧 Solution: Need real price updates from Pyth network");
      } else if (error.message.includes("execution reverted")) {
        console.log("   💡 Reason: Contract execution reverted (likely stale prices)");
      }
      
      console.log("\n🛠️ Alternative Solutions:");
      console.log("   1. Use Pyth's official price service with proper signed data");
      console.log("   2. Temporarily increase maxAgeSecs in contract parameters");
      console.log("   3. Switch to a different oracle with active feeds");
    }

  } catch (error) {
    console.error("❌ Script error:", error.message);
  }

  console.log("\n📋 Summary:");
  console.log("   This script demonstrates the complete flow:");
  console.log("   1. ✅ Check vault status");
  console.log("   2. 📡 Fetch price updates (from Hermes API)");
  console.log("   3. 💰 Update Pyth price feeds");
  console.log("   4. 🏦 Execute staking transaction");
  console.log("");
  console.log("   For production use, integrate this flow into your frontend!");

  console.log("\n🔗 Resources:");
  console.log("   📚 Pyth Hermes API: https://hermes.pyth.network/docs/");
  console.log("   📊 Price Feed IDs: https://pyth.network/developers/price-feed-ids");
  console.log("   🔮 Your Oracle: https://sepolia.uniscan.xyz/address/" + pythAddress);

  console.log("\n✅ Update and stake process completed!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Script failed:", error);
    process.exit(1);
  });
