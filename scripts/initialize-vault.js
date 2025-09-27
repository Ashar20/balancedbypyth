const { ethers } = require("hardhat");

async function main() {
  console.log("🔧 Initializing RebalancerVault with oracle and infrastructure configuration...");

  // Get the deployer account
  const [deployer] = await ethers.getSigners();
  console.log("Initializing with account:", deployer.address);

  // Contract address from Sepolia deployment
  const contractAddress = "0xaDEf9791FE8E07b87fD8Df8986Bf55D99983FD5c";
  
  // Get contract instance
  const RebalancerVault = await ethers.getContractFactory("RebalancerVault");
  const vault = RebalancerVault.attach(contractAddress);

  try {
    // Check current owner
    const owner = await vault.owner();
    console.log("Contract owner:", owner);
    
    if (owner.toLowerCase() !== deployer.address.toLowerCase()) {
      console.log("❌ Only the contract owner can initialize the vault");
      return;
    }

    // Configuration parameters for Sepolia
    const pythAddress = "0x2880aB155794e7179c9eE2e472bE5683f70772F5"; // Pyth on Sepolia
    const ethUsdId = "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace"; // ETH/USD on Sepolia
    const usdcUsdId = "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a"; // USDC/USD on Sepolia
    const polUsdId = "0x0000000000000000000000000000000000000000000000000000000000000000"; // POL/USD placeholder

    // Infrastructure addresses (placeholders for now)
    const poolManagerAddress = "0x0000000000000000000000000000000000000000"; // Uniswap V4 not deployed yet
    const oracleGuardHookAddress = "0x0000000000000000000000000000000000000000"; // Oracle Guard Hook not deployed yet

    console.log("\n📋 Initialization Parameters:");
    console.log("  Pyth Address:", pythAddress);
    console.log("  ETH/USD Price ID:", ethUsdId);
    console.log("  USDC/USD Price ID:", usdcUsdId);
    console.log("  POL/USD Price ID:", polUsdId);
    console.log("  Pool Manager:", poolManagerAddress);
    console.log("  Oracle Guard Hook:", oracleGuardHookAddress);

    // Check if vault is already initialized
    const initialized = await vault.initialized();
    console.log("\n🔍 Current initialization status:", initialized);

    if (initialized) {
      console.log("⚠️ Vault is already initialized");
      return;
    }

    // Initialize the vault
    console.log("\n🚀 Initializing vault...");
    
    // Note: The contract doesn't have a direct initialize function in the current implementation
    // We need to set up the oracle and infrastructure configuration
    // For now, let's check what functions are available for configuration
    
    console.log("📝 Available configuration functions:");
    console.log("  - Oracle configuration needs to be set up");
    console.log("  - Infrastructure configuration needs to be set up");
    console.log("  - Target allocations need to be configured");
    
    // Check current oracle configuration
    try {
      const oracle = await vault.oracle();
      console.log("\n🔮 Current Oracle Configuration:");
      console.log("  Pyth:", oracle.pyth);
      console.log("  ETH/USD ID:", oracle.ethUsdId);
      console.log("  USDC/USD ID:", oracle.usdcUsdId);
      console.log("  POL/USD ID:", oracle.polUsdId);
    } catch (error) {
      console.log("  ⚠️ Could not read oracle configuration:", error.message);
    }

    // Check current infrastructure configuration
    try {
      const infra = await vault.infra();
      console.log("\n🏗️ Current Infrastructure Configuration:");
      console.log("  Pool Manager:", infra.poolManager);
      console.log("  Oracle Guard Hook:", infra.hook);
    } catch (error) {
      console.log("  ⚠️ Could not read infrastructure configuration:", error.message);
    }

    // Check current targets
    try {
      const targets = await vault.targets();
      console.log("\n🎯 Current Target Allocations:");
      console.log("  ETH Target:", targets[0].toString(), "bps");
      console.log("  USDC Target:", targets[1].toString(), "bps");
      console.log("  POL Target:", targets[2].toString(), "bps");
    } catch (error) {
      console.log("  ⚠️ Could not read targets:", error.message);
    }

    console.log("\n📋 Next Steps for Full Initialization:");
    console.log("1. Deploy Uniswap V4 Pool Manager");
    console.log("2. Deploy Oracle Guard Hook");
    console.log("3. Set up oracle configuration");
    console.log("4. Set target allocations");
    console.log("5. Initialize the vault for deposits");

    console.log("\n🎉 Vault initialization check completed!");
    console.log("📄 Contract Address:", contractAddress);
    console.log("🔗 Etherscan:", `https://sepolia.etherscan.io/address/${contractAddress}`);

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
