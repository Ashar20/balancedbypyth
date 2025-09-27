const hre = require("hardhat");
const { ethers } = hre;
const fs = require('fs');

async function main() {
  console.log("🚀 Starting RebalancerVault deployment to Base Sepolia...");

  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);
  console.log("Account balance:", ethers.formatEther(await deployer.provider.getBalance(deployer.address)), "ETH");

  if (ethers.formatEther(await deployer.provider.getBalance(deployer.address)) === "0.0") {
    console.log("❌ Insufficient balance. Please fund the wallet with Base Sepolia testnet ETH.");
    console.log("Faucet: https://bridge.base.org/");
    return;
  }

  // Contract parameters for Base Sepolia
  const owner = process.env.OWNER_ADDRESS || "0xeb636Cf3a27AbF02D75Cd2FA253ac09af0FE1f90";
  // Using placeholder addresses for USDC and POL on Base Sepolia
  const usdcAddress = process.env.USDC_ADDRESS || "0x036CbD53842c5426634e7929541eC2318f3dCF7e"; // USDC on Base Sepolia
  const polAddress = process.env.POL_ADDRESS || "0x036CbD53842c5426634e7929541eC2318f3dCF7e"; // Using USDC as POL placeholder for testing

  console.log("📋 Deployment Parameters:");
  console.log("  Owner:", owner);
  console.log("  USDC Address:", usdcAddress);
  console.log("  POL Address:", polAddress);

  try {
    // Deploy RebalancerVault
    console.log("\n📦 Deploying RebalancerVault...");
    const RebalancerVault = await ethers.getContractFactory("RebalancerVault");
    
    const vault = await RebalancerVault.deploy(
      usdcAddress,
      polAddress,
      owner
    );

    await vault.waitForDeployment();
    const vaultAddress = await vault.getAddress();

    console.log("✅ RebalancerVault deployed to:", vaultAddress);

    // Verify deployment
    console.log("\n🔍 Verifying deployment...");
    const deployedOwner = await vault.owner();
    const deployedUSDC = await vault.USDC();
    const deployedPOL = await vault.POL();

    console.log("  Owner:", deployedOwner);
    console.log("  USDC:", deployedUSDC);
    console.log("  POL:", deployedPOL);

    // Test basic functionality
    console.log("\n🧪 Testing basic functionality...");
    try {
      const initialized = await vault.initialized();
      console.log("  Initialized:", initialized);
      
      const depositsPaused = await vault.depositsPaused();
      console.log("  Deposits paused:", depositsPaused);
      
      const totalShares = await vault.totalShares();
      console.log("  Total shares:", ethers.formatEther(totalShares));
    } catch (error) {
      console.log("  ⚠️ Some tests failed:", error.message);
    }

    console.log("\n🎉 Deployment completed successfully!");
    console.log("📄 Contract Address:", vaultAddress);
    console.log("🔗 Basescan:", `https://sepolia.basescan.org/address/${vaultAddress}`);

    // Save deployment info
    const deploymentInfo = {
      network: "base-sepolia",
      contractAddress: vaultAddress,
      owner: owner,
      deployer: deployer.address,
      usdcAddress: usdcAddress,
      polAddress: polAddress,
      deploymentTime: new Date().toISOString(),
      transactionHash: vault.deploymentTransaction().hash,
      pythAddress: "0xA2aa501b19aff244D90cc15a4Cf739D2725B5729" // Working Pyth contract
    };

    fs.writeFileSync('deployment-base-sepolia.json', JSON.stringify(deploymentInfo, null, 2));
    console.log("💾 Deployment info saved to deployment-base-sepolia.json");

    // Initialize the vault with Pyth configuration
    console.log("\n🔧 Initializing vault with Pyth configuration...");
    
    const pythAddress = "0xA2aa501b19aff244D90cc15a4Cf739D2725B5729"; // Working Pyth contract on Base Sepolia
    const ethUsdId = "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace";
    const usdcUsdId = "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a";
    const polUsdId = "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a"; // Using USDC as POL placeholder
    
    // Placeholder addresses for Uniswap V4 (not available on testnet)
    const poolManagerAddress = "0x1234567890123456789012345678901234567890";
    const oracleGuardHookAddress = "0x1234567890123456789012345678901234567890";

    // Set target allocations: 50% ETH, 25% USDC, 25% POL
    const targets = [5000, 2500, 2500];

    try {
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

      console.log("  Oracle Config:", oracleConfig);
      console.log("  Targets:", targets, `(${targets[0]/100}% ETH, ${targets[1]/100}% USDC, ${targets[2]/100}% POL)`);

      const initTx = await vault.initialize(targets, oracleConfig, infraConfig);
      await initTx.wait();
      
      console.log("✅ Vault initialized successfully!");
      console.log("  Initialization tx:", initTx.hash);

      const finalInitializedStatus = await vault.initialized();
      console.log("  Final initialized status:", finalInitializedStatus);

    } catch (error) {
      console.error("❌ Vault initialization failed:", error.message);
      console.log("💡 You can initialize manually later using the initialize-vault script");
    }

    console.log("\n🎊 Base Sepolia deployment completed!");
    console.log("📄 Contract Address:", vaultAddress);
    console.log("🔗 Basescan:", `https://sepolia.basescan.org/address/${vaultAddress}`);
    console.log("🐍 Pyth Contract:", pythAddress);

  } catch (error) {
    console.error("❌ Deployment failed:", error);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
