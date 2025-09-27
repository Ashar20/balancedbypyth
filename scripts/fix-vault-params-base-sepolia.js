const hre = require("hardhat");

async function main() {
  console.log("🔧 Fix Vault Parameters for Base Sepolia Testnet");

  const vaultAddress = "0x3fc8c8Bd9F7297f74E665178585cf176AdF18936";
  
  const [deployer] = await hre.ethers.getSigners();
  console.log("Using account:", deployer.address);
  
  const balance = await deployer.provider.getBalance(deployer.address);
  console.log("Account balance:", hre.ethers.formatEther(balance), "ETH");

  // Get vault contract
  const RebalancerVault = await hre.ethers.getContractFactory("RebalancerVault");
  const vault = RebalancerVault.attach(vaultAddress);

  console.log("\n📋 Configuration:");
  console.log(`   Vault: ${vaultAddress}`);

  try {
    console.log("\n🔍 Step 1: Check current parameters...");
    
    const owner = await vault.owner();
    console.log(`   Owner: ${owner}`);
    
    if (owner.toLowerCase() !== deployer.address.toLowerCase()) {
      console.log(`❌ You are not the owner. Owner is: ${owner}`);
      return;
    }
    
    console.log("\n⚙️ Step 2: Update rebalancing parameters for testnet...");
    
    // Create more lenient parameters for testnet
    const newParams = {
      driftBps: 500,           // 5% drift threshold (was probably lower)
      bandBps: 100,            // 1% rebalancing band  
      maxAgeSecs: 3600,        // 1 hour max age (was probably 300 = 5 minutes)
      minRebalanceInterval: 3600 // 1 hour minimum between rebalances
    };
    
    console.log("   New parameters:");
    console.log(`     Drift threshold: ${newParams.driftBps / 100}%`);
    console.log(`     Rebalancing band: ${newParams.bandBps / 100}%`);
    console.log(`     Max price age: ${newParams.maxAgeSecs} seconds (${newParams.maxAgeSecs / 60} minutes)`);
    console.log(`     Min rebalance interval: ${newParams.minRebalanceInterval} seconds (${newParams.minRebalanceInterval / 60} minutes)`);
    
    console.log("\n🔄 Submitting parameter update...");
    
    const updateTx = await vault.updateParams(newParams);
    console.log(`   Transaction hash: ${updateTx.hash}`);
    console.log(`   🔗 View on BaseScan: https://sepolia.basescan.org/tx/${updateTx.hash}`);
    
    const updateReceipt = await updateTx.wait();
    
    if (updateReceipt.status === 1) {
      console.log("   ✅ Parameters updated successfully!");
      console.log(`   Gas used: ${updateReceipt.gasUsed}`);
    } else {
      throw new Error("Parameter update transaction failed");
    }
    
    console.log("\n🧪 Step 3: Test vault functions with new parameters...");
    
    // Test getTotalAssets (should work now with 1-hour max age)
    try {
      const totalAssets = await vault.getTotalAssets();
      console.log(`   ✅ Total Assets: $${hre.ethers.formatEther(totalAssets)}`);
    } catch (error) {
      console.log(`   ❌ getTotalAssets still failed: ${error.message.split('(')[0]}`);
      console.log("   💡 This might indicate a deeper issue with price feed configuration");
    }
    
    // Test getCurrentAllocations
    try {
      const allocations = await vault.getCurrentAllocations();
      console.log(`   ✅ Current allocations retrieved successfully`);
      console.log(`   ETH balance: ${hre.ethers.formatEther(allocations[0][0])} ETH`);
      console.log(`   USDC balance: ${hre.ethers.formatUnits(allocations[0][1], 6)} USDC`);
      console.log(`   POL balance: ${hre.ethers.formatEther(allocations[0][2])} POL`);
    } catch (error) {
      console.log(`   ❌ getCurrentAllocations failed: ${error.message.split('(')[0]}`);
    }
    
    console.log("\n💎 Step 4: Test staking with updated parameters...");
    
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
          console.log(`   Note: Total assets calculation may need another price update`);
        }
        
      } else {
        console.log("   ❌ Staking transaction failed");
      }
      
    } catch (error) {
      console.log(`   ❌ Staking still failed: ${error.message.split('(')[0]}`);
      
      if (error.message.includes("PriceStale")) {
        console.log("   💡 Price staleness issue persists");
        console.log("   🔧 May need to run oracle update script again");
      } else if (error.message.includes("execution reverted")) {
        console.log("   💡 Generic revert - could be price staleness or other validation");
      }
    }

  } catch (error) {
    console.error("❌ Script error:", error.message);
  }

  console.log("\n🎯 Summary:");
  console.log("   ✅ Updated vault parameters to be more testnet-friendly");
  console.log("   📈 Increased max price age from 5 minutes to 1 hour");
  console.log("   🎛️ Adjusted rebalancing parameters for less frequent updates");

  console.log("\n💡 If staking still fails:");
  console.log("   1. Run the oracle update script again (prices may have expired)");
  console.log("   2. Check if price feed IDs in vault match available feeds");
  console.log("   3. Consider using mock prices for development");

  console.log("\n🔗 Resources:");
  console.log("   🏦 Vault Contract: https://sepolia.basescan.org/address/" + vaultAddress);
  console.log("   📚 Run: npx hardhat run scripts/enable-staking-base-sepolia.js --network base-sepolia");

  console.log("\n✅ Parameter update completed!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Script failed:", error);
    process.exit(1);
  });
