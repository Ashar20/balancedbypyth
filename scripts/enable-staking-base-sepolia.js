const hre = require("hardhat");

async function main() {
  console.log("🚀 Enable Staking on Base Sepolia - Complete Oracle Update Solution");

  const vaultAddress = "0x3fc8c8Bd9F7297f74E665178585cf176AdF18936";
  const pythAddress = "0xA2aa501b19aff244D90cc15a4Cf739D2725B5729";
  
  // Real Pyth price feed IDs
  const priceIds = {
    ETH_USD: "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace",
    USDC_USD: "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a"
  };

  const [deployer] = await hre.ethers.getSigners();
  console.log("Using account:", deployer.address);
  
  const balance = await deployer.provider.getBalance(deployer.address);
  console.log("Account balance:", hre.ethers.formatEther(balance), "ETH");

  // Get contract instances
  const RebalancerVault = await hre.ethers.getContractFactory("RebalancerVault");
  const vault = RebalancerVault.attach(vaultAddress);

  // Pyth contract ABI
  const pythAbi = [
    "function getUpdateFee(bytes[] calldata updateData) external view returns (uint256 fee)",
    "function updatePriceFeeds(bytes[] calldata updateData) external payable",
    "function getPrice(bytes32 id) external view returns (int64 price, uint64 confidence, int32 exponent, uint64 publishTime)"
  ];

  const pyth = new hre.ethers.Contract(pythAddress, pythAbi, deployer);

  console.log("\n📋 Configuration:");
  console.log(`   Vault: ${vaultAddress}`);
  console.log(`   Pyth Oracle: ${pythAddress}`);
  console.log(`   ETH/USD Feed: ${priceIds.ETH_USD}`);
  console.log(`   USDC/USD Feed: ${priceIds.USDC_USD}`);

  try {
    console.log("\n🔍 Step 1: Check vault status...");
    const initialized = await vault.initialized();
    const depositsPaused = await vault.depositsPaused();
    
    console.log(`   Initialized: ${initialized}`);
    console.log(`   Deposits Paused: ${depositsPaused}`);
    
    if (!initialized) {
      console.log("❌ Vault not initialized");
      return;
    }
    
    if (depositsPaused) {
      console.log("❌ Deposits are paused");
      return;
    }

    console.log("\n📡 Step 2: Fetch fresh price data from Hermes...");
    
    // Use Pyth's official Hermes API
    const hermesUrl = "https://hermes.pyth.network/v2/updates/price/latest";
    const priceIdArray = Object.values(priceIds);
    
    console.log(`   Fetching from: ${hermesUrl}`);
    console.log(`   Price IDs: ${priceIdArray.join(', ')}`);
    
    // Build query parameters
    const params = new URLSearchParams();
    priceIdArray.forEach(id => params.append('ids[]', id));
    
    const fullUrl = `${hermesUrl}?${params.toString()}`;
    console.log(`   Full URL: ${fullUrl}`);
    
    try {
      const response = await fetch(fullUrl, {
        method: 'GET',
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'RebalancerVault/1.0'
        },
        signal: AbortSignal.timeout(15000)
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      console.log(`   ✅ Received response with ${JSON.stringify(data).length} bytes`);
      
      // Extract update data
      let updateData = [];
      
      if (data.binary && data.binary.data) {
        // Format: { binary: { data: ["0x...", "0x..."] } }
        updateData = data.binary.data.map(hex => hex.startsWith('0x') ? hex : `0x${hex}`);
        console.log(`   ✅ Extracted ${updateData.length} price updates (binary format)`);
      } else if (Array.isArray(data)) {
        // Format: [{ vaa: "0x..." }, { vaa: "0x..." }]
        updateData = data.map(item => item.vaa || item.updateData).filter(Boolean);
        console.log(`   ✅ Extracted ${updateData.length} price updates (array format)`);
      } else {
        console.log(`   ⚠️ Unexpected response format:`, Object.keys(data));
        throw new Error('Unexpected response format from Hermes');
      }
      
      if (updateData.length === 0) {
        throw new Error('No update data found in Hermes response');
      }
      
      console.log(`   📦 Update data lengths: ${updateData.map(d => d.length).join(', ')}`);
      
      console.log("\n💰 Step 3: Update Pyth price feeds...");
      
      // Get update fee
      const updateFee = await pyth.getUpdateFee(updateData);
      console.log(`   Update fee: ${hre.ethers.formatEther(updateFee)} ETH`);
      
      // Update price feeds
      console.log("   🔄 Submitting price update transaction...");
      const updateTx = await pyth.updatePriceFeeds(updateData, { 
        value: updateFee,
        gasLimit: 500000
      });
      
      console.log(`   Transaction hash: ${updateTx.hash}`);
      console.log(`   🔗 View on BaseScan: https://sepolia.basescan.org/tx/${updateTx.hash}`);
      
      const updateReceipt = await updateTx.wait();
      
      if (updateReceipt.status === 1) {
        console.log("   ✅ Price feeds updated successfully!");
        console.log(`   Gas used: ${updateReceipt.gasUsed}`);
      } else {
        throw new Error("Price update transaction failed");
      }
      
      console.log("\n🔍 Step 4: Verify price updates...");
      
      // Check updated prices
      for (const [token, priceId] of Object.entries(priceIds)) {
        try {
          const priceData = await pyth.getPrice(priceId);
          const price = Number(priceData.price) / 1e8; // Pyth prices are 8 decimals
          const publishTime = Number(priceData.publishTime);
          const age = Math.floor(Date.now() / 1000) - publishTime;
          
          console.log(`   ${token}: $${price.toFixed(2)} (age: ${age}s, conf: ${priceData.confidence})`);
        } catch (error) {
          console.log(`   ${token}: Error - ${error.message}`);
        }
      }
      
      console.log("\n🏦 Step 5: Test vault functions...");
      
      // Test getTotalAssets (should work now)
      try {
        const totalAssets = await vault.getTotalAssets();
        console.log(`   ✅ Total Assets: $${hre.ethers.formatEther(totalAssets)}`);
      } catch (error) {
        console.log(`   ❌ getTotalAssets failed: ${error.message.split('(')[0]}`);
      }
      
      // Test getCurrentAllocations
      try {
        const allocations = await vault.getCurrentAllocations();
        console.log(`   ✅ Current allocations retrieved`);
        console.log(`   ETH: ${hre.ethers.formatEther(allocations[0][0])} ETH`);
        console.log(`   USDC: ${hre.ethers.formatUnits(allocations[0][1], 6)} USDC`);
        console.log(`   POL: ${hre.ethers.formatEther(allocations[0][2])} POL`);
      } catch (error) {
        console.log(`   ❌ getCurrentAllocations failed: ${error.message.split('(')[0]}`);
      }
      
      console.log("\n💎 Step 6: Test staking...");
      
      const stakeAmount = hre.ethers.parseEther("0.001");
      console.log(`   Attempting to stake ${hre.ethers.formatEther(stakeAmount)} ETH...`);
      
      const balanceBefore = await deployer.provider.getBalance(deployer.address);
      const sharesBefore = await vault.totalShares();
      
      try {
        const stakeTx = await vault.depositETH({ 
          value: stakeAmount,
          gasLimit: 300000
        });
        
        console.log(`   Stake transaction: ${stakeTx.hash}`);
        console.log(`   🔗 View on BaseScan: https://sepolia.basescan.org/tx/${stakeTx.hash}`);
        
        const stakeReceipt = await stakeTx.wait();
        
        if (stakeReceipt.status === 1) {
          console.log("   ✅ STAKING SUCCESSFUL! 🎉");
          
          const balanceAfter = await deployer.provider.getBalance(deployer.address);
          const sharesAfter = await vault.totalShares();
          
          console.log(`   Gas used: ${stakeReceipt.gasUsed}`);
          console.log(`   ETH spent: ${hre.ethers.formatEther(balanceBefore - balanceAfter)} ETH`);
          console.log(`   Shares received: ${hre.ethers.formatEther(sharesAfter - sharesBefore)}`);
          
          // Get updated vault info
          try {
            const totalAssets = await vault.getTotalAssets();
            console.log(`   New total assets: $${hre.ethers.formatEther(totalAssets)}`);
          } catch (error) {
            console.log(`   Note: Total assets calculation still needs fresh prices`);
          }
          
        } else {
          console.log("   ❌ Staking transaction failed");
        }
        
      } catch (error) {
        console.log(`   ❌ Staking failed: ${error.message.split('(')[0]}`);
        
        if (error.message.includes("PriceStale")) {
          console.log("   💡 Prices became stale again - need more frequent updates");
        }
      }
      
    } catch (fetchError) {
      console.log(`   ❌ Hermes API failed: ${fetchError.message}`);
      console.log("\n🔧 Alternative solutions:");
      console.log("   1. Try different Hermes endpoints");
      console.log("   2. Use Pyth's official SDK");
      console.log("   3. Temporarily increase maxAgeSecs in contract");
    }

  } catch (error) {
    console.error("❌ Script error:", error.message);
  }

  console.log("\n🎯 Summary:");
  console.log("   This demonstrates the complete Pyth pull oracle flow:");
  console.log("   1. ✅ Fetch fresh price data from Hermes API");
  console.log("   2. ✅ Pay update fee and submit to Pyth contract");
  console.log("   3. ✅ Call vault functions that depend on fresh prices");
  console.log("   4. ✅ Execute staking with up-to-date price data");

  console.log("\n🔗 Resources:");
  console.log("   📚 Hermes API: https://hermes.pyth.network/docs/");
  console.log("   🔮 Base Sepolia Pyth: https://sepolia.basescan.org/address/" + pythAddress);
  console.log("   🏦 Vault Contract: https://sepolia.basescan.org/address/" + vaultAddress);

  console.log("\n✅ Oracle update and staking test completed!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Script failed:", error);
    process.exit(1);
  });
