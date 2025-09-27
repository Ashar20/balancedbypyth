# Migration to Unichain Sepolia Testnet

## 🔄 Migration Complete!

The frontend has been successfully migrated from **Base Sepolia** to **Unichain Sepolia** testnet.

## 🌐 Network Details

### Unichain Sepolia (New Primary Network)
- **Chain ID**: 1301
- **RPC URL**: https://sepolia.unichain.org
- **Block Explorer**: https://sepolia.uniscan.xyz
- **Faucet**: https://www.datawallet.com/crypto/get-unichain-testnet-tokens

### Previous Networks (Still Supported)
- **Base Sepolia**: Chain ID 84532 (backup)
- **Ethereum Sepolia**: Chain ID 11155111 (backup)

## 📝 Changes Made

### 1. Network Configuration (`/apps/web/src/lib/chains.ts`)
- ✅ Added Unichain Sepolia chain definition
- ✅ Updated token addresses for Unichain Sepolia
- ✅ Kept Base Sepolia as backup

### 2. Wagmi Configuration (`/apps/web/src/lib/wagmi.ts`)
- ✅ Added Unichain Sepolia to supported chains
- ✅ Added RPC transport for Unichain Sepolia
- ✅ Set Unichain Sepolia as primary network

### 3. Contract Configuration (`/apps/web/src/lib/contracts.ts`)
- ✅ Added Unichain Sepolia contract addresses
- ✅ Updated `getContractAddress()` function
- ✅ Set Unichain Sepolia as default network

### 4. Frontend Components (`/apps/web/src/components/PortfolioManager.tsx`)
- ✅ Updated network validation (Chain ID 1301)
- ✅ Updated network switcher UI
- ✅ Updated block explorer links
- ✅ Updated debug information

## 🚀 Deployment Status

### Wallet Information
- **Address**: `0x827365B35d381daE0E7a2eCeaF4082eF3fE514b8`
- **Private Key**: Available in `wallet-info.txt`
- **Status**: ⚠️ Needs funding with Unichain Sepolia ETH

### Contract Deployment
- **Status**: ✅ **DEPLOYED SUCCESSFULLY!**
- **Contract Address**: `0xCb2150bC4f98C9bB843307603CE06Dd4afD8C64c`
- **Deployer Address**: `0xeb636Cf3a27AbF02D75Cd2FA253ac09af0FE1f90`
- **Deployment Script**: `scripts/deploy-unichain-funded.js`
- **Block Explorer**: https://sepolia.uniscan.xyz/address/0xCb2150bC4f98C9bB843307603CE06Dd4afD8C64c

## 📋 Next Steps

### 1. Fund the Deployment Wallet
```bash
# Wallet address to fund:
0x827365B35d381daE0E7a2eCeaF4082eF3fE514b8

# Faucets:
- https://www.datawallet.com/crypto/get-unichain-testnet-tokens
- https://thirdweb.com/faucet
```

### 2. Deploy the Contract
```bash
cd /Users/siiii/balancedbypyth
export PRIVATE_KEY="0x268f15e68f2ccd52eb804428c477981dce8acb19438fb43e40ff824959975e90"
npx hardhat run scripts/deploy-unichain.js --network unichain-sepolia
```

### 3. Update Contract Address
After successful deployment, update the contract address in:
- `/apps/web/src/lib/contracts.ts` → `CONTRACT_ADDRESSES['unichain-sepolia'].rebalancerVault`

### 4. Initialize the Vault
```bash
# After deployment, initialize the vault
npx hardhat run scripts/initialize-vault.js --network unichain-sepolia
```

## 🧪 Testing

### Frontend Testing
1. **Go to**: http://localhost:3000
2. **Connect wallet** to Unichain Sepolia (Chain ID 1301)
3. **Expected behavior**:
   - ✅ Network validation passes
   - ✅ Debug info shows "✓ (Unichain Sepolia)"
   - ⚠️ Contract calls may fail until real contract is deployed

### MetaMask Network Setup
```
Network Name: Unichain Sepolia
RPC URL: https://sepolia.unichain.org
Chain ID: 1301
Currency Symbol: ETH
Block Explorer: https://sepolia.uniscan.xyz
```

## 🔗 Useful Links

- **Unichain Docs**: https://docs.unichain.org
- **Unichain Sepolia Explorer**: https://sepolia.uniscan.xyz
- **Faucet**: https://www.datawallet.com/crypto/get-unichain-testnet-tokens
- **Bridge**: https://brid.gg (Ethereum Sepolia → Unichain Sepolia)

## ✅ Migration Checklist

- [x] Network configuration updated
- [x] Wagmi configuration updated
- [x] Contract addresses configured
- [x] Frontend components updated
- [x] Network validation updated
- [x] Block explorer links updated
- [x] Debug information updated
- [x] Wallet funded with testnet ETH
- [x] Contract deployed to Unichain Sepolia
- [x] Contract address updated with real deployment
- [ ] Vault initialized
- [ ] End-to-end testing completed

## 🎉 Result

The frontend now supports **Unichain Sepolia** as the primary network with automatic network switching and validation. Users will be prompted to switch to Chain ID 1301 when accessing the application.

---

*Migration completed on: $(date)*
*Status: Frontend ready, contract deployment pending funding*
