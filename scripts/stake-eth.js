const { ethers } = require("hardhat");

async function main() {
  console.log("💰 Staking 0.00001 ETH to the vault contract...");

  // Get the deployer account (your wallet)
  const [deployer] = await ethers.getSigners();
  console.log("Staking with account:", deployer.address);

  // Contract address from Sepolia deployment
  const contractAddress = "0xaDEf9791FE8E07b87fD8Df8986Bf55D99983FD5c";
  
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

    // Stake ETH to the vault
    console.log("\n🚀 Staking ETH to vault...");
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
    console.log("🔗 Transaction:", `https://sepolia.etherscan.io/tx/${tx.hash}`);

  } catch (error) {
    console.error("❌ Staking failed:", error);
    
    if (error.message.includes("VaultNotInitialized")) {
      console.log("💡 The vault needs to be initialized first");
    } else if (error.message.includes("DepositsPaused")) {
      console.log("💡 Deposits are currently paused");
    } else if (error.message.includes("insufficient funds")) {
      console.log("💡 Insufficient ETH balance for staking");
    }
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
