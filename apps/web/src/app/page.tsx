'use client'

import { useState, useEffect } from 'react'
import { WalletConnect } from '@/components/WalletConnect'
import { PortfolioManager } from '@/components/PortfolioManager'

interface PriceData {
  price: number
  confidence: number
  publishTime: number
}

interface StatusData {
  lastPushAt: number
  pushedIds: string[]
}

interface TokenPrice {
  symbol: string
  priceId: string
  price: number
  confidence: number
  lastUpdate: number
}

const TOKENS = [
  { symbol: 'ETH', priceId: process.env.NEXT_PUBLIC_ETH_PRICE_ID! },
  { symbol: 'USDC', priceId: process.env.NEXT_PUBLIC_USDC_PRICE_ID! },
  { symbol: 'POL', priceId: process.env.NEXT_PUBLIC_POL_PRICE_ID! },
]

export default function Home() {
  const [prices, setPrices] = useState<TokenPrice[]>([])
  const [status, setStatus] = useState<StatusData | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const fetchPrice = async (priceId: string): Promise<PriceData | null> => {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_PYTH_HERMES_URL}/api/latest_price_feeds?ids[]=${priceId}`
      )
      if (!response.ok) return null
      
      const data = await response.json()
      if (data.length === 0) return null
      
      const feed = data[0]
      return {
        price: Number(feed.price.price) / Math.pow(10, feed.price.expo),
        confidence: Number(feed.price.conf) / Math.pow(10, feed.price.expo),
        publishTime: feed.price.publish_time
      }
    } catch (error) {
      console.error('Error fetching price:', error)
      return null
    }
  }

  const fetchStatus = async (): Promise<StatusData | null> => {
    try {
      const response = await fetch(process.env.NEXT_PUBLIC_STATUS_URL!)
      if (!response.ok) return null
      return await response.json()
    } catch (error) {
      console.error('Error fetching status:', error)
      return null
    }
  }

  const fetchAllData = async () => {
    try {
      setError(null)
      
      // Fetch all prices in parallel
      const pricePromises = TOKENS.map(async (token) => {
        const priceData = await fetchPrice(token.priceId)
        return {
          symbol: token.symbol,
          priceId: token.priceId,
          price: priceData?.price || 0,
          confidence: priceData?.confidence || 0,
          lastUpdate: priceData?.publishTime || 0
        }
      })

      const [priceResults, statusData] = await Promise.all([
        Promise.all(pricePromises),
        fetchStatus()
      ])

      setPrices(priceResults)
      setStatus(statusData)
    } catch (error) {
      setError('Failed to fetch data')
      console.error('Error fetching data:', error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchAllData()
    
    // Auto-refresh every 10 seconds
    const interval = setInterval(fetchAllData, 10000)
    
    return () => clearInterval(interval)
  }, [])

  const formatPrice = (price: number, symbol: string) => {
    if (symbol === 'USDC') {
      return `$${price.toFixed(4)}`
    }
    return `$${price.toFixed(2)}`
  }

  const formatConfidence = (confidence: number, symbol: string) => {
    if (symbol === 'USDC') {
      return `±$${confidence.toFixed(4)}`
    }
    return `±$${confidence.toFixed(2)}`
  }

  const formatTimeAgo = (timestamp: number) => {
    if (timestamp === 0) return 'Never'
    
    const now = Math.floor(Date.now() / 1000)
    const diff = now - timestamp
    
    if (diff < 60) return `${diff}s ago`
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`
    return `${Math.floor(diff / 86400)}d ago`
  }

  const getLastPushTime = () => {
    if (!status || status.lastPushAt === 0) return 'Never'
    return formatTimeAgo(status.lastPushAt)
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading price data...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-6xl mx-auto px-4">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-4xl font-bold text-gray-900 mb-2">
              Pyth Portfolio Rebalancer
            </h1>
            <p className="text-gray-600">
              Oracle-driven portfolio rebalancer with Ethereum Sepolia integration
            </p>
          </div>
          <WalletConnect />
        </div>

        {error && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-red-800">{error}</p>
          </div>
        )}

        {/* Portfolio Manager */}
        <div className="mb-8">
          <PortfolioManager />
        </div>

        {/* Oracle Prices */}
        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          <div className="px-6 py-4 bg-gray-50 border-b">
            <h2 className="text-xl font-semibold text-gray-900">
              Price Feed Status
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              Last on-chain push: {getLastPushTime()}
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Token
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Oracle Price (USD)
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Confidence
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Last Update
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {prices.map((token) => (
                  <tr key={token.symbol} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center">
                        <div className="flex-shrink-0 h-8 w-8">
                          <div className="h-8 w-8 rounded-full bg-blue-100 flex items-center justify-center">
                            <span className="text-sm font-medium text-blue-600">
                              {token.symbol.charAt(0)}
                            </span>
                          </div>
                        </div>
                        <div className="ml-4">
                          <div className="text-sm font-medium text-gray-900">
                            {token.symbol}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {formatPrice(token.price, token.symbol)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-500">
                        {formatConfidence(token.confidence, token.symbol)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-500">
                        {formatTimeAgo(token.lastUpdate)}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-6 text-center text-sm text-gray-500">
          <p>Auto-refreshes every 10 seconds</p>
          <p className="mt-1">
            Powered by{' '}
            <a
              href="https://pyth.network"
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:text-blue-800"
            >
              Pyth Network
            </a>
          </p>
        </div>
      </div>
    </div>
  )
}
