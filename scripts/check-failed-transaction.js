const hre = require("hardhat");
const { ethers } = hre;

async function main() {
  console.log("🔍 CHECKING FAILED TRANSACTION");
  console.log("==============================");

  const txHash = "0x2f38cf40225968545f08eff96e340df6b6857a71381f0a6a335807ed11d051e5";
  const vaultAddress = "0xAEbca1e9aCFdb5E30171c910C9114a92405a0760";

  try {
    console.log("📝 Transaction Hash:", txHash);
    console.log("🏦 Vault Address:", vaultAddress);
    console.log("🌐 Network: Base Sepolia");

    // Get transaction details
    console.log("\n📊 Fetching Transaction Details...");
    const tx = await ethers.provider.getTransaction(txHash);
    
    if (!tx) {
      console.log("❌ Transaction not found on Base Sepolia");
      console.log("💡 This might mean:");
      console.log("   - Transaction was sent to wrong network");
      console.log("   - Transaction hash is incorrect");
      console.log("   - Transaction is still pending");
      return;
    }

    console.log("✅ Transaction found!");
    console.log("From:", tx.from);
    console.log("To:", tx.to);
    console.log("Value:", ethers.formatEther(tx.value), "ETH");
    console.log("Gas Limit:", tx.gasLimit.toString());
    console.log("Gas Price:", ethers.formatUnits(tx.gasPrice, "gwei"), "gwei");

    // Get transaction receipt
    console.log("\n📋 Getting Transaction Receipt...");
    const receipt = await ethers.provider.getTransactionReceipt(txHash);
    
    if (!receipt) {
      console.log("⏳ Transaction is still pending");
      return;
    }

    console.log("Status:", receipt.status === 1 ? "✅ SUCCESS" : "❌ FAILED");
    console.log("Gas Used:", receipt.gasUsed.toString());
    console.log("Block Number:", receipt.blockNumber);

    if (receipt.status === 0) {
      console.log("\n💥 TRANSACTION FAILED!");
      
      // Try to get revert reason
      try {
        await ethers.provider.call(tx, tx.blockNumber);
      } catch (error) {
        console.log("🔍 Revert Reason:", error.reason || error.message);
        
        if (error.data) {
          console.log("🔍 Error Data:", error.data);
        }
      }
    }

    // Check current vault state
    console.log("\n🏦 Current Vault State:");
    const RebalancerVault = await ethers.getContractFactory("RebalancerVault");
    const vault = RebalancerVault.attach(vaultAddress);

    const initialized = await vault.initialized();
    const depositsPaused = await vault.depositsPaused();
    
    console.log("✅ Initialized:", initialized);
    console.log("✅ Deposits Paused:", depositsPaused);

    if (!initialized) {
      console.log("❌ VAULT NOT INITIALIZED - This could be the issue!");
    }

    if (depositsPaused) {
      console.log("❌ DEPOSITS PAUSED - This could be the issue!");
    }

    // Check if this was a price update issue
    console.log("\n💡 Likely Issues:");
    console.log("=================");
    console.log("1. Stale price feeds (need Pyth update before deposit)");
    console.log("2. Insufficient gas");
    console.log("3. Wrong function parameters");
    console.log("4. Network mismatch");

    // Test a working deposit flow
    console.log("\n🧪 Testing Working Deposit Flow...");
    const [deployer] = await ethers.getSigners();
    
    if (deployer.address.toLowerCase() === tx.from.toLowerCase()) {
      console.log("✅ Same wallet - testing deposit with price update");
      
      // Update prices first
      const pythAddress = "0xA2aa501b19aff244D90cc15a4Cf739D2725B5729";
      const pythContract = await ethers.getContractAt("IPyth", pythAddress);
      
      const priceIds = [
        "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace", // ETH_USD
        "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a"  // USDC_USD
      ];
      
      const axios = require("axios");
      const response = await axios.get('https://hermes.pyth.network/v2/updates/price/latest', {
        params: { ids: priceIds }
      });

      const updateData = response.data.binary.data.map(update => `0x${update}`);
      const updateFee = await pythContract.getUpdateFee(updateData);
      
      console.log("🌐 Updating prices...");
      const updateTx = await pythContract.updatePriceFeeds(updateData, { value: updateFee });
      await updateTx.wait();
      
      console.log("💸 Testing small deposit...");
      const testTx = await vault.depositETH({ value: ethers.parseEther("0.0001") });
      const testReceipt = await testTx.wait();
      
      console.log("✅ TEST DEPOSIT SUCCESSFUL!");
      console.log("📝 Test TX:", testReceipt.hash);
      
      console.log("\n🎯 SOLUTION:");
      console.log("=============");
      console.log("✅ The issue was stale price feeds");
      console.log("✅ Frontend must update Pyth prices BEFORE each deposit");
      console.log("✅ This is already implemented in the frontend code");
      console.log("✅ The issue is likely wallet connection or network mismatch");
    }

  } catch (error) {
    console.error("❌ Error checking transaction:", error.message);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
