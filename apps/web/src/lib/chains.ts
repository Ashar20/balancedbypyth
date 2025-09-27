import { defineChain } from 'viem'

// Define Unichain Sepolia chain
export const unichainSepolia = defineChain({
  id: 1301,
  name: 'Unichain Sepolia',
  nativeCurrency: {
    decimals: 18,
    name: 'Ethereum',
    symbol: 'ETH',
  },
  rpcUrls: {
    default: {
      http: ['https://sepolia.unichain.org'],
    },
    public: {
      http: ['https://sepolia.unichain.org'],
    },
  },
  blockExplorers: {
    default: {
      name: 'Uniscan',
      url: 'https://sepolia.uniscan.xyz',
    },
  },
  testnet: true,
})

// Token addresses on Unichain Sepolia (placeholder - need actual addresses)
export const TOKEN_ADDRESSES = {
  ETH: '0x0000000000000000000000000000000000000000', // Native ETH
  USDC: '0x0000000000000000000000000000000000000001', // Placeholder
  POL: '0x0000000000000000000000000000000000000002',  // Placeholder
} as const

export const TOKEN_DECIMALS = {
  ETH: 18,
  USDC: 6,
  POL: 18,
} as const
