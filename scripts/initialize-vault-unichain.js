const hre = require("hardhat");

async function main() {
  console.log("🔧 Initializing RebalancerVault on Unichain Sepolia...");

  const vaultAddress = "0xCb2150bC4f98C9bB843307603CE06Dd4afD8C64c";
  
  // Get the deployer account
  const [deployer] = await hre.ethers.getSigners();
  console.log("Initializing with account:", deployer.address);
  
  // Check balance
  const balance = await deployer.provider.getBalance(deployer.address);
  console.log("Account balance:", hre.ethers.formatEther(balance), "ETH");

  // Get the contract instance
  const RebalancerVault = await hre.ethers.getContractFactory("RebalancerVault");
  const vault = RebalancerVault.attach(vaultAddress);

  console.log("📋 Vault contract attached at:", vaultAddress);

  try {
    // Check current status
    console.log("\n🔍 Checking current vault status...");
    
    const isInitialized = await vault.initialized();
    console.log(`Initialized: ${isInitialized}`);
    
    const owner = await vault.owner();
    console.log(`Owner: ${owner}`);
    
    const totalShares = await vault.totalShares();
    console.log(`Total Shares: ${totalShares}`);
    
    if (isInitialized) {
      console.log("✅ Vault is already initialized!");
      
      // Show additional info
      try {
        const depositsPaused = await vault.depositsPaused();
        const withdrawalsPaused = await vault.withdrawalsPaused();
        console.log(`Deposits Paused: ${depositsPaused}`);
        console.log(`Withdrawals Paused: ${withdrawalsPaused}`);
        
        // Try to get vault info
        const vaultInfo = await vault.getVaultInfo();
        console.log("Vault Info:", vaultInfo);
        
      } catch (error) {
        console.log("⚠️ Some vault info unavailable:", error.message);
      }
      
    } else {
      console.log("🔧 Vault needs initialization...");
      
      // For now, we'll skip actual initialization as it might require specific parameters
      // that depend on oracle addresses, target weights, etc.
      console.log("⚠️ Vault initialization requires specific oracle and target parameters.");
      console.log("   This should be done manually with proper configuration.");
    }

  } catch (error) {
    console.error("❌ Error checking vault status:", error.message);
  }

  console.log("\n✅ Vault initialization check completed!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Script failed:", error);
    process.exit(1);
  });
