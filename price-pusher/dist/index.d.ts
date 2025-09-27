#!/usr/bin/env node
declare class PythPricePusher {
    private config;
    private logger;
    private hermesClient;
    private pythUpdater;
    private isRunning;
    private updateCount;
    private successCount;
    private errorCount;
    private startTime;
    constructor();
    start(): Promise<void>;
    private updatePrices;
    private shutdown;
}
export { PythPricePusher };
