const fs = require('fs');

async function main() {
  console.log("🔧 Extracting proper ABI for frontend...");

  try {
    // Read the compiled artifact
    const artifactPath = './artifacts/contracts/RebalancerVault.sol/RebalancerVault.json';
    const artifact = JSON.parse(fs.readFileSync(artifactPath, 'utf8'));
    
    // Extract only the functions we need for the frontend
    const requiredFunctions = [
      'initialized',
      'depositsPaused', 
      'withdrawalsPaused',
      'rebalancingPaused',
      'owner',
      'totalShares',
      'getTotalAssets',
      'balanceOf',
      'depositETH',
      'depositUSDC',
      'depositPOL',
      'withdraw',
      'getSharesForAmount',
      'getAmountForShares',
      'USDC',
      'POL'
    ];

    const requiredEvents = [
      'DepositETH',
      'DepositUSDC',
      'DepositPOL',
      'Transfer'
    ];

    // Filter the ABI
    const filteredABI = artifact.abi.filter(item => {
      if (item.type === 'function') {
        return requiredFunctions.includes(item.name);
      }
      if (item.type === 'event') {
        return requiredEvents.includes(item.name);
      }
      return false;
    });

    console.log("✅ Extracted ABI with", filteredABI.length, "items");
    
    // Create the TypeScript file content
    const tsContent = `// Auto-generated ABI for RebalancerVault
export const REBALANCER_VAULT_ABI = ${JSON.stringify(filteredABI, null, 2)} as const;

// Contract addresses
export const CONTRACT_ADDRESSES = {
  'base-sepolia': {
    rebalancerVault: "0xAEbca1e9aCFdb5E30171c910C9114a92405a0760",
  },
  sepolia: {
    rebalancerVault: "0xaDEf9791FE8E07b87fD8Df8986Bf55D99983FD5c",
  },
  'arbitrum-sepolia': {
    rebalancerVault: "0xCb2150bC4f98C9bB843307603CE06Dd4afD8C64c",
  },
} as const;

// Pyth contract ABI for price updates
export const PYTH_ABI = [
  "function getUpdateFee(bytes[] calldata updateData) external view returns (uint feeAmount)",
  "function updatePriceFeeds(bytes[] calldata updateData) external payable",
  "function getPriceUnsafe(bytes32 id) external view returns (tuple(int64 price, uint64 conf, int32 expo, uint publishTime) memory)",
] as const;

// Pyth contract address on Base Sepolia
export const PYTH_CONTRACT_ADDRESS = "0xA2aa501b19aff244D90cc15a4Cf739D2725B5729";

// Pyth price feed IDs
export const PRICE_FEED_IDS = {
  ETH_USD: "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace",
  USDC_USD: "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a",
} as const;

// Helper function to get contract address for current network
export function getContractAddress(networkId: number) {
  switch (networkId) {
    case 84532: // Base Sepolia (Primary)
      return CONTRACT_ADDRESSES['base-sepolia'].rebalancerVault;
    case 11155111: // Ethereum Sepolia
      return CONTRACT_ADDRESSES.sepolia.rebalancerVault;
    case 421614: // Arbitrum Sepolia
      return CONTRACT_ADDRESSES['arbitrum-sepolia'].rebalancerVault;
    default:
      // Always default to Base Sepolia
      console.log('🔄 Using default Base Sepolia contract for network:', networkId);
      return CONTRACT_ADDRESSES['base-sepolia'].rebalancerVault;
  }
}`;

    // Write the new contracts file
    fs.writeFileSync('./apps/web/src/lib/contracts-fixed.ts', tsContent);
    
    console.log("✅ Created apps/web/src/lib/contracts-fixed.ts");
    console.log("🔧 This should fix the ABI parsing error");

  } catch (error) {
    console.error("❌ Error:", error.message);
  }
}

main();
