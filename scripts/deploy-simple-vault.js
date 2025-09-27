const { ethers } = require("hardhat");

async function main() {
  console.log("🚀 Deploying SimpleVault for testing...");

  // Get the deployer account
  const [deployer] = await ethers.getSigners();
  console.log("Deploying with account:", deployer.address);
  console.log("Account balance:", ethers.formatEther(await deployer.provider.getBalance(deployer.address)), "ETH");

  try {
    // Deploy SimpleVault
    console.log("\n📦 Deploying SimpleVault...");
    const SimpleVault = await ethers.getContractFactory("SimpleVault");
    
    const vault = await SimpleVault.deploy();
    await vault.waitForDeployment();
    const vaultAddress = await vault.getAddress();

    console.log("✅ SimpleVault deployed to:", vaultAddress);

    // Test basic functionality
    console.log("\n🧪 Testing basic functionality...");
    
    // Check initial state
    const totalShares = await vault.totalShares();
    const totalETH = await vault.getTotalAssets();
    const owner = await vault.owner();
    
    console.log("  Total Shares:", ethers.formatEther(totalShares));
    console.log("  Total ETH:", ethers.formatEther(totalETH));
    console.log("  Owner:", owner);

    // Test ETH deposit
    console.log("\n💰 Testing ETH deposit...");
    const depositAmount = ethers.parseEther("0.00001");
    
    const tx = await vault.depositETH({
      value: depositAmount
    });
    await tx.wait();
    
    console.log("✅ ETH deposit successful!");
    console.log("  Transaction hash:", tx.hash);
    console.log("  Deposit amount:", ethers.formatEther(depositAmount));

    // Check state after deposit
    const totalSharesAfter = await vault.totalShares();
    const totalETHAfter = await vault.getTotalAssets();
    const userShares = await vault.balanceOf(deployer.address);
    
    console.log("\n📊 State after deposit:");
    console.log("  Total Shares:", ethers.formatEther(totalSharesAfter));
    console.log("  Total ETH:", ethers.formatEther(totalETHAfter));
    console.log("  User Shares:", ethers.formatEther(userShares));

    // Test withdrawal
    console.log("\n💸 Testing ETH withdrawal...");
    const withdrawTx = await vault.withdrawETH(userShares);
    await withdrawTx.wait();
    
    console.log("✅ ETH withdrawal successful!");
    console.log("  Transaction hash:", withdrawTx.hash);

    // Check final state
    const finalShares = await vault.totalShares();
    const finalETH = await vault.getTotalAssets();
    const finalUserShares = await vault.balanceOf(deployer.address);
    
    console.log("\n📊 Final state:");
    console.log("  Total Shares:", ethers.formatEther(finalShares));
    console.log("  Total ETH:", ethers.formatEther(finalETH));
    console.log("  User Shares:", ethers.formatEther(finalUserShares));

    console.log("\n🎉 SimpleVault deployment and testing completed!");
    console.log("📄 Contract Address:", vaultAddress);
    console.log("🔗 Etherscan:", `https://sepolia.etherscan.io/address/${vaultAddress}`);

    // Save deployment info
    const deploymentInfo = {
      network: "sepolia",
      contractAddress: vaultAddress,
      owner: owner,
      deployer: deployer.address,
      deploymentTime: new Date().toISOString(),
      transactionHash: vault.deploymentTransaction().hash
    };

    const fs = require('fs');
    fs.writeFileSync('deployment-simple-vault.json', JSON.stringify(deploymentInfo, null, 2));
    console.log("💾 Deployment info saved to deployment-simple-vault.json");

  } catch (error) {
    console.error("❌ Deployment failed:", error);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
