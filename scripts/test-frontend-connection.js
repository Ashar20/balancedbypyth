const hre = require("hardhat");

async function main() {
  console.log("🔗 Testing frontend connection to deployed contract...");

  const vaultAddress = "0xCb2150bC4f98C9bB843307603CE06Dd4afD8C64c";
  
  // Get the deployer account
  const [deployer] = await hre.ethers.getSigners();
  console.log("Testing with account:", deployer.address);

  // Get contract instance
  const RebalancerVault = await hre.ethers.getContractFactory("RebalancerVault");
  const vault = RebalancerVault.attach(vaultAddress);

  console.log("📋 Testing all contract calls that the frontend makes...");

  try {
    // Test 1: Basic contract info (what frontend displays)
    console.log("\n🔍 Test 1: Basic Contract Information");
    
    const totalShares = await vault.totalShares();
    console.log(`✅ totalShares(): ${totalShares}`);
    
    const initialized = await vault.initialized();
    console.log(`✅ initialized(): ${initialized}`);
    
    const depositsPaused = await vault.depositsPaused();
    console.log(`✅ depositsPaused(): ${depositsPaused}`);
    
    const withdrawalsPaused = await vault.withdrawalsPaused();
    console.log(`✅ withdrawalsPaused(): ${withdrawalsPaused}`);
    
    const owner = await vault.owner();
    console.log(`✅ owner(): ${owner}`);

    // Test 2: Advanced contract calls (what frontend tries to call)
    console.log("\n📊 Test 2: Advanced Contract Calls");
    
    try {
      const vaultInfo = await vault.getVaultInfo();
      console.log(`✅ getVaultInfo(): Success`);
      console.log(`   Total Assets: ${vaultInfo[0]}`);
      console.log(`   Total Shares: ${vaultInfo[1]}`);
      console.log(`   Share Price: ${vaultInfo[2]}`);
    } catch (error) {
      console.log(`⚠️ getVaultInfo(): ${error.message.split('(')[0]}`);
    }
    
    try {
      const allocations = await vault.getCurrentAllocations();
      console.log(`✅ getCurrentAllocations(): Success`);
      console.log(`   Balances: [${allocations[0].map(b => hre.ethers.formatEther(b)).join(', ')}]`);
      console.log(`   Percentages: [${allocations[1].map(p => Number(p)).join(', ')}]`);
    } catch (error) {
      console.log(`⚠️ getCurrentAllocations(): ${error.message.split('(')[0]}`);
    }
    
    try {
      const rebalanceStatus = await vault.getRebalanceStatus();
      console.log(`✅ getRebalanceStatus(): Success`);
      console.log(`   Needs Rebalance: ${rebalanceStatus[0]}`);
      console.log(`   Drift BPS: ${rebalanceStatus[1]}`);
    } catch (error) {
      console.log(`⚠️ getRebalanceStatus(): ${error.message.split('(')[0]}`);
    }

    // Test 3: Check if contract exists (what frontend checks)
    console.log("\n🏗️ Test 3: Contract Existence Check");
    
    const code = await hre.ethers.provider.getCode(vaultAddress);
    const contractExists = code !== "0x";
    console.log(`✅ Contract exists: ${contractExists}`);
    console.log(`   Code length: ${code.length} characters`);

    // Test 4: Network information (what frontend validates)
    console.log("\n🌐 Test 4: Network Information");
    
    const network = await hre.ethers.provider.getNetwork();
    console.log(`✅ Network Name: ${network.name}`);
    console.log(`✅ Chain ID: ${network.chainId}`);
    console.log(`✅ Expected Chain ID: 1301 ${network.chainId === 1301n ? '✓' : '✗'}`);

    // Test 5: Balance checks (what frontend displays)
    console.log("\n💰 Test 5: Balance Information");
    
    const userBalance = await hre.ethers.provider.getBalance(deployer.address);
    console.log(`✅ User ETH Balance: ${hre.ethers.formatEther(userBalance)} ETH`);
    
    const contractBalance = await hre.ethers.provider.getBalance(vaultAddress);
    console.log(`✅ Contract ETH Balance: ${hre.ethers.formatEther(contractBalance)} ETH`);

    // Summary for frontend
    console.log("\n📋 Frontend Compatibility Summary:");
    console.log(`✅ Contract deployed and accessible`);
    console.log(`✅ Basic functions working`);
    console.log(`${initialized ? '✅' : '❌'} Vault initialized`);
    console.log(`${!depositsPaused ? '✅' : '❌'} Deposits allowed`);
    console.log(`${network.chainId === 1301n ? '✅' : '❌'} Correct network (Unichain Sepolia)`);
    console.log(`${contractExists ? '✅' : '❌'} Contract exists`);

  } catch (error) {
    console.error("❌ Error in frontend connection test:", error.message);
  }

  console.log("\n🎯 Frontend Test Instructions:");
  console.log("1. Go to: http://localhost:3000");
  console.log("2. Connect wallet: 0xeb636Cf3a27AbF02D75Cd2FA253ac09af0FE1f90");
  console.log("3. Switch to Unichain Sepolia (Chain ID: 1301)");
  console.log("4. Check debug info matches the results above");
  console.log("5. Try staking a small amount (0.001 ETH)");

  console.log("\n✅ Frontend connection test completed!");
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Script failed:", error);
    process.exit(1);
  });
