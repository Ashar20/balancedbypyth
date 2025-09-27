"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.HermesClient = void 0;
const node_fetch_1 = __importDefault(require("node-fetch"));
const config_1 = require("./config");
class HermesClient {
    hermesUrl;
    logger;
    constructor(hermesUrl, logger) {
        this.hermesUrl = hermesUrl;
        this.logger = logger;
    }
    async fetchPriceUpdates(priceIds) {
        try {
            this.logger.debug('Fetching price updates from Hermes', { priceIds });
            const url = `${this.hermesUrl}/v2/updates/price/latest`;
            const params = new URLSearchParams();
            priceIds.forEach(id => params.append('ids[]', id));
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 10000);
            const response = await (0, node_fetch_1.default)(`${url}?${params}`, {
                method: 'GET',
                signal: controller.signal,
                headers: {
                    'Content-Type': 'application/json',
                    'User-Agent': 'Pyth-Price-Pusher/1.0.0'
                }
            });
            clearTimeout(timeoutId);
            if (!response.ok) {
                throw new Error(`Hermes API error: ${response.status} ${response.statusText}`);
            }
            const data = await response.json();
            if (!data.binary || !data.binary.data || data.binary.data.length === 0) {
                throw new Error('No price update data received from Hermes');
            }
            // Convert hex strings to proper format
            const updateData = data.binary.data.map(update => update.startsWith('0x') ? update : `0x${update}`);
            // Extract price information for logging
            const priceInfo = [];
            if (data.parsed) {
                for (const feed of data.parsed) {
                    const symbol = config_1.PRICE_FEED_SYMBOLS[feed.id] || `Unknown (${feed.id.slice(0, 8)}...)`;
                    const price = parseInt(feed.price.price) * Math.pow(10, feed.price.expo);
                    const confidence = parseInt(feed.price.conf) * Math.pow(10, feed.price.expo);
                    priceInfo.push({
                        symbol,
                        price,
                        confidence,
                        publishTime: feed.price.publish_time,
                        feedId: feed.id
                    });
                }
            }
            this.logger.debug('Successfully fetched price updates', {
                updateCount: updateData.length,
                priceInfo: priceInfo.map(p => ({ symbol: p.symbol, price: p.price }))
            });
            return { updateData, priceInfo };
        }
        catch (error) {
            this.logger.error('Failed to fetch price updates from Hermes', {
                error: error instanceof Error ? error.message : String(error),
                hermesUrl: this.hermesUrl
            });
            throw error;
        }
    }
    async testConnection() {
        try {
            this.logger.info('Testing Hermes connection...');
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 5000);
            const response = await (0, node_fetch_1.default)(`${this.hermesUrl}/docs`, {
                method: 'GET',
                signal: controller.signal
            });
            clearTimeout(timeoutId);
            const isConnected = response.ok;
            if (isConnected) {
                this.logger.success('✅ Hermes connection test successful');
            }
            else {
                this.logger.error('❌ Hermes connection test failed', {
                    status: response.status,
                    statusText: response.statusText
                });
            }
            return isConnected;
        }
        catch (error) {
            this.logger.error('❌ Hermes connection test failed', {
                error: error instanceof Error ? error.message : String(error)
            });
            return false;
        }
    }
}
exports.HermesClient = HermesClient;
