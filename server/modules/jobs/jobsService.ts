import Airtable from "airtable";
import crypto from "crypto";

// ============================================================================
// TypeScript Interfaces
// ============================================================================

export interface Job {
  id: string;
  name: string;
  type: JobType;
  queueName: string;
  status: JobStatus;
  priority: JobPriority;
  data: any;
  result?: any;
  error?: string;
  progress: number; // 0-100
  attempts: number;
  maxAttempts: number;
  scheduledAt?: string;
  startedAt?: string;
  completedAt?: string;
  failedAt?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export type JobType =
  | 'email'
  | 'report_generation'
  | 'data_import'
  | 'data_export'
  | 'file_processing'
  | 'webhook_delivery'
  | 'notification'
  | 'cleanup'
  | 'backup'
  | 'analytics'
  | 'custom';

export type JobStatus =
  | 'pending'
  | 'scheduled'
  | 'processing'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'retrying';

export type JobPriority = 'low' | 'normal' | 'high' | 'critical';

export interface Queue {
  id: string;
  name: string;
  description?: string;
  concurrency: number;
  isActive: boolean;
  jobCount: number;
  processingCount: number;
  completedCount: number;
  failedCount: number;
  metrics?: QueueMetrics;
  createdAt: string;
  updatedAt: string;
}

export interface QueueMetrics {
  avgProcessingTime: number; // ms
  successRate: number;
  throughput: number; // jobs per minute
  currentLoad: number; // percentage
}

export interface RecurringJob {
  id: string;
  name: string;
  type: JobType;
  queueName: string;
  schedule: string; // Cron expression
  data: any;
  isActive: boolean;
  lastRunAt?: string;
  nextRunAt: string;
  timezone?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface JobDependency {
  id: string;
  jobId: string;
  dependsOnJobId: string;
  status: 'pending' | 'satisfied' | 'failed';
  createdAt: string;
}

export interface JobChain {
  id: string;
  name: string;
  jobs: ChainedJob[];
  status: 'pending' | 'running' | 'completed' | 'failed';
  currentJobIndex: number;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface ChainedJob {
  name: string;
  type: JobType;
  data: any;
  order: number;
}

export interface DeadLetterQueue {
  id: string;
  originalJobId: string;
  job: Job;
  reason: string;
  movedAt: string;
}

export interface JobSchedule {
  id: string;
  name: string;
  description?: string;
  jobType: JobType;
  schedule: string; // Cron expression
  queueName: string;
  data: any;
  isActive: boolean;
  lastExecutedAt?: string;
  nextExecutionAt: string;
  createdAt: string;
}

export interface BatchJob {
  id: string;
  name: string;
  type: JobType;
  totalItems: number;
  processedItems: number;
  failedItems: number;
  status: JobStatus;
  progress: number;
  jobs: string[]; // Job IDs
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// Service Implementation
// ============================================================================

class JobsService {
  private base: Airtable.Base;
  private queuesCache: Map<string, { data: Queue; timestamp: number }> = new Map();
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
  // Job Management
  // ============================================================================

  async createJob(data: {
    name: string;
    type: JobType;
    queueName: string;
    priority?: JobPriority;
    data: any;
    maxAttempts?: number;
    scheduledAt?: string;
    createdBy: string;
  }): Promise<Job> {
    const now = new Date().toISOString();

    const record = await this.base("Jobs").create({
      name: data.name,
      type: data.type,
      queueName: data.queueName,
      status: data.scheduledAt ? 'scheduled' : 'pending',
      priority: data.priority || 'normal',
      data: JSON.stringify(data.data),
      progress: 0,
      attempts: 0,
      maxAttempts: data.maxAttempts || 3,
      scheduledAt: data.scheduledAt,
      createdBy: data.createdBy,
      createdAt: now,
      updatedAt: now
    });

    // Update queue job count
    await this.incrementQueueCount(data.queueName);

    return this.mapRecordToJob(record);
  }

  async getJob(jobId: string): Promise<Job | null> {
    try {
      const record = await this.base("Jobs").find(jobId);
      return this.mapRecordToJob(record);
    } catch (error) {
      return null;
    }
  }

  async listJobs(filters?: {
    queueName?: string;
    status?: JobStatus;
    type?: JobType;
    limit?: number;
  }): Promise<Job[]> {
    let formula = '';

    if (filters?.queueName) {
      formula = `{queueName} = '${filters.queueName}'`;
    }

    if (filters?.status) {
      const statusFilter = `{status} = '${filters.status}'`;
      formula = formula ? `AND(${formula}, ${statusFilter})` : statusFilter;
    }

    if (filters?.type) {
      const typeFilter = `{type} = '${filters.type}'`;
      formula = formula ? `AND(${formula}, ${typeFilter})` : typeFilter;
    }

    const query = this.base("Jobs").select({
      filterByFormula: formula || undefined,
      sort: [{ field: 'createdAt', direction: 'desc' }],
      maxRecords: filters?.limit || 100
    });

    const records = await query.all();
    return records.map(r => this.mapRecordToJob(r));
  }

  async updateJob(jobId: string, updates: {
    status?: JobStatus;
    progress?: number;
    result?: any;
    error?: string;
  }): Promise<Job> {
    const updateData: any = {
      updatedAt: new Date().toISOString()
    };

    if (updates.status) {
      updateData.status = updates.status;

      if (updates.status === 'processing' && !updates.progress) {
        updateData.startedAt = new Date().toISOString();
      } else if (updates.status === 'completed') {
        updateData.completedAt = new Date().toISOString();
        updateData.progress = 100;
      } else if (updates.status === 'failed') {
        updateData.failedAt = new Date().toISOString();
      }
    }

    if (updates.progress !== undefined) updateData.progress = updates.progress;
    if (updates.result !== undefined) updateData.result = JSON.stringify(updates.result);
    if (updates.error !== undefined) updateData.error = updates.error;

    const record = await this.base("Jobs").update(jobId, updateData);
    return this.mapRecordToJob(record);
  }

  async retryJob(jobId: string): Promise<Job> {
    const job = await this.getJob(jobId);
    if (!job) {
      throw new Error('Job not found');
    }

    if (job.attempts >= job.maxAttempts) {
      throw new Error('Max retry attempts reached');
    }

    const record = await this.base("Jobs").update(jobId, {
      status: 'retrying',
      attempts: job.attempts + 1,
      error: undefined,
      updatedAt: new Date().toISOString()
    });

    return this.mapRecordToJob(record);
  }

  async cancelJob(jobId: string): Promise<Job> {
    const record = await this.base("Jobs").update(jobId, {
      status: 'cancelled',
      updatedAt: new Date().toISOString()
    });

    return this.mapRecordToJob(record);
  }

  async deleteJob(jobId: string): Promise<void> {
    await this.base("Jobs").destroy(jobId);
  }

  // ============================================================================
  // Queue Management
  // ============================================================================

  async createQueue(data: {
    name: string;
    description?: string;
    concurrency?: number;
  }): Promise<Queue> {
    const now = new Date().toISOString();

    const record = await this.base("Queues").create({
      name: data.name,
      description: data.description,
      concurrency: data.concurrency || 5,
      isActive: true,
      jobCount: 0,
      processingCount: 0,
      completedCount: 0,
      failedCount: 0,
      createdAt: now,
      updatedAt: now
    });

    this.queuesCache.clear();
    return this.mapRecordToQueue(record);
  }

  async getQueue(queueName: string): Promise<Queue | null> {
    const cached = this.queuesCache.get(queueName);

    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    const records = await this.base("Queues")
      .select({
        filterByFormula: `{name} = '${queueName}'`,
        maxRecords: 1
      })
      .all();

    if (records.length === 0) {
      return null;
    }

    const queue = this.mapRecordToQueue(records[0]);
    this.queuesCache.set(queueName, { data: queue, timestamp: Date.now() });
    return queue;
  }

  async listQueues(): Promise<Queue[]> {
    const records = await this.base("Queues")
      .select({ sort: [{ field: 'name', direction: 'asc' }] })
      .all();

    return records.map(r => this.mapRecordToQueue(r));
  }

  async pauseQueue(queueName: string): Promise<Queue> {
    const queue = await this.getQueue(queueName);
    if (!queue) {
      throw new Error('Queue not found');
    }

    const records = await this.base("Queues")
      .select({ filterByFormula: `{name} = '${queueName}'` })
      .all();

    const record = await this.base("Queues").update(records[0].id, {
      isActive: false,
      updatedAt: new Date().toISOString()
    });

    this.queuesCache.clear();
    return this.mapRecordToQueue(record);
  }

  async resumeQueue(queueName: string): Promise<Queue> {
    const queue = await this.getQueue(queueName);
    if (!queue) {
      throw new Error('Queue not found');
    }

    const records = await this.base("Queues")
      .select({ filterByFormula: `{name} = '${queueName}'` })
      .all();

    const record = await this.base("Queues").update(records[0].id, {
      isActive: true,
      updatedAt: new Date().toISOString()
    });

    this.queuesCache.clear();
    return this.mapRecordToQueue(record);
  }

  private async incrementQueueCount(queueName: string): Promise<void> {
    const queue = await this.getQueue(queueName);
    if (queue) {
      const records = await this.base("Queues")
        .select({ filterByFormula: `{name} = '${queueName}'` })
        .all();

      await this.base("Queues").update(records[0].id, {
        jobCount: queue.jobCount + 1,
        updatedAt: new Date().toISOString()
      });

      this.queuesCache.clear();
    }
  }

  // ============================================================================
  // Recurring Jobs
  // ============================================================================

  async createRecurringJob(data: {
    name: string;
    type: JobType;
    queueName: string;
    schedule: string;
    data: any;
    timezone?: string;
    createdBy: string;
  }): Promise<RecurringJob> {
    const now = new Date().toISOString();
    const nextRunAt = this.calculateNextRun(data.schedule, data.timezone);

    const record = await this.base("RecurringJobs").create({
      name: data.name,
      type: data.type,
      queueName: data.queueName,
      schedule: data.schedule,
      data: JSON.stringify(data.data),
      isActive: true,
      nextRunAt,
      timezone: data.timezone,
      createdBy: data.createdBy,
      createdAt: now,
      updatedAt: now
    });

    return this.mapRecordToRecurringJob(record);
  }

  async listRecurringJobs(filters?: { isActive?: boolean }): Promise<RecurringJob[]> {
    let formula = '';

    if (filters?.isActive !== undefined) {
      formula = `{isActive} = ${filters.isActive ? 'TRUE()' : 'FALSE()'}`;
    }

    const query = this.base("RecurringJobs").select({
      filterByFormula: formula || undefined,
      sort: [{ field: 'nextRunAt', direction: 'asc' }]
    });

    const records = await query.all();
    return records.map(r => this.mapRecordToRecurringJob(r));
  }

  async deleteRecurringJob(recurringJobId: string): Promise<void> {
    await this.base("RecurringJobs").destroy(recurringJobId);
  }

  // ============================================================================
  // Job Chains
  // ============================================================================

  async createJobChain(data: {
    name: string;
    jobs: ChainedJob[];
    createdBy: string;
  }): Promise<JobChain> {
    const now = new Date().toISOString();

    const record = await this.base("JobChains").create({
      name: data.name,
      jobs: JSON.stringify(data.jobs),
      status: 'pending',
      currentJobIndex: 0,
      createdBy: data.createdBy,
      createdAt: now,
      updatedAt: now
    });

    return this.mapRecordToJobChain(record);
  }

  async getJobChain(chainId: string): Promise<JobChain | null> {
    try {
      const record = await this.base("JobChains").find(chainId);
      return this.mapRecordToJobChain(record);
    } catch (error) {
      return null;
    }
  }

  async executeJobChain(chainId: string): Promise<JobChain> {
    const chain = await this.getJobChain(chainId);
    if (!chain) {
      throw new Error('Job chain not found');
    }

    // Start executing first job
    const record = await this.base("JobChains").update(chainId, {
      status: 'running',
      updatedAt: new Date().toISOString()
    });

    return this.mapRecordToJobChain(record);
  }

  // ============================================================================
  // Batch Jobs
  // ============================================================================

  async createBatchJob(data: {
    name: string;
    type: JobType;
    items: any[];
    createdBy: string;
  }): Promise<BatchJob> {
    const now = new Date().toISOString();

    const record = await this.base("BatchJobs").create({
      name: data.name,
      type: data.type,
      totalItems: data.items.length,
      processedItems: 0,
      failedItems: 0,
      status: 'pending',
      progress: 0,
      jobs: JSON.stringify([]),
      createdBy: data.createdBy,
      createdAt: now,
      updatedAt: now
    });

    return this.mapRecordToBatchJob(record);
  }

  async updateBatchJob(batchJobId: string, updates: {
    processedItems?: number;
    failedItems?: number;
    status?: JobStatus;
  }): Promise<BatchJob> {
    const batchJob = await this.base("BatchJobs").find(batchJobId);
    const current = this.mapRecordToBatchJob(batchJob);

    const processedItems = updates.processedItems ?? current.processedItems;
    const progress = (processedItems / current.totalItems) * 100;

    const record = await this.base("BatchJobs").update(batchJobId, {
      processedItems,
      failedItems: updates.failedItems ?? current.failedItems,
      status: updates.status ?? current.status,
      progress,
      updatedAt: new Date().toISOString()
    });

    return this.mapRecordToBatchJob(record);
  }

  // ============================================================================
  // Dead Letter Queue
  // ============================================================================

  async moveToDeadLetter(jobId: string, reason: string): Promise<DeadLetterQueue> {
    const job = await this.getJob(jobId);
    if (!job) {
      throw new Error('Job not found');
    }

    const record = await this.base("DeadLetterQueue").create({
      originalJobId: jobId,
      job: JSON.stringify(job),
      reason,
      movedAt: new Date().toISOString()
    });

    // Mark original job as failed
    await this.updateJob(jobId, { status: 'failed', error: `Moved to DLQ: ${reason}` });

    return this.mapRecordToDeadLetterQueue(record);
  }

  async listDeadLetterQueue(limit = 100): Promise<DeadLetterQueue[]> {
    const records = await this.base("DeadLetterQueue")
      .select({
        sort: [{ field: 'movedAt', direction: 'desc' }],
        maxRecords: limit
      })
      .all();

    return records.map(r => this.mapRecordToDeadLetterQueue(r));
  }

  async reprocessFromDeadLetter(dlqId: string): Promise<Job> {
    const record = await this.base("DeadLetterQueue").find(dlqId);
    const dlq = this.mapRecordToDeadLetterQueue(record);

    // Create new job from DLQ
    const newJob = await this.createJob({
      name: dlq.job.name,
      type: dlq.job.type,
      queueName: dlq.job.queueName,
      priority: dlq.job.priority,
      data: dlq.job.data,
      createdBy: dlq.job.createdBy
    });

    // Remove from DLQ
    await this.base("DeadLetterQueue").destroy(dlqId);

    return newJob;
  }

  // ============================================================================
  // Helper Methods
  // ============================================================================

  private calculateNextRun(schedule: string, timezone?: string): string {
    // Simplified cron calculation (in production, use cron-parser library)
    const now = new Date();
    now.setHours(now.getHours() + 1);
    return now.toISOString();
  }

  private mapRecordToJob(record: any): Job {
    return {
      id: record.id,
      name: record.fields.name,
      type: record.fields.type,
      queueName: record.fields.queueName,
      status: record.fields.status,
      priority: record.fields.priority || 'normal',
      data: record.fields.data ? JSON.parse(record.fields.data) : {},
      result: record.fields.result ? JSON.parse(record.fields.result) : undefined,
      error: record.fields.error,
      progress: record.fields.progress ?? 0,
      attempts: record.fields.attempts ?? 0,
      maxAttempts: record.fields.maxAttempts ?? 3,
      scheduledAt: record.fields.scheduledAt,
      startedAt: record.fields.startedAt,
      completedAt: record.fields.completedAt,
      failedAt: record.fields.failedAt,
      createdBy: record.fields.createdBy,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt
    };
  }

  private mapRecordToQueue(record: any): Queue {
    return {
      id: record.id,
      name: record.fields.name,
      description: record.fields.description,
      concurrency: record.fields.concurrency ?? 5,
      isActive: record.fields.isActive ?? true,
      jobCount: record.fields.jobCount ?? 0,
      processingCount: record.fields.processingCount ?? 0,
      completedCount: record.fields.completedCount ?? 0,
      failedCount: record.fields.failedCount ?? 0,
      metrics: record.fields.metrics ? JSON.parse(record.fields.metrics) : undefined,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt
    };
  }

  private mapRecordToRecurringJob(record: any): RecurringJob {
    return {
      id: record.id,
      name: record.fields.name,
      type: record.fields.type,
      queueName: record.fields.queueName,
      schedule: record.fields.schedule,
      data: record.fields.data ? JSON.parse(record.fields.data) : {},
      isActive: record.fields.isActive ?? true,
      lastRunAt: record.fields.lastRunAt,
      nextRunAt: record.fields.nextRunAt,
      timezone: record.fields.timezone,
      createdBy: record.fields.createdBy,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt
    };
  }

  private mapRecordToJobChain(record: any): JobChain {
    return {
      id: record.id,
      name: record.fields.name,
      jobs: record.fields.jobs ? JSON.parse(record.fields.jobs) : [],
      status: record.fields.status,
      currentJobIndex: record.fields.currentJobIndex ?? 0,
      createdBy: record.fields.createdBy,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt
    };
  }

  private mapRecordToBatchJob(record: any): BatchJob {
    return {
      id: record.id,
      name: record.fields.name,
      type: record.fields.type,
      totalItems: record.fields.totalItems ?? 0,
      processedItems: record.fields.processedItems ?? 0,
      failedItems: record.fields.failedItems ?? 0,
      status: record.fields.status,
      progress: record.fields.progress ?? 0,
      jobs: record.fields.jobs ? JSON.parse(record.fields.jobs) : [],
      createdBy: record.fields.createdBy,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt
    };
  }

  private mapRecordToDeadLetterQueue(record: any): DeadLetterQueue {
    return {
      id: record.id,
      originalJobId: record.fields.originalJobId,
      job: record.fields.job ? JSON.parse(record.fields.job) : {},
      reason: record.fields.reason,
      movedAt: record.fields.movedAt
    };
  }

  async clearCache(): Promise<void> {
    this.queuesCache.clear();
  }
}

export const jobsService = new JobsService();
