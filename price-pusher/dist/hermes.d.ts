import { PriceInfo } from './types';
import { Logger } from './logger';
export declare class HermesClient {
    private hermesUrl;
    private logger;
    constructor(hermesUrl: string, logger: Logger);
    fetchPriceUpdates(priceIds: string[]): Promise<{
        updateData: string[];
        priceInfo: PriceInfo[];
    }>;
    testConnection(): Promise<boolean>;
}
