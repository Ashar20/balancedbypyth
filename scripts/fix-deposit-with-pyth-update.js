const hre = require("hardhat");
const { ethers } = hre;
const axios = require("axios");

async function main() {
  console.log("🔧 FIXING DEPOSIT ISSUE WITH PYTH UPDATE");
  console.log("========================================");

  const [deployer] = await ethers.getSigners();
  const vaultAddress = "0xAEbca1e9aCFdb5E30171c910C9114a92405a0760";
  const pythAddress = "0xA2aa501b19aff244D90cc15a4Cf739D2725B5729";

  try {
    // Step 1: Update Pyth prices first
    console.log("🌐 Step 1: Updating Pyth Prices...");
    const priceIds = [
      "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace", // ETH/USD
      "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a"  // USDC/USD
    ];
    
    const response = await axios.get('https://hermes.pyth.network/v2/updates/price/latest', {
      params: { ids: priceIds }
    });

    const updateData = response.data.binary.data.map(data => '0x' + data);
    const pythContract = await ethers.getContractAt("IPyth", pythAddress);
    const updateFee = await pythContract.getUpdateFee(updateData);
    
    console.log("💰 Update fee:", ethers.formatEther(updateFee), "ETH");
    
    const updateTx = await pythContract.updatePriceFeeds(updateData, { value: updateFee });
    await updateTx.wait();
    console.log("✅ Pyth prices updated successfully!");

    // Step 2: Wait a moment for prices to settle
    console.log("⏳ Waiting for prices to settle...");
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Step 3: Test deposit immediately after price update
    console.log("\n🚀 Step 2: Testing Deposit After Price Update...");
    const RebalancerVault = await ethers.getContractFactory("RebalancerVault");
    const vault = RebalancerVault.attach(vaultAddress);

    const depositAmount = ethers.parseEther("0.0001");
    console.log("💸 Depositing:", ethers.formatEther(depositAmount), "ETH");

    const sharesBefore = await vault.totalShares();
    console.log("📊 Shares before:", ethers.formatEther(sharesBefore));

    const tx = await vault.depositETH({ value: depositAmount });
    console.log("📝 Transaction hash:", tx.hash);
    
    const receipt = await tx.wait();
    console.log("✅ DEPOSIT SUCCESSFUL!");
    console.log("⛽ Gas used:", receipt.gasUsed.toString());

    const sharesAfter = await vault.totalShares();
    const newShares = sharesAfter - sharesBefore;
    
    console.log("📈 Shares after:", ethers.formatEther(sharesAfter));
    console.log("🎁 New shares minted:", ethers.formatEther(newShares));

    console.log("\n🎉 SOLUTION FOUND!");
    console.log("==================");
    console.log("✅ The issue was STALE PRICE FEEDS");
    console.log("✅ Deposits work after updating Pyth prices");
    console.log("✅ Frontend needs to update prices before deposits");

    console.log("\n🔧 Frontend Fix Required:");
    console.log("=========================");
    console.log("1. Update Pyth prices before each deposit");
    console.log("2. Add price update to the deposit flow");
    console.log("3. Show user when price update is needed");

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
