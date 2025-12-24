import Airtable from 'airtable';

// ============================================================================
// TypeScript Interfaces
// ============================================================================

export interface Report {
  id: string;
  name: string;
  description?: string;
  type: ReportType;
  category: ReportCategory;
  dataSource: DataSource;
  filters: ReportFilters;
  groupBy?: string[];
  sortBy?: SortOption[];
  columns: ReportColumn[];
  visualization: VisualizationType;
  schedule?: ReportSchedule;
  recipients?: string[];
  format: ExportFormat;
  ownerId: string;
  shared: boolean;
  sharedWith?: string[];
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
  lastRunAt?: string;
}

export type ReportType = 'summary' | 'detailed' | 'comparison' | 'trend' | 'forecast' | 'custom';

export type ReportCategory =
  | 'sales'
  | 'revenue'
  | 'customers'
  | 'tasks'
  | 'projects'
  | 'team'
  | 'operations'
  | 'marketing'
  | 'support'
  | 'billing'
  | 'analytics'
  | 'system'
  | 'custom';

export type DataSource =
  | 'voice'
  | 'leads'
  | 'billing'
  | 'communications'
  | 'automation'
  | 'analytics'
  | 'knowledge'
  | 'qa'
  | 'tasks'
  | 'customers'
  | 'users'
  | 'notifications'
  | 'calendar'
  | 'integrations'
  | 'custom';

export interface ReportFilters {
  dateRange?: {
    start: string;
    end: string;
  };
  status?: string[];
  userId?: string[];
  customerId?: string[];
  tags?: string[];
  customFilters?: Record<string, any>;
}

export interface SortOption {
  field: string;
  direction: 'asc' | 'desc';
}

export interface ReportColumn {
  field: string;
  label: string;
  type: 'string' | 'number' | 'date' | 'currency' | 'percentage' | 'boolean';
  format?: string;
  aggregation?: 'sum' | 'avg' | 'count' | 'min' | 'max' | 'distinct';
  width?: number;
}

export type VisualizationType =
  | 'table'
  | 'bar_chart'
  | 'line_chart'
  | 'pie_chart'
  | 'area_chart'
  | 'scatter_plot'
  | 'heatmap'
  | 'funnel'
  | 'gauge'
  | 'metric';

export type ExportFormat = 'json' | 'csv' | 'xlsx' | 'pdf' | 'html';

export interface ReportSchedule {
  enabled: boolean;
  frequency: 'daily' | 'weekly' | 'monthly' | 'quarterly';
  dayOfWeek?: number; // 0-6 for weekly
  dayOfMonth?: number; // 1-31 for monthly
  time: string; // HH:mm format
  timezone: string;
}

export interface ReportExecution {
  id: string;
  reportId: string;
  status: 'running' | 'completed' | 'failed';
  startedAt: string;
  completedAt?: string;
  executionTime?: number; // milliseconds
  rowCount?: number;
  error?: string;
  generatedFileUrl?: string;
  triggeredBy: 'manual' | 'schedule' | 'api';
  userId?: string;
}

export interface ReportTemplate {
  id: string;
  name: string;
  description: string;
  category: ReportCategory;
  type: ReportType;
  dataSource: DataSource;
  previewUrl?: string;
  config: Partial<Report>;
  tags?: string[];
  popular: boolean;
  createdAt: string;
}

export interface ReportInsights {
  reportId: string;
  summary: string;
  keyMetrics: Array<{
    metric: string;
    value: number | string;
    change?: number; // percentage
    trend?: 'up' | 'down' | 'stable';
  }>;
  trends: Array<{
    description: string;
    significance: 'high' | 'medium' | 'low';
  }>;
  recommendations: string[];
  anomalies: Array<{
    description: string;
    severity: 'critical' | 'warning' | 'info';
  }>;
}

export interface ReportData {
  columns: ReportColumn[];
  rows: any[];
  totals?: Record<string, number>;
  metadata: {
    totalRows: number;
    executionTime: number;
    generatedAt: string;
    filters: ReportFilters;
  };
}

// ============================================================================
// Service Implementation
// ============================================================================

class ReportingService {
  private base: Airtable.Base;
  private reportsCache: Map<string, { data: Report[]; timestamp: number }> = new Map();
  private templatesCache: Map<string, { data: ReportTemplate[]; timestamp: number }> = new Map();
  private CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  private REPORT_TEMPLATES: ReportTemplate[] = [
    {
      id: 'sales_summary',
      name: 'Sales Summary Report',
      description: 'Overview of sales performance with key metrics',
      category: 'sales',
      type: 'summary',
      dataSource: 'billing',
      popular: true,
      tags: ['sales', 'revenue', 'performance'],
      config: {
        type: 'summary',
        category: 'sales',
        dataSource: 'billing',
        visualization: 'metric',
        columns: [
          { field: 'total_revenue', label: 'Total Revenue', type: 'currency', aggregation: 'sum' },
          { field: 'order_count', label: 'Orders', type: 'number', aggregation: 'count' },
          { field: 'avg_order_value', label: 'Avg Order Value', type: 'currency', aggregation: 'avg' },
        ],
      },
      createdAt: new Date().toISOString(),
    },
    {
      id: 'customer_acquisition',
      name: 'Customer Acquisition Report',
      description: 'Track new customer acquisition trends',
      category: 'customers',
      type: 'trend',
      dataSource: 'customers',
      popular: true,
      tags: ['customers', 'growth', 'acquisition'],
      config: {
        type: 'trend',
        category: 'customers',
        dataSource: 'customers',
        visualization: 'line_chart',
        columns: [
          { field: 'date', label: 'Date', type: 'date' },
          { field: 'new_customers', label: 'New Customers', type: 'number', aggregation: 'count' },
          { field: 'conversion_rate', label: 'Conversion Rate', type: 'percentage' },
        ],
      },
      createdAt: new Date().toISOString(),
    },
    {
      id: 'task_completion',
      name: 'Task Completion Report',
      description: 'Monitor task completion rates and productivity',
      category: 'tasks',
      type: 'summary',
      dataSource: 'tasks',
      popular: true,
      tags: ['tasks', 'productivity', 'team'],
      config: {
        type: 'summary',
        category: 'tasks',
        dataSource: 'tasks',
        visualization: 'bar_chart',
        columns: [
          { field: 'assigned_to', label: 'Team Member', type: 'string' },
          { field: 'completed_tasks', label: 'Completed', type: 'number', aggregation: 'count' },
          { field: 'completion_rate', label: 'Completion Rate', type: 'percentage' },
        ],
      },
      createdAt: new Date().toISOString(),
    },
    {
      id: 'revenue_forecast',
      name: 'Revenue Forecast',
      description: 'Predict future revenue based on historical data',
      category: 'revenue',
      type: 'forecast',
      dataSource: 'billing',
      popular: true,
      tags: ['revenue', 'forecast', 'planning'],
      config: {
        type: 'forecast',
        category: 'revenue',
        dataSource: 'billing',
        visualization: 'area_chart',
        columns: [
          { field: 'month', label: 'Month', type: 'date' },
          { field: 'actual_revenue', label: 'Actual', type: 'currency' },
          { field: 'forecasted_revenue', label: 'Forecast', type: 'currency' },
        ],
      },
      createdAt: new Date().toISOString(),
    },
    {
      id: 'communication_metrics',
      name: 'Communication Metrics',
      description: 'Track email and message communication volume',
      category: 'operations',
      type: 'detailed',
      dataSource: 'communications',
      popular: false,
      tags: ['communications', 'volume', 'engagement'],
      config: {
        type: 'detailed',
        category: 'operations',
        dataSource: 'communications',
        visualization: 'table',
        columns: [
          { field: 'channel', label: 'Channel', type: 'string' },
          { field: 'sent_count', label: 'Sent', type: 'number', aggregation: 'sum' },
          { field: 'delivered_count', label: 'Delivered', type: 'number', aggregation: 'sum' },
          { field: 'delivery_rate', label: 'Delivery Rate', type: 'percentage' },
        ],
      },
      createdAt: new Date().toISOString(),
    },
  ];

  constructor() {
    if (!process.env.AIRTABLE_API_KEY || !process.env.AIRTABLE_BASE_ID) {
      throw new Error('Airtable credentials not configured');
    }
    this.base = new Airtable({ apiKey: process.env.AIRTABLE_API_KEY }).base(process.env.AIRTABLE_BASE_ID);
  }

  // ============================================================================
  // Report Management
  // ============================================================================

  async createReport(data: {
    name: string;
    description?: string;
    type: ReportType;
    category: ReportCategory;
    dataSource: DataSource;
    filters: ReportFilters;
    groupBy?: string[];
    sortBy?: SortOption[];
    columns: ReportColumn[];
    visualization: VisualizationType;
    schedule?: ReportSchedule;
    recipients?: string[];
    format: ExportFormat;
    ownerId: string;
    shared?: boolean;
    sharedWith?: string[];
    metadata?: Record<string, any>;
  }): Promise<Report> {
    const now = new Date().toISOString();
    const record = await this.base('Reports').create({
      name: data.name,
      description: data.description,
      type: data.type,
      category: data.category,
      dataSource: data.dataSource,
      filters: JSON.stringify(data.filters),
      groupBy: JSON.stringify(data.groupBy || []),
      sortBy: JSON.stringify(data.sortBy || []),
      columns: JSON.stringify(data.columns),
      visualization: data.visualization,
      schedule: JSON.stringify(data.schedule || null),
      recipients: JSON.stringify(data.recipients || []),
      format: data.format,
      ownerId: data.ownerId,
      shared: data.shared ?? false,
      sharedWith: JSON.stringify(data.sharedWith || []),
      metadata: JSON.stringify(data.metadata || {}),
      createdAt: now,
      updatedAt: now,
    });

    this.invalidateCache('reports');
    return this.mapRecordToReport(record);
  }

  async getReport(reportId: string): Promise<Report | null> {
    try {
      const record = await this.base('Reports').find(reportId);
      return this.mapRecordToReport(record);
    } catch (error: any) {
      return null;
    }
  }

  async listReports(filters?: {
    ownerId?: string;
    category?: ReportCategory;
    type?: ReportType;
    dataSource?: DataSource;
    shared?: boolean;
  }): Promise<Report[]> {
    const cacheKey = `reports-${JSON.stringify(filters)}`;
    const cached = this.reportsCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    const filterFormulas: string[] = [];
    if (filters?.ownerId) filterFormulas.push(`{ownerId} = '${filters.ownerId}'`);
    if (filters?.category) filterFormulas.push(`{category} = '${filters.category}'`);
    if (filters?.type) filterFormulas.push(`{type} = '${filters.type}'`);
    if (filters?.dataSource) filterFormulas.push(`{dataSource} = '${filters.dataSource}'`);
    if (filters?.shared !== undefined) {
      filterFormulas.push(`{shared} = ${filters.shared ? 'TRUE()' : 'FALSE()'}`);
    }

    const records = await this.base('Reports')
      .select({
        filterByFormula: filterFormulas.length > 0 ? `AND(${filterFormulas.join(', ')})` : '',
        sort: [{ field: 'createdAt', direction: 'desc' }],
      })
      .all();

    const reports = records.map(r => this.mapRecordToReport(r));
    this.reportsCache.set(cacheKey, { data: reports, timestamp: Date.now() });
    return reports;
  }

  async updateReport(
    reportId: string,
    updates: Partial<Omit<Report, 'id' | 'createdAt' | 'ownerId'>>
  ): Promise<Report> {
    const updateData: any = {
      updatedAt: new Date().toISOString(),
    };

    if (updates.name !== undefined) updateData.name = updates.name;
    if (updates.description !== undefined) updateData.description = updates.description;
    if (updates.type !== undefined) updateData.type = updates.type;
    if (updates.category !== undefined) updateData.category = updates.category;
    if (updates.dataSource !== undefined) updateData.dataSource = updates.dataSource;
    if (updates.filters !== undefined) updateData.filters = JSON.stringify(updates.filters);
    if (updates.groupBy !== undefined) updateData.groupBy = JSON.stringify(updates.groupBy);
    if (updates.sortBy !== undefined) updateData.sortBy = JSON.stringify(updates.sortBy);
    if (updates.columns !== undefined) updateData.columns = JSON.stringify(updates.columns);
    if (updates.visualization !== undefined) updateData.visualization = updates.visualization;
    if (updates.schedule !== undefined) updateData.schedule = JSON.stringify(updates.schedule);
    if (updates.recipients !== undefined) updateData.recipients = JSON.stringify(updates.recipients);
    if (updates.format !== undefined) updateData.format = updates.format;
    if (updates.shared !== undefined) updateData.shared = updates.shared;
    if (updates.sharedWith !== undefined) updateData.sharedWith = JSON.stringify(updates.sharedWith);
    if (updates.metadata !== undefined) updateData.metadata = JSON.stringify(updates.metadata);

    const record = await this.base('Reports').update(reportId, updateData);
    this.invalidateCache('reports');
    return this.mapRecordToReport(record);
  }

  async deleteReport(reportId: string): Promise<void> {
    await this.base('Reports').destroy(reportId);
    this.invalidateCache('reports');
  }

  // ============================================================================
  // Report Execution
  // ============================================================================

  async executeReport(
    reportId: string,
    options?: {
      userId?: string;
      triggeredBy?: 'manual' | 'schedule' | 'api';
      customFilters?: ReportFilters;
    }
  ): Promise<ReportExecution> {
    const report = await this.getReport(reportId);
    if (!report) {
      throw new Error('Report not found');
    }

    const now = new Date().toISOString();
    const execution = await this.createReportExecution({
      reportId,
      status: 'running',
      startedAt: now,
      triggeredBy: options?.triggeredBy || 'manual',
      userId: options?.userId,
    });

    // Simulate report execution (in production, this would query actual data)
    setTimeout(async () => {
      const executionTime = Math.floor(Math.random() * 5000) + 1000; // 1-6 seconds
      const rowCount = Math.floor(Math.random() * 10000) + 100;

      await this.updateReportExecution(execution.id, {
        status: 'completed',
        completedAt: new Date().toISOString(),
        executionTime,
        rowCount,
        generatedFileUrl: `/reports/${reportId}/export-${execution.id}.${report.format}`,
      });

      await this.updateReport(reportId, {
        lastRunAt: new Date().toISOString(),
      });
    }, 2000);

    return execution;
  }

  async getReportData(
    reportId: string,
    options?: {
      limit?: number;
      offset?: number;
      customFilters?: ReportFilters;
    }
  ): Promise<ReportData> {
    const report = await this.getReport(reportId);
    if (!report) {
      throw new Error('Report not found');
    }

    // Simulate data generation (in production, query actual data sources)
    const startTime = Date.now();
    const rows = this.generateMockData(report, options?.limit || 100);
    const executionTime = Date.now() - startTime;

    return {
      columns: report.columns,
      rows,
      totals: this.calculateTotals(rows, report.columns),
      metadata: {
        totalRows: rows.length,
        executionTime,
        generatedAt: new Date().toISOString(),
        filters: options?.customFilters || report.filters,
      },
    };
  }

  async getReportInsights(reportId: string): Promise<ReportInsights> {
    const report = await this.getReport(reportId);
    if (!report) {
      throw new Error('Report not found');
    }

    const data = await this.getReportData(reportId);

    // Generate AI-powered insights (simulated)
    return {
      reportId,
      summary: `Analysis of ${data.rows.length} records from ${report.dataSource} module`,
      keyMetrics: [
        {
          metric: 'Total Records',
          value: data.rows.length,
          change: 12.5,
          trend: 'up',
        },
        {
          metric: 'Average Value',
          value: '$1,234.56',
          change: -3.2,
          trend: 'down',
        },
      ],
      trends: [
        {
          description: 'Steady growth in customer acquisition over the past month',
          significance: 'high',
        },
        {
          description: 'Slight decrease in average order value',
          significance: 'medium',
        },
      ],
      recommendations: [
        'Consider focusing on high-value customer segments',
        'Review pricing strategy to improve average order value',
        'Optimize conversion funnel for better acquisition rates',
      ],
      anomalies: [
        {
          description: 'Unusual spike in activity on 2025-11-15',
          severity: 'warning',
        },
      ],
    };
  }

  // ============================================================================
  // Report Execution Management
  // ============================================================================

  private async createReportExecution(data: {
    reportId: string;
    status: 'running' | 'completed' | 'failed';
    startedAt: string;
    triggeredBy: 'manual' | 'schedule' | 'api';
    userId?: string;
  }): Promise<ReportExecution> {
    const record = await this.base('ReportExecutions').create({
      reportId: data.reportId,
      status: data.status,
      startedAt: data.startedAt,
      triggeredBy: data.triggeredBy,
      userId: data.userId,
    });

    return this.mapRecordToReportExecution(record);
  }

  private async updateReportExecution(
    executionId: string,
    updates: {
      status?: 'running' | 'completed' | 'failed';
      completedAt?: string;
      executionTime?: number;
      rowCount?: number;
      error?: string;
      generatedFileUrl?: string;
    }
  ): Promise<ReportExecution> {
    const updateData: any = {};

    if (updates.status !== undefined) updateData.status = updates.status;
    if (updates.completedAt !== undefined) updateData.completedAt = updates.completedAt;
    if (updates.executionTime !== undefined) updateData.executionTime = updates.executionTime;
    if (updates.rowCount !== undefined) updateData.rowCount = updates.rowCount;
    if (updates.error !== undefined) updateData.error = updates.error;
    if (updates.generatedFileUrl !== undefined) updateData.generatedFileUrl = updates.generatedFileUrl;

    const record = await this.base('ReportExecutions').update(executionId, updateData);
    return this.mapRecordToReportExecution(record);
  }

  async getReportExecutions(reportId: string, limit = 10): Promise<ReportExecution[]> {
    const records = await this.base('ReportExecutions')
      .select({
        filterByFormula: `{reportId} = '${reportId}'`,
        sort: [{ field: 'startedAt', direction: 'desc' }],
        maxRecords: limit,
      })
      .all();

    return records.map(r => this.mapRecordToReportExecution(r));
  }

  // ============================================================================
  // Report Templates
  // ============================================================================

  getReportTemplates(category?: ReportCategory): ReportTemplate[] {
    if (category) {
      return this.REPORT_TEMPLATES.filter(t => t.category === category);
    }
    return this.REPORT_TEMPLATES;
  }

  getReportTemplate(templateId: string): ReportTemplate | null {
    return this.REPORT_TEMPLATES.find(t => t.id === templateId) || null;
  }

  async createReportFromTemplate(
    templateId: string,
    customizations: {
      name: string;
      ownerId: string;
      filters?: ReportFilters;
      schedule?: ReportSchedule;
    }
  ): Promise<Report> {
    const template = this.getReportTemplate(templateId);
    if (!template) {
      throw new Error('Template not found');
    }

    return this.createReport({
      ...template.config,
      name: customizations.name,
      ownerId: customizations.ownerId,
      filters: customizations.filters || template.config.filters || { customFilters: {} },
      schedule: customizations.schedule,
      type: template.config.type || 'summary',
      category: template.config.category || 'custom',
      dataSource: template.config.dataSource || 'custom',
      columns: template.config.columns || [],
      visualization: template.config.visualization || 'table',
      format: template.config.format || 'json',
    });
  }

  // ============================================================================
  // Utilities
  // ============================================================================

  async clearCache(): Promise<void> {
    this.reportsCache.clear();
    this.templatesCache.clear();
  }

  private invalidateCache(type: 'reports' | 'templates' | 'all'): void {
    if (type === 'reports' || type === 'all') {
      this.reportsCache.clear();
    }
    if (type === 'templates' || type === 'all') {
      this.templatesCache.clear();
    }
  }

  private generateMockData(report: Report, count: number): any[] {
    const rows: any[] = [];
    for (let i = 0; i < count; i++) {
      const row: any = {};
      report.columns.forEach(col => {
        switch (col.type) {
          case 'string':
            row[col.field] = `Sample ${i + 1}`;
            break;
          case 'number':
            row[col.field] = Math.floor(Math.random() * 1000);
            break;
          case 'currency':
            row[col.field] = (Math.random() * 10000).toFixed(2);
            break;
          case 'percentage':
            row[col.field] = (Math.random() * 100).toFixed(2);
            break;
          case 'date':
            row[col.field] = new Date(Date.now() - Math.random() * 90 * 24 * 60 * 60 * 1000)
              .toISOString()
              .split('T')[0];
            break;
          case 'boolean':
            row[col.field] = Math.random() > 0.5;
            break;
        }
      });
      rows.push(row);
    }
    return rows;
  }

  private calculateTotals(rows: any[], columns: ReportColumn[]): Record<string, number> {
    const totals: Record<string, number> = {};

    columns.forEach(col => {
      if (col.aggregation && (col.type === 'number' || col.type === 'currency')) {
        const values = rows.map(r => parseFloat(r[col.field]) || 0);

        switch (col.aggregation) {
          case 'sum':
            totals[col.field] = values.reduce((a, b) => a + b, 0);
            break;
          case 'avg':
            totals[col.field] = values.reduce((a, b) => a + b, 0) / values.length;
            break;
          case 'count':
            totals[col.field] = rows.length;
            break;
          case 'min':
            totals[col.field] = Math.min(...values);
            break;
          case 'max':
            totals[col.field] = Math.max(...values);
            break;
        }
      }
    });

    return totals;
  }

  private mapRecordToReport(record: any): Report {
    return {
      id: record.id,
      name: record.fields.name,
      description: record.fields.description,
      type: record.fields.type,
      category: record.fields.category,
      dataSource: record.fields.dataSource,
      filters: record.fields.filters ? JSON.parse(record.fields.filters) : { customFilters: {} },
      groupBy: record.fields.groupBy ? JSON.parse(record.fields.groupBy) : [],
      sortBy: record.fields.sortBy ? JSON.parse(record.fields.sortBy) : [],
      columns: record.fields.columns ? JSON.parse(record.fields.columns) : [],
      visualization: record.fields.visualization,
      schedule: record.fields.schedule ? JSON.parse(record.fields.schedule) : undefined,
      recipients: record.fields.recipients ? JSON.parse(record.fields.recipients) : [],
      format: record.fields.format,
      ownerId: record.fields.ownerId,
      shared: record.fields.shared ?? false,
      sharedWith: record.fields.sharedWith ? JSON.parse(record.fields.sharedWith) : [],
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {},
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
      lastRunAt: record.fields.lastRunAt,
    };
  }

  private mapRecordToReportExecution(record: any): ReportExecution {
    return {
      id: record.id,
      reportId: record.fields.reportId,
      status: record.fields.status,
      startedAt: record.fields.startedAt,
      completedAt: record.fields.completedAt,
      executionTime: record.fields.executionTime,
      rowCount: record.fields.rowCount,
      error: record.fields.error,
      generatedFileUrl: record.fields.generatedFileUrl,
      triggeredBy: record.fields.triggeredBy,
      userId: record.fields.userId,
    };
  }
}

export const reportingService = new ReportingService();
