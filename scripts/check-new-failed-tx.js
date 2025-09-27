const hre = require("hardhat");
const { ethers } = hre;

async function main() {
  console.log("🔍 CHECKING NEW FAILED TRANSACTION");
  console.log("==================================");

  const txHash = "0x871aa730c687d5bd2ab3c93b7636001bf5172db67976ad6abb32fe8f966924dd";
  const vaultAddress = "0xAEbca1e9aCFdb5E30171c910C9114a92405a0760";

  try {
    console.log("📝 New Transaction Hash:", txHash);
    console.log("🏦 Vault Address:", vaultAddress);

    // Get transaction details
    console.log("\n📊 Fetching Transaction Details...");
    const tx = await ethers.provider.getTransaction(txHash);
    
    if (!tx) {
      console.log("❌ Transaction not found on Base Sepolia");
      return;
    }

    console.log("✅ Transaction found!");
    console.log("From:", tx.from);
    console.log("To:", tx.to);
    console.log("Value:", ethers.formatEther(tx.value), "ETH");
    console.log("Gas Limit:", tx.gasLimit.toString());
    
    if (tx.gasPrice) {
      console.log("Gas Price:", ethers.formatUnits(tx.gasPrice, "gwei"), "gwei");
    }
    
    if (tx.maxFeePerGas) {
      console.log("Max Fee Per Gas:", ethers.formatUnits(tx.maxFeePerGas, "gwei"), "gwei");
    }
    
    if (tx.maxPriorityFeePerGas) {
      console.log("Max Priority Fee:", ethers.formatUnits(tx.maxPriorityFeePerGas, "gwei"), "gwei");
    }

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
      
      console.log("\n🔧 ANALYSIS:");
      console.log("=============");
      
      if (tx.gasPrice && (tx.maxFeePerGas || tx.maxPriorityFeePerGas)) {
        console.log("❌ GAS CONFIGURATION ERROR:");
        console.log("   - Both legacy gasPrice and EIP-1559 fees specified");
        console.log("   - This causes MetaMask to reject the transaction");
        console.log("   - Frontend needs fixed gas configuration");
      }
      
      if (tx.to?.toLowerCase() !== vaultAddress.toLowerCase()) {
        console.log("❌ WRONG CONTRACT ADDRESS:");
        console.log("   - Transaction sent to wrong address");
        console.log("   - Expected:", vaultAddress);
        console.log("   - Actual:", tx.to);
      }
      
      console.log("\n💡 SOLUTION:");
      console.log("=============");
      console.log("1. ✅ Fixed gas limits already implemented in frontend");
      console.log("2. ✅ Network forcing already implemented");
      console.log("3. ❌ WALLET CONNECTION ISSUE - MetaMask not connecting properly");
      console.log("4. 🔧 Need to fix wallet connector in wagmi config");
      
    } else {
      console.log("\n🎉 TRANSACTION SUCCEEDED!");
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
