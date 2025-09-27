// Contract addresses and ABIs for the RebalancerVault

export const CONTRACT_ADDRESSES = {
  // Local Hardhat deployment
  hardhat: {
    rebalancerVault: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
  },
  // Ethereum Sepolia
  sepolia: {
    rebalancerVault: "0xaDEf9791FE8E07b87fD8Df8986Bf55D99983FD5c",
  },
} as const

// Basic ABI for the RebalancerVault contract
export const REBALANCER_VAULT_ABI = [
  // View functions
  "function owner() view returns (address)",
  "function totalShares() view returns (uint256)",
  "function USDC() view returns (address)",
  "function POL() view returns (address)",
  "function targets() view returns (uint16[3])",
  "function depositsPaused() view returns (bool)",
  "function withdrawalsPaused() view returns (bool)",
  "function rebalancingPaused() view returns (bool)",
  "function initialized() view returns (bool)",
  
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
] as const

// Helper function to get contract address for current network
export function getContractAddress(networkId: number) {
  switch (networkId) {
    case 1337: // Hardhat
      return CONTRACT_ADDRESSES.hardhat.rebalancerVault
    case 11155111: // Sepolia
      return CONTRACT_ADDRESSES.sepolia.rebalancerVault
    default:
      return CONTRACT_ADDRESSES.hardhat.rebalancerVault
  }
}
