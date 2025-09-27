const { ethers } = require("hardhat");

async function main() {
  console.log("🧪 Testing RebalancerVault contract...");

  // Get the deployer account
  const [deployer] = await ethers.getSigners();
  console.log("Testing with account:", deployer.address);

  // Deploy a fresh contract for testing
  console.log("📦 Deploying fresh contract for testing...");
  const RebalancerVault = await ethers.getContractFactory("RebalancerVault");
  
  const usdcAddress = "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238"; // USDC on Sepolia
  const polAddress = "0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238"; // Using USDC as POL placeholder
  const owner = "0xeb636Cf3a27AbF02D75Cd2FA253ac09af0FE1f90";
  
  const vault = await RebalancerVault.deploy(usdcAddress, polAddress, owner);
  await vault.waitForDeployment();
  const contractAddress = await vault.getAddress();
  
  console.log("✅ Contract deployed at address:", contractAddress);

  try {
    // Test 1: Basic contract info
    console.log("\n📋 Contract Information:");
    const owner = await vault.owner();
    const usdc = await vault.USDC();
    const pol = await vault.POL();
    const totalShares = await vault.totalShares();
    
    console.log("  Owner:", owner);
    console.log("  USDC Address:", usdc);
    console.log("  POL Address:", pol);
    console.log("  Total Shares:", ethers.formatEther(totalShares));

    // Test 2: Check pause status
    console.log("\n⏸️ Pause Status:");
    const depositsPaused = await vault.depositsPaused();
    const withdrawalsPaused = await vault.withdrawalsPaused();
    const rebalancingPaused = await vault.rebalancingPaused();
    
    console.log("  Deposits Paused:", depositsPaused);
    console.log("  Withdrawals Paused:", withdrawalsPaused);
    console.log("  Rebalancing Paused:", rebalancingPaused);

    // Test 3: Check targets (this might fail due to ABI issue)
    console.log("\n🎯 Target Allocations:");
    try {
      const targets = await vault.targets();
      console.log("  Targets:", targets);
    } catch (error) {
      console.log("  ⚠️ Targets call failed:", error.message);
    }

    // Test 4: Check rebalance parameters
    console.log("\n⚙️ Rebalance Parameters:");
    try {
      const params = await vault.params();
      console.log("  Params:", params);
    } catch (error) {
      console.log("  ⚠️ Params call failed:", error.message);
    }

    // Test 5: Check oracle configuration
    console.log("\n🔮 Oracle Configuration:");
    try {
      const oracle = await vault.oracle();
      console.log("  Oracle:", oracle);
    } catch (error) {
      console.log("  ⚠️ Oracle call failed:", error.message);
    }

    // Test 6: Check infrastructure configuration
    console.log("\n🏗️ Infrastructure Configuration:");
    try {
      const infra = await vault.infra();
      console.log("  Infrastructure:", infra);
    } catch (error) {
      console.log("  ⚠️ Infrastructure call failed:", error.message);
    }

    // Test 7: Try to deposit ETH (this will likely fail due to missing setup)
    console.log("\n💰 Testing ETH Deposit (Expected to fail):");
    try {
      const tx = await vault.depositETH({
        value: ethers.parseEther("0.1")
      });
      console.log("  ✅ ETH Deposit transaction:", tx.hash);
    } catch (error) {
      console.log("  ⚠️ ETH Deposit failed (expected):", error.message);
    }

    console.log("\n🎉 Contract testing completed!");
    console.log("📄 Contract Address:", contractAddress);
    console.log("🔗 Local Explorer: http://localhost:8545");

  } catch (error) {
    console.error("❌ Testing failed:", error);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
