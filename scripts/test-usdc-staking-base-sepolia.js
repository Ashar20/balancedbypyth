const { ethers } = require("hardhat");
const fs = require('fs');
const axios = require("axios");

async function main() {
  console.log("💵 Testing USDC staking on RebalancerVault (Base Sepolia)...");

  const [deployer] = await ethers.getSigners();
  console.log("Testing with account:", deployer.address);

  // Load deployment info
  const deploymentInfo = JSON.parse(fs.readFileSync('deployment-base-sepolia.json', 'utf8'));
  const vaultAddress = deploymentInfo.contractAddress;
  const usdcAddress = deploymentInfo.usdcAddress;
  const pythAddress = deploymentInfo.pythAddress;

  console.log("\n📋 Configuration:");
  console.log("  Vault Address:", vaultAddress);
  console.log("  USDC Address:", usdcAddress);
  console.log("  Pyth Address:", pythAddress);

  // USDC ABI (ERC20)
  const usdcABI = [
    "function balanceOf(address owner) view returns (uint256)",
    "function allowance(address owner, address spender) view returns (uint256)",
    "function approve(address spender, uint256 amount) returns (bool)",
    "function decimals() view returns (uint8)",
    "function symbol() view returns (string)"
  ];

  // Vault ABI for USDC staking
  const vaultABI = [
    "function initialized() external view returns (bool)",
    "function depositsPaused() external view returns (bool)",
    "function totalShares() external view returns (uint256)",
    "function balanceOf(address account) external view returns (uint256)",
    "function depositUSDC(uint256 amount) external returns (uint256 shares)",
    "function getTotalAssets() external view returns (uint256)"
  ];

  const usdc = new ethers.Contract(usdcAddress, usdcABI, deployer);
  const vault = new ethers.Contract(vaultAddress, vaultABI, deployer);

  try {
    // Step 1: Check USDC balance
    console.log("\n💰 Checking USDC balance...");
    const usdcBalance = await usdc.balanceOf(deployer.address);
    const decimals = await usdc.decimals();
    const symbol = await usdc.symbol();

    console.log("  USDC balance:", ethers.formatUnits(usdcBalance, decimals), symbol);
    console.log("  USDC decimals:", decimals);

    if (usdcBalance === 0n) {
      console.log("❌ No USDC balance found");
      console.log("💡 You need USDC tokens to test staking");
      console.log("💡 Try getting USDC from a Base Sepolia faucet or DEX");
      return;
    }

    // Step 2: Check vault status
    console.log("\n🔍 Checking vault status...");
    const isInitialized = await vault.initialized();
    const depositsPaused = await vault.depositsPaused();
    const totalShares = await vault.totalShares();
    const userShares = await vault.balanceOf(deployer.address);

    console.log("  Initialized:", isInitialized);
    console.log("  Deposits paused:", depositsPaused);
    console.log("  Total shares:", ethers.formatEther(totalShares));
    console.log("  User shares:", ethers.formatEther(userShares));

    if (!isInitialized) {
      console.log("❌ Vault is not initialized");
      return;
    }

    if (depositsPaused) {
      console.log("❌ Deposits are paused");
      return;
    }

    // Step 3: Update Pyth prices first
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

    // Step 4: Determine staking amount (use a small amount)
    const stakeAmount = ethers.parseUnits("1", decimals); // 1 USDC
    const maxStake = usdcBalance / 10n; // Use max 10% of balance
    const finalStakeAmount = stakeAmount > maxStake ? maxStake : stakeAmount;

    console.log("\n💵 Preparing USDC staking...");
    console.log("  Planned stake amount:", ethers.formatUnits(finalStakeAmount, decimals), symbol);

    if (finalStakeAmount === 0n) {
      console.log("❌ Stake amount too small");
      return;
    }

    // Step 5: Check and approve USDC allowance
    console.log("\n🔐 Checking USDC allowance...");
    const currentAllowance = await usdc.allowance(deployer.address, vaultAddress);
    console.log("  Current allowance:", ethers.formatUnits(currentAllowance, decimals), symbol);

    if (currentAllowance < finalStakeAmount) {
      console.log("  Need to approve USDC spending...");

      // Approve the vault to spend USDC
      const approveTx = await usdc.approve(vaultAddress, finalStakeAmount);
      console.log("  Approval transaction:", approveTx.hash);
      await approveTx.wait();
      console.log("✅ USDC approval successful!");

      // Verify approval
      const newAllowance = await usdc.allowance(deployer.address, vaultAddress);
      console.log("  New allowance:", ethers.formatUnits(newAllowance, decimals), symbol);
    } else {
      console.log("✅ Sufficient allowance already exists");
    }

    // Step 6: Execute USDC staking
    console.log("\n🚀 Testing USDC staking...");

    const sharesBefore = await vault.totalShares();
    const userSharesBefore = await vault.balanceOf(deployer.address);

    console.log("  Total shares before:", ethers.formatEther(sharesBefore));
    console.log("  User shares before:", ethers.formatEther(userSharesBefore));

    try {
      // Estimate gas first
      const gasEstimate = await vault.depositUSDC.estimateGas(finalStakeAmount);
      console.log("  Gas estimate:", gasEstimate.toString());

      const stakeTx = await vault.depositUSDC(finalStakeAmount);
      console.log("  Transaction submitted:", stakeTx.hash);

      const receipt = await stakeTx.wait();
      console.log("  Transaction confirmed in block:", receipt.blockNumber);

      const sharesAfter = await vault.totalShares();
      const userSharesAfter = await vault.balanceOf(deployer.address);
      const usdcBalanceAfter = await usdc.balanceOf(deployer.address);

      console.log("✅ USDC staking successful!");
      console.log("  USDC balance after:", ethers.formatUnits(usdcBalanceAfter, decimals), symbol);
      console.log("  Total shares after:", ethers.formatEther(sharesAfter));
      console.log("  User shares after:", ethers.formatEther(userSharesAfter));
      console.log("  Shares received:", ethers.formatEther(userSharesAfter - userSharesBefore));
      console.log("  Gas used:", receipt.gasUsed.toString());

      // Check final vault state
      try {
        const finalTotalAssets = await vault.getTotalAssets();
        console.log("  Final total assets:", ethers.formatEther(finalTotalAssets), "USD");
      } catch (error) {
        console.log("  ⚠️ Could not get final vault state:", error.message);
      }

    } catch (error) {
      console.log("❌ USDC staking failed:", error.message);

      if (error.reason) {
        console.log("  Reason:", error.reason);
      }
      if (error.code) {
        console.log("  Code:", error.code);
      }
    }

    console.log("\n🎉 USDC staking test completed!");
    console.log("🔗 Vault Contract:", `https://sepolia.basescan.org/address/${vaultAddress}`);
    console.log("💵 USDC Contract:", `https://sepolia.basescan.org/address/${usdcAddress}`);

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