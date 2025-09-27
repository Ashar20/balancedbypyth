const { ethers } = require("hardhat");

async function main() {
  console.log("💰 Staking 0.00001 ETH to the vault contract on Arbitrum Sepolia...");

  // Get the deployer account (your wallet)
  const [deployer] = await ethers.getSigners();
  console.log("Staking with account:", deployer.address);

  // Contract address from Arbitrum Sepolia deployment
  const contractAddress = "0xCb2150bC4f98C9bB843307603CE06Dd4afD8C64c";
  
  // Get contract instance
  const RebalancerVault = await ethers.getContractFactory("RebalancerVault");
  const vault = RebalancerVault.attach(contractAddress);

  try {
    // Check current balance
    const balance = await deployer.provider.getBalance(deployer.address);
    console.log("Current ETH balance:", ethers.formatEther(balance), "ETH");

    // Check if vault is initialized
    const initialized = await vault.initialized();
    console.log("Vault initialized:", initialized);

    // Check if deposits are paused
    const depositsPaused = await vault.depositsPaused();
    console.log("Deposits paused:", depositsPaused);

    if (depositsPaused) {
      console.log("❌ Deposits are paused. Cannot stake.");
      return;
    }

    // Amount to stake: 0.00001 ETH
    const stakeAmount = ethers.parseEther("0.00001");
    console.log("Staking amount:", ethers.formatEther(stakeAmount), "ETH");

    // Check if we have enough balance
    if (balance < stakeAmount) {
      console.log("❌ Insufficient balance for staking");
      return;
    }

    // Get current total shares before staking
    const totalSharesBefore = await vault.totalShares();
    console.log("Total shares before:", ethers.formatEther(totalSharesBefore));

    // Try to get total assets (this might fail due to Pyth)
    console.log("\n🔍 Testing total assets calculation...");
    try {
      const totalAssets = await vault.getTotalAssets();
      console.log("Total assets:", ethers.formatEther(totalAssets));
    } catch (error) {
      console.log("❌ Total assets failed:", error.message);
      console.log("💡 This is likely due to Pyth price feeds not being available");
    }

    // Try to estimate gas for depositETH
    console.log("\n⛽ Gas Estimation:");
    try {
      const gasEstimate = await vault.depositETH.estimateGas({
        value: stakeAmount
      });
      console.log("Gas Estimate:", gasEstimate.toString());
    } catch (error) {
      console.log("❌ Gas estimation failed:", error.message);
      
      // Try to decode the error
      if (error.data) {
        console.log("Error Data:", error.data);
      }
    }

    // Try to stake ETH to the vault
    console.log("\n🚀 Attempting to stake ETH to vault...");
    try {
      const tx = await vault.depositETH({
        value: stakeAmount
      });

      console.log("Transaction submitted:", tx.hash);
      console.log("Waiting for confirmation...");

      // Wait for transaction confirmation
      const receipt = await tx.wait();
      console.log("✅ Transaction confirmed!");
      console.log("  Block number:", receipt.blockNumber);
      console.log("  Gas used:", receipt.gasUsed.toString());

      // Get total shares after staking
      const totalSharesAfter = await vault.totalShares();
      console.log("Total shares after:", ethers.formatEther(totalSharesAfter));

      // Calculate shares received
      const sharesReceived = totalSharesAfter - totalSharesBefore;
      console.log("Shares received:", ethers.formatEther(sharesReceived));

      // Check final balance
      const finalBalance = await deployer.provider.getBalance(deployer.address);
      console.log("Final ETH balance:", ethers.formatEther(finalBalance), "ETH");

      console.log("\n🎉 ETH staking completed successfully!");
      console.log("📄 Contract Address:", contractAddress);
      console.log("🔗 Transaction:", `https://sepolia.arbiscan.io/tx/${tx.hash}`);

    } catch (error) {
      console.log("❌ Staking failed:", error.message);
      
      if (error.message.includes("VaultNotInitialized")) {
        console.log("💡 The vault needs to be initialized first");
      } else if (error.message.includes("DepositsPaused")) {
        console.log("💡 Deposits are currently paused");
      } else if (error.message.includes("insufficient funds")) {
        console.log("💡 Insufficient ETH balance for staking");
      } else if (error.message.includes("PriceStale")) {
        console.log("💡 Pyth price feeds are stale or unavailable");
      }
    }

  } catch (error) {
    console.error("❌ Staking test failed:", error);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
