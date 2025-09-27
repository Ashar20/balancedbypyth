const { ethers } = require("hardhat");

async function main() {
  console.log("🔧 Fixing oracle configuration...");

  // Get the deployer account
  const [deployer] = await ethers.getSigners();
  console.log("Fixing with account:", deployer.address);

  // Contract address from Sepolia deployment
  const contractAddress = "0xaDEf9791FE8E07b87fD8Df8986Bf55D99983FD5c";
  
  // Get contract instance
  const RebalancerVault = await ethers.getContractFactory("RebalancerVault");
  const vault = RebalancerVault.attach(contractAddress);

  try {
    // Check current owner
    const owner = await vault.owner();
    console.log("Contract owner:", owner);
    
    if (owner.toLowerCase() !== deployer.address.toLowerCase()) {
      console.log("❌ Only the contract owner can update oracle configuration");
      return;
    }

    // Use a valid POL price ID (using USDC as placeholder for now)
    const pythAddress = "0x2880AB155794E7179c9ee2e472bE5683F70772F5"; // Pyth on Sepolia
    const ethUsdId = "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace"; // ETH/USD on Sepolia
    const usdcUsdId = "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a"; // USDC/USD on Sepolia
    const polUsdId = "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a"; // Using USDC price ID as placeholder

    console.log("\n📋 Updated Oracle Configuration:");
    console.log("  Pyth Address:", pythAddress);
    console.log("  ETH/USD ID:", ethUsdId);
    console.log("  USDC/USD ID:", usdcUsdId);
    console.log("  POL/USD ID:", polUsdId, "(using USDC as placeholder)");

    // Update oracle configuration
    console.log("\n🚀 Updating oracle configuration...");
    
    const oracleConfig = {
      pyth: pythAddress,
      ethUsdId: ethUsdId,
      usdcUsdId: usdcUsdId,
      polUsdId: polUsdId
    };
    
    const tx = await vault.updateOracle(oracleConfig);
    await tx.wait();
    
    console.log("✅ Oracle configuration updated successfully!");
    console.log("  Transaction hash:", tx.hash);

    // Test price fetching
    console.log("\n🧪 Testing price fetch...");
    try {
      const prices = await vault.getPrices();
      console.log("  ETH Price:", prices[0].toString());
      console.log("  USDC Price:", prices[1].toString());
      console.log("  POL Price:", prices[2].toString());
      console.log("✅ Price fetch successful!");
    } catch (error) {
      console.log("  ❌ Price fetch still failing:", error.message);
    }

    // Test total assets
    console.log("\n🧪 Testing total assets...");
    try {
      const totalAssets = await vault.getTotalAssets();
      console.log("  Total Assets:", ethers.formatEther(totalAssets));
      console.log("✅ Total assets calculation successful!");
    } catch (error) {
      console.log("  ❌ Total assets still failing:", error.message);
    }

    console.log("\n🎉 Oracle configuration fix completed!");
    console.log("📄 Contract Address:", contractAddress);
    console.log("🔗 Etherscan:", `https://sepolia.etherscan.io/address/${contractAddress}`);

  } catch (error) {
    console.error("❌ Oracle configuration update failed:", error);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
