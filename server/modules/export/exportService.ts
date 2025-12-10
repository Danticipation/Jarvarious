import Airtable from "airtable";

// ============================================================================
// TypeScript Interfaces
// ============================================================================

export interface ExportJob {
  id: string;
  name: string;
  type: ExportType;
  format: ExportFormat;
  source: DataSource;
  filters?: Record<string, any>;
  columns?: string[];
  status: JobStatus;
  progress: number; // 0-100
  totalRecords: number;
  exportedRecords: number;
  fileUrl?: string;
  fileSize?: number; // bytes
  error?: string;
  createdBy: string;
  createdAt: string;
  completedAt?: string;
}

export type ExportType = 'full' | 'filtered' | 'template' | 'scheduled';
export type ExportFormat = 'csv' | 'json' | 'xml' | 'xlsx' | 'pdf' | 'sql';
export type JobStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';

export interface DataSource {
  module: string;
  table?: string;
  query?: string;
}

export interface ImportJob {
  id: string;
  name: string;
  format: ExportFormat;
  destination: DataSource;
  mapping?: FieldMapping;
  validationRules?: ValidationRule[];
  status: JobStatus;
  progress: number;
  totalRecords: number;
  importedRecords: number;
  failedRecords: number;
  errors: ImportError[];
  fileUrl: string;
  createdBy: string;
  createdAt: string;
  completedAt?: string;
}

export interface FieldMapping {
  sourceField: string;
  targetField: string;
  transform?: TransformFunction;
}

export type TransformFunction = 'uppercase' | 'lowercase' | 'trim' | 'date_format' | 'number_format' | 'custom';

export interface ValidationRule {
  field: string;
  rule: 'required' | 'email' | 'phone' | 'url' | 'numeric' | 'date' | 'regex' | 'custom';
  params?: any;
  message?: string;
}

export interface ImportError {
  row: number;
  field?: string;
  value?: any;
  error: string;
}

export interface ExportTemplate {
  id: string;
  name: string;
  description?: string;
  source: DataSource;
  format: ExportFormat;
  columns: string[];
  filters?: Record<string, any>;
  sorting?: SortConfig[];
  isPublic: boolean;
  usageCount: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface SortConfig {
  field: string;
  direction: 'asc' | 'desc';
}

export interface ScheduledExport {
  id: string;
  name: string;
  templateId?: string;
  source: DataSource;
  format: ExportFormat;
  schedule: string; // Cron expression
  isActive: boolean;
  recipients?: string[];
  lastRunAt?: string;
  nextRunAt: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ExportHistory {
  id: string;
  exportJobId: string;
  name: string;
  format: ExportFormat;
  records: number;
  fileSize: number;
  status: JobStatus;
  createdBy: string;
  createdAt: string;
}

export interface ImportMapping {
  id: string;
  name: string;
  description?: string;
  sourceFormat: ExportFormat;
  destination: DataSource;
  fieldMappings: FieldMapping[];
  validationRules: ValidationRule[];
  isPublic: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface DataPreview {
  columns: string[];
  rows: any[][];
  totalRows: number;
  sampleSize: number;
}

// ============================================================================
// Service Implementation
// ============================================================================

class ExportService {
  private base: Airtable.Base;
  private jobsCache: Map<string, { data: ExportJob; timestamp: number }> = new Map();
  private CACHE_TTL = 2 * 60 * 1000; // 2 minutes

  constructor() {
    if (!process.env.AIRTABLE_API_KEY || !process.env.AIRTABLE_BASE_ID) {
      throw new Error("Airtable credentials not configured");
    }
    this.base = new Airtable({ apiKey: process.env.AIRTABLE_API_KEY }).base(
      process.env.AIRTABLE_BASE_ID
    );
  }

  // ============================================================================
  // Export Operations
  // ============================================================================

  async createExportJob(data: {
    name: string;
    type: ExportType;
    format: ExportFormat;
    source: DataSource;
    filters?: Record<string, any>;
    columns?: string[];
    createdBy: string;
  }): Promise<ExportJob> {
    const now = new Date().toISOString();

    const record = await this.base("ExportJobs").create({
      name: data.name,
      type: data.type,
      format: data.format,
      source: JSON.stringify(data.source),
      filters: data.filters ? JSON.stringify(data.filters) : undefined,
      columns: data.columns ? JSON.stringify(data.columns) : undefined,
      status: 'pending',
      progress: 0,
      totalRecords: 0,
      exportedRecords: 0,
      createdBy: data.createdBy,
      createdAt: now
    });

    const job = this.mapRecordToExportJob(record);

    // Start export asynchronously (in production, use queue)
    this.processExport(job.id).catch(err => {
      console.error(`Export job ${job.id} failed:`, err);
    });

    return job;
  }

  async getExportJob(jobId: string): Promise<ExportJob | null> {
    const cached = this.jobsCache.get(jobId);
    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    try {
      const record = await this.base("ExportJobs").find(jobId);
      const job = this.mapRecordToExportJob(record);
      this.jobsCache.set(jobId, { data: job, timestamp: Date.now() });
      return job;
    } catch (error) {
      return null;
    }
  }

  async listExportJobs(filters?: {
    status?: JobStatus;
    format?: ExportFormat;
    createdBy?: string;
    limit?: number;
  }): Promise<ExportJob[]> {
    let formula = '';

    if (filters?.status) {
      formula = `{status} = '${filters.status}'`;
    }

    if (filters?.format) {
      const formatFilter = `{format} = '${filters.format}'`;
      formula = formula ? `AND(${formula}, ${formatFilter})` : formatFilter;
    }

    if (filters?.createdBy) {
      const creatorFilter = `{createdBy} = '${filters.createdBy}'`;
      formula = formula ? `AND(${formula}, ${creatorFilter})` : creatorFilter;
    }

    const query = this.base("ExportJobs").select({
      filterByFormula: formula || undefined,
      sort: [{ field: 'createdAt', direction: 'desc' }],
      maxRecords: filters?.limit || 100
    });

    const records = await query.all();
    return records.map(r => this.mapRecordToExportJob(r));
  }

  async cancelExportJob(jobId: string): Promise<ExportJob> {
    const record = await this.base("ExportJobs").update(jobId, {
      status: 'cancelled'
    });

    this.jobsCache.delete(jobId);
    return this.mapRecordToExportJob(record);
  }

  private async processExport(jobId: string): Promise<void> {
    // Simulate export processing
    await this.base("ExportJobs").update(jobId, {
      status: 'processing',
      progress: 10
    });

    // Simulate data export
    const totalRecords = 100 + Math.floor(Math.random() * 900);

    for (let i = 0; i <= 100; i += 20) {
      await new Promise(resolve => setTimeout(resolve, 500));
      await this.base("ExportJobs").update(jobId, {
        progress: i,
        exportedRecords: Math.floor((i / 100) * totalRecords)
      });
    }

    // Complete export
    const fileUrl = `https://exports.yobot.com/${jobId}.csv`;
    const fileSize = totalRecords * 150; // Simulated file size

    await this.base("ExportJobs").update(jobId, {
      status: 'completed',
      progress: 100,
      totalRecords,
      exportedRecords: totalRecords,
      fileUrl,
      fileSize,
      completedAt: new Date().toISOString()
    });

    this.jobsCache.delete(jobId);
  }

  // ============================================================================
  // Import Operations
  // ============================================================================

  async createImportJob(data: {
    name: string;
    format: ExportFormat;
    destination: DataSource;
    mapping?: FieldMapping;
    validationRules?: ValidationRule[];
    fileUrl: string;
    createdBy: string;
  }): Promise<ImportJob> {
    const now = new Date().toISOString();

    const record = await this.base("ImportJobs").create({
      name: data.name,
      format: data.format,
      destination: JSON.stringify(data.destination),
      mapping: data.mapping ? JSON.stringify(data.mapping) : undefined,
      validationRules: data.validationRules ? JSON.stringify(data.validationRules) : undefined,
      status: 'pending',
      progress: 0,
      totalRecords: 0,
      importedRecords: 0,
      failedRecords: 0,
      errors: JSON.stringify([]),
      fileUrl: data.fileUrl,
      createdBy: data.createdBy,
      createdAt: now
    });

    const job = this.mapRecordToImportJob(record);

    // Start import asynchronously
    this.processImport(job.id).catch(err => {
      console.error(`Import job ${job.id} failed:`, err);
    });

    return job;
  }

  async getImportJob(jobId: string): Promise<ImportJob | null> {
    try {
      const record = await this.base("ImportJobs").find(jobId);
      return this.mapRecordToImportJob(record);
    } catch (error) {
      return null;
    }
  }

  async listImportJobs(filters?: {
    status?: JobStatus;
    createdBy?: string;
    limit?: number;
  }): Promise<ImportJob[]> {
    let formula = '';

    if (filters?.status) {
      formula = `{status} = '${filters.status}'`;
    }

    if (filters?.createdBy) {
      const creatorFilter = `{createdBy} = '${filters.createdBy}'`;
      formula = formula ? `AND(${formula}, ${creatorFilter})` : creatorFilter;
    }

    const query = this.base("ImportJobs").select({
      filterByFormula: formula || undefined,
      sort: [{ field: 'createdAt', direction: 'desc' }],
      maxRecords: filters?.limit || 100
    });

    const records = await query.all();
    return records.map(r => this.mapRecordToImportJob(r));
  }

  private async processImport(jobId: string): Promise<void> {
    await this.base("ImportJobs").update(jobId, {
      status: 'processing',
      progress: 10
    });

    // Simulate import processing
    const totalRecords = 50 + Math.floor(Math.random() * 450);
    const failedRecords = Math.floor(Math.random() * 10);
    const errors: ImportError[] = [];

    for (let i = 0; i < failedRecords; i++) {
      errors.push({
        row: Math.floor(Math.random() * totalRecords),
        field: 'email',
        error: 'Invalid email format'
      });
    }

    for (let i = 0; i <= 100; i += 25) {
      await new Promise(resolve => setTimeout(resolve, 500));
      await this.base("ImportJobs").update(jobId, {
        progress: i,
        importedRecords: Math.floor((i / 100) * (totalRecords - failedRecords))
      });
    }

    await this.base("ImportJobs").update(jobId, {
      status: 'completed',
      progress: 100,
      totalRecords,
      importedRecords: totalRecords - failedRecords,
      failedRecords,
      errors: JSON.stringify(errors),
      completedAt: new Date().toISOString()
    });
  }

  // ============================================================================
  // Export Templates
  // ============================================================================

  async createTemplate(data: {
    name: string;
    description?: string;
    source: DataSource;
    format: ExportFormat;
    columns: string[];
    filters?: Record<string, any>;
    sorting?: SortConfig[];
    isPublic?: boolean;
    createdBy: string;
  }): Promise<ExportTemplate> {
    const now = new Date().toISOString();

    const record = await this.base("ExportTemplates").create({
      name: data.name,
      description: data.description,
      source: JSON.stringify(data.source),
      format: data.format,
      columns: JSON.stringify(data.columns),
      filters: data.filters ? JSON.stringify(data.filters) : undefined,
      sorting: data.sorting ? JSON.stringify(data.sorting) : undefined,
      isPublic: data.isPublic ?? false,
      usageCount: 0,
      createdBy: data.createdBy,
      createdAt: now,
      updatedAt: now
    });

    return this.mapRecordToTemplate(record);
  }

  async listTemplates(filters?: { isPublic?: boolean; createdBy?: string }): Promise<ExportTemplate[]> {
    let formula = '';

    if (filters?.isPublic !== undefined) {
      formula = `{isPublic} = ${filters.isPublic ? 'TRUE()' : 'FALSE()'}`;
    }

    if (filters?.createdBy) {
      const creatorFilter = `{createdBy} = '${filters.createdBy}'`;
      formula = formula ? `AND(${formula}, ${creatorFilter})` : creatorFilter;
    }

    const query = this.base("ExportTemplates").select({
      filterByFormula: formula || undefined,
      sort: [{ field: 'usageCount', direction: 'desc' }]
    });

    const records = await query.all();
    return records.map(r => this.mapRecordToTemplate(r));
  }

  async deleteTemplate(templateId: string): Promise<void> {
    await this.base("ExportTemplates").destroy(templateId);
  }

  async exportFromTemplate(templateId: string, createdBy: string): Promise<ExportJob> {
    const templateRecord = await this.base("ExportTemplates").find(templateId);
    const template = this.mapRecordToTemplate(templateRecord);

    // Increment usage count
    await this.base("ExportTemplates").update(templateId, {
      usageCount: template.usageCount + 1
    });

    return this.createExportJob({
      name: `Export from ${template.name}`,
      type: 'template',
      format: template.format,
      source: template.source,
      filters: template.filters,
      columns: template.columns,
      createdBy
    });
  }

  // ============================================================================
  // Scheduled Exports
  // ============================================================================

  async createScheduledExport(data: {
    name: string;
    templateId?: string;
    source: DataSource;
    format: ExportFormat;
    schedule: string;
    recipients?: string[];
    createdBy: string;
  }): Promise<ScheduledExport> {
    const now = new Date().toISOString();
    const nextRunAt = this.calculateNextRun(data.schedule);

    const record = await this.base("ScheduledExports").create({
      name: data.name,
      templateId: data.templateId,
      source: JSON.stringify(data.source),
      format: data.format,
      schedule: data.schedule,
      isActive: true,
      recipients: data.recipients ? JSON.stringify(data.recipients) : undefined,
      nextRunAt,
      createdBy: data.createdBy,
      createdAt: now,
      updatedAt: now
    });

    return this.mapRecordToScheduledExport(record);
  }

  async listScheduledExports(filters?: { isActive?: boolean }): Promise<ScheduledExport[]> {
    let formula = '';

    if (filters?.isActive !== undefined) {
      formula = `{isActive} = ${filters.isActive ? 'TRUE()' : 'FALSE()'}`;
    }

    const query = this.base("ScheduledExports").select({
      filterByFormula: formula || undefined,
      sort: [{ field: 'nextRunAt', direction: 'asc' }]
    });

    const records = await query.all();
    return records.map(r => this.mapRecordToScheduledExport(r));
  }

  async deleteScheduledExport(scheduledExportId: string): Promise<void> {
    await this.base("ScheduledExports").destroy(scheduledExportId);
  }

  // ============================================================================
  // Import Mappings
  // ============================================================================

  async createImportMapping(data: {
    name: string;
    description?: string;
    sourceFormat: ExportFormat;
    destination: DataSource;
    fieldMappings: FieldMapping[];
    validationRules: ValidationRule[];
    isPublic?: boolean;
    createdBy: string;
  }): Promise<ImportMapping> {
    const now = new Date().toISOString();

    const record = await this.base("ImportMappings").create({
      name: data.name,
      description: data.description,
      sourceFormat: data.sourceFormat,
      destination: JSON.stringify(data.destination),
      fieldMappings: JSON.stringify(data.fieldMappings),
      validationRules: JSON.stringify(data.validationRules),
      isPublic: data.isPublic ?? false,
      createdBy: data.createdBy,
      createdAt: now,
      updatedAt: now
    });

    return this.mapRecordToImportMapping(record);
  }

  async listImportMappings(filters?: { isPublic?: boolean }): Promise<ImportMapping[]> {
    let formula = '';

    if (filters?.isPublic !== undefined) {
      formula = `{isPublic} = ${filters.isPublic ? 'TRUE()' : 'FALSE()'}`;
    }

    const query = this.base("ImportMappings").select({
      filterByFormula: formula || undefined,
      sort: [{ field: 'name', direction: 'asc' }]
    });

    const records = await query.all();
    return records.map(r => this.mapRecordToImportMapping(r));
  }

  // ============================================================================
  // Data Preview
  // ============================================================================

  async previewData(params: {
    source: DataSource;
    filters?: Record<string, any>;
    limit?: number;
  }): Promise<DataPreview> {
    // Simulate data preview
    const sampleSize = params.limit || 10;

    return {
      columns: ['id', 'name', 'email', 'status', 'created_at'],
      rows: Array.from({ length: sampleSize }, (_, i) => [
        `record_${i + 1}`,
        `Sample Record ${i + 1}`,
        `sample${i + 1}@example.com`,
        Math.random() > 0.5 ? 'active' : 'inactive',
        new Date().toISOString()
      ]),
      totalRows: 1000 + Math.floor(Math.random() * 9000),
      sampleSize
    };
  }

  // ============================================================================
  // Helper Methods
  // ============================================================================

  private calculateNextRun(schedule: string): string {
    // Simplified cron calculation
    const now = new Date();
    now.setHours(now.getHours() + 24);
    return now.toISOString();
  }

  private mapRecordToExportJob(record: any): ExportJob {
    return {
      id: record.id,
      name: record.fields.name,
      type: record.fields.type,
      format: record.fields.format,
      source: record.fields.source ? JSON.parse(record.fields.source) : { module: '' },
      filters: record.fields.filters ? JSON.parse(record.fields.filters) : undefined,
      columns: record.fields.columns ? JSON.parse(record.fields.columns) : undefined,
      status: record.fields.status,
      progress: record.fields.progress ?? 0,
      totalRecords: record.fields.totalRecords ?? 0,
      exportedRecords: record.fields.exportedRecords ?? 0,
      fileUrl: record.fields.fileUrl,
      fileSize: record.fields.fileSize,
      error: record.fields.error,
      createdBy: record.fields.createdBy,
      createdAt: record.fields.createdAt,
      completedAt: record.fields.completedAt
    };
  }

  private mapRecordToImportJob(record: any): ImportJob {
    return {
      id: record.id,
      name: record.fields.name,
      format: record.fields.format,
      destination: record.fields.destination ? JSON.parse(record.fields.destination) : { module: '' },
      mapping: record.fields.mapping ? JSON.parse(record.fields.mapping) : undefined,
      validationRules: record.fields.validationRules ? JSON.parse(record.fields.validationRules) : undefined,
      status: record.fields.status,
      progress: record.fields.progress ?? 0,
      totalRecords: record.fields.totalRecords ?? 0,
      importedRecords: record.fields.importedRecords ?? 0,
      failedRecords: record.fields.failedRecords ?? 0,
      errors: record.fields.errors ? JSON.parse(record.fields.errors) : [],
      fileUrl: record.fields.fileUrl,
      createdBy: record.fields.createdBy,
      createdAt: record.fields.createdAt,
      completedAt: record.fields.completedAt
    };
  }

  private mapRecordToTemplate(record: any): ExportTemplate {
    return {
      id: record.id,
      name: record.fields.name,
      description: record.fields.description,
      source: record.fields.source ? JSON.parse(record.fields.source) : { module: '' },
      format: record.fields.format,
      columns: record.fields.columns ? JSON.parse(record.fields.columns) : [],
      filters: record.fields.filters ? JSON.parse(record.fields.filters) : undefined,
      sorting: record.fields.sorting ? JSON.parse(record.fields.sorting) : undefined,
      isPublic: record.fields.isPublic ?? false,
      usageCount: record.fields.usageCount ?? 0,
      createdBy: record.fields.createdBy,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt
    };
  }

  private mapRecordToScheduledExport(record: any): ScheduledExport {
    return {
      id: record.id,
      name: record.fields.name,
      templateId: record.fields.templateId,
      source: record.fields.source ? JSON.parse(record.fields.source) : { module: '' },
      format: record.fields.format,
      schedule: record.fields.schedule,
      isActive: record.fields.isActive ?? true,
      recipients: record.fields.recipients ? JSON.parse(record.fields.recipients) : undefined,
      lastRunAt: record.fields.lastRunAt,
      nextRunAt: record.fields.nextRunAt,
      createdBy: record.fields.createdBy,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt
    };
  }

  private mapRecordToImportMapping(record: any): ImportMapping {
    return {
      id: record.id,
      name: record.fields.name,
      description: record.fields.description,
      sourceFormat: record.fields.sourceFormat,
      destination: record.fields.destination ? JSON.parse(record.fields.destination) : { module: '' },
      fieldMappings: record.fields.fieldMappings ? JSON.parse(record.fields.fieldMappings) : [],
      validationRules: record.fields.validationRules ? JSON.parse(record.fields.validationRules) : [],
      isPublic: record.fields.isPublic ?? false,
      createdBy: record.fields.createdBy,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt
    };
  }

  async clearCache(): Promise<void> {
    this.jobsCache.clear();
  }
}

export const exportService = new ExportService();
