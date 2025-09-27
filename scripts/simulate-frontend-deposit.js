const hre = require("hardhat");
const { ethers } = hre;
const axios = require("axios");

async function main() {
  console.log("🎯 SIMULATING FRONTEND DEPOSIT FLOW");
  console.log("===================================");

  const [deployer] = await ethers.getSigners();
  const vaultAddress = "0xAEbca1e9aCFdb5E30171c910C9114a92405a0760";
  const pythAddress = "0xA2aa501b19aff244D90cc15a4Cf739D2725B5729";

  console.log("👤 Wallet:", deployer.address);
  console.log("🏦 Vault:", vaultAddress);
  console.log("🔮 Pyth:", pythAddress);

  try {
    // Step 1: Check vault state (like frontend does)
    console.log("\n📊 Step 1: Reading Vault State...");
    const RebalancerVault = await ethers.getContractFactory("RebalancerVault");
    const vault = RebalancerVault.attach(vaultAddress);

    const initialized = await vault.initialized();
    const depositsPaused = await vault.depositsPaused();
    
    console.log("✅ Initialized:", initialized);
    console.log("✅ Deposits Paused:", depositsPaused);

    if (!initialized) {
      console.log("❌ VAULT NOT INITIALIZED");
      return;
    }

    if (depositsPaused) {
      console.log("❌ DEPOSITS PAUSED");
      return;
    }

    // Step 2: Update Pyth prices (like frontend does)
    console.log("\n🌐 Step 2: Updating Pyth Prices...");
    const priceIds = [
      "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace", // ETH_USD
      "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a"  // USDC_USD
    ];
    
    const response = await axios.get('https://hermes.pyth.network/v2/updates/price/latest', {
      params: { ids: priceIds },
      timeout: 10000
    });

    const updateData = response.data.binary.data.map(update => `0x${update}`);
    const pythContract = await ethers.getContractAt("IPyth", pythAddress);
    const updateFee = await pythContract.getUpdateFee(updateData);
    
    console.log("💰 Update fee:", ethers.formatEther(updateFee), "ETH");
    
    const updateTx = await pythContract.updatePriceFeeds(updateData, { value: updateFee });
    await updateTx.wait();
    console.log("✅ Prices updated!");

    // Step 3: Immediate deposit (like frontend does)
    console.log("\n💸 Step 3: Depositing ETH...");
    const depositAmount = ethers.parseEther("0.001"); // 0.001 ETH
    
    console.log("Amount:", ethers.formatEther(depositAmount), "ETH");
    
    const sharesBefore = await vault.totalShares();
    console.log("Shares before:", ethers.formatEther(sharesBefore));

    // This is exactly what the frontend does
    const depositTx = await vault.depositETH({ value: depositAmount });
    console.log("📝 TX Hash:", depositTx.hash);
    
    const receipt = await depositTx.wait();
    console.log("✅ DEPOSIT SUCCESSFUL!");
    console.log("⛽ Gas used:", receipt.gasUsed.toString());

    const sharesAfter = await vault.totalShares();
    const newShares = sharesAfter - sharesBefore;
    
    console.log("Shares after:", ethers.formatEther(sharesAfter));
    console.log("New shares:", ethers.formatEther(newShares));

    console.log("\n🎉 FRONTEND FLOW SIMULATION COMPLETE!");
    console.log("=====================================");
    console.log("✅ Contract reads work");
    console.log("✅ Pyth updates work"); 
    console.log("✅ Deposits work after price update");
    console.log("✅ The issue is frontend network connection");

    console.log("\n🔧 Frontend should now work after changes:");
    console.log("==========================================");
    console.log("1. Forced Base Sepolia in wagmi config");
    console.log("2. Removed chain ID checks in contract reads");
    console.log("3. Added better logging for debugging");

  } catch (error) {
    console.error("❌ Error:", error.message);
    if (error.data) {
      console.error("Error data:", error.data);
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
