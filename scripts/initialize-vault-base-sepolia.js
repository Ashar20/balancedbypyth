const hre = require("hardhat");
const { ethers } = hre;
const fs = require('fs');

async function main() {
  console.log("🔧 Initializing RebalancerVault on Base Sepolia with Pyth oracle...");

  const [deployer] = await ethers.getSigners();
  console.log("Initializing with account:", deployer.address);

  // Use deployed contract address
  const vaultAddress = "0x3fc8c8Bd9F7297f74E665178585cf176AdF18936";
  console.log("Vault address:", vaultAddress);

  const RebalancerVault = await ethers.getContractFactory("RebalancerVault");
  const vault = RebalancerVault.attach(vaultAddress);

  try {
    // Wait a bit for contract to be fully deployed
    console.log("⏳ Waiting for contract to be ready...");
    await new Promise(resolve => setTimeout(resolve, 5000));

    const owner = await vault.owner();
    console.log("Contract owner:", owner);

    if (owner.toLowerCase() !== deployer.address.toLowerCase()) {
      console.log("❌ Only the contract owner can initialize the vault");
      return;
    }

    const isInitialized = await vault.initialized();
    console.log("🔍 Current initialization status:", isInitialized);

    if (isInitialized) {
      console.log("✅ Vault is already initialized.");
      return;
    }

    // Configuration parameters for Base Sepolia
    const pythAddress = "0xA2aa501b19aff244D90cc15a4Cf739D2725B5729"; // Working Pyth contract on Base Sepolia
    const ethUsdId = "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace";
    const usdcUsdId = "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a";
    const polUsdId = "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a"; // Using USDC as POL placeholder
    const poolManagerAddress = "0x1234567890123456789012345678901234567890"; // Placeholder for Uniswap V4
    const oracleGuardHookAddress = "0x1234567890123456789012345678901234567890"; // Placeholder

    // Set target allocations: 50% ETH, 30% USDC, 20% POL
    const targets = [5000, 3000, 2000];

    console.log("\n📋 Initialization Parameters:");
    console.log("  Targets:", targets, `(${targets[0]/100}% ETH, ${targets[1]/100}% USDC, ${targets[2]/100}% POL)`);
    console.log("  Pyth Address:", pythAddress);
    console.log("  ETH/USD Price ID:", ethUsdId);
    console.log("  USDC/USD Price ID:", usdcUsdId);
    console.log("  POL/USD Price ID:", polUsdId);
    console.log("  Pool Manager:", poolManagerAddress);
    console.log("  Oracle Guard Hook:", oracleGuardHookAddress);

    console.log("\n🚀 Initializing vault...");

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

    const finalInitializedStatus = await vault.initialized();
    console.log("Final initialized status:", finalInitializedStatus);

    // Test the oracle configuration
    console.log("\n🔍 Testing oracle configuration...");
    try {
      const oracleAddr = await vault.oracle();
      console.log("  Oracle address:", oracleAddr.pyth);
    } catch (error) {
      console.log("  ⚠️ Could not read oracle config:", error.message);
    }

    // Save deployment info with initialization details
    const deploymentInfo = {
      network: "base-sepolia",
      contractAddress: vaultAddress,
      owner: deployer.address,
      pythAddress: pythAddress,
      initialized: true,
      initializationTx: tx.hash,
      targets: targets,
      initializationTime: new Date().toISOString()
    };

    fs.writeFileSync('deployment-base-sepolia.json', JSON.stringify(deploymentInfo, null, 2));
    console.log("💾 Updated deployment info saved");

    console.log("\n🎉 Vault initialization completed!");
    console.log("📄 Contract Address:", vaultAddress);
    console.log("🔗 BaseScan:", `https://sepolia.basescan.org/address/${vaultAddress}`);
    console.log("🔗 Init Transaction:", `https://sepolia.basescan.org/tx/${tx.hash}`);

    console.log("\n📋 Ready for testing:");
    console.log("1. ✅ Vault deployed and initialized");
    console.log("2. ✅ Pyth oracle configured with working contract");
    console.log("3. 🔄 Ready to test staking with real price feeds");

  } catch (error) {
    console.error("❌ Vault initialization failed:", error);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
