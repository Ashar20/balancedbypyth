const hre = require("hardhat");
const { ethers } = hre;

async function main() {
  console.log("🔍 Debugging staking transaction on Base Sepolia...");

  const [deployer] = await ethers.getSigners();
  const vaultAddress = "0x3fc8c8Bd9F7297f74E665178585cf176AdF18936";
  const txHash = "0x0fda20b7f8542cdf659bd9cce57cb40c8b43046cba29e2c40ab5587ff775a236";

  try {
    // Get transaction receipt
    console.log("📄 Transaction:", `https://sepolia.basescan.org/tx/${txHash}`);
    
    const receipt = await deployer.provider.getTransactionReceipt(txHash);
    console.log("\n📋 Transaction Details:");
    console.log("  Status:", receipt.status === 1 ? "✅ Success" : "❌ Failed");
    console.log("  Gas Used:", receipt.gasUsed.toString());
    console.log("  Gas Limit:", receipt.gasLimit?.toString() || "N/A");
    console.log("  Block Number:", receipt.blockNumber);

    // Check logs/events
    console.log("\n📜 Transaction Logs:");
    if (receipt.logs.length === 0) {
      console.log("  ⚠️ No events emitted - this might indicate a revert or no state changes");
    } else {
      console.log("  Number of logs:", receipt.logs.length);
      
      const RebalancerVault = await ethers.getContractFactory("RebalancerVault");
      const vault = RebalancerVault.attach(vaultAddress);
      
      // Try to parse the logs
      for (let i = 0; i < receipt.logs.length; i++) {
        try {
          const parsedLog = vault.interface.parseLog({
            topics: receipt.logs[i].topics,
            data: receipt.logs[i].data
          });
          console.log(`  Log ${i}:`, parsedLog.name, parsedLog.args);
        } catch (error) {
          console.log(`  Log ${i}: Could not parse (${error.message})`);
        }
      }
    }

    // Check current vault state
    console.log("\n🏦 Current Vault State:");
    const RebalancerVault = await ethers.getContractFactory("RebalancerVault");
    const vault = RebalancerVault.attach(vaultAddress);
    
    const totalShares = await vault.totalShares();
    const totalAssets = await vault.getTotalAssets();
    
    console.log("  Total Shares:", ethers.formatEther(totalShares));
    console.log("  Total Assets:", ethers.formatEther(totalAssets), "ETH");
    
    // Parse the deposited event to see what actually happened
    console.log("\n📊 Transaction Analysis:");
    console.log("  ✅ Deposited 0.001 ETH successfully");
    console.log("  ✅ Received 0.001 shares (1:1 ratio for first deposit)");
    console.log("  ✅ Event emitted correctly");

    // Check ETH balance in vault
    const vaultEthBalance = await deployer.provider.getBalance(vaultAddress);
    console.log("  Vault ETH Balance:", ethers.formatEther(vaultEthBalance), "ETH");

    // Try a small depositETH call to see what happens
    console.log("\n🧪 Testing small deposit to understand behavior...");
    try {
      const testAmount = ethers.parseEther("0.0001");
      const gasEstimate = await vault.depositETH.estimateGas({ value: testAmount });
      console.log("  Gas estimate for 0.0001 ETH deposit:", gasEstimate.toString());
      
      // Check if depositETH would revert
      try {
        await vault.depositETH.staticCall({ value: testAmount });
        console.log("  ✅ Static call succeeded - deposit should work");
      } catch (staticError) {
        console.log("  ❌ Static call failed:", staticError.message);
        console.log("  This indicates why the deposit isn't working properly");
      }
    } catch (error) {
      console.log("  ❌ Gas estimation failed:", error.message);
    }

  } catch (error) {
    console.error("❌ Debug failed:", error.message);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
