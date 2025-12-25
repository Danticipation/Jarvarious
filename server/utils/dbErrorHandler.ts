import { Response } from 'express';

/**
 * Database Error Handler Utility
 * Provides consistent error handling across all database operations
 */

export enum DatabaseErrorType {
  CONNECTION_ERROR = 'CONNECTION_ERROR',
  QUERY_ERROR = 'QUERY_ERROR',
  CONSTRAINT_VIOLATION = 'CONSTRAINT_VIOLATION',
  NOT_FOUND = 'NOT_FOUND',
  TIMEOUT = 'TIMEOUT',
  DUPLICATE_KEY = 'DUPLICATE_KEY',
  FOREIGN_KEY_VIOLATION = 'FOREIGN_KEY_VIOLATION',
  UNKNOWN = 'UNKNOWN',
}

export interface DatabaseError {
  type: DatabaseErrorType;
  message: string;
  originalError?: any;
  query?: string;
  retryable: boolean;
}

/**
 * Classify database errors for proper handling
 */
export function classifyDatabaseError(error: any): DatabaseError {
  const errorMessage = error?.message || String(error);
  const errorCode = error?.code || error?.errno;

  // PostgreSQL error codes
  if (errorCode === '23505' || errorMessage.includes('duplicate key')) {
    return {
      type: DatabaseErrorType.DUPLICATE_KEY,
      message: 'A record with this information already exists',
      originalError: error,
      retryable: false,
    };
  }

  if (errorCode === '23503' || errorMessage.includes('foreign key')) {
    return {
      type: DatabaseErrorType.FOREIGN_KEY_VIOLATION,
      message: 'Referenced record does not exist',
      originalError: error,
      retryable: false,
    };
  }

  if (errorCode === '23502' || errorMessage.includes('not null')) {
    return {
      type: DatabaseErrorType.CONSTRAINT_VIOLATION,
      message: 'Required field is missing',
      originalError: error,
      retryable: false,
    };
  }

  if (errorMessage.includes('ECONNREFUSED') || errorMessage.includes('ENOTFOUND')) {
    return {
      type: DatabaseErrorType.CONNECTION_ERROR,
      message: 'Database connection failed',
      originalError: error,
      retryable: true,
    };
  }

  if (errorMessage.includes('timeout') || errorMessage.includes('ETIMEDOUT')) {
    return {
      type: DatabaseErrorType.TIMEOUT,
      message: 'Database query timed out',
      originalError: error,
      retryable: true,
    };
  }

  if (errorMessage.includes('syntax error') || errorMessage.includes('column')) {
    return {
      type: DatabaseErrorType.QUERY_ERROR,
      message: 'Database query error',
      originalError: error,
      retryable: false,
    };
  }

  return {
    type: DatabaseErrorType.UNKNOWN,
    message: 'An unexpected database error occurred',
    originalError: error,
    retryable: false,
  };
}

/**
 * Handle database errors and send appropriate HTTP response
 */
export function handleDatabaseError(error: any, res: Response, context?: string): void {
  const dbError = classifyDatabaseError(error);

  // Log the error for monitoring
  console.error(`Database error${context ? ` in ${context}` : ''}:`, {
    type: dbError.type,
    message: dbError.message,
    retryable: dbError.retryable,
    stack: dbError.originalError?.stack,
  });

  // Send appropriate HTTP response
  switch (dbError.type) {
    case DatabaseErrorType.NOT_FOUND:
      res.status(404).json({
        success: false,
        error: dbError.message,
        code: 'NOT_FOUND',
      });
      break;

    case DatabaseErrorType.DUPLICATE_KEY:
      res.status(409).json({
        success: false,
        error: dbError.message,
        code: 'DUPLICATE_ENTRY',
      });
      break;

    case DatabaseErrorType.FOREIGN_KEY_VIOLATION:
    case DatabaseErrorType.CONSTRAINT_VIOLATION:
      res.status(400).json({
        success: false,
        error: dbError.message,
        code: 'VALIDATION_ERROR',
      });
      break;

    case DatabaseErrorType.CONNECTION_ERROR:
    case DatabaseErrorType.TIMEOUT:
      res.status(503).json({
        success: false,
        error: 'Database service temporarily unavailable',
        code: 'SERVICE_UNAVAILABLE',
        retryable: true,
      });
      break;

    case DatabaseErrorType.QUERY_ERROR:
    case DatabaseErrorType.UNKNOWN:
    default:
      res.status(500).json({
        success: false,
        error: 'An internal error occurred',
        code: 'INTERNAL_ERROR',
      });
      break;
  }
}

/**
 * Retry wrapper for database operations
 * Automatically retries transient failures
 */
export async function withRetry<T>(
  operation: () => Promise<T>,
  maxRetries: number = 3,
  delayMs: number = 1000,
  context?: string
): Promise<T> {
  let lastError: any;

  for (let attempt = 1; attempt <= maxRetries; attempt++) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      const dbError = classifyDatabaseError(error);

      // Only retry if error is retryable
      if (!dbError.retryable || attempt === maxRetries) {
        throw error;
      }

      // Log retry attempt
      console.warn(
        `Database operation failed${context ? ` (${context})` : ''}, attempt ${attempt}/${maxRetries}. Retrying in ${delayMs}ms...`
      );

      // Wait before retrying (exponential backoff)
      await new Promise(resolve => setTimeout(resolve, delayMs * attempt));
    }
  }

  throw lastError;
}

/**
 * Wrap database operation with comprehensive error handling
 */
export async function safeDbOperation<T>(
  operation: () => Promise<T>,
  errorMessage: string = 'Database operation failed'
): Promise<{ success: true; data: T } | { success: false; error: string }> {
  try {
    const result = await operation();
    return { success: true, data: result };
  } catch (error) {
    const dbError = classifyDatabaseError(error);
    console.error(`${errorMessage}:`, dbError);
    return { success: false, error: dbError.message };
  }
}

/**
 * Transaction wrapper with automatic rollback on error
 */
export async function withTransaction<T>(
  db: any,
  operation: (tx: any) => Promise<T>
): Promise<T> {
  try {
    return await db.transaction(async (tx: any) => {
      return await operation(tx);
    });
  } catch (error) {
    console.error('Transaction failed, rolling back:', error);
    throw error;
  }
}
