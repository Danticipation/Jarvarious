import Airtable from 'airtable';

// Initialize Airtable
const base = new Airtable({
  apiKey: process.env.AIRTABLE_API_KEY
}).base(process.env.COMMAND_CENTER_BASE_ID!);

// ============================================================================
// Type Definitions
// ============================================================================

export type TenantStatus = 'active' | 'suspended' | 'trial' | 'cancelled' | 'pending';
export type TenantPlan = 'free' | 'starter' | 'professional' | 'enterprise' | 'custom';
export type IsolationLevel = 'database' | 'schema' | 'row' | 'application';

export interface Tenant {
  id: string;
  name: string;
  slug: string;
  status: TenantStatus;
  plan: TenantPlan;
  isolationLevel: IsolationLevel;
  domain?: string;
  customDomains: string[];
  logo?: string;
  primaryColor?: string;
  settings: TenantSettings;
  features: string[];
  quotas: ResourceQuotas;
  usage: ResourceUsage;
  billingEmail: string;
  technicalEmail: string;
  ownerId: string;
  createdAt: string;
  activatedAt?: string;
  suspendedAt?: string;
  cancelledAt?: string;
}

export interface TenantSettings {
  timezone: string;
  locale: string;
  dateFormat: string;
  currency: string;
  allowPublicSignup: boolean;
  requireEmailVerification: boolean;
  sessionTimeout: number; // minutes
  mfaRequired: boolean;
  ipWhitelist: string[];
  webhookUrl?: string;
  customFields: Record<string, any>;
}

export interface ResourceQuotas {
  maxUsers: number;
  maxStorage: number; // bytes
  maxApiCalls: number; // per month
  maxProjects: number;
  maxWorkflows: number;
  maxDataRetentionDays: number;
}

export interface ResourceUsage {
  currentUsers: number;
  currentStorage: number;
  currentApiCalls: number;
  currentProjects: number;
  currentWorkflows: number;
  lastUpdated: string;
}

export interface TenantUser {
  id: string;
  tenantId: string;
  userId: string;
  role: TenantRole;
  permissions: string[];
  invitedBy: string;
  invitedAt: string;
  joinedAt?: string;
  lastAccessedAt?: string;
  isActive: boolean;
}

export type TenantRole = 'owner' | 'admin' | 'member' | 'viewer' | 'custom';

export interface TenantInvitation {
  id: string;
  tenantId: string;
  email: string;
  role: TenantRole;
  invitedBy: string;
  invitedAt: string;
  expiresAt: string;
  status: 'pending' | 'accepted' | 'expired' | 'cancelled';
  token: string;
}

export interface TenantAuditLog {
  id: string;
  tenantId: string;
  userId: string;
  action: string;
  resource: string;
  resourceId?: string;
  metadata: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  timestamp: string;
}

export interface TenantBilling {
  id: string;
  tenantId: string;
  plan: TenantPlan;
  billingCycle: 'monthly' | 'annual';
  amount: number;
  currency: string;
  nextBillingDate: string;
  paymentMethod?: string;
  stripeCustomerId?: string;
  subscriptionId?: string;
  status: 'active' | 'past_due' | 'cancelled' | 'trialing';
}

export interface TenantDataExport {
  id: string;
  tenantId: string;
  requestedBy: string;
  requestedAt: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  format: 'json' | 'csv' | 'sql';
  includeUsers: boolean;
  includeData: boolean;
  includeSettings: boolean;
  downloadUrl?: string;
  expiresAt?: string;
  completedAt?: string;
  error?: string;
}

// ============================================================================
// Multi-Tenancy Service
// ============================================================================

class TenancyService {
  private base = base;

  // ==========================================================================
  // Tenant Management
  // ==========================================================================

  async createTenant(params: {
    name: string;
    slug: string;
    plan: TenantPlan;
    isolationLevel: IsolationLevel;
    domain?: string;
    billingEmail: string;
    technicalEmail: string;
    ownerId: string;
    settings?: Partial<TenantSettings>;
  }): Promise<Tenant> {
    const now = new Date().toISOString();

    const defaultSettings: TenantSettings = {
      timezone: 'UTC',
      locale: 'en-US',
      dateFormat: 'YYYY-MM-DD',
      currency: 'USD',
      allowPublicSignup: false,
      requireEmailVerification: true,
      sessionTimeout: 30,
      mfaRequired: false,
      ipWhitelist: [],
      customFields: {}
    };

    const defaultQuotas = this.getDefaultQuotas(params.plan);

    const record = await this.base('Tenants').create({
      name: params.name,
      slug: params.slug,
      status: 'trial',
      plan: params.plan,
      isolationLevel: params.isolationLevel,
      domain: params.domain,
      customDomains: [],
      settings: JSON.stringify({ ...defaultSettings, ...params.settings }),
      features: JSON.stringify(this.getDefaultFeatures(params.plan)),
      quotas: JSON.stringify(defaultQuotas),
      usage: JSON.stringify({
        currentUsers: 0,
        currentStorage: 0,
        currentApiCalls: 0,
        currentProjects: 0,
        currentWorkflows: 0,
        lastUpdated: now
      }),
      billingEmail: params.billingEmail,
      technicalEmail: params.technicalEmail,
      ownerId: params.ownerId,
      createdAt: now
    });

    // Add owner as tenant user
    await this.addUserToTenant({
      tenantId: record.id,
      userId: params.ownerId,
      role: 'owner',
      invitedBy: 'system'
    });

    return this.formatTenantRecord(record);
  }

  async listTenants(params?: {
    status?: TenantStatus;
    plan?: TenantPlan;
    ownerId?: string;
    limit?: number;
  }): Promise<Tenant[]> {
    let filterFormula = '';
    const filters: string[] = [];

    if (params?.status) {
      filters.push(`{status} = '${params.status}'`);
    }
    if (params?.plan) {
      filters.push(`{plan} = '${params.plan}'`);
    }
    if (params?.ownerId) {
      filters.push(`{ownerId} = '${params.ownerId}'`);
    }

    if (filters.length > 0) {
      filterFormula = `AND(${filters.join(', ')})`;
    }

    const records = await this.base('Tenants')
      .select({
        filterByFormula: filterFormula || undefined,
        maxRecords: params?.limit || 100,
        sort: [{ field: 'createdAt', direction: 'desc' }]
      })
      .all();

    return records.map(record => this.formatTenantRecord(record));
  }

  async getTenant(tenantId: string): Promise<Tenant | null> {
    try {
      const record = await this.base('Tenants').find(tenantId);
      return this.formatTenantRecord(record);
    } catch (error) {
      return null;
    }
  }

  async getTenantBySlug(slug: string): Promise<Tenant | null> {
    const records = await this.base('Tenants')
      .select({
        filterByFormula: `{slug} = '${slug}'`,
        maxRecords: 1
      })
      .all();

    return records.length > 0 ? this.formatTenantRecord(records[0]) : null;
  }

  async updateTenant(
    tenantId: string,
    params: {
      name?: string;
      status?: TenantStatus;
      domain?: string;
      customDomains?: string[];
      logo?: string;
      primaryColor?: string;
      settings?: Partial<TenantSettings>;
    }
  ): Promise<Tenant> {
    const updateData: any = {};

    if (params.name) updateData.name = params.name;
    if (params.status) {
      updateData.status = params.status;
      if (params.status === 'active' && !updateData.activatedAt) {
        updateData.activatedAt = new Date().toISOString();
      }
      if (params.status === 'suspended') {
        updateData.suspendedAt = new Date().toISOString();
      }
      if (params.status === 'cancelled') {
        updateData.cancelledAt = new Date().toISOString();
      }
    }
    if (params.domain) updateData.domain = params.domain;
    if (params.customDomains) updateData.customDomains = params.customDomains;
    if (params.logo) updateData.logo = params.logo;
    if (params.primaryColor) updateData.primaryColor = params.primaryColor;
    if (params.settings) {
      const tenant = await this.getTenant(tenantId);
      if (tenant) {
        updateData.settings = JSON.stringify({
          ...tenant.settings,
          ...params.settings
        });
      }
    }

    const record = await this.base('Tenants').update(tenantId, updateData);
    return this.formatTenantRecord(record);
  }

  async deleteTenant(tenantId: string): Promise<void> {
    // Soft delete - mark as cancelled
    await this.base('Tenants').update(tenantId, {
      status: 'cancelled',
      cancelledAt: new Date().toISOString()
    });
  }

  async changeTenantPlan(
    tenantId: string,
    newPlan: TenantPlan
  ): Promise<Tenant> {
    const newQuotas = this.getDefaultQuotas(newPlan);
    const newFeatures = this.getDefaultFeatures(newPlan);

    const record = await this.base('Tenants').update(tenantId, {
      plan: newPlan,
      quotas: JSON.stringify(newQuotas),
      features: JSON.stringify(newFeatures)
    });

    return this.formatTenantRecord(record);
  }

  // ==========================================================================
  // Tenant Users & Invitations
  // ==========================================================================

  async addUserToTenant(params: {
    tenantId: string;
    userId: string;
    role: TenantRole;
    permissions?: string[];
    invitedBy: string;
  }): Promise<TenantUser> {
    const now = new Date().toISOString();

    const record = await this.base('TenantUsers').create({
      tenantId: params.tenantId,
      userId: params.userId,
      role: params.role,
      permissions: JSON.stringify(params.permissions || []),
      invitedBy: params.invitedBy,
      invitedAt: now,
      joinedAt: now,
      isActive: true
    });

    // Update tenant usage
    await this.updateTenantUsage(params.tenantId, { incrementUsers: 1 });

    return this.formatTenantUserRecord(record);
  }

  async listTenantUsers(tenantId: string): Promise<TenantUser[]> {
    const records = await this.base('TenantUsers')
      .select({
        filterByFormula: `{tenantId} = '${tenantId}'`,
        sort: [{ field: 'joinedAt', direction: 'asc' }]
      })
      .all();

    return records.map(record => this.formatTenantUserRecord(record));
  }

  async removeUserFromTenant(tenantId: string, userId: string): Promise<void> {
    const records = await this.base('TenantUsers')
      .select({
        filterByFormula: `AND({tenantId} = '${tenantId}', {userId} = '${userId}')`
      })
      .all();

    if (records.length > 0) {
      await this.base('TenantUsers').update(records[0].id, {
        isActive: false
      });

      await this.updateTenantUsage(tenantId, { decrementUsers: 1 });
    }
  }

  async createTenantInvitation(params: {
    tenantId: string;
    email: string;
    role: TenantRole;
    invitedBy: string;
  }): Promise<TenantInvitation> {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000); // 7 days
    const token = this.generateInvitationToken();

    const record = await this.base('TenantInvitations').create({
      tenantId: params.tenantId,
      email: params.email,
      role: params.role,
      invitedBy: params.invitedBy,
      invitedAt: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
      status: 'pending',
      token
    });

    return this.formatTenantInvitationRecord(record);
  }

  async listTenantInvitations(tenantId: string): Promise<TenantInvitation[]> {
    const records = await this.base('TenantInvitations')
      .select({
        filterByFormula: `{tenantId} = '${tenantId}'`,
        sort: [{ field: 'invitedAt', direction: 'desc' }]
      })
      .all();

    return records.map(record => this.formatTenantInvitationRecord(record));
  }

  // ==========================================================================
  // Resource Quotas & Usage
  // ==========================================================================

  async updateTenantUsage(
    tenantId: string,
    updates: {
      incrementUsers?: number;
      decrementUsers?: number;
      incrementStorage?: number;
      decrementStorage?: number;
      incrementApiCalls?: number;
      incrementProjects?: number;
      decrementProjects?: number;
      incrementWorkflows?: number;
      decrementWorkflows?: number;
    }
  ): Promise<ResourceUsage> {
    const tenant = await this.getTenant(tenantId);
    if (!tenant) throw new Error('Tenant not found');

    const usage = { ...tenant.usage };

    if (updates.incrementUsers) usage.currentUsers += updates.incrementUsers;
    if (updates.decrementUsers) usage.currentUsers = Math.max(0, usage.currentUsers - updates.decrementUsers);
    if (updates.incrementStorage) usage.currentStorage += updates.incrementStorage;
    if (updates.decrementStorage) usage.currentStorage = Math.max(0, usage.currentStorage - updates.decrementStorage);
    if (updates.incrementApiCalls) usage.currentApiCalls += updates.incrementApiCalls;
    if (updates.incrementProjects) usage.currentProjects += updates.incrementProjects;
    if (updates.decrementProjects) usage.currentProjects = Math.max(0, usage.currentProjects - updates.decrementProjects);
    if (updates.incrementWorkflows) usage.currentWorkflows += updates.incrementWorkflows;
    if (updates.decrementWorkflows) usage.currentWorkflows = Math.max(0, usage.currentWorkflows - updates.decrementWorkflows);

    usage.lastUpdated = new Date().toISOString();

    await this.base('Tenants').update(tenantId, {
      usage: JSON.stringify(usage)
    });

    return usage;
  }

  async checkQuota(
    tenantId: string,
    resource: keyof ResourceQuotas
  ): Promise<{ allowed: boolean; current: number; limit: number }> {
    const tenant = await this.getTenant(tenantId);
    if (!tenant) throw new Error('Tenant not found');

    const limitKey = resource;
    const usageKey = `current${resource.replace('max', '')}` as keyof ResourceUsage;

    const limit = tenant.quotas[limitKey];
    const current = tenant.usage[usageKey] as number;

    return {
      allowed: current < limit,
      current,
      limit
    };
  }

  // ==========================================================================
  // Tenant Audit Logging
  // ==========================================================================

  async logTenantAction(params: {
    tenantId: string;
    userId: string;
    action: string;
    resource: string;
    resourceId?: string;
    metadata?: Record<string, any>;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<TenantAuditLog> {
    const record = await this.base('TenantAuditLogs').create({
      tenantId: params.tenantId,
      userId: params.userId,
      action: params.action,
      resource: params.resource,
      resourceId: params.resourceId,
      metadata: JSON.stringify(params.metadata || {}),
      ipAddress: params.ipAddress,
      userAgent: params.userAgent,
      timestamp: new Date().toISOString()
    });

    return this.formatTenantAuditLogRecord(record);
  }

  async getTenantAuditLogs(params: {
    tenantId: string;
    userId?: string;
    action?: string;
    resource?: string;
    startDate?: string;
    endDate?: string;
    limit?: number;
  }): Promise<TenantAuditLog[]> {
    const filters: string[] = [`{tenantId} = '${params.tenantId}'`];

    if (params.userId) filters.push(`{userId} = '${params.userId}'`);
    if (params.action) filters.push(`{action} = '${params.action}'`);
    if (params.resource) filters.push(`{resource} = '${params.resource}'`);
    if (params.startDate) filters.push(`{timestamp} >= '${params.startDate}'`);
    if (params.endDate) filters.push(`{timestamp} <= '${params.endDate}'`);

    const records = await this.base('TenantAuditLogs')
      .select({
        filterByFormula: `AND(${filters.join(', ')})`,
        maxRecords: params.limit || 100,
        sort: [{ field: 'timestamp', direction: 'desc' }]
      })
      .all();

    return records.map(record => this.formatTenantAuditLogRecord(record));
  }

  // ==========================================================================
  // Tenant Data Export
  // ==========================================================================

  async requestDataExport(params: {
    tenantId: string;
    requestedBy: string;
    format: 'json' | 'csv' | 'sql';
    includeUsers: boolean;
    includeData: boolean;
    includeSettings: boolean;
  }): Promise<TenantDataExport> {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000); // 7 days

    const record = await this.base('TenantDataExports').create({
      tenantId: params.tenantId,
      requestedBy: params.requestedBy,
      requestedAt: now.toISOString(),
      status: 'pending',
      format: params.format,
      includeUsers: params.includeUsers,
      includeData: params.includeData,
      includeSettings: params.includeSettings,
      expiresAt: expiresAt.toISOString()
    });

    // Simulate async processing
    this.processDataExport(record.id);

    return this.formatTenantDataExportRecord(record);
  }

  private async processDataExport(exportId: string): Promise<void> {
    await this.base('TenantDataExports').update(exportId, {
      status: 'processing'
    });

    // Simulate processing time
    await new Promise(resolve => setTimeout(resolve, 2000));

    await this.base('TenantDataExports').update(exportId, {
      status: 'completed',
      downloadUrl: `https://exports.yobot.com/tenants/${exportId}.zip`,
      completedAt: new Date().toISOString()
    });
  }

  async listDataExports(tenantId: string): Promise<TenantDataExport[]> {
    const records = await this.base('TenantDataExports')
      .select({
        filterByFormula: `{tenantId} = '${tenantId}'`,
        sort: [{ field: 'requestedAt', direction: 'desc' }]
      })
      .all();

    return records.map(record => this.formatTenantDataExportRecord(record));
  }

  // ==========================================================================
  // Helper Methods
  // ==========================================================================

  private getDefaultQuotas(plan: TenantPlan): ResourceQuotas {
    const quotas: Record<TenantPlan, ResourceQuotas> = {
      free: {
        maxUsers: 3,
        maxStorage: 1 * 1024 * 1024 * 1024, // 1 GB
        maxApiCalls: 10000,
        maxProjects: 5,
        maxWorkflows: 10,
        maxDataRetentionDays: 30
      },
      starter: {
        maxUsers: 10,
        maxStorage: 10 * 1024 * 1024 * 1024, // 10 GB
        maxApiCalls: 100000,
        maxProjects: 25,
        maxWorkflows: 50,
        maxDataRetentionDays: 90
      },
      professional: {
        maxUsers: 50,
        maxStorage: 100 * 1024 * 1024 * 1024, // 100 GB
        maxApiCalls: 1000000,
        maxProjects: 100,
        maxWorkflows: 200,
        maxDataRetentionDays: 365
      },
      enterprise: {
        maxUsers: 9999,
        maxStorage: 1000 * 1024 * 1024 * 1024, // 1 TB
        maxApiCalls: 10000000,
        maxProjects: 9999,
        maxWorkflows: 9999,
        maxDataRetentionDays: 730
      },
      custom: {
        maxUsers: 9999,
        maxStorage: 9999 * 1024 * 1024 * 1024,
        maxApiCalls: 99999999,
        maxProjects: 9999,
        maxWorkflows: 9999,
        maxDataRetentionDays: 9999
      }
    };

    return quotas[plan];
  }

  private getDefaultFeatures(plan: TenantPlan): string[] {
    const features: Record<TenantPlan, string[]> = {
      free: ['basic-support', 'email-notifications'],
      starter: ['basic-support', 'email-notifications', 'api-access', 'webhooks'],
      professional: [
        'priority-support',
        'email-notifications',
        'api-access',
        'webhooks',
        'custom-branding',
        'advanced-analytics',
        'sso'
      ],
      enterprise: [
        'dedicated-support',
        'email-notifications',
        'api-access',
        'webhooks',
        'custom-branding',
        'advanced-analytics',
        'sso',
        'custom-integrations',
        'audit-logs',
        'data-export',
        'sla'
      ],
      custom: [
        'dedicated-support',
        'email-notifications',
        'api-access',
        'webhooks',
        'custom-branding',
        'advanced-analytics',
        'sso',
        'custom-integrations',
        'audit-logs',
        'data-export',
        'sla',
        'custom-development'
      ]
    };

    return features[plan];
  }

  private generateInvitationToken(): string {
    return `inv_${Math.random().toString(36).substr(2, 9)}_${Date.now()}`;
  }

  private formatTenantRecord(record: any): Tenant {
    return {
      id: record.id,
      name: record.fields.name,
      slug: record.fields.slug,
      status: record.fields.status,
      plan: record.fields.plan,
      isolationLevel: record.fields.isolationLevel,
      domain: record.fields.domain,
      customDomains: record.fields.customDomains || [],
      logo: record.fields.logo,
      primaryColor: record.fields.primaryColor,
      settings: JSON.parse(record.fields.settings || '{}'),
      features: JSON.parse(record.fields.features || '[]'),
      quotas: JSON.parse(record.fields.quotas || '{}'),
      usage: JSON.parse(record.fields.usage || '{}'),
      billingEmail: record.fields.billingEmail,
      technicalEmail: record.fields.technicalEmail,
      ownerId: record.fields.ownerId,
      createdAt: record.fields.createdAt,
      activatedAt: record.fields.activatedAt,
      suspendedAt: record.fields.suspendedAt,
      cancelledAt: record.fields.cancelledAt
    };
  }

  private formatTenantUserRecord(record: any): TenantUser {
    return {
      id: record.id,
      tenantId: record.fields.tenantId,
      userId: record.fields.userId,
      role: record.fields.role,
      permissions: JSON.parse(record.fields.permissions || '[]'),
      invitedBy: record.fields.invitedBy,
      invitedAt: record.fields.invitedAt,
      joinedAt: record.fields.joinedAt,
      lastAccessedAt: record.fields.lastAccessedAt,
      isActive: record.fields.isActive
    };
  }

  private formatTenantInvitationRecord(record: any): TenantInvitation {
    return {
      id: record.id,
      tenantId: record.fields.tenantId,
      email: record.fields.email,
      role: record.fields.role,
      invitedBy: record.fields.invitedBy,
      invitedAt: record.fields.invitedAt,
      expiresAt: record.fields.expiresAt,
      status: record.fields.status,
      token: record.fields.token
    };
  }

  private formatTenantAuditLogRecord(record: any): TenantAuditLog {
    return {
      id: record.id,
      tenantId: record.fields.tenantId,
      userId: record.fields.userId,
      action: record.fields.action,
      resource: record.fields.resource,
      resourceId: record.fields.resourceId,
      metadata: JSON.parse(record.fields.metadata || '{}'),
      ipAddress: record.fields.ipAddress,
      userAgent: record.fields.userAgent,
      timestamp: record.fields.timestamp
    };
  }

  private formatTenantDataExportRecord(record: any): TenantDataExport {
    return {
      id: record.id,
      tenantId: record.fields.tenantId,
      requestedBy: record.fields.requestedBy,
      requestedAt: record.fields.requestedAt,
      status: record.fields.status,
      format: record.fields.format,
      includeUsers: record.fields.includeUsers,
      includeData: record.fields.includeData,
      includeSettings: record.fields.includeSettings,
      downloadUrl: record.fields.downloadUrl,
      expiresAt: record.fields.expiresAt,
      completedAt: record.fields.completedAt,
      error: record.fields.error
    };
  }
}

export const tenancyService = new TenancyService();
