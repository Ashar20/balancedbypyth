const hre = require("hardhat");
const { ethers } = hre;
const axios = require("axios");

async function main() {
  console.log("🧪 TESTING EIP-1559 GAS CONFIGURATION");
  console.log("=====================================");

  const [deployer] = await ethers.getSigners();
  const vaultAddress = "0xAEbca1e9aCFdb5E30171c910C9114a92405a0760";
  const pythAddress = "0xA2aa501b19aff244D90cc15a4Cf739D2725B5729";

  console.log("👤 Wallet:", deployer.address);
  console.log("🏦 Vault:", vaultAddress);

  try {
    // Step 1: Update Pyth prices with EIP-1559 gas
    console.log("\n🌐 Step 1: Testing Pyth Update with EIP-1559...");
    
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
    
    // Use EIP-1559 fees (like frontend will)
    const updateTx = await pythContract.updatePriceFeeds(updateData, { 
      value: updateFee,
      gasLimit: 150000,
      maxFeePerGas: ethers.parseUnits('2', 'gwei'),
      maxPriorityFeePerGas: ethers.parseUnits('1', 'gwei')
    });
    
    const updateReceipt = await updateTx.wait();
    console.log("✅ Pyth update successful with EIP-1559!");
    console.log("📝 Update TX:", updateReceipt.hash);

    // Step 2: Test deposit with EIP-1559 gas
    console.log("\n💸 Step 2: Testing Deposit with EIP-1559...");
    const RebalancerVault = await ethers.getContractFactory("RebalancerVault");
    const vault = RebalancerVault.attach(vaultAddress);

    const depositAmount = ethers.parseEther("0.0003");
    console.log("Amount:", ethers.formatEther(depositAmount), "ETH");

    // Use EIP-1559 fees (like frontend will)
    const depositTx = await vault.depositETH({ 
      value: depositAmount,
      gasLimit: 200000,
      maxFeePerGas: ethers.parseUnits('2', 'gwei'),
      maxPriorityFeePerGas: ethers.parseUnits('1', 'gwei')
    });
    
    const depositReceipt = await depositTx.wait();
    console.log("✅ DEPOSIT SUCCESSFUL with EIP-1559!");
    console.log("📝 Deposit TX:", depositReceipt.hash);
    console.log("⛽ Gas Used:", depositReceipt.gasUsed.toString());

    console.log("\n🎉 EIP-1559 GAS CONFIGURATION WORKS!");
    console.log("====================================");
    console.log("✅ No more gas conflicts");
    console.log("✅ Only EIP-1559 fees used");
    console.log("✅ No legacy gasPrice conflicts");
    console.log("✅ Frontend should now work perfectly!");

    console.log("\n🚀 Final Steps:");
    console.log("===============");
    console.log("1. Hard refresh browser (Ctrl+Shift+R)");
    console.log("2. Connect MetaMask to Base Sepolia");
    console.log("3. Try deposit - should work now!");
    console.log("4. Look for 'FORCED Network Config' logs showing wallet connection");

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
