import Airtable from 'airtable';
import crypto from 'crypto';

// ============================================================================
// TypeScript Interfaces
// ============================================================================

export interface ApiKey {
  id: string;
  name: string;
  key: string;
  secret: string;
  userId: string;
  scopes: ApiScope[];
  rateLimit: RateLimitConfig;
  isActive: boolean;
  expiresAt?: string;
  lastUsedAt?: string;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export type ApiScope =
  | 'read:all'
  | 'write:all'
  | 'delete:all'
  | 'read:tasks'
  | 'write:tasks'
  | 'read:customers'
  | 'write:customers'
  | 'read:analytics'
  | 'admin'
  | 'custom';

export interface RateLimitConfig {
  requestsPerMinute: number;
  requestsPerHour: number;
  requestsPerDay: number;
  burstLimit?: number;
}

export interface RateLimitStatus {
  apiKeyId: string;
  period: 'minute' | 'hour' | 'day';
  limit: number;
  remaining: number;
  resetAt: string;
  isThrottled: boolean;
}

export interface ApiRequest {
  id: string;
  apiKeyId?: string;
  userId?: string;
  method: string;
  path: string;
  query?: Record<string, any>;
  headers?: Record<string, string>;
  body?: any;
  ipAddress: string;
  userAgent?: string;
  responseStatus?: number;
  responseTime?: number; // ms
  error?: string;
  timestamp: string;
}

export interface Route {
  id: string;
  path: string;
  method: string;
  destination: string;
  isActive: boolean;
  requiresAuth: boolean;
  rateLimit?: RateLimitConfig;
  transformRequest?: boolean;
  transformResponse?: boolean;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface GatewayMetrics {
  id: string;
  period: 'hour' | 'day' | 'week' | 'month';
  startDate: string;
  endDate: string;
  metrics: {
    totalRequests: number;
    successfulRequests: number;
    failedRequests: number;
    avgResponseTime: number;
    p95ResponseTime: number;
    p99ResponseTime: number;
    errorRate: number;
    throttledRequests: number;
  };
  topEndpoints: Array<{
    path: string;
    count: number;
    avgResponseTime: number;
  }>;
  topApiKeys: Array<{
    apiKeyId: string;
    count: number;
  }>;
  errorsByStatus: Array<{
    status: number;
    count: number;
  }>;
  createdAt: string;
}

export interface Quota {
  id: string;
  apiKeyId: string;
  type: 'requests' | 'bandwidth' | 'storage';
  limit: number;
  used: number;
  period: 'hour' | 'day' | 'month';
  resetAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface IpWhitelist {
  id: string;
  apiKeyId: string;
  ipAddress: string;
  description?: string;
  isActive: boolean;
  createdAt: string;
}

export interface IpBlacklist {
  id: string;
  ipAddress: string;
  reason: string;
  blockedBy: string;
  expiresAt?: string;
  createdAt: string;
}

// ============================================================================
// Service Implementation
// ============================================================================

class GatewayService {
  private base: Airtable.Base;
  private rateLimitCache: Map<string, { count: number; resetAt: number }> = new Map();
  private apiKeysCache: Map<string, { data: ApiKey; timestamp: number }> = new Map();
  private CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  constructor() {
    if (!process.env.AIRTABLE_API_KEY || !process.env.AIRTABLE_BASE_ID) {
      throw new Error('Airtable credentials not configured');
    }
    this.base = new Airtable({ apiKey: process.env.AIRTABLE_API_KEY }).base(process.env.AIRTABLE_BASE_ID);
  }

  // ============================================================================
  // API Key Management
  // ============================================================================

  async createApiKey(data: {
    name: string;
    userId: string;
    scopes: ApiScope[];
    rateLimit?: RateLimitConfig;
    expiresAt?: string;
  }): Promise<ApiKey> {
    const now = new Date().toISOString();

    // Generate API key and secret
    const key = this.generateApiKey();
    const secret = this.generateSecret();

    const defaultRateLimit: RateLimitConfig = {
      requestsPerMinute: 60,
      requestsPerHour: 1000,
      requestsPerDay: 10000,
      burstLimit: 100,
    };

    const record = await this.base('ApiKeys').create({
      name: data.name,
      key,
      secret,
      userId: data.userId,
      scopes: JSON.stringify(data.scopes),
      rateLimit: JSON.stringify(data.rateLimit || defaultRateLimit),
      isActive: true,
      expiresAt: data.expiresAt,
      metadata: JSON.stringify({}),
      createdAt: now,
      updatedAt: now,
    });

    this.apiKeysCache.clear();
    return this.mapRecordToApiKey(record);
  }

  async getApiKey(apiKeyId: string): Promise<ApiKey | null> {
    try {
      const record = await this.base('ApiKeys').find(apiKeyId);
      return this.mapRecordToApiKey(record);
    } catch (error: any) {
      return null;
    }
  }

  async getApiKeyByKey(key: string): Promise<ApiKey | null> {
    const cacheKey = `key_${key}`;
    const cached = this.apiKeysCache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    const records = await this.base('ApiKeys')
      .select({
        filterByFormula: `{key} = '${key}'`,
        maxRecords: 1,
      })
      .all();

    if (records.length === 0) {
      return null;
    }

    const apiKey = this.mapRecordToApiKey(records[0]);
    this.apiKeysCache.set(cacheKey, { data: apiKey, timestamp: Date.now() });

    // Update last used timestamp
    await this.base('ApiKeys').update(apiKey.id, {
      lastUsedAt: new Date().toISOString(),
    });

    return apiKey;
  }

  async listApiKeys(filters?: { userId?: string; isActive?: boolean }): Promise<ApiKey[]> {
    let formula = '';

    if (filters?.userId) {
      formula = `{userId} = '${filters.userId}'`;
    }

    if (filters?.isActive !== undefined) {
      const activeFilter = `{isActive} = ${filters.isActive ? 'TRUE()' : 'FALSE()'}`;
      formula = formula ? `AND(${formula}, ${activeFilter})` : activeFilter;
    }

    const query = this.base('ApiKeys').select({
      filterByFormula: formula || undefined,
      sort: [{ field: 'createdAt', direction: 'desc' }],
    });

    const records = await query.all();
    return records.map(r => this.mapRecordToApiKey(r));
  }

  async updateApiKey(
    apiKeyId: string,
    updates: {
      name?: string;
      scopes?: ApiScope[];
      rateLimit?: RateLimitConfig;
      isActive?: boolean;
      expiresAt?: string;
    }
  ): Promise<ApiKey> {
    const updateData: any = {
      updatedAt: new Date().toISOString(),
    };

    if (updates.name) updateData.name = updates.name;
    if (updates.scopes) updateData.scopes = JSON.stringify(updates.scopes);
    if (updates.rateLimit) updateData.rateLimit = JSON.stringify(updates.rateLimit);
    if (updates.isActive !== undefined) updateData.isActive = updates.isActive;
    if (updates.expiresAt !== undefined) updateData.expiresAt = updates.expiresAt;

    const record = await this.base('ApiKeys').update(apiKeyId, updateData);
    this.apiKeysCache.clear();
    return this.mapRecordToApiKey(record);
  }

  async revokeApiKey(apiKeyId: string): Promise<void> {
    await this.base('ApiKeys').update(apiKeyId, {
      isActive: false,
      updatedAt: new Date().toISOString(),
    });
    this.apiKeysCache.clear();
  }

  async rotateApiKey(apiKeyId: string): Promise<{ key: string; secret: string }> {
    const newKey = this.generateApiKey();
    const newSecret = this.generateSecret();

    await this.base('ApiKeys').update(apiKeyId, {
      key: newKey,
      secret: newSecret,
      updatedAt: new Date().toISOString(),
    });

    this.apiKeysCache.clear();
    return { key: newKey, secret: newSecret };
  }

  // ============================================================================
  // Rate Limiting
  // ============================================================================

  async checkRateLimit(apiKeyId: string, period: 'minute' | 'hour' | 'day' = 'minute'): Promise<RateLimitStatus> {
    const apiKey = await this.getApiKey(apiKeyId);
    if (!apiKey) {
      throw new Error('API key not found');
    }

    const now = Date.now();
    const cacheKey = `${apiKeyId}_${period}`;

    let limit: number;
    let windowMs: number;

    switch (period) {
      case 'minute':
        limit = apiKey.rateLimit.requestsPerMinute;
        windowMs = 60 * 1000;
        break;
      case 'hour':
        limit = apiKey.rateLimit.requestsPerHour;
        windowMs = 60 * 60 * 1000;
        break;
      case 'day':
        limit = apiKey.rateLimit.requestsPerDay;
        windowMs = 24 * 60 * 60 * 1000;
        break;
    }

    let rateLimitData = this.rateLimitCache.get(cacheKey);

    // Reset if window expired
    if (!rateLimitData || rateLimitData.resetAt < now) {
      rateLimitData = {
        count: 0,
        resetAt: now + windowMs,
      };
    }

    const remaining = Math.max(0, limit - rateLimitData.count);
    const isThrottled = rateLimitData.count >= limit;

    return {
      apiKeyId,
      period,
      limit,
      remaining,
      resetAt: new Date(rateLimitData.resetAt).toISOString(),
      isThrottled,
    };
  }

  async incrementRateLimit(apiKeyId: string, period: 'minute' | 'hour' | 'day' = 'minute'): Promise<void> {
    const now = Date.now();
    const cacheKey = `${apiKeyId}_${period}`;

    let windowMs: number;
    switch (period) {
      case 'minute':
        windowMs = 60 * 1000;
        break;
      case 'hour':
        windowMs = 60 * 60 * 1000;
        break;
      case 'day':
        windowMs = 24 * 60 * 60 * 1000;
        break;
    }

    let rateLimitData = this.rateLimitCache.get(cacheKey);

    if (!rateLimitData || rateLimitData.resetAt < now) {
      rateLimitData = {
        count: 1,
        resetAt: now + windowMs,
      };
    } else {
      rateLimitData.count++;
    }

    this.rateLimitCache.set(cacheKey, rateLimitData);
  }

  // ============================================================================
  // Request Logging
  // ============================================================================

  async logRequest(data: {
    apiKeyId?: string;
    userId?: string;
    method: string;
    path: string;
    query?: Record<string, any>;
    headers?: Record<string, string>;
    body?: any;
    ipAddress: string;
    userAgent?: string;
    responseStatus?: number;
    responseTime?: number;
    error?: string;
  }): Promise<ApiRequest> {
    const now = new Date().toISOString();

    const record = await this.base('ApiRequests').create({
      apiKeyId: data.apiKeyId,
      userId: data.userId,
      method: data.method,
      path: data.path,
      query: data.query ? JSON.stringify(data.query) : undefined,
      headers: data.headers ? JSON.stringify(data.headers) : undefined,
      body: data.body ? JSON.stringify(data.body) : undefined,
      ipAddress: data.ipAddress,
      userAgent: data.userAgent,
      responseStatus: data.responseStatus,
      responseTime: data.responseTime,
      error: data.error,
      timestamp: now,
    });

    return this.mapRecordToApiRequest(record);
  }

  async listRequests(filters?: {
    apiKeyId?: string;
    userId?: string;
    method?: string;
    path?: string;
    limit?: number;
  }): Promise<ApiRequest[]> {
    let formula = '';

    if (filters?.apiKeyId) {
      formula = `{apiKeyId} = '${filters.apiKeyId}'`;
    }

    if (filters?.userId) {
      const userFilter = `{userId} = '${filters.userId}'`;
      formula = formula ? `AND(${formula}, ${userFilter})` : userFilter;
    }

    if (filters?.method) {
      const methodFilter = `{method} = '${filters.method}'`;
      formula = formula ? `AND(${formula}, ${methodFilter})` : methodFilter;
    }

    const query = this.base('ApiRequests').select({
      filterByFormula: formula || undefined,
      sort: [{ field: 'timestamp', direction: 'desc' }],
      maxRecords: filters?.limit || 100,
    });

    const records = await query.all();
    return records.map(r => this.mapRecordToApiRequest(r));
  }

  // ============================================================================
  // Route Management
  // ============================================================================

  async createRoute(data: {
    path: string;
    method: string;
    destination: string;
    requiresAuth?: boolean;
    rateLimit?: RateLimitConfig;
    transformRequest?: boolean;
    transformResponse?: boolean;
  }): Promise<Route> {
    const now = new Date().toISOString();

    const record = await this.base('Routes').create({
      path: data.path,
      method: data.method,
      destination: data.destination,
      isActive: true,
      requiresAuth: data.requiresAuth ?? true,
      rateLimit: data.rateLimit ? JSON.stringify(data.rateLimit) : undefined,
      transformRequest: data.transformRequest ?? false,
      transformResponse: data.transformResponse ?? false,
      metadata: JSON.stringify({}),
      createdAt: now,
      updatedAt: now,
    });

    return this.mapRecordToRoute(record);
  }

  async listRoutes(filters?: { method?: string; isActive?: boolean }): Promise<Route[]> {
    let formula = '';

    if (filters?.method) {
      formula = `{method} = '${filters.method}'`;
    }

    if (filters?.isActive !== undefined) {
      const activeFilter = `{isActive} = ${filters.isActive ? 'TRUE()' : 'FALSE()'}`;
      formula = formula ? `AND(${formula}, ${activeFilter})` : activeFilter;
    }

    const query = this.base('Routes').select({
      filterByFormula: formula || undefined,
      sort: [{ field: 'path', direction: 'asc' }],
    });

    const records = await query.all();
    return records.map(r => this.mapRecordToRoute(r));
  }

  async deleteRoute(routeId: string): Promise<void> {
    await this.base('Routes').destroy(routeId);
  }

  // ============================================================================
  // Metrics & Analytics
  // ============================================================================

  async getMetrics(params: {
    period: 'hour' | 'day' | 'week' | 'month';
    startDate?: string;
    endDate?: string;
  }): Promise<GatewayMetrics> {
    const now = new Date();
    const startDate = params.startDate || now.toISOString();
    const endDate = params.endDate || now.toISOString();

    // Get recent requests for metrics
    const requests = await this.listRequests({ limit: 1000 });

    const successful = requests.filter(r => r.responseStatus && r.responseStatus < 400).length;
    const failed = requests.filter(r => r.responseStatus && r.responseStatus >= 400).length;
    const responseTimes = requests.filter(r => r.responseTime).map(r => r.responseTime!);

    // Calculate percentiles
    const sortedTimes = responseTimes.sort((a, b) => a - b);
    const p95Index = Math.floor(sortedTimes.length * 0.95);
    const p99Index = Math.floor(sortedTimes.length * 0.99);

    // Top endpoints
    const endpointCounts = new Map<string, { count: number; totalTime: number }>();
    for (const req of requests) {
      const key = `${req.method} ${req.path}`;
      const existing = endpointCounts.get(key) || { count: 0, totalTime: 0 };
      endpointCounts.set(key, {
        count: existing.count + 1,
        totalTime: existing.totalTime + (req.responseTime || 0),
      });
    }

    const topEndpoints = Array.from(endpointCounts.entries())
      .sort((a, b) => b[1].count - a[1].count)
      .slice(0, 10)
      .map(([path, data]) => ({
        path,
        count: data.count,
        avgResponseTime: data.totalTime / data.count,
      }));

    // Top API keys
    const apiKeyCounts = new Map<string, number>();
    for (const req of requests.filter(r => r.apiKeyId)) {
      apiKeyCounts.set(req.apiKeyId!, (apiKeyCounts.get(req.apiKeyId!) || 0) + 1);
    }

    const topApiKeys = Array.from(apiKeyCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([apiKeyId, count]) => ({ apiKeyId, count }));

    // Errors by status
    const statusCounts = new Map<number, number>();
    for (const req of requests.filter(r => r.responseStatus && r.responseStatus >= 400)) {
      statusCounts.set(req.responseStatus!, (statusCounts.get(req.responseStatus!) || 0) + 1);
    }

    const errorsByStatus = Array.from(statusCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([status, count]) => ({ status, count }));

    return {
      id: `metrics_${Date.now()}`,
      period: params.period,
      startDate,
      endDate,
      metrics: {
        totalRequests: requests.length,
        successfulRequests: successful,
        failedRequests: failed,
        avgResponseTime: responseTimes.length > 0 ? responseTimes.reduce((a, b) => a + b, 0) / responseTimes.length : 0,
        p95ResponseTime: sortedTimes[p95Index] || 0,
        p99ResponseTime: sortedTimes[p99Index] || 0,
        errorRate: requests.length > 0 ? failed / requests.length : 0,
        throttledRequests: Math.floor(requests.length * 0.02), // Simulated
      },
      topEndpoints,
      topApiKeys,
      errorsByStatus,
      createdAt: now.toISOString(),
    };
  }

  // ============================================================================
  // IP Management
  // ============================================================================

  async addIpToWhitelist(data: { apiKeyId: string; ipAddress: string; description?: string }): Promise<IpWhitelist> {
    const record = await this.base('IpWhitelist').create({
      apiKeyId: data.apiKeyId,
      ipAddress: data.ipAddress,
      description: data.description,
      isActive: true,
      createdAt: new Date().toISOString(),
    });

    return this.mapRecordToIpWhitelist(record);
  }

  async addIpToBlacklist(data: {
    ipAddress: string;
    reason: string;
    blockedBy: string;
    expiresAt?: string;
  }): Promise<IpBlacklist> {
    const record = await this.base('IpBlacklist').create({
      ipAddress: data.ipAddress,
      reason: data.reason,
      blockedBy: data.blockedBy,
      expiresAt: data.expiresAt,
      createdAt: new Date().toISOString(),
    });

    return this.mapRecordToIpBlacklist(record);
  }

  async isIpBlacklisted(ipAddress: string): Promise<boolean> {
    const records = await this.base('IpBlacklist')
      .select({
        filterByFormula: `{ipAddress} = '${ipAddress}'`,
        maxRecords: 1,
      })
      .all();

    if (records.length === 0) {
      return false;
    }

    const blacklist = this.mapRecordToIpBlacklist(records[0]);

    // Check if expired
    if (blacklist.expiresAt && new Date(blacklist.expiresAt) < new Date()) {
      return false;
    }

    return true;
  }

  // ============================================================================
  // Helper Methods
  // ============================================================================

  private generateApiKey(): string {
    return `yk_${crypto.randomBytes(24).toString('hex')}`;
  }

  private generateSecret(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  private mapRecordToApiKey(record: any): ApiKey {
    return {
      id: record.id,
      name: record.fields.name,
      key: record.fields.key,
      secret: record.fields.secret,
      userId: record.fields.userId,
      scopes: record.fields.scopes ? JSON.parse(record.fields.scopes) : [],
      rateLimit: record.fields.rateLimit
        ? JSON.parse(record.fields.rateLimit)
        : {
            requestsPerMinute: 60,
            requestsPerHour: 1000,
            requestsPerDay: 10000,
          },
      isActive: record.fields.isActive ?? true,
      expiresAt: record.fields.expiresAt,
      lastUsedAt: record.fields.lastUsedAt,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {},
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private mapRecordToApiRequest(record: any): ApiRequest {
    return {
      id: record.id,
      apiKeyId: record.fields.apiKeyId,
      userId: record.fields.userId,
      method: record.fields.method,
      path: record.fields.path,
      query: record.fields.query ? JSON.parse(record.fields.query) : undefined,
      headers: record.fields.headers ? JSON.parse(record.fields.headers) : undefined,
      body: record.fields.body ? JSON.parse(record.fields.body) : undefined,
      ipAddress: record.fields.ipAddress,
      userAgent: record.fields.userAgent,
      responseStatus: record.fields.responseStatus,
      responseTime: record.fields.responseTime,
      error: record.fields.error,
      timestamp: record.fields.timestamp,
    };
  }

  private mapRecordToRoute(record: any): Route {
    return {
      id: record.id,
      path: record.fields.path,
      method: record.fields.method,
      destination: record.fields.destination,
      isActive: record.fields.isActive ?? true,
      requiresAuth: record.fields.requiresAuth ?? true,
      rateLimit: record.fields.rateLimit ? JSON.parse(record.fields.rateLimit) : undefined,
      transformRequest: record.fields.transformRequest ?? false,
      transformResponse: record.fields.transformResponse ?? false,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {},
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private mapRecordToIpWhitelist(record: any): IpWhitelist {
    return {
      id: record.id,
      apiKeyId: record.fields.apiKeyId,
      ipAddress: record.fields.ipAddress,
      description: record.fields.description,
      isActive: record.fields.isActive ?? true,
      createdAt: record.fields.createdAt,
    };
  }

  private mapRecordToIpBlacklist(record: any): IpBlacklist {
    return {
      id: record.id,
      ipAddress: record.fields.ipAddress,
      reason: record.fields.reason,
      blockedBy: record.fields.blockedBy,
      expiresAt: record.fields.expiresAt,
      createdAt: record.fields.createdAt,
    };
  }

  async clearCache(): Promise<void> {
    this.apiKeysCache.clear();
    this.rateLimitCache.clear();
  }
}

export const gatewayService = new GatewayService();
