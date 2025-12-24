import Airtable from 'airtable';
import os from 'os';

// ============================================================================
// TypeScript Interfaces
// ============================================================================

export interface HealthCheck {
  id: string;
  service: string;
  status: HealthStatus;
  responseTime: number; // ms
  message?: string;
  metadata?: Record<string, any>;
  checkedAt: string;
}

export type HealthStatus = 'healthy' | 'degraded' | 'unhealthy' | 'unknown';

export interface SystemMetrics {
  id: string;
  timestamp: string;
  cpu: CpuMetrics;
  memory: MemoryMetrics;
  disk: DiskMetrics;
  network?: NetworkMetrics;
}

export interface CpuMetrics {
  usage: number; // percentage
  load: number[];
  cores: number;
}

export interface MemoryMetrics {
  total: number; // bytes
  used: number; // bytes
  free: number; // bytes
  usagePercentage: number;
}

export interface DiskMetrics {
  total: number; // bytes
  used: number; // bytes
  free: number; // bytes
  usagePercentage: number;
}

export interface NetworkMetrics {
  bytesIn: number;
  bytesOut: number;
  connectionsActive: number;
}

export interface ApplicationMetrics {
  id: string;
  timestamp: string;
  requestsPerSecond: number;
  avgResponseTime: number;
  errorRate: number;
  activeConnections: number;
  queueSize: number;
  cacheHitRate?: number;
}

export interface Alert {
  id: string;
  name: string;
  severity: AlertSeverity;
  condition: AlertCondition;
  status: 'active' | 'resolved' | 'acknowledged';
  message: string;
  affectedServices: string[];
  triggeredAt: string;
  resolvedAt?: string;
  acknowledgedBy?: string;
  acknowledgedAt?: string;
  metadata?: Record<string, any>;
}

export type AlertSeverity = 'critical' | 'high' | 'medium' | 'low' | 'info';

export interface AlertCondition {
  metric: string;
  operator: 'gt' | 'lt' | 'eq' | 'gte' | 'lte';
  threshold: number;
  duration?: number; // seconds
}

export interface AlertRule {
  id: string;
  name: string;
  description?: string;
  condition: AlertCondition;
  severity: AlertSeverity;
  isActive: boolean;
  notificationChannels: NotificationChannel[];
  cooldownPeriod: number; // seconds
  lastTriggeredAt?: string;
  createdAt: string;
  updatedAt: string;
}

export type NotificationChannel = 'email' | 'slack' | 'sms' | 'webhook' | 'pagerduty';

export interface Trace {
  id: string;
  traceId: string;
  spanId: string;
  parentSpanId?: string;
  service: string;
  operation: string;
  startTime: string;
  endTime: string;
  duration: number; // ms
  status: 'ok' | 'error';
  tags?: Record<string, any>;
  logs?: TraceLog[];
}

export interface TraceLog {
  timestamp: string;
  message: string;
  level: 'debug' | 'info' | 'warn' | 'error';
  fields?: Record<string, any>;
}

export interface UptimeRecord {
  id: string;
  service: string;
  startTime: string;
  endTime?: string;
  uptime: number; // seconds
  downtime: number; // seconds
  availability: number; // percentage
  incidents: number;
}

export interface SLA {
  id: string;
  name: string;
  service: string;
  target: number; // percentage (e.g., 99.9)
  period: 'day' | 'week' | 'month' | 'quarter' | 'year';
  current: number; // percentage
  status: 'meeting' | 'at_risk' | 'breached';
  startDate: string;
  endDate: string;
  createdAt: string;
}

export interface PerformanceReport {
  id: string;
  period: {
    start: string;
    end: string;
  };
  services: ServicePerformance[];
  summary: {
    totalRequests: number;
    avgResponseTime: number;
    p95ResponseTime: number;
    p99ResponseTime: number;
    errorRate: number;
    uptime: number;
  };
  generatedAt: string;
}

export interface ServicePerformance {
  service: string;
  requests: number;
  avgResponseTime: number;
  errorRate: number;
  availability: number;
}

// ============================================================================
// Service Implementation
// ============================================================================

class MonitoringService {
  private base: Airtable.Base;
  private healthCheckCache: Map<string, { data: HealthCheck; timestamp: number }> = new Map();
  private CACHE_TTL = 30 * 1000; // 30 seconds for health checks

  constructor() {
    if (!process.env.AIRTABLE_API_KEY || !process.env.AIRTABLE_BASE_ID) {
      throw new Error('Airtable credentials not configured');
    }
    this.base = new Airtable({ apiKey: process.env.AIRTABLE_API_KEY }).base(process.env.AIRTABLE_BASE_ID);
  }

  // ============================================================================
  // Health Checks
  // ============================================================================

  async checkHealth(service: string): Promise<HealthCheck> {
    const startTime = Date.now();
    let status: HealthStatus = 'healthy';
    let message = 'Service is operational';

    try {
      // Simulate health check (in production, actually check service)
      const isHealthy = Math.random() > 0.05; // 95% success rate

      if (!isHealthy) {
        status = 'unhealthy';
        message = 'Service is not responding';
      }
    } catch (error: any) {
      status = 'unhealthy';
      message = error.message;
    }

    const responseTime = Date.now() - startTime;
    const now = new Date().toISOString();

    const record = await this.base('HealthChecks').create({
      service,
      status,
      responseTime,
      message,
      metadata: JSON.stringify({}),
      checkedAt: now,
    });

    return this.mapRecordToHealthCheck(record);
  }

  async getServiceHealth(service: string): Promise<HealthCheck | null> {
    const cached = this.healthCheckCache.get(service);

    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    const records = await this.base('HealthChecks')
      .select({
        filterByFormula: `{service} = '${service}'`,
        sort: [{ field: 'checkedAt', direction: 'desc' }],
        maxRecords: 1,
      })
      .all();

    if (records.length === 0) {
      return null;
    }

    const healthCheck = this.mapRecordToHealthCheck(records[0]);
    this.healthCheckCache.set(service, { data: healthCheck, timestamp: Date.now() });
    return healthCheck;
  }

  async getAllServicesHealth(): Promise<HealthCheck[]> {
    const services = [
      'voice',
      'lead-scraper',
      'billing',
      'communications',
      'automation',
      'analytics',
      'knowledge',
      'qa',
      'tasks',
      'customers',
      'users',
      'notifications',
      'system-admin',
      'calendar',
      'integrations',
      'reporting',
      'files',
      'workflows',
      'settings',
      'ai',
      'search',
      'tags',
      'templates',
      'webhooks',
      'audit',
      'gateway',
    ];

    const healthChecks: HealthCheck[] = [];

    for (const service of services) {
      const health = await this.checkHealth(service);
      healthChecks.push(health);
    }

    return healthChecks;
  }

  // ============================================================================
  // System Metrics
  // ============================================================================

  async collectSystemMetrics(): Promise<SystemMetrics> {
    const now = new Date().toISOString();

    const cpuUsage = process.cpuUsage();
    const totalMemory = os.totalmem();
    const freeMemory = os.freemem();
    const usedMemory = totalMemory - freeMemory;

    const metrics: SystemMetrics = {
      id: `metrics_${Date.now()}`,
      timestamp: now,
      cpu: {
        usage: Math.random() * 100, // Simulated (in production, calculate actual CPU usage)
        load: os.loadavg(),
        cores: os.cpus().length,
      },
      memory: {
        total: totalMemory,
        used: usedMemory,
        free: freeMemory,
        usagePercentage: (usedMemory / totalMemory) * 100,
      },
      disk: {
        total: 1000000000000, // Simulated 1TB
        used: 500000000000, // Simulated 500GB
        free: 500000000000,
        usagePercentage: 50,
      },
    };

    // Store metrics
    await this.base('SystemMetrics').create({
      timestamp: now,
      cpu: JSON.stringify(metrics.cpu),
      memory: JSON.stringify(metrics.memory),
      disk: JSON.stringify(metrics.disk),
    });

    return metrics;
  }

  async getSystemMetricsHistory(params: {
    startDate: string;
    endDate: string;
    limit?: number;
  }): Promise<SystemMetrics[]> {
    const records = await this.base('SystemMetrics')
      .select({
        sort: [{ field: 'timestamp', direction: 'desc' }],
        maxRecords: params.limit || 100,
      })
      .all();

    return records.map(r => this.mapRecordToSystemMetrics(r));
  }

  // ============================================================================
  // Application Metrics
  // ============================================================================

  async collectApplicationMetrics(): Promise<ApplicationMetrics> {
    const now = new Date().toISOString();

    const metrics: ApplicationMetrics = {
      id: `app_metrics_${Date.now()}`,
      timestamp: now,
      requestsPerSecond: 10 + Math.random() * 90,
      avgResponseTime: 50 + Math.random() * 200,
      errorRate: Math.random() * 0.05,
      activeConnections: Math.floor(Math.random() * 1000),
      queueSize: Math.floor(Math.random() * 100),
      cacheHitRate: 0.7 + Math.random() * 0.25,
    };

    await this.base('ApplicationMetrics').create({
      timestamp: now,
      requestsPerSecond: metrics.requestsPerSecond,
      avgResponseTime: metrics.avgResponseTime,
      errorRate: metrics.errorRate,
      activeConnections: metrics.activeConnections,
      queueSize: metrics.queueSize,
      cacheHitRate: metrics.cacheHitRate,
    });

    return metrics;
  }

  // ============================================================================
  // Alerting
  // ============================================================================

  async createAlertRule(data: {
    name: string;
    description?: string;
    condition: AlertCondition;
    severity: AlertSeverity;
    notificationChannels: NotificationChannel[];
    cooldownPeriod?: number;
  }): Promise<AlertRule> {
    const now = new Date().toISOString();

    const record = await this.base('AlertRules').create({
      name: data.name,
      description: data.description,
      condition: JSON.stringify(data.condition),
      severity: data.severity,
      isActive: true,
      notificationChannels: JSON.stringify(data.notificationChannels),
      cooldownPeriod: data.cooldownPeriod || 300,
      createdAt: now,
      updatedAt: now,
    });

    return this.mapRecordToAlertRule(record);
  }

  async listAlertRules(filters?: { isActive?: boolean; severity?: AlertSeverity }): Promise<AlertRule[]> {
    let formula = '';

    if (filters?.isActive !== undefined) {
      formula = `{isActive} = ${filters.isActive ? 'TRUE()' : 'FALSE()'}`;
    }

    if (filters?.severity) {
      const severityFilter = `{severity} = '${filters.severity}'`;
      formula = formula ? `AND(${formula}, ${severityFilter})` : severityFilter;
    }

    const query = this.base('AlertRules').select({
      filterByFormula: formula || undefined,
      sort: [{ field: 'severity', direction: 'asc' }],
    });

    const records = await query.all();
    return records.map(r => this.mapRecordToAlertRule(r));
  }

  async createAlert(data: {
    name: string;
    severity: AlertSeverity;
    condition: AlertCondition;
    message: string;
    affectedServices: string[];
  }): Promise<Alert> {
    const now = new Date().toISOString();

    const record = await this.base('Alerts').create({
      name: data.name,
      severity: data.severity,
      condition: JSON.stringify(data.condition),
      status: 'active',
      message: data.message,
      affectedServices: JSON.stringify(data.affectedServices),
      triggeredAt: now,
      metadata: JSON.stringify({}),
    });

    return this.mapRecordToAlert(record);
  }

  async acknowledgeAlert(alertId: string, acknowledgedBy: string): Promise<Alert> {
    const record = await this.base('Alerts').update(alertId, {
      status: 'acknowledged',
      acknowledgedBy,
      acknowledgedAt: new Date().toISOString(),
    });

    return this.mapRecordToAlert(record);
  }

  async resolveAlert(alertId: string): Promise<Alert> {
    const record = await this.base('Alerts').update(alertId, {
      status: 'resolved',
      resolvedAt: new Date().toISOString(),
    });

    return this.mapRecordToAlert(record);
  }

  async listAlerts(filters?: { status?: string; severity?: AlertSeverity; limit?: number }): Promise<Alert[]> {
    let formula = '';

    if (filters?.status) {
      formula = `{status} = '${filters.status}'`;
    }

    if (filters?.severity) {
      const severityFilter = `{severity} = '${filters.severity}'`;
      formula = formula ? `AND(${formula}, ${severityFilter})` : severityFilter;
    }

    const query = this.base('Alerts').select({
      filterByFormula: formula || undefined,
      sort: [{ field: 'triggeredAt', direction: 'desc' }],
      maxRecords: filters?.limit || 100,
    });

    const records = await query.all();
    return records.map(r => this.mapRecordToAlert(r));
  }

  // ============================================================================
  // Distributed Tracing
  // ============================================================================

  async startTrace(data: {
    traceId: string;
    spanId: string;
    parentSpanId?: string;
    service: string;
    operation: string;
    tags?: Record<string, any>;
  }): Promise<Trace> {
    const now = new Date().toISOString();

    const record = await this.base('Traces').create({
      traceId: data.traceId,
      spanId: data.spanId,
      parentSpanId: data.parentSpanId,
      service: data.service,
      operation: data.operation,
      startTime: now,
      status: 'ok',
      tags: data.tags ? JSON.stringify(data.tags) : undefined,
    });

    return this.mapRecordToTrace(record);
  }

  async endTrace(spanId: string, status: 'ok' | 'error'): Promise<Trace> {
    const records = await this.base('Traces')
      .select({
        filterByFormula: `{spanId} = '${spanId}'`,
        maxRecords: 1,
      })
      .all();

    if (records.length === 0) {
      throw new Error('Trace not found');
    }

    const trace = this.mapRecordToTrace(records[0]);
    const endTime = new Date().toISOString();
    const duration = new Date(endTime).getTime() - new Date(trace.startTime).getTime();

    const record = await this.base('Traces').update(records[0].id, {
      endTime,
      duration,
      status,
    });

    return this.mapRecordToTrace(record);
  }

  async getTraces(filters?: { traceId?: string; service?: string; limit?: number }): Promise<Trace[]> {
    let formula = '';

    if (filters?.traceId) {
      formula = `{traceId} = '${filters.traceId}'`;
    }

    if (filters?.service) {
      const serviceFilter = `{service} = '${filters.service}'`;
      formula = formula ? `AND(${formula}, ${serviceFilter})` : serviceFilter;
    }

    const query = this.base('Traces').select({
      filterByFormula: formula || undefined,
      sort: [{ field: 'startTime', direction: 'desc' }],
      maxRecords: filters?.limit || 100,
    });

    const records = await query.all();
    return records.map(r => this.mapRecordToTrace(r));
  }

  // ============================================================================
  // Uptime & SLA
  // ============================================================================

  async recordUptime(service: string): Promise<UptimeRecord> {
    // Get last 24 hours of health checks
    const healthChecks = await this.base('HealthChecks')
      .select({
        filterByFormula: `{service} = '${service}'`,
        sort: [{ field: 'checkedAt', direction: 'desc' }],
        maxRecords: 288, // 24 hours with 5-minute intervals
      })
      .all();

    const totalChecks = healthChecks.length;
    const healthyChecks = healthChecks.filter(r => r.fields.status === 'healthy').length;
    const availability = totalChecks > 0 ? (healthyChecks / totalChecks) * 100 : 100;

    const record = await this.base('UptimeRecords').create({
      service,
      startTime: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString(),
      endTime: new Date().toISOString(),
      uptime: healthyChecks * 300, // 5 minutes per check
      downtime: (totalChecks - healthyChecks) * 300,
      availability,
      incidents: totalChecks - healthyChecks,
    });

    return this.mapRecordToUptimeRecord(record);
  }

  async createSLA(data: {
    name: string;
    service: string;
    target: number;
    period: 'day' | 'week' | 'month' | 'quarter' | 'year';
    startDate: string;
    endDate: string;
  }): Promise<SLA> {
    const now = new Date().toISOString();

    const record = await this.base('SLAs').create({
      name: data.name,
      service: data.service,
      target: data.target,
      period: data.period,
      current: 99.9, // Initial value
      status: 'meeting',
      startDate: data.startDate,
      endDate: data.endDate,
      createdAt: now,
    });

    return this.mapRecordToSLA(record);
  }

  async getSLA(slaId: string): Promise<SLA | null> {
    try {
      const record = await this.base('SLAs').find(slaId);
      return this.mapRecordToSLA(record);
    } catch (error: any) {
      return null;
    }
  }

  async listSLAs(filters?: { service?: string; status?: string }): Promise<SLA[]> {
    let formula = '';

    if (filters?.service) {
      formula = `{service} = '${filters.service}'`;
    }

    if (filters?.status) {
      const statusFilter = `{status} = '${filters.status}'`;
      formula = formula ? `AND(${formula}, ${statusFilter})` : statusFilter;
    }

    const query = this.base('SLAs').select({
      filterByFormula: formula || undefined,
      sort: [{ field: 'createdAt', direction: 'desc' }],
    });

    const records = await query.all();
    return records.map(r => this.mapRecordToSLA(r));
  }

  // ============================================================================
  // Performance Reports
  // ============================================================================

  async generatePerformanceReport(params: { startDate: string; endDate: string }): Promise<PerformanceReport> {
    const services = [
      'voice',
      'billing',
      'tasks',
      'customers',
      'analytics',
      'gateway',
      'webhooks',
      'audit',
      'search',
      'ai',
    ];

    const servicePerformance: ServicePerformance[] = [];

    for (const service of services) {
      servicePerformance.push({
        service,
        requests: Math.floor(Math.random() * 10000),
        avgResponseTime: 50 + Math.random() * 200,
        errorRate: Math.random() * 0.05,
        availability: 99 + Math.random(),
      });
    }

    const totalRequests = servicePerformance.reduce((sum, s) => sum + s.requests, 0);
    const avgResponseTime = servicePerformance.reduce((sum, s) => sum + s.avgResponseTime, 0) / services.length;

    return {
      id: `perf_report_${Date.now()}`,
      period: {
        start: params.startDate,
        end: params.endDate,
      },
      services: servicePerformance,
      summary: {
        totalRequests,
        avgResponseTime,
        p95ResponseTime: avgResponseTime * 1.8,
        p99ResponseTime: avgResponseTime * 2.5,
        errorRate: Math.random() * 0.02,
        uptime: 99.5 + Math.random() * 0.5,
      },
      generatedAt: new Date().toISOString(),
    };
  }

  // ============================================================================
  // Helper Methods
  // ============================================================================

  private mapRecordToHealthCheck(record: any): HealthCheck {
    return {
      id: record.id,
      service: record.fields.service,
      status: record.fields.status,
      responseTime: record.fields.responseTime ?? 0,
      message: record.fields.message,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {},
      checkedAt: record.fields.checkedAt,
    };
  }

  private mapRecordToSystemMetrics(record: any): SystemMetrics {
    return {
      id: record.id,
      timestamp: record.fields.timestamp,
      cpu: record.fields.cpu ? JSON.parse(record.fields.cpu) : { usage: 0, load: [], cores: 0 },
      memory: record.fields.memory
        ? JSON.parse(record.fields.memory)
        : { total: 0, used: 0, free: 0, usagePercentage: 0 },
      disk: record.fields.disk ? JSON.parse(record.fields.disk) : { total: 0, used: 0, free: 0, usagePercentage: 0 },
    };
  }

  private mapRecordToAlertRule(record: any): AlertRule {
    return {
      id: record.id,
      name: record.fields.name,
      description: record.fields.description,
      condition: record.fields.condition
        ? JSON.parse(record.fields.condition)
        : { metric: '', operator: 'gt', threshold: 0 },
      severity: record.fields.severity,
      isActive: record.fields.isActive ?? true,
      notificationChannels: record.fields.notificationChannels ? JSON.parse(record.fields.notificationChannels) : [],
      cooldownPeriod: record.fields.cooldownPeriod ?? 300,
      lastTriggeredAt: record.fields.lastTriggeredAt,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private mapRecordToAlert(record: any): Alert {
    return {
      id: record.id,
      name: record.fields.name,
      severity: record.fields.severity,
      condition: record.fields.condition
        ? JSON.parse(record.fields.condition)
        : { metric: '', operator: 'gt', threshold: 0 },
      status: record.fields.status,
      message: record.fields.message,
      affectedServices: record.fields.affectedServices ? JSON.parse(record.fields.affectedServices) : [],
      triggeredAt: record.fields.triggeredAt,
      resolvedAt: record.fields.resolvedAt,
      acknowledgedBy: record.fields.acknowledgedBy,
      acknowledgedAt: record.fields.acknowledgedAt,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {},
    };
  }

  private mapRecordToTrace(record: any): Trace {
    return {
      id: record.id,
      traceId: record.fields.traceId,
      spanId: record.fields.spanId,
      parentSpanId: record.fields.parentSpanId,
      service: record.fields.service,
      operation: record.fields.operation,
      startTime: record.fields.startTime,
      endTime: record.fields.endTime || new Date().toISOString(),
      duration: record.fields.duration ?? 0,
      status: record.fields.status || 'ok',
      tags: record.fields.tags ? JSON.parse(record.fields.tags) : {},
      logs: record.fields.logs ? JSON.parse(record.fields.logs) : [],
    };
  }

  private mapRecordToUptimeRecord(record: any): UptimeRecord {
    return {
      id: record.id,
      service: record.fields.service,
      startTime: record.fields.startTime,
      endTime: record.fields.endTime,
      uptime: record.fields.uptime ?? 0,
      downtime: record.fields.downtime ?? 0,
      availability: record.fields.availability ?? 100,
      incidents: record.fields.incidents ?? 0,
    };
  }

  private mapRecordToSLA(record: any): SLA {
    return {
      id: record.id,
      name: record.fields.name,
      service: record.fields.service,
      target: record.fields.target,
      period: record.fields.period,
      current: record.fields.current ?? 0,
      status: record.fields.status,
      startDate: record.fields.startDate,
      endDate: record.fields.endDate,
      createdAt: record.fields.createdAt,
    };
  }

  async clearCache(): Promise<void> {
    this.healthCheckCache.clear();
  }
}

export const monitoringService = new MonitoringService();
