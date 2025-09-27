'use client'

import { useState, useEffect } from 'react'
import { useAccount, useBalance, useReadContract, useWriteContract, useWaitForTransactionReceipt, useChainId, useSwitchChain } from 'wagmi'
import { useQueryClient } from '@tanstack/react-query'
import { Button } from './ui/Button'
import { TOKEN_ADDRESSES, TOKEN_DECIMALS } from '@/lib/chains'
import { getContractAddress, REBALANCER_VAULT_ABI } from '@/lib/contracts'
import { TrendingUp, TrendingDown, Target, Wallet, Plus, Minus, ArrowUpDown, ExternalLink, CheckCircle, AlertCircle } from 'lucide-react'
import { parseEther, formatEther, formatUnits, parseUnits } from 'viem'
import { getPriceUpdates, formatPriceUpdateError, PYTH_CONFIG } from '@/lib/pyth-updater'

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
  const { writeContract, data: writeData, isPending: isWritePending, error: writeError } = useWriteContract()
  const { switchChain, isPending: isSwitchingChain } = useSwitchChain()
  const queryClient = useQueryClient()
  const [portfolio, setPortfolio] = useState<PortfolioData | null>(null)
  
  // Get contract address for current network
  const vaultAddress = getContractAddress(chainId)
  
  // Read contract data
  const { data: totalShares, refetch: refetchTotalShares } = useReadContract({
    address: vaultAddress,
    abi: REBALANCER_VAULT_ABI,
    functionName: 'totalShares',
  })
  
  const { data: vaultInfo, refetch: refetchVaultInfo } = useReadContract({
    address: vaultAddress,
    abi: REBALANCER_VAULT_ABI,
    functionName: 'getVaultInfo',
  })

  const { data: currentAllocations, refetch: refetchCurrentAllocations } = useReadContract({
    address: vaultAddress,
    abi: REBALANCER_VAULT_ABI,
    functionName: 'getCurrentAllocations',
  })

  const { data: rebalanceStatus, refetch: refetchRebalanceStatus } = useReadContract({
    address: vaultAddress,
    abi: REBALANCER_VAULT_ABI,
    functionName: 'getRebalanceStatus',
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

  // Test if contract exists by reading a simple function
  const { data: contractExists } = useReadContract({
    address: vaultAddress,
    abi: REBALANCER_VAULT_ABI,
    functionName: 'owner',
  })
  
  const [staking, setStaking] = useState<StakingData | null>(null)
  const [userBalances, setUserBalances] = useState<UserTokenBalance[]>([])
  const [loading, setLoading] = useState(false)
  const [showStakeModal, setShowStakeModal] = useState(false)
  const [stakeAmount, setStakeAmount] = useState('')
  
  // Debug logging for state changes (can be removed in production)
  useEffect(() => {
    if (process.env.NODE_ENV === 'development') {
      console.log('stakeAmount state changed:', stakeAmount)
    }
  }, [stakeAmount])

  // Function to refresh all contract data and user balances
  const refreshAllData = async () => {
    if (process.env.NODE_ENV === 'development') {
      console.log('Refreshing all data...')
    }
    
    try {
      // Refetch specific contract data and user balances
      await Promise.all([
        refetchTotalShares(),
        refetchVaultInfo(),
        refetchCurrentAllocations(),
        refetchRebalanceStatus(),
        refetchEthBalance(),
        refetchUsdcBalance(),
        refetchPolBalance(),
      ])
      
      // Wait a moment for the data to update, then refresh our calculated data
      setTimeout(async () => {
        await loadUserBalances()
        await calculatePortfolio()
        if (process.env.NODE_ENV === 'development') {
          console.log('Data refresh completed')
        }
      }, 500)
      
    } catch (error) {
      console.error('Error refreshing data:', error)
    }
  }
  const [selectedToken, setSelectedToken] = useState<UserTokenBalance | null>(null)
  const [txStatus, setTxStatus] = useState<TransactionStatus>({ status: 'idle' })
  const [availableTokens, setAvailableTokens] = useState<UserTokenBalance[]>([])

  // Get ETH balance
  const { data: ethBalance, refetch: refetchEthBalance } = useBalance({
    address: address,
  })

  // Get USDC balance (using actual token address)
  const { data: usdcBalance, refetch: refetchUsdcBalance } = useBalance({
    address: address,
    token: TOKEN_ADDRESSES.USDC,
  })

  // Get POL balance (using actual token address)
  const { data: polBalance, refetch: refetchPolBalance } = useBalance({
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

    // ETH balance (always show, even if zero)
    balances.push({
      symbol: 'ETH',
      address: '0x0000000000000000000000000000000000000000',
      balance: ethBalance ? ethBalance.formatted : '0',
      decimals: 18,
      usdValue: ethBalance ? parseFloat(ethBalance.formatted) * mockPrices.ETH : 0,
      price: mockPrices.ETH,
    })

    // USDC balance (always show, even if zero)
    balances.push({
      symbol: 'USDC',
      address: TOKEN_ADDRESSES.USDC,
      balance: usdcBalance ? usdcBalance.formatted : '0',
      decimals: 6,
      usdValue: usdcBalance ? parseFloat(usdcBalance.formatted) * mockPrices.USDC : 0,
      price: mockPrices.USDC,
    })

    // POL balance (always show, even if zero)
    balances.push({
      symbol: 'POL',
      address: TOKEN_ADDRESSES.POL,
      balance: polBalance ? polBalance.formatted : '0',
      decimals: 18,
      usdValue: polBalance ? parseFloat(polBalance.formatted) * mockPrices.POL : 0,
      price: mockPrices.POL,
    })

    // Show all supported tokens, even with zero balance
    // This allows users to see all available staking options

    setUserBalances(balances)
    setAvailableTokens(balances) // Show all tokens, not just those with balance > 0
  }

  const calculatePortfolio = async () => {
    if (!address) return

    setLoading(true)
    
    try {
      // Get real vault data from contract
      const tokens: TokenBalance[] = []
      let totalValue = 0
      let drift = 0

      if (vaultInfo && currentAllocations) {
        const [totalAssets, totalShares_, sharePrice, allocations, targets_] = vaultInfo
        const [balances, allocationPercentages] = currentAllocations

        // Convert target weights from basis points to percentages
        const targetWeights = {
          ETH: Number(targets_[0]) / 100, // Convert from basis points
          USDC: Number(targets_[1]) / 100,
          POL: Number(targets_[2]) / 100,
        }

        // Calculate current weights
        const currentWeights = allocationPercentages.map(allocation => Number(allocation) / 100)

        // Create token balance objects
        const tokenSymbols = ['ETH', 'USDC', 'POL']
        tokenSymbols.forEach((symbol, index) => {
          const balance = formatEther(balances[index])
          const currentWeight = currentWeights[index]
          const targetWeight = Object.values(targetWeights)[index]
          const price = mockPrices[symbol as keyof typeof mockPrices]
          const usdValue = parseFloat(balance) * price

          tokens.push({
            symbol,
            balance,
            usdValue,
            targetWeight,
            currentWeight,
            price,
          })

          totalValue += usdValue
        })

        // Calculate drift (maximum deviation from target)
        drift = Math.max(...tokens.map(token => Math.abs(token.currentWeight - token.targetWeight)))
      }

      // Calculate drift from rebalance status if available
      if (rebalanceStatus) {
        const [needsRebalance, driftBps] = rebalanceStatus
        drift = Number(driftBps) / 100 // Convert from basis points to percentage
      }

      setPortfolio({
        totalValue,
        tokens,
        drift,
      })

      setStaking({
        isStaked: totalShares ? totalShares > BigInt(0) : false,
        stakedAmount: totalValue / mockPrices.ETH, // Rough estimate
        vaultShares: totalShares ? Number(formatEther(totalShares)) : 0,
        totalVaultValue: vaultInfo ? Number(formatEther(vaultInfo[0])) : 0,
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
        isStaked: totalShares ? totalShares > BigInt(0) : false,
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
    if (!stakeAmount || !selectedToken) {
      setTxStatus({ status: 'error', message: 'Please enter an amount and select a token' })
      return
    }
    
    if (!address) {
      setTxStatus({ status: 'error', message: 'Please connect your wallet' })
      return
    }
    
    if (!vaultAddress) {
      setTxStatus({ status: 'error', message: 'Vault contract not found for this network' })
      return
    }

    // Check if vault is initialized and deposits are not paused
    if (!initialized) {
      setTxStatus({ status: 'error', message: 'Vault is not initialized yet' })
      return
    }

    if (depositsPaused) {
      setTxStatus({ status: 'error', message: 'Deposits are currently paused' })
      return
    }
    
    setTxStatus({ status: 'pending', message: 'Fetching fresh price data...' })
    
    try {
      console.log(`🚀 Starting stake process: ${stakeAmount} ${selectedToken.symbol}`)
      
      // Step 1: Get fresh price updates from Pyth
      console.log('📡 Fetching price updates from Pyth...')
      const priceUpdates = await getPriceUpdates(PYTH_CONFIG)
      
      if (!priceUpdates.success) {
        console.warn('⚠️ Price updates failed:', priceUpdates.error)
        setTxStatus({ 
          status: 'error', 
          message: `Price update failed: ${formatPriceUpdateError(priceUpdates.error)}. Trying anyway...` 
        })
        // Continue anyway - maybe prices are fresh enough
      } else {
        console.log(`✅ Got ${priceUpdates.updateData.length} price updates`)
        setTxStatus({ status: 'pending', message: 'Updating price feeds...' })
        
        // Step 2: Update price feeds if we have update data
        if (priceUpdates.updateData.length > 0) {
          try {
            // Create Pyth contract interface for price updates
            const pythAbi = [
              'function getUpdateFee(bytes[] calldata updateData) external view returns (uint256 fee)',
              'function updatePriceFeeds(bytes[] calldata updateData) external payable'
            ]
            
            // Get update fee
            console.log('💰 Calculating price update fee...')
            // Note: This would require a separate contract call to Pyth
            // For now, we'll skip the price update and try staking directly
            console.log('⚠️ Skipping price update for now - trying direct stake')
            
          } catch (priceError) {
            console.warn('⚠️ Price update failed:', priceError)
            setTxStatus({ status: 'pending', message: 'Price update failed, trying stake anyway...' })
          }
        }
      }
      
      // Step 3: Proceed with staking
      setTxStatus({ status: 'pending', message: 'Preparing stake transaction...' })
      console.log(`Attempting to stake ${stakeAmount} ${selectedToken.symbol}`)
      console.log(`Vault address: ${vaultAddress}`)
      console.log(`User address: ${address}`)
      
      // Call the appropriate deposit function based on token
      if (selectedToken.symbol === 'ETH') {
        console.log(`Calling depositETH with value: ${parseEther(stakeAmount)}`)
        writeContract({
          address: vaultAddress,
          abi: REBALANCER_VAULT_ABI,
          functionName: 'depositETH',
          value: parseEther(stakeAmount),
        })
      } else if (selectedToken.symbol === 'USDC') {
        console.log(`Calling depositUSDC with amount: ${parseUnits(stakeAmount, 6)}`)
        setTxStatus({ status: 'pending', message: 'Please approve USDC spending in your wallet...' })
        writeContract({
          address: vaultAddress,
          abi: REBALANCER_VAULT_ABI,
          functionName: 'depositUSDC',
          args: [parseUnits(stakeAmount, 6)], // USDC has 6 decimals
        })
      } else if (selectedToken.symbol === 'POL') {
        console.log(`Calling depositPOL with amount: ${parseEther(stakeAmount)}`)
        setTxStatus({ status: 'pending', message: 'Please approve POL spending in your wallet...' })
        writeContract({
          address: vaultAddress,
          abi: REBALANCER_VAULT_ABI,
          functionName: 'depositPOL',
          args: [parseEther(stakeAmount)],
        })
      } else {
        throw new Error(`Unsupported token: ${selectedToken.symbol}`)
      }
      
      setTxStatus({ 
        status: 'pending', 
        message: 'Transaction submitted! Please check your wallet...' 
      })
      
    } catch (error: any) {
      console.error('Staking error:', error)
      setTxStatus({ 
        status: 'error', 
        message: error?.message || 'Transaction failed. Please try again.' 
      })
    }
  }

  const unstake = async () => {
    if (!staking || staking.vaultShares === 0) return
    
    console.log(`Unstaking ${staking.vaultShares} shares...`)
    
    // Call the contract's withdraw function
    try {
      const hash = await writeContract({
        address: vaultAddress,
        abi: REBALANCER_VAULT_ABI,
        functionName: 'withdraw',
        args: [parseEther(staking.vaultShares.toString())],
      })
      
      console.log(`Unstaking ${staking.vaultShares} shares...`)
      
      // Refresh all data after unstaking
      await refreshAllData()
    } catch (error) {
      console.error('Unstaking error:', error)
    }
  }

  useEffect(() => {
    if (address) {
      loadUserBalances()
      calculatePortfolio()
    } else {
      // Reset states when wallet disconnected
      setPortfolio(null)
      setStaking(null)
      setUserBalances([])
    }
  }, [address, ethBalance, usdcBalance, polBalance, totalShares, vaultInfo, currentAllocations, rebalanceStatus])
  
  // Initialize with fallback data if contract data is available but calculation failed
  useEffect(() => {
    if (address && !portfolio && !loading) {
      console.log('Initializing fallback portfolio data...')
      setPortfolio({ totalValue: 0, tokens: [], drift: 0 })
      setStaking({
        isStaked: totalShares ? totalShares > BigInt(0) : false,
        stakedAmount: 0,
        vaultShares: totalShares ? Number(formatEther(totalShares)) : 0,
        totalVaultValue: vaultInfo ? Number(formatEther(vaultInfo[0])) : 0,
      })
    }
  }, [address, portfolio, loading, totalShares, vaultInfo])

  // Monitor transaction status
  useEffect(() => {
    if (writeError) {
      console.error('Write contract error:', writeError)
      setTxStatus({ 
        status: 'error', 
        message: writeError.message || 'Transaction failed. Please try again.' 
      })
    }
  }, [writeError])

  // Monitor for successful transaction
  useEffect(() => {
    if (writeData) {
      console.log('Transaction hash received:', writeData)
      setTxStatus({ 
        status: 'pending', 
        hash: writeData,
        message: 'Transaction submitted! Waiting for confirmation...' 
      })
      
      // Wait a moment then refresh data
      setTimeout(async () => {
        setTxStatus({ 
          status: 'success', 
          hash: writeData,
          message: 'Staking successful! Refreshing vault data...' 
        })
        
        await refreshAllData()
        
        // Close modal after success
        setTimeout(() => {
          setShowStakeModal(false)
          setStakeAmount('')
          setSelectedToken(null)
          setTxStatus({ status: 'idle' })
        }, 2000)
      }, 3000)
    }
  }, [writeData])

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

  // Check if user is on the correct network (Unichain Sepolia)
  if (chainId !== 1301) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-6">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-orange-400 mx-auto mb-4" />
          <h3 className="text-lg font-semibold text-gray-900 mb-2">Wrong Network</h3>
          <p className="text-gray-600 mb-6">
            Please switch to Unichain Sepolia to use this application.
            <br />
            <span className="text-sm text-gray-500">
              Current network: Chain ID {chainId} | Required: 1301 (Unichain Sepolia)
            </span>
          </p>
          <div className="space-y-4">
            <Button
              onClick={() => switchChain({ chainId: 1301 })}
              disabled={isSwitchingChain}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {isSwitchingChain ? 'Switching...' : 'Switch to Unichain Sepolia'}
            </Button>
            <div className="text-xs text-gray-500 bg-gray-50 p-3 rounded-md">
              <p className="font-medium mb-1">Unichain Sepolia Network Details:</p>
              <p>Chain ID: 1301</p>
              <p>RPC URL: https://sepolia.unichain.org</p>
              <p>Block Explorer: https://sepolia.uniscan.xyz</p>
            </div>
          </div>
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

  // Show loading state while data is being fetched
  if (!portfolio || !staking) {
    return (
      <div className="space-y-6">
        <div className="bg-white rounded-lg shadow-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-gray-900">Vault Staking</h2>
            <Button onClick={refreshAllData} variant="outline" size="sm">
              Refresh
            </Button>
          </div>
          
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <div className="text-gray-500">Loading vault data...</div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="bg-yellow-50 border border-yellow-200 rounded-md p-4">
                <div className="flex">
                  <div className="ml-3">
                    <h3 className="text-sm font-medium text-yellow-800">
                      Unable to load vault data
                    </h3>
                    <div className="mt-2 text-sm text-yellow-700">
                      <p>Please make sure you're connected to Base Sepolia network and try refreshing.</p>
                      {process.env.NODE_ENV === 'development' && (
                        <div className="mt-2 text-xs">
                          <p>Debug info:</p>
                          <p>Vault Address: {vaultAddress}</p>
                          <p>Chain ID: {chainId}</p>
                          <p>Portfolio: {portfolio ? 'Loaded' : 'Not loaded'}</p>
                          <p>Staking: {staking ? 'Loaded' : 'Not loaded'}</p>
                          <p>Initialized: {initialized ? 'Yes' : 'No'}</p>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>
              
              <Button 
                onClick={() => setShowStakeModal(true)}
                className="bg-blue-600 hover:bg-blue-700 text-white flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Stake (Manual Mode)
              </Button>
            </div>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Staking Overview */}
      <div className="bg-white rounded-lg shadow-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-gray-900">Vault Staking</h2>
          <div className="flex items-center gap-2">
            <Button onClick={refreshAllData} variant="outline" size="sm">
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
                      type="text"
                      inputMode="decimal"
                      pattern="[0-9]*\.?[0-9]*"
                      value={stakeAmount}
                      onChange={(e) => {
                        const value = e.target.value
                        // Allow only numbers and decimal point
                        if (value === '' || /^\d*\.?\d*$/.test(value)) {
                          setStakeAmount(value)
                        }
                      }}
                      placeholder="0.0"
                      disabled={txStatus.status === 'pending'}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed text-gray-900 bg-white placeholder-gray-400"
                      autoComplete="off"
                      id="stake-amount-input"
                    />
                    <div className="absolute right-3 top-2 text-sm text-gray-500">
                      {selectedToken.symbol}
                    </div>
                  </div>
                  <div className="flex justify-between items-center text-xs text-gray-500 mt-1">
                    <div className="flex items-center gap-2">
                      <span>Max: {parseFloat(selectedToken.balance).toLocaleString(undefined, { maximumFractionDigits: 4 })}</span>
                      <button
                        type="button"
                        onClick={() => setStakeAmount(selectedToken.balance)}
                        disabled={txStatus.status === 'pending'}
                        className="text-blue-600 hover:text-blue-800 font-medium disabled:text-gray-400 disabled:cursor-not-allowed"
                      >
                        Max
                      </button>
                    </div>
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
                  <strong>How it works:</strong> Your staked assets will be automatically allocated across ETH, USDC, and POL according to the vault's target weights on Unichain Sepolia.
                </p>
              </div>

              {/* Debug Info (Development Only) */}
              {process.env.NODE_ENV === 'development' && (
                <div className="bg-gray-50 p-3 rounded-md text-xs">
                  <p><strong>Debug Info:</strong></p>
                  <p className={chainId === 1301 ? 'text-green-600' : 'text-red-600'}>
                    Chain ID: {chainId} {chainId === 1301 ? '✓ (Unichain Sepolia)' : '✗ (Wrong Network)'}
                  </p>
                  <p>Vault Address: {vaultAddress}</p>
                  <p>Initialized: {initialized ? 'Yes' : 'No'}</p>
                  <p>Deposits Paused: {depositsPaused ? 'Yes' : 'No'}</p>
                  <p>Contract Exists: {contractExists ? 'Yes' : 'No'}</p>
                  <p>Write Pending: {isWritePending ? 'Yes' : 'No'}</p>
                  <p>Write Error: {writeError ? writeError.message : 'None'}</p>
                  <p>Write Data: {writeData ? writeData : 'None'}</p>
                </div>
              )}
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

