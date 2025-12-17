import {
  COMMAND_CENTER_BASE_ID,
  TABLE_NAMES,
  tableUrl,
  getAirtableApiKey
} from '../../../shared/airtableConfig.js';

export interface Automation {
  automationId?: string;
  name: string;
  description?: string;
  trigger: AutomationTrigger;
  conditions?: AutomationCondition[];
  actions: AutomationAction[];
  isActive?: boolean;
  priority?: number;
  createdAt?: string;
  updatedAt?: string;
  lastRunAt?: string;
  runCount?: number;
  metadata?: Record<string, any>;
}

export interface AutomationTrigger {
  type: TriggerType;
  config: Record<string, any>;
}

export type TriggerType =
  | 'webhook'
  | 'schedule'
  | 'event'
  | 'lead_created'
  | 'lead_updated'
  | 'call_completed'
  | 'email_received'
  | 'sms_received'
  | 'quote_accepted'
  | 'invoice_paid'
  | 'manual';

export interface AutomationCondition {
  field: string;
  operator: ConditionOperator;
  value: any;
  logicOperator?: 'AND' | 'OR';
}

export type ConditionOperator =
  | 'equals'
  | 'not_equals'
  | 'contains'
  | 'not_contains'
  | 'greater_than'
  | 'less_than'
  | 'starts_with'
  | 'ends_with'
  | 'is_empty'
  | 'is_not_empty';

export interface AutomationAction {
  type: ActionType;
  config: Record<string, any>;
  delay?: number; // Delay in milliseconds before executing
}

export type ActionType =
  | 'send_email'
  | 'send_sms'
  | 'create_lead'
  | 'update_lead'
  | 'create_task'
  | 'send_webhook'
  | 'update_airtable'
  | 'make_call'
  | 'send_slack_message'
  | 'create_quote'
  | 'custom_code';

export interface AutomationExecution {
  executionId?: string;
  automationId: string;
  automationName?: string;
  status: ExecutionStatus;
  triggeredBy?: string;
  triggerData?: Record<string, any>;
  startedAt?: string;
  completedAt?: string;
  executionTime?: number; // in milliseconds
  actionsExecuted?: number;
  actionsSucceeded?: number;
  actionsFailed?: number;
  errorMessage?: string;
  logs?: ExecutionLog[];
}

export type ExecutionStatus = 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';

export interface ExecutionLog {
  timestamp: string;
  level: 'info' | 'warning' | 'error';
  message: string;
  data?: Record<string, any>;
}

class AutomationService {
  private readonly AUTOMATIONS_TABLE = 'tblAutomations';
  private readonly EXECUTIONS_TABLE = 'tblAutomationExecutions';
  private automationCache: Map<string, Automation> = new Map();
  private cacheExpiry: number = 5 * 60 * 1000; // 5 minutes
  private lastCacheUpdate: number = 0;

  /**
   * Create new automation
   */
  async createAutomation(automation: Automation): Promise<{ success: boolean; automationId?: string; error?: string }> {
    const apiKey = getAirtableApiKey();
    if (!apiKey) {
      return { success: false, error: 'Airtable API key not configured' };
    }

    try {
      // Validate required fields
      if (!automation.name || !automation.trigger || !automation.actions || automation.actions.length === 0) {
        return { success: false, error: 'Missing required fields: name, trigger, actions' };
      }

      const response = await fetch(tableUrl(COMMAND_CENTER_BASE_ID, this.AUTOMATIONS_TABLE), {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          records: [{
            fields: {
              'Automation Name': automation.name,
              'Description': automation.description || '',
              'Trigger Type': automation.trigger.type,
              'Trigger Config': JSON.stringify(automation.trigger.config),
              'Conditions': automation.conditions ? JSON.stringify(automation.conditions) : '',
              'Actions': JSON.stringify(automation.actions),
              'Is Active': automation.isActive !== false,
              'Priority': automation.priority || 5,
              'Run Count': 0,
              'Metadata': automation.metadata ? JSON.stringify(automation.metadata) : '',
              'Created Date': new Date().toISOString()
            }
          }]
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        return { success: false, error: `Failed to create automation: ${errorText}` };
      }

      const result = await response.json();
      const automationId = result.records[0].id;

      // Clear cache
      this.clearCache();

      console.log(`Automation created successfully: ${automationId}`);
      return { success: true, automationId };

    } catch (error) {
      console.error('Error creating automation:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create automation'
      };
    }
  }

  /**
   * Get automation by ID
   */
  async getAutomation(automationId: string): Promise<Automation | null> {
    // Check cache first
    const cached = this.automationCache.get(automationId);
    if (cached && Date.now() - this.lastCacheUpdate < this.cacheExpiry) {
      return cached;
    }

    const apiKey = getAirtableApiKey();
    if (!apiKey) {
      console.warn('Airtable API key not configured');
      return null;
    }

    try {
      const response = await fetch(`${tableUrl(COMMAND_CENTER_BASE_ID, this.AUTOMATIONS_TABLE)}/${automationId}`, {
        headers: {
          'Authorization': `Bearer ${apiKey}`
        }
      });

      if (!response.ok) {
        console.error('Failed to fetch automation:', response.status);
        return null;
      }

      const result = await response.json();
      const automation = this.transformAirtableToAutomation(result);

      // Update cache
      this.automationCache.set(automationId, automation);
      this.lastCacheUpdate = Date.now();

      return automation;

    } catch (error) {
      console.error('Error fetching automation:', error);
      return null;
    }
  }

  /**
   * List automations
   */
  async listAutomations(filters?: {
    triggerType?: TriggerType;
    isActive?: boolean;
    limit?: number
  }): Promise<Automation[]> {
    const apiKey = getAirtableApiKey();
    if (!apiKey) {
      console.warn('Airtable API key not configured');
      return [];
    }

    try {
      let filterFormula = '';
      const conditions: string[] = [];

      if (filters?.triggerType) {
        conditions.push(`{Trigger Type} = '${filters.triggerType}'`);
      }
      if (filters?.isActive !== undefined) {
        conditions.push(`{Is Active} = ${filters.isActive ? '1' : '0'}`);
      }

      if (conditions.length > 0) {
        filterFormula = conditions.length === 1 ? conditions[0] : `AND(${conditions.join(', ')})`;
      }

      const url = new URL(tableUrl(COMMAND_CENTER_BASE_ID, this.AUTOMATIONS_TABLE));
      if (filterFormula) {
        url.searchParams.append('filterByFormula', filterFormula);
      }
      if (filters?.limit) {
        url.searchParams.append('maxRecords', filters.limit.toString());
      }
      url.searchParams.append('sort[0][field]', 'Priority');
      url.searchParams.append('sort[0][direction]', 'desc');

      const response = await fetch(url.toString(), {
        headers: {
          'Authorization': `Bearer ${apiKey}`
        }
      });

      if (!response.ok) {
        console.error('Failed to fetch automations:', response.status);
        return [];
      }

      const result = await response.json();
      return result.records.map((record: any) => this.transformAirtableToAutomation(record));

    } catch (error) {
      console.error('Error fetching automations:', error);
      return [];
    }
  }

  /**
   * Update automation
   */
  async updateAutomation(
    automationId: string,
    updates: Partial<Automation>
  ): Promise<{ success: boolean; error?: string }> {
    const apiKey = getAirtableApiKey();
    if (!apiKey) {
      return { success: false, error: 'Airtable API key not configured' };
    }

    try {
      const updateFields: any = {};

      if (updates.name) updateFields['Automation Name'] = updates.name;
      if (updates.description !== undefined) updateFields['Description'] = updates.description;
      if (updates.trigger) {
        updateFields['Trigger Type'] = updates.trigger.type;
        updateFields['Trigger Config'] = JSON.stringify(updates.trigger.config);
      }
      if (updates.conditions) updateFields['Conditions'] = JSON.stringify(updates.conditions);
      if (updates.actions) updateFields['Actions'] = JSON.stringify(updates.actions);
      if (updates.isActive !== undefined) updateFields['Is Active'] = updates.isActive;
      if (updates.priority !== undefined) updateFields['Priority'] = updates.priority;
      if (updates.metadata) updateFields['Metadata'] = JSON.stringify(updates.metadata);

      updateFields['Updated Date'] = new Date().toISOString();

      const response = await fetch(`${tableUrl(COMMAND_CENTER_BASE_ID, this.AUTOMATIONS_TABLE)}/${automationId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          fields: updateFields
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        return { success: false, error: `Failed to update automation: ${errorText}` };
      }

      // Clear cache
      this.automationCache.delete(automationId);

      console.log(`Automation updated successfully: ${automationId}`);
      return { success: true };

    } catch (error) {
      console.error('Error updating automation:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update automation'
      };
    }
  }

  /**
   * Delete automation
   */
  async deleteAutomation(automationId: string): Promise<{ success: boolean; error?: string }> {
    const apiKey = getAirtableApiKey();
    if (!apiKey) {
      return { success: false, error: 'Airtable API key not configured' };
    }

    try {
      const response = await fetch(`${tableUrl(COMMAND_CENTER_BASE_ID, this.AUTOMATIONS_TABLE)}/${automationId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${apiKey}`
        }
      });

      if (!response.ok) {
        return { success: false, error: 'Failed to delete automation' };
      }

      // Clear from cache
      this.automationCache.delete(automationId);

      console.log(`Automation deleted successfully: ${automationId}`);
      return { success: true };

    } catch (error) {
      console.error('Error deleting automation:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete automation'
      };
    }
  }

  /**
   * Toggle automation active status
   */
  async toggleAutomation(automationId: string, isActive: boolean): Promise<{ success: boolean; error?: string }> {
    return this.updateAutomation(automationId, { isActive });
  }

  /**
   * Get automation executions
   */
  async getExecutions(filters?: {
    automationId?: string;
    status?: ExecutionStatus;
    limit?: number
  }): Promise<AutomationExecution[]> {
    const apiKey = getAirtableApiKey();
    if (!apiKey) {
      console.warn('Airtable API key not configured');
      return [];
    }

    try {
      let filterFormula = '';
      const conditions: string[] = [];

      if (filters?.automationId) {
        conditions.push(`{Automation ID} = '${filters.automationId}'`);
      }
      if (filters?.status) {
        conditions.push(`{Status} = '${filters.status}'`);
      }

      if (conditions.length > 0) {
        filterFormula = conditions.length === 1 ? conditions[0] : `AND(${conditions.join(', ')})`;
      }

      const url = new URL(tableUrl(COMMAND_CENTER_BASE_ID, this.EXECUTIONS_TABLE));
      if (filterFormula) {
        url.searchParams.append('filterByFormula', filterFormula);
      }
      if (filters?.limit) {
        url.searchParams.append('maxRecords', filters.limit.toString());
      }
      url.searchParams.append('sort[0][field]', 'Started At');
      url.searchParams.append('sort[0][direction]', 'desc');

      const response = await fetch(url.toString(), {
        headers: {
          'Authorization': `Bearer ${apiKey}`
        }
      });

      if (!response.ok) {
        console.error('Failed to fetch executions:', response.status);
        return [];
      }

      const result = await response.json();
      return result.records.map((record: any) => this.transformAirtableToExecution(record));

    } catch (error) {
      console.error('Error fetching executions:', error);
      return [];
    }
  }

  /**
   * Log automation execution
   */
  async logExecution(execution: AutomationExecution): Promise<string | null> {
    const apiKey = getAirtableApiKey();
    if (!apiKey) {
      console.warn('Airtable API key not configured for execution logging');
      return null;
    }

    try {
      const response = await fetch(tableUrl(COMMAND_CENTER_BASE_ID, this.EXECUTIONS_TABLE), {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          records: [{
            fields: {
              'Automation ID': execution.automationId,
              'Automation Name': execution.automationName || '',
              'Status': execution.status,
              'Triggered By': execution.triggeredBy || 'system',
              'Trigger Data': execution.triggerData ? JSON.stringify(execution.triggerData) : '',
              'Started At': execution.startedAt || new Date().toISOString(),
              'Completed At': execution.completedAt || '',
              'Execution Time': execution.executionTime || 0,
              'Actions Executed': execution.actionsExecuted || 0,
              'Actions Succeeded': execution.actionsSucceeded || 0,
              'Actions Failed': execution.actionsFailed || 0,
              'Error Message': execution.errorMessage || '',
              'Logs': execution.logs ? JSON.stringify(execution.logs) : ''
            }
          }]
        })
      });

      if (response.ok) {
        const result = await response.json();
        return result.records[0].id;
      }
      return null;

    } catch (error) {
      console.error('Error logging execution:', error);
      return null;
    }
  }

  /**
   * Update execution status
   */
  async updateExecution(
    executionId: string,
    updates: Partial<AutomationExecution>
  ): Promise<boolean> {
    const apiKey = getAirtableApiKey();
    if (!apiKey) {
      console.warn('Airtable API key not configured');
      return false;
    }

    try {
      const updateFields: any = {};

      if (updates.status) updateFields['Status'] = updates.status;
      if (updates.completedAt) updateFields['Completed At'] = updates.completedAt;
      if (updates.executionTime !== undefined) updateFields['Execution Time'] = updates.executionTime;
      if (updates.actionsExecuted !== undefined) updateFields['Actions Executed'] = updates.actionsExecuted;
      if (updates.actionsSucceeded !== undefined) updateFields['Actions Succeeded'] = updates.actionsSucceeded;
      if (updates.actionsFailed !== undefined) updateFields['Actions Failed'] = updates.actionsFailed;
      if (updates.errorMessage) updateFields['Error Message'] = updates.errorMessage;
      if (updates.logs) updateFields['Logs'] = JSON.stringify(updates.logs);

      const response = await fetch(`${tableUrl(COMMAND_CENTER_BASE_ID, this.EXECUTIONS_TABLE)}/${executionId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          fields: updateFields
        })
      });

      return response.ok;

    } catch (error) {
      console.error('Error updating execution:', error);
      return false;
    }
  }

  /**
   * Increment automation run count
   */
  async incrementRunCount(automationId: string): Promise<void> {
    const automation = await this.getAutomation(automationId);
    if (!automation) return;

    const runCount = (automation.runCount || 0) + 1;
    await this.updateAutomation(automationId, {
      runCount,
      lastRunAt: new Date().toISOString()
    });
  }

  /**
   * Clear automation cache
   */
  clearCache(): void {
    this.automationCache.clear();
    this.lastCacheUpdate = 0;
  }

  /**
   * Transform Airtable record to Automation
   */
  private transformAirtableToAutomation(record: any): Automation {
    const fields = record.fields;
    return {
      automationId: record.id,
      name: fields['Automation Name'],
      description: fields['Description'] || undefined,
      trigger: {
        type: fields['Trigger Type'] as TriggerType,
        config: fields['Trigger Config'] ? JSON.parse(fields['Trigger Config']) : {}
      },
      conditions: fields['Conditions'] ? JSON.parse(fields['Conditions']) : undefined,
      actions: fields['Actions'] ? JSON.parse(fields['Actions']) : [],
      isActive: fields['Is Active'] !== false,
      priority: fields['Priority'] || 5,
      createdAt: fields['Created Date'],
      updatedAt: fields['Updated Date'],
      lastRunAt: fields['Last Run At'],
      runCount: fields['Run Count'] || 0,
      metadata: fields['Metadata'] ? JSON.parse(fields['Metadata']) : undefined
    };
  }

  /**
   * Transform Airtable record to AutomationExecution
   */
  private transformAirtableToExecution(record: any): AutomationExecution {
    const fields = record.fields;
    return {
      executionId: record.id,
      automationId: fields['Automation ID'],
      automationName: fields['Automation Name'],
      status: fields['Status'] as ExecutionStatus,
      triggeredBy: fields['Triggered By'],
      triggerData: fields['Trigger Data'] ? JSON.parse(fields['Trigger Data']) : undefined,
      startedAt: fields['Started At'],
      completedAt: fields['Completed At'],
      executionTime: fields['Execution Time'],
      actionsExecuted: fields['Actions Executed'],
      actionsSucceeded: fields['Actions Succeeded'],
      actionsFailed: fields['Actions Failed'],
      errorMessage: fields['Error Message'],
      logs: fields['Logs'] ? JSON.parse(fields['Logs']) : undefined
    };
  }
}

export default new AutomationService();
