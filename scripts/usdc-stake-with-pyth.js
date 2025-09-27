const { ethers } = require("hardhat");
const fs = require('fs');
const axios = require("axios");

async function main() {
  console.log("💵 USDC staking with Pyth price updates...");

  const [deployer] = await ethers.getSigners();
  console.log("Staking with account:", deployer.address);

  // Load deployment info
  const deploymentInfo = JSON.parse(fs.readFileSync('deployment-base-sepolia.json', 'utf8'));
  const vaultAddress = deploymentInfo.contractAddress;
  const usdcAddress = deploymentInfo.usdcAddress;
  const pythAddress = deploymentInfo.pythAddress;

  console.log("\n📋 Configuration:");
  console.log("  Vault Address:", vaultAddress);
  console.log("  USDC Address:", usdcAddress);
  console.log("  Pyth Address:", pythAddress);

  // Contract ABIs
  const usdcABI = [
    "function balanceOf(address owner) view returns (uint256)",
    "function approve(address spender, uint256 amount) returns (bool)",
    "function allowance(address owner, address spender) view returns (uint256)",
    "function decimals() view returns (uint8)"
  ];

  const vaultABI = [
    "function depositUSDC(uint256 amount) external returns (uint256 shares)",
    "function totalShares() external view returns (uint256)",
    "function initialized() external view returns (bool)",
    "function depositsPaused() external view returns (bool)"
  ];

  const pythABI = [
    "function getUpdateFee(bytes[] calldata updateData) external view returns (uint feeAmount)",
    "function updatePriceFeeds(bytes[] calldata updateData) external payable"
  ];

  const usdc = new ethers.Contract(usdcAddress, usdcABI, deployer);
  const vault = new ethers.Contract(vaultAddress, vaultABI, deployer);
  const pyth = new ethers.Contract(pythAddress, pythABI, deployer);

  try {
    // Step 1: Check vault status
    console.log("\n🔍 Checking vault status...");
    const initialized = await vault.initialized();
    const depositsPaused = await vault.depositsPaused();
    console.log("  Initialized:", initialized);
    console.log("  Deposits paused:", depositsPaused);

    if (!initialized || depositsPaused) {
      console.log("❌ Vault not ready for deposits");
      return;
    }

    // Step 2: Check USDC balance
    const usdcBalance = await usdc.balanceOf(deployer.address);
    const decimals = await usdc.decimals();
    console.log("✅ USDC balance:", ethers.formatUnits(usdcBalance, decimals), "USDC");

    // Step 3: Set staking amount (1 USDC)
    const stakeAmount = ethers.parseUnits("1", decimals);
    console.log("  Staking amount:", ethers.formatUnits(stakeAmount, decimals), "USDC");

    if (usdcBalance < stakeAmount) {
      console.log("❌ Insufficient USDC balance");
      return;
    }

    // Step 4: Update Pyth prices FIRST (critical for USDC deposits)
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
    const updateFee = await pyth.getUpdateFee(updateData);
    console.log("  Update fee:", ethers.formatEther(updateFee), "ETH");

    const updateTx = await pyth.updatePriceFeeds(updateData, { value: updateFee });
    await updateTx.wait();
    console.log("✅ Pyth prices updated successfully!");

    // Step 5: Approve USDC
    const currentAllowance = await usdc.allowance(deployer.address, vaultAddress);
    console.log("\n🔐 USDC allowance:", ethers.formatUnits(currentAllowance, decimals), "USDC");

    if (currentAllowance < stakeAmount) {
      console.log("  Approving USDC...");
      const approveTx = await usdc.approve(vaultAddress, stakeAmount);
      await approveTx.wait();
      console.log("✅ USDC approved!");
    }

    // Step 6: Check shares before
    const sharesBefore = await vault.totalShares();
    console.log("  Total shares before:", ethers.formatEther(sharesBefore));

    // Step 7: Stake USDC
    console.log("\n🚀 Staking USDC...");
    const stakeTx = await vault.depositUSDC(stakeAmount, {
      gasLimit: 500000
    });
    console.log("  Stake tx:", stakeTx.hash);

    const receipt = await stakeTx.wait();

    if (receipt.status === 1) {
      console.log("✅ USDC staking successful!");
      console.log("  Gas used:", receipt.gasUsed.toString());

      // Check shares after
      const sharesAfter = await vault.totalShares();
      console.log("  Total shares after:", ethers.formatEther(sharesAfter));
      console.log("  Shares increase:", ethers.formatEther(sharesAfter - sharesBefore));

      // Check remaining USDC balance
      const usdcBalanceAfter = await usdc.balanceOf(deployer.address);
      console.log("  USDC balance after:", ethers.formatUnits(usdcBalanceAfter, decimals), "USDC");

      console.log("\n🎉 USDC staking completed successfully!");
      console.log("🔗 Transaction:", `https://sepolia.basescan.org/tx/${stakeTx.hash}`);
    } else {
      console.log("❌ Transaction failed");
    }

  } catch (error) {
    console.error("❌ USDC staking failed:", error.message);

    if (error.message.includes("insufficient allowance")) {
      console.log("💡 Need to approve more USDC");
    } else if (error.message.includes("transfer amount exceeds balance")) {
      console.log("💡 Insufficient USDC balance");
    } else if (error.message.includes("execution reverted")) {
      console.log("💡 Contract call reverted - may need fresh Pyth prices");
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });