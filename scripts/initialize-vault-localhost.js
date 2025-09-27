const { ethers } = require("hardhat");
const fs = require('fs');

async function main() {
  console.log("🔧 Initializing vault on localhost...");

  // Get all signers - hardhat provides 20 accounts
  const signers = await ethers.getSigners();
  console.log("Available accounts:");
  for (let i = 0; i < Math.min(5, signers.length); i++) {
    console.log(`  ${i}: ${signers[i].address}`);
  }

  // Load deployment info
  const deploymentInfo = JSON.parse(fs.readFileSync('deployment-base-sepolia.json', 'utf8'));
  const contractAddress = deploymentInfo.contractAddress;
  const owner = deploymentInfo.owner;

  console.log("\n📋 Configuration:");
  console.log("  Contract Address:", contractAddress);
  console.log("  Expected Owner:", owner);

  // Get contract instance
  const RebalancerVault = await ethers.getContractFactory("RebalancerVault");
  const vault = RebalancerVault.attach(contractAddress);

  try {
    // Try to find the owner account among the signers
    let ownerSigner = null;
    for (const signer of signers) {
      if (signer.address.toLowerCase() === owner.toLowerCase()) {
        ownerSigner = signer;
        break;
      }
    }

    if (!ownerSigner) {
      console.log("❌ Owner account not found in available signers");
      console.log("   Trying with deployer account anyway...");
      ownerSigner = signers[0]; // Use first account as fallback
    } else {
      console.log("✅ Found owner account:", ownerSigner.address);
    }

    // Connect to contract with owner account
    const vaultAsOwner = vault.connect(ownerSigner);

    // Check if already initialized
    const initialized = await vaultAsOwner.initialized();
    console.log("  Vault initialized:", initialized);

    if (initialized) {
      console.log("✅ Vault is already initialized");
      return;
    }

    // Configuration parameters for localhost (no Pyth needed)
    console.log("\n📋 Initialization Parameters:");
    console.log("  Targets: [5000, 2500, 2500] (50% ETH, 25% USDC, 25% POL)");

    // Initialize the vault with minimal config for localhost
    console.log("\n🚀 Initializing vault...");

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

    const tx = await vaultAsOwner.initialize(targets, oracleConfig, infraConfig);
    console.log("  Transaction sent:", tx.hash);

    console.log("⏳ Waiting for confirmation...");
    await tx.wait();

    console.log("✅ Vault initialized successfully!");

    // Verify initialization
    const isInitialized = await vaultAsOwner.initialized();
    console.log("  Vault initialized status:", isInitialized);

    const depositsPaused = await vaultAsOwner.depositsPaused();
    console.log("  Deposits paused:", depositsPaused);

    console.log("\n🎉 Vault initialization completed!");
    console.log("📄 Contract Address:", contractAddress);

  } catch (error) {
    console.error("❌ Initialization failed:", error);

    if (error.message.includes("VaultAlreadyInitialized")) {
      console.log("💡 Vault is already initialized");
    } else if (error.message.includes("InvalidAddress")) {
      console.log("💡 Invalid address provided");
    } else if (error.message.includes("TargetSumNot10000")) {
      console.log("💡 Target allocations must sum to 100%");
    } else if (error.message.includes("NotOwner")) {
      console.log("💡 Only the contract owner can initialize the vault");
      console.log("   Expected owner:", owner);
      console.log("   Current signer:", ownerSigner?.address);
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });