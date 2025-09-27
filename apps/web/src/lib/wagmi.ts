import { createConfig, http } from 'wagmi'
import { injected, metaMask, walletConnect } from 'wagmi/connectors'
import { baseSepolia, unichainSepolia, sepolia } from './chains'

// Base Sepolia configuration (primary - working oracle!)
export const config = createConfig({
  chains: [baseSepolia, unichainSepolia, sepolia],
  connectors: [
    injected(),
    metaMask(),
    walletConnect({
      projectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || 'demo',
    }),
  ],
  transports: {
    [baseSepolia.id]: http('https://sepolia.base.org'),
    [unichainSepolia.id]: http('https://sepolia.unichain.org'),
    [sepolia.id]: http('https://ethereum-sepolia.publicnode.com'),
  },
})

export default config
