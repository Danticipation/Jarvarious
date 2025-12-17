import Airtable from 'airtable';

const airtableApiKey = process.env.AIRTABLE_API_KEY || '';
const commandCenterBaseId = process.env.COMMAND_CENTER_BASE_ID || '';

const base = new Airtable({ apiKey: airtableApiKey }).base(commandCenterBaseId);

// ============================================================================
// TYPES
// ============================================================================

export interface AuditLog {
  logId?: string;
  userId?: string;
  action: string;
  resourceType: string;
  resourceId?: string;
  details?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  status: 'success' | 'failure' | 'error';
  timestamp?: string;
}

export interface SystemEvent {
  eventId?: string;
  module: string;
  eventType: string;
  trigger?: string;
  data?: Record<string, any>;
  timestamp?: string;
}

export interface DashboardMetrics {
  calls: {
    total: number;
    active: number;
    completed: number;
    failed: number;
    successRate: string;
  };
  leads: {
    total: number;
    qualified: number;
    conversionRate: string;
  };
  revenue: {
    totalRevenue: number;
    monthlyRecurring: number;
    annualRecurring: number;
    outstandingInvoices: number;
  };
  automations: {
    total: number;
    active: number;
    executions: number;
    successRate: string;
  };
  communications: {
    emailsSent: number;
    smsSent: number;
    emailDeliveryRate: string;
    smsDeliveryRate: string;
  };
  system: {
    uptime: string;
    responseTime: string;
    errorRate: string;
  };
}

export interface LiveActivity {
  activeCalls: any[];
  recentLeads: any[];
  recentTasks: any[];
  systemEvents: any[];
  timestamp: string;
}

export interface SystemHealth {
  status: 'healthy' | 'degraded' | 'unhealthy';
  components: {
    database: ComponentHealth;
    apis: ComponentHealth;
    services: ComponentHealth;
  };
  timestamp: string;
}

export interface ComponentHealth {
  status: 'healthy' | 'degraded' | 'unhealthy';
  responseTime?: number;
  message?: string;
  details?: Record<string, any>;
}

export interface AutomationPerformance {
  totalExecutions: number;
  successfulExecutions: number;
  failedExecutions: number;
  successRate: string;
  avgExecutionTime: string;
  topAutomations: Array<{
    name: string;
    executions: number;
    successRate: string;
  }>;
  recentExecutions: any[];
}

export interface MemoryActivity {
  usage: {
    heapUsed: number;
    heapTotal: number;
    external: number;
    arrayBuffers: number;
  };
  uptime: number;
  activeConnections: number;
  recentActivity: any[];
}

// ============================================================================
// SYSTEM ADMIN SERVICE
// ============================================================================

class SystemAdminService {
  private dashboardCache: { data: DashboardMetrics; timestamp: number } | null = null;
  private readonly CACHE_TTL = 2 * 60 * 1000; // 2 minutes

  /**
   * Log audit event
   */
  async logAuditEvent(auditLog: AuditLog): Promise<{ success: boolean; logId?: string; error?: string }> {
    try {
      const now = new Date().toISOString();

      const record = await base('Audit_Logs').create([
        {
          fields: {
            user_id: auditLog.userId || 'system',
            action: auditLog.action,
            resource_type: auditLog.resourceType,
            resource_id: auditLog.resourceId || '',
            details: JSON.stringify(auditLog.details || {}),
            ip_address: auditLog.ipAddress || '',
            user_agent: auditLog.userAgent || '',
            status: auditLog.status,
            timestamp: now
          }
        }
      ]);

      const logId = record[0].id;
      console.log(`Audit log created: ${auditLog.action} on ${auditLog.resourceType}`);

      return { success: true, logId };

    } catch (error) {
      console.error('Error creating audit log:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create audit log'
      };
    }
  }

  /**
   * Get audit logs with filters
   */
  async getAuditLogs(filters: {
    userId?: string;
    action?: string;
    resourceType?: string;
    status?: string;
    startDate?: string;
    endDate?: string;
    limit?: number;
  } = {}): Promise<AuditLog[]> {
    try {
      const filterFormulas: string[] = [];

      if (filters.userId) {
        filterFormulas.push(`{user_id} = '${filters.userId}'`);
      }

      if (filters.action) {
        filterFormulas.push(`{action} = '${filters.action}'`);
      }

      if (filters.resourceType) {
        filterFormulas.push(`{resource_type} = '${filters.resourceType}'`);
      }

      if (filters.status) {
        filterFormulas.push(`{status} = '${filters.status}'`);
      }

      if (filters.startDate) {
        filterFormulas.push(`IS_AFTER({timestamp}, '${filters.startDate}')`);
      }

      if (filters.endDate) {
        filterFormulas.push(`IS_BEFORE({timestamp}, '${filters.endDate}')`);
      }

      const records = await base('Audit_Logs')
        .select({
          maxRecords: filters.limit || 100,
          filterByFormula: filterFormulas.length > 0 ? `AND(${filterFormulas.join(', ')})` : '',
          sort: [{ field: 'timestamp', direction: 'desc' }]
        })
        .all();

      return records.map(record => ({
        logId: record.id,
        userId: record.get('user_id') as string,
        action: record.get('action') as string,
        resourceType: record.get('resource_type') as string,
        resourceId: record.get('resource_id') as string,
        details: record.get('details') ? JSON.parse(record.get('details') as string) : {},
        ipAddress: record.get('ip_address') as string,
        userAgent: record.get('user_agent') as string,
        status: record.get('status') as AuditLog['status'],
        timestamp: record.get('timestamp') as string
      }));

    } catch (error) {
      console.error('Error fetching audit logs:', error);
      return [];
    }
  }

  /**
   * Log system event
   */
  async logSystemEvent(event: SystemEvent): Promise<{ success: boolean; eventId?: string; error?: string }> {
    try {
      const now = new Date().toISOString();

      const record = await base('System_Events').create([
        {
          fields: {
            module: event.module,
            event_type: event.eventType,
            trigger: event.trigger || '',
            data: JSON.stringify(event.data || {}),
            timestamp: now
          }
        }
      ]);

      const eventId = record[0].id;
      console.log(`System event logged: ${event.module} - ${event.eventType}`);

      return { success: true, eventId };

    } catch (error) {
      console.error('Error logging system event:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to log system event'
      };
    }
  }

  /**
   * Get dashboard metrics (aggregated from all modules)
   */
  async getDashboardMetrics(): Promise<DashboardMetrics> {
    // Check cache
    if (this.dashboardCache && Date.now() - this.dashboardCache.timestamp < this.CACHE_TTL) {
      return this.dashboardCache.data;
    }

    try {
      // Fetch call metrics from analytics or voice module
      const callMetrics = {
        total: 0,
        active: 0,
        completed: 0,
        failed: 0,
        successRate: '0%'
      };

      // Fetch lead metrics from lead-scraper or analytics
      const leadMetrics = {
        total: 0,
        qualified: 0,
        conversionRate: '0%'
      };

      // Fetch revenue metrics from billing module
      const revenueMetrics = {
        totalRevenue: 0,
        monthlyRecurring: 0,
        annualRecurring: 0,
        outstandingInvoices: 0
      };

      // Fetch automation metrics
      const automationMetrics = {
        total: 0,
        active: 0,
        executions: 0,
        successRate: '0%'
      };

      // Fetch communication metrics
      const commMetrics = {
        emailsSent: 0,
        smsSent: 0,
        emailDeliveryRate: '0%',
        smsDeliveryRate: '0%'
      };

      // System metrics
      const systemMetrics = {
        uptime: this.formatUptime(process.uptime()),
        responseTime: '0ms',
        errorRate: '0%'
      };

      const metrics: DashboardMetrics = {
        calls: callMetrics,
        leads: leadMetrics,
        revenue: revenueMetrics,
        automations: automationMetrics,
        communications: commMetrics,
        system: systemMetrics
      };

      // Cache the result
      this.dashboardCache = { data: metrics, timestamp: Date.now() };

      return metrics;

    } catch (error) {
      console.error('Error fetching dashboard metrics:', error);
      return {
        calls: { total: 0, active: 0, completed: 0, failed: 0, successRate: '0%' },
        leads: { total: 0, qualified: 0, conversionRate: '0%' },
        revenue: { totalRevenue: 0, monthlyRecurring: 0, annualRecurring: 0, outstandingInvoices: 0 },
        automations: { total: 0, active: 0, executions: 0, successRate: '0%' },
        communications: { emailsSent: 0, smsSent: 0, emailDeliveryRate: '0%', smsDeliveryRate: '0%' },
        system: { uptime: this.formatUptime(process.uptime()), responseTime: '0ms', errorRate: '0%' }
      };
    }
  }

  /**
   * Get live activity
   */
  async getLiveActivity(): Promise<LiveActivity> {
    try {
      // Get recent system events
      const systemEvents = await this.getRecentEvents(10);

      return {
        activeCalls: [],
        recentLeads: [],
        recentTasks: [],
        systemEvents,
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error fetching live activity:', error);
      return {
        activeCalls: [],
        recentLeads: [],
        recentTasks: [],
        systemEvents: [],
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get system health status
   */
  async getSystemHealth(): Promise<SystemHealth> {
    try {
      const startTime = Date.now();

      // Check database connectivity
      const dbHealth = await this.checkDatabaseHealth();

      // Check API configurations
      const apiHealth = this.checkAPIConfigurations();

      // Check services (memory, etc.)
      const servicesHealth = this.checkServicesHealth();

      // Determine overall status
      const statuses = [dbHealth.status, apiHealth.status, servicesHealth.status];
      let overallStatus: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';

      if (statuses.includes('unhealthy')) {
        overallStatus = 'unhealthy';
      } else if (statuses.includes('degraded')) {
        overallStatus = 'degraded';
      }

      return {
        status: overallStatus,
        components: {
          database: dbHealth,
          apis: apiHealth,
          services: servicesHealth
        },
        timestamp: new Date().toISOString()
      };

    } catch (error) {
      console.error('Error checking system health:', error);
      return {
        status: 'unhealthy',
        components: {
          database: { status: 'unhealthy', message: 'Error checking database' },
          apis: { status: 'unhealthy', message: 'Error checking APIs' },
          services: { status: 'unhealthy', message: 'Error checking services' }
        },
        timestamp: new Date().toISOString()
      };
    }
  }

  /**
   * Get automation performance metrics
   */
  async getAutomationPerformance(): Promise<AutomationPerformance> {
    try {
      // This would normally fetch from the automation module
      // For now, return empty/default data

      return {
        totalExecutions: 0,
        successfulExecutions: 0,
        failedExecutions: 0,
        successRate: '0%',
        avgExecutionTime: '0ms',
        topAutomations: [],
        recentExecutions: []
      };

    } catch (error) {
      console.error('Error fetching automation performance:', error);
      return {
        totalExecutions: 0,
        successfulExecutions: 0,
        failedExecutions: 0,
        successRate: '0%',
        avgExecutionTime: '0ms',
        topAutomations: [],
        recentExecutions: []
      };
    }
  }

  /**
   * Get memory activity
   */
  getMemoryActivity(): MemoryActivity {
    const memUsage = process.memoryUsage();

    return {
      usage: {
        heapUsed: Math.round(memUsage.heapUsed / 1024 / 1024), // MB
        heapTotal: Math.round(memUsage.heapTotal / 1024 / 1024), // MB
        external: Math.round(memUsage.external / 1024 / 1024), // MB
        arrayBuffers: Math.round(memUsage.arrayBuffers / 1024 / 1024) // MB
      },
      uptime: Math.round(process.uptime()),
      activeConnections: 0, // Would need to track this separately
      recentActivity: []
    };
  }

  // ============================================================================
  // PRIVATE HELPER METHODS
  // ============================================================================

  private async checkDatabaseHealth(): Promise<ComponentHealth> {
    const startTime = Date.now();

    try {
      // Simple connectivity test
      await base('Audit_Logs').select({ maxRecords: 1 }).firstPage();
      const responseTime = Date.now() - startTime;

      if (responseTime < 1000) {
        return {
          status: 'healthy',
          responseTime,
          message: 'Database connected'
        };
      } else {
        return {
          status: 'degraded',
          responseTime,
          message: 'Slow database response'
        };
      }

    } catch (error) {
      return {
        status: 'unhealthy',
        responseTime: Date.now() - startTime,
        message: error instanceof Error ? error.message : 'Database unavailable'
      };
    }
  }

  private checkAPIConfigurations(): ComponentHealth {
    const missingConfigs: string[] = [];

    if (!airtableApiKey) missingConfigs.push('AIRTABLE_API_KEY');
    if (!commandCenterBaseId) missingConfigs.push('COMMAND_CENTER_BASE_ID');

    if (missingConfigs.length === 0) {
      return {
        status: 'healthy',
        message: 'All APIs configured'
      };
    } else if (missingConfigs.length <= 2) {
      return {
        status: 'degraded',
        message: `Missing configurations: ${missingConfigs.join(', ')}`,
        details: { missingConfigs }
      };
    } else {
      return {
        status: 'unhealthy',
        message: `Critical configurations missing: ${missingConfigs.join(', ')}`,
        details: { missingConfigs }
      };
    }
  }

  private checkServicesHealth(): ComponentHealth {
    const memUsage = process.memoryUsage();
    const heapUsedMB = memUsage.heapUsed / 1024 / 1024;

    if (heapUsedMB < 500) {
      return {
        status: 'healthy',
        message: 'Services running normally',
        details: {
          memoryUsageMB: Math.round(heapUsedMB),
          uptimeSeconds: Math.round(process.uptime())
        }
      };
    } else if (heapUsedMB < 1000) {
      return {
        status: 'degraded',
        message: 'High memory usage',
        details: {
          memoryUsageMB: Math.round(heapUsedMB),
          uptimeSeconds: Math.round(process.uptime())
        }
      };
    } else {
      return {
        status: 'unhealthy',
        message: 'Critical memory usage',
        details: {
          memoryUsageMB: Math.round(heapUsedMB),
          uptimeSeconds: Math.round(process.uptime())
        }
      };
    }
  }

  private async getRecentEvents(limit: number = 10): Promise<SystemEvent[]> {
    try {
      const records = await base('System_Events')
        .select({
          maxRecords: limit,
          sort: [{ field: 'timestamp', direction: 'desc' }]
        })
        .all();

      return records.map(record => ({
        eventId: record.id,
        module: record.get('module') as string,
        eventType: record.get('event_type') as string,
        trigger: record.get('trigger') as string,
        data: record.get('data') ? JSON.parse(record.get('data') as string) : {},
        timestamp: record.get('timestamp') as string
      }));

    } catch (error) {
      console.error('Error fetching recent events:', error);
      return [];
    }
  }

  private formatUptime(seconds: number): string {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    if (days > 0) {
      return `${days}d ${hours}h`;
    } else if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else {
      return `${minutes}m`;
    }
  }

  /**
   * Clear dashboard cache
   */
  clearCache(): void {
    this.dashboardCache = null;
    console.log('System admin cache cleared');
  }
}

export default new SystemAdminService();
