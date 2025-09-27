const hre = require("hardhat");
const { ethers } = hre;

async function main() {
  console.log("🔍 Debugging Vault Error...");

  const [deployer] = await ethers.getSigners();
  const vaultAddress = "0xAEbca1e9aCFdb5E30171c910C9114a92405a0760";
  const RebalancerVault = await ethers.getContractFactory("RebalancerVault");
  const vault = RebalancerVault.attach(vaultAddress);

  try {
    // Check basic functions first
    console.log("✅ Basic Status:");
    console.log("  Initialized:", await vault.initialized());
    console.log("  Owner:", await vault.owner());
    console.log("  Total Shares:", ethers.formatEther(await vault.totalShares()));

    // Check individual balances
    console.log("\n💰 Individual Balances:");
    const ethBalance = await ethers.provider.getBalance(vaultAddress);
    console.log("  ETH Balance:", ethers.formatEther(ethBalance));

    // Try to get USDC balance
    const usdcAddress = "0x036CbD53842c5426634e7929541eC2318f3dCF7e";
    const usdcContract = await ethers.getContractAt("IERC20", usdcAddress);
    const usdcBalance = await usdcContract.balanceOf(vaultAddress);
    console.log("  USDC Balance:", ethers.formatUnits(usdcBalance, 6));

    // Try getTotalAssets with more specific error handling
    console.log("\n🧪 Testing getTotalAssets...");
    try {
      const totalAssets = await vault.getTotalAssets();
      console.log("✅ Total Assets:", ethers.formatEther(totalAssets), "USD");
    } catch (error) {
      console.log("❌ getTotalAssets failed:", error.message);
      
      // Try to call the function and catch the specific revert reason
      try {
        await vault.getTotalAssets.staticCall();
      } catch (staticError) {
        console.log("Static call error:", staticError);
        if (staticError.data) {
          console.log("Error data:", staticError.data);
          // Try to decode the error
          const errorSelector = staticError.data.slice(0, 10);
          console.log("Error selector:", errorSelector);
        }
      }
    }

    // Check if Pyth prices are available
    console.log("\n🔮 Checking Pyth Prices...");
    const pythAddress = "0xA2aa501b19aff244D90cc15a4Cf739D2725B5729";
    const pythContract = await ethers.getContractAt("IPyth", pythAddress);
    
    const ethPriceId = "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace";
    const usdcPriceId = "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a";
    
    try {
      const ethPrice = await pythContract.getPriceUnsafe(ethPriceId);
      console.log("✅ ETH Price:", ethPrice.price.toString(), "expo:", ethPrice.expo.toString());
    } catch (e) {
      console.log("❌ ETH Price failed:", e.message);
    }
    
    try {
      const usdcPrice = await pythContract.getPriceUnsafe(usdcPriceId);
      console.log("✅ USDC Price:", usdcPrice.price.toString(), "expo:", usdcPrice.expo.toString());
    } catch (e) {
      console.log("❌ USDC Price failed:", e.message);
    }

  } catch (error) {
    console.error("❌ Debug failed:", error.message);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
