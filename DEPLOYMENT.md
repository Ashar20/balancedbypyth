# RebalancerVault Deployment Guide

## Overview

This guide explains how to deploy the RebalancerVault smart contract using Hardhat.

## Prerequisites

1. **Node.js** and **pnpm** installed
2. **Private key** with sufficient funds for deployment
3. **Token addresses** for USDC and POL on the target network
4. **Oracle addresses** (Pyth oracle and price feed IDs)
5. **Infrastructure addresses** (Uniswap V4 PoolManager and Oracle Guard Hook)

## Setup

1. **Install dependencies:**
   ```bash
   pnpm install
   ```

2. **Create environment file:**
   ```bash
   cp env.example .env
   ```

3. **Configure environment variables:**
   ```bash
   # Required for deployment
   PRIVATE_KEY=your_private_key_without_0x_prefix
   OWNER_ADDRESS=0x... # Owner of the vault
   
   # Token addresses (network-specific)
   USDC_ADDRESS=0x... # USDC token address
   POL_ADDRESS=0x...  # POL token address
   
   # Oracle configuration
   PYTH_ORACLE=0x...           # Pyth oracle contract address
   ETH_USD_PRICE_ID=0x...      # ETH/USD price feed ID (32 bytes)
   USDC_USD_PRICE_ID=0x...     # USDC/USD price feed ID (32 bytes)
   POL_USD_PRICE_ID=0x...      # POL/USD price feed ID (32 bytes)
   
   # Infrastructure addresses
   UNISWAP_V4_POOL_MANAGER=0x... # Uniswap V4 PoolManager
   ORACLE_GUARD_HOOK=0x...       # Oracle Guard Hook
   
   # Optional
   INITIALIZE_VAULT=true        # Set to true to initialize during deployment
   ETHERSCAN_API_KEY=...        # For contract verification
   ```

## Deployment Commands

### 1. Test Deployment (Local)

Test the deployment on Hardhat's local network:

```bash
npx hardhat run scripts/deploy-test-fixed.js --network hardhat
```

### 2. Real Deployment

Deploy to a real network (e.g., Unichain Sepolia):

```bash
npx hardhat run scripts/deploy-real.js --network unichain-sepolia
```

### 3. Compile Only

Compile contracts without deploying:

```bash
npx hardhat compile
```

### 4. Verify Contract

Verify the deployed contract on block explorer:

```bash
npx hardhat verify --network unichain-sepolia <CONTRACT_ADDRESS> <USDC_ADDRESS> <POL_ADDRESS> <OWNER_ADDRESS>
```

## Network Configuration

The following networks are configured in `hardhat.config.js`:

- **hardhat**: Local development network
- **unichain-sepolia**: Unichain Sepolia testnet
- **unichain-mainnet**: Unichain mainnet

## Post-Deployment Steps

### 1. Initialize Vault (if not done during deployment)

```javascript
// Using ethers.js
const vault = await ethers.getContractAt("RebalancerVault", contractAddress);

const oracleConfig = {
  pyth: "0x...",
  ethUsdId: "0x...",
  usdcUsdId: "0x...",
  polUsdId: "0x..."
};

const infraConfig = {
  poolManager: "0x...",
  hook: "0x..."
};

const targets = [5000, 2500, 2500]; // 50% ETH, 25% USDC, 25% POL

await vault.initialize(targets, oracleConfig, infraConfig);
```

### 2. Set Up Keeper

```javascript
await vault.updateKeeper(keeperAddress);
```

### 3. Configure Parameters

```javascript
// Update rebalancing parameters
await vault.updateParams({
  driftBps: 500,      // 5% drift threshold
  bandBps: 200,       // 2% band
  maxAgeSecs: 300,    // 5 minutes
  minRebalanceInterval: 3600 // 1 hour
});

// Update fee configuration
await vault.updateFee(100, feeRecipientAddress); // 1% fee
```

### 4. Test Functionality

```javascript
// Test deposit
await vault.depositETH({ value: ethers.parseEther("1.0") });

// Test rebalancing
await vault.rebalance([]);
```

## Contract Addresses

Deployment information is saved in the `deployments/` directory with the format:
`{network}-{timestamp}.json`

Example:
```json
{
  "contract": "RebalancerVault",
  "address": "0x...",
  "network": "unichain-sepolia",
  "chainId": 1,
  "deployer": "0x...",
  "timestamp": "2024-01-01T00:00:00.000Z",
  "parameters": {
    "USDC": "0x...",
    "POL": "0x...",
    "OWNER": "0x..."
  }
}
```

## Troubleshooting

### Common Issues

1. **"Insufficient funds"**: Ensure your account has enough ETH for deployment
2. **"Invalid address"**: Check that all addresses are valid and properly checksummed
3. **"Price feed not found"**: Verify Pyth price feed IDs are correct for the network
4. **"Initialization failed"**: Check that oracle and infrastructure addresses are correct

### Gas Optimization

- Use `--gas-price` flag to set custom gas price
- Monitor gas usage during deployment
- Consider using gas estimation tools

### Security Considerations

- Never commit private keys to version control
- Use hardware wallets for mainnet deployments
- Test thoroughly on testnets first
- Verify contract source code on block explorer

## Integration with Frontend

After deployment, update your frontend configuration:

1. **Update contract address** in frontend config
2. **Add ABI** for contract interaction
3. **Configure network** in wallet connection
4. **Test deposit/withdrawal** functionality
5. **Monitor rebalancing** events

## Support

For issues or questions:
1. Check the contract source code
2. Review deployment logs
3. Test on local network first
4. Consult Hardhat documentation
