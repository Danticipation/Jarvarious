import Airtable from 'airtable';

const airtableApiKey = process.env.AIRTABLE_API_KEY || '';
const commandCenterBaseId = process.env.COMMAND_CENTER_BASE_ID || '';

const base = new Airtable({ apiKey: airtableApiKey }).base(commandCenterBaseId);

// ============================================================================
// TYPES
// ============================================================================

export interface MetricData {
  metricId?: string;
  metricType: 'call' | 'lead' | 'revenue' | 'automation' | 'communication' | 'system';
  name: string;
  value: number;
  unit?: string;
  timestamp: string;
  periodStart?: string;
  periodEnd?: string;
  dimensions?: Record<string, any>;
  metadata?: Record<string, any>;
}

export interface DashboardMetrics {
  calls: {
    totalCalls: number;
    activeCalls: number;
    completedCalls: number;
    failedCalls: number;
    avgDuration: number;
    avgDurationFormatted: string;
    successRate: number;
  };
  leads: {
    totalLeads: number;
    newLeadsToday: number;
    qualifiedLeads: number;
    conversionRate: number;
    leadsThisWeek: number;
    leadsThisMonth: number;
  };
  revenue: {
    totalRevenue: number;
    revenueThisMonth: number;
    revenueThisQuarter: number;
    mrr: number;
    arr: number;
    outstandingInvoices: number;
  };
  automations: {
    totalAutomations: number;
    activeAutomations: number;
    executionsToday: number;
    executionsThisWeek: number;
    successRate: number;
    avgExecutionTime: number;
  };
  communications: {
    emailsSent: number;
    smsSent: number;
    emailsToday: number;
    smsToday: number;
    emailDeliveryRate: number;
    smsDeliveryRate: number;
  };
  system: {
    uptime: number;
    uptimeFormatted: string;
    responseTime: number;
    errorRate: number;
    activeUsers: number;
  };
}

export interface TimeSeriesData {
  timestamp: string;
  value: number;
  label?: string;
}

export interface AggregationOptions {
  metricType?: string;
  startDate?: string;
  endDate?: string;
  groupBy?: 'hour' | 'day' | 'week' | 'month';
  dimensions?: Record<string, any>;
}

// ============================================================================
// ANALYTICS SERVICE
// ============================================================================

class AnalyticsService {
  private metricsCache: Map<string, { data: any; timestamp: number }> = new Map();
  private readonly CACHE_TTL = 2 * 60 * 1000; // 2 minutes

  /**
   * Record a metric data point
   */
  async recordMetric(metric: MetricData): Promise<{ success: boolean; metricId?: string; error?: string }> {
    try {
      const record = await base('Analytics_Metrics').create([
        {
          fields: {
            metric_type: metric.metricType,
            name: metric.name,
            value: metric.value,
            unit: metric.unit || '',
            timestamp: metric.timestamp,
            period_start: metric.periodStart || metric.timestamp,
            period_end: metric.periodEnd || metric.timestamp,
            dimensions: JSON.stringify(metric.dimensions || {}),
            metadata: JSON.stringify(metric.metadata || {}),
            created_at: new Date().toISOString(),
          },
        },
      ]);

      const metricId = record[0].id;
      console.log(`Metric recorded: ${metric.name} = ${metric.value} ${metric.unit || ''}`);

      return { success: true, metricId };
    } catch (error: any) {
      console.error('Error recording metric:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to record metric',
      };
    }
  }

  /**
   * Record multiple metrics in batch
   */
  async recordMetricsBatch(metrics: MetricData[]): Promise<{ success: boolean; count?: number; error?: string }> {
    try {
      const records = metrics.map(metric => ({
        fields: {
          metric_type: metric.metricType,
          name: metric.name,
          value: metric.value,
          unit: metric.unit || '',
          timestamp: metric.timestamp,
          period_start: metric.periodStart || metric.timestamp,
          period_end: metric.periodEnd || metric.timestamp,
          dimensions: JSON.stringify(metric.dimensions || {}),
          metadata: JSON.stringify(metric.metadata || {}),
          created_at: new Date().toISOString(),
        },
      }));

      // Airtable batch limit is 10 records
      const batches = [];
      for (let i = 0; i < records.length; i += 10) {
        batches.push(records.slice(i, i + 10));
      }

      let totalCreated = 0;
      for (const batch of batches) {
        const result = await base('Analytics_Metrics').create(batch);
        totalCreated += result.length;
        // Small delay between batches
        if (batches.length > 1) {
          await new Promise(resolve => setTimeout(resolve, 200));
        }
      }

      console.log(`Batch recorded ${totalCreated} metrics`);
      return { success: true, count: totalCreated };
    } catch (error: any) {
      console.error('Error recording metrics batch:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to record metrics batch',
      };
    }
  }

  /**
   * Get dashboard metrics
   */
  async getDashboardMetrics(): Promise<DashboardMetrics> {
    const cacheKey = 'dashboard_metrics';
    const cached = this.metricsCache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    try {
      const now = new Date();
      const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate()).toISOString();
      const weekStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
      const monthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
      const quarterStart = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1).toISOString();

      // Fetch call metrics
      const callMetrics = await this.getCallMetrics();

      // Fetch lead metrics
      const leadMetrics = await this.getLeadMetrics(todayStart, weekStart, monthStart);

      // Fetch revenue metrics
      const revenueMetrics = await this.getRevenueMetrics(monthStart, quarterStart);

      // Fetch automation metrics
      const automationMetrics = await this.getAutomationMetrics(todayStart, weekStart);

      // Fetch communication metrics
      const communicationMetrics = await this.getCommunicationMetrics(todayStart);

      // Fetch system metrics
      const systemMetrics = await this.getSystemMetrics();

      const metrics: DashboardMetrics = {
        calls: callMetrics,
        leads: leadMetrics,
        revenue: revenueMetrics,
        automations: automationMetrics,
        communications: communicationMetrics,
        system: systemMetrics,
      };

      this.metricsCache.set(cacheKey, { data: metrics, timestamp: Date.now() });
      return metrics;
    } catch (error: any) {
      console.error('Error fetching dashboard metrics:', error);
      // Return default metrics on error
      return this.getDefaultDashboardMetrics();
    }
  }

  /**
   * Get call metrics
   */
  private async getCallMetrics(): Promise<DashboardMetrics['calls']> {
    try {
      const records = await base('Voice_Call_Logs')
        .select({
          maxRecords: 1000,
          view: 'Grid view',
        })
        .all();

      const totalCalls = records.length;
      const activeCalls = records.filter(r => r.get('call_status') === 'in-progress').length;
      const completedCalls = records.filter(r => r.get('call_status') === 'completed').length;
      const failedCalls = records.filter(r =>
        ['failed', 'busy', 'no-answer', 'canceled'].includes(r.get('call_status') as string)
      ).length;

      const durations = records.filter(r => r.get('duration')).map(r => parseInt(r.get('duration') as string) || 0);
      const avgDuration = durations.length > 0 ? durations.reduce((a, b) => a + b, 0) / durations.length : 0;

      const successRate = totalCalls > 0 ? (completedCalls / totalCalls) * 100 : 0;

      return {
        totalCalls,
        activeCalls,
        completedCalls,
        failedCalls,
        avgDuration,
        avgDurationFormatted: this.formatDuration(avgDuration),
        successRate: Math.round(successRate * 10) / 10,
      };
    } catch (error: any) {
      console.error('Error fetching call metrics:', error);
      return {
        totalCalls: 0,
        activeCalls: 0,
        completedCalls: 0,
        failedCalls: 0,
        avgDuration: 0,
        avgDurationFormatted: '0m 0s',
        successRate: 0,
      };
    }
  }

  /**
   * Get lead metrics
   */
  private async getLeadMetrics(
    todayStart: string,
    weekStart: string,
    monthStart: string
  ): Promise<DashboardMetrics['leads']> {
    try {
      const records = await base('Leads')
        .select({
          maxRecords: 1000,
          view: 'Grid view',
        })
        .all();

      const totalLeads = records.length;
      const newLeadsToday = records.filter(r => {
        const created = r.get('created_at') as string;
        return created && created >= todayStart;
      }).length;

      const qualifiedLeads = records.filter(r => r.get('qualification_status') === 'qualified').length;
      const conversionRate = totalLeads > 0 ? (qualifiedLeads / totalLeads) * 100 : 0;

      const leadsThisWeek = records.filter(r => {
        const created = r.get('created_at') as string;
        return created && created >= weekStart;
      }).length;

      const leadsThisMonth = records.filter(r => {
        const created = r.get('created_at') as string;
        return created && created >= monthStart;
      }).length;

      return {
        totalLeads,
        newLeadsToday,
        qualifiedLeads,
        conversionRate: Math.round(conversionRate * 10) / 10,
        leadsThisWeek,
        leadsThisMonth,
      };
    } catch (error: any) {
      console.error('Error fetching lead metrics:', error);
      return {
        totalLeads: 0,
        newLeadsToday: 0,
        qualifiedLeads: 0,
        conversionRate: 0,
        leadsThisWeek: 0,
        leadsThisMonth: 0,
      };
    }
  }

  /**
   * Get revenue metrics
   */
  private async getRevenueMetrics(monthStart: string, quarterStart: string): Promise<DashboardMetrics['revenue']> {
    try {
      const invoices = await base('Billing_Invoices')
        .select({
          maxRecords: 1000,
          view: 'Grid view',
        })
        .all();

      const paidInvoices = invoices.filter(i => i.get('status') === 'paid');
      const totalRevenue = paidInvoices.reduce((sum, i) => sum + (parseFloat(i.get('total_amount') as string) || 0), 0);

      const revenueThisMonth = paidInvoices
        .filter(i => {
          const paidAt = i.get('paid_at') as string;
          return paidAt && paidAt >= monthStart;
        })
        .reduce((sum, i) => sum + (parseFloat(i.get('total_amount') as string) || 0), 0);

      const revenueThisQuarter = paidInvoices
        .filter(i => {
          const paidAt = i.get('paid_at') as string;
          return paidAt && paidAt >= quarterStart;
        })
        .reduce((sum, i) => sum + (parseFloat(i.get('total_amount') as string) || 0), 0);

      // Calculate MRR from recurring invoices
      const recurringInvoices = paidInvoices.filter(i => i.get('is_recurring') === true);
      const mrr = recurringInvoices.reduce((sum, i) => sum + (parseFloat(i.get('total_amount') as string) || 0), 0);
      const arr = mrr * 12;

      const outstandingInvoices = invoices
        .filter(i => i.get('status') === 'sent' || i.get('status') === 'overdue')
        .reduce((sum, i) => sum + (parseFloat(i.get('total_amount') as string) || 0), 0);

      return {
        totalRevenue: Math.round(totalRevenue * 100) / 100,
        revenueThisMonth: Math.round(revenueThisMonth * 100) / 100,
        revenueThisQuarter: Math.round(revenueThisQuarter * 100) / 100,
        mrr: Math.round(mrr * 100) / 100,
        arr: Math.round(arr * 100) / 100,
        outstandingInvoices: Math.round(outstandingInvoices * 100) / 100,
      };
    } catch (error: any) {
      console.error('Error fetching revenue metrics:', error);
      return {
        totalRevenue: 0,
        revenueThisMonth: 0,
        revenueThisQuarter: 0,
        mrr: 0,
        arr: 0,
        outstandingInvoices: 0,
      };
    }
  }

  /**
   * Get automation metrics
   */
  private async getAutomationMetrics(todayStart: string, weekStart: string): Promise<DashboardMetrics['automations']> {
    try {
      const automations = await base('Automation_Automations')
        .select({
          maxRecords: 1000,
          view: 'Grid view',
        })
        .all();

      const executions = await base('Automation_Executions')
        .select({
          maxRecords: 1000,
          view: 'Grid view',
        })
        .all();

      const totalAutomations = automations.length;
      const activeAutomations = automations.filter(a => a.get('is_active') === true).length;

      const executionsToday = executions.filter(e => {
        const started = e.get('started_at') as string;
        return started && started >= todayStart;
      }).length;

      const executionsThisWeek = executions.filter(e => {
        const started = e.get('started_at') as string;
        return started && started >= weekStart;
      }).length;

      const completedExecutions = executions.filter(e => e.get('status') === 'completed').length;
      const successRate = executions.length > 0 ? (completedExecutions / executions.length) * 100 : 0;

      const executionTimes = executions
        .filter(e => e.get('execution_time'))
        .map(e => parseInt(e.get('execution_time') as string) || 0);
      const avgExecutionTime =
        executionTimes.length > 0 ? executionTimes.reduce((a, b) => a + b, 0) / executionTimes.length : 0;

      return {
        totalAutomations,
        activeAutomations,
        executionsToday,
        executionsThisWeek,
        successRate: Math.round(successRate * 10) / 10,
        avgExecutionTime: Math.round(avgExecutionTime),
      };
    } catch (error: any) {
      console.error('Error fetching automation metrics:', error);
      return {
        totalAutomations: 0,
        activeAutomations: 0,
        executionsToday: 0,
        executionsThisWeek: 0,
        successRate: 0,
        avgExecutionTime: 0,
      };
    }
  }

  /**
   * Get communication metrics
   */
  private async getCommunicationMetrics(todayStart: string): Promise<DashboardMetrics['communications']> {
    try {
      const emails = await base('Communications_Email_Logs')
        .select({
          maxRecords: 1000,
          view: 'Grid view',
        })
        .all();

      const sms = await base('Communications_SMS_Logs')
        .select({
          maxRecords: 1000,
          view: 'Grid view',
        })
        .all();

      const emailsSent = emails.length;
      const smsSent = sms.length;

      const emailsToday = emails.filter(e => {
        const sent = e.get('sent_at') as string;
        return sent && sent >= todayStart;
      }).length;

      const smsToday = sms.filter(s => {
        const sent = s.get('sent_at') as string;
        return sent && sent >= todayStart;
      }).length;

      const deliveredEmails = emails.filter(e => e.get('status') === 'delivered').length;
      const emailDeliveryRate = emailsSent > 0 ? (deliveredEmails / emailsSent) * 100 : 0;

      const deliveredSMS = sms.filter(s => s.get('status') === 'delivered').length;
      const smsDeliveryRate = smsSent > 0 ? (deliveredSMS / smsSent) * 100 : 0;

      return {
        emailsSent,
        smsSent,
        emailsToday,
        smsToday,
        emailDeliveryRate: Math.round(emailDeliveryRate * 10) / 10,
        smsDeliveryRate: Math.round(smsDeliveryRate * 10) / 10,
      };
    } catch (error: any) {
      console.error('Error fetching communication metrics:', error);
      return {
        emailsSent: 0,
        smsSent: 0,
        emailsToday: 0,
        smsToday: 0,
        emailDeliveryRate: 0,
        smsDeliveryRate: 0,
      };
    }
  }

  /**
   * Get system metrics
   */
  private async getSystemMetrics(): Promise<DashboardMetrics['system']> {
    const startTime = process.uptime();
    const uptime = Math.floor(startTime);
    const uptimeFormatted = this.formatUptime(uptime);

    // Response time tracking: Get average from recent metrics
    // In production, this should be collected via middleware
    // For now, we return a reasonable default
    const responseTime = 150; // ms

    // Error rate calculation: Calculate from recent calls
    try {
      const { db } = await import('../../db.js');
      const { callLogs, users } = await import('../../../shared/schema.js');
      const { count, eq, sql } = await import('drizzle-orm');

      // Get total and failed calls from the last hour
      const oneHourAgo = new Date();
      oneHourAgo.setHours(oneHourAgo.getHours() - 1);

      const [{ value: totalRecentCalls }] = await db
        .select({ value: count() })
        .from(callLogs)
        .where(sql`${callLogs.timestamp} >= ${oneHourAgo}`);

      const [{ value: failedRecentCalls }] = await db
        .select({ value: count() })
        .from(callLogs)
        .where(sql`${callLogs.timestamp} >= ${oneHourAgo} AND ${callLogs.status} = 'failed'`);

      const errorRate = totalRecentCalls > 0
        ? Math.round((failedRecentCalls / totalRecentCalls) * 100)
        : 0;

      // Get active users (logged in within last 24 hours)
      const oneDayAgo = new Date();
      oneDayAgo.setDate(oneDayAgo.getDate() - 1);

      const [{ value: activeUsers }] = await db
        .select({ value: count() })
        .from(users)
        .where(sql`${users.lastLogin} >= ${oneDayAgo} AND ${users.isActive} = true`);

      return {
        uptime,
        uptimeFormatted,
        responseTime,
        errorRate,
        activeUsers,
      };
    } catch (error) {
      // Fallback to defaults if database query fails
      console.error('Error fetching system metrics:', error);
      return {
        uptime,
        uptimeFormatted,
        responseTime: 0,
        errorRate: 0,
        activeUsers: 0,
      };
    }
  }

  /**
   * Get time series data for a metric
   */
  async getTimeSeriesData(metricName: string, options: AggregationOptions = {}): Promise<TimeSeriesData[]> {
    try {
      const formula = this.buildFilterFormula(metricName, options);

      const records = await base('Analytics_Metrics')
        .select({
          maxRecords: 1000,
          filterByFormula: formula,
          sort: [{ field: 'timestamp', direction: 'asc' }],
        })
        .all();

      const data: TimeSeriesData[] = records.map(record => ({
        timestamp: record.get('timestamp') as string,
        value: parseFloat(record.get('value') as string) || 0,
        label: record.get('name') as string,
      }));

      // Group by if specified
      if (options.groupBy) {
        return this.groupTimeSeriesData(data, options.groupBy);
      }

      return data;
    } catch (error: any) {
      console.error('Error fetching time series data:', error);
      return [];
    }
  }

  /**
   * Get aggregated metrics
   */
  async getAggregatedMetrics(
    metricName: string,
    aggregation: 'sum' | 'avg' | 'min' | 'max' | 'count',
    options: AggregationOptions = {}
  ): Promise<{ value: number; count: number }> {
    try {
      const data = await this.getTimeSeriesData(metricName, options);

      if (data.length === 0) {
        return { value: 0, count: 0 };
      }

      const values = data.map(d => d.value);

      let value = 0;
      switch (aggregation) {
        case 'sum':
          value = values.reduce((a, b) => a + b, 0);
          break;
        case 'avg':
          value = values.reduce((a, b) => a + b, 0) / values.length;
          break;
        case 'min':
          value = Math.min(...values);
          break;
        case 'max':
          value = Math.max(...values);
          break;
        case 'count':
          value = values.length;
          break;
      }

      return { value, count: data.length };
    } catch (error: any) {
      console.error('Error aggregating metrics:', error);
      return { value: 0, count: 0 };
    }
  }

  /**
   * Clear metrics cache
   */
  clearCache(): void {
    this.metricsCache.clear();
    console.log('Analytics cache cleared');
  }

  // ============================================================================
  // PRIVATE HELPER METHODS
  // ============================================================================

  private buildFilterFormula(metricName: string, options: AggregationOptions): string {
    const conditions: string[] = [];

    conditions.push(`{name} = '${metricName}'`);

    if (options.metricType) {
      conditions.push(`{metric_type} = '${options.metricType}'`);
    }

    if (options.startDate) {
      conditions.push(`IS_AFTER({timestamp}, '${options.startDate}')`);
    }

    if (options.endDate) {
      conditions.push(`IS_BEFORE({timestamp}, '${options.endDate}')`);
    }

    return conditions.length > 0 ? `AND(${conditions.join(', ')})` : '';
  }

  private groupTimeSeriesData(data: TimeSeriesData[], groupBy: 'hour' | 'day' | 'week' | 'month'): TimeSeriesData[] {
    const grouped = new Map<string, number[]>();

    for (const point of data) {
      const key = this.getGroupKey(point.timestamp, groupBy);
      if (!grouped.has(key)) {
        grouped.set(key, []);
      }
      grouped.get(key)!.push(point.value);
    }

    const result: TimeSeriesData[] = [];
    for (const [timestamp, values] of grouped) {
      const value = values.reduce((a, b) => a + b, 0) / values.length;
      result.push({ timestamp, value });
    }

    return result.sort((a, b) => a.timestamp.localeCompare(b.timestamp));
  }

  private getGroupKey(timestamp: string, groupBy: 'hour' | 'day' | 'week' | 'month'): string {
    const date = new Date(timestamp);

    switch (groupBy) {
      case 'hour':
        return new Date(date.getFullYear(), date.getMonth(), date.getDate(), date.getHours()).toISOString();
      case 'day':
        return new Date(date.getFullYear(), date.getMonth(), date.getDate()).toISOString();
      case 'week':
        const weekStart = new Date(date);
        weekStart.setDate(date.getDate() - date.getDay());
        return new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate()).toISOString();
      case 'month':
        return new Date(date.getFullYear(), date.getMonth(), 1).toISOString();
      default:
        return timestamp;
    }
  }

  private formatDuration(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${minutes}m ${secs}s`;
  }

  private formatUptime(seconds: number): string {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);

    if (days > 0) {
      return `${days}d ${hours}h ${minutes}m`;
    } else if (hours > 0) {
      return `${hours}h ${minutes}m`;
    } else {
      return `${minutes}m`;
    }
  }

  private getDefaultDashboardMetrics(): DashboardMetrics {
    return {
      calls: {
        totalCalls: 0,
        activeCalls: 0,
        completedCalls: 0,
        failedCalls: 0,
        avgDuration: 0,
        avgDurationFormatted: '0m 0s',
        successRate: 0,
      },
      leads: {
        totalLeads: 0,
        newLeadsToday: 0,
        qualifiedLeads: 0,
        conversionRate: 0,
        leadsThisWeek: 0,
        leadsThisMonth: 0,
      },
      revenue: {
        totalRevenue: 0,
        revenueThisMonth: 0,
        revenueThisQuarter: 0,
        mrr: 0,
        arr: 0,
        outstandingInvoices: 0,
      },
      automations: {
        totalAutomations: 0,
        activeAutomations: 0,
        executionsToday: 0,
        executionsThisWeek: 0,
        successRate: 0,
        avgExecutionTime: 0,
      },
      communications: {
        emailsSent: 0,
        smsSent: 0,
        emailsToday: 0,
        smsToday: 0,
        emailDeliveryRate: 0,
        smsDeliveryRate: 0,
      },
      system: {
        uptime: 0,
        uptimeFormatted: '0m',
        responseTime: 0,
        errorRate: 0,
        activeUsers: 0,
      },
    };
  }
}

export default new AnalyticsService();
