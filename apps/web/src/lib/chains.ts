import { defineChain } from 'viem'

// Define Ethereum Sepolia chain
export const sepolia = defineChain({
  id: 11155111,
  name: 'Ethereum Sepolia',
  nativeCurrency: {
    decimals: 18,
    name: 'Ethereum',
    symbol: 'ETH',
  },
  rpcUrls: {
    default: {
      http: ['https://ethereum-sepolia.publicnode.com'],
    },
    public: {
      http: ['https://ethereum-sepolia.publicnode.com'],
    },
  },
  blockExplorers: {
    default: {
      name: 'Etherscan',
      url: 'https://sepolia.etherscan.io',
    },
  },
  testnet: true,
})

// Token addresses on Ethereum Sepolia
export const TOKEN_ADDRESSES = {
  ETH: '0x0000000000000000000000000000000000000000', // Native ETH
  USDC: '0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238', // USDC on Sepolia
  POL: '0x0000000000000000000000000000000000000000',  // POL placeholder (not available on Sepolia)
} as const

export const TOKEN_DECIMALS = {
  ETH: 18,
  USDC: 6,
  POL: 18,
} as const
