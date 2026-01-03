/**
 * Analytics Service
 * Business intelligence and reporting for YoBot Command Center
 *
 * Features:
 * - Platform-wide metrics
 * - Module-specific analytics
 * - Time-series data aggregation
 * - Performance tracking
 * - User behavior analytics
 */

import { db } from '../db.js';
import { users, callLogs, metrics as metricsTable } from '../../shared/schema.js';
import { sql, eq, and, gte, lte, count, avg, sum, desc } from 'drizzle-orm';
import { redisCache } from '../modules/cache/redisCache.js';

// ============================================================================
// TYPES
// ============================================================================

export interface PlatformMetrics {
  totalUsers: number;
  activeUsers: number;
  totalCalls: number;
  totalRevenue: number;
  apiCalls: number;
  uptime: number;
  timestamp: Date;
}

export interface ModuleMetrics {
  module: string;
  apiCalls: number;
  errorRate: number;
  avgResponseTime: number;
  activeUsers: number;
}

export interface TimeSeriesData {
  timestamp: Date;
  value: number;
  label?: string;
}

export interface UserBehaviorMetrics {
  userId: string;
  sessionCount: number;
  avgSessionDuration: number;
  lastActive: Date;
  featuresUsed: string[];
  activityScore: number;
}

export interface AnalyticsQuery {
  module?: string;
  startDate?: Date;
  endDate?: Date;
  groupBy?: 'hour' | 'day' | 'week' | 'month';
  limit?: number;
}

// ============================================================================
// ANALYTICS SERVICE
// ============================================================================

class AnalyticsService {
  private readonly CACHE_TTL = 300; // 5 minutes

  // ============================================================================
  // PLATFORM METRICS
  // ============================================================================

  /**
   * Get overall platform metrics
   */
  async getPlatformMetrics(): Promise<PlatformMetrics> {
    const cacheKey = 'platform:metrics';

    return await redisCache.getOrSet(
      cacheKey,
      async () => {
        const [totalUsersResult] = await db.select({ count: count() }).from(users);

        const [activeUsersResult] = await db
          .select({ count: count() })
          .from(users)
          .where(
            and(
              eq(users.isActive, true),
              gte(users.lastLogin, new Date(Date.now() - 30 * 24 * 60 * 60 * 1000))
            )
          );

        const [totalCallsResult] = await db.select({ count: count() }).from(callLogs);

        const metrics: PlatformMetrics = {
          totalUsers: totalUsersResult?.count || 0,
          activeUsers: activeUsersResult?.count || 0,
          totalCalls: totalCallsResult?.count || 0,
          totalRevenue: 0, // TODO: Calculate from billing data
          apiCalls: await this.getAPICallCount(),
          uptime: process.uptime(),
          timestamp: new Date(),
        };

        return metrics;
      },
      { ttl: this.CACHE_TTL, namespace: 'analytics' }
    );
  }

  /**
   * Get module-specific metrics
   */
  async getModuleMetrics(module: string): Promise<ModuleMetrics> {
    const cacheKey = `module:${module}:metrics`;

    return await redisCache.getOrSet(
      cacheKey,
      async () => {
        const metrics: ModuleMetrics = {
          module,
          apiCalls: await this.getAPICallCount(module),
          errorRate: await this.getErrorRate(module),
          avgResponseTime: await this.getAvgResponseTime(module),
          activeUsers: await this.getModuleActiveUsers(module),
        };

        return metrics;
      },
      { ttl: this.CACHE_TTL, namespace: 'analytics' }
    );
  }

  /**
   * Get time-series data for a metric
   */
  async getTimeSeriesData(query: AnalyticsQuery): Promise<TimeSeriesData[]> {
    const { module, startDate, endDate, groupBy = 'day', limit = 30 } = query;

    const start = startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate || new Date();

    const cacheKey = `timeseries:${module}:${groupBy}:${start.getTime()}-${end.getTime()}`;

    return await redisCache.getOrSet(
      cacheKey,
      async () => {
        // This would be implemented with actual time-series queries
        // For now, return sample data
        const data: TimeSeriesData[] = [];
        const interval = this.getIntervalMs(groupBy);
        const points = Math.min(limit, Math.ceil((end.getTime() - start.getTime()) / interval));

        for (let i = 0; i < points; i++) {
          data.push({
            timestamp: new Date(start.getTime() + i * interval),
            value: Math.floor(Math.random() * 100),
          });
        }

        return data;
      },
      { ttl: this.CACHE_TTL, namespace: 'analytics' }
    );
  }

  /**
   * Get user behavior metrics
   */
  async getUserBehaviorMetrics(userId: string): Promise<UserBehaviorMetrics> {
    const cacheKey = `user:${userId}:behavior`;

    return await redisCache.getOrSet(
      cacheKey,
      async () => {
        const [user] = await db
          .select()
          .from(users)
          .where(eq(users.id, parseInt(userId)))
          .limit(1);

        if (!user) {
          throw new Error('User not found');
        }

        const metrics: UserBehaviorMetrics = {
          userId,
          sessionCount: 0, // TODO: Implement session tracking
          avgSessionDuration: 0,
          lastActive: user.lastLogin || new Date(),
          featuresUsed: [], // TODO: Track feature usage
          activityScore: this.calculateActivityScore(user),
        };

        return metrics;
      },
      { ttl: this.CACHE_TTL, namespace: 'analytics' }
    );
  }

  // ============================================================================
  // FIELD SERVICE ANALYTICS
  // ============================================================================

  /**
   * Get field service analytics
   */
  async getFieldServiceAnalytics(query: AnalyticsQuery) {
    const cacheKey = 'field-service:analytics';

    return await redisCache.getOrSet(
      cacheKey,
      async () => {
        return {
          totalJobs: 0, // TODO: Query from field service module
          completedJobs: 0,
          activeJobs: 0,
          avgCompletionTime: 0,
          technicianUtilization: 0,
          revenue: 0,
          customerSatisfaction: 0,
        };
      },
      { ttl: this.CACHE_TTL, namespace: 'analytics', tags: ['field-service'] }
    );
  }

  // ============================================================================
  // LEGAL ANALYTICS
  // ============================================================================

  /**
   * Get legal module analytics
   */
  async getLegalAnalytics(query: AnalyticsQuery) {
    const cacheKey = 'legal:analytics';

    return await redisCache.getOrSet(
      cacheKey,
      async () => {
        return {
          totalMatters: 0, // TODO: Query from legal module
          activeMatters: 0,
          closedMatters: 0,
          totalBillableHours: 0,
          totalRevenue: 0,
          avgMatterDuration: 0,
          practiceAreaBreakdown: {},
        };
      },
      { ttl: this.CACHE_TTL, namespace: 'analytics', tags: ['legal'] }
    );
  }

  // ============================================================================
  // PERFORMANCE ANALYTICS
  // ============================================================================

  /**
   * Get system performance metrics
   */
  async getPerformanceMetrics() {
    const cacheKey = 'performance:metrics';

    return await redisCache.getOrSet(
      cacheKey,
      async () => {
        const cacheStats = await redisCache.getStats();

        return {
          cache: {
            hitRate: cacheStats.hitRate,
            keys: cacheStats.keys,
            memory: cacheStats.memory,
          },
          api: {
            totalRequests: await this.getAPICallCount(),
            errorRate: await this.getErrorRate(),
            avgResponseTime: await this.getAvgResponseTime(),
          },
          database: {
            activeConnections: 0, // TODO: Get from DB pool
            queryCount: 0,
            avgQueryTime: 0,
          },
          server: {
            uptime: process.uptime(),
            memoryUsage: process.memoryUsage(),
            cpuUsage: process.cpuUsage(),
          },
        };
      },
      { ttl: 60, namespace: 'analytics' } // 1 minute TTL for performance data
    );
  }

  // ============================================================================
  // REVENUE ANALYTICS
  // ============================================================================

  /**
   * Get revenue analytics
   */
  async getRevenueAnalytics(query: AnalyticsQuery) {
    const cacheKey = `revenue:analytics:${query.startDate}-${query.endDate}`;

    return await redisCache.getOrSet(
      cacheKey,
      async () => {
        return {
          totalRevenue: 0, // TODO: Aggregate from billing modules
          revenueByModule: {
            fieldService: 0,
            legal: 0,
          },
          revenueGrowth: 0,
          averageTransactionValue: 0,
          topCustomers: [],
        };
      },
      { ttl: this.CACHE_TTL, namespace: 'analytics' }
    );
  }

  // ============================================================================
  // CUSTOM METRICS
  // ============================================================================

  /**
   * Record custom metric
   */
  async recordMetric(metric: {
    name: string;
    value: number;
    module?: string;
    tags?: Record<string, string>;
  }): Promise<void> {
    // Store in database
    await db.insert(metricsTable).values({
      name: metric.name,
      value: metric.value,
      module: metric.module,
      tags: metric.tags ? JSON.stringify(metric.tags) : null,
      timestamp: new Date(),
    });

    // Invalidate related caches
    await redisCache.invalidateByTags(['analytics', metric.module || ''].filter(Boolean));
  }

  /**
   * Get custom metrics
   */
  async getCustomMetrics(name: string, query: AnalyticsQuery): Promise<TimeSeriesData[]> {
    const { startDate, endDate, groupBy = 'day' } = query;

    const start = startDate || new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate || new Date();

    const results = await db
      .select({
        timestamp: metricsTable.timestamp,
        value: avg(metricsTable.value),
      })
      .from(metricsTable)
      .where(
        and(
          eq(metricsTable.name, name),
          gte(metricsTable.timestamp, start),
          lte(metricsTable.timestamp, end)
        )
      )
      .groupBy(metricsTable.timestamp)
      .orderBy(desc(metricsTable.timestamp))
      .limit(query.limit || 100);

    return results.map(r => ({
      timestamp: r.timestamp,
      value: Number(r.value) || 0,
    }));
  }

  // ============================================================================
  // HELPER METHODS
  // ============================================================================

  private async getAPICallCount(module?: string): Promise<number> {
    // TODO: Implement actual API call tracking
    return Math.floor(Math.random() * 10000);
  }

  private async getErrorRate(module?: string): Promise<number> {
    // TODO: Calculate from logs
    return Math.random() * 0.05; // 0-5%
  }

  private async getAvgResponseTime(module?: string): Promise<number> {
    // TODO: Calculate from request logs
    return Math.floor(Math.random() * 500); // 0-500ms
  }

  private async getModuleActiveUsers(module: string): Promise<number> {
    // TODO: Track module usage
    return Math.floor(Math.random() * 100);
  }

  private calculateActivityScore(user: any): number {
    const daysSinceLastLogin = user.lastLogin
      ? Math.floor((Date.now() - new Date(user.lastLogin).getTime()) / (1000 * 60 * 60 * 24))
      : 999;

    if (daysSinceLastLogin === 0) return 100;
    if (daysSinceLastLogin <= 7) return 80;
    if (daysSinceLastLogin <= 30) return 60;
    if (daysSinceLastLogin <= 90) return 40;
    return 20;
  }

  private getIntervalMs(groupBy: string): number {
    switch (groupBy) {
      case 'hour':
        return 60 * 60 * 1000;
      case 'day':
        return 24 * 60 * 60 * 1000;
      case 'week':
        return 7 * 24 * 60 * 60 * 1000;
      case 'month':
        return 30 * 24 * 60 * 60 * 1000;
      default:
        return 24 * 60 * 60 * 1000;
    }
  }

  /**
   * Clear analytics cache
   */
  async clearCache(): Promise<void> {
    await redisCache.invalidateByTags(['analytics']);
  }
}

// ============================================================================
// SINGLETON EXPORT
// ============================================================================

export const analyticsService = new AnalyticsService();
export default analyticsService;
