# 🧪 Frontend Staking Test Guide

## 🎯 **Test the Complete Setup**

Your RebalancerVault is now deployed and initialized on **Unichain Sepolia**! Here's how to test it:

### 📋 **Prerequisites**
- ✅ Contract deployed: `0xCb2150bC4f98C9bB843307603CE06Dd4afD8C64c`
- ✅ Vault initialized with Pyth oracle
- ✅ Frontend running at: http://localhost:3000
- ✅ Wallet funded: `0xeb636Cf3a27AbF02D75Cd2FA253ac09af0FE1f90` (4.999+ ETH)

### 🔧 **Step 1: Setup MetaMask**

1. **Import your wallet** (if not already done):
   - Private Key: `086e8a760c31c7728e17ee5459687b7a6822720de7d0216ee1f18f9974a7793d`
   - Address: `0xeb636Cf3a27AbF02D75Cd2FA253ac09af0FE1f90`

2. **Add Unichain Sepolia Network**:
   - **Network Name**: Unichain Sepolia
   - **RPC URL**: https://sepolia.unichain.org
   - **Chain ID**: 1301
   - **Currency Symbol**: ETH
   - **Block Explorer**: https://sepolia.uniscan.xyz

### 🌐 **Step 2: Test the Frontend**

1. **Go to**: http://localhost:3000

2. **Connect your wallet** (`0xeb636Cf3a27AbF02D75Cd2FA253ac09af0FE1f90`)

3. **Switch to Unichain Sepolia** (Chain ID: 1301) if prompted

4. **Expected Frontend Behavior**:
   - ✅ Network validation should pass
   - ✅ Should show "✓ (Unichain Sepolia)" in debug info
   - ✅ Contract address should be `0xCb2150bC4f98C9bB843307603CE06Dd4afD8C64c`
   - ✅ Should show "Initialized: Yes"
   - ✅ Should show "Deposits Paused: No"
   - ✅ Should show stake button

### 💰 **Step 3: Test Staking**

1. **Click the "Stake" button**

2. **Select ETH** as the token

3. **Enter amount**: `0.001` (small test amount)

4. **Click "Stake"**

5. **Expected Results**:
   - ✅ Transaction should be submitted to MetaMask
   - ⚠️ **May fail** due to Pyth oracle requiring price updates
   - 🔗 Transaction will appear on: https://sepolia.uniscan.xyz

### 🔍 **Step 4: Debug Information**

Check the debug panel (development mode) for:
- **Chain ID**: 1301 ✓ (Unichain Sepolia)
- **Vault Address**: `0xCb2150bC4f98C9bB843307603CE06Dd4afD8C64c`
- **Initialized**: Yes
- **Deposits Paused**: No
- **Contract Exists**: Yes

### ⚠️ **Expected Issues & Solutions**

#### **Issue 1: Transaction Reverts**
- **Cause**: Pyth oracle needs price feed updates
- **Solution**: This is normal for Pyth - prices need to be pushed to the contract
- **Workaround**: Use mock prices or update Pyth feeds

#### **Issue 2: Wrong Network**
- **Cause**: MetaMask not on Unichain Sepolia
- **Solution**: Switch to Chain ID 1301

#### **Issue 3: Insufficient Gas**
- **Cause**: Not enough ETH for gas
- **Solution**: You have 4.999 ETH, should be sufficient

### 🎉 **Success Indicators**

**✅ Frontend Working Correctly If**:
1. Network validation passes
2. Contract information displays correctly
3. Debug info shows all green checkmarks
4. Stake button is visible and clickable
5. Transaction gets submitted to MetaMask

**✅ Contract Working Correctly If**:
1. Transaction gets confirmed on blockchain
2. Contract balance increases
3. User receives vault shares
4. Vault info updates

### 🔗 **Monitoring Links**

- **🌐 Frontend**: http://localhost:3000
- **📊 Vault Contract**: https://sepolia.uniscan.xyz/address/0xCb2150bC4f98C9bB843307603CE06Dd4afD8C64c
- **🔮 Pyth Oracle**: https://sepolia.uniscan.xyz/address/0x2880aB155794e7179c9eE2e38200202908C17B43
- **👤 Your Wallet**: https://sepolia.uniscan.xyz/address/0xeb636Cf3a27AbF02D75Cd2FA253ac09af0FE1f90

### 📝 **Test Results Template**

```
Frontend Test Results:
[ ] Connected to Unichain Sepolia (1301)
[ ] Contract address correct
[ ] Vault shows as initialized
[ ] Stake button visible
[ ] Transaction submitted
[ ] Transaction confirmed
[ ] Balance updated

Notes:
- 
```

### 🚀 **What We've Accomplished**

1. ✅ **Full Migration**: Base Sepolia → Unichain Sepolia
2. ✅ **Contract Deployed**: RebalancerVault on Unichain
3. ✅ **Vault Initialized**: With Pyth oracle and target weights
4. ✅ **Frontend Updated**: Network validation and UI
5. ✅ **Ready for Testing**: All components configured

The system is **ready for testing**! The only remaining issue is Pyth price feed updates, which is a common requirement for Pyth-based contracts.

---

**🎯 Go test it now at**: http://localhost:3000
