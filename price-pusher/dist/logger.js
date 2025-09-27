"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.Logger = void 0;
class Logger {
    level;
    constructor(level = 'info') {
        this.level = level;
    }
    shouldLog(messageLevel) {
        const levels = { debug: 0, info: 1, error: 2 };
        return levels[messageLevel] >= levels[this.level];
    }
    formatMessage(level, message, data) {
        const timestamp = new Date().toISOString();
        const prefix = `[${timestamp}] [${level.toUpperCase()}]`;
        if (data) {
            return `${prefix} ${message} ${JSON.stringify(data, null, 2)}`;
        }
        return `${prefix} ${message}`;
    }
    info(message, data) {
        if (this.shouldLog('info')) {
            console.log(this.formatMessage('info', message, data));
        }
    }
    debug(message, data) {
        if (this.shouldLog('debug')) {
            console.log(this.formatMessage('debug', message, data));
        }
    }
    error(message, data) {
        if (this.shouldLog('error')) {
            console.error(this.formatMessage('error', message, data));
        }
    }
    success(message, data) {
        if (this.shouldLog('info')) {
            console.log(`\x1b[32m${this.formatMessage('success', message, data)}\x1b[0m`);
        }
    }
    warn(message, data) {
        if (this.shouldLog('info')) {
            console.warn(`\x1b[33m${this.formatMessage('warn', message, data)}\x1b[0m`);
        }
    }
}
exports.Logger = Logger;
