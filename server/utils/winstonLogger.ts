/**
 * Winston Enterprise Logger
 * Advanced structured logging with rotation, levels, and metadata
 */

import winston from 'winston';
import DailyRotateFile from 'winston-daily-rotate-file';
import path from 'path';

// ============================================================================
// CONFIGURATION
// ============================================================================

const logsDir = path.join(__dirname, '../../logs');
const isDevelopment = process.env.NODE_ENV !== 'production';

// ============================================================================
// FORMATS
// ============================================================================

const consoleFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.colorize({ all: true }),
  winston.format.printf((info) => {
    const { timestamp, level, message, module, ...meta } = info;
    let log = `${timestamp} [${level}]${module ? ` [${module}]` : ''}: ${message}`;

    if (Object.keys(meta).length > 0 && meta.error) {
      log += `\n  Error: ${meta.error.message}`;
      if (meta.error.stack) log += `\n  Stack: ${meta.error.stack}`;
    } else if (Object.keys(meta).length > 0) {
      log += ` ${JSON.stringify(meta)}`;
    }

    return log;
  })
);

const fileFormat = winston.format.combine(
  winston.format.timestamp(),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

// ============================================================================
// TRANSPORTS
// ============================================================================

const transports: winston.transport[] = [
  // Console (always enabled in development)
  new winston.transports.Console({
    format: consoleFormat,
    level: isDevelopment ? 'debug' : 'info',
  }),
];

// File transports (production or when explicitly enabled)
if (!isDevelopment || process.env.ENABLE_FILE_LOGGING === 'true') {
  transports.push(
    // All logs
    new DailyRotateFile({
      filename: path.join(logsDir, 'app-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      maxSize: '20m',
      maxFiles: '14d',
      format: fileFormat,
    }),

    // Error logs only
    new DailyRotateFile({
      filename: path.join(logsDir, 'error-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      maxSize: '20m',
      maxFiles: '30d',
      format: fileFormat,
      level: 'error',
    }),

    // HTTP logs
    new DailyRotateFile({
      filename: path.join(logsDir, 'http-%DATE%.log'),
      datePattern: 'YYYY-MM-DD',
      maxSize: '20m',
      maxFiles: '7d',
      format: fileFormat,
      level: 'http',
    })
  );
}

// ============================================================================
// LOGGER INSTANCE
// ============================================================================

export const winstonLogger = winston.createLogger({
  levels: {
    error: 0,
    warn: 1,
    info: 2,
    http: 3,
    debug: 4,
  },
  transports,
  exitOnError: false,
});

// ============================================================================
// CONVENIENCE FUNCTIONS
// ============================================================================

export function logRequest(method: string, path: string, statusCode: number, duration: number, meta?: any) {
  const level = statusCode >= 500 ? 'error' : statusCode >= 400 ? 'warn' : 'http';
  winstonLogger.log(level, `${method} ${path} ${statusCode} - ${duration}ms`, {
    method,
    path,
    statusCode,
    duration,
    ...meta,
  });
}

export function logError(message: string, error: Error, meta?: any) {
  winstonLogger.error(message, {
    error: {
      name: error.name,
      message: error.message,
      stack: error.stack,
    },
    ...meta,
  });
}

export function logModuleStart(module: string) {
  winstonLogger.info(`✅ ${module} initialized`, { module, event: 'module_start' });
}

export function logModuleError(module: string, error: Error) {
  winstonLogger.error(`❌ ${module} failed`, {
    module,
    event: 'module_error',
    error: {
      name: error.name,
      message: error.message,
      stack: error.stack,
    },
  });
}

export default winstonLogger;
