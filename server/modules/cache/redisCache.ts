/**
 * Redis Caching Service
 * High-performance distributed cache for YoBot Command Center
 *
 * Features:
 * - Distributed caching with Redis
 * - Automatic expiration (TTL)
 * - Tag-based invalidation
 * - Cache statistics and monitoring
 * - Distributed locking
 * - Rate limiting
 * - Pub/Sub messaging
 */

import Redis, { RedisOptions } from 'ioredis';

// ============================================================================
// TYPES
// ============================================================================

export interface CacheOptions {
  ttl?: number; // Time to live in seconds
  namespace?: string;
  tags?: string[];
}

export interface CacheStats {
  hits: number;
  misses: number;
  hitRate: number;
  keys: number;
  memory: number; // bytes
  uptime: number; // seconds
}

export interface LockOptions {
  ttl?: number; // Lock TTL in seconds
  retryDelay?: number; // Retry delay in ms
  retryCount?: number; // Max retry attempts
}

export interface RateLimitOptions {
  maxRequests: number;
  windowSeconds: number;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: Date;
  total: number;
}

// ============================================================================
// REDIS CACHE SERVICE
// ============================================================================

class RedisCacheService {
  private client: Redis;
  private pub: Redis;
  private sub: Redis;
  private readonly defaultTTL = 3600; // 1 hour
  private readonly defaultNamespace = 'yobot';
  private stats = {
    hits: 0,
    misses: 0,
  };

  constructor(options?: RedisOptions) {
    const redisConfig: RedisOptions = {
      host: process.env.REDIS_HOST || 'localhost',
      port: parseInt(process.env.REDIS_PORT || '6379'),
      password: process.env.REDIS_PASSWORD,
      db: parseInt(process.env.REDIS_DB || '0'),
      retryStrategy: (times) => {
        const delay = Math.min(times * 50, 2000);
        return delay;
      },
      ...options,
    };

    this.client = new Redis(redisConfig);
    this.pub = new Redis(redisConfig);
    this.sub = new Redis(redisConfig);

    this.setupEventHandlers();
  }

  // ============================================================================
  // BASIC CACHE OPERATIONS
  // ============================================================================

  /**
   * Set a value in cache
   */
  async set(key: string, value: any, options?: CacheOptions): Promise<void> {
    const fullKey = this.buildKey(key, options?.namespace);
    const serialized = JSON.stringify(value);
    const ttl = options?.ttl || this.defaultTTL;

    await this.client.setex(fullKey, ttl, serialized);

    // Store tags if provided
    if (options?.tags && options.tags.length > 0) {
      await this.storeTags(fullKey, options.tags);
    }
  }

  /**
   * Get a value from cache
   */
  async get<T = any>(key: string, namespace?: string): Promise<T | null> {
    const fullKey = this.buildKey(key, namespace);
    const value = await this.client.get(fullKey);

    if (value === null) {
      this.stats.misses++;
      return null;
    }

    this.stats.hits++;
    return JSON.parse(value) as T;
  }

  /**
   * Check if key exists
   */
  async exists(key: string, namespace?: string): Promise<boolean> {
    const fullKey = this.buildKey(key, namespace);
    const exists = await this.client.exists(fullKey);
    return exists === 1;
  }

  /**
   * Delete a key
   */
  async del(key: string, namespace?: string): Promise<void> {
    const fullKey = this.buildKey(key, namespace);
    await this.client.del(fullKey);
  }

  /**
   * Delete multiple keys
   */
  async delMany(keys: string[], namespace?: string): Promise<void> {
    const fullKeys = keys.map(k => this.buildKey(k, namespace));
    if (fullKeys.length > 0) {
      await this.client.del(...fullKeys);
    }
  }

  /**
   * Get or set - fetch from cache or compute and store
   */
  async getOrSet<T = any>(
    key: string,
    fetcher: () => Promise<T>,
    options?: CacheOptions
  ): Promise<T> {
    const cached = await this.get<T>(key, options?.namespace);
    if (cached !== null) {
      return cached;
    }

    const value = await fetcher();
    await this.set(key, value, options);
    return value;
  }

  /**
   * Increment a numeric value
   */
  async increment(key: string, namespace?: string, amount = 1): Promise<number> {
    const fullKey = this.buildKey(key, namespace);
    return await this.client.incrby(fullKey, amount);
  }

  /**
   * Decrement a numeric value
   */
  async decrement(key: string, namespace?: string, amount = 1): Promise<number> {
    const fullKey = this.buildKey(key, namespace);
    return await this.client.decrby(fullKey, amount);
  }

  /**
   * Set expiration on a key
   */
  async expire(key: string, seconds: number, namespace?: string): Promise<void> {
    const fullKey = this.buildKey(key, namespace);
    await this.client.expire(fullKey, seconds);
  }

  /**
   * Get TTL of a key
   */
  async ttl(key: string, namespace?: string): Promise<number> {
    const fullKey = this.buildKey(key, namespace);
    return await this.client.ttl(fullKey);
  }

  // ============================================================================
  // PATTERN-BASED OPERATIONS
  // ============================================================================

  /**
   * Delete keys matching a pattern
   */
  async delPattern(pattern: string, namespace?: string): Promise<number> {
    const fullPattern = this.buildKey(pattern, namespace);
    const keys = await this.client.keys(fullPattern);

    if (keys.length === 0) {
      return 0;
    }

    await this.client.del(...keys);
    return keys.length;
  }

  /**
   * Get all keys matching a pattern
   */
  async keys(pattern: string, namespace?: string): Promise<string[]> {
    const fullPattern = this.buildKey(pattern, namespace);
    const keys = await this.client.keys(fullPattern);
    return keys.map(k => this.stripNamespace(k, namespace));
  }

  /**
   * Flush all keys in a namespace
   */
  async flushNamespace(namespace: string): Promise<number> {
    return await this.delPattern('*', namespace);
  }

  /**
   * Flush all keys in cache
   */
  async flushAll(): Promise<void> {
    await this.client.flushdb();
  }

  // ============================================================================
  // TAG-BASED INVALIDATION
  // ============================================================================

  /**
   * Invalidate all keys with specific tags
   */
  async invalidateByTags(tags: string[], namespace?: string): Promise<number> {
    let deletedCount = 0;

    for (const tag of tags) {
      const tagKey = this.buildKey(`tag:${tag}`, namespace);
      const keys = await this.client.smembers(tagKey);

      if (keys.length > 0) {
        await this.client.del(...keys);
        deletedCount += keys.length;
      }

      // Clean up the tag set
      await this.client.del(tagKey);
    }

    return deletedCount;
  }

  /**
   * Get all tags
   */
  async getTags(namespace?: string): Promise<string[]> {
    const pattern = this.buildKey('tag:*', namespace);
    const tagKeys = await this.client.keys(pattern);
    return tagKeys.map(k => k.replace(/^.*:tag:/, ''));
  }

  // ============================================================================
  // DISTRIBUTED LOCKING
  // ============================================================================

  /**
   * Acquire a distributed lock
   */
  async acquireLock(
    resource: string,
    lockId: string,
    options?: LockOptions
  ): Promise<boolean> {
    const lockKey = this.buildKey(`lock:${resource}`);
    const ttl = options?.ttl || 30; // 30 seconds default
    const retryCount = options?.retryCount || 0;
    const retryDelay = options?.retryDelay || 100;

    for (let i = 0; i <= retryCount; i++) {
      const acquired = await this.client.set(lockKey, lockId, 'EX', ttl, 'NX');
      if (acquired === 'OK') {
        return true;
      }

      if (i < retryCount) {
        await this.sleep(retryDelay);
      }
    }

    return false;
  }

  /**
   * Release a distributed lock
   */
  async releaseLock(resource: string, lockId: string): Promise<boolean> {
    const lockKey = this.buildKey(`lock:${resource}`);
    const script = `
      if redis.call("get", KEYS[1]) == ARGV[1] then
        return redis.call("del", KEYS[1])
      else
        return 0
      end
    `;

    const result = await this.client.eval(script, 1, lockKey, lockId);
    return result === 1;
  }

  /**
   * Execute function with distributed lock
   */
  async withLock<T>(
    resource: string,
    fn: () => Promise<T>,
    options?: LockOptions
  ): Promise<T> {
    const lockId = `${Date.now()}-${Math.random()}`;
    const acquired = await this.acquireLock(resource, lockId, options);

    if (!acquired) {
      throw new Error(`Failed to acquire lock for resource: ${resource}`);
    }

    try {
      return await fn();
    } finally {
      await this.releaseLock(resource, lockId);
    }
  }

  // ============================================================================
  // RATE LIMITING
  // ============================================================================

  /**
   * Check rate limit for a key
   */
  async checkRateLimit(
    key: string,
    options: RateLimitOptions
  ): Promise<RateLimitResult> {
    const rateLimitKey = this.buildKey(`ratelimit:${key}`);
    const now = Math.floor(Date.now() / 1000);
    const windowStart = now - options.windowSeconds;

    // Remove old entries
    await this.client.zremrangebyscore(rateLimitKey, 0, windowStart);

    // Count requests in current window
    const count = await this.client.zcard(rateLimitKey);

    if (count >= options.maxRequests) {
      const oldestEntry = await this.client.zrange(rateLimitKey, 0, 0);
      const resetAt = oldestEntry.length > 0
        ? new Date((parseInt(oldestEntry[0]) + options.windowSeconds) * 1000)
        : new Date((now + options.windowSeconds) * 1000);

      return {
        allowed: false,
        remaining: 0,
        resetAt,
        total: options.maxRequests,
      };
    }

    // Add current request
    await this.client.zadd(rateLimitKey, now, `${now}-${Math.random()}`);
    await this.client.expire(rateLimitKey, options.windowSeconds);

    return {
      allowed: true,
      remaining: options.maxRequests - count - 1,
      resetAt: new Date((now + options.windowSeconds) * 1000),
      total: options.maxRequests,
    };
  }

  // ============================================================================
  // PUB/SUB MESSAGING
  // ============================================================================

  /**
   * Publish a message to a channel
   */
  async publish(channel: string, message: any): Promise<number> {
    const serialized = JSON.stringify(message);
    return await this.pub.publish(channel, serialized);
  }

  /**
   * Subscribe to a channel
   */
  async subscribe(channel: string, callback: (message: any) => void): Promise<void> {
    await this.sub.subscribe(channel);

    this.sub.on('message', (ch, msg) => {
      if (ch === channel) {
        try {
          const parsed = JSON.parse(msg);
          callback(parsed);
        } catch (error) {
          console.error('Failed to parse message:', error);
        }
      }
    });
  }

  /**
   * Unsubscribe from a channel
   */
  async unsubscribe(channel: string): Promise<void> {
    await this.sub.unsubscribe(channel);
  }

  // ============================================================================
  // STATISTICS & MONITORING
  // ============================================================================

  /**
   * Get cache statistics
   */
  async getStats(): Promise<CacheStats> {
    const info = await this.client.info('stats');
    const memory = await this.client.info('memory');
    const dbsize = await this.client.dbsize();

    const total = this.stats.hits + this.stats.misses;
    const hitRate = total > 0 ? this.stats.hits / total : 0;

    // Parse memory usage
    const memoryMatch = memory.match(/used_memory:(\d+)/);
    const memoryBytes = memoryMatch ? parseInt(memoryMatch[1]) : 0;

    // Parse uptime
    const uptimeMatch = info.match(/uptime_in_seconds:(\d+)/);
    const uptime = uptimeMatch ? parseInt(uptimeMatch[1]) : 0;

    return {
      hits: this.stats.hits,
      misses: this.stats.misses,
      hitRate,
      keys: dbsize,
      memory: memoryBytes,
      uptime,
    };
  }

  /**
   * Reset statistics
   */
  resetStats(): void {
    this.stats = {
      hits: 0,
      misses: 0,
    };
  }

  /**
   * Get Redis server info
   */
  async getInfo(section?: string): Promise<string> {
    return await this.client.info(section);
  }

  /**
   * Ping Redis server
   */
  async ping(): Promise<boolean> {
    try {
      const response = await this.client.ping();
      return response === 'PONG';
    } catch (error) {
      return false;
    }
  }

  // ============================================================================
  // HELPER METHODS
  // ============================================================================

  /**
   * Build full key with namespace
   */
  private buildKey(key: string, namespace?: string): string {
    const ns = namespace || this.defaultNamespace;
    return `${ns}:${key}`;
  }

  /**
   * Strip namespace from key
   */
  private stripNamespace(key: string, namespace?: string): string {
    const ns = namespace || this.defaultNamespace;
    return key.replace(`${ns}:`, '');
  }

  /**
   * Store tags for a key
   */
  private async storeTags(key: string, tags: string[]): Promise<void> {
    for (const tag of tags) {
      const tagKey = this.buildKey(`tag:${tag}`);
      await this.client.sadd(tagKey, key);
    }
  }

  /**
   * Sleep helper
   */
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Setup event handlers
   */
  private setupEventHandlers(): void {
    this.client.on('connect', () => {
      console.log('✅ Redis cache connected');
    });

    this.client.on('error', (error) => {
      console.error('❌ Redis cache error:', error);
    });

    this.client.on('close', () => {
      console.log('⚠️  Redis cache connection closed');
    });
  }

  /**
   * Close all connections
   */
  async disconnect(): Promise<void> {
    await this.client.quit();
    await this.pub.quit();
    await this.sub.quit();
  }
}

// ============================================================================
// SINGLETON EXPORT
// ============================================================================

export const redisCache = new RedisCacheService();
export default redisCache;
