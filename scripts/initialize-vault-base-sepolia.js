const { ethers } = require("hardhat");
const fs = require('fs');

async function main() {
  console.log("🔧 Initializing vault on Base Sepolia...");

  // Get the deployer account
  const [deployer] = await ethers.getSigners();
  console.log("Initializing with account:", deployer.address);

  // For now, we'll use the hardhat test account as owner in Base Sepolia
  // In production, you'd need to use the actual owner account
  const ownerAddress = "0xeb636Cf3a27AbF02D75Cd2FA253ac09af0FE1f90";
  console.log("Contract owner should be:", ownerAddress);

  // Load deployment info
  const deploymentInfo = JSON.parse(fs.readFileSync('deployment-base-sepolia.json', 'utf8'));
  const contractAddress = deploymentInfo.contractAddress;

  // Get contract instance
  const RebalancerVault = await ethers.getContractFactory("RebalancerVault");
  const vault = RebalancerVault.attach(contractAddress);

  try {
    console.log("📋 Configuration:");
    console.log("  Contract Address:", contractAddress);
    console.log("  Owner/Deployer:", deployer.address);

    // Check if already initialized
    const initialized = await vault.initialized();
    console.log("  Vault initialized:", initialized);

    if (initialized) {
      console.log("✅ Vault is already initialized");
      return;
    }

    // Configuration parameters for Base Sepolia
    const pythAddress = "0xA2aa501b19aff244D90cc15a4Cf739D2725B5729"; // Pyth on Base Sepolia
    const ethUsdId = "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace"; // ETH/USD
    const usdcUsdId = "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a"; // USDC/USD
    const polUsdId = "0x0000000000000000000000000000000000000000000000000000000000000000"; // POL/USD placeholder

    // For infrastructure, use placeholder addresses for Base Sepolia testing
    const poolManagerAddress = "0x1234567890123456789012345678901234567890"; // Placeholder
    const oracleGuardHookAddress = "0x1234567890123456789012345678901234567890"; // Placeholder

    console.log("\n📋 Initialization Parameters:");
    console.log("  Targets: [5000, 2500, 2500] (50% ETH, 25% USDC, 25% POL)");
    console.log("  Pyth Address:", pythAddress);
    console.log("  ETH/USD Price ID:", ethUsdId);
    console.log("  USDC/USD Price ID:", usdcUsdId);
    console.log("  POL/USD Price ID:", polUsdId);
    console.log("  Pool Manager:", poolManagerAddress);
    console.log("  Oracle Guard Hook:", oracleGuardHookAddress);

    // Initialize the vault
    console.log("\n🚀 Initializing vault...");

    const targets = [5000, 2500, 2500]; // 50% ETH, 25% USDC, 25% POL

    const oracleConfig = {
      pyth: pythAddress,
      ethUsdId: ethUsdId,
      usdcUsdId: usdcUsdId,
      polUsdId: polUsdId
    };

    const infraConfig = {
      poolManager: poolManagerAddress,
      hook: oracleGuardHookAddress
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
    console.log("📄 Contract Address:", contractAddress);
    console.log("🔗 BaseScan:", `https://sepolia.basescan.org/address/${contractAddress}`);

  } catch (error) {
    console.error("❌ Initialization failed:", error);

    if (error.message.includes("VaultAlreadyInitialized")) {
      console.log("💡 Vault is already initialized");
    } else if (error.message.includes("InvalidAddress")) {
      console.log("💡 Invalid address provided");
    } else if (error.message.includes("TargetSumNot10000")) {
      console.log("💡 Target allocations must sum to 100%");
    } else if (error.message.includes("Ownable: caller is not the owner")) {
      console.log("💡 Only the contract owner can initialize the vault");
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });