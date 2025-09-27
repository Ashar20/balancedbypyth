const { ethers } = require("hardhat");
const fs = require('fs');

async function main() {
  console.log("🔧 Initializing RebalancerVault with oracle and infrastructure configuration on Arbitrum Sepolia...");

  const [deployer] = await ethers.getSigners();
  console.log("Initializing with account:", deployer.address);

  const deploymentInfo = JSON.parse(fs.readFileSync('deployment-arbitrum-sepolia.json', 'utf8'));
  const vaultAddress = deploymentInfo.contractAddress;
  const ownerAddress = deploymentInfo.owner;

  const RebalancerVault = await ethers.getContractFactory("RebalancerVault");
  const vault = RebalancerVault.attach(vaultAddress);

  const owner = await vault.owner();
  console.log("Contract owner:", owner);

  if (owner.toLowerCase() !== deployer.address.toLowerCase()) {
    console.log("❌ Only the contract owner can initialize the vault");
    return;
  }

  // Configuration parameters for Arbitrum Sepolia
  const pythAddress = "0x2880AB155794E7179c9ee2e472bE5683F70772F5"; // Pyth on Arbitrum Sepolia
  const ethUsdId = "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace"; // ETH/USD on Arbitrum Sepolia
  const usdcUsdId = "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a"; // USDC/USD on Arbitrum Sepolia
  const polUsdId = "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a"; // Using USDC price ID as placeholder

  // Infrastructure addresses (placeholders for now)
  const poolManagerAddress = "0x1234567890123456789012345678901234567890"; // Dummy address for testing
  const oracleGuardHookAddress = "0x1234567890123456789012345678901234567890"; // Dummy address for testing

  console.log("\n📋 Initialization Parameters:");
  console.log("  Targets: [5000, 2500, 2500] (50% ETH, 25% USDC, 25% POL)");
  console.log("  Pyth Address:", pythAddress);
  console.log("  ETH/USD Price ID:", ethUsdId);
  console.log("  USDC/USD Price ID:", usdcUsdId);
  console.log("  POL/USD Price ID:", polUsdId);
  console.log("  Pool Manager:", poolManagerAddress);
  console.log("  Oracle Guard Hook:", oracleGuardHookAddress);

  // Check if already initialized
  const initialized = await vault.initialized();
  console.log("\n🔍 Current initialization status:", initialized);

  if (initialized) {
    console.log("✅ Vault is already initialized. No action needed.");
    return;
  }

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
  await tx.wait();
  
  console.log("✅ Vault initialized successfully!");
  console.log("  Transaction hash:", tx.hash);

  // Verify initialization
  const isInitialized = await vault.initialized();
  console.log("Vault initialized status:", isInitialized);

  console.log("\n🎉 Vault initialization completed!");
  console.log("📄 Contract Address:", vaultAddress);
  console.log("🔗 Arbiscan:", `https://sepolia.arbiscan.io/address/${vaultAddress}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
