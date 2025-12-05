import {
  COMMAND_CENTER_BASE_ID,
  TABLE_NAMES,
  tableUrl,
  getAirtableApiKey
} from '../../../shared/airtableConfig.js';
import crypto from 'crypto';

export interface Webhook {
  webhookId?: string;
  name: string;
  url: string;
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  headers?: Record<string, string>;
  authentication?: WebhookAuth;
  events?: string[]; // Events that trigger this webhook
  isActive?: boolean;
  retryAttempts?: number;
  retryDelay?: number; // in milliseconds
  timeout?: number; // in milliseconds
  createdAt?: string;
  lastTriggeredAt?: string;
  totalCalls?: number;
  successfulCalls?: number;
  failedCalls?: number;
  metadata?: Record<string, any>;
}

export interface WebhookAuth {
  type: 'none' | 'bearer' | 'basic' | 'api_key' | 'hmac';
  credentials?: Record<string, any>;
}

export interface WebhookDelivery {
  deliveryId?: string;
  webhookId: string;
  webhookName?: string;
  event: string;
  payload: Record<string, any>;
  status: DeliveryStatus;
  httpStatusCode?: number;
  attempts?: number;
  requestHeaders?: Record<string, string>;
  responseBody?: string;
  errorMessage?: string;
  sentAt?: string;
  respondedAt?: string;
  duration?: number; // in milliseconds
}

export type DeliveryStatus = 'pending' | 'sent' | 'delivered' | 'failed' | 'retrying';

export interface IncomingWebhook {
  incomingId?: string;
  source: string; // e.g., 'stripe', 'twilio', 'custom'
  event: string;
  payload: Record<string, any>;
  headers?: Record<string, string>;
  signature?: string;
  isVerified?: boolean;
  receivedAt?: string;
  processedAt?: string;
  automationTriggered?: string[];
}

class WebhookService {
  private readonly WEBHOOKS_TABLE = 'tblWebhooks';
  private readonly DELIVERIES_TABLE = 'tblWebhookDeliveries';
  private readonly INCOMING_TABLE = 'tblIncomingWebhooks';

  /**
   * Create new webhook
   */
  async createWebhook(webhook: Webhook): Promise<{ success: boolean; webhookId?: string; error?: string }> {
    const apiKey = getAirtableApiKey();
    if (!apiKey) {
      return { success: false, error: 'Airtable API key not configured' };
    }

    try {
      // Validate required fields
      if (!webhook.name || !webhook.url || !webhook.method) {
        return { success: false, error: 'Missing required fields: name, url, method' };
      }

      const response = await fetch(tableUrl(COMMAND_CENTER_BASE_ID, this.WEBHOOKS_TABLE), {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          records: [{
            fields: {
              'Webhook Name': webhook.name,
              'URL': webhook.url,
              'Method': webhook.method,
              'Headers': webhook.headers ? JSON.stringify(webhook.headers) : '',
              'Authentication': webhook.authentication ? JSON.stringify(webhook.authentication) : '',
              'Events': webhook.events?.join(', ') || '',
              'Is Active': webhook.isActive !== false,
              'Retry Attempts': webhook.retryAttempts || 3,
              'Retry Delay': webhook.retryDelay || 5000,
              'Timeout': webhook.timeout || 30000,
              'Total Calls': 0,
              'Successful Calls': 0,
              'Failed Calls': 0,
              'Metadata': webhook.metadata ? JSON.stringify(webhook.metadata) : '',
              'Created Date': new Date().toISOString()
            }
          }]
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        return { success: false, error: `Failed to create webhook: ${errorText}` };
      }

      const result = await response.json();
      const webhookId = result.records[0].id;

      console.log(`Webhook created successfully: ${webhookId}`);
      return { success: true, webhookId };

    } catch (error) {
      console.error('Error creating webhook:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create webhook'
      };
    }
  }

  /**
   * Send webhook
   */
  async sendWebhook(
    webhookId: string,
    event: string,
    payload: Record<string, any>
  ): Promise<{ success: boolean; deliveryId?: string; error?: string }> {
    try {
      const webhook = await this.getWebhook(webhookId);
      if (!webhook) {
        return { success: false, error: 'Webhook not found' };
      }

      if (!webhook.isActive) {
        return { success: false, error: 'Webhook is inactive' };
      }

      // Log delivery attempt
      const delivery: WebhookDelivery = {
        webhookId,
        webhookName: webhook.name,
        event,
        payload,
        status: 'pending',
        attempts: 0,
        sentAt: new Date().toISOString()
      };

      const deliveryId = await this.logDelivery(delivery);

      // Send webhook request
      const result = await this.executeWebhookRequest(webhook, payload, 0);

      // Update delivery status
      if (deliveryId) {
        await this.updateDelivery(deliveryId, {
          status: result.success ? 'delivered' : 'failed',
          httpStatusCode: result.statusCode,
          responseBody: result.response,
          errorMessage: result.error,
          respondedAt: new Date().toISOString(),
          duration: result.duration,
          attempts: result.attempts
        });
      }

      // Update webhook stats
      await this.updateWebhookStats(webhookId, result.success);

      if (result.success) {
        console.log(`Webhook sent successfully: ${webhookId} for event: ${event}`);
        return { success: true, deliveryId: deliveryId || undefined };
      } else {
        console.error(`Webhook failed: ${webhookId} - ${result.error}`);
        return { success: false, error: result.error, deliveryId: deliveryId || undefined };
      }

    } catch (error) {
      console.error('Error sending webhook:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to send webhook'
      };
    }
  }

  /**
   * Execute webhook HTTP request with retries
   */
  private async executeWebhookRequest(
    webhook: Webhook,
    payload: Record<string, any>,
    attemptNumber: number
  ): Promise<{
    success: boolean;
    statusCode?: number;
    response?: string;
    error?: string;
    duration?: number;
    attempts: number
  }> {
    const startTime = Date.now();
    const maxAttempts = webhook.retryAttempts || 3;

    try {
      // Prepare headers
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'User-Agent': 'YoBot-Webhook/1.0',
        ...webhook.headers
      };

      // Add authentication
      if (webhook.authentication) {
        this.addAuthenticationHeaders(headers, webhook.authentication);
      }

      // Make HTTP request
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), webhook.timeout || 30000);

      const response = await fetch(webhook.url, {
        method: webhook.method,
        headers,
        body: webhook.method !== 'GET' ? JSON.stringify(payload) : undefined,
        signal: controller.signal
      });

      clearTimeout(timeout);

      const duration = Date.now() - startTime;
      const responseBody = await response.text();

      if (response.ok) {
        return {
          success: true,
          statusCode: response.status,
          response: responseBody,
          duration,
          attempts: attemptNumber + 1
        };
      } else {
        // Retry on failure if attempts remain
        if (attemptNumber < maxAttempts - 1) {
          await new Promise(resolve => setTimeout(resolve, webhook.retryDelay || 5000));
          return this.executeWebhookRequest(webhook, payload, attemptNumber + 1);
        }

        return {
          success: false,
          statusCode: response.status,
          response: responseBody,
          error: `HTTP ${response.status}: ${response.statusText}`,
          duration,
          attempts: attemptNumber + 1
        };
      }

    } catch (error) {
      const duration = Date.now() - startTime;
      const errorMessage = error instanceof Error ? error.message : 'Request failed';

      // Retry on error if attempts remain
      if (attemptNumber < maxAttempts - 1) {
        await new Promise(resolve => setTimeout(resolve, webhook.retryDelay || 5000));
        return this.executeWebhookRequest(webhook, payload, attemptNumber + 1);
      }

      return {
        success: false,
        error: errorMessage,
        duration,
        attempts: attemptNumber + 1
      };
    }
  }

  /**
   * Add authentication headers
   */
  private addAuthenticationHeaders(headers: Record<string, string>, auth: WebhookAuth): void {
    switch (auth.type) {
      case 'bearer':
        if (auth.credentials?.token) {
          headers['Authorization'] = `Bearer ${auth.credentials.token}`;
        }
        break;
      case 'basic':
        if (auth.credentials?.username && auth.credentials?.password) {
          const encoded = Buffer.from(`${auth.credentials.username}:${auth.credentials.password}`).toString('base64');
          headers['Authorization'] = `Basic ${encoded}`;
        }
        break;
      case 'api_key':
        if (auth.credentials?.headerName && auth.credentials?.key) {
          headers[auth.credentials.headerName] = auth.credentials.key;
        }
        break;
    }
  }

  /**
   * Process incoming webhook
   */
  async processIncomingWebhook(
    source: string,
    event: string,
    payload: Record<string, any>,
    headers?: Record<string, string>,
    signature?: string
  ): Promise<{ success: boolean; incomingId?: string; automationsTriggered?: string[]; error?: string }> {
    try {
      // Verify webhook signature if provided
      const isVerified = signature ? await this.verifySignature(source, payload, signature, headers) : true;

      // Log incoming webhook
      const incoming: IncomingWebhook = {
        source,
        event,
        payload,
        headers,
        signature,
        isVerified,
        receivedAt: new Date().toISOString()
      };

      const incomingId = await this.logIncomingWebhook(incoming);

      // TODO: Trigger automations based on webhook event
      const automationsTriggered: string[] = [];

      // Update processed time
      if (incomingId) {
        await this.updateIncomingWebhook(incomingId, {
          processedAt: new Date().toISOString(),
          automationTriggered: automationsTriggered
        });
      }

      console.log(`Incoming webhook processed: ${source} - ${event}`);
      return {
        success: true,
        incomingId: incomingId || undefined,
        automationsTriggered
      };

    } catch (error) {
      console.error('Error processing incoming webhook:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to process webhook'
      };
    }
  }

  /**
   * Verify webhook signature (for Stripe, Twilio, etc.)
   */
  private async verifySignature(
    source: string,
    payload: Record<string, any>,
    signature: string,
    headers?: Record<string, string>
  ): Promise<boolean> {
    try {
      switch (source.toLowerCase()) {
        case 'stripe':
          return this.verifyStripeSignature(payload, signature, headers);
        case 'twilio':
          return this.verifyTwilioSignature(payload, signature, headers);
        default:
          // Generic HMAC verification
          return this.verifyHMACSignature(payload, signature);
      }
    } catch (error) {
      console.error('Signature verification failed:', error);
      return false;
    }
  }

  /**
   * Verify Stripe webhook signature
   */
  private verifyStripeSignature(payload: any, signature: string, headers?: Record<string, string>): boolean {
    const secret = process.env.STRIPE_WEBHOOK_SECRET;
    if (!secret) return false;

    // Stripe signature verification logic would go here
    // This is a placeholder
    return true;
  }

  /**
   * Verify Twilio webhook signature
   */
  private verifyTwilioSignature(payload: any, signature: string, headers?: Record<string, string>): boolean {
    const authToken = process.env.TWILIO_AUTH_TOKEN;
    if (!authToken) return false;

    // Twilio signature verification logic would go here
    // This is a placeholder
    return true;
  }

  /**
   * Verify HMAC signature
   */
  private verifyHMACSignature(payload: any, signature: string): boolean {
    const secret = process.env.WEBHOOK_SECRET;
    if (!secret) return false;

    const payloadString = JSON.stringify(payload);
    const hmac = crypto.createHmac('sha256', secret);
    hmac.update(payloadString);
    const calculatedSignature = hmac.digest('hex');

    return signature === calculatedSignature;
  }

  /**
   * Get webhook by ID
   */
  async getWebhook(webhookId: string): Promise<Webhook | null> {
    const apiKey = getAirtableApiKey();
    if (!apiKey) {
      console.warn('Airtable API key not configured');
      return null;
    }

    try {
      const response = await fetch(`${tableUrl(COMMAND_CENTER_BASE_ID, this.WEBHOOKS_TABLE)}/${webhookId}`, {
        headers: {
          'Authorization': `Bearer ${apiKey}`
        }
      });

      if (!response.ok) {
        console.error('Failed to fetch webhook:', response.status);
        return null;
      }

      const result = await response.json();
      return this.transformAirtableToWebhook(result);

    } catch (error) {
      console.error('Error fetching webhook:', error);
      return null;
    }
  }

  /**
   * List webhooks
   */
  async listWebhooks(filters?: { event?: string; isActive?: boolean; limit?: number }): Promise<Webhook[]> {
    const apiKey = getAirtableApiKey();
    if (!apiKey) {
      console.warn('Airtable API key not configured');
      return [];
    }

    try {
      let filterFormula = '';
      const conditions: string[] = [];

      if (filters?.event) {
        conditions.push(`FIND('${filters.event}', {Events})`);
      }
      if (filters?.isActive !== undefined) {
        conditions.push(`{Is Active} = ${filters.isActive ? '1' : '0'}`);
      }

      if (conditions.length > 0) {
        filterFormula = conditions.length === 1 ? conditions[0] : `AND(${conditions.join(', ')})`;
      }

      const url = new URL(tableUrl(COMMAND_CENTER_BASE_ID, this.WEBHOOKS_TABLE));
      if (filterFormula) {
        url.searchParams.append('filterByFormula', filterFormula);
      }
      if (filters?.limit) {
        url.searchParams.append('maxRecords', filters.limit.toString());
      }

      const response = await fetch(url.toString(), {
        headers: {
          'Authorization': `Bearer ${apiKey}`
        }
      });

      if (!response.ok) {
        console.error('Failed to fetch webhooks:', response.status);
        return [];
      }

      const result = await response.json();
      return result.records.map((record: any) => this.transformAirtableToWebhook(record));

    } catch (error) {
      console.error('Error fetching webhooks:', error);
      return [];
    }
  }

  /**
   * Update webhook stats
   */
  private async updateWebhookStats(webhookId: string, success: boolean): Promise<void> {
    const webhook = await this.getWebhook(webhookId);
    if (!webhook) return;

    const apiKey = getAirtableApiKey();
    if (!apiKey) return;

    try {
      await fetch(`${tableUrl(COMMAND_CENTER_BASE_ID, this.WEBHOOKS_TABLE)}/${webhookId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          fields: {
            'Total Calls': (webhook.totalCalls || 0) + 1,
            'Successful Calls': (webhook.successfulCalls || 0) + (success ? 1 : 0),
            'Failed Calls': (webhook.failedCalls || 0) + (success ? 0 : 1),
            'Last Triggered At': new Date().toISOString()
          }
        })
      });
    } catch (error) {
      console.error('Error updating webhook stats:', error);
    }
  }

  /**
   * Log webhook delivery
   */
  private async logDelivery(delivery: WebhookDelivery): Promise<string | null> {
    const apiKey = getAirtableApiKey();
    if (!apiKey) {
      console.warn('Airtable API key not configured');
      return null;
    }

    try {
      const response = await fetch(tableUrl(COMMAND_CENTER_BASE_ID, this.DELIVERIES_TABLE), {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          records: [{
            fields: {
              'Webhook ID': delivery.webhookId,
              'Webhook Name': delivery.webhookName || '',
              'Event': delivery.event,
              'Payload': JSON.stringify(delivery.payload),
              'Status': delivery.status,
              'HTTP Status Code': delivery.httpStatusCode || 0,
              'Attempts': delivery.attempts || 0,
              'Response Body': delivery.responseBody || '',
              'Error Message': delivery.errorMessage || '',
              'Sent At': delivery.sentAt || new Date().toISOString()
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
      console.error('Error logging delivery:', error);
      return null;
    }
  }

  /**
   * Update delivery status
   */
  private async updateDelivery(deliveryId: string, updates: Partial<WebhookDelivery>): Promise<boolean> {
    const apiKey = getAirtableApiKey();
    if (!apiKey) return false;

    try {
      const updateFields: any = {};

      if (updates.status) updateFields['Status'] = updates.status;
      if (updates.httpStatusCode !== undefined) updateFields['HTTP Status Code'] = updates.httpStatusCode;
      if (updates.attempts !== undefined) updateFields['Attempts'] = updates.attempts;
      if (updates.responseBody) updateFields['Response Body'] = updates.responseBody;
      if (updates.errorMessage) updateFields['Error Message'] = updates.errorMessage;
      if (updates.respondedAt) updateFields['Responded At'] = updates.respondedAt;
      if (updates.duration !== undefined) updateFields['Duration'] = updates.duration;

      const response = await fetch(`${tableUrl(COMMAND_CENTER_BASE_ID, this.DELIVERIES_TABLE)}/${deliveryId}`, {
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
      console.error('Error updating delivery:', error);
      return false;
    }
  }

  /**
   * Log incoming webhook
   */
  private async logIncomingWebhook(incoming: IncomingWebhook): Promise<string | null> {
    const apiKey = getAirtableApiKey();
    if (!apiKey) {
      console.warn('Airtable API key not configured');
      return null;
    }

    try {
      const response = await fetch(tableUrl(COMMAND_CENTER_BASE_ID, this.INCOMING_TABLE), {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          records: [{
            fields: {
              'Source': incoming.source,
              'Event': incoming.event,
              'Payload': JSON.stringify(incoming.payload),
              'Headers': incoming.headers ? JSON.stringify(incoming.headers) : '',
              'Signature': incoming.signature || '',
              'Is Verified': incoming.isVerified !== false,
              'Received At': incoming.receivedAt || new Date().toISOString()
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
      console.error('Error logging incoming webhook:', error);
      return null;
    }
  }

  /**
   * Update incoming webhook
   */
  private async updateIncomingWebhook(incomingId: string, updates: Partial<IncomingWebhook>): Promise<boolean> {
    const apiKey = getAirtableApiKey();
    if (!apiKey) return false;

    try {
      const updateFields: any = {};

      if (updates.processedAt) updateFields['Processed At'] = updates.processedAt;
      if (updates.automationTriggered) updateFields['Automations Triggered'] = updates.automationTriggered.join(', ');

      const response = await fetch(`${tableUrl(COMMAND_CENTER_BASE_ID, this.INCOMING_TABLE)}/${incomingId}`, {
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
      console.error('Error updating incoming webhook:', error);
      return false;
    }
  }

  /**
   * Transform Airtable record to Webhook
   */
  private transformAirtableToWebhook(record: any): Webhook {
    const fields = record.fields;
    return {
      webhookId: record.id,
      name: fields['Webhook Name'],
      url: fields['URL'],
      method: fields['Method'] as 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
      headers: fields['Headers'] ? JSON.parse(fields['Headers']) : undefined,
      authentication: fields['Authentication'] ? JSON.parse(fields['Authentication']) : undefined,
      events: fields['Events'] ? fields['Events'].split(', ').map((e: string) => e.trim()) : undefined,
      isActive: fields['Is Active'] !== false,
      retryAttempts: fields['Retry Attempts'] || 3,
      retryDelay: fields['Retry Delay'] || 5000,
      timeout: fields['Timeout'] || 30000,
      createdAt: fields['Created Date'],
      lastTriggeredAt: fields['Last Triggered At'],
      totalCalls: fields['Total Calls'] || 0,
      successfulCalls: fields['Successful Calls'] || 0,
      failedCalls: fields['Failed Calls'] || 0,
      metadata: fields['Metadata'] ? JSON.parse(fields['Metadata']) : undefined
    };
  }
}

export default new WebhookService();
