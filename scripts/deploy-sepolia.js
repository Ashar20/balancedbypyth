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
  const owner = process.env.OWNER_ADDRESS || "0xeb636Cf3a27AbF02D75Cd2FA253ac09af0FE1f90";
  const usdcAddress = "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238"; // USDC on Sepolia
  const polAddress = "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238"; // Using USDC as POL placeholder for testing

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
      usdcAddress: usdcAddress,
      polAddress: polAddress,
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
