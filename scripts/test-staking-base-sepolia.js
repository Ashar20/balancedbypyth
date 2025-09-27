const hre = require("hardhat");
const { ethers } = hre;
const axios = require("axios");

async function main() {
  console.log("💰 Testing staking on Base Sepolia with real Pyth price feeds...");

  const [deployer] = await ethers.getSigners();
  console.log("Testing with account:", deployer.address);

  const vaultAddress = "0x3fc8c8Bd9F7297f74E665178585cf176AdF18936";
  const pythAddress = "0xA2aa501b19aff244D90cc15a4Cf739D2725B5729";
  
  const RebalancerVault = await ethers.getContractFactory("RebalancerVault");
  const vault = RebalancerVault.attach(vaultAddress);

  console.log("\n📋 Configuration:");
  console.log("  Vault Address:", vaultAddress);
  console.log("  Pyth Address:", pythAddress);

  try {
    // Check vault status
    console.log("\n🔍 Checking vault status...");
    const initialized = await vault.initialized();
    const depositsPaused = await vault.depositsPaused();
    const totalSharesBefore = await vault.totalShares();
    
    console.log("  Initialized:", initialized);
    console.log("  Deposits Paused:", depositsPaused);
    console.log("  Total Shares Before:", ethers.formatEther(totalSharesBefore));

    if (!initialized) {
      console.log("❌ Vault is not initialized");
      return;
    }

    if (depositsPaused) {
      console.log("❌ Deposits are paused");
      return;
    }

    // Step 1: Update Pyth price feeds first (pull oracle requirement)
    console.log("\n🔄 Updating Pyth price feeds before staking...");
    
    const ethUsdId = "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace";
    const usdcUsdId = "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a";
    
    // Fetch from Hermes
    const hermesEndpoint = "https://hermes.pyth.network";
    const priceIds = [ethUsdId, usdcUsdId];
    
    const response = await axios.get(`${hermesEndpoint}/v2/updates/price/latest`, {
      params: { ids: priceIds },
      timeout: 10000
    });

    if (!response.data || !response.data.binary || !response.data.binary.data) {
      console.log("❌ Failed to fetch price updates from Hermes");
      return;
    }

    const updateData = response.data.binary.data.map(update => `0x${update}`);
    console.log("  Fetched", updateData.length, "price updates from Hermes");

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
    console.log("  ✅ Pyth prices updated on-chain");

    // Step 2: Test getTotalAssets (this should now work)
    console.log("\n📊 Testing total assets calculation...");
    try {
      const totalAssets = await vault.getTotalAssets();
      console.log("  ✅ Total Assets:", ethers.formatEther(totalAssets), "ETH equivalent");
    } catch (error) {
      console.log("  ❌ Total assets failed:", error.message);
      console.log("  This might indicate an issue with price feed integration");
    }

    // Step 3: Test staking
    const stakeAmount = ethers.parseEther("0.001"); // 0.001 ETH
    console.log("\n💰 Staking", ethers.formatEther(stakeAmount), "ETH...");

    const balanceBefore = await deployer.provider.getBalance(deployer.address);
    console.log("  ETH balance before:", ethers.formatEther(balanceBefore), "ETH");

    try {
      const stakeTx = await vault.depositETH({ value: stakeAmount });
      const receipt = await stakeTx.wait();
      
      console.log("  ✅ Staking successful!");
      console.log("  Transaction:", stakeTx.hash);
      console.log("  Gas used:", receipt.gasUsed.toString());

      // Check results
      const totalSharesAfter = await vault.totalShares();
      const balanceAfter = await deployer.provider.getBalance(deployer.address);
      
      console.log("  Total Shares After:", ethers.formatEther(totalSharesAfter));
      console.log("  ETH balance after:", ethers.formatEther(balanceAfter), "ETH");
      console.log("  Shares received:", ethers.formatEther(totalSharesAfter - totalSharesBefore));

    } catch (error) {
      console.log("  ❌ Staking failed:", error.message);
      
      // Try to diagnose the issue
      if (error.message.includes("execution reverted")) {
        console.log("  💡 This might be due to:");
        console.log("    - Price feed staleness");
        console.log("    - Oracle configuration issues");
        console.log("    - Rebalancing parameters");
      }
    }

    console.log("\n🎉 Test completed!");
    console.log("🔗 Vault Contract:", `https://sepolia.basescan.org/address/${vaultAddress}`);
    console.log("🔗 Pyth Contract:", `https://sepolia.basescan.org/address/${pythAddress}`);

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
