const { ethers } = require("hardhat");
const axios = require("axios");

async function main() {
  console.log("🔄 Testing Pyth price feeds on Base Sepolia...");

  const [deployer] = await ethers.getSigners();
  console.log("Testing with account:", deployer.address);

  // Common Pyth contract addresses to try on Base Sepolia
  const possibleAddresses = [
    "0x4374e5a8b9C22271E9EB878A2AA31DE97DF15DAF", // Common Pyth address on testnets
    "0x2880AB155794E7179c9ee2e472bE5683F70772F5", // Ethereum Sepolia address
    "0x549Ebba8036Ab746611B4fFA1423eb0A4Df61440", // Arbitrum Sepolia (Entropy)
    "0xA2aa501b19aff244D90cc15a4Cf739D2725B5729", // Another common testnet address
  ];
  
  // Price feed IDs
  const ethUsdId = "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace";
  const usdcUsdId = "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a";

  console.log("\n📋 Configuration:");
  console.log("  ETH/USD ID:", ethUsdId);
  console.log("  USDC/USD ID:", usdcUsdId);

  // Step 1: Find the correct Pyth contract
  let pythAddress = null;
  let pyth = null;

  const pythABI = [
    "function getUpdateFee(bytes[] calldata updateData) external view returns (uint feeAmount)",
    "function updatePriceFeeds(bytes[] calldata updateData) external payable",
    "function getPriceUnsafe(bytes32 id) external view returns (tuple(int64 price, uint64 conf, int32 expo, uint publishTime) memory)",
    "function getPrice(bytes32 id) external view returns (tuple(int64 price, uint64 conf, int32 expo, uint publishTime) memory)",
    "function singleUpdateFeeInWei() external view returns (uint)",
    "function wormhole() external view returns (address)"
  ];

  console.log("\n🔍 Searching for Pyth contract on Base Sepolia...");
  
  for (const address of possibleAddresses) {
    try {
      console.log(`  Testing ${address}...`);
      
      // Check if contract exists
      const code = await deployer.provider.getCode(address);
      if (code === "0x") {
        console.log(`    ❌ No contract at ${address}`);
        continue;
      }

      // Try to call a Pyth-specific function
      const testContract = new ethers.Contract(address, pythABI, deployer);
      
      try {
        // Try to get single update fee (this should work on Pyth price feeds)
        const singleFee = await testContract.singleUpdateFeeInWei();
        console.log(`    ✅ Found Pyth contract at ${address}`);
        console.log(`    Single update fee: ${ethers.formatEther(singleFee)} ETH`);
        
        pythAddress = address;
        pyth = testContract;
        break;
      } catch (error) {
        console.log(`    ❌ Not Pyth price feeds: ${error.message.split(' ')[0]}`);
      }
    } catch (error) {
      console.log(`    ❌ Error testing ${address}: ${error.message.split(' ')[0]}`);
    }
  }

  if (!pythAddress) {
    console.log("\n❌ Could not find Pyth price feeds contract on Base Sepolia");
    console.log("💡 Pyth might not be deployed on Base Sepolia, or uses a different address");
    return;
  }

  try {
    // Step 2: Fetch price updates from Hermes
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

    if (!response.data || !response.data.binary || !response.data.binary.data) {
      console.log("❌ Invalid response format from Hermes");
      return;
    }

    const updateData = response.data.binary.data.map(update => `0x${update}`);
    console.log("  Update data length:", updateData.length);

    // Step 3: Get update fee
    console.log("\n💰 Getting update fee...");
    const updateFee = await pyth.getUpdateFee(updateData);
    console.log("  Update fee:", ethers.formatEther(updateFee), "ETH");

    // Check balance
    const balance = await deployer.provider.getBalance(deployer.address);
    console.log("  Current balance:", ethers.formatEther(balance), "ETH");

    if (balance < updateFee) {
      console.log("❌ Insufficient balance to pay update fee");
      console.log("  Required:", ethers.formatEther(updateFee), "ETH");
      console.log("  Available:", ethers.formatEther(balance), "ETH");
      console.log("  💡 Fund your wallet with Base Sepolia ETH from: https://bridge.base.org/");
      return;
    }

    // Step 4: Update price feeds on-chain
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

    // Step 5: Read the updated prices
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

    console.log("\n🎉 Pyth pull oracle test completed successfully on Base Sepolia!");
    console.log("📄 Transaction:", `https://sepolia.basescan.org/tx/${tx.hash}`);
    console.log("🔗 Pyth Contract:", `https://sepolia.basescan.org/address/${pythAddress}`);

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
