import Airtable from "airtable";

// ============================================================================
// TypeScript Interfaces
// ============================================================================

export interface Integration {
  id: string;
  userId: string;
  provider: IntegrationProvider;
  status: IntegrationStatus;
  displayName: string;
  config: IntegrationConfig;
  credentials: IntegrationCredentials;
  capabilities: string[]; // e.g., ['calendar', 'contacts', 'email']
  webhookUrl?: string;
  webhookSecret?: string;
  syncEnabled: boolean;
  lastSyncAt?: string;
  syncFrequency?: number; // minutes
  errorCount: number;
  lastError?: string;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export type IntegrationProvider =
  | 'google'
  | 'microsoft'
  | 'slack'
  | 'zoom'
  | 'salesforce'
  | 'hubspot'
  | 'zapier'
  | 'github'
  | 'jira'
  | 'asana'
  | 'trello'
  | 'notion'
  | 'dropbox'
  | 'box'
  | 'stripe'
  | 'quickbooks'
  | 'mailchimp'
  | 'sendgrid'
  | 'twilio'
  | 'calendly'
  | 'custom';

export type IntegrationStatus =
  | 'active'
  | 'inactive'
  | 'error'
  | 'pending_auth'
  | 'expired'
  | 'revoked';

export interface IntegrationConfig {
  apiVersion?: string;
  baseUrl?: string;
  scopes?: string[];
  customSettings?: Record<string, any>;
}

export interface IntegrationCredentials {
  type: 'oauth2' | 'api_key' | 'basic_auth' | 'custom';
  accessToken?: string;
  refreshToken?: string;
  tokenExpiresAt?: string;
  apiKey?: string;
  apiSecret?: string;
  username?: string;
  password?: string;
  customAuth?: Record<string, any>;
}

export interface WebhookEvent {
  id: string;
  integrationId: string;
  provider: IntegrationProvider;
  eventType: string;
  payload: any;
  headers: Record<string, string>;
  verified: boolean;
  processed: boolean;
  processedAt?: string;
  error?: string;
  retryCount: number;
  createdAt: string;
}

export interface SyncLog {
  id: string;
  integrationId: string;
  syncType: 'full' | 'incremental' | 'manual';
  status: 'running' | 'completed' | 'failed';
  recordsSynced: number;
  recordsFailed: number;
  startedAt: string;
  completedAt?: string;
  error?: string;
  details?: Record<string, any>;
}

export interface IntegrationTemplate {
  provider: IntegrationProvider;
  name: string;
  description: string;
  category: string;
  logoUrl: string;
  authType: 'oauth2' | 'api_key' | 'basic_auth';
  capabilities: string[];
  requiredScopes?: string[];
  setupInstructions: string;
  documentationUrl: string;
  pricing?: string;
}

export interface OAuthState {
  id: string;
  userId: string;
  provider: IntegrationProvider;
  state: string;
  codeVerifier?: string; // for PKCE
  redirectUri: string;
  scopes: string[];
  expiresAt: string;
  metadata?: Record<string, any>;
}

export interface ApiUsageStats {
  integrationId: string;
  provider: IntegrationProvider;
  totalRequests: number;
  successfulRequests: number;
  failedRequests: number;
  averageResponseTime: number;
  rateLimitHits: number;
  lastRequestAt?: string;
  periodStart: string;
  periodEnd: string;
}

export interface ConnectionTest {
  integrationId: string;
  success: boolean;
  latency: number; // milliseconds
  error?: string;
  testedAt: string;
  capabilities: Array<{ name: string; available: boolean; error?: string }>;
}

// ============================================================================
// Service Implementation
// ============================================================================

class IntegrationsService {
  private base: Airtable.Base;
  private integrationsCache: Map<string, { data: Integration[]; timestamp: number }> = new Map();
  private webhookEventsCache: Map<string, { data: WebhookEvent[]; timestamp: number }> = new Map();
  private CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  private INTEGRATION_TEMPLATES: IntegrationTemplate[] = [
    {
      provider: 'google',
      name: 'Google Workspace',
      description: 'Connect Google Calendar, Gmail, Drive, and Contacts',
      category: 'Productivity',
      logoUrl: 'https://www.google.com/favicon.ico',
      authType: 'oauth2',
      capabilities: ['calendar', 'email', 'contacts', 'drive'],
      requiredScopes: [
        'https://www.googleapis.com/auth/calendar',
        'https://www.googleapis.com/auth/gmail.readonly',
        'https://www.googleapis.com/auth/contacts.readonly',
        'https://www.googleapis.com/auth/drive.readonly'
      ],
      setupInstructions: 'Create OAuth 2.0 credentials in Google Cloud Console',
      documentationUrl: 'https://developers.google.com/workspace',
      pricing: 'Free'
    },
    {
      provider: 'microsoft',
      name: 'Microsoft 365',
      description: 'Connect Outlook, Teams, OneDrive, and SharePoint',
      category: 'Productivity',
      logoUrl: 'https://www.microsoft.com/favicon.ico',
      authType: 'oauth2',
      capabilities: ['calendar', 'email', 'contacts', 'drive', 'teams'],
      requiredScopes: [
        'Calendars.ReadWrite',
        'Mail.Read',
        'Contacts.Read',
        'Files.ReadWrite.All',
        'Chat.Read'
      ],
      setupInstructions: 'Register app in Azure AD Portal',
      documentationUrl: 'https://docs.microsoft.com/en-us/graph/',
      pricing: 'Free'
    },
    {
      provider: 'slack',
      name: 'Slack',
      description: 'Send messages, create channels, and manage team communications',
      category: 'Communication',
      logoUrl: 'https://slack.com/favicon.ico',
      authType: 'oauth2',
      capabilities: ['messaging', 'channels', 'users', 'files'],
      requiredScopes: ['chat:write', 'channels:read', 'users:read', 'files:write'],
      setupInstructions: 'Create Slack app at api.slack.com/apps',
      documentationUrl: 'https://api.slack.com/',
      pricing: 'Free'
    },
    {
      provider: 'zoom',
      name: 'Zoom',
      description: 'Schedule and manage video meetings',
      category: 'Communication',
      logoUrl: 'https://zoom.us/favicon.ico',
      authType: 'oauth2',
      capabilities: ['meetings', 'webinars', 'recordings'],
      requiredScopes: ['meeting:write', 'meeting:read', 'recording:read'],
      setupInstructions: 'Create OAuth app in Zoom Marketplace',
      documentationUrl: 'https://marketplace.zoom.us/docs/api-reference/',
      pricing: 'Free'
    },
    {
      provider: 'salesforce',
      name: 'Salesforce',
      description: 'Sync CRM data, leads, and opportunities',
      category: 'CRM',
      logoUrl: 'https://www.salesforce.com/favicon.ico',
      authType: 'oauth2',
      capabilities: ['crm', 'contacts', 'leads', 'opportunities', 'accounts'],
      requiredScopes: ['api', 'refresh_token', 'offline_access'],
      setupInstructions: 'Create Connected App in Salesforce Setup',
      documentationUrl: 'https://developer.salesforce.com/',
      pricing: 'Requires Salesforce license'
    },
    {
      provider: 'hubspot',
      name: 'HubSpot',
      description: 'Manage contacts, deals, and marketing automation',
      category: 'CRM',
      logoUrl: 'https://www.hubspot.com/favicon.ico',
      authType: 'oauth2',
      capabilities: ['crm', 'contacts', 'deals', 'marketing', 'analytics'],
      requiredScopes: ['crm.objects.contacts.read', 'crm.objects.deals.read'],
      setupInstructions: 'Create app in HubSpot Developer Portal',
      documentationUrl: 'https://developers.hubspot.com/',
      pricing: 'Free tier available'
    },
    {
      provider: 'github',
      name: 'GitHub',
      description: 'Access repositories, issues, and pull requests',
      category: 'Development',
      logoUrl: 'https://github.com/favicon.ico',
      authType: 'oauth2',
      capabilities: ['repos', 'issues', 'pull_requests', 'actions'],
      requiredScopes: ['repo', 'read:user', 'read:org'],
      setupInstructions: 'Create OAuth app in GitHub Settings',
      documentationUrl: 'https://docs.github.com/en/rest',
      pricing: 'Free'
    },
    {
      provider: 'stripe',
      name: 'Stripe',
      description: 'Process payments and manage subscriptions',
      category: 'Finance',
      logoUrl: 'https://stripe.com/favicon.ico',
      authType: 'api_key',
      capabilities: ['payments', 'subscriptions', 'invoices', 'customers'],
      setupInstructions: 'Get API keys from Stripe Dashboard',
      documentationUrl: 'https://stripe.com/docs/api',
      pricing: 'Transaction fees apply'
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
  // Integration Management
  // ============================================================================

  async createIntegration(data: {
    userId: string;
    provider: IntegrationProvider;
    displayName: string;
    config?: IntegrationConfig;
    credentials?: IntegrationCredentials;
    capabilities?: string[];
    syncEnabled?: boolean;
    syncFrequency?: number;
    metadata?: Record<string, any>;
  }): Promise<Integration> {
    const now = new Date().toISOString();
    const record = await this.base("Integrations").create({
      userId: data.userId,
      provider: data.provider,
      status: data.credentials ? 'active' : 'pending_auth',
      displayName: data.displayName,
      config: JSON.stringify(data.config || {}),
      credentials: JSON.stringify(data.credentials || {}),
      capabilities: JSON.stringify(data.capabilities || []),
      syncEnabled: data.syncEnabled ?? false,
      syncFrequency: data.syncFrequency,
      errorCount: 0,
      metadata: JSON.stringify(data.metadata || {}),
      createdAt: now,
      updatedAt: now
    });

    this.invalidateCache('integrations');
    return this.mapRecordToIntegration(record);
  }

  async getIntegration(integrationId: string): Promise<Integration | null> {
    try {
      const record = await this.base("Integrations").find(integrationId);
      return this.mapRecordToIntegration(record);
    } catch (error) {
      return null;
    }
  }

  async listIntegrations(filters?: {
    userId?: string;
    provider?: IntegrationProvider;
    status?: IntegrationStatus;
    syncEnabled?: boolean;
  }): Promise<Integration[]> {
    const cacheKey = `integrations-${JSON.stringify(filters)}`;
    const cached = this.integrationsCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    const filterFormulas: string[] = [];
    if (filters?.userId) filterFormulas.push(`{userId} = '${filters.userId}'`);
    if (filters?.provider) filterFormulas.push(`{provider} = '${filters.provider}'`);
    if (filters?.status) filterFormulas.push(`{status} = '${filters.status}'`);
    if (filters?.syncEnabled !== undefined) {
      filterFormulas.push(`{syncEnabled} = ${filters.syncEnabled ? 'TRUE()' : 'FALSE()'}`);
    }

    const records = await this.base("Integrations")
      .select({
        filterByFormula: filterFormulas.length > 0 ? `AND(${filterFormulas.join(', ')})` : '',
        sort: [{ field: "createdAt", direction: "desc" }]
      })
      .all();

    const integrations = records.map(r => this.mapRecordToIntegration(r));
    this.integrationsCache.set(cacheKey, { data: integrations, timestamp: Date.now() });
    return integrations;
  }

  async updateIntegration(
    integrationId: string,
    updates: {
      status?: IntegrationStatus;
      displayName?: string;
      config?: IntegrationConfig;
      credentials?: IntegrationCredentials;
      webhookUrl?: string;
      webhookSecret?: string;
      syncEnabled?: boolean;
      syncFrequency?: number;
      lastSyncAt?: string;
      errorCount?: number;
      lastError?: string;
      metadata?: Record<string, any>;
    }
  ): Promise<Integration> {
    const updateData: any = {
      updatedAt: new Date().toISOString()
    };

    if (updates.status !== undefined) updateData.status = updates.status;
    if (updates.displayName !== undefined) updateData.displayName = updates.displayName;
    if (updates.config !== undefined) updateData.config = JSON.stringify(updates.config);
    if (updates.credentials !== undefined) updateData.credentials = JSON.stringify(updates.credentials);
    if (updates.webhookUrl !== undefined) updateData.webhookUrl = updates.webhookUrl;
    if (updates.webhookSecret !== undefined) updateData.webhookSecret = updates.webhookSecret;
    if (updates.syncEnabled !== undefined) updateData.syncEnabled = updates.syncEnabled;
    if (updates.syncFrequency !== undefined) updateData.syncFrequency = updates.syncFrequency;
    if (updates.lastSyncAt !== undefined) updateData.lastSyncAt = updates.lastSyncAt;
    if (updates.errorCount !== undefined) updateData.errorCount = updates.errorCount;
    if (updates.lastError !== undefined) updateData.lastError = updates.lastError;
    if (updates.metadata !== undefined) updateData.metadata = JSON.stringify(updates.metadata);

    const record = await this.base("Integrations").update(integrationId, updateData);
    this.invalidateCache('integrations');
    return this.mapRecordToIntegration(record);
  }

  async deleteIntegration(integrationId: string): Promise<void> {
    await this.base("Integrations").destroy(integrationId);
    this.invalidateCache('integrations');
  }

  async refreshToken(integrationId: string): Promise<Integration> {
    // In production, this would call the provider's token refresh endpoint
    // For now, we'll simulate the refresh
    const integration = await this.getIntegration(integrationId);
    if (!integration) {
      throw new Error('Integration not found');
    }

    if (integration.credentials.type !== 'oauth2' || !integration.credentials.refreshToken) {
      throw new Error('Integration does not support token refresh');
    }

    // Simulate token refresh (in production, call provider's API)
    const newAccessToken = 'new_access_token_' + Date.now();
    const tokenExpiresAt = new Date(Date.now() + 3600 * 1000).toISOString(); // 1 hour

    return this.updateIntegration(integrationId, {
      credentials: {
        ...integration.credentials,
        accessToken: newAccessToken,
        tokenExpiresAt
      },
      status: 'active',
      errorCount: 0,
      lastError: undefined
    });
  }

  async testConnection(integrationId: string): Promise<ConnectionTest> {
    const startTime = Date.now();
    const integration = await this.getIntegration(integrationId);

    if (!integration) {
      throw new Error('Integration not found');
    }

    // Simulate connection test (in production, call provider's API)
    const latency = Date.now() - startTime;
    const success = integration.status === 'active';

    const capabilities = integration.capabilities.map(cap => ({
      name: cap,
      available: success,
      error: success ? undefined : 'Integration not active'
    }));

    return {
      integrationId,
      success,
      latency,
      error: success ? undefined : 'Integration status is not active',
      testedAt: new Date().toISOString(),
      capabilities
    };
  }

  // ============================================================================
  // Webhook Management
  // ============================================================================

  async createWebhookEvent(data: {
    integrationId: string;
    provider: IntegrationProvider;
    eventType: string;
    payload: any;
    headers: Record<string, string>;
    verified?: boolean;
  }): Promise<WebhookEvent> {
    const now = new Date().toISOString();
    const record = await this.base("WebhookEvents").create({
      integrationId: data.integrationId,
      provider: data.provider,
      eventType: data.eventType,
      payload: JSON.stringify(data.payload),
      headers: JSON.stringify(data.headers),
      verified: data.verified ?? false,
      processed: false,
      retryCount: 0,
      createdAt: now
    });

    this.invalidateCache('webhooks');
    return this.mapRecordToWebhookEvent(record);
  }

  async getWebhookEvent(eventId: string): Promise<WebhookEvent | null> {
    try {
      const record = await this.base("WebhookEvents").find(eventId);
      return this.mapRecordToWebhookEvent(record);
    } catch (error) {
      return null;
    }
  }

  async listWebhookEvents(filters?: {
    integrationId?: string;
    provider?: IntegrationProvider;
    processed?: boolean;
    eventType?: string;
  }): Promise<WebhookEvent[]> {
    const cacheKey = `webhooks-${JSON.stringify(filters)}`;
    const cached = this.webhookEventsCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    const filterFormulas: string[] = [];
    if (filters?.integrationId) filterFormulas.push(`{integrationId} = '${filters.integrationId}'`);
    if (filters?.provider) filterFormulas.push(`{provider} = '${filters.provider}'`);
    if (filters?.processed !== undefined) {
      filterFormulas.push(`{processed} = ${filters.processed ? 'TRUE()' : 'FALSE()'}`);
    }
    if (filters?.eventType) filterFormulas.push(`{eventType} = '${filters.eventType}'`);

    const records = await this.base("WebhookEvents")
      .select({
        filterByFormula: filterFormulas.length > 0 ? `AND(${filterFormulas.join(', ')})` : '',
        sort: [{ field: "createdAt", direction: "desc" }],
        maxRecords: 100
      })
      .all();

    const events = records.map(r => this.mapRecordToWebhookEvent(r));
    this.webhookEventsCache.set(cacheKey, { data: events, timestamp: Date.now() });
    return events;
  }

  async markWebhookProcessed(
    eventId: string,
    success: boolean,
    error?: string
  ): Promise<WebhookEvent> {
    const record = await this.base("WebhookEvents").update(eventId, {
      processed: true,
      processedAt: new Date().toISOString(),
      error: error || undefined
    });

    this.invalidateCache('webhooks');
    return this.mapRecordToWebhookEvent(record);
  }

  async retryWebhookEvent(eventId: string): Promise<WebhookEvent> {
    const event = await this.getWebhookEvent(eventId);
    if (!event) {
      throw new Error('Webhook event not found');
    }

    const record = await this.base("WebhookEvents").update(eventId, {
      retryCount: event.retryCount + 1,
      processed: false,
      error: undefined
    });

    this.invalidateCache('webhooks');
    return this.mapRecordToWebhookEvent(record);
  }

  // ============================================================================
  // Sync Management
  // ============================================================================

  async createSyncLog(data: {
    integrationId: string;
    syncType: 'full' | 'incremental' | 'manual';
  }): Promise<SyncLog> {
    const now = new Date().toISOString();
    const record = await this.base("SyncLogs").create({
      integrationId: data.integrationId,
      syncType: data.syncType,
      status: 'running',
      recordsSynced: 0,
      recordsFailed: 0,
      startedAt: now,
      details: JSON.stringify({})
    });

    return this.mapRecordToSyncLog(record);
  }

  async updateSyncLog(
    syncLogId: string,
    updates: {
      status?: 'running' | 'completed' | 'failed';
      recordsSynced?: number;
      recordsFailed?: number;
      error?: string;
      details?: Record<string, any>;
    }
  ): Promise<SyncLog> {
    const updateData: any = {};

    if (updates.status !== undefined) {
      updateData.status = updates.status;
      if (updates.status === 'completed' || updates.status === 'failed') {
        updateData.completedAt = new Date().toISOString();
      }
    }
    if (updates.recordsSynced !== undefined) updateData.recordsSynced = updates.recordsSynced;
    if (updates.recordsFailed !== undefined) updateData.recordsFailed = updates.recordsFailed;
    if (updates.error !== undefined) updateData.error = updates.error;
    if (updates.details !== undefined) updateData.details = JSON.stringify(updates.details);

    const record = await this.base("SyncLogs").update(syncLogId, updateData);
    return this.mapRecordToSyncLog(record);
  }

  async getSyncLogs(integrationId: string, limit = 10): Promise<SyncLog[]> {
    const records = await this.base("SyncLogs")
      .select({
        filterByFormula: `{integrationId} = '${integrationId}'`,
        sort: [{ field: "startedAt", direction: "desc" }],
        maxRecords: limit
      })
      .all();

    return records.map(r => this.mapRecordToSyncLog(r));
  }

  async triggerSync(integrationId: string, syncType: 'full' | 'incremental' | 'manual' = 'manual'): Promise<SyncLog> {
    const integration = await this.getIntegration(integrationId);
    if (!integration) {
      throw new Error('Integration not found');
    }

    if (integration.status !== 'active') {
      throw new Error('Integration is not active');
    }

    const syncLog = await this.createSyncLog({ integrationId, syncType });

    // In production, this would trigger actual sync logic
    // For now, simulate a successful sync
    setTimeout(async () => {
      await this.updateSyncLog(syncLog.id, {
        status: 'completed',
        recordsSynced: Math.floor(Math.random() * 100),
        recordsFailed: 0,
        details: {
          provider: integration.provider,
          capabilities: integration.capabilities
        }
      });

      await this.updateIntegration(integrationId, {
        lastSyncAt: new Date().toISOString()
      });
    }, 1000);

    return syncLog;
  }

  // ============================================================================
  // Integration Templates & Discovery
  // ============================================================================

  getIntegrationTemplates(category?: string): IntegrationTemplate[] {
    if (category) {
      return this.INTEGRATION_TEMPLATES.filter(t => t.category === category);
    }
    return this.INTEGRATION_TEMPLATES;
  }

  getIntegrationTemplate(provider: IntegrationProvider): IntegrationTemplate | null {
    return this.INTEGRATION_TEMPLATES.find(t => t.provider === provider) || null;
  }

  getCategories(): string[] {
    return [...new Set(this.INTEGRATION_TEMPLATES.map(t => t.category))];
  }

  // ============================================================================
  // API Usage Stats
  // ============================================================================

  async getApiUsageStats(integrationId: string, periodDays = 7): Promise<ApiUsageStats> {
    const integration = await this.getIntegration(integrationId);
    if (!integration) {
      throw new Error('Integration not found');
    }

    const periodStart = new Date(Date.now() - periodDays * 24 * 60 * 60 * 1000).toISOString();
    const periodEnd = new Date().toISOString();

    // In production, this would query actual API usage logs
    // For now, return simulated stats
    return {
      integrationId,
      provider: integration.provider,
      totalRequests: Math.floor(Math.random() * 1000),
      successfulRequests: Math.floor(Math.random() * 950),
      failedRequests: Math.floor(Math.random() * 50),
      averageResponseTime: Math.floor(Math.random() * 500) + 100,
      rateLimitHits: Math.floor(Math.random() * 10),
      lastRequestAt: integration.lastSyncAt,
      periodStart,
      periodEnd
    };
  }

  // ============================================================================
  // Utilities
  // ============================================================================

  async clearCache(): Promise<void> {
    this.integrationsCache.clear();
    this.webhookEventsCache.clear();
  }

  private invalidateCache(type: 'integrations' | 'webhooks' | 'all'): void {
    if (type === 'integrations' || type === 'all') {
      this.integrationsCache.clear();
    }
    if (type === 'webhooks' || type === 'all') {
      this.webhookEventsCache.clear();
    }
  }

  private mapRecordToIntegration(record: any): Integration {
    return {
      id: record.id,
      userId: record.fields.userId,
      provider: record.fields.provider,
      status: record.fields.status,
      displayName: record.fields.displayName,
      config: record.fields.config ? JSON.parse(record.fields.config) : {},
      credentials: record.fields.credentials ? JSON.parse(record.fields.credentials) : {},
      capabilities: record.fields.capabilities ? JSON.parse(record.fields.capabilities) : [],
      webhookUrl: record.fields.webhookUrl,
      webhookSecret: record.fields.webhookSecret,
      syncEnabled: record.fields.syncEnabled ?? false,
      lastSyncAt: record.fields.lastSyncAt,
      syncFrequency: record.fields.syncFrequency,
      errorCount: record.fields.errorCount ?? 0,
      lastError: record.fields.lastError,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {},
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt
    };
  }

  private mapRecordToWebhookEvent(record: any): WebhookEvent {
    return {
      id: record.id,
      integrationId: record.fields.integrationId,
      provider: record.fields.provider,
      eventType: record.fields.eventType,
      payload: record.fields.payload ? JSON.parse(record.fields.payload) : {},
      headers: record.fields.headers ? JSON.parse(record.fields.headers) : {},
      verified: record.fields.verified ?? false,
      processed: record.fields.processed ?? false,
      processedAt: record.fields.processedAt,
      error: record.fields.error,
      retryCount: record.fields.retryCount ?? 0,
      createdAt: record.fields.createdAt
    };
  }

  private mapRecordToSyncLog(record: any): SyncLog {
    return {
      id: record.id,
      integrationId: record.fields.integrationId,
      syncType: record.fields.syncType,
      status: record.fields.status,
      recordsSynced: record.fields.recordsSynced ?? 0,
      recordsFailed: record.fields.recordsFailed ?? 0,
      startedAt: record.fields.startedAt,
      completedAt: record.fields.completedAt,
      error: record.fields.error,
      details: record.fields.details ? JSON.parse(record.fields.details) : {}
    };
  }
}

export const integrationsService = new IntegrationsService();
