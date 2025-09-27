const hre = require("hardhat");
const { ethers } = hre;
const axios = require("axios");

async function main() {
  console.log("🧪 Testing Fixed RebalancerVault on Base Sepolia...");

  const [deployer] = await ethers.getSigners();
  console.log("Testing with account:", deployer.address);

  const vaultAddress = "0xAEbca1e9aCFdb5E30171c910C9114a92405a0760";
  const pythAddress = "0xA2aa501b19aff244D90cc15a4Cf739D2725B5729";

  const RebalancerVault = await ethers.getContractFactory("RebalancerVault");
  const vault = RebalancerVault.attach(vaultAddress);

  try {
    console.log("\n🔍 Checking vault status...");
    const isInitialized = await vault.initialized();
    const depositsPaused = await vault.depositsPaused();
    console.log("  Initialized:", isInitialized);
    console.log("  Deposits paused:", depositsPaused);

    // Update Pyth prices first
    console.log("\n🌐 Updating Pyth prices...");
    const priceIds = [
      "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace", // ETH/USD
      "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a"  // USDC/USD
    ];
    
    const response = await axios.get('https://hermes.pyth.network/v2/updates/price/latest', {
      params: { ids: priceIds }
    });

    const updateData = response.data.binary.data.map(data => '0x' + data);
    
    const pythContract = await ethers.getContractAt("IPyth", pythAddress);
    const updateFee = await pythContract.getUpdateFee(updateData);
    console.log("  Update fee:", ethers.formatEther(updateFee), "ETH");

    const updateTx = await pythContract.updatePriceFeeds(updateData, { value: updateFee });
    await updateTx.wait();
    console.log("✅ Pyth prices updated successfully!");

    // Now test getTotalAssets with the fixed math
    console.log("\n💰 Testing getTotalAssets with fixed math...");
    const totalAssets = await vault.getTotalAssets();
    console.log("✅ Total assets:", ethers.formatEther(totalAssets), "USD");

    // Test a small ETH deposit
    console.log("\n🚀 Testing small ETH deposit...");
    const depositAmount = ethers.parseEther("0.001");
    console.log("  Depositing:", ethers.formatEther(depositAmount), "ETH");
    
    const balanceBefore = await ethers.provider.getBalance(deployer.address);
    console.log("  ETH balance before:", ethers.formatEther(balanceBefore), "ETH");

    const depositTx = await vault.depositETH({ value: depositAmount });
    await depositTx.wait();
    console.log("✅ ETH deposit successful!");

    const balanceAfter = await ethers.provider.getBalance(deployer.address);
    const userShares = await vault.balanceOf(deployer.address);
    console.log("  ETH balance after:", ethers.formatEther(balanceAfter), "ETH");
    console.log("  User shares:", ethers.formatEther(userShares));

    // Final check of total assets
    const finalTotalAssets = await vault.getTotalAssets();
    console.log("  Final total assets:", ethers.formatEther(finalTotalAssets), "USD");

  } catch (error) {
    console.error("❌ Test failed:", error.message);
  }

  console.log("\n🎉 Fixed vault test completed!");
  console.log("🔗 Vault Contract: https://sepolia.basescan.org/address/" + vaultAddress);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
