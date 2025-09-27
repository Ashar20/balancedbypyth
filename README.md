# Pyth Price Demo

A working demo that extends the official Pyth price pusher with a 5-minute scheduler and a minimal Next.js UI showing ETH, USDC, and POL prices with the last push time.

## Features

- **5-minute scheduler**: Automatically pushes prices to the blockchain every 5 minutes
- **Real-time UI**: Next.js 14 app displaying current oracle prices
- **Status endpoint**: REST API showing last push time and pushed price IDs
- **Auto-refresh**: UI updates every 10 seconds
- **Production ready**: Uses testnet configurations for real blockchain interactions

## Architecture

```
pyth-price-demo/
├── apps/
│   ├── price_pusher/     # Extended Pyth price pusher with scheduler
│   └── web/              # Next.js 14 UI for displaying prices
├── package.json          # Root workspace configuration
└── README.md
```

## Prerequisites

- Node.js 18+ and pnpm
- Unichain Sepolia testnet RPC endpoint
- Private key for a funded wallet
- Pyth contract address on Unichain Sepolia testnet

## Compatible Wallets

For Unichain Sepolia testnet with Pyth Network support, the following wallets are recommended:

### **Recommended Wallets:**

1. **Uniswap Wallet** (Best for Unichain)
   - Native support for Unichain Sepolia testnet
   - Built-in testnet mode
   - Download: [Chrome Extension](https://chrome.google.com/webstore/detail/uniswap-wallet) | [iOS](https://apps.apple.com/app/uniswap-wallet) | [Android](https://play.google.com/store/apps/details?id=com.uniswap.mobile)

2. **Rainbow Wallet**
   - Supports Unichain Mainnet and Sepolia testnet
   - User-friendly interface
   - Download: [iOS](https://apps.apple.com/app/rainbow-wallet) | [Android](https://play.google.com/store/apps/details?id=me.rainbow)

3. **MetaMask** (Manual configuration required)
   - Add Unichain Sepolia testnet manually
   - Network details:
     - **Network Name**: Unichain Sepolia
     - **RPC URL**: `https://sepolia.unichain.org`
     - **Chain ID**: 1301
     - **Currency Symbol**: ETH
     - **Block Explorer**: `https://sepolia.uniscan.xyz/`

### **Hardware Wallets:**
- **Ledger Nano X/S Plus**: Compatible with Pyth Network tokens
- **Trezor Model T**: Supports Pyth tokens via compatible software

### **Getting Testnet Tokens:**
1. Visit [Unichain Sepolia Faucet](https://sepolia.uniscan.xyz/faucet)
2. Connect your wallet
3. Request testnet ETH for gas fees

## Installation

1. **Install dependencies**:
   ```bash
   pnpm install
   ```

2. **Configure the price pusher**:
   ```bash
   cd apps/price_pusher
   cp env.example .env
   ```
   
   Edit `.env` with your configuration:
   ```env
   RPC_URL=https://sepolia.unichain.org
   PRIVATE_KEY=0x1234567890abcdef1234567890abcdef1234567890abcdef1234567890abcdef
   PYTH_CONTRACT=0x8D254a21C1e4b4b4b4b4b4b4b4b4b4b4b4b4b4b4b
   HERMES_URL=https://hermes.pyth.network
   PUSH_INTERVAL_SEC=300
   PORT=4001
   ```

3. **Configure the web app**:
   ```bash
   cd apps/web
   cp env.example .env.local
   ```
   
   Edit `.env.local` with your configuration:
   ```env
   NEXT_PUBLIC_STATUS_URL=http://localhost:4001/status
   NEXT_PUBLIC_PYTH_HERMES_URL=https://hermes.pyth.network
   NEXT_PUBLIC_ETH_PRICE_ID=0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace
   NEXT_PUBLIC_USDC_PRICE_ID=0xe62df6c8b4a85fe1a67db44dc12de5db330f7ac66b72dc658afedf0f4a415b43
   NEXT_PUBLIC_POL_PRICE_ID=0xffd11c5a1cfd42f80afb2df4d9f264c15f956d68153335374ec10722edd70472
   ```

## Usage

### Development Mode

Start both services simultaneously:
```bash
pnpm dev
```

This will start:
- Price pusher scheduler on port 4001
- Next.js web app on port 3000

### Production Mode

Build and start both services:
```bash
pnpm build
pnpm start
```

### Individual Services

You can also run services individually:

**Price Pusher only**:
```bash
cd apps/price_pusher
pnpm dev
```

**Web app only**:
```bash
cd apps/web
pnpm dev
```

## API Endpoints

### Price Pusher Status API

- **GET /status**: Returns the last push time and pushed price IDs
  ```json
  {
    "lastPushAt": 1738002000,
    "pushedIds": ["ETH/USD", "USDC/USD", "POL/USD"]
  }
  ```

- **GET /health**: Health check endpoint
  ```json
  {
    "status": "healthy",
    "timestamp": 1738002000
  }
  ```

## Configuration Files

### Price Feeds (`apps/price_pusher/feeds.json`)

Defines the price feeds to monitor and push:
```json
[
  {
    "id": "0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace",
    "alias": "ETH/USD"
  },
  {
    "id": "0xe62df6c8b4a85fe1a67db44dc12de5db330f7ac66b72dc658afedf0f4a415b43",
    "alias": "USDC/USD"
  },
  {
    "id": "0xffd11c5a1cfd42f80afb2df4d9f264c15f956d68153335374ec10722edd70472",
    "alias": "POL/USD"
  }
]
```

## What the Demo Shows

1. **Real-time Price Data**: Current oracle prices from Pyth Network
2. **Confidence Intervals**: Price confidence for each token
3. **Last Update Times**: When each price was last updated
4. **Scheduler Status**: When prices were last pushed to the blockchain
5. **Auto-refresh**: UI updates every 10 seconds

## Network Configuration

This demo is configured for **Unichain Sepolia testnet** by default. To use other networks:

1. Update the `RPC_URL` in the price pusher configuration
2. Update the `PYTH_CONTRACT` address for your target network
3. Ensure your wallet has sufficient funds for gas fees

## Troubleshooting

### Common Issues

1. **"Invalid price id" errors**: Check that the price IDs in `feeds.json` are correct
2. **Connection errors**: Verify your RPC URL and network connectivity
3. **Gas estimation failures**: Ensure your wallet has sufficient ETH for gas
4. **CORS errors**: Make sure the status URL is accessible from the web app
5. **Unichain connection issues**: Verify your wallet is connected to Unichain Sepolia testnet (Chain ID: 1301)
6. **Testnet token issues**: Ensure you have testnet ETH from the Unichain faucet for gas fees

### Logs

The price pusher logs to stdout with structured JSON. Key log levels:
- `info`: Normal operation
- `warn`: Non-critical issues
- `error`: Critical errors requiring attention

## Development

### Project Structure

- `apps/price_pusher/src/scheduler.ts`: Main scheduler service
- `apps/price_pusher/src/dev.ts`: Development entry point
- `apps/web/src/app/page.tsx`: Main UI component
- `apps/web/src/app/layout.tsx`: App layout and metadata

### Adding New Price Feeds

1. Add the price ID to `apps/price_pusher/feeds.json`
2. Add the corresponding environment variable to `apps/web/env.example`
3. Update the `TOKENS` array in `apps/web/src/app/page.tsx`

### Customizing the Scheduler

Edit `apps/price_pusher/src/scheduler.ts` to modify:
- Push frequency
- Price update conditions
- Error handling
- Status reporting

## License

This project extends the official Pyth Network price pusher and follows the same Apache-2.0 license.

## Support

For issues related to:
- **Pyth Network**: Visit [pyth.network](https://pyth.network)
- **This demo**: Check the troubleshooting section above
- **Blockchain interactions**: Ensure your network configuration is correct
