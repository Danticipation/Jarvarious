import automationService, {
  type Automation,
  type AutomationAction,
  type AutomationCondition,
  type AutomationExecution,
  type ExecutionLog
} from './automationService.js';
import emailService from '../communications/emailService.js';
import smsService from '../communications/smsService.js';
import templateService from '../communications/templateService.js';
import webhookService from './webhookService.js';

class WorkflowEngine {
  /**
   * Execute automation workflow
   */
  async executeAutomation(
    automationId: string,
    triggerData: Record<string, any> = {},
    triggeredBy: string = 'system'
  ): Promise<{ success: boolean; executionId?: string; error?: string }> {
    const startTime = Date.now();
    const logs: ExecutionLog[] = [];

    try {
      // Get automation
      const automation = await automationService.getAutomation(automationId);
      if (!automation) {
        return { success: false, error: 'Automation not found' };
      }

      if (!automation.isActive) {
        return { success: false, error: 'Automation is inactive' };
      }

      // Create execution record
      const execution: AutomationExecution = {
        automationId,
        automationName: automation.name,
        status: 'running',
        triggeredBy,
        triggerData,
        startedAt: new Date().toISOString(),
        actionsExecuted: 0,
        actionsSucceeded: 0,
        actionsFailed: 0
      };

      const executionId = await automationService.logExecution(execution);

      logs.push({
        timestamp: new Date().toISOString(),
        level: 'info',
        message: `Starting automation: ${automation.name}`,
        data: { automationId, triggeredBy }
      });

      // Check conditions
      if (automation.conditions && automation.conditions.length > 0) {
        const conditionsMet = this.evaluateConditions(automation.conditions, triggerData);
        if (!conditionsMet) {
          logs.push({
            timestamp: new Date().toISOString(),
            level: 'info',
            message: 'Conditions not met, skipping execution'
          });

          if (executionId) {
            await automationService.updateExecution(executionId, {
              status: 'completed',
              completedAt: new Date().toISOString(),
              executionTime: Date.now() - startTime,
              logs
            });
          }

          return { success: true, executionId: executionId || undefined };
        }
      }

      logs.push({
        timestamp: new Date().toISOString(),
        level: 'info',
        message: `Executing ${automation.actions.length} actions`
      });

      // Execute actions
      let actionsExecuted = 0;
      let actionsSucceeded = 0;
      let actionsFailed = 0;

      for (const action of automation.actions) {
        // Apply delay if specified
        if (action.delay && action.delay > 0) {
          await new Promise(resolve => setTimeout(resolve, action.delay));
        }

        actionsExecuted++;

        try {
          await this.executeAction(action, triggerData);
          actionsSucceeded++;

          logs.push({
            timestamp: new Date().toISOString(),
            level: 'info',
            message: `Action succeeded: ${action.type}`,
            data: { actionType: action.type }
          });

        } catch (error) {
          actionsFailed++;

          logs.push({
            timestamp: new Date().toISOString(),
            level: 'error',
            message: `Action failed: ${action.type}`,
            data: {
              actionType: action.type,
              error: error instanceof Error ? error.message : 'Unknown error'
            }
          });
        }
      }

      const executionTime = Date.now() - startTime;

      // Update execution record
      if (executionId) {
        await automationService.updateExecution(executionId, {
          status: actionsFailed === 0 ? 'completed' : 'failed',
          completedAt: new Date().toISOString(),
          executionTime,
          actionsExecuted,
          actionsSucceeded,
          actionsFailed,
          logs
        });
      }

      // Increment run count
      await automationService.incrementRunCount(automationId);

      logs.push({
        timestamp: new Date().toISOString(),
        level: 'info',
        message: 'Automation execution completed',
        data: { actionsExecuted, actionsSucceeded, actionsFailed, executionTime }
      });

      console.log(`Automation ${automationId} executed: ${actionsSucceeded}/${actionsExecuted} actions succeeded`);

      return {
        success: actionsFailed === 0,
        executionId: executionId || undefined,
        error: actionsFailed > 0 ? `${actionsFailed} actions failed` : undefined
      };

    } catch (error) {
      console.error('Error executing automation:', error);

      logs.push({
        timestamp: new Date().toISOString(),
        level: 'error',
        message: 'Automation execution failed',
        data: { error: error instanceof Error ? error.message : 'Unknown error' }
      });

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Automation execution failed'
      };
    }
  }

  /**
   * Evaluate conditions
   */
  private evaluateConditions(conditions: AutomationCondition[], data: Record<string, any>): boolean {
    if (!conditions || conditions.length === 0) return true;

    let result = true;

    for (let i = 0; i < conditions.length; i++) {
      const condition = conditions[i];
      const conditionMet = this.evaluateCondition(condition, data);

      if (i === 0) {
        result = conditionMet;
      } else {
        const logicOperator = conditions[i - 1].logicOperator || 'AND';
        if (logicOperator === 'AND') {
          result = result && conditionMet;
        } else {
          result = result || conditionMet;
        }
      }
    }

    return result;
  }

  /**
   * Evaluate single condition
   */
  private evaluateCondition(condition: AutomationCondition, data: Record<string, any>): boolean {
    const fieldValue = this.getNestedValue(data, condition.field);
    const compareValue = condition.value;

    switch (condition.operator) {
      case 'equals':
        return fieldValue === compareValue;
      case 'not_equals':
        return fieldValue !== compareValue;
      case 'contains':
        return String(fieldValue).includes(String(compareValue));
      case 'not_contains':
        return !String(fieldValue).includes(String(compareValue));
      case 'greater_than':
        return Number(fieldValue) > Number(compareValue);
      case 'less_than':
        return Number(fieldValue) < Number(compareValue);
      case 'starts_with':
        return String(fieldValue).startsWith(String(compareValue));
      case 'ends_with':
        return String(fieldValue).endsWith(String(compareValue));
      case 'is_empty':
        return !fieldValue || fieldValue === '' || (Array.isArray(fieldValue) && fieldValue.length === 0);
      case 'is_not_empty':
        return !!fieldValue && fieldValue !== '' && (!Array.isArray(fieldValue) || fieldValue.length > 0);
      default:
        return false;
    }
  }

  /**
   * Get nested value from object using dot notation
   */
  private getNestedValue(obj: any, path: string): any {
    return path.split('.').reduce((current, key) => current?.[key], obj);
  }

  /**
   * Execute single action
   */
  private async executeAction(action: AutomationAction, context: Record<string, any>): Promise<void> {
    switch (action.type) {
      case 'send_email':
        await this.executeSendEmail(action.config, context);
        break;

      case 'send_sms':
        await this.executeSendSMS(action.config, context);
        break;

      case 'send_webhook':
        await this.executeSendWebhook(action.config, context);
        break;

      case 'update_airtable':
        await this.executeUpdateAirtable(action.config, context);
        break;

      case 'create_lead':
        await this.executeCreateLead(action.config, context);
        break;

      case 'update_lead':
        await this.executeUpdateLead(action.config, context);
        break;

      case 'create_task':
        await this.executeCreateTask(action.config, context);
        break;

      case 'send_slack_message':
        await this.executeSendSlackMessage(action.config, context);
        break;

      case 'create_quote':
        await this.executeCreateQuote(action.config, context);
        break;

      case 'custom_code':
        await this.executeCustomCode(action.config, context);
        break;

      default:
        console.warn(`Unknown action type: ${action.type}`);
    }
  }

  /**
   * Execute send email action
   */
  private async executeSendEmail(config: Record<string, any>, context: Record<string, any>): Promise<void> {
    const { to, subject, html, text, templateId, templateData } = config;

    const processedTo = this.interpolateVariables(to, context);
    const processedSubject = this.interpolateVariables(subject, context);
    const processedHtml = this.interpolateVariables(html, context);
    const processedText = this.interpolateVariables(text, context);

    if (templateId) {
      // Use template
      const processedData = this.interpolateObject(templateData || {}, context);
      await emailService.sendTemplateEmail(processedTo, templateId, processedData);
    } else {
      // Direct email
      await emailService.sendEmail({
        to: processedTo,
        subject: processedSubject,
        html: processedHtml,
        text: processedText
      });
    }
  }

  /**
   * Execute send SMS action
   */
  private async executeSendSMS(config: Record<string, any>, context: Record<string, any>): Promise<void> {
    const { to, body } = config;

    const processedTo = this.interpolateVariables(to, context);
    const processedBody = this.interpolateVariables(body, context);

    await smsService.sendSMS({
      to: processedTo,
      body: processedBody
    });
  }

  /**
   * Execute send webhook action
   */
  private async executeSendWebhook(config: Record<string, any>, context: Record<string, any>): Promise<void> {
    const { webhookId, event, payload } = config;

    const processedPayload = this.interpolateObject(payload || {}, context);

    await webhookService.sendWebhook(webhookId, event, {
      ...processedPayload,
      _context: context
    });
  }

  /**
   * Execute update Airtable action (placeholder)
   */
  private async executeUpdateAirtable(config: Record<string, any>, context: Record<string, any>): Promise<void> {
    // TODO: Implement Airtable update logic
    console.log('Update Airtable action:', config);
  }

  /**
   * Execute create lead action (placeholder)
   */
  private async executeCreateLead(config: Record<string, any>, context: Record<string, any>): Promise<void> {
    // TODO: Implement create lead logic
    console.log('Create lead action:', config);
  }

  /**
   * Execute update lead action (placeholder)
   */
  private async executeUpdateLead(config: Record<string, any>, context: Record<string, any>): Promise<void> {
    // TODO: Implement update lead logic
    console.log('Update lead action:', config);
  }

  /**
   * Execute create task action (placeholder)
   */
  private async executeCreateTask(config: Record<string, any>, context: Record<string, any>): Promise<void> {
    // TODO: Implement create task logic
    console.log('Create task action:', config);
  }

  /**
   * Execute send Slack message action (placeholder)
   */
  private async executeSendSlackMessage(config: Record<string, any>, context: Record<string, any>): Promise<void> {
    // TODO: Implement Slack integration
    console.log('Send Slack message action:', config);
  }

  /**
   * Execute create quote action (placeholder)
   */
  private async executeCreateQuote(config: Record<string, any>, context: Record<string, any>): Promise<void> {
    // TODO: Implement create quote logic
    console.log('Create quote action:', config);
  }

  /**
   * Execute custom code action (placeholder)
   */
  private async executeCustomCode(config: Record<string, any>, context: Record<string, any>): Promise<void> {
    // TODO: Implement safe custom code execution
    console.log('Custom code action:', config);
  }

  /**
   * Interpolate variables in string
   */
  private interpolateVariables(value: any, context: Record<string, any>): any {
    if (typeof value !== 'string') return value;

    return value.replace(/{{(\w+(?:\.\w+)*)}}/g, (match, path) => {
      const val = this.getNestedValue(context, path);
      return val !== undefined ? String(val) : match;
    });
  }

  /**
   * Interpolate variables in object
   */
  private interpolateObject(obj: Record<string, any>, context: Record<string, any>): Record<string, any> {
    const result: Record<string, any> = {};

    for (const [key, value] of Object.entries(obj)) {
      if (typeof value === 'string') {
        result[key] = this.interpolateVariables(value, context);
      } else if (typeof value === 'object' && value !== null && !Array.isArray(value)) {
        result[key] = this.interpolateObject(value, context);
      } else {
        result[key] = value;
      }
    }

    return result;
  }
}

export default new WorkflowEngine();
