const hre = require("hardhat");
const { ethers } = hre;
const axios = require("axios");

async function main() {
  console.log("🎯 MULTI-TOKEN VAULT DEMONSTRATION");
  console.log("===================================");
  console.log("Showing ETH + USDC staking with automatic weightage management\n");

  const [deployer] = await ethers.getSigners();
  console.log("👤 Account:", deployer.address);
  console.log("🏦 Vault:", "0xAEbca1e9aCFdb5E30171c910C9114a92405a0760");

  const vaultAddress = "0xAEbca1e9aCFdb5E30171c910C9114a92405a0760";
  const pythAddress = "0xA2aa501b19aff244D90cc15a4Cf739D2725B5729";
  const usdcAddress = "0x036CbD53842c5426634e7929541eC2318f3dCF7e";

  const RebalancerVault = await ethers.getContractFactory("RebalancerVault");
  const vault = RebalancerVault.attach(vaultAddress);

  try {
    // Update Pyth prices first
    console.log("🌐 Updating Pyth prices...");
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
    console.log("✅ Prices updated!\n");

    // === INITIAL VAULT STATE ===
    console.log("📊 INITIAL VAULT STATE");
    console.log("=====================");
    
    const initialTotalAssets = await vault.getTotalAssets();
    const initialTotalShares = await vault.totalShares();
    const initialUserShares = await vault.balanceOf(deployer.address);
    
    console.log("💰 Total Assets:", ethers.formatEther(initialTotalAssets), "USD");
    console.log("📈 Total Shares:", ethers.formatEther(initialTotalShares));
    console.log("👤 Your Shares:", ethers.formatEther(initialUserShares));

    // Get current balances
    const initialEthBalance = await ethers.provider.getBalance(vaultAddress);
    const usdcContract = await ethers.getContractAt("IERC20", usdcAddress);
    const initialUsdcBalance = await usdcContract.balanceOf(vaultAddress);
    
    console.log("🔵 ETH Balance:", ethers.formatEther(initialEthBalance), "ETH");
    console.log("🟡 USDC Balance:", ethers.formatUnits(initialUsdcBalance, 6), "USDC");

    // Calculate current weightage
    if (initialTotalAssets > 0n) {
      const ethValue = initialEthBalance * ethers.parseEther("4000") / ethers.parseEther("1"); // Approximate ETH price
      const usdcValue = initialUsdcBalance * ethers.parseEther("1") / ethers.parseUnits("1", 6); // USDC value
      
      const ethWeight = (ethValue * 10000n) / initialTotalAssets;
      const usdcWeight = (usdcValue * 10000n) / initialTotalAssets;
      
      console.log("⚖️  Current Allocation:");
      console.log("   ETH:", (ethWeight / 100n).toString() + "." + (ethWeight % 100n).toString().padStart(2, '0') + "%");
      console.log("   USDC:", (usdcWeight / 100n).toString() + "." + (usdcWeight % 100n).toString().padStart(2, '0') + "%");
    }
    
    console.log("🎯 Target Allocation: 50% ETH, 25% USDC, 25% POL\n");

    // === DEMONSTRATE ETH STAKING ===
    console.log("🚀 STAKING MORE ETH");
    console.log("==================");
    
    const ethStakeAmount = ethers.parseEther("0.0005");
    console.log("💸 Staking:", ethers.formatEther(ethStakeAmount), "ETH");
    
    const ethStakeTx = await vault.depositETH({ value: ethStakeAmount });
    const ethStakeReceipt = await ethStakeTx.wait();
    
    // Find the shares received from the event
    const depositEvent = ethStakeReceipt.logs.find(log => {
      try {
        const decoded = vault.interface.parseLog(log);
        return decoded.name === 'DepositETH';
      } catch (e) {
        return false;
      }
    });
    
    if (depositEvent) {
      const decoded = vault.interface.parseLog(depositEvent);
      console.log("✅ ETH Staking successful!");
      console.log("📈 Shares received:", ethers.formatEther(decoded.args.shares));
    }

    // === SHOW UPDATED STATE ===
    console.log("\n📊 UPDATED VAULT STATE");
    console.log("=====================");
    
    const newTotalAssets = await vault.getTotalAssets();
    const newTotalShares = await vault.totalShares();
    const newUserShares = await vault.balanceOf(deployer.address);
    
    console.log("💰 Total Assets:", ethers.formatEther(newTotalAssets), "USD");
    console.log("📈 Total Shares:", ethers.formatEther(newTotalShares));
    console.log("👤 Your Shares:", ethers.formatEther(newUserShares));

    const newEthBalance = await ethers.provider.getBalance(vaultAddress);
    const newUsdcBalance = await usdcContract.balanceOf(vaultAddress);
    
    console.log("🔵 ETH Balance:", ethers.formatEther(newEthBalance), "ETH");
    console.log("🟡 USDC Balance:", ethers.formatUnits(newUsdcBalance, 6), "USDC");

    // Calculate your ownership percentage
    if (newTotalShares > 0n) {
      const ownershipPercentage = (newUserShares * 10000n) / newTotalShares;
      console.log("🏆 Your Ownership:", (ownershipPercentage / 100n).toString() + "." + (ownershipPercentage % 100n).toString().padStart(2, '0') + "%");
      
      const yourValue = (newUserShares * newTotalAssets) / newTotalShares;
      console.log("💎 Your Value:", ethers.formatEther(yourValue), "USD");
    }

    console.log("\n🎉 MULTI-TOKEN VAULT FEATURES:");
    console.log("==============================");
    console.log("✅ Both ETH and USDC can be staked in the same vault");
    console.log("✅ Automatic USD valuation using Pyth price feeds");  
    console.log("✅ Proportional share distribution");
    console.log("✅ Target allocation management (50% ETH, 25% USDC, 25% POL)");
    console.log("✅ Real-time weightage calculation");
    console.log("✅ Your ownership percentage tracked automatically");
    
    console.log("\n🔗 View on BaseScan: https://sepolia.basescan.org/address/" + vaultAddress);

  } catch (error) {
    console.error("❌ Demo failed:", error.message);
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
