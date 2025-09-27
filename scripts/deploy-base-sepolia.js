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
  const polAddress = process.env.POL_ADDRESS || "0x036CbD53842c5426634e7929541eC2318f3dCF7e"; // Using USDC as POL placeholder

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
      const totalShares = await vault.totalShares();
      console.log("  Total Shares:", totalShares.toString());
      
      const depositsPaused = await vault.depositsPaused();
      console.log("  Deposits Paused:", depositsPaused);
      
      const initialized = await vault.initialized();
      console.log("  Initialized:", initialized);
    } catch (error) {
      console.log("  ⚠️ Some tests failed:", error.message);
    }

    console.log("\n🎉 Deployment completed successfully!");
    console.log("📄 Contract Address:", vaultAddress);
    console.log("🔗 BaseScan:", `https://sepolia.basescan.org/address/${vaultAddress}`);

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

    // Next steps
    console.log("\n📋 Next Steps:");
    console.log("1. Initialize vault with Pyth oracle configuration");
    console.log("2. Set target allocations");
    console.log("3. Test staking with real Pyth price feeds");
    console.log("4. Update frontend to use Base Sepolia");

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
