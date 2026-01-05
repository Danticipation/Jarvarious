/**
 * LegalFlow - API Helper Utilities
 *
 * Shared utilities for consistent API responses, pagination, and error handling
 */

import { Request, Response, NextFunction } from 'express';

// ============================================================================
// TYPES
// ============================================================================

export interface PaginationParams {
  page?: number;
  limit?: number;
  offset?: number;
  cursor?: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface CursorPaginationMeta {
  limit: number;
  cursor?: string;
  nextCursor?: string;
  hasMore: boolean;
}

export interface APIResponse<T = any> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: any;
  };
  meta?: PaginationMeta | CursorPaginationMeta;
  timestamp: string;
}

export interface SortParams {
  sortBy?: string;
  sortOrder?: 'asc' | 'desc';
}

export interface FilterParams {
  [key: string]: any;
}

// ============================================================================
// RESPONSE HELPERS
// ============================================================================

/**
 * Send success response
 */
export function sendSuccess<T>(
  res: Response,
  data: T,
  meta?: PaginationMeta | CursorPaginationMeta,
  statusCode: number = 200
): void {
  const response: APIResponse<T> = {
    success: true,
    data,
    ...(meta && { meta }),
    timestamp: new Date().toISOString(),
  };

  res.status(statusCode).json(response);
}

/**
 * Send error response
 */
export function sendError(
  res: Response,
  message: string,
  code: string = 'INTERNAL_ERROR',
  statusCode: number = 500,
  details?: any
): void {
  const response: APIResponse = {
    success: false,
    error: {
      code,
      message,
      ...(details && { details }),
    },
    timestamp: new Date().toISOString(),
  };

  res.status(statusCode).json(response);
}

/**
 * Send validation error response
 */
export function sendValidationError(
  res: Response,
  errors: Array<{ field: string; message: string }>
): void {
  sendError(res, 'Validation failed', 'VALIDATION_ERROR', 400, { errors });
}

/**
 * Send not found error
 */
export function sendNotFound(res: Response, resource: string = 'Resource'): void {
  sendError(res, `${resource} not found`, 'NOT_FOUND', 404);
}

/**
 * Send unauthorized error
 */
export function sendUnauthorized(res: Response, message: string = 'Unauthorized'): void {
  sendError(res, message, 'UNAUTHORIZED', 401);
}

/**
 * Send forbidden error
 */
export function sendForbidden(res: Response, message: string = 'Forbidden'): void {
  sendError(res, message, 'FORBIDDEN', 403);
}

/**
 * Send conflict error
 */
export function sendConflict(res: Response, message: string): void {
  sendError(res, message, 'CONFLICT', 409);
}

/**
 * Send rate limit error
 */
export function sendRateLimitError(res: Response, retryAfter?: number): void {
  const response: APIResponse = {
    success: false,
    error: {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests, please try again later',
      ...(retryAfter && { details: { retryAfter } }),
    },
    timestamp: new Date().toISOString(),
  };

  res.status(429).json(response);
}

// ============================================================================
// PAGINATION HELPERS
// ============================================================================

/**
 * Parse pagination parameters from request
 */
export function parsePaginationParams(req: Request): PaginationParams {
  const page = req.query.page ? parseInt(req.query.page as string, 10) : 1;
  const limit = req.query.limit ? parseInt(req.query.limit as string, 10) : 20;
  const offset = (page - 1) * limit;
  const cursor = req.query.cursor as string | undefined;

  return {
    page: Math.max(1, page),
    limit: Math.min(100, Math.max(1, limit)), // Cap at 100 items per page
    offset,
    cursor,
  };
}

/**
 * Create pagination metadata for offset-based pagination
 */
export function createPaginationMeta(
  page: number,
  limit: number,
  total: number
): PaginationMeta {
  const totalPages = Math.ceil(total / limit);

  return {
    page,
    limit,
    total,
    totalPages,
    hasNext: page < totalPages,
    hasPrev: page > 1,
  };
}

/**
 * Create pagination metadata for cursor-based pagination
 */
export function createCursorPaginationMeta(
  items: any[],
  limit: number,
  cursorField: string = 'id'
): CursorPaginationMeta {
  const hasMore = items.length > limit;
  const data = hasMore ? items.slice(0, limit) : items;
  const nextCursor = hasMore && data.length > 0 ? data[data.length - 1][cursorField] : undefined;

  return {
    limit,
    nextCursor,
    hasMore,
  };
}

// ============================================================================
// SORT HELPERS
// ============================================================================

/**
 * Parse sort parameters from request
 */
export function parseSortParams(req: Request, defaultSortBy: string = 'createdAt'): SortParams {
  const sortBy = (req.query.sortBy as string) || defaultSortBy;
  const sortOrder = (req.query.sortOrder as 'asc' | 'desc') || 'desc';

  return {
    sortBy,
    sortOrder: sortOrder.toLowerCase() === 'asc' ? 'asc' : 'desc',
  };
}

/**
 * Validate sort field against allowed fields
 */
export function validateSortField(
  sortBy: string,
  allowedFields: string[]
): { valid: boolean; field?: string; error?: string } {
  if (!allowedFields.includes(sortBy)) {
    return {
      valid: false,
      error: `Invalid sort field. Allowed fields: ${allowedFields.join(', ')}`,
    };
  }

  return { valid: true, field: sortBy };
}

// ============================================================================
// FILTER HELPERS
// ============================================================================

/**
 * Parse filter parameters from request query
 */
export function parseFilterParams(req: Request, allowedFilters: string[]): FilterParams {
  const filters: FilterParams = {};

  for (const key of allowedFilters) {
    if (req.query[key] !== undefined) {
      filters[key] = req.query[key];
    }
  }

  return filters;
}

/**
 * Parse date range filter
 */
export function parseDateRange(
  req: Request,
  field: string = 'date'
): { startDate?: Date; endDate?: Date } | null {
  const startParam = req.query[`${field}From`] as string;
  const endParam = req.query[`${field}To`] as string;

  if (!startParam && !endParam) return null;

  const result: { startDate?: Date; endDate?: Date } = {};

  if (startParam) {
    const start = new Date(startParam);
    if (!isNaN(start.getTime())) {
      result.startDate = start;
    }
  }

  if (endParam) {
    const end = new Date(endParam);
    if (!isNaN(end.getTime())) {
      result.endDate = end;
    }
  }

  return Object.keys(result).length > 0 ? result : null;
}

/**
 * Parse search parameter
 */
export function parseSearchParam(req: Request, field: string = 'q'): string | null {
  const search = req.query[field] as string;
  return search ? search.trim() : null;
}

// ============================================================================
// ASYNC ERROR HANDLER
// ============================================================================

/**
 * Wrap async route handlers to catch errors
 */
export function asyncHandler(
  fn: (req: Request, res: Response, next: NextFunction) => Promise<any>
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

/**
 * Global error handler middleware
 */
export function errorHandler(
  err: Error,
  req: Request,
  res: Response,
  next: NextFunction
): void {
  console.error('[API Error]', err);

  // Check if error is a known type
  if ((err as any).statusCode) {
    sendError(
      res,
      err.message,
      (err as any).code || 'ERROR',
      (err as any).statusCode,
      (err as any).details
    );
    return;
  }

  // Default to 500
  sendError(res, 'An unexpected error occurred', 'INTERNAL_ERROR', 500);
}

// ============================================================================
// VALIDATION HELPERS
// ============================================================================

/**
 * Validate required fields in request body
 */
export function validateRequiredFields(
  body: any,
  requiredFields: string[]
): { valid: boolean; missing?: string[] } {
  const missing = requiredFields.filter(field => !body[field]);

  if (missing.length > 0) {
    return { valid: false, missing };
  }

  return { valid: true };
}

/**
 * Validate UUID format
 */
export function isValidUUID(uuid: string): boolean {
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
  return uuidRegex.test(uuid);
}

/**
 * Validate email format
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validate phone format (basic)
 */
export function isValidPhone(phone: string): boolean {
  const phoneRegex = /^[\d\s\-\(\)\+]{10,}$/;
  return phoneRegex.test(phone);
}

/**
 * Sanitize string input (remove dangerous characters)
 */
export function sanitizeString(input: string): string {
  return input
    .replace(/[<>]/g, '') // Remove angle brackets (XSS prevention)
    .trim();
}

// ============================================================================
// RATE LIMITING HELPERS
// ============================================================================

/**
 * Simple in-memory rate limiter
 */
class SimpleRateLimiter {
  private requests: Map<string, number[]> = new Map();

  check(key: string, limit: number, windowMs: number): { allowed: boolean; retryAfter?: number } {
    const now = Date.now();
    const windowStart = now - windowMs;

    // Get existing requests for this key
    let requests = this.requests.get(key) || [];

    // Filter out old requests outside the window
    requests = requests.filter(timestamp => timestamp > windowStart);

    if (requests.length >= limit) {
      const oldestRequest = requests[0];
      const retryAfter = Math.ceil((oldestRequest + windowMs - now) / 1000);
      return { allowed: false, retryAfter };
    }

    // Add current request
    requests.push(now);
    this.requests.set(key, requests);

    // Clean up old entries periodically
    if (Math.random() < 0.01) {
      this.cleanup(windowStart);
    }

    return { allowed: true };
  }

  private cleanup(before: number): void {
    for (const [key, requests] of this.requests.entries()) {
      const filtered = requests.filter(timestamp => timestamp > before);
      if (filtered.length === 0) {
        this.requests.delete(key);
      } else {
        this.requests.set(key, filtered);
      }
    }
  }

  reset(key: string): void {
    this.requests.delete(key);
  }
}

export const rateLimiter = new SimpleRateLimiter();

/**
 * Rate limit middleware factory
 */
export function createRateLimitMiddleware(
  limit: number = 100,
  windowMs: number = 15 * 60 * 1000 // 15 minutes
) {
  return (req: Request, res: Response, next: NextFunction) => {
    const key = req.ip || req.socket.remoteAddress || 'unknown';
    const result = rateLimiter.check(key, limit, windowMs);

    if (!result.allowed) {
      if (result.retryAfter) {
        res.setHeader('Retry-After', result.retryAfter.toString());
      }
      sendRateLimitError(res, result.retryAfter);
      return;
    }

    next();
  };
}

// ============================================================================
// REQUEST ID MIDDLEWARE
// ============================================================================

/**
 * Add request ID to all requests for tracing
 */
export function requestIdMiddleware(req: Request, res: Response, next: NextFunction): void {
  const requestId = req.headers['x-request-id'] as string || generateRequestId();
  (req as any).requestId = requestId;
  res.setHeader('X-Request-ID', requestId);
  next();
}

function generateRequestId(): string {
  return `req_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

// ============================================================================
// EXPORTS
// ============================================================================

export default {
  // Response helpers
  sendSuccess,
  sendError,
  sendValidationError,
  sendNotFound,
  sendUnauthorized,
  sendForbidden,
  sendConflict,
  sendRateLimitError,

  // Pagination
  parsePaginationParams,
  createPaginationMeta,
  createCursorPaginationMeta,

  // Sorting
  parseSortParams,
  validateSortField,

  // Filtering
  parseFilterParams,
  parseDateRange,
  parseSearchParam,

  // Error handling
  asyncHandler,
  errorHandler,

  // Validation
  validateRequiredFields,
  isValidUUID,
  isValidEmail,
  isValidPhone,
  sanitizeString,

  // Rate limiting
  rateLimiter,
  createRateLimitMiddleware,

  // Request tracking
  requestIdMiddleware,
};
