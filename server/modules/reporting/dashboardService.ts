import Airtable from 'airtable';

// ============================================================================
// TypeScript Interfaces
// ============================================================================

export interface Dashboard {
  id: string;
  name: string;
  description?: string;
  ownerId: string;
  shared: boolean;
  sharedWith?: string[];
  layout: DashboardLayout;
  widgets: Widget[];
  refreshInterval?: number; // seconds
  theme?: 'light' | 'dark' | 'auto';
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface DashboardLayout {
  columns: number; // grid columns (e.g., 12)
  rows: number; // grid rows (e.g., 6)
  gap: number; // spacing between widgets
}

export interface Widget {
  id: string;
  type: WidgetType;
  title: string;
  position: WidgetPosition;
  size: WidgetSize;
  config: WidgetConfig;
  dataSource?: string;
  refreshInterval?: number; // seconds
  visible: boolean;
}

export type WidgetType =
  | 'metric'
  | 'chart'
  | 'table'
  | 'list'
  | 'gauge'
  | 'progress'
  | 'timeline'
  | 'calendar'
  | 'map'
  | 'text'
  | 'iframe'
  | 'custom';

export interface WidgetPosition {
  x: number; // column start
  y: number; // row start
}

export interface WidgetSize {
  width: number; // columns span
  height: number; // rows span
}

export interface WidgetConfig {
  // Metric widget
  metricValue?: number | string;
  metricChange?: number;
  metricTrend?: 'up' | 'down' | 'stable';
  metricFormat?: 'number' | 'currency' | 'percentage';
  metricColor?: string;

  // Chart widget
  chartType?: 'line' | 'bar' | 'pie' | 'area' | 'scatter' | 'doughnut';
  chartData?: ChartData;
  chartOptions?: Record<string, any>;

  // Table widget
  tableColumns?: Array<{ field: string; label: string; sortable?: boolean }>;
  tableData?: any[];
  tablePagination?: boolean;
  tablePageSize?: number;

  // List widget
  listItems?: Array<{ id: string; title: string; subtitle?: string; icon?: string }>;
  listActions?: Array<{ label: string; action: string }>;

  // Gauge widget
  gaugeValue?: number;
  gaugeMin?: number;
  gaugeMax?: number;
  gaugeThresholds?: Array<{ value: number; color: string }>;

  // Progress widget
  progressValue?: number;
  progressMax?: number;
  progressLabel?: string;
  progressColor?: string;

  // Timeline widget
  timelineEvents?: Array<{
    date: string;
    title: string;
    description?: string;
    icon?: string;
    color?: string;
  }>;

  // Text widget
  textContent?: string;
  textFormat?: 'plain' | 'markdown' | 'html';

  // iframe widget
  iframeUrl?: string;
  iframeHeight?: number;

  // Custom config
  customConfig?: Record<string, any>;
}

export interface ChartData {
  labels: string[];
  datasets: Array<{
    label: string;
    data: number[];
    backgroundColor?: string | string[];
    borderColor?: string | string[];
    borderWidth?: number;
  }>;
}

export interface DashboardTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  previewUrl?: string;
  layout: DashboardLayout;
  widgets: Omit<Widget, 'id'>[];
  popular: boolean;
  tags?: string[];
}

export interface DashboardSnapshot {
  id: string;
  dashboardId: string;
  name: string;
  description?: string;
  data: Record<string, any>; // widget data snapshot
  createdBy: string;
  createdAt: string;
}

// ============================================================================
// Service Implementation
// ============================================================================

class DashboardService {
  private base: Airtable.Base;
  private dashboardsCache: Map<string, { data: Dashboard[]; timestamp: number }> = new Map();
  private CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  private DASHBOARD_TEMPLATES: DashboardTemplate[] = [
    {
      id: 'executive_overview',
      name: 'Executive Overview',
      description: 'High-level metrics for business overview',
      category: 'Business',
      popular: true,
      tags: ['executive', 'overview', 'kpi'],
      layout: { columns: 12, rows: 6, gap: 16 },
      widgets: [
        {
          type: 'metric',
          title: 'Total Revenue',
          position: { x: 0, y: 0 },
          size: { width: 3, height: 1 },
          config: {
            metricValue: '$125,432',
            metricChange: 12.5,
            metricTrend: 'up',
            metricFormat: 'currency',
            metricColor: '#10b981',
          },
          visible: true,
        },
        {
          type: 'metric',
          title: 'Active Customers',
          position: { x: 3, y: 0 },
          size: { width: 3, height: 1 },
          config: {
            metricValue: '1,234',
            metricChange: 8.3,
            metricTrend: 'up',
            metricFormat: 'number',
            metricColor: '#3b82f6',
          },
          visible: true,
        },
        {
          type: 'metric',
          title: 'Conversion Rate',
          position: { x: 6, y: 0 },
          size: { width: 3, height: 1 },
          config: {
            metricValue: '24.5%',
            metricChange: -2.1,
            metricTrend: 'down',
            metricFormat: 'percentage',
            metricColor: '#ef4444',
          },
          visible: true,
        },
        {
          type: 'metric',
          title: 'Avg Order Value',
          position: { x: 9, y: 0 },
          size: { width: 3, height: 1 },
          config: {
            metricValue: '$101.63',
            metricChange: 0,
            metricTrend: 'stable',
            metricFormat: 'currency',
            metricColor: '#8b5cf6',
          },
          visible: true,
        },
        {
          type: 'chart',
          title: 'Revenue Trend',
          position: { x: 0, y: 1 },
          size: { width: 8, height: 2 },
          config: {
            chartType: 'line',
            chartData: {
              labels: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun'],
              datasets: [
                {
                  label: 'Revenue',
                  data: [65000, 72000, 68000, 89000, 95000, 125000],
                  borderColor: '#10b981',
                  backgroundColor: 'rgba(16, 185, 129, 0.1)',
                },
              ],
            },
          },
          visible: true,
        },
        {
          type: 'chart',
          title: 'Customer Distribution',
          position: { x: 8, y: 1 },
          size: { width: 4, height: 2 },
          config: {
            chartType: 'pie',
            chartData: {
              labels: ['New', 'Returning', 'At Risk'],
              datasets: [
                {
                  data: [30, 55, 15],
                  backgroundColor: ['#3b82f6', '#10b981', '#ef4444'],
                },
              ],
            },
          },
          visible: true,
        },
      ],
    },
    {
      id: 'sales_dashboard',
      name: 'Sales Dashboard',
      description: 'Track sales performance and pipeline',
      category: 'Sales',
      popular: true,
      tags: ['sales', 'pipeline', 'deals'],
      layout: { columns: 12, rows: 6, gap: 16 },
      widgets: [
        {
          type: 'gauge',
          title: 'Sales Target',
          position: { x: 0, y: 0 },
          size: { width: 4, height: 2 },
          config: {
            gaugeValue: 75,
            gaugeMin: 0,
            gaugeMax: 100,
            gaugeThresholds: [
              { value: 50, color: '#ef4444' },
              { value: 75, color: '#f59e0b' },
              { value: 90, color: '#10b981' },
            ],
          },
          visible: true,
        },
        {
          type: 'chart',
          title: 'Pipeline by Stage',
          position: { x: 4, y: 0 },
          size: { width: 8, height: 2 },
          config: {
            chartType: 'bar',
            chartData: {
              labels: ['Lead', 'Qualified', 'Proposal', 'Negotiation', 'Closed'],
              datasets: [
                {
                  label: 'Deals',
                  data: [45, 32, 18, 12, 8],
                  backgroundColor: '#3b82f6',
                },
              ],
            },
          },
          visible: true,
        },
      ],
    },
    {
      id: 'team_productivity',
      name: 'Team Productivity',
      description: 'Monitor team performance and tasks',
      category: 'Team',
      popular: true,
      tags: ['team', 'productivity', 'tasks'],
      layout: { columns: 12, rows: 6, gap: 16 },
      widgets: [
        {
          type: 'progress',
          title: 'Sprint Progress',
          position: { x: 0, y: 0 },
          size: { width: 6, height: 1 },
          config: {
            progressValue: 65,
            progressMax: 100,
            progressLabel: '65% Complete',
            progressColor: '#3b82f6',
          },
          visible: true,
        },
        {
          type: 'table',
          title: 'Active Tasks',
          position: { x: 0, y: 1 },
          size: { width: 12, height: 2 },
          config: {
            tableColumns: [
              { field: 'task', label: 'Task', sortable: true },
              { field: 'assignee', label: 'Assignee', sortable: true },
              { field: 'status', label: 'Status', sortable: true },
              { field: 'due', label: 'Due Date', sortable: true },
            ],
            tablePagination: true,
            tablePageSize: 10,
          },
          visible: true,
        },
      ],
    },
  ];

  constructor() {
    if (!process.env.AIRTABLE_API_KEY || !process.env.AIRTABLE_BASE_ID) {
      throw new Error('Airtable credentials not configured');
    }
    this.base = new Airtable({ apiKey: process.env.AIRTABLE_API_KEY }).base(process.env.AIRTABLE_BASE_ID);
  }

  // ============================================================================
  // Dashboard Management
  // ============================================================================

  async createDashboard(data: {
    name: string;
    description?: string;
    ownerId: string;
    shared?: boolean;
    sharedWith?: string[];
    layout: DashboardLayout;
    widgets?: Widget[];
    refreshInterval?: number;
    theme?: 'light' | 'dark' | 'auto';
    metadata?: Record<string, any>;
  }): Promise<Dashboard> {
    const now = new Date().toISOString();
    const record = await this.base('Dashboards').create({
      name: data.name,
      description: data.description,
      ownerId: data.ownerId,
      shared: data.shared ?? false,
      sharedWith: JSON.stringify(data.sharedWith || []),
      layout: JSON.stringify(data.layout),
      widgets: JSON.stringify(data.widgets || []),
      refreshInterval: data.refreshInterval,
      theme: data.theme || 'auto',
      metadata: JSON.stringify(data.metadata || {}),
      createdAt: now,
      updatedAt: now,
    });

    this.invalidateCache();
    return this.mapRecordToDashboard(record);
  }

  async getDashboard(dashboardId: string): Promise<Dashboard | null> {
    try {
      const record = await this.base('Dashboards').find(dashboardId);
      return this.mapRecordToDashboard(record);
    } catch (error: any) {
      return null;
    }
  }

  async listDashboards(filters?: { ownerId?: string; shared?: boolean }): Promise<Dashboard[]> {
    const cacheKey = `dashboards-${JSON.stringify(filters)}`;
    const cached = this.dashboardsCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    const filterFormulas: string[] = [];
    if (filters?.ownerId) filterFormulas.push(`{ownerId} = '${filters.ownerId}'`);
    if (filters?.shared !== undefined) {
      filterFormulas.push(`{shared} = ${filters.shared ? 'TRUE()' : 'FALSE()'}`);
    }

    const records = await this.base('Dashboards')
      .select({
        filterByFormula: filterFormulas.length > 0 ? `AND(${filterFormulas.join(', ')})` : '',
        sort: [{ field: 'updatedAt', direction: 'desc' }],
      })
      .all();

    const dashboards = records.map(r => this.mapRecordToDashboard(r));
    this.dashboardsCache.set(cacheKey, { data: dashboards, timestamp: Date.now() });
    return dashboards;
  }

  async updateDashboard(
    dashboardId: string,
    updates: Partial<Omit<Dashboard, 'id' | 'createdAt' | 'ownerId'>>
  ): Promise<Dashboard> {
    const updateData: any = {
      updatedAt: new Date().toISOString(),
    };

    if (updates.name !== undefined) updateData.name = updates.name;
    if (updates.description !== undefined) updateData.description = updates.description;
    if (updates.shared !== undefined) updateData.shared = updates.shared;
    if (updates.sharedWith !== undefined) updateData.sharedWith = JSON.stringify(updates.sharedWith);
    if (updates.layout !== undefined) updateData.layout = JSON.stringify(updates.layout);
    if (updates.widgets !== undefined) updateData.widgets = JSON.stringify(updates.widgets);
    if (updates.refreshInterval !== undefined) updateData.refreshInterval = updates.refreshInterval;
    if (updates.theme !== undefined) updateData.theme = updates.theme;
    if (updates.metadata !== undefined) updateData.metadata = JSON.stringify(updates.metadata);

    const record = await this.base('Dashboards').update(dashboardId, updateData);
    this.invalidateCache();
    return this.mapRecordToDashboard(record);
  }

  async deleteDashboard(dashboardId: string): Promise<void> {
    await this.base('Dashboards').destroy(dashboardId);
    this.invalidateCache();
  }

  // ============================================================================
  // Widget Management
  // ============================================================================

  async addWidget(dashboardId: string, widget: Omit<Widget, 'id'>): Promise<Dashboard> {
    const dashboard = await this.getDashboard(dashboardId);
    if (!dashboard) {
      throw new Error('Dashboard not found');
    }

    const newWidget: Widget = {
      ...widget,
      id: `widget_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
    };

    const updatedWidgets = [...dashboard.widgets, newWidget];
    return this.updateDashboard(dashboardId, { widgets: updatedWidgets });
  }

  async updateWidget(dashboardId: string, widgetId: string, updates: Partial<Widget>): Promise<Dashboard> {
    const dashboard = await this.getDashboard(dashboardId);
    if (!dashboard) {
      throw new Error('Dashboard not found');
    }

    const widgetIndex = dashboard.widgets.findIndex(w => w.id === widgetId);
    if (widgetIndex === -1) {
      throw new Error('Widget not found');
    }

    const updatedWidgets = [...dashboard.widgets];
    updatedWidgets[widgetIndex] = { ...updatedWidgets[widgetIndex], ...updates };

    return this.updateDashboard(dashboardId, { widgets: updatedWidgets });
  }

  async removeWidget(dashboardId: string, widgetId: string): Promise<Dashboard> {
    const dashboard = await this.getDashboard(dashboardId);
    if (!dashboard) {
      throw new Error('Dashboard not found');
    }

    const updatedWidgets = dashboard.widgets.filter(w => w.id !== widgetId);
    return this.updateDashboard(dashboardId, { widgets: updatedWidgets });
  }

  async reorderWidgets(
    dashboardId: string,
    widgetOrder: Array<{ widgetId: string; position: WidgetPosition }>
  ): Promise<Dashboard> {
    const dashboard = await this.getDashboard(dashboardId);
    if (!dashboard) {
      throw new Error('Dashboard not found');
    }

    const updatedWidgets = dashboard.widgets.map(widget => {
      const newPosition = widgetOrder.find(w => w.widgetId === widget.id);
      return newPosition ? { ...widget, position: newPosition.position } : widget;
    });

    return this.updateDashboard(dashboardId, { widgets: updatedWidgets });
  }

  // ============================================================================
  // Dashboard Templates
  // ============================================================================

  getDashboardTemplates(category?: string): DashboardTemplate[] {
    if (category) {
      return this.DASHBOARD_TEMPLATES.filter(t => t.category === category);
    }
    return this.DASHBOARD_TEMPLATES;
  }

  getDashboardTemplate(templateId: string): DashboardTemplate | null {
    return this.DASHBOARD_TEMPLATES.find(t => t.id === templateId) || null;
  }

  async createDashboardFromTemplate(
    templateId: string,
    customizations: {
      name: string;
      ownerId: string;
      description?: string;
    }
  ): Promise<Dashboard> {
    const template = this.getDashboardTemplate(templateId);
    if (!template) {
      throw new Error('Template not found');
    }

    // Generate widget IDs for template widgets
    const widgets: Widget[] = template.widgets.map((w, i) => ({
      ...w,
      id: `widget_${Date.now()}_${i}`,
    }));

    return this.createDashboard({
      name: customizations.name,
      description: customizations.description || template.description,
      ownerId: customizations.ownerId,
      layout: template.layout,
      widgets,
      theme: 'auto',
    });
  }

  // ============================================================================
  // Dashboard Snapshots
  // ============================================================================

  async createSnapshot(data: {
    dashboardId: string;
    name: string;
    description?: string;
    createdBy: string;
  }): Promise<DashboardSnapshot> {
    const dashboard = await this.getDashboard(data.dashboardId);
    if (!dashboard) {
      throw new Error('Dashboard not found');
    }

    // Capture current widget data
    const snapshotData: Record<string, any> = {};
    dashboard.widgets.forEach(widget => {
      snapshotData[widget.id] = {
        config: widget.config,
        timestamp: new Date().toISOString(),
      };
    });

    const now = new Date().toISOString();
    const record = await this.base('DashboardSnapshots').create({
      dashboardId: data.dashboardId,
      name: data.name,
      description: data.description,
      data: JSON.stringify(snapshotData),
      createdBy: data.createdBy,
      createdAt: now,
    });

    return this.mapRecordToSnapshot(record);
  }

  async getSnapshot(snapshotId: string): Promise<DashboardSnapshot | null> {
    try {
      const record = await this.base('DashboardSnapshots').find(snapshotId);
      return this.mapRecordToSnapshot(record);
    } catch (error: any) {
      return null;
    }
  }

  async listSnapshots(dashboardId: string): Promise<DashboardSnapshot[]> {
    const records = await this.base('DashboardSnapshots')
      .select({
        filterByFormula: `{dashboardId} = '${dashboardId}'`,
        sort: [{ field: 'createdAt', direction: 'desc' }],
        maxRecords: 20,
      })
      .all();

    return records.map(r => this.mapRecordToSnapshot(r));
  }

  async deleteSnapshot(snapshotId: string): Promise<void> {
    await this.base('DashboardSnapshots').destroy(snapshotId);
  }

  // ============================================================================
  // Widget Data Retrieval
  // ============================================================================

  async getWidgetData(dashboardId: string, widgetId: string): Promise<any> {
    const dashboard = await this.getDashboard(dashboardId);
    if (!dashboard) {
      throw new Error('Dashboard not found');
    }

    const widget = dashboard.widgets.find(w => w.id === widgetId);
    if (!widget) {
      throw new Error('Widget not found');
    }

    // Return current widget configuration
    // In production, this would fetch live data based on widget.dataSource
    return {
      widgetId,
      type: widget.type,
      data: widget.config,
      lastUpdated: new Date().toISOString(),
    };
  }

  async refreshDashboardData(dashboardId: string): Promise<Record<string, any>> {
    const dashboard = await this.getDashboard(dashboardId);
    if (!dashboard) {
      throw new Error('Dashboard not found');
    }

    const widgetData: Record<string, any> = {};

    for (const widget of dashboard.widgets) {
      widgetData[widget.id] = await this.getWidgetData(dashboardId, widget.id);
    }

    return {
      dashboardId,
      widgets: widgetData,
      refreshedAt: new Date().toISOString(),
    };
  }

  // ============================================================================
  // Utilities
  // ============================================================================

  async clearCache(): Promise<void> {
    this.dashboardsCache.clear();
  }

  private invalidateCache(): void {
    this.dashboardsCache.clear();
  }

  private mapRecordToDashboard(record: any): Dashboard {
    return {
      id: record.id,
      name: record.fields.name,
      description: record.fields.description,
      ownerId: record.fields.ownerId,
      shared: record.fields.shared ?? false,
      sharedWith: record.fields.sharedWith ? JSON.parse(record.fields.sharedWith) : [],
      layout: record.fields.layout ? JSON.parse(record.fields.layout) : { columns: 12, rows: 6, gap: 16 },
      widgets: record.fields.widgets ? JSON.parse(record.fields.widgets) : [],
      refreshInterval: record.fields.refreshInterval,
      theme: record.fields.theme || 'auto',
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {},
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private mapRecordToSnapshot(record: any): DashboardSnapshot {
    return {
      id: record.id,
      dashboardId: record.fields.dashboardId,
      name: record.fields.name,
      description: record.fields.description,
      data: record.fields.data ? JSON.parse(record.fields.data) : {},
      createdBy: record.fields.createdBy,
      createdAt: record.fields.createdAt,
    };
  }
}

export const dashboardService = new DashboardService();
