/**
 * LegalFlow - Production-Ready Logger
 *
 * Environment-aware logging utility that:
 * - Disables console.log in production
 * - Preserves console.error for critical issues
 * - Formats messages consistently
 * - Supports log levels
 * - Can integrate with error tracking services (Sentry, LogRocket)
 */

type LogLevel = 'debug' | 'info' | 'warn' | 'error';

interface LoggerConfig {
  enabled: boolean;
  level: LogLevel;
  prefix: string;
  enableProductionErrors: boolean;
}

class LegalLogger {
  private config: LoggerConfig;
  private readonly isProduction: boolean;

  constructor() {
    this.isProduction = import.meta.env.PROD;
    this.config = {
      enabled: !this.isProduction,
      level: this.isProduction ? 'error' : 'debug',
      prefix: '[LegalFlow]',
      enableProductionErrors: true,
    };
  }

  private shouldLog(level: LogLevel): boolean {
    if (!this.config.enabled && level !== 'error') {
      return false;
    }

    if (level === 'error' && this.config.enableProductionErrors) {
      return true;
    }

    const levels: LogLevel[] = ['debug', 'info', 'warn', 'error'];
    const currentLevelIndex = levels.indexOf(this.config.level);
    const requestedLevelIndex = levels.indexOf(level);

    return requestedLevelIndex >= currentLevelIndex;
  }

  private formatMessage(level: LogLevel, module: string, message: string): string {
    const timestamp = new Date().toISOString();
    return `${this.config.prefix} [${timestamp}] [${level.toUpperCase()}] [${module}] ${message}`;
  }

  debug(module: string, message: string, data?: any): void {
    if (!this.shouldLog('debug')) return;
    console.log(this.formatMessage('debug', module, message), data || '');
  }

  info(module: string, message: string, data?: any): void {
    if (!this.shouldLog('info')) return;
    console.info(this.formatMessage('info', module, message), data || '');
  }

  warn(module: string, message: string, data?: any): void {
    if (!this.shouldLog('warn')) return;
    console.warn(this.formatMessage('warn', module, message), data || '');
  }

  error(module: string, message: string, error?: Error | any): void {
    if (!this.shouldLog('error')) return;

    const formattedMessage = this.formatMessage('error', module, message);
    console.error(formattedMessage, error || '');

    // TODO: Send to error tracking service (Sentry, LogRocket, etc.)
    // if (this.isProduction && error) {
    //   this.sendToErrorTracking(module, message, error);
    // }
  }

  /**
   * Group multiple log statements together
   */
  group(label: string, fn: () => void): void {
    if (!this.config.enabled && !this.isProduction) return;
    console.group(`${this.config.prefix} ${label}`);
    fn();
    console.groupEnd();
  }

  /**
   * Log a table (useful for debugging arrays of objects)
   */
  table(module: string, data: any[]): void {
    if (!this.shouldLog('debug')) return;
    console.log(this.formatMessage('debug', module, 'Table data:'));
    console.table(data);
  }

  /**
   * Performance measurement
   */
  time(label: string): void {
    if (!this.config.enabled) return;
    console.time(`${this.config.prefix} ${label}`);
  }

  timeEnd(label: string): void {
    if (!this.config.enabled) return;
    console.timeEnd(`${this.config.prefix} ${label}`);
  }

  /**
   * Configure logger (useful for testing)
   */
  configure(config: Partial<LoggerConfig>): void {
    this.config = { ...this.config, ...config };
  }
}

// Export singleton instance
export const logger = new LegalLogger();

// Export type for external use
export type { LogLevel, LoggerConfig };
