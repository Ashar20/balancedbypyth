export interface PythConfig {
    rpcUrl: string;
    privateKey: string;
    pythContract: string;
    hermesUrl: string;
    priceIds: string[];
    intervalMs: number;
    maxFeePerGasGwei: number;
    maxPriorityFeePerGasGwei: number;
    gasLimit: number;
    logLevel: 'info' | 'debug' | 'error';
}
export interface PriceFeedData {
    id: string;
    price: {
        price: string;
        conf: string;
        expo: number;
        publish_time: number;
    };
    ema_price: {
        price: string;
        conf: string;
        expo: number;
        publish_time: number;
    };
}
export interface HermesResponse {
    binary: {
        encoding: string;
        data: string[];
    };
    parsed?: PriceFeedData[];
}
export interface UpdateResult {
    success: boolean;
    txHash?: string;
    error?: string;
    gasUsed?: bigint;
    pricesUpdated: number;
    timestamp: number;
}
export interface PriceInfo {
    symbol: string;
    price: number;
    confidence: number;
    publishTime: number;
    feedId: string;
}
