const { ethers } = require("hardhat");

async function main() {
  console.log("🔍 Debugging Pyth contract on Arbitrum Sepolia...");

  const [deployer] = await ethers.getSigners();
  console.log("Debugging with account:", deployer.address);

  // Official Pyth contract address on Arbitrum Sepolia
  const pythAddress = "0x549Ebba8036Ab746611B4fFA1423eb0A4Df61440";

  try {
    // Check if contract exists
    const code = await deployer.provider.getBalance(pythAddress);
    console.log("Contract ETH balance:", ethers.formatEther(code), "ETH");

    // Try to call the contract with different function selectors
    const functionSelectors = [
      "0x8da5cb5b", // owner()
      "0x06fdde03", // name()
      "0x95d89b41", // symbol()
      "0x313ce567", // decimals()
      "0x18160ddd", // totalSupply()
      "0x70a08231", // balanceOf(address)
      "0x4e4d9fea", // getPriceUnsafe(bytes32)
      "0x3bccf4fd", // getPrice(bytes32)
      "0x2d70db78", // getUpdateFee(bytes[])
      "0x4b43ed12", // updatePriceFeeds(bytes[])
      "0x0e5c011e", // singleUpdateFeeInWei()
      "0x359fe780", // validTimePeriodSeconds()
      "0x12aa3caf", // wormhole()
    ];

    console.log("\n🔍 Testing function selectors...");
    
    for (const selector of functionSelectors) {
      try {
        const result = await deployer.provider.call({
          to: pythAddress,
          data: selector
        });
        console.log(`✅ ${selector}: ${result}`);
      } catch (error) {
        console.log(`❌ ${selector}: ${error.message}`);
      }
    }

    // Try to get the contract's bytecode and analyze it
    const bytecode = await deployer.provider.getCode(pythAddress);
    console.log("\n📋 Contract Analysis:");
    console.log("  Bytecode length:", bytecode.length);
    console.log("  First 100 chars:", bytecode.substring(0, 100));
    
    // Check if it's a proxy contract
    if (bytecode.includes("0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc")) {
      console.log("  🔍 This appears to be a proxy contract");
      
      // Try to get implementation address
      try {
        const implSlot = "0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc";
        const implAddress = await deployer.provider.getStorageAt(pythAddress, implSlot);
        console.log("  Implementation address:", implAddress);
        
        if (implAddress !== "0x0000000000000000000000000000000000000000000000000000000000000000") {
          const cleanImplAddress = "0x" + implAddress.slice(-40);
          console.log("  Clean implementation address:", cleanImplAddress);
          
          // Check implementation contract
          const implCode = await deployer.provider.getCode(cleanImplAddress);
          console.log("  Implementation code length:", implCode.length);
        }
      } catch (error) {
        console.log("  ❌ Failed to get implementation:", error.message);
      }
    }

  } catch (error) {
    console.error("❌ Debug failed:", error);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
