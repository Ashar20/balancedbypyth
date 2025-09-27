const hre = require("hardhat");

async function main() {
  console.log("🚀 Starting RebalancerVault deployment...");

  // Contract addresses for Unichain Sepolia
  const USDC = "0x..."; // Replace with actual USDC address on Unichain
  const POL = "0x...";  // Replace with actual POL address on Unichain
  const OWNER = process.env.OWNER_ADDRESS || "0x..."; // Replace with owner address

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

  // Initialize the vault with default parameters
  console.log("🔧 Initializing vault...");

  // Oracle configuration (replace with actual Pyth oracle addresses)
  const oracleConfig = {
    pyth: "0x...", // Pyth oracle address
    ethUsdId: "0x...", // ETH/USD price feed ID
    usdcUsdId: "0x...", // USDC/USD price feed ID
    polUsdId: "0x...", // POL/USD price feed ID
  };

  // Infrastructure configuration
  const infraConfig = {
    poolManager: "0x...", // Uniswap V4 PoolManager address
    hook: "0x...", // Oracle Guard Hook address
  };

  // Target allocations: 50% ETH, 25% USDC, 25% POL
  const targets = [5000, 2500, 2500]; // In basis points

  const initTx = await vault.initialize(targets, oracleConfig, infraConfig);
  await initTx.wait();

  console.log("✅ Vault initialized successfully!");

  // Verify contract on block explorer (optional)
  if (hre.network.name !== "hardhat") {
    console.log("🔍 Verifying contract on block explorer...");
    try {
      await hre.run("verify:verify", {
        address: vaultAddress,
        constructorArguments: [USDC, POL, OWNER],
      });
      console.log("✅ Contract verified successfully!");
    } catch (error) {
      console.log("⚠️ Contract verification failed:", error.message);
    }
  }

  console.log("\n🎉 Deployment completed successfully!");
  console.log(`📄 Contract address: ${vaultAddress}`);
  console.log(`🌐 Network: ${hre.network.name}`);
  console.log(`📊 Chain ID: ${hre.network.config.chainId}`);

  // Save deployment info
  const deploymentInfo = {
    contract: "RebalancerVault",
    address: vaultAddress,
    network: hre.network.name,
    chainId: hre.network.config.chainId,
    deployer: await hre.ethers.provider.getSigner().getAddress(),
    timestamp: new Date().toISOString(),
    parameters: {
      USDC,
      POL,
      OWNER,
      targets,
      oracleConfig,
      infraConfig,
    },
  };

  const fs = require("fs");
  const deploymentsDir = "./deployments";
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir);
  }

  const filename = `${deploymentsDir}/${hre.network.name}-${Date.now()}.json`;
  fs.writeFileSync(filename, JSON.stringify(deploymentInfo, null, 2));
  console.log(`💾 Deployment info saved to: ${filename}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });
