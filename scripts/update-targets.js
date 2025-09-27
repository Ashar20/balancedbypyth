const { ethers } = require("hardhat");

async function main() {
  console.log("🎯 Updating vault target allocations to 50% ETH...");

  // Get the deployer account
  const [deployer] = await ethers.getSigners();
  console.log("Updating with account:", deployer.address);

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
      console.log("❌ Only the contract owner can update targets");
      return;
    }

    // New target allocations: 50% ETH, 25% USDC, 25% POL
    const targets = [5000, 2500, 2500]; // 50%, 25%, 25% (sums to 100%)
    
    console.log("\n📋 New Target Allocations:");
    console.log("  ETH Target: 50%");
    console.log("  USDC Target: 25%");
    console.log("  POL Target: 25%");

    // Update target allocations
    console.log("\n🎯 Updating Target Allocations...");
    const tx = await vault.updateTargets(targets);
    await tx.wait();
    
    console.log("✅ Target allocations updated successfully!");
    console.log("  Transaction hash:", tx.hash);
    console.log("  ETH Target: 50%");
    console.log("  USDC Target: 25%");
    console.log("  POL Target: 25%");

    // Verify the update
    console.log("\n🔍 Verifying updated targets...");
    try {
      const updatedTargets = await vault.targets();
      console.log("📋 Verified Target Allocations:");
      console.log("  ETH Target:", updatedTargets[0].toString(), "bps (", (Number(updatedTargets[0]) / 100).toFixed(2), "%)");
      console.log("  USDC Target:", updatedTargets[1].toString(), "bps (", (Number(updatedTargets[1]) / 100).toFixed(2), "%)");
      console.log("  POL Target:", updatedTargets[2].toString(), "bps (", (Number(updatedTargets[2]) / 100).toFixed(2), "%)");
    } catch (error) {
      console.log("⚠️ Could not verify targets:", error.message);
    }

    console.log("\n🎉 Target allocation update completed!");
    console.log("📄 Contract Address:", contractAddress);
    console.log("🔗 Etherscan:", `https://sepolia.etherscan.io/address/${contractAddress}`);

  } catch (error) {
    console.error("❌ Target update failed:", error);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
