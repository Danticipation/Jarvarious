import Airtable from 'airtable';

const base = new Airtable({ apiKey: process.env.AIRTABLE_API_KEY }).base(process.env.AIRTABLE_BASE_ID!);

// Types
export type DataSourceType =
  | 'database'
  | 'api'
  | 'file'
  | 'cloud-storage'
  | 'crm'
  | 'erp'
  | 'web-analytics'
  | 'marketing'
  | 'other';
export type DataSourceStatus = 'active' | 'inactive' | 'error' | 'syncing';
export type ETLStatus = 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
export type ETLFrequency = 'real-time' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'on-demand';
export type DimensionType = 'time' | 'geography' | 'product' | 'customer' | 'employee' | 'custom';
export type AggregationType = 'sum' | 'avg' | 'min' | 'max' | 'count' | 'distinct';
export type ChartType = 'bar' | 'line' | 'pie' | 'area' | 'scatter' | 'table' | 'metric' | 'funnel' | 'heatmap';
export type DashboardStatus = 'draft' | 'published' | 'archived';

export interface DataSource {
  id: string;
  name: string;
  type: DataSourceType;
  status: DataSourceStatus;
  connectionConfig: {
    host?: string;
    port?: number;
    database?: string;
    apiUrl?: string;
    apiKey?: string;
    filePath?: string;
    bucket?: string;
    [key: string]: any;
  };
  refreshInterval?: number; // minutes
  lastSyncAt?: string;
  recordCount?: number;
  errorMessage?: string;
  ownerId?: string;
  ownerName?: string;
  isActive: boolean;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface ETLJob {
  id: string;
  jobNumber: string; // ETL-XXXX-XXXX
  name: string;
  description?: string;
  sourceId: string;
  sourceName?: string;
  targetTable: string;
  status: ETLStatus;
  frequency: ETLFrequency;
  schedule?: string; // cron expression
  transformRules?: {
    field: string;
    transformation: string;
    params?: Record<string, any>;
  }[];
  mappings?: {
    sourceField: string;
    targetField: string;
    dataType?: string;
  }[];
  recordsProcessed?: number;
  recordsSucceeded?: number;
  recordsFailed?: number;
  startedAt?: string;
  completedAt?: string;
  duration?: number; // seconds
  errorLog?: string[];
  nextRunAt?: string;
  isActive: boolean;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface Dimension {
  id: string;
  name: string;
  type: DimensionType;
  tableName: string;
  keyColumn: string;
  attributes: {
    name: string;
    dataType: string;
    description?: string;
  }[];
  hierarchies?: {
    name: string;
    levels: string[];
  }[];
  description?: string;
  isActive: boolean;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface FactTable {
  id: string;
  name: string;
  tableName: string;
  description?: string;
  measures: {
    name: string;
    column: string;
    aggregationType: AggregationType;
    dataType: string;
    format?: string;
  }[];
  dimensionKeys: {
    dimensionId: string;
    dimensionName?: string;
    foreignKey: string;
  }[];
  partitioning?: {
    type: 'time' | 'range' | 'hash';
    column: string;
  };
  recordCount?: number;
  lastUpdated?: string;
  isActive: boolean;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface DataCube {
  id: string;
  name: string;
  description?: string;
  factTableId: string;
  factTableName?: string;
  dimensions: {
    dimensionId: string;
    dimensionName?: string;
    hierarchyName?: string;
  }[];
  measures: {
    name: string;
    expression: string;
    aggregationType: AggregationType;
  }[];
  filters?: {
    dimension: string;
    operator: string;
    value: any;
  }[];
  isPreAggregated: boolean;
  lastRefreshed?: string;
  queryCount?: number;
  avgQueryTime?: number; // milliseconds
  isActive: boolean;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface QueryBuilder {
  id: string;
  queryNumber: string; // QRY-XXXX-XXXX
  name: string;
  description?: string;
  cubeId?: string;
  cubeName?: string;
  selectFields: {
    field: string;
    alias?: string;
    aggregation?: AggregationType;
  }[];
  fromTable: string;
  joins?: {
    type: 'inner' | 'left' | 'right' | 'full';
    table: string;
    on: string;
  }[];
  whereConditions?: {
    field: string;
    operator: string;
    value: any;
    logicalOperator?: 'AND' | 'OR';
  }[];
  groupBy?: string[];
  orderBy?: {
    field: string;
    direction: 'asc' | 'desc';
  }[];
  limit?: number;
  offset?: number;
  generatedSQL?: string;
  lastExecutedAt?: string;
  executionTime?: number; // milliseconds
  resultCount?: number;
  ownerId?: string;
  ownerName?: string;
  isPublic: boolean;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface Visualization {
  id: string;
  visualizationNumber: string; // VIZ-XXXX-XXXX
  name: string;
  description?: string;
  chartType: ChartType;
  queryId?: string;
  queryName?: string;
  dataConfig: {
    xAxis?: string;
    yAxis?: string | string[];
    groupBy?: string;
    aggregation?: AggregationType;
    filters?: Record<string, any>;
  };
  displayConfig: {
    title?: string;
    subtitle?: string;
    showLegend?: boolean;
    showGrid?: boolean;
    colors?: string[];
    height?: number;
    width?: number;
    [key: string]: any;
  };
  refreshInterval?: number; // seconds
  lastRefreshed?: string;
  viewCount?: number;
  ownerId?: string;
  ownerName?: string;
  isPublic: boolean;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface BIDashboard {
  id: string;
  dashboardNumber: string; // DASH-XXXX-XXXX
  name: string;
  description?: string;
  status: DashboardStatus;
  layout: {
    rows: {
      columns: {
        visualizationId: string;
        width: number; // 1-12 grid
        height?: number;
      }[];
    }[];
  };
  filters?: {
    name: string;
    type: string;
    defaultValue?: any;
    options?: any[];
  }[];
  refreshInterval?: number; // seconds
  lastRefreshed?: string;
  viewCount?: number;
  ownerId?: string;
  ownerName?: string;
  sharedWith?: string[]; // user IDs
  isPublic: boolean;
  tags?: string[];
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
}

export interface ScheduledReport {
  id: string;
  reportNumber: string; // RPT-XXXX-XXXX
  name: string;
  description?: string;
  dashboardId?: string;
  dashboardName?: string;
  queryId?: string;
  queryName?: string;
  frequency: ETLFrequency;
  schedule?: string; // cron expression
  format: 'pdf' | 'excel' | 'csv' | 'json' | 'html';
  recipients: {
    email: string;
    name?: string;
  }[];
  filters?: Record<string, any>;
  nextRunAt?: string;
  lastRunAt?: string;
  status: 'active' | 'paused' | 'failed';
  errorMessage?: string;
  deliveryCount?: number;
  ownerId?: string;
  ownerName?: string;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface DataQualityCheck {
  id: string;
  checkNumber: string; // DQC-XXXX-XXXX
  name: string;
  description?: string;
  sourceId?: string;
  sourceName?: string;
  tableName: string;
  checkType: 'completeness' | 'accuracy' | 'consistency' | 'validity' | 'uniqueness' | 'timeliness';
  rules: {
    field?: string;
    condition: string;
    threshold?: number;
    severity: 'low' | 'medium' | 'high' | 'critical';
  }[];
  frequency: ETLFrequency;
  schedule?: string;
  lastRunAt?: string;
  nextRunAt?: string;
  status: 'passing' | 'warning' | 'failing';
  score?: number; // 0-100
  issuesFound?: number;
  isActive: boolean;
  notifyOnFailure: boolean;
  notificationEmails?: string[];
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

class BIService {
  private generateJobNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `ETL-${timestamp}-${random}`;
  }

  private generateQueryNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `QRY-${timestamp}-${random}`;
  }

  private generateVisualizationNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `VIZ-${timestamp}-${random}`;
  }

  private generateDashboardNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `DASH-${timestamp}-${random}`;
  }

  private generateReportNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `RPT-${timestamp}-${random}`;
  }

  private generateCheckNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `DQC-${timestamp}-${random}`;
  }

  // Data Sources
  async createDataSource(params: {
    name: string;
    type: DataSourceType;
    connectionConfig: Record<string, any>;
    refreshInterval?: number;
    ownerId?: string;
    ownerName?: string;
    metadata?: Record<string, any>;
  }): Promise<DataSource> {
    const record = await base('BI_DataSources').create({
      name: params.name,
      type: params.type,
      status: 'inactive',
      connectionConfig: JSON.stringify(params.connectionConfig),
      refreshInterval: params.refreshInterval,
      ownerId: params.ownerId,
      ownerName: params.ownerName,
      isActive: true,
      metadata: params.metadata ? JSON.stringify(params.metadata) : undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    return {
      id: record.id,
      name: record.fields.name as string,
      type: record.fields.type as DataSourceType,
      status: record.fields.status as DataSourceStatus,
      connectionConfig: JSON.parse((record.fields.connectionConfig as string) || '{}'),
      refreshInterval: record.fields.refreshInterval as number | undefined,
      lastSyncAt: record.fields.lastSyncAt as string | undefined,
      recordCount: record.fields.recordCount as number | undefined,
      errorMessage: record.fields.errorMessage as string | undefined,
      ownerId: record.fields.ownerId as string | undefined,
      ownerName: record.fields.ownerName as string | undefined,
      isActive: record.fields.isActive as boolean,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata as string) : undefined,
      createdAt: record.fields.createdAt as string,
      updatedAt: record.fields.updatedAt as string,
    };
  }

  async listDataSources(filters?: {
    type?: DataSourceType;
    status?: DataSourceStatus;
    ownerId?: string;
    isActive?: boolean;
  }): Promise<DataSource[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters?.type) conditions.push(`{type} = '${filters.type}'`);
    if (filters?.status) conditions.push(`{status} = '${filters.status}'`);
    if (filters?.ownerId) conditions.push(`{ownerId} = '${filters.ownerId}'`);
    if (filters?.isActive !== undefined) conditions.push(`{isActive} = ${filters.isActive ? 1 : 0}`);

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await base('BI_DataSources')
      .select({
        filterByFormula: filterFormula || undefined,
        sort: [{ field: 'createdAt', direction: 'desc' }],
      })
      .all();

    return records.map(record => ({
      id: record.id,
      name: record.fields.name as string,
      type: record.fields.type as DataSourceType,
      status: record.fields.status as DataSourceStatus,
      connectionConfig: JSON.parse((record.fields.connectionConfig as string) || '{}'),
      refreshInterval: record.fields.refreshInterval as number | undefined,
      lastSyncAt: record.fields.lastSyncAt as string | undefined,
      recordCount: record.fields.recordCount as number | undefined,
      errorMessage: record.fields.errorMessage as string | undefined,
      ownerId: record.fields.ownerId as string | undefined,
      ownerName: record.fields.ownerName as string | undefined,
      isActive: record.fields.isActive as boolean,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata as string) : undefined,
      createdAt: record.fields.createdAt as string,
      updatedAt: record.fields.updatedAt as string,
    }));
  }

  async updateDataSource(sourceId: string, updates: Partial<DataSource>): Promise<DataSource> {
    const updateFields: Record<string, any> = {
      updatedAt: new Date().toISOString(),
    };

    if (updates.name !== undefined) updateFields.name = updates.name;
    if (updates.status !== undefined) updateFields.status = updates.status;
    if (updates.connectionConfig !== undefined)
      updateFields.connectionConfig = JSON.stringify(updates.connectionConfig);
    if (updates.refreshInterval !== undefined) updateFields.refreshInterval = updates.refreshInterval;
    if (updates.lastSyncAt !== undefined) updateFields.lastSyncAt = updates.lastSyncAt;
    if (updates.recordCount !== undefined) updateFields.recordCount = updates.recordCount;
    if (updates.errorMessage !== undefined) updateFields.errorMessage = updates.errorMessage;
    if (updates.isActive !== undefined) updateFields.isActive = updates.isActive;
    if (updates.metadata !== undefined) updateFields.metadata = JSON.stringify(updates.metadata);

    const record = await base('BI_DataSources').update(sourceId, updateFields);

    return {
      id: record.id,
      name: record.fields.name as string,
      type: record.fields.type as DataSourceType,
      status: record.fields.status as DataSourceStatus,
      connectionConfig: JSON.parse((record.fields.connectionConfig as string) || '{}'),
      refreshInterval: record.fields.refreshInterval as number | undefined,
      lastSyncAt: record.fields.lastSyncAt as string | undefined,
      recordCount: record.fields.recordCount as number | undefined,
      errorMessage: record.fields.errorMessage as string | undefined,
      ownerId: record.fields.ownerId as string | undefined,
      ownerName: record.fields.ownerName as string | undefined,
      isActive: record.fields.isActive as boolean,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata as string) : undefined,
      createdAt: record.fields.createdAt as string,
      updatedAt: record.fields.updatedAt as string,
    };
  }

  async testDataSource(sourceId: string): Promise<{ success: boolean; message?: string; recordCount?: number }> {
    // Simulate connection test
    return {
      success: true,
      message: 'Connection successful',
      recordCount: Math.floor(Math.random() * 10000),
    };
  }

  // ETL Jobs
  async createETLJob(params: {
    name: string;
    description?: string;
    sourceId: string;
    sourceName?: string;
    targetTable: string;
    frequency: ETLFrequency;
    schedule?: string;
    transformRules?: any[];
    mappings?: any[];
    metadata?: Record<string, any>;
  }): Promise<ETLJob> {
    const jobNumber = this.generateJobNumber();

    const record = await base('BI_ETLJobs').create({
      jobNumber,
      name: params.name,
      description: params.description,
      sourceId: params.sourceId,
      sourceName: params.sourceName,
      targetTable: params.targetTable,
      status: 'pending',
      frequency: params.frequency,
      schedule: params.schedule,
      transformRules: params.transformRules ? JSON.stringify(params.transformRules) : undefined,
      mappings: params.mappings ? JSON.stringify(params.mappings) : undefined,
      isActive: true,
      metadata: params.metadata ? JSON.stringify(params.metadata) : undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    return {
      id: record.id,
      jobNumber: record.fields.jobNumber as string,
      name: record.fields.name as string,
      description: record.fields.description as string | undefined,
      sourceId: record.fields.sourceId as string,
      sourceName: record.fields.sourceName as string | undefined,
      targetTable: record.fields.targetTable as string,
      status: record.fields.status as ETLStatus,
      frequency: record.fields.frequency as ETLFrequency,
      schedule: record.fields.schedule as string | undefined,
      transformRules: record.fields.transformRules ? JSON.parse(record.fields.transformRules as string) : undefined,
      mappings: record.fields.mappings ? JSON.parse(record.fields.mappings as string) : undefined,
      recordsProcessed: record.fields.recordsProcessed as number | undefined,
      recordsSucceeded: record.fields.recordsSucceeded as number | undefined,
      recordsFailed: record.fields.recordsFailed as number | undefined,
      startedAt: record.fields.startedAt as string | undefined,
      completedAt: record.fields.completedAt as string | undefined,
      duration: record.fields.duration as number | undefined,
      errorLog: record.fields.errorLog ? JSON.parse(record.fields.errorLog as string) : undefined,
      nextRunAt: record.fields.nextRunAt as string | undefined,
      isActive: record.fields.isActive as boolean,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata as string) : undefined,
      createdAt: record.fields.createdAt as string,
      updatedAt: record.fields.updatedAt as string,
    };
  }

  async listETLJobs(filters?: {
    sourceId?: string;
    status?: ETLStatus;
    frequency?: ETLFrequency;
    isActive?: boolean;
  }): Promise<ETLJob[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters?.sourceId) conditions.push(`{sourceId} = '${filters.sourceId}'`);
    if (filters?.status) conditions.push(`{status} = '${filters.status}'`);
    if (filters?.frequency) conditions.push(`{frequency} = '${filters.frequency}'`);
    if (filters?.isActive !== undefined) conditions.push(`{isActive} = ${filters.isActive ? 1 : 0}`);

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await base('BI_ETLJobs')
      .select({
        filterByFormula: filterFormula || undefined,
        sort: [{ field: 'createdAt', direction: 'desc' }],
      })
      .all();

    return records.map(record => ({
      id: record.id,
      jobNumber: record.fields.jobNumber as string,
      name: record.fields.name as string,
      description: record.fields.description as string | undefined,
      sourceId: record.fields.sourceId as string,
      sourceName: record.fields.sourceName as string | undefined,
      targetTable: record.fields.targetTable as string,
      status: record.fields.status as ETLStatus,
      frequency: record.fields.frequency as ETLFrequency,
      schedule: record.fields.schedule as string | undefined,
      transformRules: record.fields.transformRules ? JSON.parse(record.fields.transformRules as string) : undefined,
      mappings: record.fields.mappings ? JSON.parse(record.fields.mappings as string) : undefined,
      recordsProcessed: record.fields.recordsProcessed as number | undefined,
      recordsSucceeded: record.fields.recordsSucceeded as number | undefined,
      recordsFailed: record.fields.recordsFailed as number | undefined,
      startedAt: record.fields.startedAt as string | undefined,
      completedAt: record.fields.completedAt as string | undefined,
      duration: record.fields.duration as number | undefined,
      errorLog: record.fields.errorLog ? JSON.parse(record.fields.errorLog as string) : undefined,
      nextRunAt: record.fields.nextRunAt as string | undefined,
      isActive: record.fields.isActive as boolean,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata as string) : undefined,
      createdAt: record.fields.createdAt as string,
      updatedAt: record.fields.updatedAt as string,
    }));
  }

  async runETLJob(jobId: string): Promise<ETLJob> {
    const startTime = new Date();

    // Simulate ETL processing
    const recordsProcessed = Math.floor(Math.random() * 10000) + 1000;
    const recordsSucceeded = Math.floor(recordsProcessed * 0.95);
    const recordsFailed = recordsProcessed - recordsSucceeded;
    const endTime = new Date();
    const duration = Math.floor((endTime.getTime() - startTime.getTime()) / 1000);

    const record = await base('BI_ETLJobs').update(jobId, {
      status: 'completed',
      startedAt: startTime.toISOString(),
      completedAt: endTime.toISOString(),
      duration,
      recordsProcessed,
      recordsSucceeded,
      recordsFailed,
      updatedAt: new Date().toISOString(),
    });

    return {
      id: record.id,
      jobNumber: record.fields.jobNumber as string,
      name: record.fields.name as string,
      description: record.fields.description as string | undefined,
      sourceId: record.fields.sourceId as string,
      sourceName: record.fields.sourceName as string | undefined,
      targetTable: record.fields.targetTable as string,
      status: record.fields.status as ETLStatus,
      frequency: record.fields.frequency as ETLFrequency,
      schedule: record.fields.schedule as string | undefined,
      transformRules: record.fields.transformRules ? JSON.parse(record.fields.transformRules as string) : undefined,
      mappings: record.fields.mappings ? JSON.parse(record.fields.mappings as string) : undefined,
      recordsProcessed: record.fields.recordsProcessed as number | undefined,
      recordsSucceeded: record.fields.recordsSucceeded as number | undefined,
      recordsFailed: record.fields.recordsFailed as number | undefined,
      startedAt: record.fields.startedAt as string | undefined,
      completedAt: record.fields.completedAt as string | undefined,
      duration: record.fields.duration as number | undefined,
      errorLog: record.fields.errorLog ? JSON.parse(record.fields.errorLog as string) : undefined,
      nextRunAt: record.fields.nextRunAt as string | undefined,
      isActive: record.fields.isActive as boolean,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata as string) : undefined,
      createdAt: record.fields.createdAt as string,
      updatedAt: record.fields.updatedAt as string,
    };
  }

  // Dimensions
  async createDimension(params: {
    name: string;
    type: DimensionType;
    tableName: string;
    keyColumn: string;
    attributes: any[];
    hierarchies?: any[];
    description?: string;
    metadata?: Record<string, any>;
  }): Promise<Dimension> {
    const record = await base('BI_Dimensions').create({
      name: params.name,
      type: params.type,
      tableName: params.tableName,
      keyColumn: params.keyColumn,
      attributes: JSON.stringify(params.attributes),
      hierarchies: params.hierarchies ? JSON.stringify(params.hierarchies) : undefined,
      description: params.description,
      isActive: true,
      metadata: params.metadata ? JSON.stringify(params.metadata) : undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    return {
      id: record.id,
      name: record.fields.name as string,
      type: record.fields.type as DimensionType,
      tableName: record.fields.tableName as string,
      keyColumn: record.fields.keyColumn as string,
      attributes: JSON.parse(record.fields.attributes as string),
      hierarchies: record.fields.hierarchies ? JSON.parse(record.fields.hierarchies as string) : undefined,
      description: record.fields.description as string | undefined,
      isActive: record.fields.isActive as boolean,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata as string) : undefined,
      createdAt: record.fields.createdAt as string,
      updatedAt: record.fields.updatedAt as string,
    };
  }

  async listDimensions(filters?: { type?: DimensionType; isActive?: boolean }): Promise<Dimension[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters?.type) conditions.push(`{type} = '${filters.type}'`);
    if (filters?.isActive !== undefined) conditions.push(`{isActive} = ${filters.isActive ? 1 : 0}`);

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await base('BI_Dimensions')
      .select({
        filterByFormula: filterFormula || undefined,
        sort: [{ field: 'name', direction: 'asc' }],
      })
      .all();

    return records.map(record => ({
      id: record.id,
      name: record.fields.name as string,
      type: record.fields.type as DimensionType,
      tableName: record.fields.tableName as string,
      keyColumn: record.fields.keyColumn as string,
      attributes: JSON.parse(record.fields.attributes as string),
      hierarchies: record.fields.hierarchies ? JSON.parse(record.fields.hierarchies as string) : undefined,
      description: record.fields.description as string | undefined,
      isActive: record.fields.isActive as boolean,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata as string) : undefined,
      createdAt: record.fields.createdAt as string,
      updatedAt: record.fields.updatedAt as string,
    }));
  }

  // Fact Tables
  async createFactTable(params: {
    name: string;
    tableName: string;
    description?: string;
    measures: any[];
    dimensionKeys: any[];
    partitioning?: any;
    metadata?: Record<string, any>;
  }): Promise<FactTable> {
    const record = await base('BI_FactTables').create({
      name: params.name,
      tableName: params.tableName,
      description: params.description,
      measures: JSON.stringify(params.measures),
      dimensionKeys: JSON.stringify(params.dimensionKeys),
      partitioning: params.partitioning ? JSON.stringify(params.partitioning) : undefined,
      isActive: true,
      metadata: params.metadata ? JSON.stringify(params.metadata) : undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    return {
      id: record.id,
      name: record.fields.name as string,
      tableName: record.fields.tableName as string,
      description: record.fields.description as string | undefined,
      measures: JSON.parse(record.fields.measures as string),
      dimensionKeys: JSON.parse(record.fields.dimensionKeys as string),
      partitioning: record.fields.partitioning ? JSON.parse(record.fields.partitioning as string) : undefined,
      recordCount: record.fields.recordCount as number | undefined,
      lastUpdated: record.fields.lastUpdated as string | undefined,
      isActive: record.fields.isActive as boolean,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata as string) : undefined,
      createdAt: record.fields.createdAt as string,
      updatedAt: record.fields.updatedAt as string,
    };
  }

  async listFactTables(filters?: { isActive?: boolean }): Promise<FactTable[]> {
    let filterFormula = '';
    if (filters?.isActive !== undefined) {
      filterFormula = `{isActive} = ${filters.isActive ? 1 : 0}`;
    }

    const records = await base('BI_FactTables')
      .select({
        filterByFormula: filterFormula || undefined,
        sort: [{ field: 'name', direction: 'asc' }],
      })
      .all();

    return records.map(record => ({
      id: record.id,
      name: record.fields.name as string,
      tableName: record.fields.tableName as string,
      description: record.fields.description as string | undefined,
      measures: JSON.parse(record.fields.measures as string),
      dimensionKeys: JSON.parse(record.fields.dimensionKeys as string),
      partitioning: record.fields.partitioning ? JSON.parse(record.fields.partitioning as string) : undefined,
      recordCount: record.fields.recordCount as number | undefined,
      lastUpdated: record.fields.lastUpdated as string | undefined,
      isActive: record.fields.isActive as boolean,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata as string) : undefined,
      createdAt: record.fields.createdAt as string,
      updatedAt: record.fields.updatedAt as string,
    }));
  }

  // Data Cubes
  async createDataCube(params: {
    name: string;
    description?: string;
    factTableId: string;
    factTableName?: string;
    dimensions: any[];
    measures: any[];
    filters?: any[];
    isPreAggregated?: boolean;
    metadata?: Record<string, any>;
  }): Promise<DataCube> {
    const record = await base('BI_DataCubes').create({
      name: params.name,
      description: params.description,
      factTableId: params.factTableId,
      factTableName: params.factTableName,
      dimensions: JSON.stringify(params.dimensions),
      measures: JSON.stringify(params.measures),
      filters: params.filters ? JSON.stringify(params.filters) : undefined,
      isPreAggregated: params.isPreAggregated || false,
      queryCount: 0,
      isActive: true,
      metadata: params.metadata ? JSON.stringify(params.metadata) : undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    return {
      id: record.id,
      name: record.fields.name as string,
      description: record.fields.description as string | undefined,
      factTableId: record.fields.factTableId as string,
      factTableName: record.fields.factTableName as string | undefined,
      dimensions: JSON.parse(record.fields.dimensions as string),
      measures: JSON.parse(record.fields.measures as string),
      filters: record.fields.filters ? JSON.parse(record.fields.filters as string) : undefined,
      isPreAggregated: record.fields.isPreAggregated as boolean,
      lastRefreshed: record.fields.lastRefreshed as string | undefined,
      queryCount: record.fields.queryCount as number | undefined,
      avgQueryTime: record.fields.avgQueryTime as number | undefined,
      isActive: record.fields.isActive as boolean,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata as string) : undefined,
      createdAt: record.fields.createdAt as string,
      updatedAt: record.fields.updatedAt as string,
    };
  }

  async listDataCubes(filters?: { factTableId?: string; isActive?: boolean }): Promise<DataCube[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters?.factTableId) conditions.push(`{factTableId} = '${filters.factTableId}'`);
    if (filters?.isActive !== undefined) conditions.push(`{isActive} = ${filters.isActive ? 1 : 0}`);

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await base('BI_DataCubes')
      .select({
        filterByFormula: filterFormula || undefined,
        sort: [{ field: 'name', direction: 'asc' }],
      })
      .all();

    return records.map(record => ({
      id: record.id,
      name: record.fields.name as string,
      description: record.fields.description as string | undefined,
      factTableId: record.fields.factTableId as string,
      factTableName: record.fields.factTableName as string | undefined,
      dimensions: JSON.parse(record.fields.dimensions as string),
      measures: JSON.parse(record.fields.measures as string),
      filters: record.fields.filters ? JSON.parse(record.fields.filters as string) : undefined,
      isPreAggregated: record.fields.isPreAggregated as boolean,
      lastRefreshed: record.fields.lastRefreshed as string | undefined,
      queryCount: record.fields.queryCount as number | undefined,
      avgQueryTime: record.fields.avgQueryTime as number | undefined,
      isActive: record.fields.isActive as boolean,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata as string) : undefined,
      createdAt: record.fields.createdAt as string,
      updatedAt: record.fields.updatedAt as string,
    }));
  }

  async refreshDataCube(cubeId: string): Promise<DataCube> {
    const record = await base('BI_DataCubes').update(cubeId, {
      lastRefreshed: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    return {
      id: record.id,
      name: record.fields.name as string,
      description: record.fields.description as string | undefined,
      factTableId: record.fields.factTableId as string,
      factTableName: record.fields.factTableName as string | undefined,
      dimensions: JSON.parse(record.fields.dimensions as string),
      measures: JSON.parse(record.fields.measures as string),
      filters: record.fields.filters ? JSON.parse(record.fields.filters as string) : undefined,
      isPreAggregated: record.fields.isPreAggregated as boolean,
      lastRefreshed: record.fields.lastRefreshed as string | undefined,
      queryCount: record.fields.queryCount as number | undefined,
      avgQueryTime: record.fields.avgQueryTime as number | undefined,
      isActive: record.fields.isActive as boolean,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata as string) : undefined,
      createdAt: record.fields.createdAt as string,
      updatedAt: record.fields.updatedAt as string,
    };
  }

  // Query Builder
  async createQuery(params: {
    name: string;
    description?: string;
    cubeId?: string;
    cubeName?: string;
    selectFields: any[];
    fromTable: string;
    joins?: any[];
    whereConditions?: any[];
    groupBy?: string[];
    orderBy?: any[];
    limit?: number;
    offset?: number;
    ownerId?: string;
    ownerName?: string;
    isPublic?: boolean;
    metadata?: Record<string, any>;
  }): Promise<QueryBuilder> {
    const queryNumber = this.generateQueryNumber();

    // Generate SQL from query builder config
    const generatedSQL = this.generateSQL(params);

    const record = await base('BI_Queries').create({
      queryNumber,
      name: params.name,
      description: params.description,
      cubeId: params.cubeId,
      cubeName: params.cubeName,
      selectFields: JSON.stringify(params.selectFields),
      fromTable: params.fromTable,
      joins: params.joins ? JSON.stringify(params.joins) : undefined,
      whereConditions: params.whereConditions ? JSON.stringify(params.whereConditions) : undefined,
      groupBy: params.groupBy ? JSON.stringify(params.groupBy) : undefined,
      orderBy: params.orderBy ? JSON.stringify(params.orderBy) : undefined,
      limit: params.limit,
      offset: params.offset,
      generatedSQL,
      ownerId: params.ownerId,
      ownerName: params.ownerName,
      isPublic: params.isPublic || false,
      metadata: params.metadata ? JSON.stringify(params.metadata) : undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    return {
      id: record.id,
      queryNumber: record.fields.queryNumber as string,
      name: record.fields.name as string,
      description: record.fields.description as string | undefined,
      cubeId: record.fields.cubeId as string | undefined,
      cubeName: record.fields.cubeName as string | undefined,
      selectFields: JSON.parse(record.fields.selectFields as string),
      fromTable: record.fields.fromTable as string,
      joins: record.fields.joins ? JSON.parse(record.fields.joins as string) : undefined,
      whereConditions: record.fields.whereConditions ? JSON.parse(record.fields.whereConditions as string) : undefined,
      groupBy: record.fields.groupBy ? JSON.parse(record.fields.groupBy as string) : undefined,
      orderBy: record.fields.orderBy ? JSON.parse(record.fields.orderBy as string) : undefined,
      limit: record.fields.limit as number | undefined,
      offset: record.fields.offset as number | undefined,
      generatedSQL: record.fields.generatedSQL as string | undefined,
      lastExecutedAt: record.fields.lastExecutedAt as string | undefined,
      executionTime: record.fields.executionTime as number | undefined,
      resultCount: record.fields.resultCount as number | undefined,
      ownerId: record.fields.ownerId as string | undefined,
      ownerName: record.fields.ownerName as string | undefined,
      isPublic: record.fields.isPublic as boolean,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata as string) : undefined,
      createdAt: record.fields.createdAt as string,
      updatedAt: record.fields.updatedAt as string,
    };
  }

  private generateSQL(params: any): string {
    let sql = 'SELECT ';

    // SELECT clause
    const selectParts = params.selectFields.map((field: any) => {
      if (field.aggregation) {
        return `${field.aggregation.toUpperCase()}(${field.field})${field.alias ? ` AS ${field.alias}` : ''}`;
      }
      return `${field.field}${field.alias ? ` AS ${field.alias}` : ''}`;
    });
    sql += selectParts.join(', ');

    // FROM clause
    sql += ` FROM ${params.fromTable}`;

    // JOIN clauses
    if (params.joins && params.joins.length > 0) {
      params.joins.forEach((join: any) => {
        sql += ` ${join.type.toUpperCase()} JOIN ${join.table} ON ${join.on}`;
      });
    }

    // WHERE clause
    if (params.whereConditions && params.whereConditions.length > 0) {
      sql += ' WHERE ';
      const whereParts = params.whereConditions.map((condition: any, index: number) => {
        const part = `${condition.field} ${condition.operator} '${condition.value}'`;
        if (index > 0 && condition.logicalOperator) {
          return `${condition.logicalOperator} ${part}`;
        }
        return part;
      });
      sql += whereParts.join(' ');
    }

    // GROUP BY clause
    if (params.groupBy && params.groupBy.length > 0) {
      sql += ` GROUP BY ${params.groupBy.join(', ')}`;
    }

    // ORDER BY clause
    if (params.orderBy && params.orderBy.length > 0) {
      sql += ' ORDER BY ';
      const orderParts = params.orderBy.map((order: any) => `${order.field} ${order.direction.toUpperCase()}`);
      sql += orderParts.join(', ');
    }

    // LIMIT and OFFSET
    if (params.limit) {
      sql += ` LIMIT ${params.limit}`;
    }
    if (params.offset) {
      sql += ` OFFSET ${params.offset}`;
    }

    return sql;
  }

  async listQueries(filters?: { cubeId?: string; ownerId?: string; isPublic?: boolean }): Promise<QueryBuilder[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters?.cubeId) conditions.push(`{cubeId} = '${filters.cubeId}'`);
    if (filters?.ownerId) conditions.push(`{ownerId} = '${filters.ownerId}'`);
    if (filters?.isPublic !== undefined) conditions.push(`{isPublic} = ${filters.isPublic ? 1 : 0}`);

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await base('BI_Queries')
      .select({
        filterByFormula: filterFormula || undefined,
        sort: [{ field: 'createdAt', direction: 'desc' }],
      })
      .all();

    return records.map(record => ({
      id: record.id,
      queryNumber: record.fields.queryNumber as string,
      name: record.fields.name as string,
      description: record.fields.description as string | undefined,
      cubeId: record.fields.cubeId as string | undefined,
      cubeName: record.fields.cubeName as string | undefined,
      selectFields: JSON.parse(record.fields.selectFields as string),
      fromTable: record.fields.fromTable as string,
      joins: record.fields.joins ? JSON.parse(record.fields.joins as string) : undefined,
      whereConditions: record.fields.whereConditions ? JSON.parse(record.fields.whereConditions as string) : undefined,
      groupBy: record.fields.groupBy ? JSON.parse(record.fields.groupBy as string) : undefined,
      orderBy: record.fields.orderBy ? JSON.parse(record.fields.orderBy as string) : undefined,
      limit: record.fields.limit as number | undefined,
      offset: record.fields.offset as number | undefined,
      generatedSQL: record.fields.generatedSQL as string | undefined,
      lastExecutedAt: record.fields.lastExecutedAt as string | undefined,
      executionTime: record.fields.executionTime as number | undefined,
      resultCount: record.fields.resultCount as number | undefined,
      ownerId: record.fields.ownerId as string | undefined,
      ownerName: record.fields.ownerName as string | undefined,
      isPublic: record.fields.isPublic as boolean,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata as string) : undefined,
      createdAt: record.fields.createdAt as string,
      updatedAt: record.fields.updatedAt as string,
    }));
  }

  async executeQuery(queryId: string): Promise<{ data: any[]; executionTime: number; resultCount: number }> {
    const startTime = Date.now();

    // Simulate query execution
    const mockData = Array.from({ length: Math.floor(Math.random() * 100) + 10 }, (_, i) => ({
      id: i + 1,
      value: Math.random() * 1000,
      category: ['A', 'B', 'C'][Math.floor(Math.random() * 3)],
      timestamp: new Date().toISOString(),
    }));

    const executionTime = Date.now() - startTime;

    await base('BI_Queries').update(queryId, {
      lastExecutedAt: new Date().toISOString(),
      executionTime,
      resultCount: mockData.length,
      updatedAt: new Date().toISOString(),
    });

    return {
      data: mockData,
      executionTime,
      resultCount: mockData.length,
    };
  }

  // Visualizations
  async createVisualization(params: {
    name: string;
    description?: string;
    chartType: ChartType;
    queryId?: string;
    queryName?: string;
    dataConfig: any;
    displayConfig: any;
    refreshInterval?: number;
    ownerId?: string;
    ownerName?: string;
    isPublic?: boolean;
    metadata?: Record<string, any>;
  }): Promise<Visualization> {
    const visualizationNumber = this.generateVisualizationNumber();

    const record = await base('BI_Visualizations').create({
      visualizationNumber,
      name: params.name,
      description: params.description,
      chartType: params.chartType,
      queryId: params.queryId,
      queryName: params.queryName,
      dataConfig: JSON.stringify(params.dataConfig),
      displayConfig: JSON.stringify(params.displayConfig),
      refreshInterval: params.refreshInterval,
      viewCount: 0,
      ownerId: params.ownerId,
      ownerName: params.ownerName,
      isPublic: params.isPublic || false,
      metadata: params.metadata ? JSON.stringify(params.metadata) : undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    return {
      id: record.id,
      visualizationNumber: record.fields.visualizationNumber as string,
      name: record.fields.name as string,
      description: record.fields.description as string | undefined,
      chartType: record.fields.chartType as ChartType,
      queryId: record.fields.queryId as string | undefined,
      queryName: record.fields.queryName as string | undefined,
      dataConfig: JSON.parse(record.fields.dataConfig as string),
      displayConfig: JSON.parse(record.fields.displayConfig as string),
      refreshInterval: record.fields.refreshInterval as number | undefined,
      lastRefreshed: record.fields.lastRefreshed as string | undefined,
      viewCount: record.fields.viewCount as number | undefined,
      ownerId: record.fields.ownerId as string | undefined,
      ownerName: record.fields.ownerName as string | undefined,
      isPublic: record.fields.isPublic as boolean,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata as string) : undefined,
      createdAt: record.fields.createdAt as string,
      updatedAt: record.fields.updatedAt as string,
    };
  }

  async listVisualizations(filters?: {
    chartType?: ChartType;
    ownerId?: string;
    isPublic?: boolean;
  }): Promise<Visualization[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters?.chartType) conditions.push(`{chartType} = '${filters.chartType}'`);
    if (filters?.ownerId) conditions.push(`{ownerId} = '${filters.ownerId}'`);
    if (filters?.isPublic !== undefined) conditions.push(`{isPublic} = ${filters.isPublic ? 1 : 0}`);

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await base('BI_Visualizations')
      .select({
        filterByFormula: filterFormula || undefined,
        sort: [{ field: 'createdAt', direction: 'desc' }],
      })
      .all();

    return records.map(record => ({
      id: record.id,
      visualizationNumber: record.fields.visualizationNumber as string,
      name: record.fields.name as string,
      description: record.fields.description as string | undefined,
      chartType: record.fields.chartType as ChartType,
      queryId: record.fields.queryId as string | undefined,
      queryName: record.fields.queryName as string | undefined,
      dataConfig: JSON.parse(record.fields.dataConfig as string),
      displayConfig: JSON.parse(record.fields.displayConfig as string),
      refreshInterval: record.fields.refreshInterval as number | undefined,
      lastRefreshed: record.fields.lastRefreshed as string | undefined,
      viewCount: record.fields.viewCount as number | undefined,
      ownerId: record.fields.ownerId as string | undefined,
      ownerName: record.fields.ownerName as string | undefined,
      isPublic: record.fields.isPublic as boolean,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata as string) : undefined,
      createdAt: record.fields.createdAt as string,
      updatedAt: record.fields.updatedAt as string,
    }));
  }

  // Dashboards
  async createDashboard(params: {
    name: string;
    description?: string;
    layout: any;
    filters?: any[];
    refreshInterval?: number;
    ownerId?: string;
    ownerName?: string;
    sharedWith?: string[];
    isPublic?: boolean;
    tags?: string[];
    metadata?: Record<string, any>;
  }): Promise<BIDashboard> {
    const dashboardNumber = this.generateDashboardNumber();

    const record = await base('BI_Dashboards').create({
      dashboardNumber,
      name: params.name,
      description: params.description,
      status: 'draft',
      layout: JSON.stringify(params.layout),
      filters: params.filters ? JSON.stringify(params.filters) : undefined,
      refreshInterval: params.refreshInterval,
      viewCount: 0,
      ownerId: params.ownerId,
      ownerName: params.ownerName,
      sharedWith: params.sharedWith ? JSON.stringify(params.sharedWith) : undefined,
      isPublic: params.isPublic || false,
      tags: params.tags ? JSON.stringify(params.tags) : undefined,
      metadata: params.metadata ? JSON.stringify(params.metadata) : undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    return {
      id: record.id,
      dashboardNumber: record.fields.dashboardNumber as string,
      name: record.fields.name as string,
      description: record.fields.description as string | undefined,
      status: record.fields.status as DashboardStatus,
      layout: JSON.parse(record.fields.layout as string),
      filters: record.fields.filters ? JSON.parse(record.fields.filters as string) : undefined,
      refreshInterval: record.fields.refreshInterval as number | undefined,
      lastRefreshed: record.fields.lastRefreshed as string | undefined,
      viewCount: record.fields.viewCount as number | undefined,
      ownerId: record.fields.ownerId as string | undefined,
      ownerName: record.fields.ownerName as string | undefined,
      sharedWith: record.fields.sharedWith ? JSON.parse(record.fields.sharedWith as string) : undefined,
      isPublic: record.fields.isPublic as boolean,
      tags: record.fields.tags ? JSON.parse(record.fields.tags as string) : undefined,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata as string) : undefined,
      createdAt: record.fields.createdAt as string,
      updatedAt: record.fields.updatedAt as string,
      publishedAt: record.fields.publishedAt as string | undefined,
    };
  }

  async listDashboards(filters?: {
    status?: DashboardStatus;
    ownerId?: string;
    isPublic?: boolean;
    tag?: string;
  }): Promise<BIDashboard[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters?.status) conditions.push(`{status} = '${filters.status}'`);
    if (filters?.ownerId) conditions.push(`{ownerId} = '${filters.ownerId}'`);
    if (filters?.isPublic !== undefined) conditions.push(`{isPublic} = ${filters.isPublic ? 1 : 0}`);

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await base('BI_Dashboards')
      .select({
        filterByFormula: filterFormula || undefined,
        sort: [{ field: 'createdAt', direction: 'desc' }],
      })
      .all();

    return records.map(record => ({
      id: record.id,
      dashboardNumber: record.fields.dashboardNumber as string,
      name: record.fields.name as string,
      description: record.fields.description as string | undefined,
      status: record.fields.status as DashboardStatus,
      layout: JSON.parse(record.fields.layout as string),
      filters: record.fields.filters ? JSON.parse(record.fields.filters as string) : undefined,
      refreshInterval: record.fields.refreshInterval as number | undefined,
      lastRefreshed: record.fields.lastRefreshed as string | undefined,
      viewCount: record.fields.viewCount as number | undefined,
      ownerId: record.fields.ownerId as string | undefined,
      ownerName: record.fields.ownerName as string | undefined,
      sharedWith: record.fields.sharedWith ? JSON.parse(record.fields.sharedWith as string) : undefined,
      isPublic: record.fields.isPublic as boolean,
      tags: record.fields.tags ? JSON.parse(record.fields.tags as string) : undefined,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata as string) : undefined,
      createdAt: record.fields.createdAt as string,
      updatedAt: record.fields.updatedAt as string,
      publishedAt: record.fields.publishedAt as string | undefined,
    }));
  }

  async publishDashboard(dashboardId: string): Promise<BIDashboard> {
    const record = await base('BI_Dashboards').update(dashboardId, {
      status: 'published',
      publishedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    return {
      id: record.id,
      dashboardNumber: record.fields.dashboardNumber as string,
      name: record.fields.name as string,
      description: record.fields.description as string | undefined,
      status: record.fields.status as DashboardStatus,
      layout: JSON.parse(record.fields.layout as string),
      filters: record.fields.filters ? JSON.parse(record.fields.filters as string) : undefined,
      refreshInterval: record.fields.refreshInterval as number | undefined,
      lastRefreshed: record.fields.lastRefreshed as string | undefined,
      viewCount: record.fields.viewCount as number | undefined,
      ownerId: record.fields.ownerId as string | undefined,
      ownerName: record.fields.ownerName as string | undefined,
      sharedWith: record.fields.sharedWith ? JSON.parse(record.fields.sharedWith as string) : undefined,
      isPublic: record.fields.isPublic as boolean,
      tags: record.fields.tags ? JSON.parse(record.fields.tags as string) : undefined,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata as string) : undefined,
      createdAt: record.fields.createdAt as string,
      updatedAt: record.fields.updatedAt as string,
      publishedAt: record.fields.publishedAt as string | undefined,
    };
  }

  async getDashboard(dashboardId: string): Promise<BIDashboard | null> {
    try {
      const record = await base('BI_Dashboards').find(dashboardId);

      return {
        id: record.id,
        dashboardNumber: record.fields.dashboardNumber as string,
        name: record.fields.name as string,
        description: record.fields.description as string | undefined,
        status: record.fields.status as DashboardStatus,
        layout: JSON.parse(record.fields.layout as string),
        filters: record.fields.filters ? JSON.parse(record.fields.filters as string) : undefined,
        refreshInterval: record.fields.refreshInterval as number | undefined,
        lastRefreshed: record.fields.lastRefreshed as string | undefined,
        viewCount: record.fields.viewCount as number | undefined,
        ownerId: record.fields.ownerId as string | undefined,
        ownerName: record.fields.ownerName as string | undefined,
        sharedWith: record.fields.sharedWith ? JSON.parse(record.fields.sharedWith as string) : undefined,
        isPublic: record.fields.isPublic as boolean,
        tags: record.fields.tags ? JSON.parse(record.fields.tags as string) : undefined,
        metadata: record.fields.metadata ? JSON.parse(record.fields.metadata as string) : undefined,
        createdAt: record.fields.createdAt as string,
        updatedAt: record.fields.updatedAt as string,
        publishedAt: record.fields.publishedAt as string | undefined,
      };
    } catch (error: any) {
      return null;
    }
  }

  async updateDashboard(dashboardId: string, updates: Partial<BIDashboard>): Promise<BIDashboard> {
    const updateFields: Record<string, any> = {
      updatedAt: new Date().toISOString(),
    };

    if (updates.name !== undefined) updateFields.name = updates.name;
    if (updates.description !== undefined) updateFields.description = updates.description;
    if (updates.status !== undefined) updateFields.status = updates.status;
    if (updates.layout !== undefined) updateFields.layout = JSON.stringify(updates.layout);
    if (updates.filters !== undefined) updateFields.filters = JSON.stringify(updates.filters);
    if (updates.refreshInterval !== undefined) updateFields.refreshInterval = updates.refreshInterval;
    if (updates.sharedWith !== undefined) updateFields.sharedWith = JSON.stringify(updates.sharedWith);
    if (updates.isPublic !== undefined) updateFields.isPublic = updates.isPublic;
    if (updates.tags !== undefined) updateFields.tags = JSON.stringify(updates.tags);
    if (updates.metadata !== undefined) updateFields.metadata = JSON.stringify(updates.metadata);

    const record = await base('BI_Dashboards').update(dashboardId, updateFields);

    return {
      id: record.id,
      dashboardNumber: record.fields.dashboardNumber as string,
      name: record.fields.name as string,
      description: record.fields.description as string | undefined,
      status: record.fields.status as DashboardStatus,
      layout: JSON.parse(record.fields.layout as string),
      filters: record.fields.filters ? JSON.parse(record.fields.filters as string) : undefined,
      refreshInterval: record.fields.refreshInterval as number | undefined,
      lastRefreshed: record.fields.lastRefreshed as string | undefined,
      viewCount: record.fields.viewCount as number | undefined,
      ownerId: record.fields.ownerId as string | undefined,
      ownerName: record.fields.ownerName as string | undefined,
      sharedWith: record.fields.sharedWith ? JSON.parse(record.fields.sharedWith as string) : undefined,
      isPublic: record.fields.isPublic as boolean,
      tags: record.fields.tags ? JSON.parse(record.fields.tags as string) : undefined,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata as string) : undefined,
      createdAt: record.fields.createdAt as string,
      updatedAt: record.fields.updatedAt as string,
      publishedAt: record.fields.publishedAt as string | undefined,
    };
  }

  // Scheduled Reports
  async createScheduledReport(params: {
    name: string;
    description?: string;
    dashboardId?: string;
    dashboardName?: string;
    queryId?: string;
    queryName?: string;
    frequency: ETLFrequency;
    schedule?: string;
    format: 'pdf' | 'excel' | 'csv' | 'json' | 'html';
    recipients: any[];
    filters?: Record<string, any>;
    ownerId?: string;
    ownerName?: string;
    metadata?: Record<string, any>;
  }): Promise<ScheduledReport> {
    const reportNumber = this.generateReportNumber();

    const record = await base('BI_ScheduledReports').create({
      reportNumber,
      name: params.name,
      description: params.description,
      dashboardId: params.dashboardId,
      dashboardName: params.dashboardName,
      queryId: params.queryId,
      queryName: params.queryName,
      frequency: params.frequency,
      schedule: params.schedule,
      format: params.format,
      recipients: JSON.stringify(params.recipients),
      filters: params.filters ? JSON.stringify(params.filters) : undefined,
      status: 'active',
      deliveryCount: 0,
      ownerId: params.ownerId,
      ownerName: params.ownerName,
      metadata: params.metadata ? JSON.stringify(params.metadata) : undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    return {
      id: record.id,
      reportNumber: record.fields.reportNumber as string,
      name: record.fields.name as string,
      description: record.fields.description as string | undefined,
      dashboardId: record.fields.dashboardId as string | undefined,
      dashboardName: record.fields.dashboardName as string | undefined,
      queryId: record.fields.queryId as string | undefined,
      queryName: record.fields.queryName as string | undefined,
      frequency: record.fields.frequency as ETLFrequency,
      schedule: record.fields.schedule as string | undefined,
      format: record.fields.format as any,
      recipients: JSON.parse(record.fields.recipients as string),
      filters: record.fields.filters ? JSON.parse(record.fields.filters as string) : undefined,
      nextRunAt: record.fields.nextRunAt as string | undefined,
      lastRunAt: record.fields.lastRunAt as string | undefined,
      status: record.fields.status as any,
      errorMessage: record.fields.errorMessage as string | undefined,
      deliveryCount: record.fields.deliveryCount as number | undefined,
      ownerId: record.fields.ownerId as string | undefined,
      ownerName: record.fields.ownerName as string | undefined,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata as string) : undefined,
      createdAt: record.fields.createdAt as string,
      updatedAt: record.fields.updatedAt as string,
    };
  }

  async listScheduledReports(filters?: {
    dashboardId?: string;
    frequency?: ETLFrequency;
    status?: string;
  }): Promise<ScheduledReport[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters?.dashboardId) conditions.push(`{dashboardId} = '${filters.dashboardId}'`);
    if (filters?.frequency) conditions.push(`{frequency} = '${filters.frequency}'`);
    if (filters?.status) conditions.push(`{status} = '${filters.status}'`);

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await base('BI_ScheduledReports')
      .select({
        filterByFormula: filterFormula || undefined,
        sort: [{ field: 'createdAt', direction: 'desc' }],
      })
      .all();

    return records.map(record => ({
      id: record.id,
      reportNumber: record.fields.reportNumber as string,
      name: record.fields.name as string,
      description: record.fields.description as string | undefined,
      dashboardId: record.fields.dashboardId as string | undefined,
      dashboardName: record.fields.dashboardName as string | undefined,
      queryId: record.fields.queryId as string | undefined,
      queryName: record.fields.queryName as string | undefined,
      frequency: record.fields.frequency as ETLFrequency,
      schedule: record.fields.schedule as string | undefined,
      format: record.fields.format as any,
      recipients: JSON.parse(record.fields.recipients as string),
      filters: record.fields.filters ? JSON.parse(record.fields.filters as string) : undefined,
      nextRunAt: record.fields.nextRunAt as string | undefined,
      lastRunAt: record.fields.lastRunAt as string | undefined,
      status: record.fields.status as any,
      errorMessage: record.fields.errorMessage as string | undefined,
      deliveryCount: record.fields.deliveryCount as number | undefined,
      ownerId: record.fields.ownerId as string | undefined,
      ownerName: record.fields.ownerName as string | undefined,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata as string) : undefined,
      createdAt: record.fields.createdAt as string,
      updatedAt: record.fields.updatedAt as string,
    }));
  }

  // Data Quality Checks
  async createDataQualityCheck(params: {
    name: string;
    description?: string;
    sourceId?: string;
    sourceName?: string;
    tableName: string;
    checkType: string;
    rules: any[];
    frequency: ETLFrequency;
    schedule?: string;
    notifyOnFailure?: boolean;
    notificationEmails?: string[];
    metadata?: Record<string, any>;
  }): Promise<DataQualityCheck> {
    const checkNumber = this.generateCheckNumber();

    const record = await base('BI_DataQualityChecks').create({
      checkNumber,
      name: params.name,
      description: params.description,
      sourceId: params.sourceId,
      sourceName: params.sourceName,
      tableName: params.tableName,
      checkType: params.checkType,
      rules: JSON.stringify(params.rules),
      frequency: params.frequency,
      schedule: params.schedule,
      status: 'passing',
      score: 100,
      issuesFound: 0,
      isActive: true,
      notifyOnFailure: params.notifyOnFailure || false,
      notificationEmails: params.notificationEmails ? JSON.stringify(params.notificationEmails) : undefined,
      metadata: params.metadata ? JSON.stringify(params.metadata) : undefined,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    return {
      id: record.id,
      checkNumber: record.fields.checkNumber as string,
      name: record.fields.name as string,
      description: record.fields.description as string | undefined,
      sourceId: record.fields.sourceId as string | undefined,
      sourceName: record.fields.sourceName as string | undefined,
      tableName: record.fields.tableName as string,
      checkType: record.fields.checkType as any,
      rules: JSON.parse(record.fields.rules as string),
      frequency: record.fields.frequency as ETLFrequency,
      schedule: record.fields.schedule as string | undefined,
      lastRunAt: record.fields.lastRunAt as string | undefined,
      nextRunAt: record.fields.nextRunAt as string | undefined,
      status: record.fields.status as any,
      score: record.fields.score as number | undefined,
      issuesFound: record.fields.issuesFound as number | undefined,
      isActive: record.fields.isActive as boolean,
      notifyOnFailure: record.fields.notifyOnFailure as boolean,
      notificationEmails: record.fields.notificationEmails
        ? JSON.parse(record.fields.notificationEmails as string)
        : undefined,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata as string) : undefined,
      createdAt: record.fields.createdAt as string,
      updatedAt: record.fields.updatedAt as string,
    };
  }

  async listDataQualityChecks(filters?: {
    sourceId?: string;
    checkType?: string;
    status?: string;
  }): Promise<DataQualityCheck[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters?.sourceId) conditions.push(`{sourceId} = '${filters.sourceId}'`);
    if (filters?.checkType) conditions.push(`{checkType} = '${filters.checkType}'`);
    if (filters?.status) conditions.push(`{status} = '${filters.status}'`);

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await base('BI_DataQualityChecks')
      .select({
        filterByFormula: filterFormula || undefined,
        sort: [{ field: 'createdAt', direction: 'desc' }],
      })
      .all();

    return records.map(record => ({
      id: record.id,
      checkNumber: record.fields.checkNumber as string,
      name: record.fields.name as string,
      description: record.fields.description as string | undefined,
      sourceId: record.fields.sourceId as string | undefined,
      sourceName: record.fields.sourceName as string | undefined,
      tableName: record.fields.tableName as string,
      checkType: record.fields.checkType as any,
      rules: JSON.parse(record.fields.rules as string),
      frequency: record.fields.frequency as ETLFrequency,
      schedule: record.fields.schedule as string | undefined,
      lastRunAt: record.fields.lastRunAt as string | undefined,
      nextRunAt: record.fields.nextRunAt as string | undefined,
      status: record.fields.status as any,
      score: record.fields.score as number | undefined,
      issuesFound: record.fields.issuesFound as number | undefined,
      isActive: record.fields.isActive as boolean,
      notifyOnFailure: record.fields.notifyOnFailure as boolean,
      notificationEmails: record.fields.notificationEmails
        ? JSON.parse(record.fields.notificationEmails as string)
        : undefined,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata as string) : undefined,
      createdAt: record.fields.createdAt as string,
      updatedAt: record.fields.updatedAt as string,
    }));
  }

  async runDataQualityCheck(checkId: string): Promise<DataQualityCheck> {
    // Simulate quality check execution
    const score = Math.floor(Math.random() * 30) + 70; // 70-100
    const issuesFound = score < 90 ? Math.floor(Math.random() * 10) : 0;
    const status = score >= 90 ? 'passing' : score >= 70 ? 'warning' : 'failing';

    const record = await base('BI_DataQualityChecks').update(checkId, {
      lastRunAt: new Date().toISOString(),
      status,
      score,
      issuesFound,
      updatedAt: new Date().toISOString(),
    });

    return {
      id: record.id,
      checkNumber: record.fields.checkNumber as string,
      name: record.fields.name as string,
      description: record.fields.description as string | undefined,
      sourceId: record.fields.sourceId as string | undefined,
      sourceName: record.fields.sourceName as string | undefined,
      tableName: record.fields.tableName as string,
      checkType: record.fields.checkType as any,
      rules: JSON.parse(record.fields.rules as string),
      frequency: record.fields.frequency as ETLFrequency,
      schedule: record.fields.schedule as string | undefined,
      lastRunAt: record.fields.lastRunAt as string | undefined,
      nextRunAt: record.fields.nextRunAt as string | undefined,
      status: record.fields.status as any,
      score: record.fields.score as number | undefined,
      issuesFound: record.fields.issuesFound as number | undefined,
      isActive: record.fields.isActive as boolean,
      notifyOnFailure: record.fields.notifyOnFailure as boolean,
      notificationEmails: record.fields.notificationEmails
        ? JSON.parse(record.fields.notificationEmails as string)
        : undefined,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata as string) : undefined,
      createdAt: record.fields.createdAt as string,
      updatedAt: record.fields.updatedAt as string,
    };
  }
}

export const biService = new BIService();
