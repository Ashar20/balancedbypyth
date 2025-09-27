const { ethers } = require("hardhat");

async function main() {
  console.log("🔍 Checking Pyth contract on Arbitrum Sepolia...");

  const [deployer] = await ethers.getSigners();
  console.log("Checking with account:", deployer.address);

  // Official Pyth contract address on Arbitrum Sepolia
  const pythAddress = "0x549Ebba8036Ab746611B4fFA1423eb0A4Df61440";

  try {
    // Check if contract exists
    const code = await deployer.provider.getCode(pythAddress);
    console.log("Contract code length:", code.length);
    
    if (code === "0x") {
      console.log("❌ No contract deployed at this address");
      return;
    }

    // Try different ABI functions to see what's available
    const basicABI = [
      "function owner() external view returns (address)",
      "function name() external view returns (string)",
      "function symbol() external view returns (string)",
      "function decimals() external view returns (uint8)",
      "function totalSupply() external view returns (uint256)",
      "function balanceOf(address) external view returns (uint256)"
    ];

    const pythBasic = new ethers.Contract(pythAddress, basicABI, deployer);

    console.log("\n🔍 Testing basic contract functions...");
    
    try {
      const owner = await pythBasic.owner();
      console.log("✅ Owner:", owner);
    } catch (error) {
      console.log("❌ Owner function failed:", error.message);
    }

    try {
      const name = await pythBasic.name();
      console.log("✅ Name:", name);
    } catch (error) {
      console.log("❌ Name function failed:", error.message);
    }

    // Try Pyth-specific functions
    const pythABI = [
      "function getPriceUnsafe(bytes32 id) external view returns (tuple(int64 price, uint64 conf, int32 expo, uint publishTime) memory)",
      "function getPrice(bytes32 id) external view returns (tuple(int64 price, uint64 conf, int32 expo, uint publishTime) memory)",
      "function getUpdateFee(bytes[] calldata updateData) external view returns (uint feeAmount)",
      "function updatePriceFeeds(bytes[] calldata updateData) external payable",
      "function singleUpdateFeeInWei() external view returns (uint)",
      "function validTimePeriodSeconds() external view returns (uint)",
      "function wormhole() external view returns (address)"
    ];

    const pyth = new ethers.Contract(pythAddress, pythABI, deployer);

    console.log("\n🔍 Testing Pyth-specific functions...");

    try {
      const wormhole = await pyth.wormhole();
      console.log("✅ Wormhole address:", wormhole);
    } catch (error) {
      console.log("❌ Wormhole function failed:", error.message);
    }

    try {
      const singleFee = await pyth.singleUpdateFeeInWei();
      console.log("✅ Single update fee:", ethers.formatEther(singleFee), "ETH");
    } catch (error) {
      console.log("❌ Single update fee failed:", error.message);
    }

    try {
      const validTime = await pyth.validTimePeriodSeconds();
      console.log("✅ Valid time period:", validTime.toString(), "seconds");
    } catch (error) {
      console.log("❌ Valid time period failed:", error.message);
    }

    // Try to get a price (this will likely fail if no prices are updated)
    const ethUsdId = "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace";
    
    try {
      const price = await pyth.getPriceUnsafe(ethUsdId);
      console.log("✅ ETH/USD Price (unsafe):", price.price.toString());
      console.log("  Confidence:", price.conf.toString());
      console.log("  Publish Time:", price.publishTime.toString());
    } catch (error) {
      console.log("❌ Get price unsafe failed:", error.message);
    }

    try {
      const price = await pyth.getPrice(ethUsdId);
      console.log("✅ ETH/USD Price:", price.price.toString());
      console.log("  Confidence:", price.conf.toString());
      console.log("  Publish Time:", price.publishTime.toString());
    } catch (error) {
      console.log("❌ Get price failed:", error.message);
    }

    // Try to get update fee with empty array
    try {
      const updateFee = await pyth.getUpdateFee([]);
      console.log("✅ Update fee (empty):", ethers.formatEther(updateFee), "ETH");
    } catch (error) {
      console.log("❌ Update fee (empty) failed:", error.message);
    }

  } catch (error) {
    console.error("❌ Contract check failed:", error);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
