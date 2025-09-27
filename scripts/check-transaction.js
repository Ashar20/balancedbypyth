const hre = require("hardhat");

async function main() {
  console.log("🔍 Checking initialization transaction...");

  const txHash = "0xbb687313e61c16fa01d42a069df78ff18dc11beb7668107776e0f3f70a47e7dc";
  
  try {
    // Get transaction details
    const tx = await hre.ethers.provider.getTransaction(txHash);
    console.log("📋 Transaction Details:");
    console.log(`   Hash: ${tx.hash}`);
    console.log(`   From: ${tx.from}`);
    console.log(`   To: ${tx.to}`);
    console.log(`   Value: ${hre.ethers.formatEther(tx.value)} ETH`);
    console.log(`   Gas Limit: ${tx.gasLimit}`);
    console.log(`   Gas Price: ${hre.ethers.formatUnits(tx.gasPrice, "gwei")} gwei`);
    
    // Get transaction receipt
    const receipt = await hre.ethers.provider.getTransactionReceipt(txHash);
    console.log("\n📋 Transaction Receipt:");
    console.log(`   Status: ${receipt.status === 1 ? 'Success ✅' : 'Failed ❌'}`);
    console.log(`   Block: ${receipt.blockNumber}`);
    console.log(`   Gas Used: ${receipt.gasUsed}`);
    console.log(`   Gas Efficiency: ${(Number(receipt.gasUsed) / Number(tx.gasLimit) * 100).toFixed(2)}%`);
    
    if (receipt.logs && receipt.logs.length > 0) {
      console.log(`   Logs: ${receipt.logs.length} events emitted`);
    } else {
      console.log(`   Logs: No events emitted (possible revert)`);
    }
    
    // Check current vault status
    const vaultAddress = "0xCb2150bC4f98C9bB843307603CE06Dd4afD8C64c";
    const RebalancerVault = await hre.ethers.getContractFactory("RebalancerVault");
    const vault = RebalancerVault.attach(vaultAddress);
    
    console.log("\n🔍 Current Vault Status:");
    const initialized = await vault.initialized();
    console.log(`   Initialized: ${initialized}`);
    
    const owner = await vault.owner();
    console.log(`   Owner: ${owner}`);
    
    console.log("\n🔗 Links:");
    console.log(`   📊 Transaction: https://sepolia.uniscan.xyz/tx/${txHash}`);
    console.log(`   📊 Vault Contract: https://sepolia.uniscan.xyz/address/${vaultAddress}`);
    
    if (receipt.status === 0) {
      console.log("\n💡 Transaction failed. Possible reasons:");
      console.log("   1. Contract logic error (check the initialize function)");
      console.log("   2. Invalid parameters");
      console.log("   3. Access control issue");
      console.log("   4. Oracle or infrastructure address validation failed");
    }
    
  } catch (error) {
    console.error("❌ Error checking transaction:", error.message);
  }

  console.log("\n✅ Transaction check completed!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Script failed:", error);
    process.exit(1);
  });
