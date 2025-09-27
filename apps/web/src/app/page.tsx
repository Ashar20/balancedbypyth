'use client'

import { WalletConnect } from '@/components/WalletConnect'
import { PortfolioManager } from '@/components/PortfolioManager'

export default function Home() {
  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">
              Balanced by Pyth
            </h1>
            <p className="text-gray-600 mb-4">
              Multi-token vault with automatic rebalancing powered by real-time Pyth price feeds
            </p>
            <div className="inline-flex items-center px-4 py-2 bg-green-100 text-green-800 rounded-full">
              <span className="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></span>
              Live on Base Sepolia with working Pyth integration!
            </div>
          </div>
          <WalletConnect />
        </div>

        {/* Portfolio Manager - This is where all the action happens */}
        <PortfolioManager />

        {/* Footer */}
        <div className="mt-12 text-center text-sm text-gray-500">
          <p className="mb-2">
            🚀 Fully functional DeFi vault with real Pyth price feeds
          </p>
          <p>
            Powered by{' '}
            <a
              href="https://pyth.network"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:text-blue-800 font-medium"
            >
              Pyth Network
            </a>
            {' '}on{' '}
            <a
              href="https://base.org"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:text-blue-800 font-medium"
            >
              Base Sepolia
            </a>
          </p>
          <p className="mt-2 text-xs">
            Contract: 0x3f49e2771795B1AbE0419143fBb917F7B3df4Eb3
          </p>
        </div>
      </div>
    </div>
  )
}