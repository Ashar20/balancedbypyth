# Pyth Price Pusher Bot 🚀

An automated price feed updater for Base Sepolia that fetches signed price updates from Hermes and submits them to the Pyth Oracle contract every 5 minutes.

## Features ✨

- 🔄 **Automated Updates**: Runs every 5 minutes (configurable)
- 🌐 **Multi-Feed Support**: ETH/USD, USDC/USD, WBTC/USD
- ⛽ **Gas Efficient**: Batched updates with EIP-1559 support
- 🛡️ **Robust**: Built-in retry logic and error handling
- 📊 **Monitoring**: Detailed logging and statistics
- 🧪 **Testing**: Comprehensive test suite

## Quick Start 🏃‍♂️

### 1. Install Dependencies

```bash
cd price-pusher
npm install
```

### 2. Configure Environment

```bash
# Copy the example environment file
cp env.example .env

# Edit .env with your settings
nano .env
```

**Required Configuration:**
```bash
# Your Base Sepolia wallet private key (with ETH for gas)
PRIVATE_KEY=your_private_key_here

# Optional: Customize other settings
INTERVAL_MS=300000  # 5 minutes
MAX_FEE_PER_GAS_GWEI=2
```

### 3. Fund Your Wallet

Your wallet needs Base Sepolia ETH for gas fees:
- **Faucet**: https://www.coinbase.com/faucets/base-ethereum-sepolia-faucet
- **Bridge**: https://bridge.base.org/
- **Minimum**: ~0.01 ETH recommended

### 4. Test Configuration

```bash
# Run tests to verify everything is working
npm run test
```

### 5. Start the Bot

```bash
# Production mode
npm start

# Development mode (with auto-reload)
npm run dev
```

## Configuration Options ⚙️

| Variable | Default | Description |
|----------|---------|-------------|
| `RPC_URL` | `https://sepolia.base.org` | Base Sepolia RPC endpoint |
| `PRIVATE_KEY` | *required* | Wallet private key (with 0x prefix) |
| `PYTH_CONTRACT` | `0xA2aa501b19aff244D90cc15a4Cf739D2725B5729` | Pyth Oracle on Base Sepolia |
| `HERMES_URL` | `https://hermes.pyth.network` | Hermes API endpoint |
| `PRICE_IDS` | `[ETH/USD, USDC/USD]` | Price feed IDs to update |
| `INTERVAL_MS` | `300000` | Update interval (5 minutes) |
| `MAX_FEE_PER_GAS_GWEI` | `2` | Maximum gas fee (gwei) |
| `MAX_PRIORITY_FEE_PER_GAS_GWEI` | `1` | Priority fee (gwei) |
| `GAS_LIMIT` | `200000` | Gas limit per transaction |
| `LOG_LEVEL` | `info` | Logging level (debug/info/error) |

## Price Feeds 💰

The bot supports these price feeds by default:

| Symbol | Feed ID | Description |
|--------|---------|-------------|
| **ETH/USD** | `0xff61491a...` | Ethereum price |
| **USDC/USD** | `0xeaa020c6...` | USD Coin price |
| **WBTC/USD** | `0xe62df6c8...` | Wrapped Bitcoin price |

## Monitoring 📊

The bot provides comprehensive logging:

```bash
[2024-01-15T10:30:00.000Z] [INFO] 🚀 Price Update #42 Starting...
[2024-01-15T10:30:01.234Z] [INFO] 💰 ETH/USD: $2,345.67 ±$1.23
[2024-01-15T10:30:01.234Z] [INFO] 💰 USDC/USD: $1.000123 ±$0.000456
[2024-01-15T10:30:02.345Z] [SUCCESS] ✅ Price feeds updated successfully!
[2024-01-15T10:30:02.345Z] [INFO] TX Hash: 0xabc123...
[2024-01-15T10:30:02.345Z] [INFO] Gas Used: 87,543
[2024-01-15T10:30:02.345Z] [INFO] 📊 Statistics: 42 updates, 100% success rate
```

## Troubleshooting 🔧

### Common Issues

**❌ "Insufficient balance" Error**
```bash
# Check wallet balance
npm run test

# Fund wallet with Base Sepolia ETH
# Visit: https://www.coinbase.com/faucets/base-ethereum-sepolia-faucet
```

**❌ "Hermes API error" Error**
```bash
# Check internet connection and Hermes status
curl -s https://hermes.pyth.network/docs

# Try reducing update frequency
INTERVAL_MS=600000  # 10 minutes
```

**❌ "Transaction failed" Error**
```bash
# Increase gas limit
GAS_LIMIT=250000

# Increase max fee
MAX_FEE_PER_GAS_GWEI=3
```

### Debug Mode

Enable detailed logging:

```bash
LOG_LEVEL=debug npm run dev
```

## Architecture 🏗️

```
price-pusher/
├── src/
│   ├── index.ts      # Main bot entry point
│   ├── config.ts     # Configuration loader
│   ├── hermes.ts     # Hermes API client
│   ├── pyth.ts       # Pyth contract updater
│   ├── logger.ts     # Logging utilities
│   ├── types.ts      # TypeScript types
│   └── test.ts       # Test suite
├── package.json      # Dependencies
├── tsconfig.json     # TypeScript config
└── README.md         # This file
```

## Integration with Vault 🏦

This price pusher keeps the Pyth Oracle updated for your vault project:

1. **Vault Contract**: Reads prices from Pyth Oracle
2. **Price Pusher**: Keeps Oracle updated every 5 minutes
3. **Frontend**: Gets accurate, fresh prices for user transactions

## Production Deployment 🚀

### Using PM2 (Recommended)

```bash
# Install PM2
npm install -g pm2

# Start bot with PM2
pm2 start npm --name "pyth-pusher" -- start

# Monitor
pm2 logs pyth-pusher
pm2 status

# Auto-restart on server reboot
pm2 startup
pm2 save
```

### Using Docker

```bash
# Build image
docker build -t pyth-pusher .

# Run container
docker run -d \
  --name pyth-pusher \
  --env-file .env \
  --restart unless-stopped \
  pyth-pusher
```

### Using systemd

```bash
# Create service file
sudo nano /etc/systemd/system/pyth-pusher.service

# Enable and start
sudo systemctl enable pyth-pusher
sudo systemctl start pyth-pusher
```

## Cost Analysis 💸

**Gas Costs (Base Sepolia):**
- Update Transaction: ~100,000 gas
- At 2 gwei: ~0.0002 ETH per update
- Daily Cost: ~0.0096 ETH (144 updates/day)
- Monthly Cost: ~0.288 ETH

**Funding Recommendations:**
- **Development**: 0.01 ETH (few days)
- **Production**: 0.5 ETH (2+ months)

## Support 🆘

- **Issues**: Check logs with `LOG_LEVEL=debug`
- **Gas**: Fund wallet with Base Sepolia ETH
- **Network**: Verify Base Sepolia connectivity
- **Prices**: Check Hermes API status

## License 📄

MIT License - see LICENSE file for details.

---

**🎉 Happy Price Pushing!** Your vault now has automated, accurate price feeds! 🚀
