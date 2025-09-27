const hre = require("hardhat");
const { ethers } = hre;

async function main() {
  console.log("🔍 Quick vault check...");
  
  const vault = await ethers.getContractAt('RebalancerVault', '0xAEbca1e9aCFdb5E30171c910C9114a92405a0760');
  
  try {
    console.log('✅ Initialized:', await vault.initialized());
    console.log('✅ Owner:', await vault.owner());
    console.log('✅ Deposits paused:', await vault.depositsPaused());
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

main().catch(console.error);
