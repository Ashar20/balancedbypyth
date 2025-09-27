const hre = require("hardhat");
const { ethers } = hre;

async function main() {
  console.log("🔍 Decoding Error 0x19abf40e...");
  
  // Common Solidity error selectors
  const commonErrors = {
    "0x08c379a0": "Error(string)", // Standard revert with message
    "0x4e487b71": "Panic(uint256)", // Panic errors
    "0x19abf40e": "Unknown custom error"
  };
  
  console.log("Error 0x19abf40e corresponds to:", commonErrors["0x19abf40e"] || "Unknown");
  
  // Let's try to find this selector in our contracts
  const [deployer] = await ethers.getSigners();
  const vaultAddress = "0xAEbca1e9aCFdb5E30171c910C9114a92405a0760";
  
  const RebalancerVault = await ethers.getContractFactory("RebalancerVault");
  const vault = RebalancerVault.attach(vaultAddress);
  
  try {
    // Test different scenarios to identify the issue
    console.log("\n🧪 Testing vault functions individually...");
    
    console.log("✅ Basic status:");
    console.log("  Initialized:", await vault.initialized());
    console.log("  Deposits paused:", await vault.depositsPaused());
    console.log("  Total shares:", ethers.formatEther(await vault.totalShares()));
    
    // Test with a very small amount
    console.log("\n🧪 Testing minimal ETH deposit...");
    const minAmount = ethers.parseEther("0.00001");
    console.log("  Amount:", ethers.formatEther(minAmount), "ETH");
    
    try {
      // Try to estimate gas first
      const gasEstimate = await vault.depositETH.estimateGas({ value: minAmount });
      console.log("  Gas estimate:", gasEstimate.toString());
      
      // Try the actual call
      const tx = await vault.depositETH({ value: minAmount });
      const receipt = await tx.wait();
      console.log("✅ Minimal deposit successful!");
      console.log("  TX:", receipt.hash);
      
    } catch (error) {
      console.log("❌ Minimal deposit failed:", error.message);
      
      // Try to decode the revert reason
      if (error.data) {
        console.log("  Error data:", error.data);
        
        // Check if it's a custom error from our contract
        try {
          const decodedError = vault.interface.parseError(error.data);
          console.log("  Decoded error:", decodedError.name, decodedError.args);
        } catch (decodeError) {
          console.log("  Could not decode custom error");
        }
      }
    }
    
  } catch (error) {
    console.error("❌ Error testing:", error.message);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
