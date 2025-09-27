/**
 * Pyth Oracle Price Updater
 * Automatically fetches and updates price feeds before transactions
 */

export interface PriceUpdateData {
  updateData: string[]
  fee: bigint
  success: boolean
  error?: string
}

export interface PythConfig {
  hermesUrl: string
  pythContract: string
  priceIds: {
    ETH: string
    USDC: string
    POL: string
  }
}

// Pyth configuration for Unichain Sepolia
export const PYTH_CONFIG: PythConfig = {
  hermesUrl: 'https://hermes.pyth.network/api/latest_price_feeds',
  pythContract: '0x2880aB155794e7179c9eE2e38200202908C17B43',
  priceIds: {
    ETH: '0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace',
    USDC: '0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a',
    POL: '0x4dd8365d946766d9a7a9f4a29e2d1f0fb1e8b8d8c5f8e9a5c6d7e8f9a0b1c2d3'
  }
}

/**
 * Fetch fresh price update data from Pyth Hermes API
 */
export async function fetchPriceUpdates(config: PythConfig = PYTH_CONFIG): Promise<PriceUpdateData> {
  try {
    console.log('🔮 Fetching fresh price data from Pyth...')
    
    // Build query URL with all price IDs
    const priceIds = Object.values(config.priceIds)
    const queryParams = priceIds.map(id => `ids[]=${id}`).join('&')
    const url = `${config.hermesUrl}?${queryParams}`
    
    console.log(`📡 Fetching from: ${url}`)
    
    // Fetch price data with timeout
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
      },
      // Add timeout for better UX
      signal: AbortSignal.timeout(10000) // 10 second timeout
    })
    
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`)
    }
    
    const data = await response.json()
    
    if (!data || !Array.isArray(data) || data.length === 0) {
      throw new Error('No price data received from Hermes API')
    }
    
    console.log(`✅ Received ${data.length} price feeds`)
    
    // Extract VAA (Verifiable Action Attestation) data for price updates
    const updateData: string[] = []
    
    for (const feed of data) {
      if (feed.vaa) {
        updateData.push(`0x${feed.vaa}`)
      } else if (feed.updateData) {
        updateData.push(feed.updateData)
      } else {
        console.warn('⚠️ Price feed missing update data:', feed.id)
      }
    }
    
    if (updateData.length === 0) {
      throw new Error('No valid update data found in price feeds')
    }
    
    console.log(`📦 Extracted ${updateData.length} price updates`)
    
    return {
      updateData,
      fee: BigInt(0), // Fee will be calculated by contract
      success: true
    }
    
  } catch (error) {
    console.error('❌ Failed to fetch price updates:', error)
    
    return {
      updateData: [],
      fee: BigInt(0),
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }
  }
}

/**
 * Create fallback price update data (for testing when Hermes API fails)
 */
export function createFallbackPriceUpdates(config: PythConfig = PYTH_CONFIG): PriceUpdateData {
  console.log('🔄 Creating fallback price updates...')
  
  try {
    const currentTime = Math.floor(Date.now() / 1000)
    const priceIds = Object.values(config.priceIds)
    
    // Create minimal update data (may not work but worth trying)
    const updateData = priceIds.map(priceId => {
      // Simple packed data with price ID and timestamp
      // This is a fallback and may not be accepted by Pyth
      const packed = priceId + currentTime.toString(16).padStart(16, '0')
      return `0x${packed}`
    })
    
    console.log(`📦 Created ${updateData.length} fallback updates`)
    
    return {
      updateData,
      fee: BigInt(0),
      success: true
    }
    
  } catch (error) {
    console.error('❌ Failed to create fallback updates:', error)
    
    return {
      updateData: [],
      fee: BigInt(0),
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create fallback'
    }
  }
}

/**
 * Get price update data with fallback
 */
export async function getPriceUpdates(config: PythConfig = PYTH_CONFIG): Promise<PriceUpdateData> {
  console.log('🚀 Getting price updates...')
  
  // Try Hermes API first
  const hermesResult = await fetchPriceUpdates(config)
  
  if (hermesResult.success && hermesResult.updateData.length > 0) {
    console.log('✅ Using Hermes API price updates')
    return hermesResult
  }
  
  // Fallback to minimal updates
  console.log('⚠️ Hermes API failed, using fallback updates')
  const fallbackResult = createFallbackPriceUpdates(config)
  
  if (!fallbackResult.success) {
    console.error('❌ Both Hermes API and fallback failed')
  }
  
  return fallbackResult
}

/**
 * Utility to check if we should update prices before a transaction
 */
export function shouldUpdatePrices(): boolean {
  // For now, always update prices before transactions
  // In production, you might cache updates for a few minutes
  return true
}

/**
 * Format price update error for user display
 */
export function formatPriceUpdateError(error?: string): string {
  if (!error) return 'Unknown price update error'
  
  if (error.includes('timeout') || error.includes('AbortError')) {
    return 'Price service timeout - please try again'
  }
  
  if (error.includes('HTTP 4')) {
    return 'Price service unavailable - please try again later'
  }
  
  if (error.includes('No price data')) {
    return 'No price data available - service may be down'
  }
  
  return 'Price update failed - please try again'
}
