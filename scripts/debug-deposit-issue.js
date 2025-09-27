const hre = require("hardhat");
const { ethers } = hre;

async function main() {
  console.log("🔍 DEBUGGING DEPOSIT ISSUE");
  console.log("==========================");

  const [deployer] = await ethers.getSigners();
  const vaultAddress = "0xAEbca1e9aCFdb5E30171c910C9114a92405a0760";

  console.log("👤 Testing with wallet:", deployer.address);
  console.log("🏦 Vault address:", vaultAddress);
  console.log("🌐 Network: Base Sepolia");

  try {
    const RebalancerVault = await ethers.getContractFactory("RebalancerVault");
    const vault = RebalancerVault.attach(vaultAddress);

    console.log("\n📊 Current Vault State:");
    console.log("======================");
    
    const initialized = await vault.initialized();
    const depositsPaused = await vault.depositsPaused();
    const totalShares = await vault.totalShares();
    const owner = await vault.owner();
    
    console.log("✅ Initialized:", initialized);
    console.log("✅ Deposits Paused:", depositsPaused);
    console.log("✅ Total Shares:", ethers.formatEther(totalShares));
    console.log("✅ Owner:", owner);

    if (!initialized) {
      console.log("❌ VAULT NOT INITIALIZED - This is the problem!");
      return;
    }

    if (depositsPaused) {
      console.log("❌ DEPOSITS PAUSED - This is the problem!");
      return;
    }

    console.log("\n💰 Wallet Balance:");
    const balance = await ethers.provider.getBalance(deployer.address);
    console.log("ETH Balance:", ethers.formatEther(balance), "ETH");

    if (balance < ethers.parseEther("0.001")) {
      console.log("❌ INSUFFICIENT ETH BALANCE - Need at least 0.001 ETH");
      return;
    }

    console.log("\n🧪 Testing Small ETH Deposit:");
    console.log("=============================");
    
    const depositAmount = ethers.parseEther("0.0001");
    console.log("Attempting to deposit:", ethers.formatEther(depositAmount), "ETH");

    try {
      // Try to estimate gas first
      const gasEstimate = await vault.depositETH.estimateGas({ value: depositAmount });
      console.log("✅ Gas estimate:", gasEstimate.toString());

      // Try the actual deposit
      const tx = await vault.depositETH({ value: depositAmount });
      console.log("✅ Transaction sent:", tx.hash);
      
      const receipt = await tx.wait();
      console.log("✅ DEPOSIT SUCCESSFUL!");
      console.log("   Gas used:", receipt.gasUsed.toString());
      
      const newTotalShares = await vault.totalShares();
      console.log("   New total shares:", ethers.formatEther(newTotalShares));

    } catch (error) {
      console.log("❌ DEPOSIT FAILED:", error.message);
      
      if (error.data) {
        console.log("   Error data:", error.data);
      }
      
      if (error.reason) {
        console.log("   Reason:", error.reason);
      }

      // Common deposit failure reasons
      console.log("\n🔧 Common Deposit Failure Reasons:");
      console.log("==================================");
      console.log("1. Vault not initialized");
      console.log("2. Deposits paused");
      console.log("3. Insufficient gas");
      console.log("4. Insufficient ETH balance");
      console.log("5. Wrong network (should be Base Sepolia)");
      console.log("6. Price feeds stale (need Pyth update)");
    }

  } catch (error) {
    console.error("❌ Overall error:", error.message);
  }

  console.log("\n💡 Frontend Troubleshooting:");
  console.log("============================");
  console.log("1. Ensure MetaMask is on Base Sepolia (Chain ID 84532)");
  console.log("2. Ensure wallet has sufficient ETH");
  console.log("3. Try refreshing the page");
  console.log("4. Check browser console for specific error messages");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
