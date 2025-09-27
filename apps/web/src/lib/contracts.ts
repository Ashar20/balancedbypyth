// Contract addresses and ABIs for the RebalancerVault

export const CONTRACT_ADDRESSES = {
  // Local Hardhat deployment
  hardhat: {
    rebalancerVault: "0x5FbDB2315678afecb367f032d93F642f64180aa3",
  },
  // Unichain Sepolia (primary network)
  'unichain-sepolia': {
    rebalancerVault: "0xCb2150bC4f98C9bB843307603CE06Dd4afD8C64c", // Deployed successfully!
  },
  // Base Sepolia (backup)
  'base-sepolia': {
    rebalancerVault: "0x3fc8c8Bd9F7297f74E665178585cf176AdF18936",
  },
  // Ethereum Sepolia (backup)
  sepolia: {
    rebalancerVault: "0xaDEf9791FE8E07b87fD8Df8986Bf55D99983FD5c",
  },
} as const

// Full ABI for the RebalancerVault contract
export const REBALANCER_VAULT_ABI = [
  {
    "inputs": [
      {
        "internalType": "address",
        "name": "_usdc",
        "type": "address"
      },
      {
        "internalType": "address",
        "name": "_pol",
        "type": "address"
      },
      {
        "internalType": "address",
        "name": "_owner",
        "type": "address"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "constructor"
  },
  {
    "inputs": [],
    "name": "DepositsPaused",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "InsufficientShares",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "InvalidAddress",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "NoRebalanceNeeded",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "NotKeeper",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "NotOwner",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "ParameterOutOfRange",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "PriceStale",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "RebalanceTooSoon",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "RebalancingPaused",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "ShareCalculationError",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "TargetSumNot10000",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "TransferFailed",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "VaultNotInitialized",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "WithdrawalsPaused",
    "type": "error"
  },
  {
    "inputs": [],
    "name": "ZeroAmount",
    "type": "error"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "user",
        "type": "address"
      },
      {
        "indexed": true,
        "internalType": "address",
        "name": "token",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "sharesMinted",
        "type": "uint256"
      }
    ],
    "name": "Deposited",
    "type": "event"
  },
  {
    "anonymous": false,
    "inputs": [
      {
        "indexed": true,
        "internalType": "address",
        "name": "user",
        "type": "address"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "sharesBurned",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "amountETH",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "amountUSDC",
        "type": "uint256"
      },
      {
        "indexed": false,
        "internalType": "uint256",
        "name": "amountPOL",
        "type": "uint256"
      }
    ],
    "name": "Withdrawn",
    "type": "event"
  },
  {
    "inputs": [],
    "name": "ETH",
    "outputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "POL",
    "outputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "USDC",
    "outputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "depositETH",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "shares",
        "type": "uint256"
      }
    ],
    "stateMutability": "payable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      }
    ],
    "name": "depositPOL",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "shares",
        "type": "uint256"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "amount",
        "type": "uint256"
      }
    ],
    "name": "depositUSDC",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "shares",
        "type": "uint256"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "depositsPaused",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getCurrentAllocations",
    "outputs": [
      {
        "internalType": "uint256[3]",
        "name": "balances",
        "type": "uint256[3]"
      },
      {
        "internalType": "uint256[3]",
        "name": "allocations",
        "type": "uint256[3]"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getPrices",
    "outputs": [
      {
        "internalType": "int64[3]",
        "name": "prices",
        "type": "int64[3]"
      },
      {
        "internalType": "uint64[3]",
        "name": "confidences",
        "type": "uint64[3]"
      },
      {
        "internalType": "uint64[3]",
        "name": "publishTimes",
        "type": "uint64[3]"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getRebalanceStatus",
    "outputs": [
      {
        "internalType": "bool",
        "name": "needsRebalance",
        "type": "bool"
      },
      {
        "internalType": "uint256",
        "name": "drift",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "timeSinceLastRebalance",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getTotalAssets",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "totalValue",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "getVaultInfo",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "totalAssets",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "totalShares_",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "sharePrice",
        "type": "uint256"
      },
      {
        "internalType": "uint256[3]",
        "name": "allocations",
        "type": "uint256[3]"
      },
      {
        "internalType": "uint16[3]",
        "name": "targets_",
        "type": "uint16[3]"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "initialized",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "owner",
    "outputs": [
      {
        "internalType": "address",
        "name": "",
        "type": "address"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "rebalancingPaused",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "name": "targets",
    "outputs": [
      {
        "internalType": "uint16",
        "name": "",
        "type": "uint16"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "totalShares",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "",
        "type": "uint256"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "inputs": [
      {
        "internalType": "uint256",
        "name": "shares",
        "type": "uint256"
      }
    ],
    "name": "withdraw",
    "outputs": [
      {
        "internalType": "uint256",
        "name": "ethAmount",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "usdcAmount",
        "type": "uint256"
      },
      {
        "internalType": "uint256",
        "name": "polAmount",
        "type": "uint256"
      }
    ],
    "stateMutability": "nonpayable",
    "type": "function"
  },
  {
    "inputs": [],
    "name": "withdrawalsPaused",
    "outputs": [
      {
        "internalType": "bool",
        "name": "",
        "type": "bool"
      }
    ],
    "stateMutability": "view",
    "type": "function"
  },
  {
    "stateMutability": "payable",
    "type": "receive"
  }
] as const

// Helper function to get contract address for current network
export function getContractAddress(networkId: number) {
  switch (networkId) {
    case 1337: // Hardhat
      return CONTRACT_ADDRESSES.hardhat.rebalancerVault
    case 84532: // Base Sepolia (primary - working oracle!)
      return CONTRACT_ADDRESSES['base-sepolia'].rebalancerVault
    case 1301: // Unichain Sepolia (backup)
      return CONTRACT_ADDRESSES['unichain-sepolia'].rebalancerVault
    case 11155111: // Ethereum Sepolia (backup)
      return CONTRACT_ADDRESSES.sepolia.rebalancerVault
    default:
      // Default to Base Sepolia for unknown networks (working oracle!)
      return CONTRACT_ADDRESSES['base-sepolia'].rebalancerVault
  }
}
