const { ethers } = require("hardhat");

async function main() {
  console.log("🔍 Testing exact frontend contract calls...");

  const [deployer] = await ethers.getSigners();
  console.log("Testing with account:", deployer.address);

  // Use the same contract address as frontend
  const contractAddress = "0x2b40C2A532beADEd9e8FFB74Be25b90370DB10ba";

  // Use the same ABI as frontend
  const REBALANCER_VAULT_ABI = [
    "function initialized() view returns (bool)",
    "function depositsPaused() view returns (bool)",
    "function owner() view returns (address)",
    "function totalShares() view returns (uint256)",
  ];

  console.log("\n📋 Testing Configuration:");
  console.log("  Contract Address:", contractAddress);
  console.log("  Chain ID:", await deployer.provider.getNetwork().then(n => n.chainId));

  try {
    // Create contract instance exactly like frontend
    const contract = new ethers.Contract(contractAddress, REBALANCER_VAULT_ABI, deployer);

    console.log("\n🔍 Testing contract calls...");

    // Test initialized function
    const initialized = await contract.initialized();
    console.log("  initialized():", initialized);

    // Test depositsPaused function
    const depositsPaused = await contract.depositsPaused();
    console.log("  depositsPaused():", depositsPaused);

    // Test owner function
    const owner = await contract.owner();
    console.log("  owner():", owner);

    // Test totalShares function
    const totalShares = await contract.totalShares();
    console.log("  totalShares():", ethers.formatEther(totalShares));

    // Check if the issue is with the specific function
    if (initialized === true) {
      console.log("\n✅ Contract is responding correctly - initialized = true");
      console.log("💡 Frontend issue might be:");
      console.log("   - Caching problem");
      console.log("   - Wrong network connection");
      console.log("   - State update delay");
    } else {
      console.log("\n❌ Contract shows initialized = false");
      console.log("💡 Need to check actual initialization status");
    }

  } catch (error) {
    console.error("❌ Contract call failed:", error.message);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });