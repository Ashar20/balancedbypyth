const { ethers } = require("hardhat");

async function main() {
  console.log("🔑 Creating new wallet for Unichain Sepolia deployment...");
  
  // Generate a new random wallet
  const wallet = ethers.Wallet.createRandom();
  
  console.log("\n📋 Wallet Details:");
  console.log("=" * 50);
  console.log(`🔑 Private Key: ${wallet.privateKey}`);
  console.log(`📍 Address: ${wallet.address}`);
  console.log(`🔐 Mnemonic: ${wallet.mnemonic.phrase}`);
  console.log("=" * 50);
  
  console.log("\n⚠️  IMPORTANT SECURITY NOTES:");
  console.log("1. Save the private key and mnemonic securely");
  console.log("2. Never share these credentials");
  console.log("3. This is for testnet only - do not use for mainnet");
  console.log("4. Fund this wallet with Unichain Sepolia testnet ETH");
  
  console.log("\n🌐 Network Configuration for MetaMask:");
  console.log("Network Name: Unichain Sepolia");
  console.log("RPC URL: https://sepolia.unichain.org");
  console.log("Chain ID: 1301");
  console.log("Currency Symbol: ETH");
  console.log("Block Explorer: https://sepolia.uniscan.xyz");
  
  console.log("\n💰 Funding Instructions:");
  console.log("1. Import this wallet into MetaMask using the private key");
  console.log("2. Add Unichain Sepolia network to MetaMask");
  console.log("3. Get testnet ETH from a faucet:");
  console.log("   - QuickNode Faucet: https://www.datawallet.com/crypto/get-unichain-testnet-tokens");
  console.log("   - Thirdweb Faucet: https://thirdweb.com/faucet");
  console.log("4. Bridge from Ethereum Sepolia if needed: https://brid.gg");
  
  console.log("\n🚀 Deployment Commands:");
  console.log("1. Set environment variables:");
  console.log(`   export PRIVATE_KEY="${wallet.privateKey}"`);
  console.log(`   export OWNER_ADDRESS="${wallet.address}"`);
  console.log("2. Deploy to Unichain Sepolia:");
  console.log("   npx hardhat run scripts/deploy-real.js --network unichain-sepolia");
  
  console.log("\n✅ Wallet created successfully!");
  console.log("Next steps: Fund the wallet and deploy the contract.");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Error creating wallet:", error);
    process.exit(1);
  });
