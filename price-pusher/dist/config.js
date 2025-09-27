"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.PRICE_FEED_SYMBOLS = void 0;
exports.loadConfig = loadConfig;
const dotenv = __importStar(require("dotenv"));
dotenv.config();
exports.PRICE_FEED_SYMBOLS = {
    '0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace': 'ETH/USD',
    '0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a': 'USDC/USD',
    '0xe62df6c8b4a85fe1a67db44dc12de5db330f7ac66b72dc658afedf0f4a415b43': 'WBTC/USD',
};
function parseEnvArray(envVar, defaultValue = []) {
    if (!envVar)
        return defaultValue;
    try {
        return JSON.parse(envVar);
    }
    catch (error) {
        console.error(`Failed to parse ${envVar} as JSON array:`, error);
        return defaultValue;
    }
}
function validateConfig(config) {
    const required = [
        'rpcUrl',
        'privateKey',
        'pythContract',
        'hermesUrl'
    ];
    for (const field of required) {
        if (!config[field]) {
            throw new Error(`Missing required configuration: ${field}`);
        }
    }
    if (config.priceIds.length === 0) {
        throw new Error('At least one price feed ID must be configured');
    }
    if (config.intervalMs < 60000) {
        throw new Error('Update interval must be at least 60 seconds');
    }
    if (!config.privateKey.startsWith('0x') && config.privateKey.length !== 64) {
        if (!config.privateKey.startsWith('0x')) {
            config.privateKey = '0x' + config.privateKey;
        }
    }
}
function loadConfig() {
    const config = {
        rpcUrl: process.env.RPC_URL || 'https://sepolia.base.org',
        privateKey: process.env.PRIVATE_KEY || '',
        pythContract: process.env.PYTH_CONTRACT || '0xA2aa501b19aff244D90cc15a4Cf739D2725B5729',
        hermesUrl: process.env.HERMES_URL || 'https://hermes.pyth.network',
        priceIds: parseEnvArray(process.env.PRICE_IDS, [
            '0xff61491a931112ddf1bd8147cd1b641375f79f5825126d665480874634fd0ace', // ETH/USD
            '0xeaa020c61cc479712813461ce153894a96a6c00b21ed0cfc2798d1f9a9e9c94a' // USDC/USD
        ]),
        intervalMs: parseInt(process.env.INTERVAL_MS || '300000'),
        maxFeePerGasGwei: parseFloat(process.env.MAX_FEE_PER_GAS_GWEI || '2'),
        maxPriorityFeePerGasGwei: parseFloat(process.env.MAX_PRIORITY_FEE_PER_GAS_GWEI || '1'),
        gasLimit: parseInt(process.env.GAS_LIMIT || '200000'),
        logLevel: process.env.LOG_LEVEL || 'info'
    };
    validateConfig(config);
    return config;
}
