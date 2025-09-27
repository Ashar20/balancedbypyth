const { ethers } = require("hardhat");

async function main() {
  console.log("🔍 Debugging staking issue...");

  // Get the deployer account
  const [deployer] = await ethers.getSigners();
  console.log("Debugging with account:", deployer.address);

  // Contract address from Sepolia deployment
  const contractAddress = "0xaDEf9791FE8E07b87fD8Df8986Bf55D99983FD5c";
  
  // Get contract instance
  const RebalancerVault = await ethers.getContractFactory("RebalancerVault");
  const vault = RebalancerVault.attach(contractAddress);

  try {
    // Check basic contract state
    console.log("\n📋 Contract State:");
    const initialized = await vault.initialized();
    const depositsPaused = await vault.depositsPaused();
    const totalShares = await vault.totalShares();
    
    console.log("  Initialized:", initialized);
    console.log("  Deposits Paused:", depositsPaused);
    console.log("  Total Shares:", ethers.formatEther(totalShares));

    // Check oracle configuration
    console.log("\n🔮 Oracle Configuration:");
    const oracle = await vault.oracle();
    console.log("  Pyth Address:", oracle.pyth);
    console.log("  ETH/USD ID:", oracle.ethUsdId);
    console.log("  USDC/USD ID:", oracle.usdcUsdId);
    console.log("  POL/USD ID:", oracle.polUsdId);

    // Check rebalance parameters
    console.log("\n⚙️ Rebalance Parameters:");
    const params = await vault.params();
    console.log("  Max Age Secs:", params.maxAgeSecs);
    console.log("  Drift BPS:", params.driftBps);
    console.log("  Band BPS:", params.bandBps);

    // Try to get prices
    console.log("\n💰 Price Check:");
    try {
      const prices = await vault.getPrices();
      console.log("  ETH Price:", prices[0].toString());
      console.log("  USDC Price:", prices[1].toString());
      console.log("  POL Price:", prices[2].toString());
    } catch (error) {
      console.log("  ❌ Price fetch failed:", error.message);
    }

    // Try to get total assets
    console.log("\n💎 Total Assets Check:");
    try {
      const totalAssets = await vault.getTotalAssets();
      console.log("  Total Assets:", ethers.formatEther(totalAssets));
    } catch (error) {
      console.log("  ❌ Total assets failed:", error.message);
    }

    // Check current balances
    console.log("\n🏦 Current Balances:");
    const ethBalance = await deployer.provider.getBalance(contractAddress);
    console.log("  Contract ETH Balance:", ethers.formatEther(ethBalance));

    // Try to estimate gas for depositETH
    console.log("\n⛽ Gas Estimation:");
    try {
      const stakeAmount = ethers.parseEther("0.00001");
      const gasEstimate = await vault.depositETH.estimateGas({
        value: stakeAmount
      });
      console.log("  Gas Estimate:", gasEstimate.toString());
    } catch (error) {
      console.log("  ❌ Gas estimation failed:", error.message);
      
      // Try to decode the error
      if (error.data) {
        console.log("  Error Data:", error.data);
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
