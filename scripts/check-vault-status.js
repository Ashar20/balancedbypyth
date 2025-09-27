const hre = require("hardhat");
const { ethers } = hre;
const fs = require('fs');

async function main() {
  console.log("🔍 Checking RebalancerVault status on Base Sepolia...");

  const [deployer] = await ethers.getSigners();
  console.log("Checking with account:", deployer.address);

  // Load deployment info based on network
  let deploymentInfo;
  const networkName = hre.network.name;

  if (networkName === 'base-sepolia') {
    deploymentInfo = JSON.parse(fs.readFileSync('deployment-base-sepolia.json', 'utf8'));
    console.log("Using base-sepolia deployment");
  } else {
    try {
      deploymentInfo = JSON.parse(fs.readFileSync('deployment-localhost.json', 'utf8'));
      console.log("Using localhost deployment");
    } catch (error) {
      deploymentInfo = JSON.parse(fs.readFileSync('deployment-base-sepolia.json', 'utf8'));
      console.log("Fallback to base-sepolia deployment");
    }
  }
  const vaultAddress = deploymentInfo.contractAddress;

  console.log("\n📋 Configuration:");
  console.log("  Vault Address:", vaultAddress);

  // Use a minimal ABI to avoid function signature issues
  const minimalVaultABI = [
    "function owner() external view returns (address)",
    "function initialized() external view returns (bool)",
    "function depositsPaused() external view returns (bool)",
    "function totalShares() external view returns (uint256)",
    "function USDC() external view returns (address)",
    "function POL() external view returns (address)"
  ];

  const vault = new ethers.Contract(vaultAddress, minimalVaultABI, deployer);

  try {
    console.log("\n🔍 Basic vault information...");
    
    const owner = await vault.owner();
    console.log("  Owner:", owner);
    
    const usdc = await vault.USDC();
    console.log("  USDC:", usdc);
    
    const pol = await vault.POL();
    console.log("  POL:", pol);

    const isInitialized = await vault.initialized();
    console.log("  Initialized:", isInitialized);

    const depositsPaused = await vault.depositsPaused();
    console.log("  Deposits paused:", depositsPaused);

    const totalShares = await vault.totalShares();
    console.log("  Total shares:", ethers.formatEther(totalShares));

    // Check why initialization might have failed
    if (!isInitialized) {
      console.log("\n❌ Vault is not initialized!");
      console.log("💡 This means the initialize() call in deployment didn't work properly");
      console.log("💡 We need to call initialize() manually");
    } else {
      console.log("\n✅ Vault is properly initialized!");
    }

    // Check contract balance
    const contractBalance = await deployer.provider.getBalance(vaultAddress);
    console.log("  Contract ETH balance:", ethers.formatEther(contractBalance), "ETH");

  } catch (error) {
    console.error("❌ Failed to check vault status:", error.message);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
