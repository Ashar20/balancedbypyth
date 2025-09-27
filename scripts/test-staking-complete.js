const hre = require("hardhat");

async function main() {
  console.log("🧪 Testing complete staking functionality on Unichain Sepolia...");

  const vaultAddress = "0xCb2150bC4f98C9bB843307603CE06Dd4afD8C64c";
  const pythAddress = "0x2880aB155794e7179c9eE2e38200202908C17B43";
  
  // Get the deployer account
  const [deployer] = await hre.ethers.getSigners();
  console.log("Testing with account:", deployer.address);
  
  // Check balance
  const balance = await deployer.provider.getBalance(deployer.address);
  console.log("Account balance:", hre.ethers.formatEther(balance), "ETH");

  // Get contract instances
  const RebalancerVault = await hre.ethers.getContractFactory("RebalancerVault");
  const vault = RebalancerVault.attach(vaultAddress);

  console.log("📋 Vault contract attached at:", vaultAddress);

  try {
    // Check vault status
    console.log("\n🔍 Checking vault status...");
    
    const initialized = await vault.initialized();
    console.log(`   Initialized: ${initialized}`);
    
    const owner = await vault.owner();
    console.log(`   Owner: ${owner}`);
    
    const depositsPaused = await vault.depositsPaused();
    console.log(`   Deposits Paused: ${depositsPaused}`);
    
    const totalShares = await vault.totalShares();
    console.log(`   Total Shares: ${totalShares}`);
    
    const contractBalance = await hre.ethers.provider.getBalance(vaultAddress);
    console.log(`   Contract ETH Balance: ${hre.ethers.formatEther(contractBalance)} ETH`);

    if (!initialized) {
      console.log("❌ Vault is not initialized. Cannot test staking.");
      return;
    }

    if (depositsPaused) {
      console.log("❌ Deposits are paused. Cannot test staking.");
      return;
    }

    // Test 1: Small ETH deposit
    console.log("\n💰 Test 1: Attempting to deposit 0.001 ETH...");
    const testAmount = hre.ethers.parseEther("0.001");
    
    try {
      // Estimate gas first
      const gasEstimate = await vault.depositETH.estimateGas({ value: testAmount });
      console.log(`   Gas estimate: ${gasEstimate}`);
      
      const tx = await vault.depositETH({ 
        value: testAmount,
        gasLimit: gasEstimate + BigInt(50000) // Add buffer
      });
      
      console.log("📝 Transaction submitted:", tx.hash);
      console.log("⏳ Waiting for confirmation...");
      
      const receipt = await tx.wait();
      
      if (receipt.status === 1) {
        console.log("✅ Deposit successful!");
        console.log(`   Block: ${receipt.blockNumber}`);
        console.log(`   Gas used: ${receipt.gasUsed}`);
        
        // Check new balances
        const newTotalShares = await vault.totalShares();
        const newContractBalance = await hre.ethers.provider.getBalance(vaultAddress);
        
        console.log(`   New Total Shares: ${newTotalShares}`);
        console.log(`   New Contract Balance: ${hre.ethers.formatEther(newContractBalance)} ETH`);
        
        // Try to get user shares
        try {
          const userShares = await vault.balanceOf(deployer.address);
          console.log(`   User Shares: ${userShares}`);
        } catch (error) {
          console.log("   User Shares: Could not retrieve (function may not exist)");
        }
        
        // Test 2: Try to get vault info
        console.log("\n📊 Test 2: Getting vault information...");
        try {
          const vaultInfo = await vault.getVaultInfo();
          console.log("✅ Vault info retrieved:");
          console.log(`   Total Assets: ${vaultInfo[0]}`);
          console.log(`   Total Shares: ${vaultInfo[1]}`);
          console.log(`   Share Price: ${vaultInfo[2]}`);
        } catch (error) {
          console.log("⚠️ Could not get vault info:", error.message.split('(')[0]);
        }
        
        // Test 3: Try to get current allocations
        console.log("\n📈 Test 3: Getting current allocations...");
        try {
          const allocations = await vault.getCurrentAllocations();
          console.log("✅ Current allocations retrieved:");
          console.log(`   Balances: [${allocations[0].map(b => hre.ethers.formatEther(b)).join(', ')}]`);
          console.log(`   Percentages: [${allocations[1].map(p => (Number(p)/100).toFixed(2)).join('%, ')}%]`);
        } catch (error) {
          console.log("⚠️ Could not get allocations:", error.message.split('(')[0]);
        }
        
      } else {
        console.log("❌ Transaction failed (status: 0)");
      }
      
    } catch (error) {
      console.error("❌ Deposit failed:", error.message);
      
      // Analyze the error
      if (error.message.includes("insufficient funds")) {
        console.log("💡 Insufficient funds for gas or deposit amount");
      } else if (error.message.includes("execution reverted")) {
        console.log("💡 Contract execution reverted. Possible reasons:");
        console.log("   - Oracle price feeds need updates");
        console.log("   - Invalid price data");
        console.log("   - Contract logic requirements not met");
      } else if (error.message.includes("gas")) {
        console.log("💡 Gas-related issue");
      } else {
        console.log("💡 Unknown error - check contract requirements");
      }
    }

  } catch (error) {
    console.error("❌ Error in staking test:", error.message);
  }

  console.log("\n🔗 Useful Links:");
  console.log(`   📊 Vault Contract: https://sepolia.uniscan.xyz/address/${vaultAddress}`);
  console.log(`   🔮 Pyth Oracle: https://sepolia.uniscan.xyz/address/${pythAddress}`);
  console.log(`   👤 Your Address: https://sepolia.uniscan.xyz/address/${deployer.address}`);

  console.log("\n💡 Next Steps:");
  console.log("   1. If staking worked: Try the frontend at http://localhost:3000");
  console.log("   2. If staking failed: May need Pyth price feed updates");
  console.log("   3. Monitor transactions on the block explorer");

  console.log("\n✅ Staking test completed!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Script failed:", error);
    process.exit(1);
  });
