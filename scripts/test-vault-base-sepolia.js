const hre = require("hardhat");
const { ethers } = hre;
const fs = require('fs');
const axios = require("axios");

async function main() {
  console.log("🧪 Testing RebalancerVault on Base Sepolia with Pyth integration...");

  const [deployer] = await ethers.getSigners();
  console.log("Testing with account:", deployer.address);

  // Load deployment info
  const deploymentInfo = JSON.parse(fs.readFileSync('deployment-base-sepolia.json', 'utf8'));
  const vaultAddress = deploymentInfo.contractAddress;
  const pythAddress = deploymentInfo.pythAddress;

  console.log("\n📋 Test Configuration:");
  console.log("  Vault Address:", vaultAddress);
  console.log("  Pyth Address:", pythAddress);

  const RebalancerVault = await ethers.getContractFactory("RebalancerVault");
  const vault = RebalancerVault.attach(vaultAddress);

  try {
    // Step 1: Check vault status
    console.log("\n🔍 Checking vault status...");
    const isInitialized = await vault.initialized();
    const depositsPaused = await vault.depositsPaused();
    const totalShares = await vault.totalShares();
    const targets = await vault.targets();

    console.log("  Initialized:", isInitialized);
    console.log("  Deposits paused:", depositsPaused);
    console.log("  Total shares:", ethers.formatEther(totalShares));
    console.log("  Targets:", targets.map(t => t.toString()), `(${targets[0]/100}% ETH, ${targets[1]/100}% USDC, ${targets[2]/100}% POL)`);

    if (!isInitialized) {
      console.log("❌ Vault is not initialized. Cannot test staking.");
      return;
    }

    // Step 2: Update Pyth prices before testing vault functions
    console.log("\n🌐 Updating Pyth prices...");
    
    const ethUsdId = "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace";
    const usdcUsdId = "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a";
    const priceIds = [ethUsdId, usdcUsdId];

    // Fetch price updates from Hermes
    const hermesEndpoint = "https://hermes.pyth.network";
    const response = await axios.get(`${hermesEndpoint}/v2/updates/price/latest`, {
      params: { ids: priceIds },
      timeout: 10000
    });

    if (!response.data || !response.data.binary || !response.data.binary.data) {
      console.log("❌ Failed to fetch price updates from Hermes");
      return;
    }

    const updateData = response.data.binary.data.map(update => `0x${update}`);

    // Update prices on Pyth contract
    const pythABI = [
      "function getUpdateFee(bytes[] calldata updateData) external view returns (uint feeAmount)",
      "function updatePriceFeeds(bytes[] calldata updateData) external payable"
    ];
    const pyth = new ethers.Contract(pythAddress, pythABI, deployer);

    const updateFee = await pyth.getUpdateFee(updateData);
    console.log("  Update fee:", ethers.formatEther(updateFee), "ETH");

    const updateTx = await pyth.updatePriceFeeds(updateData, { value: updateFee });
    await updateTx.wait();
    console.log("✅ Pyth prices updated successfully!");

    // Step 3: Test getTotalAssets (this should work now)
    console.log("\n💰 Testing getTotalAssets...");
    try {
      const totalAssets = await vault.getTotalAssets();
      console.log("✅ Total assets:", ethers.formatEther(totalAssets), "USD");
    } catch (error) {
      console.log("❌ getTotalAssets failed:", error.message);
    }

    // Step 4: Test staking ETH
    console.log("\n🚀 Testing ETH staking...");
    const stakeAmount = ethers.parseEther("0.001"); // Stake 0.001 ETH
    console.log("  Staking amount:", ethers.formatEther(stakeAmount), "ETH");

    const balanceBefore = await deployer.provider.getBalance(deployer.address);
    const sharesBefore = await vault.totalShares();

    try {
      const stakeTx = await vault.depositETH({ value: stakeAmount });
      await stakeTx.wait();
      
      const balanceAfter = await deployer.provider.getBalance(deployer.address);
      const sharesAfter = await vault.totalShares();
      
      console.log("✅ ETH staking successful!");
      console.log("  Transaction:", stakeTx.hash);
      console.log("  ETH spent:", ethers.formatEther(balanceBefore - balanceAfter), "ETH");
      console.log("  Shares received:", ethers.formatEther(sharesAfter - sharesBefore));
      console.log("  Total shares now:", ethers.formatEther(sharesAfter));

    } catch (error) {
      console.log("❌ ETH staking failed:", error.message);
    }

    // Step 5: Test vault state after staking
    console.log("\n📊 Vault state after staking...");
    try {
      const finalTotalAssets = await vault.getTotalAssets();
      const finalTotalShares = await vault.totalShares();
      
      console.log("  Total assets:", ethers.formatEther(finalTotalAssets), "USD");
      console.log("  Total shares:", ethers.formatEther(finalTotalShares));
      
      if (finalTotalShares > 0n) {
        const sharePrice = finalTotalAssets * ethers.parseEther("1") / finalTotalShares;
        console.log("  Share price:", ethers.formatEther(sharePrice), "USD per share");
      }

    } catch (error) {
      console.log("❌ Failed to get vault state:", error.message);
    }

    console.log("\n🎉 Vault testing completed!");
    console.log("🔗 Vault Contract:", `https://sepolia.basescan.org/address/${vaultAddress}`);

  } catch (error) {
    console.error("❌ Test failed:", error.message);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
