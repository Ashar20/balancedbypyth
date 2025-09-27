const hre = require("hardhat");

async function main() {
  console.log("🔍 Checking wallet balance on Unichain Sepolia...");
  
  const walletAddress = "0x827365B35d381daE0E7a2eCeaF4082eF3fE514b8";
  
  try {
    const balance = await hre.ethers.provider.getBalance(walletAddress);
    console.log(`💰 Wallet: ${walletAddress}`);
    console.log(`💰 Balance: ${hre.ethers.formatEther(balance)} ETH`);
    console.log(`🌐 Network: ${hre.network.name}`);
    console.log(`📊 Chain ID: ${hre.network.config.chainId}`);
    
    if (balance > 0) {
      console.log("✅ Wallet is funded and ready for deployment!");
    } else {
      console.log("❌ Wallet needs funding. Please use a faucet:");
      console.log("   - https://www.datawallet.com/crypto/get-unichain-testnet-tokens");
      console.log("   - https://thirdweb.com/faucet");
    }
  } catch (error) {
    console.error("❌ Error checking balance:", error.message);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Script failed:", error);
    process.exit(1);
  });
