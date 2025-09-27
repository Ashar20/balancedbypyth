const hre = require("hardhat");
const { ethers } = hre;

async function main() {
  console.log("🔍 TESTING FRONTEND CONTRACT ACCESS");
  console.log("==================================");

  const [deployer] = await ethers.getSigners();
  const vaultAddress = "0xAEbca1e9aCFdb5E30171c910C9114a92405a0760";

  console.log("📋 Testing from same wallet that frontend uses:");
  console.log("Wallet:", deployer.address);
  console.log("Contract:", vaultAddress);
  console.log("Network: Base Sepolia (84532)");

  try {
    const RebalancerVault = await ethers.getContractFactory("RebalancerVault");
    const vault = RebalancerVault.attach(vaultAddress);

    console.log("\n🧪 Testing contract reads (same as frontend):");
    console.log("==============================================");

    // Test the exact same calls the frontend makes
    console.log("1. Testing initialized()...");
    const initialized = await vault.initialized();
    console.log("   ✅ initialized:", initialized);

    console.log("2. Testing depositsPaused()...");
    const depositsPaused = await vault.depositsPaused();
    console.log("   ✅ depositsPaused:", depositsPaused);

    console.log("3. Testing owner()...");
    const owner = await vault.owner();
    console.log("   ✅ owner:", owner);

    console.log("4. Testing totalShares()...");
    const totalShares = await vault.totalShares();
    console.log("   ✅ totalShares:", ethers.formatEther(totalShares));

    console.log("\n🎯 FRONTEND SHOULD SEE:");
    console.log("======================");
    console.log("✅ initialized: true");
    console.log("✅ depositsPaused: false");
    console.log("✅ Vault Status: Initialized");
    console.log("✅ Multi-token staking ready");

    console.log("\n💡 If frontend still shows 'undefined':");
    console.log("=====================================");
    console.log("1. Check MetaMask is on Base Sepolia (84532)");
    console.log("2. Check wallet is connected");
    console.log("3. Check browser console for errors");
    console.log("4. Try refreshing the page");

  } catch (error) {
    console.error("❌ Contract access failed:", error.message);
    console.log("\n🔧 This might be why frontend shows 'undefined'");
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
