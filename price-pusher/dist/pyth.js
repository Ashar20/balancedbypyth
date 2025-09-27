"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.PythUpdater = void 0;
const ethers_1 = require("ethers");
// Minimal Pyth Oracle ABI - only what we need
const PYTH_ABI = [
    'function updatePriceFeeds(bytes[] calldata updateData) external payable',
    'function getUpdateFee(bytes[] calldata updateData) external view returns (uint feeAmount)',
    'function getPriceUnsafe(bytes32 id) external view returns (int64 price, uint conf, int32 expo, uint publishTime)',
    'function getValidTimePeriod() external view returns (uint validTimePeriod)'
];
class PythUpdater {
    provider;
    wallet;
    pythContract;
    config;
    logger;
    constructor(config, logger) {
        this.config = config;
        this.logger = logger;
        // Initialize provider and wallet
        this.provider = new ethers_1.ethers.JsonRpcProvider(config.rpcUrl);
        this.wallet = new ethers_1.ethers.Wallet(config.privateKey, this.provider);
        // Initialize Pyth contract
        this.pythContract = new ethers_1.ethers.Contract(config.pythContract, PYTH_ABI, this.wallet);
        this.logger.debug('PythUpdater initialized', {
            wallet: this.wallet.address,
            pythContract: config.pythContract,
            rpcUrl: config.rpcUrl
        });
    }
    async updatePriceFeeds(updateData, priceInfo) {
        const startTime = Date.now();
        try {
            this.logger.info('🚀 Starting price feed update...', {
                feedCount: updateData.length,
                feeds: priceInfo.map(p => p.symbol)
            });
            // Get update fee
            const updateFee = await this.pythContract.getUpdateFee(updateData);
            this.logger.debug('Update fee calculated', {
                feeWei: updateFee.toString(),
                feeEth: ethers_1.ethers.formatEther(updateFee)
            });
            // Check wallet balance
            const balance = await this.provider.getBalance(this.wallet.address);
            if (balance < updateFee) {
                throw new Error(`Insufficient balance. Required: ${ethers_1.ethers.formatEther(updateFee)} ETH, Available: ${ethers_1.ethers.formatEther(balance)} ETH`);
            }
            // Prepare transaction
            const gasLimit = BigInt(this.config.gasLimit);
            const maxFeePerGas = ethers_1.ethers.parseUnits(this.config.maxFeePerGasGwei.toString(), 'gwei');
            const maxPriorityFeePerGas = ethers_1.ethers.parseUnits(this.config.maxPriorityFeePerGasGwei.toString(), 'gwei');
            this.logger.debug('Sending transaction...', {
                gasLimit: gasLimit.toString(),
                maxFeePerGas: ethers_1.ethers.formatUnits(maxFeePerGas, 'gwei') + ' gwei',
                maxPriorityFeePerGas: ethers_1.ethers.formatUnits(maxPriorityFeePerGas, 'gwei') + ' gwei',
                value: ethers_1.ethers.formatEther(updateFee) + ' ETH'
            });
            // Send transaction
            const tx = await this.pythContract.updatePriceFeeds(updateData, {
                value: updateFee,
                gasLimit,
                maxFeePerGas,
                maxPriorityFeePerGas
            });
            this.logger.info('📡 Transaction sent, waiting for confirmation...', {
                txHash: tx.hash
            });
            // Wait for transaction receipt
            const receipt = await tx.wait();
            if (receipt.status === 0) {
                throw new Error(`Transaction failed: ${tx.hash}`);
            }
            const duration = Date.now() - startTime;
            // Log success with price details
            this.logger.success('✅ Price feeds updated successfully!', {
                txHash: receipt.hash,
                gasUsed: receipt.gasUsed.toString(),
                effectiveGasPrice: ethers_1.ethers.formatUnits(receipt.gasPrice || 0n, 'gwei') + ' gwei',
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
        }
        catch (error) {
            const duration = Date.now() - startTime;
            const errorMessage = error instanceof Error ? error.message : String(error);
            this.logger.error('❌ Price feed update failed', {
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
    async testConnection() {
        try {
            this.logger.info('Testing blockchain connection...');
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
                balance: ethers_1.ethers.formatEther(balance) + ' ETH'
            });
            // Test Pyth contract
            const validTimePeriod = await this.pythContract.getValidTimePeriod();
            this.logger.debug('Pyth contract accessible', {
                validTimePeriod: validTimePeriod.toString() + 's',
                contractAddress: this.config.pythContract
            });
            this.logger.success('✅ Blockchain connection test successful');
            return true;
        }
        catch (error) {
            this.logger.error('❌ Blockchain connection test failed', {
                error: error instanceof Error ? error.message : String(error)
            });
            return false;
        }
    }
    async getWalletInfo() {
        const balance = await this.provider.getBalance(this.wallet.address);
        const network = await this.provider.getNetwork();
        return {
            address: this.wallet.address,
            balance: ethers_1.ethers.formatEther(balance),
            chainId: network.chainId
        };
    }
}
exports.PythUpdater = PythUpdater;
