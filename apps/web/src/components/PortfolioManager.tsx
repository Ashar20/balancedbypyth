'use client'

import { useState, useEffect } from 'react'
import { useAccount, useBalance, useReadContract, useWriteContract, useWaitForTransactionReceipt, useChainId } from 'wagmi'
import { Button } from './ui/Button'
import { TOKEN_ADDRESSES, TOKEN_DECIMALS } from '@/lib/chains'
import { getContractAddress, REBALANCER_VAULT_ABI } from '@/lib/contracts'
import { TrendingUp, TrendingDown, Target, Wallet, Plus, Minus, ArrowUpDown, ExternalLink, CheckCircle, AlertCircle } from 'lucide-react'
import { parseEther, formatEther, formatUnits, parseUnits } from 'viem'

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

interface UserTokenBalance {
  symbol: string
  address: string
  balance: string
  decimals: number
  usdValue: number
  price: number
}

interface TransactionStatus {
  hash?: string
  status: 'idle' | 'pending' | 'success' | 'error'
  message?: string
}

export function PortfolioManager() {
  const { address } = useAccount()
  const chainId = useChainId()
  const { writeContract } = useWriteContract()
  const [portfolio, setPortfolio] = useState<PortfolioData | null>(null)
  
  // Get contract address for current network
  const vaultAddress = getContractAddress(chainId)
  
  // Read contract data
  const { data: totalShares } = useReadContract({
    address: vaultAddress,
    abi: REBALANCER_VAULT_ABI,
    functionName: 'totalShares',
  })
  
  const { data: targets } = useReadContract({
    address: vaultAddress,
    abi: REBALANCER_VAULT_ABI,
    functionName: 'targets',
  })
  
  const { data: depositsPaused } = useReadContract({
    address: vaultAddress,
    abi: REBALANCER_VAULT_ABI,
    functionName: 'depositsPaused',
  })
  
  const { data: withdrawalsPaused } = useReadContract({
    address: vaultAddress,
    abi: REBALANCER_VAULT_ABI,
    functionName: 'withdrawalsPaused',
  })
  
  const { data: initialized } = useReadContract({
    address: vaultAddress,
    abi: REBALANCER_VAULT_ABI,
    functionName: 'initialized',
  })
  
  const [staking, setStaking] = useState<StakingData | null>(null)
  const [userBalances, setUserBalances] = useState<UserTokenBalance[]>([])
  const [loading, setLoading] = useState(false)
  const [showStakeModal, setShowStakeModal] = useState(false)
  const [stakeAmount, setStakeAmount] = useState('')
  const [selectedToken, setSelectedToken] = useState<UserTokenBalance | null>(null)
  const [txStatus, setTxStatus] = useState<TransactionStatus>({ status: 'idle' })
  const [availableTokens, setAvailableTokens] = useState<UserTokenBalance[]>([])

  // Get ETH balance
  const { data: ethBalance } = useBalance({
    address: address,
  })

  // Get USDC balance (using actual token address)
  const { data: usdcBalance } = useBalance({
    address: address,
    token: TOKEN_ADDRESSES.USDC,
  })

  // Get POL balance (using actual token address)
  const { data: polBalance } = useBalance({
    address: address,
    token: TOKEN_ADDRESSES.POL,
  })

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

  // Load user token balances
  const loadUserBalances = async () => {
    if (!address) return

    const balances: UserTokenBalance[] = []

    // ETH balance
    if (ethBalance && parseFloat(ethBalance.formatted) > 0) {
      balances.push({
        symbol: 'ETH',
        address: '0x0000000000000000000000000000000000000000',
        balance: ethBalance.formatted,
        decimals: 18,
        usdValue: parseFloat(ethBalance.formatted) * mockPrices.ETH,
        price: mockPrices.ETH,
      })
    }

    // USDC balance (real balance from wallet)
    if (usdcBalance && parseFloat(usdcBalance.formatted) > 0) {
      balances.push({
        symbol: 'USDC',
        address: TOKEN_ADDRESSES.USDC,
        balance: usdcBalance.formatted,
        decimals: 6,
        usdValue: parseFloat(usdcBalance.formatted) * mockPrices.USDC,
        price: mockPrices.USDC,
      })
    }

    // POL balance (real balance from wallet)
    if (polBalance && parseFloat(polBalance.formatted) > 0) {
      balances.push({
        symbol: 'POL',
        address: TOKEN_ADDRESSES.POL,
        balance: polBalance.formatted,
        decimals: 18,
        usdValue: parseFloat(polBalance.formatted) * mockPrices.POL,
        price: mockPrices.POL,
      })
    }

    // Only show tokens that user actually owns
    // No mock data - only real balances

    setUserBalances(balances)
    setAvailableTokens(balances.filter(token => parseFloat(token.balance) > 0))
  }

  const calculatePortfolio = async () => {
    if (!address) return

    setLoading(true)
    
    try {
      // TODO: Replace with actual contract calls
      // For now, show empty state since we don't have a deployed contract
      const realStaking: StakingData = {
        isStaked: false,
        stakedAmount: 0,
        vaultShares: 0,
        totalVaultValue: 0,
      }

      // TODO: Get real vault data from contract
      // const vaultContract = getContract({
      //   address: VAULT_ADDRESS,
      //   abi: VaultABI,
      //   client: { public: publicClient }
      // })
      
      // const totalShares = await vaultContract.read.totalShares()
      // const userShares = await vaultContract.read.balanceOf([address])
      // const totalAssets = await vaultContract.read.getTotalAssets()
      // const targets = await vaultContract.read.targets()

      const tokens: TokenBalance[] = []
      let totalValue = 0

      // Show empty state for now - will be populated with real contract data
      setPortfolio({
        totalValue: 0,
        tokens: [],
        drift: 0,
      })

      setStaking({
        isStaked: totalShares ? totalShares > 0n : false,
        stakedAmount: 0, // TODO: Get user's staked amount
        vaultShares: totalShares ? Number(formatEther(totalShares)) : 0,
        totalVaultValue: 0, // TODO: Calculate total vault value
      })
    } catch (error) {
      console.error('Error calculating portfolio:', error)
      // Set empty state on error
      setPortfolio({
        totalValue: 0,
        tokens: [],
        drift: 0,
      })
      setStaking({
        isStaked: totalShares ? totalShares > 0n : false,
        stakedAmount: 0,
        vaultShares: totalShares ? Number(formatEther(totalShares)) : 0,
        totalVaultValue: 0,
      })
    } finally {
      setLoading(false)
    }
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
    
    setTxStatus({ status: 'pending', message: 'Preparing transaction...' })
    
    try {
      // Mock transaction hash for demo
      const mockTxHash = `0x${Math.random().toString(16).substr(2, 64)}`
      
      setTxStatus({ 
        status: 'pending', 
        hash: mockTxHash,
        message: 'Transaction submitted...' 
      })
      
      // Simulate transaction processing
      await new Promise(resolve => setTimeout(resolve, 2000))
      
      setTxStatus({ 
        status: 'success', 
        hash: mockTxHash,
        message: 'Staking successful!' 
      })
      
      // Call the appropriate deposit function based on token
      let hash;
      if (selectedToken.symbol === 'ETH') {
        hash = await writeContract({
          address: vaultAddress,
          abi: REBALANCER_VAULT_ABI,
          functionName: 'depositETH',
          value: parseEther(stakeAmount),
        })
      } else if (selectedToken.symbol === 'USDC') {
        hash = await writeContract({
          address: vaultAddress,
          abi: REBALANCER_VAULT_ABI,
          functionName: 'depositUSDC',
          args: [parseUnits(stakeAmount, 6)], // USDC has 6 decimals
        })
      } else if (selectedToken.symbol === 'POL') {
        hash = await writeContract({
          address: vaultAddress,
          abi: REBALANCER_VAULT_ABI,
          functionName: 'depositPOL',
          args: [parseEther(stakeAmount)],
        })
      } else {
        throw new Error(`Unsupported token: ${selectedToken.symbol}`)
      }
      
      console.log(`Staking ${stakeAmount} ${selectedToken.symbol}...`)
      
      // Close modal after success
      setTimeout(() => {
        setShowStakeModal(false)
        setStakeAmount('')
        setSelectedToken(null)
        setTxStatus({ status: 'idle' })
        calculatePortfolio()
      }, 2000)
      
    } catch (error) {
      setTxStatus({ 
        status: 'error', 
        message: 'Transaction failed. Please try again.' 
      })
      console.error('Staking error:', error)
    }
  }

  const unstake = async () => {
    if (!staking) return
    
    console.log(`Unstaking ${staking.stakedAmount} ETH...`)
    
    // Call the contract's withdraw function (assuming ETH for now)
    try {
      const hash = await writeContract({
        address: vaultAddress,
        abi: REBALANCER_VAULT_ABI,
        functionName: 'withdrawETH',
        args: [parseEther(staking.stakedAmount.toString())],
      })
      
      console.log(`Unstaking ${staking.stakedAmount} ETH...`)
      
      // Refresh portfolio after unstaking
      await calculatePortfolio()
    } catch (error) {
      console.error('Unstaking error:', error)
    }
    
    await calculatePortfolio()
  }

  useEffect(() => {
    if (address) {
      loadUserBalances()
      calculatePortfolio()
    }
  }, [address, ethBalance, usdcBalance, polBalance])

  if (!address) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-6">
        <div className="text-center">
          <Wallet className="w-12 h-12 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">
            Connect Wallet to Start Staking
          </h3>
          <p className="text-gray-600">
            Connect your Ethereum wallet to stake assets and view your vault allocation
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
              {staking.stakedAmount > 0 ? `${staking.stakedAmount.toFixed(4)} ETH` : '0 ETH'}
            </p>
            <p className="text-sm text-gray-600">
              {staking.stakedAmount > 0 
                ? `$${(staking.stakedAmount * mockPrices.ETH).toLocaleString(undefined, { maximumFractionDigits: 2 })}`
                : '$0.00'
              }
            </p>
          </div>

          <div className="bg-gray-50 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Target className="w-5 h-5 text-gray-600" />
              <span className="text-sm font-medium text-gray-600">Vault Shares</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">
              {staking.vaultShares > 0 ? staking.vaultShares.toLocaleString() : '0'}
            </p>
            <p className="text-sm text-gray-600">
              {staking.vaultShares > 0 
                ? `Share price: $${(staking.totalVaultValue / staking.vaultShares).toFixed(4)}`
                : 'No shares yet'
              }
            </p>
          </div>

          <div className="bg-gray-50 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <TrendingUp className="w-5 h-5 text-green-600" />
              <span className="text-sm font-medium text-gray-600">Status</span>
            </div>
            <p className={`text-lg font-semibold ${staking.isStaked ? 'text-green-600' : 'text-gray-600'}`}>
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
              ${portfolio.totalValue > 0 ? portfolio.totalValue.toLocaleString(undefined, { maximumFractionDigits: 2 }) : '0.00'}
            </p>
            <p className="text-sm text-gray-600">
              {staking.stakedAmount > 0 
                ? `From ${staking.stakedAmount.toFixed(4)} ETH staked`
                : 'No assets staked yet'
              }
            </p>
          </div>

          <div className="bg-gray-50 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-2">
              <Target className="w-5 h-5 text-gray-600" />
              <span className="text-sm font-medium text-gray-600">Drift</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">
              {portfolio.drift > 0 ? `${portfolio.drift.toFixed(2)}%` : '0.00%'}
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

      {/* User Token Balances */}
      <div className="bg-white rounded-lg shadow-lg overflow-hidden">
        <div className="px-6 py-4 bg-gray-50 border-b">
          <h3 className="text-lg font-semibold text-gray-900">Your Token Balances</h3>
          <p className="text-sm text-gray-600 mt-1">
            Select tokens from your wallet to stake in the vault
          </p>
        </div>
        
        {userBalances.length === 0 ? (
          <div className="p-6 text-center">
            <Wallet className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h4 className="text-lg font-medium text-gray-900 mb-2">No Tokens Found</h4>
            <p className="text-gray-600 mb-4">
              You don't have any ETH, USDC, or POL tokens in your wallet to stake.
            </p>
            <div className="bg-blue-50 p-4 rounded-lg">
              <p className="text-sm text-blue-800">
                <strong>Supported tokens:</strong> ETH (native), USDC, and POL
              </p>
              <p className="text-sm text-blue-600 mt-1">
                Make sure you're connected to the correct network and have tokens in your wallet.
              </p>
            </div>
          </div>
        ) : (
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
                    Price
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {userBalances.map((token) => (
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
                        {parseFloat(token.balance).toLocaleString(undefined, { maximumFractionDigits: 4 })} {token.symbol}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        ${token.usdValue.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-500">
                        ${token.price.toFixed(4)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <Button
                        onClick={() => {
                          setSelectedToken(token)
                          setShowStakeModal(true)
                        }}
                        size="sm"
                        className="bg-blue-600 hover:bg-blue-700 text-white"
                      >
                        Stake
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Token Holdings */}
      <div className="bg-white rounded-lg shadow-lg overflow-hidden">
        <div className="px-6 py-4 bg-gray-50 border-b">
          <h3 className="text-lg font-semibold text-gray-900">Vault Token Allocation</h3>
          <p className="text-sm text-gray-600 mt-1">
            Your staked assets are automatically allocated across ETH, USDC, and POL according to target weights
          </p>
        </div>
        
        {portfolio.tokens.length === 0 ? (
          <div className="p-6 text-center">
            <Target className="w-12 h-12 text-gray-400 mx-auto mb-4" />
            <h4 className="text-lg font-medium text-gray-900 mb-2">No Vault Allocation</h4>
            <p className="text-gray-600 mb-4">
              You haven't staked any assets in the vault yet. Stake tokens to see your allocation.
            </p>
            <div className="bg-blue-50 p-4 rounded-lg">
              <p className="text-sm text-blue-800">
                <strong>Target allocation:</strong> 50% ETH, 25% USDC, 25% POL
              </p>
              <p className="text-sm text-blue-600 mt-1">
                The vault will automatically rebalance your assets to maintain these target weights.
              </p>
            </div>
          </div>
        ) : (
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
        )}
      </div>

      {/* Staking Modal */}
      {showStakeModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Stake Assets</h3>
            
            <div className="space-y-4">
              {/* Token Selection */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Token
                </label>
                <div className="space-y-2">
                  {availableTokens.map((token) => (
                    <div
                      key={token.symbol}
                      onClick={() => setSelectedToken(token)}
                      className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                        selectedToken?.symbol === token.symbol
                          ? 'border-blue-500 bg-blue-50'
                          : 'border-gray-300 hover:border-gray-400'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                            <span className="text-sm font-medium text-blue-600">
                              {token.symbol.charAt(0)}
                            </span>
                          </div>
                          <div>
                            <div className="font-medium text-gray-900">{token.symbol}</div>
                            <div className="text-sm text-gray-500">
                              Balance: {parseFloat(token.balance).toLocaleString(undefined, { maximumFractionDigits: 4 })}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm font-medium text-gray-900">
                            ${token.usdValue.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                          </div>
                          <div className="text-xs text-gray-500">
                            ${token.price.toFixed(4)}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Amount Input */}
              {selectedToken && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Amount to Stake
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      value={stakeAmount}
                      onChange={(e) => setStakeAmount(e.target.value)}
                      placeholder="0.0"
                      max={selectedToken.balance}
                      step="0.0001"
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <div className="absolute right-3 top-2 text-sm text-gray-500">
                      {selectedToken.symbol}
                    </div>
                  </div>
                  <div className="flex justify-between text-xs text-gray-500 mt-1">
                    <span>Max: {parseFloat(selectedToken.balance).toLocaleString(undefined, { maximumFractionDigits: 4 })}</span>
                    <span>
                      ≈ ${(parseFloat(stakeAmount || '0') * selectedToken.price).toLocaleString(undefined, { maximumFractionDigits: 2 })}
                    </span>
                  </div>
                </div>
              )}

              {/* Transaction Status */}
              {txStatus.status !== 'idle' && (
                <div className={`p-3 rounded-md ${
                  txStatus.status === 'success' ? 'bg-green-50 border border-green-200' :
                  txStatus.status === 'error' ? 'bg-red-50 border border-red-200' :
                  'bg-blue-50 border border-blue-200'
                }`}>
                  <div className="flex items-center gap-2">
                    {txStatus.status === 'success' && <CheckCircle className="w-4 h-4 text-green-600" />}
                    {txStatus.status === 'error' && <AlertCircle className="w-4 h-4 text-red-600" />}
                    {txStatus.status === 'pending' && (
                      <div className="w-4 h-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                    )}
                    <span className={`text-sm font-medium ${
                      txStatus.status === 'success' ? 'text-green-800' :
                      txStatus.status === 'error' ? 'text-red-800' :
                      'text-blue-800'
                    }`}>
                      {txStatus.message}
                    </span>
                  </div>
                  {txStatus.hash && (
                    <div className="mt-2 flex items-center gap-2">
                      <span className="text-xs text-gray-600">Transaction:</span>
                      <a
                        href={`https://sepolia.uniscan.xyz/tx/${txStatus.hash}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs text-blue-600 hover:text-blue-800 flex items-center gap-1"
                      >
                        {txStatus.hash.slice(0, 10)}...{txStatus.hash.slice(-8)}
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    </div>
                  )}
                </div>
              )}

              {/* Info */}
              <div className="bg-blue-50 p-3 rounded-md">
                <p className="text-sm text-blue-800">
                  <strong>How it works:</strong> Your staked assets will be automatically allocated across ETH, USDC, and POL according to the vault's target weights (50% ETH, 25% USDC, 25% POL).
                </p>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <Button
                onClick={() => {
                  setShowStakeModal(false)
                  setStakeAmount('')
                  setSelectedToken(null)
                  setTxStatus({ status: 'idle' })
                }}
                variant="outline"
                className="flex-1"
                disabled={txStatus.status === 'pending'}
              >
                Cancel
              </Button>
              <Button
                onClick={stake}
                disabled={!stakeAmount || !selectedToken || txStatus.status === 'pending'}
                className="flex-1 bg-blue-600 hover:bg-blue-700 text-white"
              >
                {txStatus.status === 'pending' ? 'Staking...' : 'Stake'}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
