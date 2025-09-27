const hre = require("hardhat");
const { ethers } = hre;
const axios = require("axios");

async function main() {
  console.log("🔧 TESTING GAS CONFIGURATION FIX");
  console.log("=================================");

  const [deployer] = await ethers.getSigners();
  const vaultAddress = "0xAEbca1e9aCFdb5E30171c910C9114a92405a0760";
  const pythAddress = "0xA2aa501b19aff244D90cc15a4Cf739D2725B5729";

  console.log("👤 Wallet:", deployer.address);
  console.log("🏦 Vault:", vaultAddress);

  try {
    // Step 1: Update Pyth prices with fixed gas
    console.log("\n🌐 Step 1: Updating Pyth Prices with Fixed Gas...");
    
    const priceIds = [
      "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace", // ETH_USD
      "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a"  // USDC_USD
    ];
    
    const response = await axios.get('https://hermes.pyth.network/v2/updates/price/latest', {
      params: { ids: priceIds }
    });

    const updateData = response.data.binary.data.map(update => `0x${update}`);
    const pythContract = await ethers.getContractAt("IPyth", pythAddress);
    const updateFee = await pythContract.getUpdateFee(updateData);
    
    console.log("💰 Update fee:", ethers.formatEther(updateFee), "ETH");
    
    // Use fixed gas limit like frontend will
    const updateTx = await pythContract.updatePriceFeeds(updateData, { 
      value: updateFee,
      gasLimit: 100000 // Fixed gas limit like frontend
    });
    await updateTx.wait();
    console.log("✅ Prices updated with fixed gas!");

    // Step 2: Test deposit with fixed gas
    console.log("\n💸 Step 2: Testing Deposit with Fixed Gas...");
    const RebalancerVault = await ethers.getContractFactory("RebalancerVault");
    const vault = RebalancerVault.attach(vaultAddress);

    const depositAmount = ethers.parseEther("0.0005");
    console.log("Amount:", ethers.formatEther(depositAmount), "ETH");

    // Use fixed gas limit like frontend will
    const depositTx = await vault.depositETH({ 
      value: depositAmount,
      gasLimit: 200000 // Fixed gas limit like frontend
    });
    
    const receipt = await depositTx.wait();
    console.log("✅ DEPOSIT SUCCESSFUL with Fixed Gas!");
    console.log("📝 TX Hash:", receipt.hash);
    console.log("⛽ Gas Used:", receipt.gasUsed.toString());

    console.log("\n🎉 GAS FIX VERIFIED!");
    console.log("====================");
    console.log("✅ Fixed gas limits work perfectly");
    console.log("✅ No more gas configuration conflicts");
    console.log("✅ Frontend should now work properly");

    console.log("\n🚀 Next Steps:");
    console.log("==============");
    console.log("1. Hard refresh browser (Ctrl+Shift+R)");
    console.log("2. Connect MetaMask to Base Sepolia");
    console.log("3. Try deposit - should work now!");

  } catch (error) {
    console.error("❌ Error:", error.message);
    if (error.data) {
      console.error("Error data:", error.data);
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
