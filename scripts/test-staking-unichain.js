const hre = require("hardhat");

async function main() {
  console.log("🧪 Testing staking functionality on Unichain Sepolia...");

  const vaultAddress = "0xCb2150bC4f98C9bB843307603CE06Dd4afD8C64c";
  
  // Get the deployer account
  const [deployer] = await hre.ethers.getSigners();
  console.log("Testing with account:", deployer.address);
  
  // Check balance
  const balance = await deployer.provider.getBalance(deployer.address);
  console.log("Account balance:", hre.ethers.formatEther(balance), "ETH");

  // Get the contract instance
  const RebalancerVault = await hre.ethers.getContractFactory("RebalancerVault");
  const vault = RebalancerVault.attach(vaultAddress);

  console.log("📋 Vault contract attached at:", vaultAddress);

  try {
    // Check current status
    console.log("\n🔍 Pre-test vault status...");
    
    const isInitialized = await vault.initialized();
    console.log(`Initialized: ${isInitialized}`);
    
    const depositsPaused = await vault.depositsPaused();
    console.log(`Deposits Paused: ${depositsPaused}`);
    
    const totalShares = await vault.totalShares();
    console.log(`Total Shares: ${totalShares}`);

    if (depositsPaused) {
      console.log("❌ Deposits are paused. Cannot test staking.");
      return;
    }

    // Test small ETH deposit (0.001 ETH)
    const testAmount = hre.ethers.parseEther("0.001");
    console.log(`\n💰 Attempting to deposit ${hre.ethers.formatEther(testAmount)} ETH...`);
    
    try {
      const tx = await vault.depositETH({ value: testAmount });
      console.log("📝 Transaction submitted:", tx.hash);
      
      console.log("⏳ Waiting for confirmation...");
      const receipt = await tx.wait();
      console.log("✅ Transaction confirmed!");
      console.log(`   Block: ${receipt.blockNumber}`);
      console.log(`   Gas used: ${receipt.gasUsed}`);
      
      // Check new status
      console.log("\n🔍 Post-deposit vault status...");
      const newTotalShares = await vault.totalShares();
      console.log(`New Total Shares: ${newTotalShares}`);
      
      // Try to get user shares
      try {
        const userShares = await vault.balanceOf(deployer.address);
        console.log(`User Shares: ${userShares}`);
      } catch (error) {
        console.log("⚠️ Could not get user shares:", error.message);
      }
      
    } catch (error) {
      console.error("❌ Deposit failed:", error.message);
      
      // Check if it's a specific contract error
      if (error.message.includes("NotInitialized")) {
        console.log("💡 The vault needs to be initialized first before deposits can be made.");
      } else if (error.message.includes("DepositsPaused")) {
        console.log("💡 Deposits are currently paused.");
      } else {
        console.log("💡 This might be due to missing oracle configuration or other contract requirements.");
      }
    }

  } catch (error) {
    console.error("❌ Error testing staking:", error.message);
  }

  console.log("\n✅ Staking test completed!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Script failed:", error);
    process.exit(1);
  });
