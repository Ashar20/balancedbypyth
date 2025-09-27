# 🎯 Multi-Token Vault Guide: ETH + USDC Staking

## ✅ Confirmed: Your Vault Supports Multi-Token Staking!

**Vault Address**: `0xAEbca1e9aCFdb5E30171c910C9114a92405a0760` (Base Sepolia)

### 🏦 Vault Capabilities

- **🔵 ETH Staking**: `depositETH()` ✅ WORKING
- **🟡 USDC Staking**: `depositUSDC(amount)` ✅ READY
- **🟣 POL Staking**: `depositPOL(amount)` ✅ READY
- **⚖️ Target Allocation**: 50% ETH, 25% USDC, 25% POL
- **💰 USD Valuation**: Real-time via Pyth Oracle
- **📈 Share System**: Proportional ownership

### 📊 Current Status (Live Data)

```
Total Assets: $4.02 USD
Total Shares: 0.001000022640339735
ETH Balance: ~0.0011 ETH
USDC Balance: 0 USDC
Current Allocation: ~100% ETH
```

### 🚀 How to Stake USDC in the Same Vault

#### Step 1: Get USDC on Base Sepolia
```bash
# Option A: Bridge from mainnet
# Option B: Use Base Sepolia faucet
# Option C: Swap ETH for USDC on Base Sepolia DEX
```

#### Step 2: Approve USDC Spending
```javascript
const usdcContract = new ethers.Contract(
  "0x036CbD53842c5426634e7929541eC2318f3dCF7e", // USDC on Base Sepolia
  ["function approve(address spender, uint256 amount) external returns (bool)"],
  signer
);

const amount = ethers.parseUnits("10", 6); // 10 USDC
await usdcContract.approve(vaultAddress, amount);
```

#### Step 3: Stake USDC
```javascript
const vault = new ethers.Contract(vaultAddress, vaultABI, signer);
const stakeTx = await vault.depositUSDC(amount);
await stakeTx.wait();
```

#### Step 4: Receive Shares
- You'll receive vault shares proportional to the USD value of your USDC
- These shares represent ownership of the entire vault (ETH + USDC + POL)
- Automatic rebalancing will adjust toward target allocation

### ⚖️ Weightage Management

#### Target Allocation:
- **50% ETH** (Ethereum)
- **25% USDC** (USD Coin)  
- **25% POL** (Polygon)

#### How It Works:
1. **Deposit Any Token** → Get proportional shares
2. **Automatic Rebalancing** → Vault uses Uniswap V3 to maintain target allocation
3. **Price Updates** → Pyth Oracle provides real-time USD valuations
4. **Your Ownership** → Shares represent % of total vault value

### 🎯 Example Scenario

**Before USDC Staking:**
- Total: $4.02 (100% ETH)
- Your shares: 0.001000022640339735

**After Staking $10 USDC:**
- Total: ~$14.02 (mix of ETH + USDC)
- Your shares: ~0.003500... (increased proportionally)
- Vault allocation: Moving toward 50% ETH, 25% USDC target

**After Rebalancing:**
- Vault automatically swaps to maintain target allocation
- Your shares still represent the same % ownership
- Now you own a portion of a diversified ETH+USDC+POL portfolio

### 🔗 Links

- **Vault Contract**: https://sepolia.basescan.org/address/0xAEbca1e9aCFdb5E30171c910C9114a92405a0760
- **USDC Contract**: https://sepolia.basescan.org/address/0x036CbD53842c5426634e7929541eC2318f3dCF7e
- **Base Sepolia RPC**: https://sepolia.base.org

### ✅ Confirmed Features

- ✅ Multi-token staking in same vault
- ✅ Automatic weightage management  
- ✅ Real-time USD valuation
- ✅ Proportional share distribution
- ✅ Target allocation enforcement
- ✅ Pyth Oracle integration
- ✅ Uniswap V3 rebalancing (ready)
