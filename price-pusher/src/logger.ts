export class Logger {
  private level: 'info' | 'debug' | 'error';

  constructor(level: 'info' | 'debug' | 'error' = 'info') {
    this.level = level;
  }

  private shouldLog(messageLevel: 'info' | 'debug' | 'error'): boolean {
    const levels = { debug: 0, info: 1, error: 2 };
    return levels[messageLevel] >= levels[this.level];
  }

  private formatMessage(level: string, message: string, data?: any): string {
    const timestamp = new Date().toISOString();
    const prefix = `[${timestamp}] [${level.toUpperCase()}]`;
    
    if (data) {
      return `${prefix} ${message} ${JSON.stringify(data, null, 2)}`;
    }
    return `${prefix} ${message}`;
  }

  info(message: string, data?: any): void {
    if (this.shouldLog('info')) {
      console.log(this.formatMessage('info', message, data));
    }
  }

  debug(message: string, data?: any): void {
    if (this.shouldLog('debug')) {
      console.log(this.formatMessage('debug', message, data));
    }
  }

  error(message: string, data?: any): void {
    if (this.shouldLog('error')) {
      console.error(this.formatMessage('error', message, data));
    }
  }

  success(message: string, data?: any): void {
    if (this.shouldLog('info')) {
      console.log(`\x1b[32m${this.formatMessage('success', message, data)}\x1b[0m`);
    }
  }

  warn(message: string, data?: any): void {
    if (this.shouldLog('info')) {
      console.warn(`\x1b[33m${this.formatMessage('warn', message, data)}\x1b[0m`);
    }
  }
}
