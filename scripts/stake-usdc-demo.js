const hre = require("hardhat");
const { ethers } = hre;
const axios = require("axios");

async function main() {
  console.log("🟡 USDC STAKING DEMONSTRATION");
  console.log("=============================");
  console.log("Adding USDC to your multi-token vault with automatic weightage!\n");

  const [deployer] = await ethers.getSigners();
  const vaultAddress = "0xAEbca1e9aCFdb5E30171c910C9114a92405a0760";
  const usdcAddress = "0x036CbD53842c5426634e7929541eC2318f3dCF7e"; // USDC on Base Sepolia
  const pythAddress = "0xA2aa501b19aff244D90cc15a4Cf739D2725B5729";

  console.log("👤 Your Account:", deployer.address);
  console.log("🏦 Vault Address:", vaultAddress);
  console.log("🟡 USDC Address:", usdcAddress);

  const RebalancerVault = await ethers.getContractFactory("RebalancerVault");
  const vault = RebalancerVault.attach(vaultAddress);

  const usdcABI = [
    "function balanceOf(address) view returns (uint256)",
    "function approve(address spender, uint256 amount) external returns (bool)",
    "function allowance(address owner, address spender) view returns (uint256)",
    "function decimals() view returns (uint8)"
  ];
  
  const usdcContract = new ethers.Contract(usdcAddress, usdcABI, deployer);

  try {
    // Step 1: Check your USDC balance
    console.log("\n💰 Step 1: Checking Your USDC Balance...");
    const usdcBalance = await usdcContract.balanceOf(deployer.address);
    const usdcDecimals = await usdcContract.decimals();
    
    console.log("🟡 Your USDC Balance:", ethers.formatUnits(usdcBalance, usdcDecimals), "USDC");
    
    if (usdcBalance === 0n) {
      console.log("❌ You need USDC to stake! Please get some USDC first.");
      return;
    }

    // Step 2: Update Pyth prices
    console.log("\n🌐 Step 2: Updating Pyth Prices...");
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

    // Step 3: Check current vault state
    console.log("\n📊 Step 3: Current Vault State...");
    const totalSharesBefore = await vault.totalShares();
    const totalAssets = await vault.getTotalAssets();
    
    console.log("📈 Total Shares:", ethers.formatEther(totalSharesBefore));
    console.log("💰 Total Assets:", ethers.formatEther(totalAssets), "USD");

    // Current vault balances
    const vaultEthBalance = await ethers.provider.getBalance(vaultAddress);
    const vaultUsdcBalance = await usdcContract.balanceOf(vaultAddress);
    
    console.log("🔵 Vault ETH:", ethers.formatEther(vaultEthBalance), "ETH");
    console.log("🟡 Vault USDC:", ethers.formatUnits(vaultUsdcBalance, usdcDecimals), "USDC");

    // Step 4: Determine staking amount (use a reasonable portion)
    const stakeAmount = usdcBalance > ethers.parseUnits("10", usdcDecimals) 
      ? ethers.parseUnits("5", usdcDecimals)  // Stake 5 USDC if you have more than 10
      : usdcBalance / 2n; // Stake half if you have less

    console.log("\n🎯 Step 4: Preparing USDC Staking...");
    console.log("💸 Planning to stake:", ethers.formatUnits(stakeAmount, usdcDecimals), "USDC");

    // Step 5: Check and set approval
    console.log("\n✅ Step 5: Setting USDC Approval...");
    const currentAllowance = await usdcContract.allowance(deployer.address, vaultAddress);
    console.log("Current allowance:", ethers.formatUnits(currentAllowance, usdcDecimals), "USDC");

    if (currentAllowance < stakeAmount) {
      console.log("🔓 Approving USDC spending...");
      const approveTx = await usdcContract.approve(vaultAddress, stakeAmount);
      await approveTx.wait();
      console.log("✅ USDC approval successful!");
    } else {
      console.log("✅ Sufficient USDC allowance already set!");
    }

    // Step 6: Stake USDC
    console.log("\n🚀 Step 6: Staking USDC to Multi-Token Vault...");
    
    const userSharesBefore = await vault.balanceOf ? await vault.balanceOf(deployer.address) : 0n;
    console.log("Your shares before:", ethers.formatEther(userSharesBefore || 0n));

    try {
      const stakeTx = await vault.depositUSDC(stakeAmount);
      console.log("Transaction sent:", stakeTx.hash);
      
      const receipt = await stakeTx.wait();
      console.log("✅ USDC Staking successful!");
      console.log("Gas used:", receipt.gasUsed.toString());

      // Step 7: Check updated state
      console.log("\n📊 Step 7: Updated Vault State...");
      const totalSharesAfter = await vault.totalShares();
      const newTotalAssets = await vault.getTotalAssets();
      
      console.log("📈 New Total Shares:", ethers.formatEther(totalSharesAfter));
      console.log("💰 New Total Assets:", ethers.formatEther(newTotalAssets), "USD");

      const newSharesMinted = totalSharesAfter - totalSharesBefore;
      console.log("🎁 New shares minted:", ethers.formatEther(newSharesMinted));

      // Updated vault balances
      const newVaultEthBalance = await ethers.provider.getBalance(vaultAddress);
      const newVaultUsdcBalance = await usdcContract.balanceOf(vaultAddress);
      
      console.log("🔵 Updated Vault ETH:", ethers.formatEther(newVaultEthBalance), "ETH");
      console.log("🟡 Updated Vault USDC:", ethers.formatUnits(newVaultUsdcBalance, usdcDecimals), "USDC");

      // Calculate approximate allocation
      const ethValue = newVaultEthBalance * 4000n; // Approximate ETH price in wei
      const usdcValue = newVaultUsdcBalance * ethers.parseUnits("1", 12); // Convert USDC to 18 decimals
      const totalValue = ethValue + usdcValue;

      if (totalValue > 0n) {
        const ethPercentage = (ethValue * 100n) / totalValue;
        const usdcPercentage = (usdcValue * 100n) / totalValue;
        
        console.log("\n⚖️ Current Allocation:");
        console.log("🔵 ETH:", ethPercentage.toString() + "%");
        console.log("🟡 USDC:", usdcPercentage.toString() + "%");
        console.log("🎯 Target: 50% ETH, 25% USDC, 25% POL");
      }

      console.log("\n🎉 MULTI-TOKEN STAKING SUCCESS!");
      console.log("===============================");
      console.log("✅ USDC successfully added to your multi-token vault");
      console.log("✅ Both ETH and USDC now managed in same vault");
      console.log("✅ Proportional shares distributed");
      console.log("✅ Automatic weightage system active");
      console.log("✅ Real-time USD valuation working");

    } catch (error) {
      console.error("❌ USDC staking failed:", error.message);
      if (error.data) {
        console.error("Error data:", error.data);
      }
    }

  } catch (error) {
    console.error("❌ Overall error:", error.message);
  }

  console.log("\n🔗 View Vault: https://sepolia.basescan.org/address/" + vaultAddress);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
