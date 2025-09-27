const hre = require("hardhat");

async function main() {
  console.log("🚀 Starting RebalancerVault test deployment...");

  // Get the first account from Hardhat's test accounts
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);

  // Test addresses for local development
  const USDC = "0x1234567890123456789012345678901234567890"; // Mock USDC address
  const POL = "0x2345678901234567890123456789012345678901";  // Mock POL address
  const OWNER = deployer.address; // Use deployer as owner

  console.log("📋 Deployment parameters:");
  console.log(`  USDC: ${USDC}`);
  console.log(`  POL: ${POL}`);
  console.log(`  Owner: ${OWNER}`);

  // Deploy RebalancerVault
  const RebalancerVault = await hre.ethers.getContractFactory("RebalancerVault");
  const vault = await RebalancerVault.deploy(USDC, POL, OWNER);

  await vault.waitForDeployment();

  const vaultAddress = await vault.getAddress();
  console.log(`✅ RebalancerVault deployed to: ${vaultAddress}`);

  // Initialize the vault with test parameters
  console.log("🔧 Initializing vault...");

  // Test Oracle configuration
  const oracleConfig = {
    pyth: "0x3456789012345678901234567890123456789012", // Mock Pyth oracle
    ethUsdId: "0x4567890123456789012345678901234567890123", // Mock ETH/USD price feed ID
    usdcUsdId: "0x5678901234567890123456789012345678901234", // Mock USDC/USD price feed ID
    polUsdId: "0x6789012345678901234567890123456789012345", // Mock POL/USD price feed ID
  };

  // Test Infrastructure configuration
  const infraConfig = {
    poolManager: "0x7890123456789012345678901234567890123456", // Mock Uniswap V4 PoolManager
    hook: "0x8901234567890123456789012345678901234567", // Mock Oracle Guard Hook
  };

  // Target allocations: 50% ETH, 25% USDC, 25% POL
  const targets = [5000, 2500, 2500]; // In basis points

  try {
    const initTx = await vault.initialize(targets, oracleConfig, infraConfig);
    await initTx.wait();
    console.log("✅ Vault initialized successfully!");
  } catch (error) {
    console.log("⚠️ Initialization failed (expected for test):", error.message);
  }

  console.log("\n🎉 Test deployment completed!");
  console.log(`📄 Contract address: ${vaultAddress}`);
  console.log(`🌐 Network: ${hre.network.name}`);
  console.log(`📊 Chain ID: ${hre.network.config.chainId}`);

  // Test basic functionality
  console.log("\n🧪 Testing basic functionality...");
  
  try {
    const totalShares = await vault.totalShares();
    console.log(`📊 Total shares: ${totalShares}`);
    
    const owner = await vault.owner();
    console.log(`👤 Owner: ${owner}`);
    
    const initialized = await vault.initialized();
    console.log(`🔧 Initialized: ${initialized}`);
    
    const targetsArray = await vault.targets();
    console.log(`🎯 Targets: [${targetsArray[0]}, ${targetsArray[1]}, ${targetsArray[2]}] bps`);
    
  } catch (error) {
    console.log("⚠️ Some tests failed:", error.message);
  }

  console.log("\n✨ Test deployment and basic functionality check completed!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Test deployment failed:", error);
    process.exit(1);
  });
