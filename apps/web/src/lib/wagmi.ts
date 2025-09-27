import { createConfig, http } from 'wagmi'
import { injected } from 'wagmi/connectors'
import { baseSepolia } from './chains'

// FORCE Base Sepolia ONLY - no other chains allowed
// This prevents localhost/hardhat connection issues
export const config = createConfig({
  chains: [baseSepolia], // ONLY Base Sepolia
  connectors: [
    injected({
      target: 'metaMask', // Specifically target MetaMask
    }),
  ],
  transports: {
    [baseSepolia.id]: http('https://sepolia.base.org'),
  },
  // Fix gas and connection issues
  pollingInterval: 4000,
  multiInjectedProviderDiscovery: false, // Disable multi-provider discovery
})

export default config
