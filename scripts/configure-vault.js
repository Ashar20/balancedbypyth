const { ethers } = require("hardhat");

async function main() {
  console.log("⚙️ Configuring RebalancerVault with oracle and infrastructure settings...");

  // Get the deployer account
  const [deployer] = await ethers.getSigners();
  console.log("Configuring with account:", deployer.address);

  // Contract address from Sepolia deployment
  const contractAddress = "0xaDEf9791FE8E07b87fD8Df8986Bf55D99983FD5c";
  
  // Get contract instance
  const RebalancerVault = await ethers.getContractFactory("RebalancerVault");
  const vault = RebalancerVault.attach(contractAddress);

  try {
    // Check current owner
    const owner = await vault.owner();
    console.log("Contract owner:", owner);
    
    if (owner.toLowerCase() !== deployer.address.toLowerCase()) {
      console.log("❌ Only the contract owner can configure the vault");
      return;
    }

    // Configuration parameters for Sepolia
    const pythAddress = "0x2880AB155794E7179c9ee2e472bE5683F70772F5"; // Pyth on Sepolia (checksummed)
    const ethUsdId = "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace"; // ETH/USD on Sepolia
    const usdcUsdId = "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a"; // USDC/USD on Sepolia
    const polUsdId = "0x0000000000000000000000000000000000000000000000000000000000000000"; // POL/USD placeholder

    // Infrastructure addresses (placeholders for now)
    const poolManagerAddress = "0x0000000000000000000000000000000000000000"; // Uniswap V4 not deployed yet
    const oracleGuardHookAddress = "0x0000000000000000000000000000000000000000"; // Oracle Guard Hook not deployed yet

    console.log("\n📋 Configuration Parameters:");
    console.log("  Pyth Address:", pythAddress);
    console.log("  ETH/USD Price ID:", ethUsdId);
    console.log("  USDC/USD Price ID:", usdcUsdId);
    console.log("  POL/USD Price ID:", polUsdId);
    console.log("  Pool Manager:", poolManagerAddress);
    console.log("  Oracle Guard Hook:", oracleGuardHookAddress);

    // 1. Update Oracle Configuration
    console.log("\n🔮 Updating Oracle Configuration...");
    try {
      const oracleConfig = {
        pyth: pythAddress, // Already checksummed
        ethUsdId: ethUsdId,
        usdcUsdId: usdcUsdId,
        polUsdId: polUsdId
      };
      
      const tx1 = await vault.updateOracle(oracleConfig);
      await tx1.wait();
      console.log("✅ Oracle configuration updated");
      console.log("  Transaction hash:", tx1.hash);
    } catch (error) {
      console.log("❌ Failed to update oracle configuration:", error.message);
    }

    // 2. Update Infrastructure Configuration (skip for now - requires valid addresses)
    console.log("\n🏗️ Skipping Infrastructure Configuration...");
    console.log("  ⚠️ Infrastructure configuration requires valid Uniswap V4 addresses");
    console.log("  Pool Manager:", poolManagerAddress);
    console.log("  Oracle Guard Hook:", oracleGuardHookAddress);
    console.log("  This will be configured later when Uniswap V4 is deployed");

    // 3. Update Target Allocations (default: 33.33% each)
    console.log("\n🎯 Updating Target Allocations...");
    try {
      const targets = [3333, 3333, 3334]; // 33.33%, 33.33%, 33.34% (sums to 100%)
      
      const tx3 = await vault.updateTargets(targets);
      await tx3.wait();
      console.log("✅ Target allocations updated");
      console.log("  ETH Target: 33.33%");
      console.log("  USDC Target: 33.33%");
      console.log("  POL Target: 33.34%");
      console.log("  Transaction hash:", tx3.hash);
    } catch (error) {
      console.log("❌ Failed to update target allocations:", error.message);
    }

    // 4. Update Rebalance Parameters
    console.log("\n⚙️ Updating Rebalance Parameters...");
    try {
      const params = {
        driftBps: 500,      // 5% drift threshold
        bandBps: 200,       // 2% band
        maxAgeSecs: 300,    // 5 minutes
        minRebalanceInterval: 3600 // 1 hour
      };
      
      const tx4 = await vault.updateParams(params);
      await tx4.wait();
      console.log("✅ Rebalance parameters updated");
      console.log("  Drift Threshold: 5%");
      console.log("  Band: 2%");
      console.log("  Max Price Age: 5 minutes");
      console.log("  Min Rebalance Interval: 1 hour");
      console.log("  Transaction hash:", tx4.hash);
    } catch (error) {
      console.log("❌ Failed to update rebalance parameters:", error.message);
    }

    // 5. Set Keeper (same as owner for now)
    console.log("\n👤 Setting Keeper...");
    try {
      const tx5 = await vault.updateKeeper(deployer.address);
      await tx5.wait();
      console.log("✅ Keeper updated to:", deployer.address);
      console.log("  Transaction hash:", tx5.hash);
    } catch (error) {
      console.log("❌ Failed to update keeper:", error.message);
    }

    // 6. Set Fee Configuration
    console.log("\n💰 Setting Fee Configuration...");
    try {
      const feeBps = 100; // 1% management fee
      const feeRecipient = deployer.address;
      
      const tx6 = await vault.updateFee(feeBps, feeRecipient);
      await tx6.wait();
      console.log("✅ Fee configuration updated");
      console.log("  Management Fee: 1%");
      console.log("  Fee Recipient:", feeRecipient);
      console.log("  Transaction hash:", tx6.hash);
    } catch (error) {
      console.log("❌ Failed to update fee configuration:", error.message);
    }

    // Verify configuration
    console.log("\n🔍 Verifying Configuration...");
    try {
      const oracle = await vault.oracle();
      const infra = await vault.infra();
      const params = await vault.params();
      const keeper = await vault.keeper();
      const feeBps = await vault.feeBps();
      const feeRecipient = await vault.feeRecipient();
      
      console.log("📋 Final Configuration:");
      console.log("  Oracle Pyth:", oracle.pyth);
      console.log("  ETH/USD ID:", oracle.ethUsdId);
      console.log("  USDC/USD ID:", oracle.usdcUsdId);
      console.log("  POL/USD ID:", oracle.polUsdId);
      console.log("  Pool Manager:", infra.poolManager);
      console.log("  Oracle Guard Hook:", infra.hook);
      console.log("  Keeper:", keeper);
      console.log("  Fee BPS:", feeBps.toString());
      console.log("  Fee Recipient:", feeRecipient);
      console.log("  Drift BPS:", params.driftBps.toString());
      console.log("  Band BPS:", params.bandBps.toString());
      console.log("  Max Age Secs:", params.maxAgeSecs.toString());
      console.log("  Min Rebalance Interval:", params.minRebalanceInterval.toString());
    } catch (error) {
      console.log("⚠️ Could not verify all configuration:", error.message);
    }

    console.log("\n🎉 Vault configuration completed!");
    console.log("📄 Contract Address:", contractAddress);
    console.log("🔗 Etherscan:", `https://sepolia.etherscan.io/address/${contractAddress}`);

  } catch (error) {
    console.error("❌ Configuration failed:", error);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
