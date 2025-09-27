const { ethers } = require("hardhat");
const axios = require("axios");

async function main() {
  console.log("🔄 Updating Pyth price feeds using Hermes API...");

  const [deployer] = await ethers.getSigners();
  console.log("Updating with account:", deployer.address);

  // Pyth contract address on Arbitrum Sepolia (official from docs)
  const pythAddress = "0x549Ebba8036Ab746611B4fFA1423eb0A4Df61440";
  
  // Price feed IDs
  const ethUsdId = "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace";
  const usdcUsdId = "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a";

  console.log("\n📋 Price Feed Configuration:");
  console.log("  Pyth Address:", pythAddress);
  console.log("  ETH/USD ID:", ethUsdId);
  console.log("  USDC/USD ID:", usdcUsdId);

  try {
    // Step 1: Fetch price updates from Hermes
    console.log("\n🌐 Fetching price updates from Hermes...");
    
    const hermesEndpoint = "https://hermes.pyth.network";
    const priceIds = [ethUsdId, usdcUsdId];
    
    // Fetch latest price updates
    const response = await axios.get(`${hermesEndpoint}/v2/updates/price/latest`, {
      params: {
        ids: priceIds
      },
      timeout: 10000
    });

    console.log("✅ Successfully fetched price updates from Hermes");
    console.log("  Response status:", response.status);
    console.log("  Response data type:", typeof response.data);
    console.log("  Response data:", JSON.stringify(response.data, null, 2));

    if (!response.data || (Array.isArray(response.data) && response.data.length === 0)) {
      console.log("❌ No price updates available from Hermes");
      return;
    }

    // Step 2: Get Pyth contract instance
    const pythABI = [
      "function getUpdateFee(bytes[] calldata updateData) external view returns (uint feeAmount)",
      "function updatePriceFeeds(bytes[] calldata updateData) external payable",
      "function singleUpdateFeeInWei() external view returns (uint)",
      "function validTimePeriodSeconds() external view returns (uint)"
    ];
    
    const pyth = new ethers.Contract(pythAddress, pythABI, deployer);

    // Test basic contract functions
    try {
      const singleFee = await pyth.singleUpdateFeeInWei();
      console.log("  Single update fee:", ethers.formatEther(singleFee), "ETH");
    } catch (error) {
      console.log("  ❌ Failed to get single update fee:", error.message);
    }

    try {
      const validTime = await pyth.validTimePeriodSeconds();
      console.log("  Valid time period:", validTime.toString(), "seconds");
    } catch (error) {
      console.log("  ❌ Failed to get valid time period:", error.message);
    }

    // Step 3: Prepare update data
    let updateData;
    if (Array.isArray(response.data)) {
      updateData = response.data.map(update => `0x${update}`);
    } else if (response.data.binary && Array.isArray(response.data.binary.data)) {
      updateData = response.data.binary.data.map(update => `0x${update}`);
    } else {
      console.log("❌ Unexpected response format from Hermes");
      return;
    }
    
    console.log("  Update data length:", updateData.length);

    // Step 4: Get update fee
    console.log("\n💰 Getting update fee...");
    try {
      const updateFee = await pyth.getUpdateFee(updateData);
      console.log("  Update fee:", ethers.formatEther(updateFee), "ETH");
    } catch (error) {
      console.log("  ❌ Failed to get update fee:", error.message);
      
      // Try to get the fee for a single update
      try {
        const singleUpdateFee = await pyth.getUpdateFee([updateData[0]]);
        console.log("  Single update fee:", ethers.formatEther(singleUpdateFee), "ETH");
      } catch (singleError) {
        console.log("  ❌ Single update fee also failed:", singleError.message);
      }
      
      // Try to call the contract directly to see if it exists
      try {
        const code = await deployer.provider.getCode(pythAddress);
        console.log("  Contract code length:", code.length);
        if (code === "0x") {
          console.log("  ❌ No contract deployed at this address");
          return;
        }
      } catch (codeError) {
        console.log("  ❌ Failed to get contract code:", codeError.message);
      }
      
      return;
    }

    // Check if we have enough balance
    const balance = await deployer.provider.getBalance(deployer.address);
    console.log("  Current balance:", ethers.formatEther(balance), "ETH");

    if (balance < updateFee) {
      console.log("❌ Insufficient balance to pay update fee");
      console.log("  Required:", ethers.formatEther(updateFee), "ETH");
      console.log("  Available:", ethers.formatEther(balance), "ETH");
      return;
    }

    // Step 5: Update price feeds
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

    // Step 6: Verify prices are now available
    console.log("\n🔍 Verifying updated prices...");
    
    const priceABI = [
      "function getPriceUnsafe(bytes32 id) external view returns (tuple(int64 price, uint64 conf, int32 expo, uint publishTime) memory)"
    ];
    
    const priceContract = new ethers.Contract(pythAddress, priceABI, deployer);

    try {
      const ethPrice = await priceContract.getPriceUnsafe(ethUsdId);
      console.log("  ETH/USD Price:", ethPrice.price.toString());
      console.log("  ETH/USD Confidence:", ethPrice.conf.toString());
      console.log("  ETH/USD Publish Time:", ethPrice.publishTime.toString());
    } catch (error) {
      console.log("  ❌ ETH/USD price still not available:", error.message);
    }

    try {
      const usdcPrice = await priceContract.getPriceUnsafe(usdcUsdId);
      console.log("  USDC/USD Price:", usdcPrice.price.toString());
      console.log("  USDC/USD Confidence:", usdcPrice.conf.toString());
      console.log("  USDC/USD Publish Time:", usdcPrice.publishTime.toString());
    } catch (error) {
      console.log("  ❌ USDC/USD price still not available:", error.message);
    }

    console.log("\n🎉 Pyth price update completed!");
    console.log("📄 Transaction:", `https://sepolia.arbiscan.io/tx/${tx.hash}`);

  } catch (error) {
    console.error("❌ Failed to update Pyth prices:", error.message);
    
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
