import Airtable from "airtable";
import crypto from "crypto";

// ============================================================================
// TypeScript Interfaces
// ============================================================================

export interface CacheEntry {
  id: string;
  key: string;
  value: any;
  namespace?: string;
  ttl: number; // seconds
  expiresAt: string;
  tags?: string[];
  metadata?: Record<string, any>;
  hitCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Session {
  id: string;
  sessionId: string;
  userId?: string;
  data: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  expiresAt: string;
  lastAccessedAt: string;
  createdAt: string;
}

export interface CacheStats {
  namespace?: string;
  totalKeys: number;
  totalSize: number; // bytes
  hitRate: number;
  missRate: number;
  evictionCount: number;
  avgTtl: number;
}

export interface CacheInvalidation {
  id: string;
  pattern: string;
  namespace?: string;
  invalidatedKeys: number;
  invalidatedBy: string;
  invalidatedAt: string;
}

export interface CachePolicy {
  id: string;
  name: string;
  namespace: string;
  strategy: CacheStrategy;
  ttl: number; // seconds
  maxSize?: number; // bytes
  evictionPolicy: EvictionPolicy;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export type CacheStrategy = 'write-through' | 'write-back' | 'write-around' | 'cache-aside';
export type EvictionPolicy = 'lru' | 'lfu' | 'fifo' | 'ttl' | 'random';

export interface CacheWarmup {
  id: string;
  namespace: string;
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  keysWarmed: number;
  totalKeys: number;
  progress: number;
  startedAt: string;
  completedAt?: string;
  error?: string;
}

export interface RateLimitEntry {
  id: string;
  key: string;
  count: number;
  limit: number;
  windowSeconds: number;
  resetAt: string;
  createdAt: string;
}

export interface CacheLock {
  id: string;
  resource: string;
  lockId: string;
  ownerId: string;
  expiresAt: string;
  acquiredAt: string;
}

// ============================================================================
// Service Implementation
// ============================================================================

class CacheService {
  private base: Airtable.Base;
  private memoryCache: Map<string, { value: any; expiresAt: number }> = new Map();
  private sessions: Map<string, Session> = new Map();
  private locks: Map<string, CacheLock> = new Map();

  constructor() {
    if (!process.env.AIRTABLE_API_KEY || !process.env.AIRTABLE_BASE_ID) {
      throw new Error("Airtable credentials not configured");
    }
    this.base = new Airtable({ apiKey: process.env.AIRTABLE_API_KEY }).base(
      process.env.AIRTABLE_BASE_ID
    );

    // Start cleanup interval
    this.startCleanupInterval();
  }

  // ============================================================================
  // Cache Operations
  // ============================================================================

  async set(params: {
    key: string;
    value: any;
    namespace?: string;
    ttl?: number;
    tags?: string[];
  }): Promise<CacheEntry> {
    const now = new Date();
    const ttl = params.ttl || 3600; // Default 1 hour
    const expiresAt = new Date(now.getTime() + ttl * 1000).toISOString();

    const fullKey = params.namespace ? `${params.namespace}:${params.key}` : params.key;

    // Store in memory cache
    this.memoryCache.set(fullKey, {
      value: params.value,
      expiresAt: new Date(expiresAt).getTime()
    });

    // Persist to database
    const record = await this.base("CacheEntries").create({
      key: params.key,
      value: JSON.stringify(params.value),
      namespace: params.namespace,
      ttl,
      expiresAt,
      tags: params.tags ? JSON.stringify(params.tags) : undefined,
      metadata: JSON.stringify({}),
      hitCount: 0,
      createdAt: now.toISOString(),
      updatedAt: now.toISOString()
    });

    return this.mapRecordToCacheEntry(record);
  }

  async get(key: string, namespace?: string): Promise<any | null> {
    const fullKey = namespace ? `${namespace}:${key}` : key;

    // Check memory cache first
    const cached = this.memoryCache.get(fullKey);
    if (cached) {
      if (cached.expiresAt > Date.now()) {
        await this.incrementHitCount(key, namespace);
        return cached.value;
      } else {
        this.memoryCache.delete(fullKey);
      }
    }

    // Check database
    let formula = `{key} = '${key}'`;
    if (namespace) {
      formula = `AND(${formula}, {namespace} = '${namespace}')`;
    }

    const records = await this.base("CacheEntries")
      .select({
        filterByFormula: formula,
        maxRecords: 1
      })
      .all();

    if (records.length === 0) {
      return null;
    }

    const entry = this.mapRecordToCacheEntry(records[0]);

    // Check if expired
    if (new Date(entry.expiresAt) < new Date()) {
      await this.delete(key, namespace);
      return null;
    }

    // Update memory cache
    this.memoryCache.set(fullKey, {
      value: entry.value,
      expiresAt: new Date(entry.expiresAt).getTime()
    });

    await this.incrementHitCount(key, namespace);
    return entry.value;
  }

  async delete(key: string, namespace?: string): Promise<void> {
    const fullKey = namespace ? `${namespace}:${key}` : key;
    this.memoryCache.delete(fullKey);

    let formula = `{key} = '${key}'`;
    if (namespace) {
      formula = `AND(${formula}, {namespace} = '${namespace}')`;
    }

    const records = await this.base("CacheEntries")
      .select({ filterByFormula: formula })
      .all();

    for (const record of records) {
      await this.base("CacheEntries").destroy(record.id);
    }
  }

  async exists(key: string, namespace?: string): Promise<boolean> {
    const value = await this.get(key, namespace);
    return value !== null;
  }

  async increment(key: string, namespace?: string, amount = 1): Promise<number> {
    const current = await this.get(key, namespace);
    const newValue = (typeof current === 'number' ? current : 0) + amount;
    await this.set({ key, value: newValue, namespace });
    return newValue;
  }

  async decrement(key: string, namespace?: string, amount = 1): Promise<number> {
    return this.increment(key, namespace, -amount);
  }

  async invalidateByPattern(params: {
    pattern: string;
    namespace?: string;
    invalidatedBy: string;
  }): Promise<CacheInvalidation> {
    const regex = new RegExp(params.pattern);
    let invalidatedKeys = 0;

    // Invalidate from memory cache
    for (const [fullKey] of this.memoryCache) {
      const key = params.namespace ? fullKey.replace(`${params.namespace}:`, '') : fullKey;
      if (regex.test(key)) {
        this.memoryCache.delete(fullKey);
        invalidatedKeys++;
      }
    }

    // Invalidate from database
    let formula = '';
    if (params.namespace) {
      formula = `{namespace} = '${params.namespace}'`;
    }

    const records = await this.base("CacheEntries")
      .select({ filterByFormula: formula || undefined })
      .all();

    for (const record of records) {
      if (regex.test(record.fields.key as string)) {
        await this.base("CacheEntries").destroy(record.id);
        invalidatedKeys++;
      }
    }

    const invalidation: CacheInvalidation = {
      id: `inv_${Date.now()}`,
      pattern: params.pattern,
      namespace: params.namespace,
      invalidatedKeys,
      invalidatedBy: params.invalidatedBy,
      invalidatedAt: new Date().toISOString()
    };

    await this.base("CacheInvalidations").create({
      pattern: params.pattern,
      namespace: params.namespace,
      invalidatedKeys,
      invalidatedBy: params.invalidatedBy,
      invalidatedAt: invalidation.invalidatedAt
    });

    return invalidation;
  }

  async invalidateByTags(tags: string[], namespace?: string): Promise<number> {
    let invalidatedKeys = 0;

    const records = await this.base("CacheEntries")
      .select({ filterByFormula: namespace ? `{namespace} = '${namespace}'` : undefined })
      .all();

    for (const record of records) {
      const entry = this.mapRecordToCacheEntry(record);
      if (entry.tags && tags.some(tag => entry.tags!.includes(tag))) {
        await this.delete(entry.key, entry.namespace);
        invalidatedKeys++;
      }
    }

    return invalidatedKeys;
  }

  async flush(namespace?: string): Promise<number> {
    let deletedKeys = 0;

    // Clear memory cache
    if (namespace) {
      for (const [key] of this.memoryCache) {
        if (key.startsWith(`${namespace}:`)) {
          this.memoryCache.delete(key);
          deletedKeys++;
        }
      }
    } else {
      deletedKeys = this.memoryCache.size;
      this.memoryCache.clear();
    }

    // Clear database
    const records = await this.base("CacheEntries")
      .select({ filterByFormula: namespace ? `{namespace} = '${namespace}'` : undefined })
      .all();

    for (const record of records) {
      await this.base("CacheEntries").destroy(record.id);
      deletedKeys++;
    }

    return deletedKeys;
  }

  // ============================================================================
  // Session Management
  // ============================================================================

  async createSession(params: {
    userId?: string;
    data?: Record<string, any>;
    ipAddress?: string;
    userAgent?: string;
    ttl?: number;
  }): Promise<Session> {
    const sessionId = this.generateSessionId();
    const now = new Date();
    const ttl = params.ttl || 86400; // Default 24 hours
    const expiresAt = new Date(now.getTime() + ttl * 1000).toISOString();

    const session: Session = {
      id: `session_${Date.now()}`,
      sessionId,
      userId: params.userId,
      data: params.data || {},
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
      expiresAt,
      lastAccessedAt: now.toISOString(),
      createdAt: now.toISOString()
    };

    this.sessions.set(sessionId, session);

    await this.base("Sessions").create({
      sessionId,
      userId: params.userId,
      data: JSON.stringify(session.data),
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
      expiresAt,
      lastAccessedAt: session.lastAccessedAt,
      createdAt: session.createdAt
    });

    return session;
  }

  async getSession(sessionId: string): Promise<Session | null> {
    // Check memory first
    const cached = this.sessions.get(sessionId);
    if (cached) {
      if (new Date(cached.expiresAt) > new Date()) {
        cached.lastAccessedAt = new Date().toISOString();
        return cached;
      } else {
        this.sessions.delete(sessionId);
      }
    }

    // Check database
    const records = await this.base("Sessions")
      .select({
        filterByFormula: `{sessionId} = '${sessionId}'`,
        maxRecords: 1
      })
      .all();

    if (records.length === 0) {
      return null;
    }

    const session = this.mapRecordToSession(records[0]);

    if (new Date(session.expiresAt) < new Date()) {
      await this.destroySession(sessionId);
      return null;
    }

    // Update last accessed
    session.lastAccessedAt = new Date().toISOString();
    await this.base("Sessions").update(records[0].id, {
      lastAccessedAt: session.lastAccessedAt
    });

    this.sessions.set(sessionId, session);
    return session;
  }

  async updateSession(sessionId: string, data: Record<string, any>): Promise<Session | null> {
    const session = await this.getSession(sessionId);
    if (!session) {
      return null;
    }

    session.data = { ...session.data, ...data };

    const records = await this.base("Sessions")
      .select({ filterByFormula: `{sessionId} = '${sessionId}'` })
      .all();

    if (records.length > 0) {
      await this.base("Sessions").update(records[0].id, {
        data: JSON.stringify(session.data)
      });
    }

    this.sessions.set(sessionId, session);
    return session;
  }

  async destroySession(sessionId: string): Promise<void> {
    this.sessions.delete(sessionId);

    const records = await this.base("Sessions")
      .select({ filterByFormula: `{sessionId} = '${sessionId}'` })
      .all();

    for (const record of records) {
      await this.base("Sessions").destroy(record.id);
    }
  }

  async getActiveSessions(userId?: string): Promise<Session[]> {
    const now = new Date();
    const records = await this.base("Sessions")
      .select({
        filterByFormula: userId ? `{userId} = '${userId}'` : undefined,
        sort: [{ field: 'lastAccessedAt', direction: 'desc' }]
      })
      .all();

    return records
      .map(r => this.mapRecordToSession(r))
      .filter(s => new Date(s.expiresAt) > now);
  }

  // ============================================================================
  // Cache Statistics
  // ============================================================================

  async getStats(namespace?: string): Promise<CacheStats> {
    const records = await this.base("CacheEntries")
      .select({ filterByFormula: namespace ? `{namespace} = '${namespace}'` : undefined })
      .all();

    const totalKeys = records.length;
    const totalHits = records.reduce((sum, r) => sum + (r.fields.hitCount as number || 0), 0);
    const totalSize = records.reduce((sum, r) =>
      sum + (r.fields.value ? JSON.stringify(r.fields.value).length : 0), 0
    );
    const avgTtl = records.reduce((sum, r) => sum + (r.fields.ttl as number || 0), 0) / (totalKeys || 1);

    return {
      namespace,
      totalKeys,
      totalSize,
      hitRate: totalKeys > 0 ? totalHits / totalKeys : 0,
      missRate: totalKeys > 0 ? 1 - (totalHits / totalKeys) : 0,
      evictionCount: 0, // Simulated
      avgTtl
    };
  }

  // ============================================================================
  // Cache Policies
  // ============================================================================

  async createPolicy(params: {
    name: string;
    namespace: string;
    strategy: CacheStrategy;
    ttl: number;
    maxSize?: number;
    evictionPolicy: EvictionPolicy;
  }): Promise<CachePolicy> {
    const now = new Date().toISOString();

    const record = await this.base("CachePolicies").create({
      name: params.name,
      namespace: params.namespace,
      strategy: params.strategy,
      ttl: params.ttl,
      maxSize: params.maxSize,
      evictionPolicy: params.evictionPolicy,
      isActive: true,
      createdAt: now,
      updatedAt: now
    });

    return this.mapRecordToPolicy(record);
  }

  async listPolicies(): Promise<CachePolicy[]> {
    const records = await this.base("CachePolicies")
      .select({ sort: [{ field: 'namespace', direction: 'asc' }] })
      .all();

    return records.map(r => this.mapRecordToPolicy(r));
  }

  // ============================================================================
  // Distributed Locking
  // ============================================================================

  async acquireLock(params: {
    resource: string;
    ownerId: string;
    ttl?: number;
  }): Promise<CacheLock | null> {
    // Check if lock exists
    const existing = this.locks.get(params.resource);
    if (existing && new Date(existing.expiresAt) > new Date()) {
      return null; // Lock already held
    }

    const lockId = crypto.randomBytes(16).toString('hex');
    const ttl = params.ttl || 30; // Default 30 seconds
    const expiresAt = new Date(Date.now() + ttl * 1000).toISOString();

    const lock: CacheLock = {
      id: `lock_${Date.now()}`,
      resource: params.resource,
      lockId,
      ownerId: params.ownerId,
      expiresAt,
      acquiredAt: new Date().toISOString()
    };

    this.locks.set(params.resource, lock);
    return lock;
  }

  async releaseLock(resource: string, lockId: string): Promise<boolean> {
    const lock = this.locks.get(resource);
    if (!lock || lock.lockId !== lockId) {
      return false;
    }

    this.locks.delete(resource);
    return true;
  }

  async extendLock(resource: string, lockId: string, ttl: number): Promise<boolean> {
    const lock = this.locks.get(resource);
    if (!lock || lock.lockId !== lockId) {
      return false;
    }

    lock.expiresAt = new Date(Date.now() + ttl * 1000).toISOString();
    this.locks.set(resource, lock);
    return true;
  }

  // ============================================================================
  // Helper Methods
  // ============================================================================

  private generateSessionId(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  private async incrementHitCount(key: string, namespace?: string): Promise<void> {
    let formula = `{key} = '${key}'`;
    if (namespace) {
      formula = `AND(${formula}, {namespace} = '${namespace}')`;
    }

    const records = await this.base("CacheEntries")
      .select({ filterByFormula: formula, maxRecords: 1 })
      .all();

    if (records.length > 0) {
      const hitCount = (records[0].fields.hitCount as number || 0) + 1;
      await this.base("CacheEntries").update(records[0].id, { hitCount });
    }
  }

  private startCleanupInterval(): void {
    setInterval(() => {
      const now = Date.now();

      // Clean expired memory cache entries
      for (const [key, entry] of this.memoryCache) {
        if (entry.expiresAt < now) {
          this.memoryCache.delete(key);
        }
      }

      // Clean expired sessions
      for (const [sessionId, session] of this.sessions) {
        if (new Date(session.expiresAt).getTime() < now) {
          this.sessions.delete(sessionId);
        }
      }

      // Clean expired locks
      for (const [resource, lock] of this.locks) {
        if (new Date(lock.expiresAt).getTime() < now) {
          this.locks.delete(resource);
        }
      }
    }, 60000); // Run every minute
  }

  private mapRecordToCacheEntry(record: any): CacheEntry {
    return {
      id: record.id,
      key: record.fields.key,
      value: record.fields.value ? JSON.parse(record.fields.value) : null,
      namespace: record.fields.namespace,
      ttl: record.fields.ttl,
      expiresAt: record.fields.expiresAt,
      tags: record.fields.tags ? JSON.parse(record.fields.tags) : undefined,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {},
      hitCount: record.fields.hitCount || 0,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt
    };
  }

  private mapRecordToSession(record: any): Session {
    return {
      id: record.id,
      sessionId: record.fields.sessionId,
      userId: record.fields.userId,
      data: record.fields.data ? JSON.parse(record.fields.data) : {},
      ipAddress: record.fields.ipAddress,
      userAgent: record.fields.userAgent,
      expiresAt: record.fields.expiresAt,
      lastAccessedAt: record.fields.lastAccessedAt,
      createdAt: record.fields.createdAt
    };
  }

  private mapRecordToPolicy(record: any): CachePolicy {
    return {
      id: record.id,
      name: record.fields.name,
      namespace: record.fields.namespace,
      strategy: record.fields.strategy,
      ttl: record.fields.ttl,
      maxSize: record.fields.maxSize,
      evictionPolicy: record.fields.evictionPolicy,
      isActive: record.fields.isActive ?? true,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt
    };
  }
}

export const cacheService = new CacheService();
