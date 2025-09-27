const hre = require("hardhat");

async function main() {
  console.log("🔧 Initializing RebalancerVault with Pyth Oracle on Unichain Sepolia...");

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

  // Configuration parameters
  const config = {
    // Target allocation weights (in basis points, 10000 = 100%)
    targets: [5000, 3000, 2000], // [ETH 50%, USDC 30%, POL 20%]
    
    // Oracle configuration
    oracle: {
      pyth: "0x2880aB155794e7179c9eE2e38200202908C17B43",
      // Standard Pyth price feed IDs (commonly used)
      ethUsdId: "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace", // ETH/USD
      usdcUsdId: "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a", // USDC/USD
      polUsdId: "0x4dd8365d946766d9a7a9f4a29e2d1f0fb1e8b8d8c5f8e9a5c6d7e8f9a0b1c2d3", // POL/USD (placeholder)
    },
    
    // Infrastructure configuration (using placeholder addresses for now)
    infra: {
      poolManager: "0x0000000000000000000000000000000000000001", // Placeholder pool manager
      hook: "0x0000000000000000000000000000000000000002", // Placeholder hook
    }
  };

  console.log("📋 Initialization parameters:");
  console.log(`  Pyth Oracle: ${config.oracle.pyth}`);
  console.log(`  Target Weights: ETH ${config.targets[0]/100}%, USDC ${config.targets[1]/100}%, POL ${config.targets[2]/100}%`);
  console.log(`  ETH/USD Feed ID: ${config.oracle.ethUsdId}`);
  console.log(`  USDC/USD Feed ID: ${config.oracle.usdcUsdId}`);
  console.log(`  POL/USD Feed ID: ${config.oracle.polUsdId}`);
  console.log(`  Pool Manager: ${config.infra.poolManager}`);
  console.log(`  Hook: ${config.infra.hook}`);

  try {
    // Check current status
    console.log("\n🔍 Checking current vault status...");
    
    const isInitialized = await vault.initialized();
    console.log(`Current Initialized Status: ${isInitialized}`);
    
    if (isInitialized) {
      console.log("✅ Vault is already initialized!");
      return;
    }

    // Initialize the vault
    console.log("\n🚀 Initializing vault...");
    
    // Call initialize function with correct parameters
    const initTx = await vault.initialize(
      config.targets,
      config.oracle,
      config.infra
    );
    
    console.log("📝 Initialization transaction submitted:", initTx.hash);
    console.log("⏳ Waiting for confirmation...");
    
    const receipt = await initTx.wait();
    console.log("✅ Initialization transaction confirmed!");
    console.log(`   Block: ${receipt.blockNumber}`);
    console.log(`   Gas used: ${receipt.gasUsed}`);

    // Verify initialization
    console.log("\n🔍 Verifying initialization...");
    
    const newInitStatus = await vault.initialized();
    console.log(`New Initialized Status: ${newInitStatus}`);
    
    if (newInitStatus) {
      console.log("🎉 Vault successfully initialized!");
      
      // Try to get vault info
      try {
        const vaultInfo = await vault.getVaultInfo();
        console.log("📊 Vault Info:");
        console.log(`   Total Assets: ${vaultInfo[0]}`);
        console.log(`   Total Shares: ${vaultInfo[1]}`);
        console.log(`   Share Price: ${vaultInfo[2]}`);
      } catch (error) {
        console.log("⚠️ Could not retrieve vault info yet:", error.message.split('(')[0]);
      }
      
    } else {
      console.log("❌ Initialization may have failed - status still false");
    }

  } catch (error) {
    console.error("❌ Initialization failed:", error.message);
    
    // Check if it's a specific error we can handle
    if (error.message.includes("already initialized")) {
      console.log("💡 The vault is already initialized.");
    } else if (error.message.includes("Ownable")) {
      console.log("💡 Only the owner can initialize the vault.");
    } else if (error.message.includes("initialize")) {
      console.log("💡 The initialize function may have different parameters.");
      console.log("   Check the contract's interface for the correct initialization method.");
    } else {
      console.log("💡 This might be due to:");
      console.log("   1. Incorrect function signature");
      console.log("   2. Invalid oracle address");
      console.log("   3. Contract-specific requirements");
    }
    
    // Still try to show current status
    try {
      const currentStatus = await vault.initialized();
      console.log(`Current vault status: ${currentStatus ? 'Initialized' : 'Not initialized'}`);
    } catch (statusError) {
      console.log("Could not check vault status");
    }
  }

  console.log("\n🔗 Useful Links:");
  console.log(`   📊 Vault Contract: https://sepolia.uniscan.xyz/address/${vaultAddress}`);
  console.log(`   🔮 Pyth Oracle: https://sepolia.uniscan.xyz/address/${config.oracle.pyth}`);

  console.log("\n✅ Initialization process completed!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Script failed:", error);
    process.exit(1);
  });
