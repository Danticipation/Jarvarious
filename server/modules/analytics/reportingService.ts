import Airtable from 'airtable';
import analyticsService, { type DashboardMetrics, type TimeSeriesData } from './analyticsService.js';

const airtableApiKey = process.env.AIRTABLE_API_KEY || '';
const commandCenterBaseId = process.env.COMMAND_CENTER_BASE_ID || '';

const base = new Airtable({ apiKey: airtableApiKey }).base(commandCenterBaseId);

// ============================================================================
// TYPES
// ============================================================================

export interface Report {
  reportId?: string;
  name: string;
  description?: string;
  reportType: 'dashboard' | 'calls' | 'leads' | 'revenue' | 'automations' | 'communications' | 'custom';
  format: 'json' | 'csv' | 'pdf' | 'html';
  schedule?: ReportSchedule;
  recipients?: string[];
  config?: ReportConfig;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
  lastRunAt?: string;
  nextRunAt?: string;
}

export interface ReportSchedule {
  frequency: 'daily' | 'weekly' | 'monthly' | 'quarterly';
  dayOfWeek?: number; // 0-6 for weekly
  dayOfMonth?: number; // 1-31 for monthly
  time?: string; // HH:MM format
  timezone?: string;
}

export interface ReportConfig {
  dateRange?: {
    start: string;
    end: string;
  };
  metrics?: string[];
  groupBy?: 'hour' | 'day' | 'week' | 'month';
  filters?: Record<string, any>;
  includeCharts?: boolean;
  includeComparison?: boolean;
}

export interface GeneratedReport {
  reportId: string;
  generatedAt: string;
  format: string;
  data: any;
  metadata?: {
    recordCount?: number;
    generationTime?: number;
    fileSize?: number;
  };
}

export interface CallsReport {
  summary: {
    totalCalls: number;
    completedCalls: number;
    failedCalls: number;
    avgDuration: string;
    successRate: number;
  };
  byStatus: Record<string, number>;
  byHour?: TimeSeriesData[];
  byDay?: TimeSeriesData[];
  topCallers?: Array<{ phone: string; count: number }>;
}

export interface LeadsReport {
  summary: {
    totalLeads: number;
    qualifiedLeads: number;
    conversionRate: number;
    leadsThisPeriod: number;
  };
  bySource: Record<string, number>;
  byStatus: Record<string, number>;
  byDay?: TimeSeriesData[];
  topSources?: Array<{ source: string; count: number }>;
}

export interface RevenueReport {
  summary: {
    totalRevenue: number;
    revenueThisPeriod: number;
    mrr: number;
    arr: number;
    outstandingInvoices: number;
  };
  byMonth?: TimeSeriesData[];
  byPackage?: Record<string, number>;
  topCustomers?: Array<{ customer: string; revenue: number }>;
}

// ============================================================================
// REPORTING SERVICE
// ============================================================================

class ReportingService {
  private reportsCache: Map<string, { data: Report; timestamp: number }> = new Map();
  private readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  /**
   * Create a new report configuration
   */
  async createReport(report: Report): Promise<{ success: boolean; reportId?: string; error?: string }> {
    try {
      const record = await base('Analytics_Reports').create([
        {
          fields: {
            name: report.name,
            description: report.description || '',
            report_type: report.reportType,
            format: report.format,
            schedule: JSON.stringify(report.schedule || {}),
            recipients: JSON.stringify(report.recipients || []),
            config: JSON.stringify(report.config || {}),
            is_active: report.isActive !== false,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString()
          }
        }
      ]);

      const reportId = record[0].id;
      console.log(`Report created: ${report.name}`);

      // Update next run time if scheduled
      if (report.schedule) {
        await this.updateNextRunTime(reportId, report.schedule);
      }

      return { success: true, reportId };

    } catch (error) {
      console.error('Error creating report:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create report'
      };
    }
  }

  /**
   * Get report by ID
   */
  async getReport(reportId: string): Promise<Report | null> {
    const cached = this.reportsCache.get(reportId);
    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    try {
      const record = await base('Analytics_Reports').find(reportId);

      const report: Report = {
        reportId: record.id,
        name: record.get('name') as string,
        description: record.get('description') as string,
        reportType: record.get('report_type') as Report['reportType'],
        format: record.get('format') as Report['format'],
        schedule: record.get('schedule') ? JSON.parse(record.get('schedule') as string) : undefined,
        recipients: record.get('recipients') ? JSON.parse(record.get('recipients') as string) : undefined,
        config: record.get('config') ? JSON.parse(record.get('config') as string) : undefined,
        isActive: record.get('is_active') as boolean,
        createdAt: record.get('created_at') as string,
        updatedAt: record.get('updated_at') as string,
        lastRunAt: record.get('last_run_at') as string,
        nextRunAt: record.get('next_run_at') as string
      };

      this.reportsCache.set(reportId, { data: report, timestamp: Date.now() });
      return report;

    } catch (error) {
      console.error('Error fetching report:', error);
      return null;
    }
  }

  /**
   * List reports with optional filters
   */
  async listReports(filters: {
    reportType?: string;
    isActive?: boolean;
    limit?: number;
  } = {}): Promise<Report[]> {
    try {
      const filterFormulas: string[] = [];

      if (filters.reportType) {
        filterFormulas.push(`{report_type} = '${filters.reportType}'`);
      }

      if (filters.isActive !== undefined) {
        filterFormulas.push(`{is_active} = ${filters.isActive ? 1 : 0}`);
      }

      const records = await base('Analytics_Reports')
        .select({
          maxRecords: filters.limit || 100,
          filterByFormula: filterFormulas.length > 0 ? `AND(${filterFormulas.join(', ')})` : '',
          sort: [{ field: 'created_at', direction: 'desc' }]
        })
        .all();

      return records.map(record => ({
        reportId: record.id,
        name: record.get('name') as string,
        description: record.get('description') as string,
        reportType: record.get('report_type') as Report['reportType'],
        format: record.get('format') as Report['format'],
        schedule: record.get('schedule') ? JSON.parse(record.get('schedule') as string) : undefined,
        recipients: record.get('recipients') ? JSON.parse(record.get('recipients') as string) : undefined,
        config: record.get('config') ? JSON.parse(record.get('config') as string) : undefined,
        isActive: record.get('is_active') as boolean,
        createdAt: record.get('created_at') as string,
        updatedAt: record.get('updated_at') as string,
        lastRunAt: record.get('last_run_at') as string,
        nextRunAt: record.get('next_run_at') as string
      }));

    } catch (error) {
      console.error('Error listing reports:', error);
      return [];
    }
  }

  /**
   * Update report
   */
  async updateReport(reportId: string, updates: Partial<Report>): Promise<{ success: boolean; error?: string }> {
    try {
      const fields: Record<string, any> = {
        updated_at: new Date().toISOString()
      };

      if (updates.name) fields.name = updates.name;
      if (updates.description !== undefined) fields.description = updates.description;
      if (updates.reportType) fields.report_type = updates.reportType;
      if (updates.format) fields.format = updates.format;
      if (updates.schedule !== undefined) fields.schedule = JSON.stringify(updates.schedule);
      if (updates.recipients !== undefined) fields.recipients = JSON.stringify(updates.recipients);
      if (updates.config !== undefined) fields.config = JSON.stringify(updates.config);
      if (updates.isActive !== undefined) fields.is_active = updates.isActive;

      await base('Analytics_Reports').update([{ id: reportId, fields }]);

      // Update cache
      this.reportsCache.delete(reportId);

      // Update next run time if schedule changed
      if (updates.schedule) {
        await this.updateNextRunTime(reportId, updates.schedule);
      }

      console.log(`Report updated: ${reportId}`);
      return { success: true };

    } catch (error) {
      console.error('Error updating report:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update report'
      };
    }
  }

  /**
   * Delete report
   */
  async deleteReport(reportId: string): Promise<{ success: boolean; error?: string }> {
    try {
      await base('Analytics_Reports').destroy([reportId]);
      this.reportsCache.delete(reportId);

      console.log(`Report deleted: ${reportId}`);
      return { success: true };

    } catch (error) {
      console.error('Error deleting report:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete report'
      };
    }
  }

  /**
   * Generate report
   */
  async generateReport(reportId: string): Promise<{ success: boolean; report?: GeneratedReport; error?: string }> {
    const startTime = Date.now();

    try {
      const reportConfig = await this.getReport(reportId);
      if (!reportConfig) {
        return { success: false, error: 'Report not found' };
      }

      let data: any;

      switch (reportConfig.reportType) {
        case 'dashboard':
          data = await this.generateDashboardReport(reportConfig.config);
          break;
        case 'calls':
          data = await this.generateCallsReport(reportConfig.config);
          break;
        case 'leads':
          data = await this.generateLeadsReport(reportConfig.config);
          break;
        case 'revenue':
          data = await this.generateRevenueReport(reportConfig.config);
          break;
        case 'automations':
          data = await this.generateAutomationsReport(reportConfig.config);
          break;
        case 'communications':
          data = await this.generateCommunicationsReport(reportConfig.config);
          break;
        case 'custom':
          data = await this.generateCustomReport(reportConfig.config);
          break;
        default:
          return { success: false, error: `Unknown report type: ${reportConfig.reportType}` };
      }

      const generationTime = Date.now() - startTime;

      const generatedReport: GeneratedReport = {
        reportId,
        generatedAt: new Date().toISOString(),
        format: reportConfig.format,
        data,
        metadata: {
          generationTime,
          recordCount: this.countRecords(data)
        }
      };

      // Update last run time
      await this.updateLastRunTime(reportId);

      // Send to recipients if configured
      if (reportConfig.recipients && reportConfig.recipients.length > 0) {
        await this.sendReportToRecipients(generatedReport, reportConfig);
      }

      console.log(`Report generated: ${reportConfig.name} (${generationTime}ms)`);

      return { success: true, report: generatedReport };

    } catch (error) {
      console.error('Error generating report:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to generate report'
      };
    }
  }

  /**
   * Export report in specified format
   */
  async exportReport(reportId: string, format: 'json' | 'csv' | 'pdf' | 'html'): Promise<{ success: boolean; data?: string; error?: string }> {
    try {
      const result = await this.generateReport(reportId);
      if (!result.success || !result.report) {
        return { success: false, error: result.error };
      }

      let exportedData: string;

      switch (format) {
        case 'json':
          exportedData = JSON.stringify(result.report.data, null, 2);
          break;
        case 'csv':
          exportedData = this.convertToCSV(result.report.data);
          break;
        case 'html':
          exportedData = this.convertToHTML(result.report.data);
          break;
        case 'pdf':
          return { success: false, error: 'PDF export not yet implemented' };
        default:
          return { success: false, error: `Unsupported format: ${format}` };
      }

      return { success: true, data: exportedData };

    } catch (error) {
      console.error('Error exporting report:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to export report'
      };
    }
  }

  /**
   * Clear reports cache
   */
  clearCache(): void {
    this.reportsCache.clear();
    console.log('Reports cache cleared');
  }

  // ============================================================================
  // REPORT GENERATORS
  // ============================================================================

  private async generateDashboardReport(config?: ReportConfig): Promise<DashboardMetrics> {
    return await analyticsService.getDashboardMetrics();
  }

  private async generateCallsReport(config?: ReportConfig): Promise<CallsReport> {
    try {
      const records = await base('Voice_Call_Logs')
        .select({
          maxRecords: 1000,
          view: 'Grid view'
        })
        .all();

      const totalCalls = records.length;
      const completedCalls = records.filter(r => r.get('call_status') === 'completed').length;
      const failedCalls = records.filter(r => ['failed', 'busy', 'no-answer', 'canceled'].includes(r.get('call_status') as string)).length;

      const durations = records
        .filter(r => r.get('duration'))
        .map(r => parseInt(r.get('duration') as string) || 0);
      const avgDurationSec = durations.length > 0 ? durations.reduce((a, b) => a + b, 0) / durations.length : 0;
      const avgDuration = this.formatDuration(avgDurationSec);

      const successRate = totalCalls > 0 ? Math.round((completedCalls / totalCalls) * 1000) / 10 : 0;

      // Group by status
      const byStatus: Record<string, number> = {};
      records.forEach(r => {
        const status = (r.get('call_status') as string) || 'unknown';
        byStatus[status] = (byStatus[status] || 0) + 1;
      });

      // Top callers
      const callerCounts = new Map<string, number>();
      records.forEach(r => {
        const phone = (r.get('from_phone') as string) || 'unknown';
        callerCounts.set(phone, (callerCounts.get(phone) || 0) + 1);
      });

      const topCallers = Array.from(callerCounts.entries())
        .map(([phone, count]) => ({ phone, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

      return {
        summary: {
          totalCalls,
          completedCalls,
          failedCalls,
          avgDuration,
          successRate
        },
        byStatus,
        topCallers
      };

    } catch (error) {
      console.error('Error generating calls report:', error);
      return {
        summary: {
          totalCalls: 0,
          completedCalls: 0,
          failedCalls: 0,
          avgDuration: '0m 0s',
          successRate: 0
        },
        byStatus: {}
      };
    }
  }

  private async generateLeadsReport(config?: ReportConfig): Promise<LeadsReport> {
    try {
      const records = await base('Leads')
        .select({
          maxRecords: 1000,
          view: 'Grid view'
        })
        .all();

      const totalLeads = records.length;
      const qualifiedLeads = records.filter(r => r.get('qualification_status') === 'qualified').length;
      const conversionRate = totalLeads > 0 ? Math.round((qualifiedLeads / totalLeads) * 1000) / 10 : 0;

      // Filter by date range if provided
      let leadsThisPeriod = totalLeads;
      if (config?.dateRange) {
        leadsThisPeriod = records.filter(r => {
          const created = r.get('created_at') as string;
          return created && created >= config.dateRange!.start && created <= config.dateRange!.end;
        }).length;
      }

      // Group by source
      const bySource: Record<string, number> = {};
      records.forEach(r => {
        const source = (r.get('lead_source') as string) || 'unknown';
        bySource[source] = (bySource[source] || 0) + 1;
      });

      // Group by status
      const byStatus: Record<string, number> = {};
      records.forEach(r => {
        const status = (r.get('lead_status') as string) || 'unknown';
        byStatus[status] = (byStatus[status] || 0) + 1;
      });

      // Top sources
      const topSources = Object.entries(bySource)
        .map(([source, count]) => ({ source, count }))
        .sort((a, b) => b.count - a.count)
        .slice(0, 10);

      return {
        summary: {
          totalLeads,
          qualifiedLeads,
          conversionRate,
          leadsThisPeriod
        },
        bySource,
        byStatus,
        topSources
      };

    } catch (error) {
      console.error('Error generating leads report:', error);
      return {
        summary: {
          totalLeads: 0,
          qualifiedLeads: 0,
          conversionRate: 0,
          leadsThisPeriod: 0
        },
        bySource: {},
        byStatus: {}
      };
    }
  }

  private async generateRevenueReport(config?: ReportConfig): Promise<RevenueReport> {
    try {
      const invoices = await base('Billing_Invoices')
        .select({
          maxRecords: 1000,
          view: 'Grid view'
        })
        .all();

      const paidInvoices = invoices.filter(i => i.get('status') === 'paid');
      const totalRevenue = paidInvoices.reduce((sum, i) => sum + (parseFloat(i.get('total_amount') as string) || 0), 0);

      // Filter by date range if provided
      let revenueThisPeriod = totalRevenue;
      if (config?.dateRange) {
        revenueThisPeriod = paidInvoices
          .filter(i => {
            const paidAt = i.get('paid_at') as string;
            return paidAt && paidAt >= config.dateRange!.start && paidAt <= config.dateRange!.end;
          })
          .reduce((sum, i) => sum + (parseFloat(i.get('total_amount') as string) || 0), 0);
      }

      // Calculate MRR/ARR
      const recurringInvoices = paidInvoices.filter(i => i.get('is_recurring') === true);
      const mrr = recurringInvoices.reduce((sum, i) => sum + (parseFloat(i.get('total_amount') as string) || 0), 0);
      const arr = mrr * 12;

      const outstandingInvoices = invoices
        .filter(i => i.get('status') === 'sent' || i.get('status') === 'overdue')
        .reduce((sum, i) => sum + (parseFloat(i.get('total_amount') as string) || 0), 0);

      return {
        summary: {
          totalRevenue: Math.round(totalRevenue * 100) / 100,
          revenueThisPeriod: Math.round(revenueThisPeriod * 100) / 100,
          mrr: Math.round(mrr * 100) / 100,
          arr: Math.round(arr * 100) / 100,
          outstandingInvoices: Math.round(outstandingInvoices * 100) / 100
        }
      };

    } catch (error) {
      console.error('Error generating revenue report:', error);
      return {
        summary: {
          totalRevenue: 0,
          revenueThisPeriod: 0,
          mrr: 0,
          arr: 0,
          outstandingInvoices: 0
        }
      };
    }
  }

  private async generateAutomationsReport(config?: ReportConfig): Promise<any> {
    try {
      const automations = await base('Automation_Automations')
        .select({
          maxRecords: 1000,
          view: 'Grid view'
        })
        .all();

      const executions = await base('Automation_Executions')
        .select({
          maxRecords: 1000,
          view: 'Grid view'
        })
        .all();

      const totalAutomations = automations.length;
      const activeAutomations = automations.filter(a => a.get('is_active') === true).length;

      const totalExecutions = executions.length;
      const completedExecutions = executions.filter(e => e.get('status') === 'completed').length;
      const failedExecutions = executions.filter(e => e.get('status') === 'failed').length;

      const successRate = totalExecutions > 0 ? Math.round((completedExecutions / totalExecutions) * 1000) / 10 : 0;

      const executionTimes = executions
        .filter(e => e.get('execution_time'))
        .map(e => parseInt(e.get('execution_time') as string) || 0);
      const avgExecutionTime = executionTimes.length > 0
        ? Math.round(executionTimes.reduce((a, b) => a + b, 0) / executionTimes.length)
        : 0;

      return {
        summary: {
          totalAutomations,
          activeAutomations,
          totalExecutions,
          completedExecutions,
          failedExecutions,
          successRate,
          avgExecutionTime
        }
      };

    } catch (error) {
      console.error('Error generating automations report:', error);
      return {
        summary: {
          totalAutomations: 0,
          activeAutomations: 0,
          totalExecutions: 0,
          completedExecutions: 0,
          failedExecutions: 0,
          successRate: 0,
          avgExecutionTime: 0
        }
      };
    }
  }

  private async generateCommunicationsReport(config?: ReportConfig): Promise<any> {
    try {
      const emails = await base('Communications_Email_Logs')
        .select({
          maxRecords: 1000,
          view: 'Grid view'
        })
        .all();

      const sms = await base('Communications_SMS_Logs')
        .select({
          maxRecords: 1000,
          view: 'Grid view'
        })
        .all();

      const totalEmails = emails.length;
      const deliveredEmails = emails.filter(e => e.get('status') === 'delivered').length;
      const emailDeliveryRate = totalEmails > 0 ? Math.round((deliveredEmails / totalEmails) * 1000) / 10 : 0;

      const totalSMS = sms.length;
      const deliveredSMS = sms.filter(s => s.get('status') === 'delivered').length;
      const smsDeliveryRate = totalSMS > 0 ? Math.round((deliveredSMS / totalSMS) * 1000) / 10 : 0;

      return {
        summary: {
          totalEmails,
          deliveredEmails,
          emailDeliveryRate,
          totalSMS,
          deliveredSMS,
          smsDeliveryRate
        }
      };

    } catch (error) {
      console.error('Error generating communications report:', error);
      return {
        summary: {
          totalEmails: 0,
          deliveredEmails: 0,
          emailDeliveryRate: 0,
          totalSMS: 0,
          deliveredSMS: 0,
          smsDeliveryRate: 0
        }
      };
    }
  }

  private async generateCustomReport(config?: ReportConfig): Promise<any> {
    // TODO: Implement custom report generation with user-defined metrics
    console.log('Custom report generation not yet implemented');
    return { message: 'Custom report generation not yet implemented' };
  }

  // ============================================================================
  // HELPER METHODS
  // ============================================================================

  private async updateLastRunTime(reportId: string): Promise<void> {
    try {
      await base('Analytics_Reports').update([
        {
          id: reportId,
          fields: {
            last_run_at: new Date().toISOString()
          }
        }
      ]);
    } catch (error) {
      console.error('Error updating last run time:', error);
    }
  }

  private async updateNextRunTime(reportId: string, schedule: ReportSchedule): Promise<void> {
    try {
      const nextRun = this.calculateNextRunTime(schedule);
      await base('Analytics_Reports').update([
        {
          id: reportId,
          fields: {
            next_run_at: nextRun.toISOString()
          }
        }
      ]);
    } catch (error) {
      console.error('Error updating next run time:', error);
    }
  }

  private calculateNextRunTime(schedule: ReportSchedule): Date {
    const now = new Date();
    const next = new Date(now);

    switch (schedule.frequency) {
      case 'daily':
        next.setDate(next.getDate() + 1);
        break;
      case 'weekly':
        const daysUntilNext = ((schedule.dayOfWeek || 0) - now.getDay() + 7) % 7 || 7;
        next.setDate(next.getDate() + daysUntilNext);
        break;
      case 'monthly':
        next.setMonth(next.getMonth() + 1);
        if (schedule.dayOfMonth) {
          next.setDate(schedule.dayOfMonth);
        }
        break;
      case 'quarterly':
        next.setMonth(next.getMonth() + 3);
        if (schedule.dayOfMonth) {
          next.setDate(schedule.dayOfMonth);
        }
        break;
    }

    // Set time if specified
    if (schedule.time) {
      const [hours, minutes] = schedule.time.split(':').map(Number);
      next.setHours(hours, minutes, 0, 0);
    }

    return next;
  }

  private async sendReportToRecipients(report: GeneratedReport, config: Report): Promise<void> {
    // TODO: Implement sending reports via email
    console.log(`Sending report to ${config.recipients?.length || 0} recipients`);
  }

  private countRecords(data: any): number {
    if (Array.isArray(data)) {
      return data.length;
    }
    if (typeof data === 'object' && data !== null) {
      return Object.keys(data).length;
    }
    return 0;
  }

  private formatDuration(seconds: number): string {
    const minutes = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${minutes}m ${secs}s`;
  }

  private convertToCSV(data: any): string {
    if (Array.isArray(data) && data.length > 0) {
      const headers = Object.keys(data[0]);
      const rows = data.map(item =>
        headers.map(header => JSON.stringify(item[header] || '')).join(',')
      );
      return [headers.join(','), ...rows].join('\n');
    }
    return '';
  }

  private convertToHTML(data: any): string {
    let html = '<html><head><title>Report</title></head><body>';
    html += '<h1>Report</h1>';
    html += '<pre>' + JSON.stringify(data, null, 2) + '</pre>';
    html += '</body></html>';
    return html;
  }
}

export default new ReportingService();
