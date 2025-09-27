const { ethers } = require("hardhat");
const fs = require('fs');

async function main() {
  console.log("🔍 Debugging USDC setup...");

  const [deployer] = await ethers.getSigners();
  console.log("Testing with account:", deployer.address);

  // Load deployment info
  const deploymentInfo = JSON.parse(fs.readFileSync('deployment-base-sepolia.json', 'utf8'));
  const vaultAddress = deploymentInfo.contractAddress;
  const usdcAddress = deploymentInfo.usdcAddress;

  console.log("\n📋 Configuration:");
  console.log("  Vault Address:", vaultAddress);
  console.log("  USDC Address:", usdcAddress);

  // Test USDC contract
  console.log("\n💵 Testing USDC contract...");
  const usdcABI = [
    "function balanceOf(address owner) view returns (uint256)",
    "function decimals() view returns (uint8)",
    "function symbol() view returns (string)"
  ];

  try {
    const usdc = new ethers.Contract(usdcAddress, usdcABI, deployer);

    const balance = await usdc.balanceOf(deployer.address);
    const decimals = await usdc.decimals();
    const symbol = await usdc.symbol();

    console.log("✅ USDC contract working:");
    console.log("  Balance:", ethers.formatUnits(balance, decimals), symbol);
    console.log("  Decimals:", decimals);

  } catch (error) {
    console.log("❌ USDC contract failed:", error.message);
  }

  // Test vault contract step by step
  console.log("\n🏦 Testing vault contract...");
  const vaultABI = [
    "function initialized() external view returns (bool)",
    "function depositsPaused() external view returns (bool)",
    "function totalShares() external view returns (uint256)",
    "function balanceOf(address account) external view returns (uint256)"
  ];

  try {
    const vault = new ethers.Contract(vaultAddress, vaultABI, deployer);

    console.log("Testing initialized()...");
    const initialized = await vault.initialized();
    console.log("✅ Initialized:", initialized);

    console.log("Testing depositsPaused()...");
    const depositsPaused = await vault.depositsPaused();
    console.log("✅ Deposits paused:", depositsPaused);

    console.log("Testing totalShares()...");
    const totalShares = await vault.totalShares();
    console.log("✅ Total shares:", ethers.formatEther(totalShares));

    console.log("Testing balanceOf()...");
    const userShares = await vault.balanceOf(deployer.address);
    console.log("✅ User shares:", ethers.formatEther(userShares));

  } catch (error) {
    console.log("❌ Vault contract failed:", error.message);
    console.log("Stack:", error.stack);
  }

  console.log("\n🎯 Next steps for USDC staking:");
  console.log("1. Ensure you have USDC tokens ✅");
  console.log("2. Approve vault to spend USDC");
  console.log("3. Call depositUSDC(amount)");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });