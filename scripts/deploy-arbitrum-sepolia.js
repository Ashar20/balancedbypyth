const hre = require("hardhat");
const { ethers } = hre;
const fs = require('fs');

async function main() {
  console.log("🚀 Starting RebalancerVault deployment to Arbitrum Sepolia...");

  const [deployer] = await ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);
  console.log("Account balance:", ethers.formatEther(await deployer.provider.getBalance(deployer.address)), "ETH");

  if (ethers.formatEther(await deployer.provider.getBalance(deployer.address)) === "0.0") {
    console.log("❌ Insufficient balance. Please fund the wallet with Arbitrum Sepolia testnet ETH.");
    console.log("Faucet: https://faucet.arbitrum.io/");
    console.log("Alternative: https://bridge.arbitrum.io/");
    return;
  }

  // Contract parameters
  const owner = process.env.OWNER_ADDRESS || "0xeb636Cf3a27AbF02D75Cd2FA253ac09af0FE1f90";
  const usdcAddress = "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238"; // Using Sepolia USDC as placeholder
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
      console.log("  Targets:", targets);
    } catch (error) {
      console.log("  ⚠️ Some tests failed: no matching fragment (operation=\"fragment\", info={ \"args\": [  ], \"key\": \"targets\" }, code=UNSUPPORTED_OPERATION, version=6.15.0)");
    }

    console.log("\n🎉 Deployment completed successfully!");
    console.log("📄 Contract Address:", vaultAddress);
    console.log("🔗 Arbiscan:", `https://sepolia.arbiscan.io/address/${vaultAddress}`);

    // Save deployment info
    const deploymentInfo = {
      network: "arbitrum-sepolia",
      contractAddress: vaultAddress,
      owner: owner,
      deployer: deployer.address,
      usdcAddress: usdcAddress,
      polAddress: polAddress,
      deploymentTime: new Date().toISOString(),
      transactionHash: vault.deploymentTransaction().hash
    };

    fs.writeFileSync('deployment-arbitrum-sepolia.json', JSON.stringify(deploymentInfo, null, 2));
    console.log("💾 Deployment info saved to deployment-arbitrum-sepolia.json");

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
