const hre = require("hardhat");
const { ethers } = hre;
const axios = require("axios");

async function main() {
  console.log("🧪 TESTING FRONTEND PYTH UPDATE FLOW");
  console.log("====================================");

  const [deployer] = await ethers.getSigners();
  const pythAddress = "0xA2aa501b19aff244D90cc15a4Cf739D2725B5729";
  const vaultAddress = "0xAEbca1e9aCFdb5E30171c910C9114a92405a0760";

  console.log("👤 Wallet:", deployer.address);
  console.log("🔮 Pyth Contract:", pythAddress);
  console.log("🏦 Vault Contract:", vaultAddress);

  try {
    // Step 1: Test the exact same flow as frontend
    console.log("\n🌐 Step 1: Fetching from Hermes (same as frontend)...");
    
    const priceIds = [
      "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace", // ETH_USD
      "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a"  // USDC_USD
    ];
    
    const response = await axios.get('https://hermes.pyth.network/v2/updates/price/latest', {
      params: { ids: priceIds },
      timeout: 10000
    });

    if (!response.data?.binary?.data) {
      throw new Error('No price data received from Hermes');
    }

    const updateData = response.data.binary.data.map(update => `0x${update}`);
    console.log("✅ Fetched", updateData.length, "price updates");

    // Step 2: Test Pyth contract interaction
    console.log("\n🔮 Step 2: Testing Pyth Contract...");
    const pythContract = await ethers.getContractAt("IPyth", pythAddress);
    
    const updateFee = await pythContract.getUpdateFee(updateData);
    console.log("💰 Update fee:", ethers.formatEther(updateFee), "ETH");

    const updateTx = await pythContract.updatePriceFeeds(updateData, { value: updateFee });
    await updateTx.wait();
    console.log("✅ Pyth prices updated successfully!");

    // Step 3: Test immediate deposit (like frontend would do)
    console.log("\n🚀 Step 3: Testing Immediate Deposit...");
    const RebalancerVault = await ethers.getContractFactory("RebalancerVault");
    const vault = RebalancerVault.attach(vaultAddress);

    const depositAmount = ethers.parseEther("0.00005");
    console.log("💸 Attempting deposit:", ethers.formatEther(depositAmount), "ETH");

    const tx = await vault.depositETH({ value: depositAmount });
    const receipt = await tx.wait();
    
    console.log("✅ DEPOSIT SUCCESSFUL!");
    console.log("📝 TX Hash:", receipt.hash);
    console.log("⛽ Gas Used:", receipt.gasUsed.toString());

    console.log("\n🎉 FRONTEND FLOW WORKS!");
    console.log("======================");
    console.log("✅ Hermes API working");
    console.log("✅ Pyth contract working");  
    console.log("✅ Deposit working after price update");
    console.log("✅ The frontend logic is correct");

    console.log("\n🔧 Frontend Debug Steps:");
    console.log("========================");
    console.log("1. Check if MetaMask is on Base Sepolia (84532)");
    console.log("2. Check if wallet is connected");
    console.log("3. Check browser console for Hermes API errors");
    console.log("4. Check if price update transaction is being sent");
    console.log("5. Ensure deposit happens AFTER price update completes");

  } catch (error) {
    console.error("❌ Error:", error.message);
    if (error.response) {
      console.error("API Response:", error.response.status, error.response.statusText);
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
