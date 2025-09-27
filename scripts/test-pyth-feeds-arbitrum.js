const { ethers } = require("hardhat");
const axios = require("axios");

async function main() {
  console.log("🔄 Testing Pyth price feeds on Arbitrum Sepolia with proper pull oracle flow...");

  const [deployer] = await ethers.getSigners();
  console.log("Testing with account:", deployer.address);

  // Pyth contract address on Arbitrum Sepolia (confirmed by devs)
  const pythAddress = "0x549Ebba8036Ab746611B4fFA1423eb0A4Df61440";
  
  // Price feed IDs
  const ethUsdId = "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace";
  const usdcUsdId = "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a";

  console.log("\n📋 Configuration:");
  console.log("  Pyth Address:", pythAddress);
  console.log("  ETH/USD ID:", ethUsdId);
  console.log("  USDC/USD ID:", usdcUsdId);

  try {
    // Step 1: Fetch price updates from Hermes
    console.log("\n🌐 Fetching price updates from Hermes...");
    
    const hermesEndpoint = "https://hermes.pyth.network";
    const priceIds = [ethUsdId, usdcUsdId];
    
    const response = await axios.get(`${hermesEndpoint}/v2/updates/price/latest`, {
      params: {
        ids: priceIds
      },
      timeout: 10000
    });

    console.log("✅ Successfully fetched price updates from Hermes");
    console.log("  Response status:", response.status);

    if (!response.data || !response.data.binary || !response.data.binary.data) {
      console.log("❌ Invalid response format from Hermes");
      return;
    }

    const updateData = response.data.binary.data.map(update => `0x${update}`);
    console.log("  Update data length:", updateData.length);

    // Step 2: Get Pyth contract instance
    const pythABI = [
      "function getUpdateFee(bytes[] calldata updateData) external view returns (uint feeAmount)",
      "function updatePriceFeeds(bytes[] calldata updateData) external payable",
      "function getPriceUnsafe(bytes32 id) external view returns (tuple(int64 price, uint64 conf, int32 expo, uint publishTime) memory)",
      "function getPrice(bytes32 id) external view returns (tuple(int64 price, uint64 conf, int32 expo, uint publishTime) memory)"
    ];
    
    const pyth = new ethers.Contract(pythAddress, pythABI, deployer);

    // Step 3: Get update fee
    console.log("\n💰 Getting update fee...");
    const updateFee = await pyth.getUpdateFee(updateData);
    console.log("  Update fee:", ethers.formatEther(updateFee), "ETH");

    // Check if we have enough balance
    const balance = await deployer.provider.getBalance(deployer.address);
    console.log("  Current balance:", ethers.formatEther(balance), "ETH");

    if (balance < updateFee) {
      console.log("❌ Insufficient balance to pay update fee");
      console.log("  Required:", ethers.formatEther(updateFee), "ETH");
      console.log("  Available:", ethers.formatEther(balance), "ETH");
      return;
    }

    // Step 4: Update price feeds on-chain (PULL ORACLE STEP)
    console.log("\n🚀 Updating price feeds on-chain...");
    const tx = await pyth.updatePriceFeeds(updateData, {
      value: updateFee
    });

    console.log("  Transaction submitted:", tx.hash);
    console.log("  Waiting for confirmation...");

    const receipt = await tx.wait();
    console.log("✅ Price feeds updated successfully!");
    console.log("  Block number:", receipt.blockNumber);
    console.log("  Gas used:", receipt.gasUsed.toString());

    // Step 5: Now we can read the prices (after updating)
    console.log("\n📊 Reading updated prices...");

    try {
      const ethPrice = await pyth.getPriceUnsafe(ethUsdId);
      console.log("✅ ETH/USD Price:");
      console.log("  Price:", ethPrice.price.toString());
      console.log("  Confidence:", ethPrice.conf.toString());
      console.log("  Expo:", ethPrice.expo.toString());
      console.log("  Publish Time:", ethPrice.publishTime.toString());
      console.log("  Human readable:", (Number(ethPrice.price) / Math.pow(10, Math.abs(ethPrice.expo))).toFixed(2), "USD");
    } catch (error) {
      console.log("❌ ETH/USD price failed:", error.message);
    }

    try {
      const usdcPrice = await pyth.getPriceUnsafe(usdcUsdId);
      console.log("✅ USDC/USD Price:");
      console.log("  Price:", usdcPrice.price.toString());
      console.log("  Confidence:", usdcPrice.conf.toString());
      console.log("  Expo:", usdcPrice.expo.toString());
      console.log("  Publish Time:", usdcPrice.publishTime.toString());
      console.log("  Human readable:", (Number(usdcPrice.price) / Math.pow(10, Math.abs(usdcPrice.expo))).toFixed(4), "USD");
    } catch (error) {
      console.log("❌ USDC/USD price failed:", error.message);
    }

    console.log("\n🎉 Pyth pull oracle test completed successfully!");
    console.log("📄 Transaction:", `https://sepolia.arbiscan.io/tx/${tx.hash}`);
    console.log("\n💡 Key insight: Pyth is a PULL oracle - you must update prices on-chain before reading them!");

  } catch (error) {
    console.error("❌ Test failed:", error.message);
    
    if (error.response) {
      console.log("  HTTP Status:", error.response.status);
      console.log("  Response:", error.response.data);
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
