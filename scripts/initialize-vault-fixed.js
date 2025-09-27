const hre = require("hardhat");
const { ethers } = hre;

async function main() {
  console.log("🔧 Initializing Fixed RebalancerVault on Base Sepolia...");

  const [deployer] = await ethers.getSigners();
  console.log("Initializing with account:", deployer.address);

  const vaultAddress = "0xAEbca1e9aCFdb5E30171c910C9114a92405a0760";
  const RebalancerVault = await ethers.getContractFactory("RebalancerVault");
  const vault = RebalancerVault.attach(vaultAddress);

  try {
    const isInitialized = await vault.initialized();
    console.log("🔍 Current initialization status:", isInitialized);

    if (isInitialized) {
      console.log("✅ Vault is already initialized!");
      return;
    }

    // Configuration for Base Sepolia
    const pythAddress = "0xA2aa501b19aff244D90cc15a4Cf739D2725B5729";
    const ethUsdId = "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace";
    const usdcUsdId = "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a";
    const polUsdId = "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a";
    
    const poolManagerAddress = "0x1234567890123456789012345678901234567890";
    const oracleGuardHookAddress = "0x1234567890123456789012345678901234567890";

    const targets = [5000, 2500, 2500]; // 50% ETH, 25% USDC, 25% POL

    console.log("\n📋 Initialization Parameters:");
    console.log("  Targets:", targets, `(${targets[0]/100}% ETH, ${targets[1]/100}% USDC, ${targets[2]/100}% POL)`);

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

    console.log("\n🚀 Initializing vault...");
    const tx = await vault.initialize(targets, oracleConfig, infraConfig);
    console.log("  Transaction hash:", tx.hash);
    
    await tx.wait();
    console.log("✅ Vault initialized successfully!");

    const finalStatus = await vault.initialized();
    console.log("  Final initialized status:", finalStatus);

  } catch (error) {
    console.error("❌ Vault initialization failed:", error.message);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
