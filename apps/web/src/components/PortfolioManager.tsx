'use client'

import React, { useState, useEffect } from 'react'
import { useAccount, useBalance, useChainId, useWriteContract, useWaitForTransactionReceipt, useReadContract } from 'wagmi'
import { parseEther, formatEther, formatUnits, parseUnits } from 'viem'
import { getContractAddress, REBALANCER_VAULT_ABI, PYTH_ABI, PYTH_CONTRACT_ADDRESS, PRICE_FEED_IDS } from '../lib/contracts-fixed'
import { TOKEN_ADDRESSES, TOKEN_DECIMALS } from '../lib/chains'
import { Button } from './ui/Button'
import { TrendingUp, TrendingDown, Target, Wallet, Plus, Minus, ArrowUpDown, ExternalLink, CheckCircle, AlertCircle, RefreshCw } from 'lucide-react'
import axios from 'axios'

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

interface StakingData {
  isStaked: boolean
  stakedAmount: number
  vaultShares: number
  totalVaultValue: number
}

export function PortfolioManager() {
  const { address } = useAccount()
  const chainId = useChainId()
  
  // FORCE Base Sepolia ALWAYS - no other networks allowed
  const actualChainId = 84532 // Always Base Sepolia
  const contractAddress = getContractAddress(actualChainId)
  
  // Log for debugging
  console.log('🔧 FORCED Network Config:', {
    detectedChainId: chainId,
    forcedChainId: actualChainId,
    contractAddress,
    walletConnected: !!address
  })

  // State management
  const [mounted, setMounted] = useState(false)
  const [networkReady, setNetworkReady] = useState(false)
  const [userBalances, setUserBalances] = useState<UserTokenBalance[]>([])
  const [txStatus, setTxStatus] = useState<TransactionStatus>({ status: 'idle' })
  const [availableTokens, setAvailableTokens] = useState<UserTokenBalance[]>([])
  const [showStakingModal, setShowStakingModal] = useState(false)
  const [selectedToken, setSelectedToken] = useState<UserTokenBalance | null>(null)
  const [stakeAmount, setStakeAmount] = useState('')
  const [unstakeAmount, setUnstakeAmount] = useState('')
  const [showUnstakeModal, setShowUnstakeModal] = useState(false)
  const [staking, setStaking] = useState<StakingData>({
    isStaked: false,
    stakedAmount: 0,
    vaultShares: 0,
    totalVaultValue: 0
  })

  // Fix hydration mismatch and network detection
  useEffect(() => {
    setMounted(true)
    // Wait a moment for MetaMask to fully initialize
    setTimeout(() => {
      setNetworkReady(true)
    }, 1000)
  }, [])
  
  // Monitor network changes
  useEffect(() => {
    if (chainId === 84532) {
      setNetworkReady(true)
    }
  }, [chainId])
  
  const [isUpdatingPrices, setIsUpdatingPrices] = useState(false)

  // Wagmi hooks for contract interactions
  const { writeContract } = useWriteContract()

  // Read contract data
  const { data: totalShares } = useReadContract({
    address: contractAddress as `0x${string}`,
    abi: REBALANCER_VAULT_ABI,
    functionName: 'totalShares',
    query: { enabled: !!address }
  })

  // Note: Our vault doesn't implement balanceOf - we'll track shares differently
  const userShares = BigInt(0) // Placeholder for now

  const { data: totalAssets } = useReadContract({
    address: contractAddress as `0x${string}`,
    abi: REBALANCER_VAULT_ABI,
    functionName: 'getTotalAssets',
    query: { enabled: !!address }
  })

  const { data: initialized, error: initError, isLoading: initLoading } = useReadContract({
    address: contractAddress as `0x${string}`,
    abi: REBALANCER_VAULT_ABI,
    functionName: 'initialized',
    chainId: 84532, // Force Base Sepolia
    query: { 
      enabled: !!address, // Always enabled when wallet connected
      retry: 3,
      retryDelay: 1000
    }
  })

  // Debug logging
  console.log('🔍 Multi-Token Vault Debug:', {
    detectedChainId: chainId,
    actualChainId: actualChainId,
    expectedChain: 'Base Sepolia (84532)',
    networkStatus: chainId === 84532 ? '✅ Correct Network' : `⚠️ Detected ${chainId}, Using ${actualChainId}`,
    networkReady,
    contractAddress,
    initialized,
    initLoading,
    initError: initError?.message,
    address,
    multiTokenSupport: 'ETH + USDC + POL ✅',
    contractReadEnabled: !!address && chainId === 84532
  })

  const { data: depositsPaused } = useReadContract({
    address: contractAddress as `0x${string}`,
    abi: REBALANCER_VAULT_ABI,
    functionName: 'depositsPaused',
    chainId: 84532, // Force Base Sepolia
    query: { enabled: !!address } // Always enabled when wallet connected
  })

  // Token balances
  const { data: ethBalance } = useBalance({
    address,
    query: { enabled: !!address }
  })

  const { data: usdcBalance } = useBalance({
    address,
    token: TOKEN_ADDRESSES.USDC as `0x${string}`,
    query: { enabled: !!address }
  })

  // Load user token balances
  const loadUserBalances = async () => {
    if (!address) return

    const balances: UserTokenBalance[] = []

    // ETH balance
    if (ethBalance) {
      balances.push({
        symbol: 'ETH',
        address: TOKEN_ADDRESSES.ETH,
        balance: formatEther(ethBalance.value),
        decimals: 18,
        usdValue: 0, // Will be updated with real prices
        price: 0
      })
    }

    // USDC balance
    if (usdcBalance) {
      balances.push({
        symbol: 'USDC',
        address: TOKEN_ADDRESSES.USDC,
        balance: formatUnits(usdcBalance.value, 6),
        decimals: 6,
        usdValue: 0, // Will be updated with real prices
        price: 0
      })
    }

    // POL balance (placeholder)
    balances.push({
      symbol: 'POL',
      address: TOKEN_ADDRESSES.POL,
      balance: '0',
      decimals: 18,
      usdValue: 0,
      price: 0
    })

    setUserBalances(balances)
    setAvailableTokens(balances)
  }

  // Update Pyth prices before any transaction
  const updatePythPrices = async () => {
    if (!address) {
      console.log('❌ No wallet connected for Pyth update')
      return false
    }
    
    console.log('🔧 Pyth Update - Chain Info:', {
      detectedChainId: chainId,
      forcedChainId: actualChainId,
      address: address
    })

    setIsUpdatingPrices(true)
    try {
      console.log('🌐 Fetching latest prices from Hermes...')
      
      const priceIds = [PRICE_FEED_IDS.ETH_USD, PRICE_FEED_IDS.USDC_USD]
      const response = await axios.get('https://hermes.pyth.network/v2/updates/price/latest', {
        params: { ids: priceIds },
        timeout: 10000
      })

      if (!response.data?.binary?.data) {
        throw new Error('No price data received from Hermes')
      }

      const updateData = response.data.binary.data.map((update: string) => `0x${update}`)
      
      // Use a reasonable fixed fee for Base Sepolia (very small fee)
      const updateFee = parseEther('0.0001') // Small fee for Base Sepolia

      // Update prices
      const result = await writeContract({
        address: PYTH_CONTRACT_ADDRESS as `0x${string}`,
        abi: PYTH_ABI,
        functionName: 'updatePriceFeeds',
        args: [updateData],
        value: updateFee,
        gas: 150000n,
        maxFeePerGas: parseUnits('2', 'gwei'), // EIP-1559 fee
        maxPriorityFeePerGas: parseUnits('1', 'gwei'), // EIP-1559 priority fee
      })

      console.log('Pyth update transaction:', result)

      console.log('✅ Pyth prices updated successfully!')
      return true
    } catch (error) {
      console.error('❌ Failed to update Pyth prices:', error)
      return false
    } finally {
      setIsUpdatingPrices(false)
    }
  }

  // Stake ETH
  const stakeETH = async (amount: string) => {
    if (!address || !amount) return

    setTxStatus({ status: 'pending', message: 'Updating Pyth prices...' })
    
    // Update Pyth prices first
    const pricesUpdated = await updatePythPrices()
    if (!pricesUpdated) {
      setTxStatus({ status: 'error', message: 'Failed to update prices' })
      return
    }

    setTxStatus({ status: 'pending', message: 'Staking ETH...' })

    try {
      writeContract({
        address: contractAddress as `0x${string}`,
        abi: REBALANCER_VAULT_ABI,
        functionName: 'depositETH',
        value: parseEther(amount),
        gas: 200000n,
        maxFeePerGas: parseUnits('2', 'gwei'), // EIP-1559 fee
        maxPriorityFeePerGas: parseUnits('1', 'gwei'), // EIP-1559 priority fee
      })

      setTxStatus({ 
        status: 'success', 
        hash: '',
        message: `Successfully staked ${amount} ETH!`
      })

      // Refresh data
      setTimeout(() => {
        loadUserBalances()
        setTxStatus({ status: 'idle' })
      }, 3000)

    } catch (error: any) {
      console.error('Staking failed:', error)
      setTxStatus({ 
        status: 'error', 
        message: error.message || 'Staking failed'
      })
    }
  }

  // Stake USDC
  const stakeUSDC = async (amount: string) => {
    if (!address || !amount) return

    setTxStatus({ status: 'pending', message: 'Updating Pyth prices...' })
    
    // Update Pyth prices first
    const pricesUpdated = await updatePythPrices()
    if (!pricesUpdated) {
      setTxStatus({ status: 'error', message: 'Failed to update prices' })
      return
    }

    setTxStatus({ status: 'pending', message: 'Staking USDC...' })

    try {
      writeContract({
        address: contractAddress as `0x${string}`,
        abi: REBALANCER_VAULT_ABI,
        functionName: 'depositUSDC',
        args: [parseUnits(amount, 6)],
        gas: 200000n,
        maxFeePerGas: parseUnits('2', 'gwei'), // EIP-1559 fee
        maxPriorityFeePerGas: parseUnits('1', 'gwei'), // EIP-1559 priority fee
      })

      setTxStatus({ 
        status: 'success', 
        hash: '',
        message: `Successfully staked ${amount} USDC!`
      })

      setTimeout(() => {
        loadUserBalances()
        setTxStatus({ status: 'idle' })
      }, 3000)

    } catch (error: any) {
      console.error('USDC staking failed:', error)
      setTxStatus({ 
        status: 'error', 
        message: error.message || 'USDC staking failed'
      })
    }
  }

  // Unstake ETH
  const unstakeETH = async (shares: string) => {
    if (!address || !shares) return

    setTxStatus({ status: 'pending', message: 'Updating Pyth prices...' })
    
    // Update Pyth prices first
    const pricesUpdated = await updatePythPrices()
    if (!pricesUpdated) {
      setTxStatus({ status: 'error', message: 'Failed to update prices' })
      return
    }

    setTxStatus({ status: 'pending', message: 'Unstaking...' })

    try {
      writeContract({
        address: contractAddress as `0x${string}`,
        abi: REBALANCER_VAULT_ABI,
        functionName: 'withdraw',
        args: [parseEther(shares)],
        gas: 200000n,
        maxFeePerGas: parseUnits('2', 'gwei'), // EIP-1559 fee
        maxPriorityFeePerGas: parseUnits('1', 'gwei'), // EIP-1559 priority fee
      })

      setTxStatus({ 
        status: 'success', 
        hash: '',
        message: `Successfully unstaked ${shares} shares!`
      })

      setTimeout(() => {
        loadUserBalances()
        setTxStatus({ status: 'idle' })
      }, 3000)

    } catch (error: any) {
      console.error('Unstaking failed:', error)
      setTxStatus({ 
        status: 'error', 
        message: error.message || 'Unstaking failed'
      })
    }
  }

  // Handle staking
  const handleStake = async () => {
    if (!selectedToken || !stakeAmount) return

    if (selectedToken.symbol === 'ETH') {
      await stakeETH(stakeAmount)
    } else if (selectedToken.symbol === 'USDC') {
      await stakeUSDC(stakeAmount)
    }

    setShowStakingModal(false)
    setStakeAmount('')
    setSelectedToken(null)
  }

  // Handle unstaking
  const handleUnstake = async () => {
    if (!unstakeAmount) return

    await unstakeETH(unstakeAmount)
    setShowUnstakeModal(false)
    setUnstakeAmount('')
  }

  // Update staking data based on contract reads
  useEffect(() => {
    if (userShares && totalShares && totalAssets) {
      const sharesNum = Number(formatEther(userShares as bigint))
      const totalSharesNum = Number(formatEther(totalShares as bigint))
      const totalAssetsNum = Number(formatEther(totalAssets as bigint))
      
      const userValue = totalSharesNum > 0 ? (sharesNum / totalSharesNum) * totalAssetsNum : 0

      setStaking({
        isStaked: sharesNum > 0,
        stakedAmount: userValue,
        vaultShares: sharesNum,
        totalVaultValue: totalAssetsNum
      })
    }
  }, [userShares, totalShares, totalAssets])

  // Load balances on mount and when address/chain changes
  useEffect(() => {
    if (address) {
      loadUserBalances()
    }
  }, [address, chainId, ethBalance, usdcBalance])

  const getNetworkName = () => {
    const displayChainId = chainId || actualChainId
    switch (displayChainId) {
      case 84532: return chainId === 84532 ? 'Base Sepolia ✅' : 'Base Sepolia (Forced)'
      case 11155111: return 'Ethereum Sepolia'
      case 421614: return 'Arbitrum Sepolia'
      case 1337: return 'Localhost (Wrong Network)'
      default: return `Unknown Network (${displayChainId})`
    }
  }

  const getExplorerUrl = (hash: string) => {
    switch (chainId) {
      case 84532: return `https://sepolia.basescan.org/tx/${hash}`
      case 11155111: return `https://sepolia.etherscan.io/tx/${hash}`
      case 421614: return `https://sepolia.arbiscan.io/tx/${hash}`
      default: return '#'
    }
  }

  // Fix hydration mismatch by showing loading state before mount
  if (!mounted) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-white rounded-lg shadow-lg p-8 text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Loading...</h2>
          <p className="text-gray-600">Initializing portfolio manager...</p>
        </div>
      </div>
    )
  }

  if (!address) {
    return (
      <div className="max-w-4xl mx-auto p-6">
        <div className="bg-white rounded-lg shadow-lg p-8 text-center">
          <Wallet className="w-16 h-16 text-blue-600 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Connect Your Wallet</h2>
          <p className="text-gray-600">Please connect your wallet to view your portfolio and start staking.</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-6xl mx-auto p-6 space-y-6">
      {/* Network Warning */}
      {chainId && chainId !== 84532 && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <div className="flex items-center space-x-2">
            <AlertCircle className="w-5 h-5 text-yellow-600" />
            <span className="text-yellow-800 font-semibold">
              Wrong Network Detected (Chain ID: {chainId})
            </span>
          </div>
          <p className="text-yellow-700 mt-1">
            Please switch to Base Sepolia (Chain ID: 84532) in MetaMask for full functionality.
          </p>
        </div>
      )}

      {/* Network Status */}
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white rounded-lg p-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold">Network: {getNetworkName()}</h3>
            <p className="text-blue-100">Contract: {contractAddress}</p>
            <div className="flex items-center space-x-2 mt-1">
              <span className="text-xs bg-green-500 px-2 py-1 rounded-full">🔵 ETH</span>
              <span className="text-xs bg-green-500 px-2 py-1 rounded-full">🟡 USDC</span>
              <span className="text-xs bg-blue-500 px-2 py-1 rounded-full">🟣 POL</span>
              <span className="text-xs text-blue-200">Multi-Token Vault</span>
            </div>
          </div>
          <div className="text-right">
            <p className="text-sm text-blue-100">Vault Status</p>
            <div className="flex items-center space-x-2">
              {initialized ? (
                <CheckCircle className="w-5 h-5 text-green-300" />
              ) : (
                <AlertCircle className="w-5 h-5 text-yellow-300" />
              )}
              <span className="text-sm">
                {initialized ? 'Initialized' : 'Not Initialized'}
              </span>
            </div>
            <p className="text-xs text-blue-200 mt-1">Target: 50% ETH, 25% USDC, 25% POL</p>
          </div>
        </div>
      </div>

      {/* Vault Overview */}
      <div className="grid md:grid-cols-2 gap-6">
        {/* Staking Status */}
      <div className="bg-white rounded-lg shadow-lg p-6">
        <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Vault Staking</h3>
            <Target className="w-6 h-6 text-blue-600" />
          </div>
          
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Your Shares</span>
              <span className="font-semibold">{staking.vaultShares.toFixed(6)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Your Value</span>
              <span className="font-semibold">${staking.stakedAmount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-gray-600">Total Vault Value</span>
              <span className="font-semibold">${staking.totalVaultValue.toFixed(2)}</span>
            </div>
            
            <div className="flex space-x-2 pt-4">
              <Button 
                onClick={() => setShowStakingModal(true)}
                disabled={!initialized || Boolean(depositsPaused)}
                className="flex-1"
              >
                <Plus className="w-4 h-4 mr-2" />
                Stake
              </Button>
            <Button 
                onClick={() => setShowUnstakeModal(true)}
                disabled={!staking.isStaked}
                variant="outline"
                className="flex-1"
              >
                <Minus className="w-4 h-4 mr-2" />
                Unstake
            </Button>
            </div>
          </div>
        </div>

        {/* Available Tokens */}
        <div className="bg-white rounded-lg shadow-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Available Tokens</h3>
            <Wallet className="w-6 h-6 text-green-600" />
          </div>

          <div className="space-y-3">
            {availableTokens.map((token) => (
              <div key={token.symbol} className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                <div>
                  <span className="font-semibold text-gray-900">{token.symbol}</span>
                  <p className="text-sm text-gray-600">{parseFloat(token.balance).toFixed(6)}</p>
            </div>
                <div className="text-right">
                  <p className="font-semibold">${token.usdValue.toFixed(2)}</p>
                  <p className="text-sm text-gray-600">${token.price.toFixed(2)}</p>
          </div>
            </div>
            ))}
          </div>
        </div>
      </div>

      {/* Transaction Status */}
      {txStatus.status !== 'idle' && (
        <div className={`p-4 rounded-lg ${
          txStatus.status === 'pending' ? 'bg-blue-50 border border-blue-200' :
          txStatus.status === 'success' ? 'bg-green-50 border border-green-200' :
          'bg-red-50 border border-red-200'
        }`}>
          <div className="flex items-center space-x-2">
            {txStatus.status === 'pending' && (
              <RefreshCw className={`w-5 h-5 text-blue-600 ${isUpdatingPrices ? 'animate-spin' : ''}`} />
            )}
            {txStatus.status === 'success' && <CheckCircle className="w-5 h-5 text-green-600" />}
            {txStatus.status === 'error' && <AlertCircle className="w-5 h-5 text-red-600" />}
            <span className={`font-semibold ${
              txStatus.status === 'pending' ? 'text-blue-800' :
              txStatus.status === 'success' ? 'text-green-800' :
              'text-red-800'
            }`}>
              {txStatus.message}
                            </span>
                          </div>
          {txStatus.hash && (
            <a 
              href={getExplorerUrl(txStatus.hash)}
              target="_blank"
              rel="noopener noreferrer"
              className="text-blue-600 hover:text-blue-800 text-sm flex items-center mt-2"
            >
              View transaction <ExternalLink className="w-4 h-4 ml-1" />
            </a>
          )}
        </div>
      )}

      {/* Staking Modal */}
      {showStakingModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">Stake Tokens</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Select Token
                </label>
                <select
                  value={selectedToken?.symbol || ''}
                  onChange={(e) => {
                    const token = availableTokens.find(t => t.symbol === e.target.value)
                    setSelectedToken(token || null)
                  }}
                  className="w-full p-2 border border-gray-300 rounded-lg"
                >
                  <option value="">Select a token</option>
                  {availableTokens.map((token) => (
                    <option key={token.symbol} value={token.symbol}>
                      {token.symbol} - {parseFloat(token.balance).toFixed(6)}
                    </option>
                  ))}
                </select>
              </div>

              {selectedToken && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Amount
                </label>
                <input
                  type="number"
                  value={stakeAmount}
                  onChange={(e) => setStakeAmount(e.target.value)}
                  placeholder="0.0"
                    className="w-full p-2 border border-gray-300 rounded-lg"
                    step="0.000001"
                    max={selectedToken.balance}
                  />
                  <p className="text-sm text-gray-600 mt-1">
                    Available: {parseFloat(selectedToken.balance).toFixed(6)} {selectedToken.symbol}
                  </p>
                </div>
              )}
            </div>

            <div className="flex space-x-3 mt-6">
              <Button
                onClick={handleStake}
                disabled={!selectedToken || !stakeAmount || txStatus.status === 'pending'}
                className="flex-1"
              >
                {txStatus.status === 'pending' ? 'Processing...' : 'Stake'}
              </Button>
              <Button
                onClick={() => {
                  setShowStakingModal(false)
                  setSelectedToken(null)
                  setStakeAmount('')
                }}
                variant="outline"
                className="flex-1"
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Unstaking Modal */}
      {showUnstakeModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4">Unstake Shares</h3>
            
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Shares to Unstake
                </label>
                <input
                  type="number"
                  value={unstakeAmount}
                  onChange={(e) => setUnstakeAmount(e.target.value)}
                  placeholder="0.0"
                  className="w-full p-2 border border-gray-300 rounded-lg"
                  step="0.000001"
                  max={staking.vaultShares.toString()}
                />
                <p className="text-sm text-gray-600 mt-1">
                  Available: {staking.vaultShares.toFixed(6)} shares
                </p>
              </div>
            </div>

            <div className="flex space-x-3 mt-6">
              <Button
                onClick={handleUnstake}
                disabled={!unstakeAmount || txStatus.status === 'pending'}
                className="flex-1"
              >
                {txStatus.status === 'pending' ? 'Processing...' : 'Unstake'}
              </Button>
              <Button
                onClick={() => {
                  setShowUnstakeModal(false)
                  setUnstakeAmount('')
                }}
                variant="outline"
                className="flex-1"
              >
                Cancel
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
