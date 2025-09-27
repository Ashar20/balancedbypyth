// Contract addresses and ABIs for the RebalancerVault

export const CONTRACT_ADDRESSES = {
  // Local Hardhat deployment
  hardhat: {
    rebalancerVault: "0xCf7Ed3AccA5a467e9e704C703E8D87F634fB0Fc9",
  },
  // Base Sepolia (Primary - WORKING with Pyth!)
  'base-sepolia': {
    rebalancerVault: "0xAEbca1e9aCFdb5E30171c910C9114a92405a0760",
  },
  // Ethereum Sepolia (Backup)
  sepolia: {
    rebalancerVault: "0xaDEf9791FE8E07b87fD8Df8986Bf55D99983FD5c",
  },
  // Arbitrum Sepolia (Has issues with Pyth)
  'arbitrum-sepolia': {
    rebalancerVault: "0xCb2150bC4f98C9bB843307603CE06Dd4afD8C64c",
  },
} as const

// Comprehensive ABI for the RebalancerVault contract
export const REBALANCER_VAULT_ABI = [
  // View functions
  "function owner() view returns (address)",
  "function totalShares() view returns (uint256)",
  "function USDC() view returns (address)",
  "function POL() view returns (address)",
  "function depositsPaused() view returns (bool)",
  "function withdrawalsPaused() view returns (bool)",
  "function rebalancingPaused() view returns (bool)",
  "function initialized() view returns (bool)",
  "function getTotalAssets() view returns (uint256)",
  "function getSharesForAmount(uint256 amount, uint8 tokenType) view returns (uint256)",
  "function getAmountForShares(uint256 shares, uint8 tokenType) view returns (uint256)",
  "function balanceOf(address account) view returns (uint256)",
  
  // Write functions
  "function depositETH() external payable returns (uint256 shares)",
  "function depositUSDC(uint256 amount) external returns (uint256 shares)",
  "function depositPOL(uint256 amount) external returns (uint256 shares)",
  "function withdrawETH(uint256 shares) external returns (uint256 amount)",
  "function withdrawUSDC(uint256 shares) external returns (uint256 amount)",
  "function withdrawPOL(uint256 shares) external returns (uint256 amount)",
  "function rebalance() external",
  
  // Events
  "event DepositETH(address indexed user, uint256 amount, uint256 shares)",
  "event DepositUSDC(address indexed user, uint256 amount, uint256 shares)",
  "event DepositPOL(address indexed user, uint256 amount, uint256 shares)",
  "event WithdrawETH(address indexed user, uint256 shares, uint256 amount)",
  "event WithdrawUSDC(address indexed user, uint256 shares, uint256 amount)",
  "event WithdrawPOL(address indexed user, uint256 shares, uint256 amount)",
  "event Rebalance(uint256[3] allocations, uint256 drift)",
  "event Transfer(address indexed from, address indexed to, uint256 value)",
] as const

// Pyth contract ABI for price updates
export const PYTH_ABI = [
  "function getUpdateFee(bytes[] calldata updateData) external view returns (uint feeAmount)",
  "function updatePriceFeeds(bytes[] calldata updateData) external payable",
  "function getPriceUnsafe(bytes32 id) external view returns (tuple(int64 price, uint64 conf, int32 expo, uint publishTime) memory)",
] as const

// Pyth contract address on Base Sepolia
export const PYTH_CONTRACT_ADDRESS = "0xA2aa501b19aff244D90cc15a4Cf739D2725B5729"

// Pyth price feed IDs
export const PRICE_FEED_IDS = {
  ETH_USD: "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace",
  USDC_USD: "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a",
} as const

// Helper function to get contract address for current network
export function getContractAddress(networkId: number) {
  switch (networkId) {
    case 84532: // Base Sepolia (Primary)
      return CONTRACT_ADDRESSES['base-sepolia'].rebalancerVault
    case 11155111: // Ethereum Sepolia
      return CONTRACT_ADDRESSES.sepolia.rebalancerVault
    case 421614: // Arbitrum Sepolia
      return CONTRACT_ADDRESSES['arbitrum-sepolia'].rebalancerVault
    default:
      // Always default to Base Sepolia - no hardhat support
      console.log('🔄 Using default Base Sepolia contract for network:', networkId);
      return CONTRACT_ADDRESSES['base-sepolia'].rebalancerVault
  }
}
