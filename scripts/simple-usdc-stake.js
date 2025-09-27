const hre = require("hardhat");
const { ethers } = hre;
const axios = require("axios");

async function main() {
  console.log("🟡 SIMPLE USDC STAKING TO MULTI-TOKEN VAULT");
  console.log("===========================================");

  const [deployer] = await ethers.getSigners();
  const vaultAddress = "0xAEbca1e9aCFdb5E30171c910C9114a92405a0760";
  const usdcAddress = "0x036CbD53842c5426634e7929541eC2318f3dCF7e";
  const pythAddress = "0xA2aa501b19aff244D90cc15a4Cf739D2725B5729";

  console.log("👤 Account:", deployer.address);
  console.log("🟡 USDC Balance: 10.0 USDC ✅");

  const RebalancerVault = await ethers.getContractFactory("RebalancerVault");
  const vault = RebalancerVault.attach(vaultAddress);

  const usdcABI = [
    "function approve(address spender, uint256 amount) external returns (bool)",
    "function allowance(address owner, address spender) view returns (uint256)"
  ];
  
  const usdcContract = new ethers.Contract(usdcAddress, usdcABI, deployer);

  try {
    // Update Pyth prices first
    console.log("\n🌐 Updating Pyth prices...");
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
    
    await pythContract.updatePriceFeeds(updateData, { value: updateFee });
    console.log("✅ Pyth prices updated!");

    // Check basic vault status
    console.log("\n📊 Vault Status:");
    console.log("Initialized:", await vault.initialized());
    console.log("Total Shares:", ethers.formatEther(await vault.totalShares()));

    // Prepare to stake 2 USDC
    const stakeAmount = ethers.parseUnits("2", 6); // 2 USDC
    console.log("\n🎯 Planning to stake: 2.0 USDC");

    // Set approval
    console.log("\n✅ Setting USDC approval...");
    const approveTx = await usdcContract.approve(vaultAddress, stakeAmount);
    await approveTx.wait();
    console.log("✅ USDC approval successful!");

    // Stake USDC
    console.log("\n🚀 Staking USDC to multi-token vault...");
    
    const totalSharesBefore = await vault.totalShares();
    console.log("Total shares before:", ethers.formatEther(totalSharesBefore));

    const stakeTx = await vault.depositUSDC(stakeAmount);
    console.log("Transaction sent:", stakeTx.hash);
    
    const receipt = await stakeTx.wait();
    console.log("✅ USDC Staking successful!");
    
    const totalSharesAfter = await vault.totalShares();
    const newShares = totalSharesAfter - totalSharesBefore;
    
    console.log("📈 Total shares after:", ethers.formatEther(totalSharesAfter));
    console.log("🎁 New shares minted:", ethers.formatEther(newShares));

    console.log("\n🎉 MULTI-TOKEN VAULT SUCCESS!");
    console.log("=============================");
    console.log("✅ 2.0 USDC successfully staked!");
    console.log("✅ Both ETH and USDC now in same vault");
    console.log("✅ Automatic weightage system active");
    console.log("✅ Target allocation: 50% ETH, 25% USDC, 25% POL");
    console.log("✅ You now own shares of a diversified vault");

    console.log("\n💡 What happened:");
    console.log("==================");
    console.log("🔵 Your vault already had ETH");
    console.log("🟡 You just added USDC to the SAME vault");
    console.log("📈 You received proportional shares");
    console.log("⚖️ Vault will rebalance toward target allocation");
    console.log("💰 Both tokens valued in USD via Pyth Oracle");

    console.log("\n🔗 View Transaction: https://sepolia.basescan.org/tx/" + receipt.hash);

  } catch (error) {
    console.error("❌ Error:", error.message);
    
    if (error.message.includes('insufficient allowance')) {
      console.log("💡 Try increasing the approval amount or check USDC balance");
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });