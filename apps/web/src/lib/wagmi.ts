import { createConfig, http } from 'wagmi'
import { injected, metaMask, walletConnect } from 'wagmi/connectors'
import { unichainSepolia, baseSepolia, sepolia } from './chains'

// Unichain Sepolia configuration (primary)
export const config = createConfig({
  chains: [unichainSepolia, baseSepolia, sepolia],
  connectors: [
    injected(),
    metaMask(),
    walletConnect({
      projectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || 'demo',
    }),
  ],
  transports: {
    [unichainSepolia.id]: http('https://sepolia.unichain.org'),
    [baseSepolia.id]: http('https://sepolia.base.org'),
    [sepolia.id]: http('https://ethereum-sepolia.publicnode.com'),
  },
})

export default config
