const { ethers } = require("hardhat");

async function main() {
  console.log("🔍 Verifying Pyth contract on Arbitrum Sepolia...");

  const [deployer] = await ethers.getSigners();
  console.log("Verifying with account:", deployer.address);

  // Contract address from docs
  const pythAddress = "0x549Ebba8036Ab746611B4fFA1423eb0A4Df61440";

  try {
    // Check if contract exists
    const code = await deployer.provider.getCode(pythAddress);
    console.log("Contract code length:", code.length);
    
    if (code === "0x") {
      console.log("❌ No contract deployed at this address");
      return;
    }

    // Try to identify what type of contract this is
    console.log("\n🔍 Contract identification:");
    
    // Test for ERC20 interface
    const erc20ABI = [
      "function name() external view returns (string)",
      "function symbol() external view returns (string)",
      "function decimals() external view returns (uint8)"
    ];

    const erc20 = new ethers.Contract(pythAddress, erc20ABI, deployer);

    try {
      const name = await erc20.name();
      const symbol = await erc20.symbol();
      const decimals = await erc20.decimals();
      console.log("✅ This is an ERC20 token:");
      console.log("  Name:", name);
      console.log("  Symbol:", symbol);
      console.log("  Decimals:", decimals);
    } catch (error) {
      console.log("❌ Not an ERC20 token");
    }

    // Test for Pyth Entropy interface (different from price feeds)
    const entropyABI = [
      "function getRandomNumber() external view returns (uint256)",
      "function requestRandomNumber() external returns (bytes32)",
      "function owner() external view returns (address)"
    ];

    const entropy = new ethers.Contract(pythAddress, entropyABI, deployer);

    try {
      const owner = await entropy.owner();
      console.log("✅ This might be Pyth Entropy:");
      console.log("  Owner:", owner);
    } catch (error) {
      console.log("❌ Not Pyth Entropy interface");
    }

    // Test for actual Pyth price feeds interface
    const pythPriceFeedsABI = [
      "function getValidTimePeriod() external view returns (uint)",
      "function singleUpdateFeeInWei() external view returns (uint)",
      "function wormhole() external view returns (address)"
    ];

    const pythPriceFeeds = new ethers.Contract(pythAddress, pythPriceFeedsABI, deployer);

    try {
      const validTimePeriod = await pythPriceFeeds.getValidTimePeriod();
      console.log("✅ This is Pyth Price Feeds:");
      console.log("  Valid Time Period:", validTimePeriod.toString());
    } catch (error) {
      console.log("❌ Not Pyth Price Feeds interface");
    }

    try {
      const singleFee = await pythPriceFeeds.singleUpdateFeeInWei();
      console.log("  Single Update Fee:", ethers.formatEther(singleFee), "ETH");
    } catch (error) {
      console.log("❌ singleUpdateFeeInWei failed");
    }

    try {
      const wormhole = await pythPriceFeeds.wormhole();
      console.log("  Wormhole Address:", wormhole);
    } catch (error) {
      console.log("❌ wormhole failed");
    }

    // Check if this is actually the correct Pyth price feeds contract
    // by looking for specific function selectors in the bytecode
    console.log("\n🔍 Bytecode analysis:");
    
    // Function selectors for Pyth price feeds
    const selectors = {
      "getUpdateFee": "0x2d70db78",
      "updatePriceFeeds": "0x4b43ed12", 
      "getPriceUnsafe": "0x4e4d9fea",
      "getPrice": "0x3bccf4fd"
    };

    for (const [funcName, selector] of Object.entries(selectors)) {
      const hasFunction = code.includes(selector.slice(2)); // Remove 0x
      console.log(`  ${funcName} (${selector}):`, hasFunction ? "✅ Found" : "❌ Not found");
    }

    console.log("\n📋 Conclusion:");
    console.log("If the function selectors are not found, this is likely NOT the Pyth price feeds contract.");
    console.log("It might be Pyth Entropy or another type of contract at this address.");

  } catch (error) {
    console.error("❌ Verification failed:", error);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
