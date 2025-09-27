const hre = require("hardhat");

async function main() {
  console.log("📊 Monitoring RebalancerVault contract on Unichain Sepolia...");

  const vaultAddress = "0xCb2150bC4f98C9bB843307603CE06Dd4afD8C64c";
  
  // Get the contract instance
  const RebalancerVault = await hre.ethers.getContractFactory("RebalancerVault");
  const vault = RebalancerVault.attach(vaultAddress);

  console.log("📋 Contract Information:");
  console.log(`   Address: ${vaultAddress}`);
  console.log(`   Network: ${hre.network.name}`);
  console.log(`   Chain ID: ${hre.network.config.chainId}`);
  console.log(`   Block Explorer: https://sepolia.uniscan.xyz/address/${vaultAddress}`);

  try {
    console.log("\n🔍 Contract Status:");
    
    // Basic contract info
    const owner = await vault.owner();
    console.log(`   Owner: ${owner}`);
    
    const initialized = await vault.initialized();
    console.log(`   Initialized: ${initialized}`);
    
    const totalShares = await vault.totalShares();
    console.log(`   Total Shares: ${totalShares}`);
    
    const depositsPaused = await vault.depositsPaused();
    console.log(`   Deposits Paused: ${depositsPaused}`);
    
    const withdrawalsPaused = await vault.withdrawalsPaused();
    console.log(`   Withdrawals Paused: ${withdrawalsPaused}`);

    // Try to get more detailed info
    console.log("\n📊 Detailed Information:");
    
    try {
      const vaultInfo = await vault.getVaultInfo();
      console.log(`   Vault Info Available: Yes`);
      console.log(`   Total Assets: ${vaultInfo[0]}`);
      console.log(`   Total Shares: ${vaultInfo[1]}`);
      console.log(`   Share Price: ${vaultInfo[2]}`);
    } catch (error) {
      console.log(`   Vault Info: Not available (${error.message.split('(')[0]})`);
    }
    
    try {
      const allocations = await vault.getCurrentAllocations();
      console.log(`   Current Allocations: Available`);
    } catch (error) {
      console.log(`   Current Allocations: Not available (${error.message.split('(')[0]})`);
    }
    
    try {
      const rebalanceStatus = await vault.getRebalanceStatus();
      console.log(`   Rebalance Status: Available`);
    } catch (error) {
      console.log(`   Rebalance Status: Not available (${error.message.split('(')[0]})`);
    }

    // Check contract balance
    const contractBalance = await hre.ethers.provider.getBalance(vaultAddress);
    console.log(`   Contract ETH Balance: ${hre.ethers.formatEther(contractBalance)} ETH`);

  } catch (error) {
    console.error("❌ Error monitoring contract:", error.message);
  }

  console.log("\n🔗 Useful Links:");
  console.log(`   📊 Block Explorer: https://sepolia.uniscan.xyz/address/${vaultAddress}`);
  console.log(`   📈 Transactions: https://sepolia.uniscan.xyz/address/${vaultAddress}#transactions`);
  console.log(`   📝 Contract Code: https://sepolia.uniscan.xyz/address/${vaultAddress}#code`);
  console.log(`   📋 Events: https://sepolia.uniscan.xyz/address/${vaultAddress}#events`);

  console.log("\n💡 Next Steps:");
  console.log("   1. The contract is deployed but not initialized");
  console.log("   2. Initialization requires oracle addresses and target weights");
  console.log("   3. Once initialized, deposits and withdrawals will be functional");
  console.log("   4. Monitor the contract on the block explorer for activity");

  console.log("\n✅ Contract monitoring completed!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Script failed:", error);
    process.exit(1);
  });
