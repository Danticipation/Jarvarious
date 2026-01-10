/**
 * LegalFlow - Error Handling Utilities
 *
 * Type-safe error handling utilities for improved TypeScript strictness
 * Replaces `catch (err: any)` with proper type narrowing
 */

/**
 * Type guard to check if value is an Error object
 */
export function isError(value: unknown): value is Error {
  return value instanceof Error;
}

/**
 * Type guard to check if value has a message property
 */
export function hasMessage(value: unknown): value is { message: string } {
  return (
    typeof value === 'object' &&
    value !== null &&
    'message' in value &&
    typeof (value as any).message === 'string'
  );
}

/**
 * Extract error message from unknown error value
 * Safely handles Error objects, objects with message property, and other types
 */
export function getErrorMessage(error: unknown): string {
  if (isError(error)) {
    return error.message;
  }

  if (hasMessage(error)) {
    return error.message;
  }

  if (typeof error === 'string') {
    return error;
  }

  return 'An unknown error occurred';
}

/**
 * Extract error stack trace from unknown error value
 */
export function getErrorStack(error: unknown): string | undefined {
  if (isError(error)) {
    return error.stack;
  }

  return undefined;
}

/**
 * Create a structured error object from unknown error
 * Useful for consistent error handling and logging
 */
export interface StructuredError {
  message: string;
  stack?: string;
  name?: string;
  code?: string | number;
  originalError: unknown;
}

export function structureError(error: unknown): StructuredError {
  const structured: StructuredError = {
    message: getErrorMessage(error),
    stack: getErrorStack(error),
    originalError: error,
  };

  if (isError(error)) {
    structured.name = error.name;

    // Extract error code if present (common in API errors)
    if ('code' in error) {
      structured.code = (error as any).code;
    }
  }

  return structured;
}

/**
 * Format error for user display
 * Provides user-friendly messages while preserving technical details for logging
 */
export function formatErrorForUser(
  error: unknown,
  fallbackMessage = 'An unexpected error occurred'
): string {
  const message = getErrorMessage(error);

  // Return original message if it's user-friendly
  // Otherwise return the fallback
  if (message && !message.includes('undefined') && !message.includes('null')) {
    return message;
  }

  return fallbackMessage;
}

/**
 * Type-safe error handler for async functions
 * Usage: const [error, data] = await handle(asyncFunction())
 */
export async function handle<T>(
  promise: Promise<T>
): Promise<[StructuredError | null, T | null]> {
  try {
    const data = await promise;
    return [null, data];
  } catch (error) {
    return [structureError(error), null];
  }
}

/**
 * Create an error with additional context
 */
export function createError(
  message: string,
  options?: {
    cause?: unknown;
    code?: string | number;
    name?: string;
  }
): Error {
  const error = new Error(message);

  if (options?.name) {
    error.name = options.name;
  }

  if (options?.code) {
    (error as any).code = options.code;
  }

  if (options?.cause) {
    (error as any).cause = options.cause;
  }

  return error;
}

/**
 * Check if error is a specific type
 */
export function isErrorWithCode(
  error: unknown,
  code: string | number
): boolean {
  return (
    isError(error) &&
    'code' in error &&
    (error as any).code === code
  );
}

/**
 * Check if error is a network error
 */
export function isNetworkError(error: unknown): boolean {
  if (!isError(error)) return false;

  const message = error.message.toLowerCase();
  return (
    message.includes('network') ||
    message.includes('fetch') ||
    message.includes('connection') ||
    isErrorWithCode(error, 'ECONNREFUSED') ||
    isErrorWithCode(error, 'ETIMEDOUT') ||
    isErrorWithCode(error, 'ENOTFOUND')
  );
}

/**
 * Check if error is an HTTP error with specific status code
 */
export function isHttpError(
  error: unknown,
  statusCode?: number
): boolean {
  if (!hasMessage(error)) return false;

  const hasStatus = 'status' in error || 'statusCode' in error;
  if (!hasStatus) return false;

  if (statusCode === undefined) return true;

  const status = (error as any).status || (error as any).statusCode;
  return status === statusCode;
}

/**
 * Type guard for checking if error is AbortError (from fetch)
 */
export function isAbortError(error: unknown): boolean {
  return isError(error) && error.name === 'AbortError';
}

/**
 * Retry function with exponential backoff
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  options: {
    maxRetries?: number;
    initialDelay?: number;
    maxDelay?: number;
    backoffMultiplier?: number;
    shouldRetry?: (error: unknown) => boolean;
  } = {}
): Promise<T> {
  const {
    maxRetries = 3,
    initialDelay = 1000,
    maxDelay = 10000,
    backoffMultiplier = 2,
    shouldRetry = () => true,
  } = options;

  let lastError: unknown;
  let delay = initialDelay;

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error) {
      lastError = error;

      // Don't retry if it's the last attempt or if shouldRetry returns false
      if (attempt === maxRetries - 1 || !shouldRetry(error)) {
        throw error;
      }

      // Wait before retrying
      await new Promise(resolve => setTimeout(resolve, delay));

      // Exponential backoff with max delay
      delay = Math.min(delay * backoffMultiplier, maxDelay);
    }
  }

  throw lastError;
}
