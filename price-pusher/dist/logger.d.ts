export declare class Logger {
    private level;
    constructor(level?: 'info' | 'debug' | 'error');
    private shouldLog;
    private formatMessage;
    info(message: string, data?: any): void;
    debug(message: string, data?: any): void;
    error(message: string, data?: any): void;
    success(message: string, data?: any): void;
    warn(message: string, data?: any): void;
}
