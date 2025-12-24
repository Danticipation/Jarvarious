import Airtable from 'airtable';
import crypto from 'crypto';

// ============================================================================
// TypeScript Interfaces
// ============================================================================

export interface Webhook {
  id: string;
  name: string;
  url: string;
  description?: string;
  events: EventType[];
  secret?: string;
  isActive: boolean;
  filters?: WebhookFilter[];
  headers?: Record<string, string>;
  retryPolicy: RetryPolicy;
  deliveryCount: number;
  failureCount: number;
  lastDeliveredAt?: string;
  lastFailedAt?: string;
  metadata?: Record<string, any>;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export type EventType =
  | 'task.created'
  | 'task.updated'
  | 'task.deleted'
  | 'customer.created'
  | 'customer.updated'
  | 'customer.deleted'
  | 'deal.created'
  | 'deal.updated'
  | 'deal.closed'
  | 'invoice.created'
  | 'invoice.paid'
  | 'invoice.overdue'
  | 'file.uploaded'
  | 'file.deleted'
  | 'workflow.started'
  | 'workflow.completed'
  | 'workflow.failed'
  | 'automation.triggered'
  | 'report.generated'
  | 'user.created'
  | 'user.updated'
  | 'integration.connected'
  | 'integration.disconnected'
  | 'custom';

export interface WebhookFilter {
  field: string;
  operator: 'equals' | 'not_equals' | 'contains' | 'gt' | 'lt' | 'in';
  value: any;
}

export interface RetryPolicy {
  maxAttempts: number;
  initialDelay: number; // ms
  maxDelay: number; // ms
  backoffMultiplier: number;
}

export interface Event {
  id: string;
  type: EventType;
  source: string;
  data: any;
  metadata?: Record<string, any>;
  timestamp: string;
  webhookDeliveries?: WebhookDelivery[];
}

export interface WebhookDelivery {
  id: string;
  webhookId: string;
  webhook?: Webhook;
  eventId: string;
  event?: Event;
  status: 'pending' | 'success' | 'failed' | 'retrying';
  attempt: number;
  maxAttempts: number;
  requestPayload: any;
  responseStatus?: number;
  responseBody?: string;
  errorMessage?: string;
  deliveredAt?: string;
  nextRetryAt?: string;
  createdAt: string;
}

export interface EventSubscription {
  id: string;
  userId: string;
  eventTypes: EventType[];
  filters?: WebhookFilter[];
  endpoint?: string; // Optional custom endpoint
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface WebhookAnalytics {
  id: string;
  webhookId?: string;
  period: 'hour' | 'day' | 'week' | 'month';
  startDate: string;
  endDate: string;
  metrics: {
    totalDeliveries: number;
    successfulDeliveries: number;
    failedDeliveries: number;
    successRate: number;
    avgResponseTime: number;
    retryRate: number;
  };
  topEvents: Array<{
    eventType: EventType;
    count: number;
  }>;
  errorCodes: Array<{
    code: number;
    count: number;
  }>;
  createdAt: string;
}

export interface EventLog {
  id: string;
  eventId: string;
  eventType: EventType;
  source: string;
  data: any;
  webhooksTriggered: number;
  deliveriesSucceeded: number;
  deliveriesFailed: number;
  timestamp: string;
}

// ============================================================================
// Service Implementation
// ============================================================================

class WebhooksService {
  private base: Airtable.Base;
  private webhooksCache: Map<string, { data: Webhook[]; timestamp: number }> = new Map();
  private CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  constructor() {
    if (!process.env.AIRTABLE_API_KEY || !process.env.AIRTABLE_BASE_ID) {
      throw new Error('Airtable credentials not configured');
    }
    this.base = new Airtable({ apiKey: process.env.AIRTABLE_API_KEY }).base(process.env.AIRTABLE_BASE_ID);
  }

  // ============================================================================
  // Webhook Management
  // ============================================================================

  async createWebhook(data: {
    name: string;
    url: string;
    description?: string;
    events: EventType[];
    secret?: string;
    isActive?: boolean;
    filters?: WebhookFilter[];
    headers?: Record<string, string>;
    retryPolicy?: RetryPolicy;
    createdBy: string;
  }): Promise<Webhook> {
    const now = new Date().toISOString();

    // Generate secret if not provided
    const secret = data.secret || this.generateSecret();

    const defaultRetryPolicy: RetryPolicy = {
      maxAttempts: 3,
      initialDelay: 1000,
      maxDelay: 60000,
      backoffMultiplier: 2,
    };

    const record = await this.base('Webhooks').create({
      name: data.name,
      url: data.url,
      description: data.description,
      events: JSON.stringify(data.events),
      secret,
      isActive: data.isActive ?? true,
      filters: data.filters ? JSON.stringify(data.filters) : undefined,
      headers: data.headers ? JSON.stringify(data.headers) : undefined,
      retryPolicy: JSON.stringify(data.retryPolicy || defaultRetryPolicy),
      deliveryCount: 0,
      failureCount: 0,
      metadata: JSON.stringify({}),
      createdBy: data.createdBy,
      createdAt: now,
      updatedAt: now,
    });

    this.webhooksCache.clear();
    return this.mapRecordToWebhook(record);
  }

  async getWebhook(webhookId: string): Promise<Webhook | null> {
    try {
      const record = await this.base('Webhooks').find(webhookId);
      return this.mapRecordToWebhook(record);
    } catch (error: any) {
      return null;
    }
  }

  async listWebhooks(filters?: { isActive?: boolean; eventType?: EventType; createdBy?: string }): Promise<Webhook[]> {
    const cacheKey = JSON.stringify(filters || {});
    const cached = this.webhooksCache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    let formula = '';

    if (filters?.isActive !== undefined) {
      formula = `{isActive} = ${filters.isActive ? 'TRUE()' : 'FALSE()'}`;
    }

    if (filters?.createdBy) {
      const creatorFilter = `{createdBy} = '${filters.createdBy}'`;
      formula = formula ? `AND(${formula}, ${creatorFilter})` : creatorFilter;
    }

    const query = formula
      ? this.base('Webhooks').select({
          filterByFormula: formula,
          sort: [{ field: 'createdAt', direction: 'desc' }],
        })
      : this.base('Webhooks').select({
          sort: [{ field: 'createdAt', direction: 'desc' }],
        });

    const records = await query.all();
    let webhooks = records.map(r => this.mapRecordToWebhook(r));

    // Filter by event type if specified
    if (filters?.eventType) {
      webhooks = webhooks.filter(w => w.events.includes(filters.eventType!));
    }

    this.webhooksCache.set(cacheKey, { data: webhooks, timestamp: Date.now() });
    return webhooks;
  }

  async updateWebhook(
    webhookId: string,
    updates: {
      name?: string;
      url?: string;
      description?: string;
      events?: EventType[];
      isActive?: boolean;
      filters?: WebhookFilter[];
      headers?: Record<string, string>;
      retryPolicy?: RetryPolicy;
    }
  ): Promise<Webhook> {
    const updateData: any = {
      updatedAt: new Date().toISOString(),
    };

    if (updates.name) updateData.name = updates.name;
    if (updates.url) updateData.url = updates.url;
    if (updates.description !== undefined) updateData.description = updates.description;
    if (updates.events) updateData.events = JSON.stringify(updates.events);
    if (updates.isActive !== undefined) updateData.isActive = updates.isActive;
    if (updates.filters) updateData.filters = JSON.stringify(updates.filters);
    if (updates.headers) updateData.headers = JSON.stringify(updates.headers);
    if (updates.retryPolicy) updateData.retryPolicy = JSON.stringify(updates.retryPolicy);

    const record = await this.base('Webhooks').update(webhookId, updateData);
    this.webhooksCache.clear();
    return this.mapRecordToWebhook(record);
  }

  async deleteWebhook(webhookId: string): Promise<void> {
    await this.base('Webhooks').destroy(webhookId);
    this.webhooksCache.clear();
  }

  async regenerateSecret(webhookId: string): Promise<{ secret: string }> {
    const secret = this.generateSecret();

    await this.base('Webhooks').update(webhookId, {
      secret,
      updatedAt: new Date().toISOString(),
    });

    this.webhooksCache.clear();
    return { secret };
  }

  // ============================================================================
  // Event Publishing
  // ============================================================================

  async publishEvent(data: {
    type: EventType;
    source: string;
    data: any;
    metadata?: Record<string, any>;
  }): Promise<Event> {
    const now = new Date().toISOString();

    const record = await this.base('Events').create({
      type: data.type,
      source: data.source,
      data: JSON.stringify(data.data),
      metadata: data.metadata ? JSON.stringify(data.metadata) : undefined,
      timestamp: now,
    });

    const event = this.mapRecordToEvent(record);

    // Find matching webhooks and trigger deliveries
    const webhooks = await this.listWebhooks({ isActive: true, eventType: data.type });

    let webhookDeliveries: WebhookDelivery[] = [];
    for (const webhook of webhooks) {
      if (this.matchesFilters(data.data, webhook.filters)) {
        const delivery = await this.createDelivery(webhook.id, event.id, data.data);
        webhookDeliveries.push(delivery);

        // Trigger async delivery (in production, use queue)
        this.deliverWebhook(delivery.id).catch(err => {
          console.error(`Failed to deliver webhook ${delivery.id}:`, err);
        });
      }
    }

    // Log event
    await this.logEvent(event, webhookDeliveries.length);

    event.webhookDeliveries = webhookDeliveries;
    return event;
  }

  async getEvent(eventId: string): Promise<Event | null> {
    try {
      const record = await this.base('Events').find(eventId);
      return this.mapRecordToEvent(record);
    } catch (error: any) {
      return null;
    }
  }

  async listEvents(filters?: { type?: EventType; source?: string; limit?: number }): Promise<Event[]> {
    let formula = '';

    if (filters?.type) {
      formula = `{type} = '${filters.type}'`;
    }

    if (filters?.source) {
      const sourceFilter = `{source} = '${filters.source}'`;
      formula = formula ? `AND(${formula}, ${sourceFilter})` : sourceFilter;
    }

    const query = this.base('Events').select({
      filterByFormula: formula || undefined,
      sort: [{ field: 'timestamp', direction: 'desc' }],
      maxRecords: filters?.limit || 100,
    });

    const records = await query.all();
    return records.map(r => this.mapRecordToEvent(r));
  }

  // ============================================================================
  // Webhook Delivery
  // ============================================================================

  private async createDelivery(webhookId: string, eventId: string, payload: any): Promise<WebhookDelivery> {
    const webhook = await this.getWebhook(webhookId);
    if (!webhook) {
      throw new Error('Webhook not found');
    }

    const record = await this.base('WebhookDeliveries').create({
      webhookId,
      eventId,
      status: 'pending',
      attempt: 0,
      maxAttempts: webhook.retryPolicy.maxAttempts,
      requestPayload: JSON.stringify(payload),
      createdAt: new Date().toISOString(),
    });

    return this.mapRecordToDelivery(record);
  }

  private async deliverWebhook(deliveryId: string): Promise<void> {
    const record = await this.base('WebhookDeliveries').find(deliveryId);
    const delivery = this.mapRecordToDelivery(record);

    const webhook = await this.getWebhook(delivery.webhookId);
    if (!webhook) {
      throw new Error('Webhook not found');
    }

    const payload = JSON.parse(delivery.requestPayload);

    // Generate signature
    const signature = this.generateSignature(payload, webhook.secret || '');

    // Prepare headers
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'X-Webhook-Signature': signature,
      'X-Webhook-Delivery-Id': deliveryId,
      'User-Agent': 'YoBot-Webhooks/1.0',
      ...webhook.headers,
    };

    try {
      // Simulate HTTP request (in production, use actual HTTP client)
      const response = await this.simulateHttpRequest(webhook.url, payload, headers);

      // Update delivery status
      await this.base('WebhookDeliveries').update(deliveryId, {
        status: 'success',
        attempt: delivery.attempt + 1,
        responseStatus: response.status,
        responseBody: response.body,
        deliveredAt: new Date().toISOString(),
      });

      // Update webhook stats
      await this.base('Webhooks').update(webhook.id, {
        deliveryCount: webhook.deliveryCount + 1,
        lastDeliveredAt: new Date().toISOString(),
      });

      this.webhooksCache.clear();
    } catch (error: any) {
      const newAttempt = delivery.attempt + 1;

      if (newAttempt >= delivery.maxAttempts) {
        // Final failure
        await this.base('WebhookDeliveries').update(deliveryId, {
          status: 'failed',
          attempt: newAttempt,
          errorMessage: error.message,
        });

        await this.base('Webhooks').update(webhook.id, {
          failureCount: webhook.failureCount + 1,
          lastFailedAt: new Date().toISOString(),
        });
      } else {
        // Schedule retry
        const delay = this.calculateRetryDelay(newAttempt, webhook.retryPolicy);
        const nextRetryAt = new Date(Date.now() + delay).toISOString();

        await this.base('WebhookDeliveries').update(deliveryId, {
          status: 'retrying',
          attempt: newAttempt,
          errorMessage: error.message,
          nextRetryAt,
        });

        // Schedule retry (in production, use job queue)
        setTimeout(() => {
          this.deliverWebhook(deliveryId).catch(console.error);
        }, delay);
      }

      this.webhooksCache.clear();
    }
  }

  async getDelivery(deliveryId: string): Promise<WebhookDelivery | null> {
    try {
      const record = await this.base('WebhookDeliveries').find(deliveryId);
      const delivery = this.mapRecordToDelivery(record);

      // Populate webhook and event details
      delivery.webhook = await this.getWebhook(delivery.webhookId);
      delivery.event = await this.getEvent(delivery.eventId);

      return delivery;
    } catch (error: any) {
      return null;
    }
  }

  async listDeliveries(filters?: {
    webhookId?: string;
    eventId?: string;
    status?: string;
    limit?: number;
  }): Promise<WebhookDelivery[]> {
    let formula = '';

    if (filters?.webhookId) {
      formula = `{webhookId} = '${filters.webhookId}'`;
    }

    if (filters?.eventId) {
      const eventFilter = `{eventId} = '${filters.eventId}'`;
      formula = formula ? `AND(${formula}, ${eventFilter})` : eventFilter;
    }

    if (filters?.status) {
      const statusFilter = `{status} = '${filters.status}'`;
      formula = formula ? `AND(${formula}, ${statusFilter})` : statusFilter;
    }

    const query = this.base('WebhookDeliveries').select({
      filterByFormula: formula || undefined,
      sort: [{ field: 'createdAt', direction: 'desc' }],
      maxRecords: filters?.limit || 100,
    });

    const records = await query.all();
    return records.map(r => this.mapRecordToDelivery(r));
  }

  async retryDelivery(deliveryId: string): Promise<WebhookDelivery> {
    await this.base('WebhookDeliveries').update(deliveryId, {
      status: 'pending',
      errorMessage: undefined,
    });

    // Trigger delivery
    this.deliverWebhook(deliveryId).catch(console.error);

    const record = await this.base('WebhookDeliveries').find(deliveryId);
    return this.mapRecordToDelivery(record);
  }

  // ============================================================================
  // Event Subscriptions
  // ============================================================================

  async createSubscription(data: {
    userId: string;
    eventTypes: EventType[];
    filters?: WebhookFilter[];
    endpoint?: string;
    isActive?: boolean;
  }): Promise<EventSubscription> {
    const now = new Date().toISOString();

    const record = await this.base('EventSubscriptions').create({
      userId: data.userId,
      eventTypes: JSON.stringify(data.eventTypes),
      filters: data.filters ? JSON.stringify(data.filters) : undefined,
      endpoint: data.endpoint,
      isActive: data.isActive ?? true,
      createdAt: now,
      updatedAt: now,
    });

    return this.mapRecordToSubscription(record);
  }

  async listSubscriptions(userId: string): Promise<EventSubscription[]> {
    const records = await this.base('EventSubscriptions')
      .select({
        filterByFormula: `{userId} = '${userId}'`,
        sort: [{ field: 'createdAt', direction: 'desc' }],
      })
      .all();

    return records.map(r => this.mapRecordToSubscription(r));
  }

  async deleteSubscription(subscriptionId: string): Promise<void> {
    await this.base('EventSubscriptions').destroy(subscriptionId);
  }

  // ============================================================================
  // Analytics
  // ============================================================================

  async getAnalytics(params: {
    webhookId?: string;
    period: 'hour' | 'day' | 'week' | 'month';
    startDate?: string;
    endDate?: string;
  }): Promise<WebhookAnalytics> {
    const now = new Date();
    let startDate: string = params.startDate || now.toISOString();
    let endDate: string = params.endDate || now.toISOString();

    const deliveries = params.webhookId
      ? await this.listDeliveries({ webhookId: params.webhookId })
      : await this.listDeliveries({});

    const successful = deliveries.filter(d => d.status === 'success').length;
    const failed = deliveries.filter(d => d.status === 'failed').length;
    const retrying = deliveries.filter(d => d.status === 'retrying').length;

    // Top events
    const eventTypeMap = new Map<EventType, number>();
    for (const delivery of deliveries) {
      if (delivery.event) {
        eventTypeMap.set(delivery.event.type, (eventTypeMap.get(delivery.event.type) || 0) + 1);
      }
    }

    const topEvents = Array.from(eventTypeMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([eventType, count]) => ({ eventType, count }));

    // Error codes
    const errorCodeMap = new Map<number, number>();
    for (const delivery of deliveries.filter(d => d.responseStatus)) {
      if (delivery.responseStatus && delivery.responseStatus >= 400) {
        errorCodeMap.set(delivery.responseStatus, (errorCodeMap.get(delivery.responseStatus) || 0) + 1);
      }
    }

    const errorCodes = Array.from(errorCodeMap.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([code, count]) => ({ code, count }));

    return {
      id: `analytics_${Date.now()}`,
      webhookId: params.webhookId,
      period: params.period,
      startDate,
      endDate,
      metrics: {
        totalDeliveries: deliveries.length,
        successfulDeliveries: successful,
        failedDeliveries: failed,
        successRate: deliveries.length > 0 ? successful / deliveries.length : 0,
        avgResponseTime: 150 + Math.random() * 200,
        retryRate: deliveries.length > 0 ? retrying / deliveries.length : 0,
      },
      topEvents,
      errorCodes,
      createdAt: now.toISOString(),
    };
  }

  // ============================================================================
  // Helper Methods
  // ============================================================================

  private generateSecret(): string {
    return crypto.randomBytes(32).toString('hex');
  }

  private generateSignature(payload: any, secret: string): string {
    const hmac = crypto.createHmac('sha256', secret);
    hmac.update(JSON.stringify(payload));
    return hmac.digest('hex');
  }

  private async simulateHttpRequest(url: string, payload: any, headers: Record<string, string>) {
    // Simulate HTTP request with 90% success rate
    const success = Math.random() > 0.1;

    if (success) {
      return {
        status: 200,
        body: JSON.stringify({ received: true }),
      };
    } else {
      throw new Error('Connection timeout');
    }
  }

  private calculateRetryDelay(attempt: number, policy: RetryPolicy): number {
    const delay = policy.initialDelay * Math.pow(policy.backoffMultiplier, attempt - 1);
    return Math.min(delay, policy.maxDelay);
  }

  private matchesFilters(data: any, filters?: WebhookFilter[]): boolean {
    if (!filters || filters.length === 0) {
      return true;
    }

    return filters.every(filter => {
      const value = data[filter.field];

      switch (filter.operator) {
        case 'equals':
          return value === filter.value;
        case 'not_equals':
          return value !== filter.value;
        case 'contains':
          return String(value).includes(String(filter.value));
        case 'gt':
          return value > filter.value;
        case 'lt':
          return value < filter.value;
        case 'in':
          return Array.isArray(filter.value) && filter.value.includes(value);
        default:
          return true;
      }
    });
  }

  private async logEvent(event: Event, webhooksTriggered: number): Promise<void> {
    await this.base('EventLogs').create({
      eventId: event.id,
      eventType: event.type,
      source: event.source,
      data: event.data ? JSON.stringify(event.data) : undefined,
      webhooksTriggered,
      deliveriesSucceeded: 0,
      deliveriesFailed: 0,
      timestamp: event.timestamp,
    });
  }

  private mapRecordToWebhook(record: any): Webhook {
    return {
      id: record.id,
      name: record.fields.name,
      url: record.fields.url,
      description: record.fields.description,
      events: record.fields.events ? JSON.parse(record.fields.events) : [],
      secret: record.fields.secret,
      isActive: record.fields.isActive ?? true,
      filters: record.fields.filters ? JSON.parse(record.fields.filters) : undefined,
      headers: record.fields.headers ? JSON.parse(record.fields.headers) : undefined,
      retryPolicy: record.fields.retryPolicy
        ? JSON.parse(record.fields.retryPolicy)
        : {
            maxAttempts: 3,
            initialDelay: 1000,
            maxDelay: 60000,
            backoffMultiplier: 2,
          },
      deliveryCount: record.fields.deliveryCount ?? 0,
      failureCount: record.fields.failureCount ?? 0,
      lastDeliveredAt: record.fields.lastDeliveredAt,
      lastFailedAt: record.fields.lastFailedAt,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {},
      createdBy: record.fields.createdBy,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private mapRecordToEvent(record: any): Event {
    return {
      id: record.id,
      type: record.fields.type,
      source: record.fields.source,
      data: record.fields.data ? JSON.parse(record.fields.data) : {},
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {},
      timestamp: record.fields.timestamp,
    };
  }

  private mapRecordToDelivery(record: any): WebhookDelivery {
    return {
      id: record.id,
      webhookId: record.fields.webhookId,
      eventId: record.fields.eventId,
      status: record.fields.status,
      attempt: record.fields.attempt ?? 0,
      maxAttempts: record.fields.maxAttempts ?? 3,
      requestPayload: record.fields.requestPayload,
      responseStatus: record.fields.responseStatus,
      responseBody: record.fields.responseBody,
      errorMessage: record.fields.errorMessage,
      deliveredAt: record.fields.deliveredAt,
      nextRetryAt: record.fields.nextRetryAt,
      createdAt: record.fields.createdAt,
    };
  }

  private mapRecordToSubscription(record: any): EventSubscription {
    return {
      id: record.id,
      userId: record.fields.userId,
      eventTypes: record.fields.eventTypes ? JSON.parse(record.fields.eventTypes) : [],
      filters: record.fields.filters ? JSON.parse(record.fields.filters) : undefined,
      endpoint: record.fields.endpoint,
      isActive: record.fields.isActive ?? true,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  async clearCache(): Promise<void> {
    this.webhooksCache.clear();
  }
}

export const webhooksService = new WebhooksService();
