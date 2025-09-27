const hre = require("hardhat");

async function main() {
  console.log("🚀 Starting RebalancerVault deployment to Unichain Sepolia (force mode)...");

  // Get deployer account
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deploying contracts with account:", deployer.address);
  
  // Skip balance check and proceed with deployment
  console.log("⚡ Skipping balance check - attempting deployment...");

  // Placeholder addresses for Unichain Sepolia
  const USDC = "0x0000000000000000000000000000000000000001"; // Placeholder - need real USDC address
  const POL = "0x0000000000000000000000000000000000000002";  // Placeholder - need real POL address
  const OWNER = deployer.address;

  console.log("📋 Deployment parameters:");
  console.log(`  USDC: ${USDC}`);
  console.log(`  POL: ${POL}`);
  console.log(`  Owner: ${OWNER}`);

  try {
    // Deploy RebalancerVault
    console.log("📦 Deploying RebalancerVault contract...");
    const RebalancerVault = await hre.ethers.getContractFactory("RebalancerVault");
    const vault = await RebalancerVault.deploy(USDC, POL, OWNER);

    console.log("⏳ Waiting for deployment confirmation...");
    await vault.waitForDeployment();

    const vaultAddress = await vault.getAddress();
    console.log(`✅ RebalancerVault deployed to: ${vaultAddress}`);

    console.log("\n🎉 Deployment completed successfully!");
    console.log(`📄 Contract address: ${vaultAddress}`);
    console.log(`🌐 Network: ${hre.network.name}`);
    console.log(`📊 Chain ID: ${hre.network.config.chainId}`);
    console.log(`👤 Deployer: ${deployer.address}`);

    // Test basic functionality
    console.log("\n🧪 Testing basic functionality...");
    
    try {
      const totalShares = await vault.totalShares();
      console.log(`📊 Total shares: ${totalShares}`);
      
      const owner = await vault.owner();
      console.log(`👤 Owner: ${owner}`);
      
      const initialized = await vault.initialized();
      console.log(`🔧 Initialized: ${initialized}`);
      
      console.log(`✅ Basic functionality test passed!`);
      
    } catch (error) {
      console.log("⚠️ Some tests failed:", error.message);
    }

    // Save deployment info
    const deploymentInfo = {
      contract: "RebalancerVault",
      address: vaultAddress,
      network: hre.network.name,
      chainId: hre.network.config.chainId,
      deployer: deployer.address,
      timestamp: new Date().toISOString(),
      parameters: {
        USDC,
        POL,
        OWNER,
      },
      etherscan: {
        url: `https://sepolia.uniscan.xyz/address/${vaultAddress}`,
      }
    };

    const fs = require("fs");
    const deploymentsDir = "./deployments";
    if (!fs.existsSync(deploymentsDir)) {
      fs.mkdirSync(deploymentsDir);
    }

    const filename = `${deploymentsDir}/${hre.network.name}-${Date.now()}.json`;
    fs.writeFileSync(filename, JSON.stringify(deploymentInfo, null, 2));
    console.log(`💾 Deployment info saved to: ${filename}`);

    console.log("\n📋 Next steps:");
    console.log("1. Update frontend with contract address");
    console.log("2. Initialize vault with proper oracle and infrastructure addresses");
    console.log("3. Test deposit/withdrawal functionality");
    console.log("4. Monitor vault performance");

    console.log("\n🔗 Contract Links:");
    console.log(`Block Explorer: https://sepolia.uniscan.xyz/address/${vaultAddress}`);
    
    // Output for easy copy-paste
    console.log("\n📋 Contract Address for Frontend:");
    console.log(`'unichain-sepolia': {`);
    console.log(`  rebalancerVault: "${vaultAddress}",`);
    console.log(`},`);
    
  } catch (error) {
    console.error("❌ Deployment failed:", error.message);
    
    // Check if it's a balance issue
    if (error.message.includes("insufficient funds") || error.message.includes("balance")) {
      console.log("\n💡 This appears to be a balance issue. Please ensure:");
      console.log("1. The wallet has sufficient Unichain Sepolia ETH");
      console.log("2. The funds are on the correct network (Chain ID: 1301)");
      console.log("3. Try using a faucet: https://www.datawallet.com/crypto/get-unichain-testnet-tokens");
    }
    
    throw error;
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });
