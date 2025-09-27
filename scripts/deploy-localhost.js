const hre = require("hardhat");
const { ethers } = hre;
const fs = require('fs');

async function main() {
  console.log("🚀 Starting RebalancerVault deployment to localhost...");

  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);
  console.log("Account balance:", ethers.formatEther(await deployer.provider.getBalance(deployer.address)), "ETH");

  // Contract parameters for localhost - use deployer as owner for simplicity
  const owner = deployer.address; // Use deployer as owner for localhost
  const usdcAddress = "0x036CbD53842c5426634e7929541eC2318f3dCF7e"; // Placeholder
  const polAddress = "0x036CbD53842c5426634e7929541eC2318f3dCF7e"; // Placeholder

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
    const initialized = await vault.initialized();
    const depositsPaused = await vault.depositsPaused();
    const totalShares = await vault.totalShares();

    console.log("  Initialized:", initialized);
    console.log("  Deposits paused:", depositsPaused);
    console.log("  Total shares:", ethers.formatEther(totalShares));

    // Save deployment info
    const deploymentInfo = {
      network: "localhost",
      contractAddress: vaultAddress,
      owner: deployedOwner,
      deployer: deployer.address,
      usdcAddress: deployedUSDC,
      polAddress: deployedPOL,
      deploymentTime: new Date().toISOString(),
      transactionHash: vault.deploymentTransaction().hash,
    };

    fs.writeFileSync('deployment-localhost.json', JSON.stringify(deploymentInfo, null, 2));

    console.log("\n🎉 Deployment completed successfully!");
    console.log("📄 Contract Address:", vaultAddress);
    console.log("💾 Deployment info saved to deployment-localhost.json");

    // Now initialize the vault
    console.log("\n🔧 Initializing vault...");
    const targets = [5000, 2500, 2500]; // 50% ETH, 25% USDC, 25% POL

    // Use zero addresses for localhost testing since we don't have real Pyth
    const oracleConfig = {
      pyth: "0x0000000000000000000000000000000000000000",
      ethUsdId: "0x0000000000000000000000000000000000000000000000000000000000000000",
      usdcUsdId: "0x0000000000000000000000000000000000000000000000000000000000000000",
      polUsdId: "0x0000000000000000000000000000000000000000000000000000000000000000"
    };

    const infraConfig = {
      poolManager: "0x0000000000000000000000000000000000000000",
      hook: "0x0000000000000000000000000000000000000000"
    };

    try {
      const initTx = await vault.initialize(targets, oracleConfig, infraConfig);
      await initTx.wait();

      console.log("✅ Vault initialized successfully!");

      // Verify initialization
      const isInitialized = await vault.initialized();
      console.log("  Vault initialized status:", isInitialized);

    } catch (initError) {
      console.error("❌ Vault initialization failed:", initError.message);
    }

    console.log("\n🎊 Localhost deployment and initialization completed!");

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