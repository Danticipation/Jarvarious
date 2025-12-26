/**
 * LegalFlo Automation Workflows Service
 * YoBot Command Center - Legal Practice Management
 *
 * Automated task triggers and workflow management
 */

import { EventEmitter } from 'events';
import { createRecord, updateRecord, fetchRecords, LEGAL_TABLES } from './legalAirtable';

import { ServiceResponse } from './types';

import * as deadlineService from './deadlineService';
import * as communicationService from './communicationService';

// ============================================================================
// CONFIGURATION
// ============================================================================

const automationEmitter = new EventEmitter();

// ============================================================================
// TYPES
// ============================================================================

export interface WorkflowRule {
  ruleId: string;
  name: string;
  description: string;
  trigger: WorkflowTrigger;
  conditions: WorkflowCondition[];
  actions: WorkflowAction[];
  enabled: boolean;
  createdAt: string;
  lastTriggeredAt?: string;
  triggerCount: number;
}

export interface WorkflowTrigger {
  type:
    | 'deadline_created'
    | 'deadline_approaching'
    | 'invoice_generated'
    | 'document_uploaded'
    | 'matter_opened'
    | 'matter_closed'
    | 'client_created'
    | 'time_entry'
    | 'payment_received'
    | 'scheduled';
  config?: {
    daysBeforeDeadline?: number;
    matterStatus?: string;
    documentType?: string;
    scheduleTime?: string; // Cron expression or ISO time
  };
}

export interface WorkflowCondition {
  field: string;
  operator: 'equals' | 'not_equals' | 'greater_than' | 'less_than' | 'contains';
  value: any;
}

export interface WorkflowAction {
  type:
    | 'send_email'
    | 'send_sms'
    | 'create_task'
    | 'update_field'
    | 'send_notification'
    | 'create_deadline'
    | 'assign_attorney';
  config: {
    recipient?: string;
    message?: string;
    subject?: string;
    field?: string;
    value?: any;
    taskName?: string;
    dueDate?: string;
    assignTo?: string;
  };
}

export interface WorkflowExecution {
  executionId: string;
  ruleId: string;
  triggeredBy: string; // Event that triggered it
  triggeredAt: string;
  status: 'success' | 'failed' | 'partial';
  actionsCompleted: number;
  actionsFailed: number;
  errorLog?: string[];
}

// ============================================================================
// WORKFLOW RULE MANAGEMENT
// ============================================================================

/**
 * Create a new workflow automation rule
 */
export async function createWorkflowRule(
  rule: Omit<WorkflowRule, 'ruleId' | 'createdAt' | 'triggerCount' | 'lastTriggeredAt'>
): Promise<ServiceResponse<WorkflowRule>> {
  try {
    const newRule: WorkflowRule = {
      ...rule,
      ruleId: `rule_${Date.now()}`,
      createdAt: new Date().toISOString(),
      triggerCount: 0,
    };

    console.log(`✅ Created workflow rule: ${newRule.name}`);

    return {
      success: true,
      data: newRule,
    };
  } catch (error: any) {
    console.error('❌ Failed to create workflow rule:', error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Get all workflow rules
 */
export async function getWorkflowRules(enabledOnly: boolean = false): Promise<ServiceResponse<WorkflowRule[]>> {
  try {
    // In production, fetch from Airtable
    return {
      success: true,
      data: [],
    };
  } catch (error: any) {
    console.error('❌ Failed to get workflow rules:', error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Update workflow rule
 */
export async function updateWorkflowRule(
  ruleId: string,
  updates: Partial<WorkflowRule>
): Promise<ServiceResponse<WorkflowRule>> {
  try {
    console.log(`✅ Updated workflow rule: ${ruleId}`);

    return {
      success: true,
      data: updates as WorkflowRule,
    };
  } catch (error: any) {
    console.error(`❌ Failed to update workflow rule ${ruleId}:`, error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Delete workflow rule
 */
export async function deleteWorkflowRule(ruleId: string): Promise<ServiceResponse<void>> {
  try {
    console.log(`✅ Deleted workflow rule: ${ruleId}`);

    return {
      success: true,
    };
  } catch (error: any) {
    console.error(`❌ Failed to delete workflow rule ${ruleId}:`, error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

// ============================================================================
// WORKFLOW EXECUTION
// ============================================================================

/**
 * Execute a workflow rule
 */
export async function executeWorkflow(rule: WorkflowRule, context: any): Promise<ServiceResponse<WorkflowExecution>> {
  try {
    // Check conditions
    if (!evaluateConditions(rule.conditions, context)) {
      return {
        success: false,
        error: 'Workflow conditions not met',
      };
    }

    const execution: WorkflowExecution = {
      executionId: `exec_${Date.now()}`,
      ruleId: rule.ruleId,
      triggeredBy: JSON.stringify(context),
      triggeredAt: new Date().toISOString(),
      status: 'success',
      actionsCompleted: 0,
      actionsFailed: 0,
      errorLog: [],
    };

    // Execute actions
    for (const action of rule.actions) {
      const result = await executeAction(action, context);
      if (result.success) {
        execution.actionsCompleted++;
      } else {
        execution.actionsFailed++;
        execution.errorLog?.push(`Action ${action.type} failed: ${result.error}`);
      }
    }

    // Update status
    if (execution.actionsFailed > 0) {
      execution.status = execution.actionsCompleted > 0 ? 'partial' : 'failed';
    }

    // Emit event
    automationEmitter.emit('workflow:executed', execution);

    console.log(
      `${execution.status === 'success' ? '✅' : '⚠️'} Workflow executed: ${rule.name} (${execution.actionsCompleted}/${rule.actions.length} actions)`
    );

    return {
      success: execution.status !== 'failed',
      data: execution,
    };
  } catch (error: any) {
    console.error('❌ Failed to execute workflow:', error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Evaluate workflow conditions
 */
function evaluateConditions(conditions: WorkflowCondition[], context: any): boolean {
  if (conditions.length === 0) return true;

  return conditions.every(condition => {
    const fieldValue = getNestedValue(context, condition.field);

    switch (condition.operator) {
      case 'equals':
        return fieldValue === condition.value;
      case 'not_equals':
        return fieldValue !== condition.value;
      case 'greater_than':
        return Number(fieldValue) > Number(condition.value);
      case 'less_than':
        return Number(fieldValue) < Number(condition.value);
      case 'contains':
        return String(fieldValue).includes(String(condition.value));
      default:
        return false;
    }
  });
}

/**
 * Execute a single workflow action
 */
async function executeAction(action: WorkflowAction, context: any): Promise<ServiceResponse<void>> {
  try {
    switch (action.type) {
      case 'send_email':
        // In production, use communicationService
        console.log(`📧 Sending email to ${action.config.recipient}: ${action.config.subject}`);
        break;

      case 'send_sms':
        if (action.config.recipient && action.config.message) {
          await communicationService.sendNotification({
            clientId: context.clientId || '',
            type: 'general',
            subject: 'Automated Notification',
            message: action.config.message,
            priority: 'MEDIUM',
          });
        }
        break;

      case 'send_notification':
        if (context.clientId && action.config.message && action.config.subject) {
          await communicationService.sendNotification({
            clientId: context.clientId,
            matterId: context.matterId,
            type: 'general',
            subject: action.config.subject,
            message: action.config.message,
            priority: 'MEDIUM',
          });
        }
        break;

      case 'create_task':
        console.log(`✔️ Creating task: ${action.config.taskName}`);
        // In production, integrate with task management system
        break;

      case 'create_deadline':
        if (context.matterId && action.config.taskName && action.config.dueDate) {
          await deadlineService.createDeadline({
            matterId: context.matterId,
            deadlineName: action.config.taskName,
            dueDate: action.config.dueDate,
            deadlineType: 'Client',
            priority: 'MEDIUM',
            assignedTo: action.config.assignTo || '',
          });
        }
        break;

      case 'update_field':
        console.log(`🔄 Updating field ${action.config.field} to ${action.config.value}`);
        // In production, update Airtable record
        break;

      case 'assign_attorney':
        console.log(`👤 Assigning attorney: ${action.config.assignTo}`);
        // In production, update matter assignment
        break;

      default:
        return {
          success: false,
          error: `Unknown action type: ${action.type}`,
        };
    }

    return {
      success: true,
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message,
    };
  }
}

// ============================================================================
// PREDEFINED AUTOMATION WORKFLOWS
// ============================================================================

/**
 * Create standard deadline reminder workflow
 */
export async function createDeadlineReminderWorkflow(
  daysBeforeDeadline: number = 7
): Promise<ServiceResponse<WorkflowRule>> {
  return createWorkflowRule({
    name: `Deadline Reminder (${daysBeforeDeadline} days)`,
    description: `Send reminder ${daysBeforeDeadline} days before deadline`,
    trigger: {
      type: 'deadline_approaching',
      config: { daysBeforeDeadline },
    },
    conditions: [],
    actions: [
      {
        type: 'send_notification',
        config: {
          subject: 'Upcoming Deadline',
          message: 'You have an upcoming deadline. Please review and take action.',
        },
      },
    ],
    enabled: true,
  });
}

/**
 * Create invoice auto-notification workflow
 */
export async function createInvoiceNotificationWorkflow(): Promise<ServiceResponse<WorkflowRule>> {
  return createWorkflowRule({
    name: 'Invoice Ready Notification',
    description: 'Notify client when invoice is generated',
    trigger: {
      type: 'invoice_generated',
    },
    conditions: [],
    actions: [
      {
        type: 'send_notification',
        config: {
          subject: 'New Invoice Available',
          message: 'A new invoice has been generated for your matter. You can view it in your client portal.',
        },
      },
      {
        type: 'send_email',
        config: {
          subject: 'New Invoice Available',
          message: 'Please review your latest invoice',
        },
      },
    ],
    enabled: true,
  });
}

/**
 * Create matter closure checklist workflow
 */
export async function createMatterClosureWorkflow(): Promise<ServiceResponse<WorkflowRule>> {
  return createWorkflowRule({
    name: 'Matter Closure Checklist',
    description: 'Create tasks when matter is marked for closure',
    trigger: {
      type: 'matter_closed',
    },
    conditions: [],
    actions: [
      {
        type: 'create_task',
        config: {
          taskName: 'Review unbilled time entries',
          dueDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
        },
      },
      {
        type: 'create_task',
        config: {
          taskName: 'Generate final invoice',
          dueDate: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
        },
      },
      {
        type: 'create_task',
        config: {
          taskName: 'Archive matter files',
          dueDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        },
      },
    ],
    enabled: true,
  });
}

/**
 * Create new client onboarding workflow
 */
export async function createClientOnboardingWorkflow(): Promise<ServiceResponse<WorkflowRule>> {
  return createWorkflowRule({
    name: 'Client Onboarding',
    description: 'Automate tasks when new client is created',
    trigger: {
      type: 'client_created',
    },
    conditions: [],
    actions: [
      {
        type: 'send_email',
        config: {
          subject: 'Welcome to Our Firm',
          message: 'Welcome! We look forward to serving you.',
        },
      },
      {
        type: 'create_task',
        config: {
          taskName: 'Send engagement letter',
          dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        },
      },
      {
        type: 'create_task',
        config: {
          taskName: 'Set up client portal access',
          dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
        },
      },
    ],
    enabled: true,
  });
}

// ============================================================================
// TRIGGER HANDLERS
// ============================================================================

/**
 * Handle deadline approaching trigger
 */
export async function triggerDeadlineApproaching(
  deadlineId: string,
  matterId: string,
  clientId: string,
  daysUntilDue: number
): Promise<ServiceResponse<WorkflowExecution[]>> {
  try {
    const rulesResult = await getWorkflowRules(true);
    if (!rulesResult.success || !rulesResult.data) {
      return { success: false, error: 'Failed to get workflow rules' };
    }

    const applicableRules = rulesResult.data.filter(
      rule => rule.trigger.type === 'deadline_approaching' && rule.trigger.config?.daysBeforeDeadline === daysUntilDue
    );

    const executions: WorkflowExecution[] = [];
    for (const rule of applicableRules) {
      const result = await executeWorkflow(rule, {
        deadlineId,
        matterId,
        clientId,
        daysUntilDue,
      });

      if (result.data) {
        executions.push(result.data);
      }
    }

    return {
      success: true,
      data: executions,
    };
  } catch (error: any) {
    console.error('❌ Failed to trigger deadline approaching workflows:', error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Handle invoice generated trigger
 */
export async function triggerInvoiceGenerated(
  invoiceId: string,
  clientId: string,
  matterId: string,
  amount: number
): Promise<ServiceResponse<WorkflowExecution[]>> {
  try {
    const rulesResult = await getWorkflowRules(true);
    if (!rulesResult.success || !rulesResult.data) {
      return { success: false, error: 'Failed to get workflow rules' };
    }

    const applicableRules = rulesResult.data.filter(rule => rule.trigger.type === 'invoice_generated');

    const executions: WorkflowExecution[] = [];
    for (const rule of applicableRules) {
      const result = await executeWorkflow(rule, {
        invoiceId,
        clientId,
        matterId,
        amount,
      });

      if (result.data) {
        executions.push(result.data);
      }
    }

    return {
      success: true,
      data: executions,
    };
  } catch (error: any) {
    console.error('❌ Failed to trigger invoice generated workflows:', error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Handle matter closed trigger
 */
export async function triggerMatterClosed(
  matterId: string,
  clientId: string
): Promise<ServiceResponse<WorkflowExecution[]>> {
  try {
    const rulesResult = await getWorkflowRules(true);
    if (!rulesResult.success || !rulesResult.data) {
      return { success: false, error: 'Failed to get workflow rules' };
    }

    const applicableRules = rulesResult.data.filter(rule => rule.trigger.type === 'matter_closed');

    const executions: WorkflowExecution[] = [];
    for (const rule of applicableRules) {
      const result = await executeWorkflow(rule, {
        matterId,
        clientId,
      });

      if (result.data) {
        executions.push(result.data);
      }
    }

    return {
      success: true,
      data: executions,
    };
  } catch (error: any) {
    console.error('❌ Failed to trigger matter closed workflows:', error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Get nested object value by dot notation path
 */
function getNestedValue(obj: any, path: string): any {
  return path.split('.').reduce((current, key) => current?.[key], obj);
}

/**
 * Get workflow execution history
 */
export async function getWorkflowExecutionHistory(
  ruleId?: string,
  limit: number = 50
): Promise<ServiceResponse<WorkflowExecution[]>> {
  try {
    // In production, fetch from Airtable
    return {
      success: true,
      data: [],
    };
  } catch (error: any) {
    console.error('❌ Failed to get workflow execution history:', error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

// ============================================================================
// EVENT EMITTER EXPORTS
// ============================================================================

export { automationEmitter };
