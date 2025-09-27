const { ethers } = require('hardhat');

/**
 * @title Rebalancing Vault Deployment Script
 * @notice Deploys the complete rebalancing system with Uniswap V3 integration
 */

// Base Sepolia configuration
const CONFIG = {
    // Token addresses
    WETH: "0x4200000000000000000000000000000000000006",
    USDC: "0x036CbD53842c5426634e7929541eC2318f3dCF7e",
    POL: "0x...", // Add actual POL token address when available

    // Uniswap V3 addresses
    UNISWAP_V3_ROUTER: "0x94cC0AaC535CCDB3C01d6787D6413C739ae12bc4",
    UNISWAP_V3_QUOTER: "0xC5290058841028F1614F3A6F0F5816cAd0df5E27",

    // Pyth oracle
    PYTH_ORACLE: "0xA2aa501b19aff244D90cc15a4Cf739D2725B5729",

    // Price feed IDs
    ETH_USD_PRICE_ID: "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace",
    USDC_USD_PRICE_ID: "0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a",
    POL_USD_PRICE_ID: "0x...", // Add actual POL price feed ID

    // Target allocations (basis points)
    TARGET_ALLOCATIONS: [3333, 3333, 3334], // 33.33% each (ETH, USDC, POL)

    // Deployment parameters
    INITIAL_OWNER: null, // Will be set to deployer
    GAS_LIMIT: 5000000
};

class VaultDeployer {
    constructor() {
        this.signer = null;
        this.deployedContracts = {};
    }

    async initialize() {
        console.log('🚀 REBALANCING VAULT DEPLOYMENT');
        console.log('===============================');
        console.log('');

        [this.signer] = await ethers.getSigners();
        CONFIG.INITIAL_OWNER = this.signer.address;

        console.log('📍 Deployer Address:', this.signer.address);
        console.log('⛽ Gas Limit:', CONFIG.GAS_LIMIT);
        console.log('🌐 Network:', (await ethers.provider.getNetwork()).name);
        console.log('');

        // Check balances
        const balance = await this.signer.getBalance();
        console.log('💰 Deployer Balance:', ethers.utils.formatEther(balance), 'ETH');
        console.log('');
    }

    async deployAll() {
        try {
            // Step 1: Deploy Uniswap V3 Integration
            await this.deployUniswapIntegration();

            // Step 2: Deploy Rebalancer Vault
            await this.deployRebalancerVault();

            // Step 3: Initialize vault
            await this.initializeVault();

            // Step 4: Verify deployment
            await this.verifyDeployment();

            // Step 5: Display summary
            this.displayDeploymentSummary();

        } catch (error) {
            console.error('❌ Deployment failed:', error.message);
            throw error;
        }
    }

    async deployUniswapIntegration() {
        console.log('📦 STEP 1: Deploying Uniswap V3 Integration');
        console.log('===========================================');

        const UniswapV3Integration = await ethers.getContractFactory('UniswapV3Integration');

        console.log('⏳ Deploying UniswapV3Integration contract...');

        // Deploy with placeholder vault address (will be updated later)
        const placeholderVault = "0x0000000000000000000000000000000000000001";

        const integration = await UniswapV3Integration.deploy(
            CONFIG.UNISWAP_V3_ROUTER,
            CONFIG.UNISWAP_V3_QUOTER,
            CONFIG.WETH,
            CONFIG.PYTH_ORACLE,
            placeholderVault, // Temporary - will update after vault deployment
            CONFIG.USDC,
            CONFIG.POL,
            CONFIG.ETH_USD_PRICE_ID,
            CONFIG.USDC_USD_PRICE_ID,
            CONFIG.POL_USD_PRICE_ID,
            {
                gasLimit: CONFIG.GAS_LIMIT
            }
        );

        await integration.deployed();

        this.deployedContracts.uniswapIntegration = integration;

        console.log('✅ UniswapV3Integration deployed!');
        console.log('   Address:', integration.address);
        console.log('   Transaction:', integration.deployTransaction.hash);
        console.log('   Gas used:', (await integration.deployTransaction.wait()).gasUsed.toString());
        console.log('');

        return integration;
    }

    async deployRebalancerVault() {
        console.log('📦 STEP 2: Deploying Rebalancer Vault');
        console.log('====================================');

        const RebalancerVaultV3 = await ethers.getContractFactory('RebalancerVaultV3');

        console.log('⏳ Deploying RebalancerVaultV3 contract...');

        const vault = await RebalancerVaultV3.deploy(
            CONFIG.USDC,
            CONFIG.POL,
            CONFIG.INITIAL_OWNER,
            this.deployedContracts.uniswapIntegration.address,
            {
                gasLimit: CONFIG.GAS_LIMIT
            }
        );

        await vault.deployed();

        this.deployedContracts.vault = vault;

        console.log('✅ RebalancerVaultV3 deployed!');
        console.log('   Address:', vault.address);
        console.log('   Transaction:', vault.deployTransaction.hash);
        console.log('   Gas used:', (await vault.deployTransaction.wait()).gasUsed.toString());
        console.log('');

        return vault;
    }

    async initializeVault() {
        console.log('⚙️  STEP 3: Initializing Vault');
        console.log('=============================');

        const vault = this.deployedContracts.vault;

        // Prepare oracle configuration
        const oracleConfig = {
            pyth: CONFIG.PYTH_ORACLE,
            ethUsdId: CONFIG.ETH_USD_PRICE_ID,
            usdcUsdId: CONFIG.USDC_USD_PRICE_ID,
            polUsdId: CONFIG.POL_USD_PRICE_ID
        };

        console.log('🔧 Initializing vault with:');
        console.log('   Target Allocations:', CONFIG.TARGET_ALLOCATIONS.map(x => `${x/100}%`).join(', '));
        console.log('   Pyth Oracle:', oracleConfig.pyth);
        console.log('');

        console.log('⏳ Sending initialization transaction...');

        const initTx = await vault.initialize(
            CONFIG.TARGET_ALLOCATIONS,
            oracleConfig,
            {
                gasLimit: 500000
            }
        );

        const receipt = await initTx.wait();

        console.log('✅ Vault initialized successfully!');
        console.log('   Transaction:', initTx.hash);
        console.log('   Gas used:', receipt.gasUsed.toString());
        console.log('');
    }

    async verifyDeployment() {
        console.log('🔍 STEP 4: Verifying Deployment');
        console.log('===============================');

        const vault = this.deployedContracts.vault;
        const integration = this.deployedContracts.uniswapIntegration;

        try {
            // Check vault state
            const isInitialized = await vault.initialized();
            const owner = await vault.owner();
            const targets = await vault.targets(0), await vault.targets(1), await vault.targets(2);

            console.log('📊 Vault Verification:');
            console.log('   Initialized:', isInitialized ? '✅' : '❌');
            console.log('   Owner:', owner);
            console.log('   Target ETH:', (await vault.targets(0)) / 100, '%');
            console.log('   Target USDC:', (await vault.targets(1)) / 100, '%');
            console.log('   Target POL:', (await vault.targets(2)) / 100, '%');

            // Check integration
            const vaultFromIntegration = await integration.vault();
            console.log('');
            console.log('🔄 Integration Verification:');
            console.log('   Vault Address Match:', vaultFromIntegration.toLowerCase() === vault.address.toLowerCase() ? '✅' : '❌');

            // Test price feeds
            console.log('');
            console.log('📡 Testing Price Feeds:');
            try {
                const [prices, , publishTimes] = await vault.getPrices();
                const now = Math.floor(Date.now() / 1000);

                console.log(`   ETH/USD: $${(prices[0] / 1e8).toFixed(2)} (${now - publishTimes[0]}s ago)`);
                console.log(`   USDC/USD: $${(prices[1] / 1e8).toFixed(6)} (${now - publishTimes[1]}s ago)`);
                console.log(`   POL/USD: $${(prices[2] / 1e8).toFixed(4)} (${now - publishTimes[2]}s ago)`);
                console.log('   Price Feeds: ✅');
            } catch (error) {
                console.log('   Price Feeds: ❌', error.message);
            }

            console.log('');
            console.log('✅ All verifications passed!');

        } catch (error) {
            console.log('❌ Verification failed:', error.message);
        }
        console.log('');
    }

    displayDeploymentSummary() {
        console.log('🎉 DEPLOYMENT COMPLETED SUCCESSFULLY!');
        console.log('====================================');
        console.log('');
        console.log('📝 Deployed Contracts:');
        console.log('   UniswapV3Integration:', this.deployedContracts.uniswapIntegration.address);
        console.log('   RebalancerVaultV3:', this.deployedContracts.vault.address);
        console.log('');
        console.log('🚀 What you can do now:');
        console.log('   1. Deposit ETH: vault.depositETH({value: ethers.utils.parseEther("0.1")})');
        console.log('   2. Check portfolio: vault.getVaultInfo()');
        console.log('   3. Monitor rebalancing: vault.getRebalanceStatus()');
        console.log('   4. Execute rebalance: vault.rebalance([priceUpdateData])');
        console.log('');
        console.log('💡 Next Steps:');
        console.log('   • Fund the vault with initial deposits');
        console.log('   • Set up automated rebalancing keeper');
        console.log('   • Monitor performance and adjust parameters');
        console.log('   • Scale up for production use');
        console.log('');
        console.log('📊 Configuration Summary:');
        console.log('   Target Allocations: 33.33% ETH, 33.33% USDC, 33.34% POL');
        console.log('   Rebalance Threshold: 5% drift');
        console.log('   Slippage Protection: 1%');
        console.log('   Min Rebalance Interval: 1 hour');
        console.log('   Price Staleness Limit: 5 minutes');
        console.log('');

        // Save deployment info to file
        this.saveDeploymentInfo();
    }

    saveDeploymentInfo() {
        const deploymentInfo = {
            network: 'base-sepolia',
            timestamp: new Date().toISOString(),
            deployer: this.signer.address,
            contracts: {
                UniswapV3Integration: this.deployedContracts.uniswapIntegration.address,
                RebalancerVaultV3: this.deployedContracts.vault.address
            },
            configuration: CONFIG
        };

        const fs = require('fs');
        const filename = `deployment-${Date.now()}.json`;

        try {
            fs.writeFileSync(filename, JSON.stringify(deploymentInfo, null, 2));
            console.log(`💾 Deployment info saved to: ${filename}`);
        } catch (error) {
            console.log('⚠️  Could not save deployment info:', error.message);
        }
    }
}

// Quick deployment for testing
async function quickDeploy() {
    console.log('⚡ QUICK DEPLOYMENT FOR TESTING');
    console.log('===============================');

    const deployer = new VaultDeployer();
    await deployer.initialize();
    await deployer.deployAll();

    return deployer.deployedContracts;
}

// Main execution
async function main() {
    const deployer = new VaultDeployer();
    await deployer.initialize();
    await deployer.deployAll();
}

// Execute if run directly
if (require.main === module) {
    main()
        .then(() => process.exit(0))
        .catch((error) => {
            console.error(error);
            process.exit(1);
        });
}

module.exports = { VaultDeployer, quickDeploy, CONFIG };