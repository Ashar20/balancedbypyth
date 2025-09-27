import { createConfig, http } from 'wagmi'
import { injected, metaMask, walletConnect } from 'wagmi/connectors'
import { unichainSepolia } from './chains'

// Unichain Sepolia configuration
export const config = createConfig({
  chains: [unichainSepolia],
  connectors: [
    injected(),
    metaMask(),
    walletConnect({
      projectId: process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID || 'demo',
    }),
  ],
  transports: {
    [unichainSepolia.id]: http('https://sepolia.unichain.org'),
  },
})

export default config
