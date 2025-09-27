const { ethers } = require("hardhat");

async function main() {
  console.log("🔄 Updating Pyth price feeds on Sepolia...");

  // Get the deployer account
  const [deployer] = await ethers.getSigners();
  console.log("Updating with account:", deployer.address);

  // Pyth oracle address on Sepolia
  const pythAddress = "0x2880AB155794E7179c9ee2e472bE5683F70772F5";
  
  // Price feed IDs
  const ethUsdId = "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace";
  const usdcUsdId = "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a";

  try {
    // Get Pyth contract instance
    const pythABI = [
      "function updatePriceFeeds(bytes[] calldata updateData) external payable",
      "function getUpdateFee(bytes[] calldata updateData) external view returns (uint256 fee)",
      "function getPrice(bytes32 id) external view returns (tuple(int64 price, uint64 conf, int32 expo, uint64 publishTime) memory)"
    ];
    
    const pyth = new ethers.Contract(pythAddress, pythABI, ethers.provider);

    console.log("\n📋 Price Feed Configuration:");
    console.log("  Pyth Address:", pythAddress);
    console.log("  ETH/USD ID:", ethUsdId);
    console.log("  USDC/USD ID:", usdcUsdId);

    // For Sepolia testnet, we need to get update data from Pyth's API
    // This is a simplified approach - in production you'd fetch from Pyth's API
    console.log("\n🔍 Checking current price feed status...");
    
    try {
      const ethPrice = await pyth.getPrice(ethUsdId);
      console.log("  ETH/USD Price:", ethPrice.price.toString());
      console.log("  ETH/USD Publish Time:", ethPrice.publishTime.toString());
      console.log("  ✅ ETH/USD price is available");
    } catch (error) {
      console.log("  ❌ ETH/USD price not available:", error.message);
    }

    try {
      const usdcPrice = await pyth.getPrice(usdcUsdId);
      console.log("  USDC/USD Price:", usdcPrice.price.toString());
      console.log("  USDC/USD Publish Time:", usdcPrice.publishTime.toString());
      console.log("  ✅ USDC/USD price is available");
    } catch (error) {
      console.log("  ❌ USDC/USD price not available:", error.message);
    }

    // Note: On Sepolia testnet, Pyth price feeds might not be actively updated
    // For testing purposes, we can use mock prices or deploy a simplified version
    console.log("\n💡 Solution Options:");
    console.log("  1. Use Pyth's API to get update data and update feeds");
    console.log("  2. Deploy a simplified vault without oracle dependencies");
    console.log("  3. Use mock prices for testing");

    console.log("\n🔧 For immediate testing, let's try option 2...");
    console.log("   We'll create a simplified vault that works without Pyth");

  } catch (error) {
    console.error("❌ Pyth feed update failed:", error);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
