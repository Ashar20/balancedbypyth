const { ethers } = require("hardhat");
const fs = require('fs');

async function main() {
  console.log("🔧 Initializing vault on localhost...");

  const [deployer] = await ethers.getSigners();
  console.log("Initializing with account:", deployer.address);

  // Load deployment info
  const deploymentInfo = JSON.parse(fs.readFileSync('deployment-localhost.json', 'utf8'));
  const contractAddress = deploymentInfo.contractAddress;

  console.log("📋 Configuration:");
  console.log("  Contract Address:", contractAddress);

  // Get contract instance
  const RebalancerVault = await ethers.getContractFactory("RebalancerVault");
  const vault = RebalancerVault.attach(contractAddress);

  try {
    // Check if already initialized
    const initialized = await vault.initialized();
    console.log("  Vault initialized:", initialized);

    if (initialized) {
      console.log("✅ Vault is already initialized");
      return;
    }

    console.log("\n🚀 Initializing vault...");

    const targets = [5000, 2500, 2500]; // 50% ETH, 25% USDC, 25% POL

    // Use valid addresses instead of zero addresses
    // For localhost testing, we'll use the deployer address as placeholders
    const oracleConfig = {
      pyth: deployer.address, // Use deployer address as placeholder
      ethUsdId: "0x1111111111111111111111111111111111111111111111111111111111111111",
      usdcUsdId: "0x2222222222222222222222222222222222222222222222222222222222222222",
      polUsdId: "0x3333333333333333333333333333333333333333333333333333333333333333"
    };

    const infraConfig = {
      poolManager: deployer.address, // Use deployer address as placeholder
      hook: deployer.address // Use deployer address as placeholder
    };

    const tx = await vault.initialize(targets, oracleConfig, infraConfig);
    console.log("  Transaction sent:", tx.hash);

    console.log("⏳ Waiting for confirmation...");
    await tx.wait();

    console.log("✅ Vault initialized successfully!");

    // Verify initialization
    const isInitialized = await vault.initialized();
    console.log("  Vault initialized status:", isInitialized);

    const depositsPaused = await vault.depositsPaused();
    console.log("  Deposits paused:", depositsPaused);

    console.log("\n🎉 Vault initialization completed!");

  } catch (error) {
    console.error("❌ Initialization failed:", error);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });