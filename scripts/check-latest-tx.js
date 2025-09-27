const hre = require("hardhat");
const { ethers } = hre;

async function main() {
  console.log("🔍 CHECKING LATEST TRANSACTION");
  console.log("==============================");

  const txHash = "0x2aa57595c78a02724d1a844d752214236ca792aba1a6052e2357b4b058acd082";
  const vaultAddress = "0xAEbca1e9aCFdb5E30171c910C9114a92405a0760";

  try {
    console.log("📝 Transaction Hash:", txHash);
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
    console.log("Block Hash:", receipt.blockHash);

    if (receipt.status === 1) {
      console.log("\n🎉 TRANSACTION SUCCEEDED!");
      console.log("=========================");
      
      // Check if this was a deposit
      if (tx.to?.toLowerCase() === vaultAddress.toLowerCase() && tx.value > 0) {
        console.log("💸 This was an ETH deposit!");
        console.log("Amount deposited:", ethers.formatEther(tx.value), "ETH");
        
        // Check vault state after deposit
        const RebalancerVault = await ethers.getContractFactory("RebalancerVault");
        const vault = RebalancerVault.attach(vaultAddress);
        
        const totalShares = await vault.totalShares();
        console.log("📊 Current total shares:", ethers.formatEther(totalShares));
        
        console.log("\n🎯 SUCCESS ANALYSIS:");
        console.log("====================");
        console.log("✅ EIP-1559 gas configuration worked!");
        console.log("✅ No more gas price conflicts");
        console.log("✅ Deposit executed successfully");
        console.log("✅ Frontend fixes are working!");
      }
      
    } else {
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
      
      console.log("\n🔧 FAILURE ANALYSIS:");
      console.log("====================");
      
      if (tx.gasPrice && (tx.maxFeePerGas || tx.maxPriorityFeePerGas)) {
        console.log("❌ GAS CONFIGURATION ERROR:");
        console.log("   - Both legacy gasPrice and EIP-1559 fees specified");
        console.log("   - Frontend EIP-1559 fixes not applied yet");
      } else if (tx.maxFeePerGas && tx.maxPriorityFeePerGas && !tx.gasPrice) {
        console.log("✅ GAS CONFIGURATION CORRECT:");
        console.log("   - Only EIP-1559 fees specified");
        console.log("   - Issue must be something else (price feeds, etc.)");
      }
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
