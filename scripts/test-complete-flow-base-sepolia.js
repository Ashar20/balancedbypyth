const hre = require("hardhat");

async function main() {
  console.log("🚀 Complete Flow Test - Base Sepolia Frontend & Contract");

  const vaultAddress = "0x3fc8c8Bd9F7297f74E665178585cf176AdF18936";
  const pythAddress = "0xA2aa501b19aff244D90cc15a4Cf739D2725B5729";
  
  const [deployer] = await hre.ethers.getSigners();
  console.log("Testing with account:", deployer.address);
  
  const balance = await deployer.provider.getBalance(deployer.address);
  console.log("Account balance:", hre.ethers.formatEther(balance), "ETH");

  // Get contract instances
  const RebalancerVault = await hre.ethers.getContractFactory("RebalancerVault");
  const vault = RebalancerVault.attach(vaultAddress);

  console.log("\n📋 Base Sepolia Configuration:");
  console.log(`   🏦 Vault: ${vaultAddress}`);
  console.log(`   🔮 Pyth Oracle: ${pythAddress}`);
  console.log(`   🌐 Network: Base Sepolia (Chain ID: 84532)`);
  console.log(`   🔗 Frontend: http://localhost:3001`);
  console.log(`   📊 Explorer: https://sepolia.basescan.org`);

  try {
    console.log("\n🔍 Step 1: Verify contract status...");
    
    const initialized = await vault.initialized();
    const depositsPaused = await vault.depositsPaused();
    const withdrawalsPaused = await vault.withdrawalsPaused();
    const totalShares = await vault.totalShares();
    const owner = await vault.owner();
    
    console.log(`   ✅ Initialized: ${initialized}`);
    console.log(`   ✅ Deposits Paused: ${depositsPaused}`);
    console.log(`   ✅ Withdrawals Paused: ${withdrawalsPaused}`);
    console.log(`   ✅ Total Shares: ${hre.ethers.formatEther(totalShares)}`);
    console.log(`   ✅ Owner: ${owner}`);
    
    if (!initialized) {
      console.log("❌ Contract not initialized - cannot proceed");
      return;
    }

    console.log("\n📡 Step 2: Update Pyth oracle with fresh prices...");
    
    // Fetch fresh price data from Hermes
    const priceIds = [
      "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace", // ETH/USD
      "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a"  // USDC/USD
    ];
    
    const hermesUrl = "https://hermes.pyth.network/v2/updates/price/latest";
    const params = new URLSearchParams();
    priceIds.forEach(id => params.append('ids[]', id));
    
    const fullUrl = `${hermesUrl}?${params.toString()}`;
    console.log(`   📡 Fetching from Hermes API...`);
    
    try {
      const response = await fetch(fullUrl, {
        method: 'GET',
        headers: { 'Accept': 'application/json' },
        signal: AbortSignal.timeout(15000)
      });
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data = await response.json();
      console.log(`   ✅ Received ${JSON.stringify(data).length} bytes from Hermes`);
      
      let updateData = [];
      if (data.binary && data.binary.data) {
        updateData = data.binary.data.map(hex => hex.startsWith('0x') ? hex : `0x${hex}`);
      }
      
      if (updateData.length > 0) {
        console.log(`   📦 Got ${updateData.length} price updates`);
        
        // Update Pyth contract
        const pythAbi = [
          "function getUpdateFee(bytes[] calldata updateData) external view returns (uint256 fee)",
          "function updatePriceFeeds(bytes[] calldata updateData) external payable"
        ];
        
        const pyth = new hre.ethers.Contract(pythAddress, pythAbi, deployer);
        const updateFee = await pyth.getUpdateFee(updateData);
        
        console.log(`   💰 Update fee: ${hre.ethers.formatEther(updateFee)} ETH`);
        
        const updateTx = await pyth.updatePriceFeeds(updateData, { 
          value: updateFee,
          gasLimit: 500000
        });
        
        console.log(`   🔄 Update transaction: ${updateTx.hash}`);
        
        const updateReceipt = await updateTx.wait();
        if (updateReceipt.status === 1) {
          console.log(`   ✅ Oracle updated successfully! Gas: ${updateReceipt.gasUsed}`);
        } else {
          throw new Error("Oracle update failed");
        }
        
      } else {
        console.log("   ⚠️ No update data received from Hermes");
      }
      
    } catch (oracleError) {
      console.log(`   ⚠️ Oracle update failed: ${oracleError.message}`);
      console.log("   💡 Continuing anyway - testing with existing prices...");
    }

    console.log("\n🧪 Step 3: Test vault functions...");
    
    // Test basic contract reads that frontend uses
    const contractTests = [
      { name: "totalShares", fn: () => vault.totalShares() },
      { name: "initialized", fn: () => vault.initialized() },
      { name: "depositsPaused", fn: () => vault.depositsPaused() },
      { name: "withdrawalsPaused", fn: () => vault.withdrawalsPaused() }
    ];
    
    for (const test of contractTests) {
      try {
        const result = await test.fn();
        console.log(`   ✅ ${test.name}: ${result.toString()}`);
      } catch (error) {
        console.log(`   ❌ ${test.name}: ${error.message.split('(')[0]}`);
      }
    }
    
    // Test price-dependent functions
    const priceTests = [
      { name: "getTotalAssets", fn: () => vault.getTotalAssets() },
      { name: "getCurrentAllocations", fn: () => vault.getCurrentAllocations() },
      { name: "getVaultInfo", fn: () => vault.getVaultInfo() }
    ];
    
    console.log("\n📊 Price-dependent function tests:");
    for (const test of priceTests) {
      try {
        const result = await test.fn();
        console.log(`   ✅ ${test.name}: Success`);
        
        if (test.name === "getTotalAssets") {
          console.log(`      Total assets: $${hre.ethers.formatEther(result)}`);
        } else if (test.name === "getVaultInfo") {
          console.log(`      Total assets: $${hre.ethers.formatEther(result.totalAssets)}`);
          console.log(`      Share price: ${hre.ethers.formatEther(result.sharePrice)}`);
        }
      } catch (error) {
        console.log(`   ❌ ${test.name}: ${error.message.split('(')[0]}`);
        if (error.message.includes("PriceStale")) {
          console.log(`      💡 Price staleness - oracle update needed`);
        }
      }
    }

    console.log("\n💎 Step 4: Test staking transaction...");
    
    const stakeAmount = hre.ethers.parseEther("0.0005"); // Small amount for testing
    console.log(`   Attempting to stake ${hre.ethers.formatEther(stakeAmount)} ETH...`);
    
    const balanceBefore = await deployer.provider.getBalance(deployer.address);
    const sharesBefore = await vault.totalShares();
    
    try {
      const stakeTx = await vault.depositETH({ 
        value: stakeAmount,
        gasLimit: 300000
      });
      
      console.log(`   🚀 Stake transaction submitted: ${stakeTx.hash}`);
      console.log(`   🔗 BaseScan: https://sepolia.basescan.org/tx/${stakeTx.hash}`);
      
      const stakeReceipt = await stakeTx.wait();
      
      if (stakeReceipt.status === 1) {
        console.log("   ✅ STAKING SUCCESSFUL! 🎉");
        
        const balanceAfter = await deployer.provider.getBalance(deployer.address);
        const sharesAfter = await vault.totalShares();
        
        console.log(`   💰 ETH spent: ${hre.ethers.formatEther(balanceBefore - balanceAfter)} ETH`);
        console.log(`   🎫 Shares received: ${hre.ethers.formatEther(sharesAfter - sharesBefore)}`);
        console.log(`   ⛽ Gas used: ${stakeReceipt.gasUsed}`);
        
      } else {
        console.log("   ❌ Staking transaction failed");
      }
      
    } catch (error) {
      console.log(`   ❌ Staking failed: ${error.message.split('(')[0]}`);
      
      if (error.message.includes("PriceStale")) {
        console.log("   💡 Solution: Run oracle update script before staking");
        console.log("   📜 Command: npx hardhat run scripts/enable-staking-base-sepolia.js --network base-sepolia");
      }
    }

  } catch (error) {
    console.error("❌ Test error:", error.message);
  }

  console.log("\n🎯 Frontend Testing Instructions:");
  console.log("   1. 🌐 Open: http://localhost:3001");
  console.log("   2. 🔗 Connect wallet to Base Sepolia (Chain ID: 84532)");
  console.log("   3. 💰 Try staking a small amount (0.001 ETH)");
  console.log("   4. 📊 Check if vault info displays correctly");
  console.log("   5. 🔍 Use browser dev tools to see any errors");

  console.log("\n💡 If staking fails in frontend:");
  console.log("   • Run oracle update first: scripts/enable-staking-base-sepolia.js");
  console.log("   • Check MetaMask for transaction details");
  console.log("   • Verify network is Base Sepolia (84532)");
  console.log("   • Check browser console for detailed errors");

  console.log("\n🔗 Quick Links:");
  console.log(`   🏦 Vault Contract: https://sepolia.basescan.org/address/${vaultAddress}`);
  console.log(`   🔮 Pyth Oracle: https://sepolia.basescan.org/address/${pythAddress}`);
  console.log(`   👤 Your Wallet: https://sepolia.basescan.org/address/${deployer.address}`);

  console.log("\n✅ Complete flow test finished!");
  console.log("🚀 Ready to test the frontend at http://localhost:3001");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Test failed:", error);
    process.exit(1);
  });
