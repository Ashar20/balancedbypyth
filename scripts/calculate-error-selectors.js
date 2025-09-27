const hre = require("hardhat");
const { ethers } = hre;

async function main() {
  console.log("🔍 Calculating Error Selectors...");
  console.log("=================================");
  
  const errors = [
    'ZeroAmount()',
    'InsufficientBalance()',
    'DepositsPaused()',
    'VaultNotInitialized()',
    'ShareCalculationError()',
    'PriceStale()',
    'OracleNotSet()',
    'InvalidPriceFeed()',
    'InvalidTargets()',
    'TargetSumNot10000()',
    'NoRebalanceNeeded()',
    'RebalanceTooSoon()',
    'SlippageExceeded()',
    'MaxSlippageExceeded()',
    'UnsupportedAsset()',
    'InsufficientShares()',
    'Unauthorized()',
    'NotOwner()',
    'NotKeeper()',
    'WithdrawalsPaused()',
    'RebalancingPaused()',
    'InvalidParameter()',
    'ParameterOutOfRange()',
    'InvalidAddress()',
    'InvalidSharePrice()',
    'SwapFailed()',
    'TransferFailed()',
    'ApprovalFailed()'
  ];
  
  const targetSelector = '0x19abf40e';
  console.log(`Looking for selector: ${targetSelector}\n`);
  
  for (const error of errors) {
    const selector = ethers.id(error).slice(0, 10);
    const match = selector === targetSelector ? ' ← MATCH!' : '';
    console.log(`${error.padEnd(25)} → ${selector}${match}`);
  }
  
  console.log("\n🔍 Additional common errors:");
  const commonErrors = [
    'Error(string)',
    'Panic(uint256)',
    'require(bool,string)'
  ];
  
  for (const error of commonErrors) {
    const selector = ethers.id(error).slice(0, 10);
    const match = selector === targetSelector ? ' ← MATCH!' : '';
    console.log(`${error.padEnd(25)} → ${selector}${match}`);
  }
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
