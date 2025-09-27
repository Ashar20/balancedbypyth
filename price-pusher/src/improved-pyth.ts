import { ethers } from 'ethers';
import { PythConfig, UpdateResult, PriceInfo } from './types';
import { Logger } from './logger';

// Enhanced Pyth Oracle ABI with conditional update function
const ENHANCED_PYTH_ABI = [
  'function updatePriceFeeds(bytes[] calldata updateData) external payable',
  'function updatePriceFeedsIfNecessary(bytes[] calldata updateData, bytes32[] calldata priceIds, uint64[] calldata publishTimes) external payable',
  'function getUpdateFee(bytes[] calldata updateData) external view returns (uint feeAmount)',
  'function getPriceUnsafe(bytes32 id) external view returns (int64 price, uint conf, int32 expo, uint publishTime)',
  'function getValidTimePeriod() external view returns (uint validTimePeriod)'
];

export class ImprovedPythUpdater {
  private provider: ethers.JsonRpcProvider;
  private wallet: ethers.Wallet;
  private pythContract: ethers.Contract;
  private config: PythConfig;
  private logger: Logger;

  constructor(config: PythConfig, logger: Logger) {
    this.config = config;
    this.logger = logger;
    
    // Initialize provider and wallet
    this.provider = new ethers.JsonRpcProvider(config.rpcUrl);
    this.wallet = new ethers.Wallet(config.privateKey, this.provider);
    
    // Initialize Pyth contract with enhanced ABI
    this.pythContract = new ethers.Contract(
      config.pythContract,
      ENHANCED_PYTH_ABI,
      this.wallet
    );

    this.logger.debug('ImprovedPythUpdater initialized', {
      wallet: this.wallet.address,
      pythContract: config.pythContract,
      rpcUrl: config.rpcUrl
    });
  }

  async updatePriceFeedsConditional(
    updateData: string[], 
    priceInfo: PriceInfo[]
  ): Promise<UpdateResult> {
    const startTime = Date.now();

    try {
      this.logger.info('🚀 Starting conditional price feed update...', {
        feedCount: updateData.length,
        feeds: priceInfo.map(p => p.symbol)
      });

      // Prepare price IDs and publish times for conditional update
      const priceIds = priceInfo.map(p => p.feedId);
      const publishTimes = priceInfo.map(p => BigInt(p.publishTime));

      this.logger.debug('Conditional update parameters:', {
        priceIds: priceIds.map(id => id.slice(0, 10) + '...'),
        publishTimes: publishTimes.map(t => t.toString()),
        updateDataLength: updateData.length
      });

      // Get update fee
      const updateFee = await this.pythContract.getUpdateFee(updateData);
      this.logger.debug('Update fee calculated', { 
        feeWei: updateFee.toString(),
        feeEth: ethers.formatEther(updateFee)
      });

      // Check wallet balance
      const balance = await this.provider.getBalance(this.wallet.address);
      if (balance < updateFee) {
        throw new Error(`Insufficient balance. Required: ${ethers.formatEther(updateFee)} ETH, Available: ${ethers.formatEther(balance)} ETH`);
      }

      // Prepare transaction with EIP-1559
      const gasLimit = BigInt(this.config.gasLimit);
      const maxFeePerGas = ethers.parseUnits(this.config.maxFeePerGasGwei.toString(), 'gwei');
      const maxPriorityFeePerGas = ethers.parseUnits(this.config.maxPriorityFeePerGasGwei.toString(), 'gwei');

      this.logger.debug('Sending conditional update transaction...', {
        gasLimit: gasLimit.toString(),
        maxFeePerGas: ethers.formatUnits(maxFeePerGas, 'gwei') + ' gwei',
        maxPriorityFeePerGas: ethers.formatUnits(maxPriorityFeePerGas, 'gwei') + ' gwei',
        value: ethers.formatEther(updateFee) + ' ETH'
      });

      // Use updatePriceFeedsIfNecessary for conditional updates
      const tx = await this.pythContract.updatePriceFeedsIfNecessary(
        updateData,
        priceIds,
        publishTimes,
        {
          value: updateFee,
          gasLimit,
          maxFeePerGas,
          maxPriorityFeePerGas
        }
      );

      this.logger.info('📡 Conditional update transaction sent, waiting for confirmation...', { 
        txHash: tx.hash 
      });

      // Wait for transaction receipt
      const receipt = await tx.wait();

      if (receipt.status === 0) {
        throw new Error(`Transaction failed: ${tx.hash}`);
      }

      const duration = Date.now() - startTime;
      
      // Log success with price details
      this.logger.success('✅ Conditional price feeds updated successfully!', {
        txHash: receipt.hash,
        gasUsed: receipt.gasUsed.toString(),
        effectiveGasPrice: ethers.formatUnits(receipt.gasPrice || 0n, 'gwei') + ' gwei',
        duration: `${duration}ms`,
        blockNumber: receipt.blockNumber
      });

      // Log individual price updates
      for (const price of priceInfo) {
        this.logger.info(`💰 ${price.symbol}: $${price.price.toFixed(6)} ±$${price.confidence.toFixed(6)}`, {
          publishTime: new Date(price.publishTime * 1000).toISOString(),
          feedId: price.feedId.slice(0, 10) + '...'
        });
      }

      return {
        success: true,
        txHash: receipt.hash,
        gasUsed: receipt.gasUsed,
        pricesUpdated: priceInfo.length,
        timestamp: startTime
      };

    } catch (error) {
      const duration = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : String(error);
      
      // Handle specific errors like the official implementation
      if (errorMessage.includes('NoFreshUpdate')) {
        this.logger.info('ℹ️  No fresh updates needed - prices are already current', {
          duration: `${duration}ms`
        });
        return {
          success: true,
          pricesUpdated: 0,
          timestamp: startTime
        };
      }
      
      this.logger.error('❌ Conditional price feed update failed', {
        error: errorMessage,
        duration: `${duration}ms`,
        feedCount: updateData.length
      });

      return {
        success: false,
        error: errorMessage,
        pricesUpdated: 0,
        timestamp: startTime
      };
    }
  }

  // Keep the original method for comparison
  async updatePriceFeeds(updateData: string[], priceInfo: PriceInfo[]): Promise<UpdateResult> {
    const startTime = Date.now();

    try {
      this.logger.info('🚀 Starting basic price feed update...', {
        feedCount: updateData.length,
        feeds: priceInfo.map(p => p.symbol)
      });

      // Get update fee
      const updateFee = await this.pythContract.getUpdateFee(updateData);
      
      // Check wallet balance
      const balance = await this.provider.getBalance(this.wallet.address);
      if (balance < updateFee) {
        throw new Error(`Insufficient balance. Required: ${ethers.formatEther(updateFee)} ETH, Available: ${ethers.formatEther(balance)} ETH`);
      }

      // Prepare transaction
      const gasLimit = BigInt(this.config.gasLimit);
      const maxFeePerGas = ethers.parseUnits(this.config.maxFeePerGasGwei.toString(), 'gwei');
      const maxPriorityFeePerGas = ethers.parseUnits(this.config.maxPriorityFeePerGasGwei.toString(), 'gwei');

      // Use basic updatePriceFeeds
      const tx = await this.pythContract.updatePriceFeeds(updateData, {
        value: updateFee,
        gasLimit,
        maxFeePerGas,
        maxPriorityFeePerGas
      });

      this.logger.info('📡 Basic update transaction sent, waiting for confirmation...', { 
        txHash: tx.hash 
      });

      const receipt = await tx.wait();

      if (receipt.status === 0) {
        throw new Error(`Transaction failed: ${tx.hash}`);
      }

      const duration = Date.now() - startTime;
      
      this.logger.success('✅ Basic price feeds updated successfully!', {
        txHash: receipt.hash,
        gasUsed: receipt.gasUsed.toString(),
        duration: `${duration}ms`
      });

      return {
        success: true,
        txHash: receipt.hash,
        gasUsed: receipt.gasUsed,
        pricesUpdated: priceInfo.length,
        timestamp: startTime
      };

    } catch (error) {
      const duration = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : String(error);
      
      this.logger.error('❌ Basic price feed update failed', {
        error: errorMessage,
        duration: `${duration}ms`
      });

      return {
        success: false,
        error: errorMessage,
        pricesUpdated: 0,
        timestamp: startTime
      };
    }
  }

  async testConnection(): Promise<boolean> {
    try {
      this.logger.info('Testing improved blockchain connection...');

      // Test provider connection
      const network = await this.provider.getNetwork();
      this.logger.debug('Connected to network', { 
        chainId: network.chainId.toString(),
        name: network.name 
      });

      // Test wallet balance
      const balance = await this.provider.getBalance(this.wallet.address);
      this.logger.debug('Wallet balance', { 
        address: this.wallet.address,
        balance: ethers.formatEther(balance) + ' ETH'
      });

      // Test Pyth contract
      const validTimePeriod = await this.pythContract.getValidTimePeriod();
      this.logger.debug('Enhanced Pyth contract accessible', { 
        validTimePeriod: validTimePeriod.toString() + 's',
        contractAddress: this.config.pythContract,
        supportedFunctions: ['updatePriceFeeds', 'updatePriceFeedsIfNecessary']
      });

      this.logger.success('✅ Improved blockchain connection test successful');
      return true;

    } catch (error) {
      this.logger.error('❌ Improved blockchain connection test failed', { 
        error: error instanceof Error ? error.message : String(error) 
      });
      return false;
    }
  }

  async getWalletInfo(): Promise<{ address: string; balance: string; chainId: bigint }> {
    const balance = await this.provider.getBalance(this.wallet.address);
    const network = await this.provider.getNetwork();
    
    return {
      address: this.wallet.address,
      balance: ethers.formatEther(balance),
      chainId: network.chainId
    };
  }
}
