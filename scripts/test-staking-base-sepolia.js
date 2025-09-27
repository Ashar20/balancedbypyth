const hre = require("hardhat");
const { ethers } = hre;
const fs = require('fs');
const axios = require("axios");

async function main() {
  console.log("🚀 Testing ETH staking on RebalancerVault (Base Sepolia)...");

  const [deployer] = await ethers.getSigners();
  console.log("Testing with account:", deployer.address);

  // Load deployment info
  const deploymentInfo = JSON.parse(fs.readFileSync('deployment-base-sepolia.json', 'utf8'));
  const vaultAddress = deploymentInfo.contractAddress;
  const pythAddress = deploymentInfo.pythAddress;

  console.log("\n📋 Configuration:");
  console.log("  Vault Address:", vaultAddress);
  console.log("  Pyth Address:", pythAddress);

  // Vault ABI for staking
  const vaultABI = [
    "function initialized() external view returns (bool)",
    "function depositsPaused() external view returns (bool)",
    "function totalShares() external view returns (uint256)",
    "function depositETH() external payable returns (uint256 shares)",
    "function getTotalAssets() external view returns (uint256)"
  ];

  const vault = new ethers.Contract(vaultAddress, vaultABI, deployer);

  try {
    // Step 1: Check vault status
    console.log("\n🔍 Checking vault status...");
    const isInitialized = await vault.initialized();
    const depositsPaused = await vault.depositsPaused();
    const totalShares = await vault.totalShares();

    console.log("  Initialized:", isInitialized);
    console.log("  Deposits paused:", depositsPaused);
    console.log("  Total shares:", ethers.formatEther(totalShares));

    if (!isInitialized) {
      console.log("❌ Vault is not initialized. Cannot test staking.");
      return;
    }

    if (depositsPaused) {
      console.log("❌ Deposits are paused. Cannot test staking.");
      return;
    }

    // Step 2: Update Pyth prices (CRITICAL for pull oracle)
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

    // Step 3: Test getTotalAssets (should work now with updated prices)
    console.log("\n💰 Testing getTotalAssets...");
    try {
      const totalAssets = await vault.getTotalAssets();
      console.log("✅ Total assets:", ethers.formatEther(totalAssets), "USD");
    } catch (error) {
      console.log("❌ getTotalAssets failed:", error.message);
      console.log("💡 This might indicate a Pyth integration issue");
    }

    // Step 4: Test ETH staking
    console.log("\n🚀 Testing ETH staking...");
    const stakeAmount = ethers.parseEther("0.001"); // Stake 0.001 ETH
    console.log("  Staking amount:", ethers.formatEther(stakeAmount), "ETH");

    const balanceBefore = await deployer.provider.getBalance(deployer.address);
    const sharesBefore = await vault.totalShares();

    console.log("  ETH balance before:", ethers.formatEther(balanceBefore), "ETH");
    console.log("  Shares before:", ethers.formatEther(sharesBefore));

    try {
      // Estimate gas first
      const gasEstimate = await vault.depositETH.estimateGas({ value: stakeAmount });
      console.log("  Gas estimate:", gasEstimate.toString());

      const stakeTx = await vault.depositETH({ value: stakeAmount });
      console.log("  Transaction submitted:", stakeTx.hash);
      
      const receipt = await stakeTx.wait();
      console.log("  Transaction confirmed in block:", receipt.blockNumber);
      
      const balanceAfter = await deployer.provider.getBalance(deployer.address);
      const sharesAfter = await vault.totalShares();
      
      console.log("✅ ETH staking successful!");
      console.log("  ETH balance after:", ethers.formatEther(balanceAfter), "ETH");
      console.log("  Shares after:", ethers.formatEther(sharesAfter));
      console.log("  Shares received:", ethers.formatEther(sharesAfter - sharesBefore));
      console.log("  Gas used:", receipt.gasUsed.toString());

      // Check final vault state
      try {
        const finalTotalAssets = await vault.getTotalAssets();
        console.log("  Final total assets:", ethers.formatEther(finalTotalAssets), "USD");
        
        if (sharesAfter > 0n) {
          const sharePrice = finalTotalAssets * ethers.parseEther("1") / sharesAfter;
          console.log("  Share price:", ethers.formatEther(sharePrice), "USD per share");
        }
      } catch (error) {
        console.log("  ⚠️ Could not get final vault state:", error.message);
      }

    } catch (error) {
      console.log("❌ ETH staking failed:", error.message);
      
      // Try to get more details about the failure
      if (error.reason) {
        console.log("  Reason:", error.reason);
      }
      if (error.code) {
        console.log("  Code:", error.code);
      }
    }

    console.log("\n🎉 Staking test completed!");
    console.log("🔗 Vault Contract:", `https://sepolia.basescan.org/address/${vaultAddress}`);
    console.log("🐍 Pyth Contract:", `https://sepolia.basescan.org/address/${pythAddress}`);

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
