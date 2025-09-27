'use client'

import { useState, useEffect } from 'react'
import { useAccount, useBalance } from 'wagmi'
import { Button } from './ui/Button'
import { TOKEN_ADDRESSES, TOKEN_DECIMALS } from '@/lib/chains'
import { TrendingUp, TrendingDown, Target, Wallet, Plus, Minus, ArrowUpDown } from 'lucide-react'

interface TokenBalance {
  symbol: string
  balance: string
  usdValue: number
  targetWeight: number
  currentWeight: number
  price: number
}

interface PortfolioData {
  totalValue: number
  tokens: TokenBalance[]
  drift: number
}

interface StakingData {
  isStaked: boolean
  stakedAmount: number
  vaultShares: number
  totalVaultValue: number
}

export function PortfolioManager() {
  const { address } = useAccount()
  const [portfolio, setPortfolio] = useState<PortfolioData | null>(null)
  const [staking, setStaking] = useState<StakingData | null>(null)
  const [loading, setLoading] = useState(false)
  const [showStakeModal, setShowStakeModal] = useState(false)
  const [stakeAmount, setStakeAmount] = useState('')
  const [selectedToken, setSelectedToken] = useState('ETH')

  // Mock target weights (50% ETH, 25% USDC, 25% POL)
  const targetWeights = {
    ETH: 50,
    USDC: 25,
    POL: 25,
  }

  // Mock prices (from Hermes API)
  const mockPrices = {
    ETH: 4027.06,
    USDC: 1.0,
    POL: 0.2227,
  }

  // Mock balances for demo
  const mockBalances = {
    ETH: 0.5, // 0.5 ETH
    USDC: 1000, // 1000 USDC
    POL: 5000, // 5000 POL
  }

  const calculatePortfolio = async () => {
    if (!address) return

    setLoading(true)
    
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 1000))

    // Mock staking data - user has staked 1 ETH worth $4027
    const mockStaking: StakingData = {
      isStaked: true,
      stakedAmount: 1.0, // 1 ETH staked
      vaultShares: 1000, // 1000 vault shares
      totalVaultValue: 4027.06, // Total vault value
    }

    const tokens: TokenBalance[] = []
    let totalValue = 0

    // Calculate vault allocation based on staked amount
    const stakedValue = mockStaking.stakedAmount * mockPrices.ETH
    const vaultAllocation = {
      ETH: stakedValue * 0.5, // 50% target
      USDC: stakedValue * 0.25, // 25% target  
      POL: stakedValue * 0.25, // 25% target
    }

    Object.entries(vaultAllocation).forEach(([symbol, usdValue]) => {
      const price = mockPrices[symbol as keyof typeof mockPrices]
      const balance = usdValue / price
      totalValue += usdValue

      tokens.push({
        symbol,
        balance: balance.toString(),
        usdValue,
        targetWeight: targetWeights[symbol as keyof typeof targetWeights],
        currentWeight: 0, // Will be calculated after totalValue
        price,
      })
    })

    // Calculate current weights
    tokens.forEach(token => {
      token.currentWeight = (token.usdValue / totalValue) * 100
    })

    // Calculate drift (sum of absolute differences from target)
    const drift = tokens.reduce((sum, token) => {
      return sum + Math.abs(token.currentWeight - token.targetWeight)
    }, 0) / 2 // Divide by 2 because we're counting each difference twice

    setPortfolio({
      totalValue,
      tokens,
      drift,
    })

    setStaking(mockStaking)
    setLoading(false)
  }

  const rebalance = async () => {
    if (!portfolio) return
    
    // Mock rebalance transaction
    console.log('Rebalancing portfolio...', portfolio)
    
    // In a real implementation, this would:
    // 1. Calculate required swaps
    // 2. Execute swaps via Uniswap v4
    // 3. Update portfolio state
  }

  const stake = async () => {
    if (!stakeAmount || !selectedToken) return
    
    console.log(`Staking ${stakeAmount} ${selectedToken}...`)
    
    // Mock staking transaction
    // In a real implementation, this would:
    // 1. Approve token spending
    // 2. Call vault.deposit()
    // 3. Update staking state
    // 4. Refresh portfolio
    
    setShowStakeModal(false)
    setStakeAmount('')
    await calculatePortfolio()
  }

  const unstake = async () => {
    if (!staking) return
    
    console.log(`Unstaking ${staking.stakedAmount} ETH...`)
    
    // Mock unstaking transaction
    // In a real implementation, this would:
    // 1. Call vault.withdraw()
    // 2. Update staking state
    // 3. Refresh portfolio
    
    await calculatePortfolio()
  }

  useEffect(() => {
    if (address) {
      calculatePortfolio()
    }
  }, [address])

  if (!address) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-6">
        <div className="text-center">
          <Wallet className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Connect Wallet to Start Staking
          </h3>
          <p className="text-gray-600">
            Connect your Unichain wallet to stake assets and view your vault allocation
          </p>
        </div>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-6">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading portfolio...</p>
        </div>
      </div>
    )
  }

  if (!portfolio || !staking) return null

  return (
    <div className="space-y-6">
      {/* Staking Overview */}
      <div className="bg-white rounded-lg shadow-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-gray-900">Vault Staking</h2>
          <div className="flex items-center gap-2">
            <Button onClick={calculatePortfolio} variant="outline" size="sm">
              Refresh
            </Button>
            {staking.isStaked ? (
              <Button 
                onClick={unstake}
                variant="outline"
                size="sm"
                className="flex items-center gap-2"
              >
                <Minus className="w-4 h-4" />
                Unstake
              </Button>
            ) : (
              <Button 
                onClick={() => setShowStakeModal(true)}
                className="bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Stake
              </Button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Wallet className="w-5 h-5 text-gray-600" />
              <span className="text-sm font-medium text-gray-600">Staked Amount</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">
              {staking.stakedAmount.toFixed(4)} ETH
            </p>
            <p className="text-sm text-gray-600">
              ${(staking.stakedAmount * mockPrices.ETH).toLocaleString(undefined, { maximumFractionDigits: 2 })}
            </p>
          </div>

          <div className="bg-gray-50 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Target className="w-5 h-5 text-gray-600" />
              <span className="text-sm font-medium text-gray-600">Vault Shares</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">
              {staking.vaultShares.toLocaleString()}
            </p>
            <p className="text-sm text-gray-600">
              Share price: ${(staking.totalVaultValue / staking.vaultShares).toFixed(4)}
            </p>
          </div>

          <div className="bg-gray-50 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-5 h-5 text-green-600" />
              <span className="text-sm font-medium text-gray-600">Status</span>
            </div>
            <p className="text-lg font-semibold text-green-600">
              {staking.isStaked ? 'Staked' : 'Not Staked'}
            </p>
            <p className="text-sm text-gray-600">
              {staking.isStaked ? 'Active in vault' : 'Ready to stake'}
            </p>
          </div>
        </div>
      </div>

      {/* Portfolio Overview */}
      <div className="bg-white rounded-lg shadow-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-gray-900">Vault Allocation</h2>
          <div className="flex items-center gap-2">
            <Button 
              onClick={rebalance}
              disabled={portfolio.drift < 1.5}
              className="bg-green-600 hover:bg-green-700 text-white flex items-center gap-2"
            >
              <ArrowUpDown className="w-4 h-4" />
              Rebalance
            </Button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="bg-gray-50 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Wallet className="w-5 h-5 text-gray-600" />
              <span className="text-sm font-medium text-gray-600">Vault Value</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">
              ${portfolio.totalValue.toLocaleString(undefined, { maximumFractionDigits: 2 })}
            </p>
            <p className="text-sm text-gray-600">
              From {staking.stakedAmount.toFixed(4)} ETH staked
            </p>
          </div>

          <div className="bg-gray-50 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Target className="w-5 h-5 text-gray-600" />
              <span className="text-sm font-medium text-gray-600">Drift</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">
              {portfolio.drift.toFixed(2)}%
            </p>
            {portfolio.drift > 1.5 && (
              <p className="text-sm text-orange-600">Rebalance needed</p>
            )}
          </div>

          <div className="bg-gray-50 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              {portfolio.drift < 1.5 ? (
                <TrendingUp className="w-5 h-5 text-green-600" />
              ) : (
                <TrendingDown className="w-5 h-5 text-red-600" />
              )}
              <span className="text-sm font-medium text-gray-600">Status</span>
            </div>
            <p className={`text-lg font-semibold ${portfolio.drift < 1.5 ? 'text-green-600' : 'text-red-600'}`}>
              {portfolio.drift < 1.5 ? 'Balanced' : 'Unbalanced'}
            </p>
          </div>
        </div>
      </div>

      {/* Token Holdings */}
      <div className="bg-white rounded-lg shadow-lg overflow-hidden">
        <div className="px-6 py-4 bg-gray-50 border-b">
          <h3 className="text-lg font-semibold text-gray-900">Vault Token Allocation</h3>
          <p className="text-sm text-gray-600 mt-1">
            Your staked assets are automatically allocated across ETH, USDC, and POL according to target weights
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
                  Balance
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  USD Value
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Current Weight
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Target Weight
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Deviation
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {portfolio.tokens.map((token) => {
                const deviation = token.currentWeight - token.targetWeight
                return (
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
                          <div className="text-sm text-gray-500">
                            ${token.price.toFixed(4)}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {parseFloat(token.balance).toLocaleString(undefined, { maximumFractionDigits: 4 })} {token.symbol}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        ${token.usdValue.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {token.currentWeight.toFixed(2)}%
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {token.targetWeight.toFixed(2)}%
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className={`text-sm font-medium ${Math.abs(deviation) > 1.5 ? 'text-red-600' : 'text-green-600'}`}>
                        {deviation > 0 ? '+' : ''}{deviation.toFixed(2)}%
                      </div>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Staking Modal */}
      {showStakeModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Stake Assets</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Token
                </label>
                <select
                  value={selectedToken}
                  onChange={(e) => setSelectedToken(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="ETH">ETH</option>
                  <option value="USDC">USDC</option>
                  <option value="POL">POL</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Amount
                </label>
                <input
                  type="number"
                  value={stakeAmount}
                  onChange={(e) => setStakeAmount(e.target.value)}
                  placeholder="0.0"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="bg-blue-50 p-3 rounded-md">
                <p className="text-sm text-blue-800">
                  <strong>How it works:</strong> Your staked assets will be automatically allocated across ETH, USDC, and POL according to the vault's target weights (50% ETH, 25% USDC, 25% POL).
                </p>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <Button
                onClick={() => setShowStakeModal(false)}
                variant="outline"
                className="flex-1"
              >
                Cancel
              </Button>
              <Button
                onClick={stake}
                disabled={!stakeAmount}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
              >
                Stake
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
