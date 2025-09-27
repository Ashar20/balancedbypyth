const hre = require("hardhat");

async function main() {
  console.log("🚀 Starting RebalancerVault deployment...");

  // Get deployer account
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);
  console.log("Account balance:", (await deployer.provider.getBalance(deployer.address)).toString());

  // Check if we have environment variables for real deployment
  const USDC = process.env.USDC_ADDRESS || "0x..."; // Replace with actual USDC address
  const POL = process.env.POL_ADDRESS || "0x...";  // Replace with actual POL address
  const OWNER = process.env.OWNER_ADDRESS || deployer.address;

  console.log("📋 Deployment parameters:");
  console.log(`  USDC: ${USDC}`);
  console.log(`  POL: ${POL}`);
  console.log(`  Owner: ${OWNER}`);

  // Validate addresses
  if (USDC === "0x..." || POL === "0x...") {
    console.log("❌ Please set proper token addresses in environment variables");
    console.log("   USDC_ADDRESS=0x...");
    console.log("   POL_ADDRESS=0x...");
    process.exit(1);
  }

  // Deploy RebalancerVault
  console.log("📦 Deploying RebalancerVault contract...");
  const RebalancerVault = await hre.ethers.getContractFactory("RebalancerVault");
  const vault = await RebalancerVault.deploy(USDC, POL, OWNER);

  console.log("⏳ Waiting for deployment confirmation...");
  await vault.waitForDeployment();

  const vaultAddress = await vault.getAddress();
  console.log(`✅ RebalancerVault deployed to: ${vaultAddress}`);

  // Initialize the vault (optional - can be done later)
  const shouldInitialize = process.env.INITIALIZE_VAULT === "true";
  
  if (shouldInitialize) {
    console.log("🔧 Initializing vault...");

    // Oracle configuration - these should be real addresses
    const oracleConfig = {
      pyth: process.env.PYTH_ORACLE || "0x...",
      ethUsdId: process.env.ETH_USD_PRICE_ID || "0x...",
      usdcUsdId: process.env.USDC_USD_PRICE_ID || "0x...",
      polUsdId: process.env.POL_USD_PRICE_ID || "0x...",
    };

    // Infrastructure configuration
    const infraConfig = {
      poolManager: process.env.UNISWAP_V4_POOL_MANAGER || "0x...",
      hook: process.env.ORACLE_GUARD_HOOK || "0x...",
    };

    // Target allocations: 50% ETH, 25% USDC, 25% POL
    const targets = [5000, 2500, 2500]; // In basis points

    try {
      const initTx = await vault.initialize(targets, oracleConfig, infraConfig);
      console.log("⏳ Waiting for initialization confirmation...");
      await initTx.wait();
      console.log("✅ Vault initialized successfully!");
    } catch (error) {
      console.log("❌ Initialization failed:", error.message);
      console.log("⚠️ You can initialize the vault later using the initialize() function");
    }
  } else {
    console.log("⏭️ Skipping initialization (set INITIALIZE_VAULT=true to initialize)");
  }

  console.log("\n🎉 Deployment completed successfully!");
  console.log(`📄 Contract address: ${vaultAddress}`);
  console.log(`🌐 Network: ${hre.network.name}`);
  console.log(`📊 Chain ID: ${hre.network.config.chainId}`);
  console.log(`👤 Deployer: ${deployer.address}`);

  // Test basic functionality
  console.log("\n🧪 Testing basic functionality...");
  
  try {
    const totalShares = await vault.totalShares();
    console.log(`📊 Total shares: ${totalShares}`);
    
    const owner = await vault.owner();
    console.log(`👤 Owner: ${owner}`);
    
    const initialized = await vault.initialized();
    console.log(`🔧 Initialized: ${initialized}`);
    
    console.log(`✅ Basic functionality test passed!`);
    
  } catch (error) {
    console.log("⚠️ Some tests failed:", error.message);
  }

  // Save deployment info
  const deploymentInfo = {
    contract: "RebalancerVault",
    address: vaultAddress,
    network: hre.network.name,
    chainId: hre.network.config.chainId,
    deployer: deployer.address,
    timestamp: new Date().toISOString(),
    parameters: {
      USDC,
      POL,
      OWNER,
    },
    etherscan: {
      url: `https://etherscan.io/address/${vaultAddress}`,
      verifyCommand: `npx hardhat verify --network ${hre.network.name} ${vaultAddress} "${USDC}" "${POL}" "${OWNER}"`
    }
  };

  const fs = require("fs");
  const deploymentsDir = "./deployments";
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir);
  }

  const filename = `${deploymentsDir}/${hre.network.name}-${Date.now()}.json`;
  fs.writeFileSync(filename, JSON.stringify(deploymentInfo, null, 2));
  console.log(`💾 Deployment info saved to: ${filename}`);

  console.log("\n📋 Next steps:");
  console.log("1. Verify contract on block explorer (if supported)");
  console.log("2. Initialize vault with proper oracle and infrastructure addresses");
  console.log("3. Set up keeper for automated rebalancing");
  console.log("4. Test deposit/withdrawal functionality");
  console.log("5. Monitor vault performance");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });
