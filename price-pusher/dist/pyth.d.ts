import { PythConfig, UpdateResult, PriceInfo } from './types';
import { Logger } from './logger';
export declare class PythUpdater {
    private provider;
    private wallet;
    private pythContract;
    private config;
    private logger;
    constructor(config: PythConfig, logger: Logger);
    updatePriceFeeds(updateData: string[], priceInfo: PriceInfo[]): Promise<UpdateResult>;
    testConnection(): Promise<boolean>;
    getWalletInfo(): Promise<{
        address: string;
        balance: string;
        chainId: bigint;
    }>;
}
