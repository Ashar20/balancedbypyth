import { createConfig, http } from 'wagmi'
import { injected } from 'wagmi/connectors'
import { hardhat, baseSepolia, sepolia } from './chains'

// Configuration with Hardhat local network for development
// Base Sepolia configuration (Primary - working with Pyth)
// Minimal config to avoid MetaMask SDK issues
export const config = createConfig({
  chains: [hardhat, baseSepolia, sepolia],
  connectors: [
    injected(), // This will work with MetaMask and other injected wallets
  ],
  transports: {
    [hardhat.id]: http('http://127.0.0.1:8545'),
    [baseSepolia.id]: http('https://sepolia.base.org'),
    [sepolia.id]: http('https://ethereum-sepolia.publicnode.com'),
  },
})

export default config
