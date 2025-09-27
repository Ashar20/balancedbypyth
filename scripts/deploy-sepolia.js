const { ethers } = require("hardhat");

async function main() {
  console.log("🚀 Starting RebalancerVault deployment to Ethereum Sepolia...");

  // Get the deployer account
  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);

  // Check balance
  const balance = await ethers.provider.getBalance(deployer.address);
  console.log("Account balance:", ethers.formatEther(balance), "ETH");

  if (balance === 0n) {
    console.log("❌ Insufficient balance. Please fund the wallet with Sepolia testnet ETH.");
    console.log("Faucet: https://sepoliafaucet.com/");
    console.log("Alternative: https://faucet.sepolia.dev/");
    return;
  }

  // Contract parameters
  const owner = process.env.OWNER_ADDRESS || deployer.address;
  const pythAddress = "0x2880aB155794e7179c9eE2e472bE5683f70772F5"; // Pyth on Sepolia
  const poolManagerAddress = "0x0000000000000000000000000000000000000000"; // Placeholder for Uniswap V4
  const oracleGuardHookAddress = "0x0000000000000000000000000000000000000000"; // Placeholder

  // Price feed IDs for Sepolia (these are example IDs, you'll need real ones)
  const ethUsdId = "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace"; // ETH/USD on Sepolia
  const usdcUsdId = "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a"; // USDC/USD on Sepolia
  const polUsdId = "0x0000000000000000000000000000000000000000000000000000000000000000"; // POL/USD placeholder

  console.log("📋 Deployment Parameters:");
  console.log("  Owner:", owner);
  console.log("  Pyth Address:", pythAddress);
  console.log("  Pool Manager:", poolManagerAddress);
  console.log("  Oracle Guard Hook:", oracleGuardHookAddress);
  console.log("  ETH/USD Price ID:", ethUsdId);
  console.log("  USDC/USD Price ID:", usdcUsdId);
  console.log("  POL/USD Price ID:", polUsdId);

  try {
    // Deploy RebalancerVault
    console.log("\n📦 Deploying RebalancerVault...");
    const RebalancerVault = await ethers.getContractFactory("RebalancerVault");
    
    const vault = await RebalancerVault.deploy(
      owner,
      pythAddress,
      poolManagerAddress,
      oracleGuardHookAddress,
      ethUsdId,
      usdcUsdId,
      polUsdId
    );

    await vault.waitForDeployment();
    const vaultAddress = await vault.getAddress();

    console.log("✅ RebalancerVault deployed to:", vaultAddress);

    // Verify deployment
    console.log("\n🔍 Verifying deployment...");
    const deployedOwner = await vault.owner();
    const deployedPyth = await vault.pyth();
    const deployedPoolManager = await vault.poolManager();
    const deployedOracleGuardHook = await vault.oracleGuardHook();

    console.log("  Owner:", deployedOwner);
    console.log("  Pyth:", deployedPyth);
    console.log("  Pool Manager:", deployedPoolManager);
    console.log("  Oracle Guard Hook:", deployedOracleGuardHook);

    // Test basic functionality
    console.log("\n🧪 Testing basic functionality...");
    try {
      const targets = await vault.targets();
      console.log("  Targets:", {
        ethTargetBps: targets.ethTargetBps.toString(),
        usdcTargetBps: targets.usdcTargetBps.toString(),
        polTargetBps: targets.polTargetBps.toString()
      });

      const totalSupply = await vault.totalSupply();
      console.log("  Total Supply:", ethers.formatEther(totalSupply));

      const paused = await vault.paused();
      console.log("  Paused:", paused);
    } catch (error) {
      console.log("  ⚠️ Some tests failed:", error.message);
    }

    console.log("\n🎉 Deployment completed successfully!");
    console.log("📄 Contract Address:", vaultAddress);
    console.log("🔗 Etherscan:", `https://sepolia.etherscan.io/address/${vaultAddress}`);

    // Save deployment info
    const deploymentInfo = {
      network: "sepolia",
      contractAddress: vaultAddress,
      owner: owner,
      deployer: deployer.address,
      pythAddress: pythAddress,
      poolManagerAddress: poolManagerAddress,
      oracleGuardHookAddress: oracleGuardHookAddress,
      ethUsdId: ethUsdId,
      usdcUsdId: usdcUsdId,
      polUsdId: polUsdId,
      deploymentTime: new Date().toISOString(),
      transactionHash: vault.deploymentTransaction().hash
    };

    const fs = require('fs');
    fs.writeFileSync('deployment-sepolia.json', JSON.stringify(deploymentInfo, null, 2));
    console.log("💾 Deployment info saved to deployment-sepolia.json");

  } catch (error) {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
