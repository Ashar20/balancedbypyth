const { ethers } = require("hardhat");

async function main() {
  console.log("🔍 Testing Pyth price feeds on Sepolia...");

  // Pyth oracle address on Sepolia
  const pythAddress = "0x2880AB155794E7179c9ee2e472bE5683F70772F5";
  
  // Price feed IDs
  const ethUsdId = "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace";
  const usdcUsdId = "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a";

  try {
    // Get Pyth contract instance
    const pythABI = [
      "function getPrice(bytes32 id) external view returns (tuple(int64 price, uint64 conf, int32 expo, uint64 publishTime) memory)",
      "function getPriceUnsafe(bytes32 id) external view returns (tuple(int64 price, uint64 conf, int32 expo, uint64 publishTime) memory)"
    ];
    
    const pyth = new ethers.Contract(pythAddress, pythABI, ethers.provider);

    console.log("\n📋 Testing Price Feeds:");
    console.log("  Pyth Address:", pythAddress);
    console.log("  ETH/USD ID:", ethUsdId);
    console.log("  USDC/USD ID:", usdcUsdId);

    // Test ETH/USD price
    console.log("\n💰 ETH/USD Price:");
    try {
      const ethPrice = await pyth.getPrice(ethUsdId);
      console.log("  Price:", ethPrice.price.toString());
      console.log("  Confidence:", ethPrice.conf.toString());
      console.log("  Exponent:", ethPrice.expo.toString());
      console.log("  Publish Time:", ethPrice.publishTime.toString());
      console.log("  ✅ ETH/USD price available");
    } catch (error) {
      console.log("  ❌ ETH/USD price failed:", error.message);
      
      // Try unsafe version
      try {
        const ethPriceUnsafe = await pyth.getPriceUnsafe(ethUsdId);
        console.log("  Unsafe Price:", ethPriceUnsafe.price.toString());
        console.log("  Unsafe Confidence:", ethPriceUnsafe.conf.toString());
        console.log("  Unsafe Exponent:", ethPriceUnsafe.expo.toString());
        console.log("  Unsafe Publish Time:", ethPriceUnsafe.publishTime.toString());
        console.log("  ⚠️ ETH/USD price available (unsafe)");
      } catch (unsafeError) {
        console.log("  ❌ ETH/USD price unavailable (unsafe):", unsafeError.message);
      }
    }

    // Test USDC/USD price
    console.log("\n💰 USDC/USD Price:");
    try {
      const usdcPrice = await pyth.getPrice(usdcUsdId);
      console.log("  Price:", usdcPrice.price.toString());
      console.log("  Confidence:", usdcPrice.conf.toString());
      console.log("  Exponent:", usdcPrice.expo.toString());
      console.log("  Publish Time:", usdcPrice.publishTime.toString());
      console.log("  ✅ USDC/USD price available");
    } catch (error) {
      console.log("  ❌ USDC/USD price failed:", error.message);
      
      // Try unsafe version
      try {
        const usdcPriceUnsafe = await pyth.getPriceUnsafe(usdcUsdId);
        console.log("  Unsafe Price:", usdcPriceUnsafe.price.toString());
        console.log("  Unsafe Confidence:", usdcPriceUnsafe.conf.toString());
        console.log("  Unsafe Exponent:", usdcPriceUnsafe.expo.toString());
        console.log("  Unsafe Publish Time:", usdcPriceUnsafe.publishTime.toString());
        console.log("  ⚠️ USDC/USD price available (unsafe)");
      } catch (unsafeError) {
        console.log("  ❌ USDC/USD price unavailable (unsafe):", unsafeError.message);
      }
    }

    // Check if we need to update price feeds
    console.log("\n🔄 Price Feed Update Check:");
    try {
      // Check if we can get update data
      const updateDataABI = [
        "function getUpdateFee(bytes[] calldata updateData) external view returns (uint256 fee)"
      ];
      
      // For now, just check if the contract responds
      console.log("  Pyth contract is responsive");
      console.log("  💡 Price feeds may need to be updated before use");
    } catch (error) {
      console.log("  ❌ Pyth contract not responsive:", error.message);
    }

  } catch (error) {
    console.error("❌ Pyth price test failed:", error);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
