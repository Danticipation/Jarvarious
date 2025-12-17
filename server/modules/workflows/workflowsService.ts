import Airtable from "airtable";

// ============================================================================
// TypeScript Interfaces
// ============================================================================

export interface Workflow {
  id: string;
  name: string;
  description?: string;
  category: WorkflowCategory;
  trigger: WorkflowTrigger;
  steps: WorkflowStep[];
  conditions?: WorkflowCondition[];
  status: WorkflowStatus;
  version: number;
  isPublished: boolean;
  ownerId: string;
  shared: boolean;
  sharedWith?: string[];
  tags?: string[];
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
  publishedAt?: string;
  lastExecutedAt?: string;
  executionCount: number;
  successCount: number;
  failureCount: number;
}

export type WorkflowCategory =
  | 'automation'
  | 'approval'
  | 'notification'
  | 'data_sync'
  | 'reporting'
  | 'custom';

export type WorkflowStatus =
  | 'draft'
  | 'active'
  | 'paused'
  | 'archived';

export interface WorkflowTrigger {
  type: TriggerType;
  config: TriggerConfig;
}

export type TriggerType =
  | 'manual'
  | 'schedule'
  | 'webhook'
  | 'event'
  | 'form_submission'
  | 'status_change'
  | 'time_based';

export interface TriggerConfig {
  // Schedule trigger
  cron?: string;
  timezone?: string;

  // Webhook trigger
  webhookUrl?: string;
  method?: 'POST' | 'GET' | 'PUT';

  // Event trigger
  eventType?: string;
  eventSource?: string;

  // Condition-based
  conditions?: WorkflowCondition[];
}

export interface WorkflowStep {
  id: string;
  type: StepType;
  name: string;
  config: StepConfig;
  order: number;
  continueOnError: boolean;
  timeout?: number; // seconds
  retryPolicy?: RetryPolicy;
  outputMapping?: Record<string, string>;
}

export type StepType =
  | 'action'
  | 'condition'
  | 'loop'
  | 'parallel'
  | 'delay'
  | 'approval'
  | 'notification'
  | 'api_call'
  | 'data_transform'
  | 'script';

export interface StepConfig {
  // Action step
  actionType?: string;
  actionParams?: Record<string, any>;

  // Condition step
  condition?: WorkflowCondition;
  trueSteps?: string[];
  falseSteps?: string[];

  // Loop step
  loopType?: 'forEach' | 'while' | 'until';
  loopArray?: string; // variable reference
  loopCondition?: WorkflowCondition;
  loopSteps?: string[];
  maxIterations?: number;

  // Parallel step
  parallelSteps?: string[];
  waitForAll?: boolean;

  // Delay step
  delayDuration?: number; // seconds
  delayUntil?: string; // ISO timestamp

  // Approval step
  approvers?: string[];
  approvalType?: 'any' | 'all';
  dueDate?: string;

  // Notification step
  recipients?: string[];
  subject?: string;
  message?: string;
  channel?: 'email' | 'sms' | 'slack' | 'teams';

  // API call step
  apiUrl?: string;
  apiMethod?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  apiHeaders?: Record<string, string>;
  apiBody?: any;

  // Data transform step
  transformType?: 'map' | 'filter' | 'reduce' | 'merge';
  transformScript?: string;

  // Script step
  scriptLanguage?: 'javascript' | 'python';
  scriptCode?: string;
}

export interface WorkflowCondition {
  field: string;
  operator: ConditionOperator;
  value: any;
  logicalOperator?: 'AND' | 'OR';
}

export type ConditionOperator =
  | 'equals'
  | 'notEquals'
  | 'contains'
  | 'notContains'
  | 'greaterThan'
  | 'lessThan'
  | 'greaterThanOrEqual'
  | 'lessThanOrEqual'
  | 'isEmpty'
  | 'isNotEmpty'
  | 'isTrue'
  | 'isFalse';

export interface RetryPolicy {
  maxRetries: number;
  retryDelay: number; // seconds
  backoffMultiplier?: number;
}

export interface WorkflowExecution {
  id: string;
  workflowId: string;
  status: ExecutionStatus;
  startedAt: string;
  completedAt?: string;
  duration?: number; // milliseconds
  triggeredBy: string;
  triggerData?: any;
  currentStep?: string;
  completedSteps: string[];
  failedStep?: string;
  error?: string;
  output?: any;
  logs: ExecutionLog[];
}

export type ExecutionStatus =
  | 'running'
  | 'completed'
  | 'failed'
  | 'cancelled'
  | 'waiting_approval';

export interface ExecutionLog {
  timestamp: string;
  level: 'info' | 'warn' | 'error';
  stepId?: string;
  message: string;
  data?: any;
}

export interface WorkflowTemplate {
  id: string;
  name: string;
  description: string;
  category: WorkflowCategory;
  icon?: string;
  config: Partial<Workflow>;
  popular: boolean;
  tags?: string[];
}

export interface WorkflowApproval {
  id: string;
  executionId: string;
  stepId: string;
  approvers: string[];
  status: 'pending' | 'approved' | 'rejected';
  approvedBy?: string;
  rejectedBy?: string;
  comments?: string;
  dueDate?: string;
  createdAt: string;
  respondedAt?: string;
}

export interface WorkflowMetrics {
  workflowId: string;
  totalExecutions: number;
  successRate: number;
  averageDuration: number; // milliseconds
  lastExecution?: string;
  executionsByDay: Array<{ date: string; count: number }>;
  failureReasons: Array<{ reason: string; count: number }>;
}

// ============================================================================
// Service Implementation
// ============================================================================

class WorkflowsService {
  private base: Airtable.Base;
  private workflowsCache: Map<string, { data: Workflow[]; timestamp: number }> = new Map();
  private CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  private WORKFLOW_TEMPLATES: WorkflowTemplate[] = [
    {
      id: 'auto_approval',
      name: 'Automatic Approval Workflow',
      description: 'Automate approval process for tasks and requests',
      category: 'approval',
      icon: 'check-circle',
      popular: true,
      tags: ['approval', 'automation'],
      config: {
        category: 'approval',
        trigger: {
          type: 'event',
          config: { eventType: 'task_created' }
        },
        steps: [
          {
            id: 'step_1',
            type: 'condition',
            name: 'Check Amount',
            config: {
              condition: {
                field: 'amount',
                operator: 'greaterThan',
                value: 1000
              },
              trueSteps: ['step_2'],
              falseSteps: ['step_4']
            },
            order: 1,
            continueOnError: false
          },
          {
            id: 'step_2',
            type: 'approval',
            name: 'Request Approval',
            config: {
              approvalType: 'any',
              approvers: ['manager_id']
            },
            order: 2,
            continueOnError: false
          },
          {
            id: 'step_3',
            type: 'notification',
            name: 'Send Notification',
            config: {
              channel: 'email',
              subject: 'Task Approved',
              message: 'Your task has been approved'
            },
            order: 3,
            continueOnError: true
          },
          {
            id: 'step_4',
            type: 'action',
            name: 'Auto-approve',
            config: {
              actionType: 'update_task',
              actionParams: { status: 'approved' }
            },
            order: 4,
            continueOnError: false
          }
        ]
      }
    },
    {
      id: 'daily_report',
      name: 'Daily Report Generation',
      description: 'Generate and send daily reports automatically',
      category: 'reporting',
      icon: 'file-text',
      popular: true,
      tags: ['reporting', 'automation', 'schedule'],
      config: {
        category: 'reporting',
        trigger: {
          type: 'schedule',
          config: {
            cron: '0 9 * * *', // 9 AM daily
            timezone: 'America/New_York'
          }
        },
        steps: [
          {
            id: 'step_1',
            type: 'action',
            name: 'Generate Report',
            config: {
              actionType: 'generate_report',
              actionParams: { reportType: 'daily_summary' }
            },
            order: 1,
            continueOnError: false
          },
          {
            id: 'step_2',
            type: 'notification',
            name: 'Send Report',
            config: {
              channel: 'email',
              subject: 'Daily Report',
              message: 'Please find attached daily report'
            },
            order: 2,
            continueOnError: false
          }
        ]
      }
    },
    {
      id: 'data_sync',
      name: 'Data Synchronization',
      description: 'Sync data between systems automatically',
      category: 'data_sync',
      icon: 'refresh-cw',
      popular: false,
      tags: ['sync', 'integration', 'automation'],
      config: {
        category: 'data_sync',
        trigger: {
          type: 'schedule',
          config: {
            cron: '*/15 * * * *', // Every 15 minutes
            timezone: 'UTC'
          }
        },
        steps: [
          {
            id: 'step_1',
            type: 'api_call',
            name: 'Fetch Data',
            config: {
              apiUrl: 'https://api.example.com/data',
              apiMethod: 'GET'
            },
            order: 1,
            continueOnError: false
          },
          {
            id: 'step_2',
            type: 'data_transform',
            name: 'Transform Data',
            config: {
              transformType: 'map'
            },
            order: 2,
            continueOnError: false
          },
          {
            id: 'step_3',
            type: 'action',
            name: 'Update Database',
            config: {
              actionType: 'bulk_update'
            },
            order: 3,
            continueOnError: false
          }
        ]
      }
    }
  ];

  constructor() {
    if (!process.env.AIRTABLE_API_KEY || !process.env.AIRTABLE_BASE_ID) {
      throw new Error("Airtable credentials not configured");
    }
    this.base = new Airtable({ apiKey: process.env.AIRTABLE_API_KEY }).base(
      process.env.AIRTABLE_BASE_ID
    );
  }

  // ============================================================================
  // Workflow Management
  // ============================================================================

  async createWorkflow(data: {
    name: string;
    description?: string;
    category: WorkflowCategory;
    trigger: WorkflowTrigger;
    steps: WorkflowStep[];
    conditions?: WorkflowCondition[];
    ownerId: string;
    shared?: boolean;
    sharedWith?: string[];
    tags?: string[];
    metadata?: Record<string, any>;
  }): Promise<Workflow> {
    const now = new Date().toISOString();
    const record = await this.base("Workflows").create({
      name: data.name,
      description: data.description,
      category: data.category,
      trigger: JSON.stringify(data.trigger),
      steps: JSON.stringify(data.steps),
      conditions: JSON.stringify(data.conditions || []),
      status: 'draft',
      version: 1,
      isPublished: false,
      ownerId: data.ownerId,
      shared: data.shared ?? false,
      sharedWith: JSON.stringify(data.sharedWith || []),
      tags: JSON.stringify(data.tags || []),
      metadata: JSON.stringify(data.metadata || {}),
      createdAt: now,
      updatedAt: now,
      executionCount: 0,
      successCount: 0,
      failureCount: 0
    });

    this.invalidateCache();
    return this.mapRecordToWorkflow(record);
  }

  async getWorkflow(workflowId: string): Promise<Workflow | null> {
    try {
      const record = await this.base("Workflows").find(workflowId);
      return this.mapRecordToWorkflow(record);
    } catch (error) {
      return null;
    }
  }

  async listWorkflows(filters?: {
    ownerId?: string;
    category?: WorkflowCategory;
    status?: WorkflowStatus;
    shared?: boolean;
  }): Promise<Workflow[]> {
    const cacheKey = `workflows-${JSON.stringify(filters)}`;
    const cached = this.workflowsCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    const filterFormulas: string[] = [];
    if (filters?.ownerId) filterFormulas.push(`{ownerId} = '${filters.ownerId}'`);
    if (filters?.category) filterFormulas.push(`{category} = '${filters.category}'`);
    if (filters?.status) filterFormulas.push(`{status} = '${filters.status}'`);
    if (filters?.shared !== undefined) {
      filterFormulas.push(`{shared} = ${filters.shared ? 'TRUE()' : 'FALSE()'}`);
    }

    const records = await this.base("Workflows")
      .select({
        filterByFormula: filterFormulas.length > 0 ? `AND(${filterFormulas.join(', ')})` : '',
        sort: [{ field: "updatedAt", direction: "desc" }]
      })
      .all();

    const workflows = records.map(r => this.mapRecordToWorkflow(r));
    this.workflowsCache.set(cacheKey, { data: workflows, timestamp: Date.now() });
    return workflows;
  }

  async updateWorkflow(workflowId: string, updates: Partial<Workflow>): Promise<Workflow> {
    const updateData: any = {
      updatedAt: new Date().toISOString()
    };

    if (updates.name !== undefined) updateData.name = updates.name;
    if (updates.description !== undefined) updateData.description = updates.description;
    if (updates.category !== undefined) updateData.category = updates.category;
    if (updates.trigger !== undefined) updateData.trigger = JSON.stringify(updates.trigger);
    if (updates.steps !== undefined) updateData.steps = JSON.stringify(updates.steps);
    if (updates.conditions !== undefined) updateData.conditions = JSON.stringify(updates.conditions);
    if (updates.status !== undefined) updateData.status = updates.status;
    if (updates.shared !== undefined) updateData.shared = updates.shared;
    if (updates.sharedWith !== undefined) updateData.sharedWith = JSON.stringify(updates.sharedWith);
    if (updates.tags !== undefined) updateData.tags = JSON.stringify(updates.tags);
    if (updates.metadata !== undefined) updateData.metadata = JSON.stringify(updates.metadata);

    const record = await this.base("Workflows").update(workflowId, updateData);
    this.invalidateCache();
    return this.mapRecordToWorkflow(record);
  }

  async publishWorkflow(workflowId: string): Promise<Workflow> {
    const workflow = await this.getWorkflow(workflowId);
    if (!workflow) throw new Error('Workflow not found');

    const updateData: any = {
      isPublished: true,
      status: 'active',
      publishedAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    const record = await this.base("Workflows").update(workflowId, updateData);
    this.invalidateCache();
    return this.mapRecordToWorkflow(record);
  }

  async deleteWorkflow(workflowId: string): Promise<void> {
    await this.base("Workflows").destroy(workflowId);
    this.invalidateCache();
  }

  // ============================================================================
  // Workflow Execution
  // ============================================================================

  async executeWorkflow(
    workflowId: string,
    triggeredBy: string,
    triggerData?: any
  ): Promise<WorkflowExecution> {
    const workflow = await this.getWorkflow(workflowId);
    if (!workflow) throw new Error('Workflow not found');
    if (workflow.status !== 'active') throw new Error('Workflow is not active');

    const now = new Date().toISOString();
    const execution = await this.createExecution({
      workflowId,
      status: 'running',
      startedAt: now,
      triggeredBy,
      triggerData,
      completedSteps: [],
      logs: [{
        timestamp: now,
        level: 'info',
        message: 'Workflow execution started'
      }]
    });

    // Simulate execution (in production, run actual workflow steps)
    setTimeout(async () => {
      const success = Math.random() > 0.1; // 90% success rate
      const duration = Math.floor(Math.random() * 5000) + 1000;

      await this.updateExecution(execution.id, {
        status: success ? 'completed' : 'failed',
        completedAt: new Date().toISOString(),
        duration,
        completedSteps: workflow.steps.map(s => s.id),
        error: success ? undefined : 'Simulated error',
        output: { result: 'success' },
        logs: [
          ...execution.logs,
          {
            timestamp: new Date().toISOString(),
            level: success ? 'info' : 'error',
            message: success ? 'Workflow completed' : 'Workflow failed'
          }
        ]
      });

      // Update workflow statistics
      const updatedStats: any = {
        executionCount: workflow.executionCount + 1,
        lastExecutedAt: new Date().toISOString()
      };

      if (success) {
        updatedStats.successCount = workflow.successCount + 1;
      } else {
        updatedStats.failureCount = workflow.failureCount + 1;
      }

      await this.base("Workflows").update(workflowId, updatedStats);
      this.invalidateCache();
    }, 2000);

    return execution;
  }

  async getExecution(executionId: string): Promise<WorkflowExecution | null> {
    try {
      const record = await this.base("WorkflowExecutions").find(executionId);
      return this.mapRecordToExecution(record);
    } catch (error) {
      return null;
    }
  }

  async listExecutions(workflowId: string, limit = 50): Promise<WorkflowExecution[]> {
    const records = await this.base("WorkflowExecutions")
      .select({
        filterByFormula: `{workflowId} = '${workflowId}'`,
        sort: [{ field: "startedAt", direction: "desc" }],
        maxRecords: limit
      })
      .all();

    return records.map(r => this.mapRecordToExecution(r));
  }

  async cancelExecution(executionId: string): Promise<WorkflowExecution> {
    return this.updateExecution(executionId, {
      status: 'cancelled',
      completedAt: new Date().toISOString()
    });
  }

  // ============================================================================
  // Workflow Templates
  // ============================================================================

  getWorkflowTemplates(category?: WorkflowCategory): WorkflowTemplate[] {
    if (category) {
      return this.WORKFLOW_TEMPLATES.filter(t => t.category === category);
    }
    return this.WORKFLOW_TEMPLATES;
  }

  getWorkflowTemplate(templateId: string): WorkflowTemplate | null {
    return this.WORKFLOW_TEMPLATES.find(t => t.id === templateId) || null;
  }

  async createWorkflowFromTemplate(
    templateId: string,
    customizations: {
      name: string;
      ownerId: string;
      description?: string;
    }
  ): Promise<Workflow> {
    const template = this.getWorkflowTemplate(templateId);
    if (!template) throw new Error('Template not found');

    return this.createWorkflow({
      ...template.config,
      name: customizations.name,
      description: customizations.description || template.description,
      ownerId: customizations.ownerId,
      category: template.config.category || 'automation',
      trigger: template.config.trigger!,
      steps: template.config.steps || []
    });
  }

  // ============================================================================
  // Workflow Metrics
  // ============================================================================

  async getWorkflowMetrics(workflowId: string): Promise<WorkflowMetrics> {
    const workflow = await this.getWorkflow(workflowId);
    if (!workflow) throw new Error('Workflow not found');

    const executions = await this.listExecutions(workflowId, 100);
    const successRate = workflow.executionCount > 0
      ? (workflow.successCount / workflow.executionCount) * 100
      : 0;

    const durations = executions
      .filter(e => e.duration)
      .map(e => e.duration!);
    const averageDuration = durations.length > 0
      ? durations.reduce((a, b) => a + b, 0) / durations.length
      : 0;

    return {
      workflowId,
      totalExecutions: workflow.executionCount,
      successRate,
      averageDuration,
      lastExecution: workflow.lastExecutedAt,
      executionsByDay: [],
      failureReasons: []
    };
  }

  // ============================================================================
  // Private Methods
  // ============================================================================

  private async createExecution(data: Omit<WorkflowExecution, 'id'>): Promise<WorkflowExecution> {
    const record = await this.base("WorkflowExecutions").create({
      workflowId: data.workflowId,
      status: data.status,
      startedAt: data.startedAt,
      triggeredBy: data.triggeredBy,
      triggerData: JSON.stringify(data.triggerData),
      completedSteps: JSON.stringify(data.completedSteps),
      logs: JSON.stringify(data.logs)
    });

    return this.mapRecordToExecution(record);
  }

  private async updateExecution(
    executionId: string,
    updates: Partial<WorkflowExecution>
  ): Promise<WorkflowExecution> {
    const updateData: any = {};

    if (updates.status !== undefined) updateData.status = updates.status;
    if (updates.completedAt !== undefined) updateData.completedAt = updates.completedAt;
    if (updates.duration !== undefined) updateData.duration = updates.duration;
    if (updates.currentStep !== undefined) updateData.currentStep = updates.currentStep;
    if (updates.completedSteps !== undefined) updateData.completedSteps = JSON.stringify(updates.completedSteps);
    if (updates.failedStep !== undefined) updateData.failedStep = updates.failedStep;
    if (updates.error !== undefined) updateData.error = updates.error;
    if (updates.output !== undefined) updateData.output = JSON.stringify(updates.output);
    if (updates.logs !== undefined) updateData.logs = JSON.stringify(updates.logs);

    const record = await this.base("WorkflowExecutions").update(executionId, updateData);
    return this.mapRecordToExecution(record);
  }

  private invalidateCache(): void {
    this.workflowsCache.clear();
  }

  async clearCache(): Promise<void> {
    this.workflowsCache.clear();
  }

  private mapRecordToWorkflow(record: any): Workflow {
    return {
      id: record.id,
      name: record.fields.name,
      description: record.fields.description,
      category: record.fields.category,
      trigger: record.fields.trigger ? JSON.parse(record.fields.trigger) : {},
      steps: record.fields.steps ? JSON.parse(record.fields.steps) : [],
      conditions: record.fields.conditions ? JSON.parse(record.fields.conditions) : [],
      status: record.fields.status,
      version: record.fields.version ?? 1,
      isPublished: record.fields.isPublished ?? false,
      ownerId: record.fields.ownerId,
      shared: record.fields.shared ?? false,
      sharedWith: record.fields.sharedWith ? JSON.parse(record.fields.sharedWith) : [],
      tags: record.fields.tags ? JSON.parse(record.fields.tags) : [],
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {},
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
      publishedAt: record.fields.publishedAt,
      lastExecutedAt: record.fields.lastExecutedAt,
      executionCount: record.fields.executionCount ?? 0,
      successCount: record.fields.successCount ?? 0,
      failureCount: record.fields.failureCount ?? 0
    };
  }

  private mapRecordToExecution(record: any): WorkflowExecution {
    return {
      id: record.id,
      workflowId: record.fields.workflowId,
      status: record.fields.status,
      startedAt: record.fields.startedAt,
      completedAt: record.fields.completedAt,
      duration: record.fields.duration,
      triggeredBy: record.fields.triggeredBy,
      triggerData: record.fields.triggerData ? JSON.parse(record.fields.triggerData) : undefined,
      currentStep: record.fields.currentStep,
      completedSteps: record.fields.completedSteps ? JSON.parse(record.fields.completedSteps) : [],
      failedStep: record.fields.failedStep,
      error: record.fields.error,
      output: record.fields.output ? JSON.parse(record.fields.output) : undefined,
      logs: record.fields.logs ? JSON.parse(record.fields.logs) : []
    };
  }
}

export const workflowsService = new WorkflowsService();
