const hre = require("hardhat");

async function main() {
  console.log("🔍 Detailed Base Sepolia Debug - Price Feed Investigation");

  const vaultAddress = "0x3fc8c8Bd9F7297f74E665178585cf176AdF18936";
  const pythAddress = "0xA2aa501b19aff244D90cc15a4Cf739D2725B5729";
  
  const [deployer] = await hre.ethers.getSigners();
  console.log("Using account:", deployer.address);

  // Get contract instances
  const RebalancerVault = await hre.ethers.getContractFactory("RebalancerVault");
  const vault = RebalancerVault.attach(vaultAddress);

  console.log("\n📋 Contract Addresses:");
  console.log(`   Vault: ${vaultAddress}`);
  console.log(`   Pyth: ${pythAddress}`);

  try {
    console.log("\n🔍 Step 1: Check vault initialization details...");
    
    // Get oracle configuration from the vault
    try {
      const owner = await vault.owner();
      console.log(`   Owner: ${owner}`);
      
      const initialized = await vault.initialized();
      console.log(`   Initialized: ${initialized}`);
      
      // Try to get oracle configuration (this might fail if not exposed)
      console.log("\n🔮 Step 2: Investigate oracle configuration...");
      
      // Check if we can call the Pyth contract directly
      const pythAbi = [
        "function getValidTimePeriod() external view returns (uint)",
        "function getPrice(bytes32 id) external view returns (int64 price, uint64 confidence, int32 exponent, uint64 publishTime)",
        "function priceFeedExists(bytes32 id) external view returns (bool)"
      ];
      
      const pyth = new hre.ethers.Contract(pythAddress, pythAbi, deployer);
      
      // Test with known price feed IDs
      const testPriceIds = [
        "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace", // ETH/USD
        "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a"  // USDC/USD
      ];
      
      for (const priceId of testPriceIds) {
        try {
          const exists = await pyth.priceFeedExists(priceId);
          console.log(`   Price feed ${priceId.slice(0,10)}... exists: ${exists}`);
          
          if (exists) {
            try {
              const priceData = await pyth.getPrice(priceId);
              console.log(`     Price: ${priceData.price}, Confidence: ${priceData.confidence}, Time: ${priceData.publishTime}`);
            } catch (priceError) {
              console.log(`     Price query failed: ${priceError.message.split('(')[0]}`);
            }
          }
        } catch (error) {
          console.log(`   Error checking feed ${priceId.slice(0,10)}...: ${error.message.split('(')[0]}`);
        }
      }
      
      console.log("\n⏰ Step 3: Check price staleness parameters...");
      
      // Get the valid time period
      try {
        const validTimePeriod = await pyth.getValidTimePeriod();
        console.log(`   Pyth valid time period: ${validTimePeriod} seconds`);
      } catch (error) {
        console.log(`   Could not get valid time period: ${error.message.split('(')[0]}`);
      }
      
      console.log("\n📊 Step 4: Check what price feeds are actually configured in vault...");
      
      // Try to decode the initialization transaction to see what was actually set
      const initTxHash = "0x490d34d03532767279dd1be815af79298018976706d4d3cc700651da2da313bb";
      console.log(`   Checking initialization transaction: ${initTxHash}`);
      
      try {
        const initTx = await deployer.provider.getTransaction(initTxHash);
        if (initTx) {
          console.log(`   Init tx found, block: ${initTx.blockNumber}`);
          
          const initReceipt = await deployer.provider.getTransactionReceipt(initTxHash);
          if (initReceipt && initReceipt.logs) {
            console.log(`   Transaction had ${initReceipt.logs.length} logs`);
            
            // Try to decode logs to see initialization parameters
            for (let i = 0; i < Math.min(initReceipt.logs.length, 3); i++) {
              const log = initReceipt.logs[i];
              console.log(`     Log ${i}: ${log.topics[0]} (${log.data.length} bytes data)`);
            }
          }
        }
      } catch (error) {
        console.log(`   Could not fetch init transaction: ${error.message.split('(')[0]}`);
      }
      
      console.log("\n🧪 Step 5: Test with simpler approach...");
      
      // Try calling vault functions one by one to isolate the issue
      try {
        const totalShares = await vault.totalShares();
        console.log(`   ✅ Total shares: ${hre.ethers.formatEther(totalShares)}`);
      } catch (error) {
        console.log(`   ❌ Total shares failed: ${error.message.split('(')[0]}`);
      }
      
      try {
        const depositsPaused = await vault.depositsPaused();
        console.log(`   ✅ Deposits paused: ${depositsPaused}`);
      } catch (error) {
        console.log(`   ❌ Deposits paused check failed: ${error.message.split('(')[0]}`);
      }
      
      // The issue is likely in getTotalAssets() calling getPrices()
      console.log("\n🎯 Step 6: Diagnosis...");
      console.log("   The issue is likely:");
      console.log("   1. Price feed IDs in vault don't match what's available on Base Sepolia Pyth");
      console.log("   2. Price feeds exist but data is still stale despite our update");
      console.log("   3. Vault's maxAgeSecs parameter is too strict for testnet");
      
      console.log("\n💡 Recommended solutions:");
      console.log("   1. Check actual price feed IDs available on Base Sepolia Pyth");
      console.log("   2. Update vault parameters to allow older prices (increase maxAgeSecs)");
      console.log("   3. Use different price feeds that are actively maintained on testnet");
      
    } catch (error) {
      console.log(`   ❌ Vault investigation failed: ${error.message}`);
    }

  } catch (error) {
    console.error("❌ Debug script error:", error.message);
  }

  console.log("\n📋 Next Steps:");
  console.log("   1. Investigate what price feeds are actually available on Base Sepolia");
  console.log("   2. Consider updating vault parameters for testnet use");
  console.log("   3. Test with known working price feed IDs");

  console.log("\n✅ Detailed debug completed!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Script failed:", error);
    process.exit(1);
  });
