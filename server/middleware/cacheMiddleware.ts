/**
 * Cache Middleware for Express Routes
 * Automatic API response caching with Redis
 */

import { Request, Response, NextFunction } from 'express';
import { redisCache } from '../modules/cache/redisCache.js';
import crypto from 'crypto';

// ============================================================================
// TYPES
// ============================================================================

export interface CacheMiddlewareOptions {
  /**
   * Cache TTL in seconds
   */
  ttl?: number;

  /**
   * Cache namespace
   */
  namespace?: string;

  /**
   * Function to generate cache key from request
   */
  keyGenerator?: (req: Request) => string;

  /**
   * Function to determine if response should be cached
   */
  shouldCache?: (req: Request, res: Response) => boolean;

  /**
   * Tags for cache invalidation
   */
  tags?: string[] | ((req: Request) => string[]);

  /**
   * Skip caching for specific HTTP methods
   */
  skipMethods?: string[];
}

// ============================================================================
// CACHE MIDDLEWARE
// ============================================================================

/**
 * Create cache middleware for Express routes
 */
export function cacheMiddleware(options: CacheMiddlewareOptions = {}) {
  const {
    ttl = 300, // 5 minutes default
    namespace = 'api',
    keyGenerator = generateDefaultKey,
    shouldCache = defaultShouldCache,
    tags,
    skipMethods = ['POST', 'PUT', 'PATCH', 'DELETE'],
  } = options;

  return async (req: Request, res: Response, next: NextFunction) => {
    // Skip caching for certain methods
    if (skipMethods.includes(req.method)) {
      return next();
    }

    // Generate cache key
    const cacheKey = keyGenerator(req);

    try {
      // Try to get from cache
      const cached = await redisCache.get(cacheKey, namespace);

      if (cached) {
        // Cache hit - return cached response
        return res
          .status(cached.status || 200)
          .set(cached.headers || {})
          .set('X-Cache', 'HIT')
          .json(cached.body);
      }

      // Cache miss - intercept response
      const originalJson = res.json.bind(res);

      res.json = function (body: any) {
        // Only cache if shouldCache returns true
        if (shouldCache(req, res)) {
          const cacheData = {
            status: res.statusCode,
            headers: res.getHeaders(),
            body,
          };

          // Get tags
          const cacheTags = typeof tags === 'function' ? tags(req) : tags;

          // Store in cache asynchronously (don't block response)
          redisCache.set(cacheKey, cacheData, {
            ttl,
            namespace,
            tags: cacheTags,
          }).catch(error => {
            console.error('Cache storage error:', error);
          });
        }

        // Set cache header
        res.set('X-Cache', 'MISS');

        // Call original json method
        return originalJson(body);
      };

      next();
    } catch (error) {
      console.error('Cache middleware error:', error);
      // On error, just pass through without caching
      next();
    }
  };
}

/**
 * Default cache key generator
 * Creates key from method, path, and query params
 */
function generateDefaultKey(req: Request): string {
  const { method, path, query } = req;
  const queryString = JSON.stringify(query);
  const key = `${method}:${path}:${queryString}`;
  return crypto.createHash('md5').update(key).digest('hex');
}

/**
 * Default function to determine if response should be cached
 * Only cache successful responses (2xx status codes)
 */
function defaultShouldCache(req: Request, res: Response): boolean {
  return res.statusCode >= 200 && res.statusCode < 300;
}

// ============================================================================
// CACHE INVALIDATION MIDDLEWARE
// ============================================================================

/**
 * Middleware to invalidate cache after mutations
 */
export function invalidateCacheMiddleware(
  tags: string[] | ((req: Request) => string[]),
  namespace?: string
) {
  return async (req: Request, res: Response, next: NextFunction) => {
    const originalJson = res.json.bind(res);

    res.json = function (body: any) {
      // Invalidate cache asynchronously after successful mutation
      if (res.statusCode >= 200 && res.statusCode < 300) {
        const cacheTags = typeof tags === 'function' ? tags(req) : tags;

        redisCache.invalidateByTags(cacheTags, namespace).catch(error => {
          console.error('Cache invalidation error:', error);
        });
      }

      return originalJson(body);
    };

    next();
  };
}

// ============================================================================
// RATE LIMIT MIDDLEWARE
// ============================================================================

/**
 * Rate limiting middleware using Redis
 */
export function rateLimitMiddleware(options: {
  maxRequests: number;
  windowSeconds: number;
  keyGenerator?: (req: Request) => string;
  message?: string;
}) {
  const {
    maxRequests,
    windowSeconds,
    keyGenerator = (req) => req.ip || 'unknown',
    message = 'Too many requests, please try again later',
  } = options;

  return async (req: Request, res: Response, next: NextFunction) => {
    try {
      const key = keyGenerator(req);
      const result = await redisCache.checkRateLimit(key, {
        maxRequests,
        windowSeconds,
      });

      // Set rate limit headers
      res.set({
        'X-RateLimit-Limit': result.total.toString(),
        'X-RateLimit-Remaining': result.remaining.toString(),
        'X-RateLimit-Reset': result.resetAt.toISOString(),
      });

      if (!result.allowed) {
        return res.status(429).json({
          success: false,
          error: message,
          retryAfter: result.resetAt,
        });
      }

      next();
    } catch (error) {
      console.error('Rate limit middleware error:', error);
      // On error, allow request through
      next();
    }
  };
}

// ============================================================================
// CONVENIENCE FUNCTIONS
// ============================================================================

/**
 * Cache GET requests for a specific duration
 */
export const cache = (seconds: number, namespace?: string) =>
  cacheMiddleware({ ttl: seconds, namespace });

/**
 * Cache with tags for easy invalidation
 */
export const cacheWithTags = (seconds: number, tags: string[], namespace?: string) =>
  cacheMiddleware({ ttl: seconds, tags, namespace });

/**
 * Invalidate cache by tags
 */
export const invalidate = (tags: string[], namespace?: string) =>
  invalidateCacheMiddleware(tags, namespace);

/**
 * Rate limit requests
 */
export const rateLimit = (maxRequests: number, windowSeconds: number) =>
  rateLimitMiddleware({ maxRequests, windowSeconds });

// ============================================================================
// EXPORTS
// ============================================================================

export default {
  cache: cacheMiddleware,
  invalidate: invalidateCacheMiddleware,
  rateLimit: rateLimitMiddleware,
};
