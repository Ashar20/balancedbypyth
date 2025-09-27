const hre = require("hardhat");

async function main() {
  console.log("🔮 Creating Price Updater for Pyth Oracle...");

  const vaultAddress = "0xCb2150bC4f98C9bB843307603CE06Dd4afD8C64c";
  const pythAddress = "0x2880aB155794e7179c9eE2e38200202908C17B43";
  
  // Price feed IDs
  const priceIds = {
    ETH: "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace",
    USDC: "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a",
    POL: "0x4dd8365d946766d9a7a9f4a29e2d1f0fb1e8b8d8c5f8e9a5c6d7e8f9a0b1c2d3"
  };

  // Get the deployer account
  const [deployer] = await hre.ethers.getSigners();
  console.log("Using account:", deployer.address);
  
  // Check balance
  const balance = await deployer.provider.getBalance(deployer.address);
  console.log("Account balance:", hre.ethers.formatEther(balance), "ETH");

  // Get contract instances
  const RebalancerVault = await hre.ethers.getContractFactory("RebalancerVault");
  const vault = RebalancerVault.attach(vaultAddress);

  // Create Pyth interface for price updates
  const pythAbi = [
    "function getUpdateFee(bytes[] calldata updateData) external view returns (uint256 fee)",
    "function updatePriceFeeds(bytes[] calldata updateData) external payable",
    "function getPrice(bytes32 id) external view returns (int64 price, uint64 confidence, int32 exponent, uint64 publishTime)",
    "function getPriceNoOlderThan(bytes32 id, uint256 age) external view returns (int64 price, uint64 confidence, int32 exponent, uint64 publishTime)"
  ];

  const pyth = new hre.ethers.Contract(pythAddress, pythAbi, deployer);

  console.log("📋 Price Feed Configuration:");
  console.log(`   Vault: ${vaultAddress}`);
  console.log(`   Pyth Oracle: ${pythAddress}`);
  console.log(`   ETH/USD ID: ${priceIds.ETH}`);
  console.log(`   USDC/USD ID: ${priceIds.USDC}`);
  console.log(`   POL/USD ID: ${priceIds.POL}`);

  try {
    console.log("\n🔍 Checking current price status...");
    
    // Check current prices and their ages
    for (const [token, priceId] of Object.entries(priceIds)) {
      try {
        const priceData = await pyth.getPrice(priceId);
        const publishTime = Number(priceData.publishTime);
        const currentTime = Math.floor(Date.now() / 1000);
        const age = currentTime - publishTime;
        
        console.log(`   ${token}: Price ${priceData.price}, Age: ${age}s (${Math.floor(age/60)}min)`);
      } catch (error) {
        console.log(`   ${token}: Error getting price - ${error.message.split('(')[0]}`);
      }
    }

    // Create a function to get price update data
    console.log("\n📡 Creating price update functionality...");
    
    // For testnet, we'll create mock price update data
    // In production, you'd fetch this from Pyth's price service API
    const createMockPriceUpdate = (priceId, price, confidence = 1000000) => {
      const currentTime = Math.floor(Date.now() / 1000);
      
      // This is a simplified mock - in reality you'd get this from Pyth's API
      // https://hermes.pyth.network/docs/#/
      const mockUpdateData = hre.ethers.solidityPacked(
        ["bytes32", "int64", "uint64", "int32", "uint64"],
        [priceId, price, confidence, -8, currentTime] // -8 is typical exponent for USD prices
      );
      
      return mockUpdateData;
    };

    // Create mock price updates with current market prices (approximate)
    const mockPrices = {
      ETH: 240000000000,   // $2400 with 8 decimals
      USDC: 100000000,     // $1.00 with 8 decimals  
      POL: 50000000        // $0.50 with 8 decimals
    };

    console.log("\n💰 Creating mock price updates...");
    const priceUpdateData = [];
    
    for (const [token, priceId] of Object.entries(priceIds)) {
      const mockData = createMockPriceUpdate(priceId, mockPrices[token]);
      priceUpdateData.push(mockData);
      console.log(`   ${token}: Mock price $${(mockPrices[token] / 1e8).toFixed(2)}`);
    }

    // Try to update prices (this might fail on testnet)
    console.log("\n🔄 Attempting to update price feeds...");
    
    try {
      const updateFee = await pyth.getUpdateFee(priceUpdateData);
      console.log(`   Update fee: ${hre.ethers.formatEther(updateFee)} ETH`);
      
      if (updateFee > 0) {
        const tx = await pyth.updatePriceFeeds(priceUpdateData, { value: updateFee });
        console.log(`   Update transaction: ${tx.hash}`);
        
        const receipt = await tx.wait();
        if (receipt.status === 1) {
          console.log("✅ Price feeds updated successfully!");
        } else {
          console.log("❌ Price update transaction failed");
        }
      } else {
        console.log("⚠️ No fee required, but update may not work on testnet");
      }
      
    } catch (error) {
      console.log(`❌ Price update failed: ${error.message.split('(')[0]}`);
      console.log("💡 This is expected on testnet - Pyth updates require specific signed data");
    }

  } catch (error) {
    console.error("❌ Error in price updater:", error.message);
  }

  console.log("\n📋 Next Steps:");
  console.log("1. For production: Integrate with Pyth's price service API");
  console.log("2. For testing: Modify contract to allow older prices temporarily");
  console.log("3. Alternative: Use different oracle with active feeds on Unichain");

  console.log("\n🔗 Useful Resources:");
  console.log("   📚 Pyth Price Service: https://hermes.pyth.network/docs/");
  console.log("   📊 Pyth Price Feeds: https://pyth.network/developers/price-feed-ids");
  console.log("   🔮 Oracle Contract: https://sepolia.uniscan.xyz/address/" + pythAddress);

  console.log("\n✅ Price updater analysis completed!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Script failed:", error);
    process.exit(1);
  });
