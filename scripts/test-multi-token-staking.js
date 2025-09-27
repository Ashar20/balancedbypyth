const hre = require("hardhat");
const { ethers } = hre;
const axios = require("axios");

async function main() {
  console.log("🧪 Testing Multi-Token Staking & Weightage on Base Sepolia...");

  const [deployer] = await ethers.getSigners();
  console.log("Testing with account:", deployer.address);

  const vaultAddress = "0xAEbca1e9aCFdb5E30171c910C9114a92405a0760";
  const pythAddress = "0xA2aa501b19aff244D90cc15a4Cf739D2725B5729";

  const RebalancerVault = await ethers.getContractFactory("RebalancerVault");
  const vault = RebalancerVault.attach(vaultAddress);

  try {
    console.log("\n🔍 Current Vault Status...");
    const isInitialized = await vault.initialized();
    const totalShares = await vault.totalShares();
    console.log("  Initialized:", isInitialized);
    console.log("  Total Shares:", ethers.formatEther(totalShares));

    // Update Pyth prices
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
    
    const updateTx = await pythContract.updatePriceFeeds(updateData, { value: updateFee });
    await updateTx.wait();
    console.log("✅ Pyth prices updated!");

    // Check total assets and current allocation
    console.log("\n💰 Vault Assets & Allocation...");
    const totalAssets = await vault.getTotalAssets();
    console.log("  Total Assets (USD):", ethers.formatEther(totalAssets));

    // Get current balances
    const ethBalance = await ethers.provider.getBalance(vaultAddress);
    const usdcContract = await ethers.getContractAt("IERC20", "0x036CbD53842c5426634e7929541eC2318f3dCF7e");
    const usdcBalance = await usdcContract.balanceOf(vaultAddress);
    
    console.log("  ETH Balance:", ethers.formatEther(ethBalance), "ETH");
    console.log("  USDC Balance:", ethers.formatUnits(usdcBalance, 6), "USDC");

    // Test ETH staking
    console.log("\n🚀 Testing ETH Staking...");
    const ethAmount = ethers.parseEther("0.001");
    const userSharesBefore = await vault.balanceOf(deployer.address);
    
    console.log("  Staking:", ethers.formatEther(ethAmount), "ETH");
    console.log("  User shares before:", ethers.formatEther(userSharesBefore));
    
    const stakeTx = await vault.depositETH({ value: ethAmount });
    await stakeTx.wait();
    
    const userSharesAfter = await vault.balanceOf(deployer.address);
    const newShares = userSharesAfter - userSharesBefore;
    
    console.log("✅ ETH staking successful!");
    console.log("  User shares after:", ethers.formatEther(userSharesAfter));
    console.log("  New shares received:", ethers.formatEther(newShares));

    // Final vault status
    console.log("\n📊 Final Vault Status...");
    const finalTotalAssets = await vault.getTotalAssets();
    const finalTotalShares = await vault.totalShares();
    
    console.log("  Final Total Assets:", ethers.formatEther(finalTotalAssets), "USD");
    console.log("  Final Total Shares:", ethers.formatEther(finalTotalShares));
    
    // Calculate share value
    if (finalTotalShares > 0n) {
      const shareValue = finalTotalAssets * ethers.parseEther("1") / finalTotalShares;
      console.log("  Share Value:", ethers.formatEther(shareValue), "USD per share");
    }

  } catch (error) {
    console.error("❌ Test failed:", error.message);
    if (error.data) {
      console.error("Error data:", error.data);
    }
  }

  console.log("\n🎉 Multi-token staking test completed!");
  console.log("🔗 Vault Contract: https://sepolia.basescan.org/address/" + vaultAddress);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
