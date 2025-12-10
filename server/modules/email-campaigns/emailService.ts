import Airtable from 'airtable';

// Initialize Airtable
const base = new Airtable({
  apiKey: process.env.AIRTABLE_API_KEY
}).base(process.env.COMMAND_CENTER_BASE_ID!);

// ============================================================================
// Type Definitions
// ============================================================================

export interface EmailCampaign {
  id: string;
  name: string;
  subject: string;
  preheader?: string;
  fromName: string;
  fromEmail: string;
  replyTo?: string;
  content: EmailContent;
  status: CampaignStatus;
  type: CampaignType;
  recipients: RecipientList;
  scheduledAt?: string;
  sentAt?: string;
  stats: CampaignStats;
  settings: CampaignSettings;
  tags: string[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export type CampaignStatus = 'draft' | 'scheduled' | 'sending' | 'sent' | 'paused' | 'cancelled';
export type CampaignType = 'regular' | 'automated' | 'ab_test' | 'rss';

export interface EmailContent {
  html: string;
  text?: string;
  template?: string;
  blocks?: ContentBlock[];
}

export interface ContentBlock {
  id: string;
  type: 'text' | 'image' | 'button' | 'divider' | 'social' | 'code';
  content: any;
  styles: Record<string, any>;
}

export interface RecipientList {
  listIds: string[];
  segmentIds: string[];
  excludedListIds: string[];
  totalRecipients: number;
}

export interface CampaignStats {
  sent: number;
  delivered: number;
  bounced: number;
  opened: number;
  clicked: number;
  unsubscribed: number;
  complained: number;
  openRate: number;
  clickRate: number;
  bounceRate: number;
}

export interface CampaignSettings {
  trackOpens: boolean;
  trackClicks: boolean;
  authenticateDomain: boolean;
  inlineCSS: boolean;
  autoTweet: boolean;
  fbComments: boolean;
  timewarp: boolean;
  testMode: boolean;
}

export interface EmailList {
  id: string;
  name: string;
  description?: string;
  subscriberCount: number;
  tags: string[];
  doubleOptIn: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface Subscriber {
  id: string;
  email: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  status: SubscriberStatus;
  listIds: string[];
  tags: string[];
  customFields: Record<string, any>;
  source: string;
  subscribedAt: string;
  unsubscribedAt?: string;
  lastEmailedAt?: string;
}

export type SubscriberStatus = 'subscribed' | 'unsubscribed' | 'cleaned' | 'pending';

export interface Segment {
  id: string;
  name: string;
  listId: string;
  conditions: SegmentCondition[];
  matchType: 'all' | 'any';
  subscriberCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface SegmentCondition {
  field: string;
  operator: ConditionOperator;
  value: any;
}

export type ConditionOperator =
  | 'equals'
  | 'not_equals'
  | 'contains'
  | 'not_contains'
  | 'starts_with'
  | 'ends_with'
  | 'greater_than'
  | 'less_than'
  | 'is_empty'
  | 'is_not_empty';

export interface EmailTemplate {
  id: string;
  name: string;
  description?: string;
  thumbnail?: string;
  html: string;
  category: string;
  isPublic: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface AutomationWorkflow {
  id: string;
  name: string;
  description?: string;
  trigger: WorkflowTrigger;
  actions: WorkflowAction[];
  isActive: boolean;
  stats: WorkflowStats;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkflowTrigger {
  type: TriggerType;
  conditions?: SegmentCondition[];
  delay?: number; // minutes
}

export type TriggerType =
  | 'list_signup'
  | 'tag_added'
  | 'date'
  | 'custom_event'
  | 'email_opened'
  | 'link_clicked'
  | 'form_submitted';

export interface WorkflowAction {
  id: string;
  type: ActionType;
  delay?: number; // minutes
  settings: Record<string, any>;
}

export type ActionType =
  | 'send_email'
  | 'add_tag'
  | 'remove_tag'
  | 'move_list'
  | 'webhook'
  | 'wait'
  | 'ab_split'
  | 'goal';

export interface WorkflowStats {
  triggered: number;
  completed: number;
  failed: number;
  active: number;
}

export interface EmailAnalytics {
  campaignId: string;
  date: string;
  opens: number;
  uniqueOpens: number;
  clicks: number;
  uniqueClicks: number;
  bounces: number;
  complaints: number;
  unsubscribes: number;
}

export interface ABTest {
  id: string;
  campaignId: string;
  testType: 'subject' | 'from_name' | 'content';
  variants: ABVariant[];
  winnerCriteria: 'opens' | 'clicks';
  testSize: number; // percentage
  duration: number; // hours
  status: 'running' | 'completed' | 'cancelled';
  winnerId?: string;
  startedAt: string;
  completedAt?: string;
}

export interface ABVariant {
  id: string;
  name: string;
  content: any;
  sent: number;
  opens: number;
  clicks: number;
}

// ============================================================================
// Email Service
// ============================================================================

class EmailService {
  private base = base;

  // ==========================================================================
  // Campaign Management
  // ==========================================================================

  async createCampaign(params: {
    name: string;
    subject: string;
    preheader?: string;
    fromName: string;
    fromEmail: string;
    replyTo?: string;
    content: EmailContent;
    type: CampaignType;
    recipients: RecipientList;
    settings?: Partial<CampaignSettings>;
    tags?: string[];
    createdBy: string;
  }): Promise<EmailCampaign> {
    const now = new Date().toISOString();

    const defaultSettings: CampaignSettings = {
      trackOpens: true,
      trackClicks: true,
      authenticateDomain: true,
      inlineCSS: true,
      autoTweet: false,
      fbComments: false,
      timewarp: false,
      testMode: false
    };

    const record = await this.base('EmailCampaigns').create({
      name: params.name,
      subject: params.subject,
      preheader: params.preheader,
      fromName: params.fromName,
      fromEmail: params.fromEmail,
      replyTo: params.replyTo || params.fromEmail,
      content: JSON.stringify(params.content),
      status: 'draft',
      type: params.type,
      recipients: JSON.stringify(params.recipients),
      stats: JSON.stringify(this.getEmptyStats()),
      settings: JSON.stringify({ ...defaultSettings, ...params.settings }),
      tags: params.tags || [],
      createdBy: params.createdBy,
      createdAt: now,
      updatedAt: now
    });

    return this.formatCampaignRecord(record);
  }

  async listCampaigns(params?: {
    status?: CampaignStatus;
    type?: CampaignType;
    tags?: string[];
    search?: string;
    limit?: number;
  }): Promise<EmailCampaign[]> {
    const filters: string[] = [];
    if (params?.status) filters.push(`{status} = '${params.status}'`);
    if (params?.type) filters.push(`{type} = '${params.type}'`);
    if (params?.search) filters.push(`SEARCH('${params.search}', {name})`);

    const filterFormula = filters.length > 0 ? `AND(${filters.join(', ')})` : undefined;

    const records = await this.base('EmailCampaigns')
      .select({
        filterByFormula,
        maxRecords: params?.limit || 100,
        sort: [{ field: 'createdAt', direction: 'desc' }]
      })
      .all();

    return records.map(record => this.formatCampaignRecord(record));
  }

  async getCampaign(campaignId: string): Promise<EmailCampaign | null> {
    try {
      const record = await this.base('EmailCampaigns').find(campaignId);
      return this.formatCampaignRecord(record);
    } catch (error) {
      return null;
    }
  }

  async updateCampaign(campaignId: string, params: {
    name?: string;
    subject?: string;
    content?: EmailContent;
    recipients?: RecipientList;
    settings?: Partial<CampaignSettings>;
    tags?: string[];
  }): Promise<EmailCampaign> {
    const updateData: any = {
      updatedAt: new Date().toISOString()
    };

    if (params.name) updateData.name = params.name;
    if (params.subject) updateData.subject = params.subject;
    if (params.content) updateData.content = JSON.stringify(params.content);
    if (params.recipients) updateData.recipients = JSON.stringify(params.recipients);
    if (params.tags) updateData.tags = params.tags;

    if (params.settings) {
      const campaign = await this.getCampaign(campaignId);
      if (campaign) {
        updateData.settings = JSON.stringify({
          ...campaign.settings,
          ...params.settings
        });
      }
    }

    const record = await this.base('EmailCampaigns').update(campaignId, updateData);
    return this.formatCampaignRecord(record);
  }

  async deleteCampaign(campaignId: string): Promise<void> {
    await this.base('EmailCampaigns').destroy(campaignId);
  }

  async scheduleCampaign(campaignId: string, scheduledAt: string): Promise<EmailCampaign> {
    const record = await this.base('EmailCampaigns').update(campaignId, {
      status: 'scheduled',
      scheduledAt,
      updatedAt: new Date().toISOString()
    });

    return this.formatCampaignRecord(record);
  }

  async sendCampaign(campaignId: string): Promise<EmailCampaign> {
    const record = await this.base('EmailCampaigns').update(campaignId, {
      status: 'sending',
      sentAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    });

    // Simulate sending process
    this.processCampaignSend(campaignId);

    return this.formatCampaignRecord(record);
  }

  private async processCampaignSend(campaignId: string): Promise<void> {
    // Simulate sending delay
    await new Promise(resolve => setTimeout(resolve, 2000));

    const campaign = await this.getCampaign(campaignId);
    if (!campaign) return;

    const totalRecipients = campaign.recipients.totalRecipients;
    const stats: CampaignStats = {
      sent: totalRecipients,
      delivered: Math.floor(totalRecipients * 0.98),
      bounced: Math.floor(totalRecipients * 0.02),
      opened: Math.floor(totalRecipients * 0.25),
      clicked: Math.floor(totalRecipients * 0.05),
      unsubscribed: Math.floor(totalRecipients * 0.001),
      complained: Math.floor(totalRecipients * 0.0001),
      openRate: 25,
      clickRate: 5,
      bounceRate: 2
    };

    await this.base('EmailCampaigns').update(campaignId, {
      status: 'sent',
      stats: JSON.stringify(stats),
      updatedAt: new Date().toISOString()
    });
  }

  // ==========================================================================
  // List Management
  // ==========================================================================

  async createList(params: {
    name: string;
    description?: string;
    doubleOptIn?: boolean;
    tags?: string[];
    createdBy: string;
  }): Promise<EmailList> {
    const now = new Date().toISOString();

    const record = await this.base('EmailLists').create({
      name: params.name,
      description: params.description,
      subscriberCount: 0,
      tags: params.tags || [],
      doubleOptIn: params.doubleOptIn !== false,
      createdBy: params.createdBy,
      createdAt: now,
      updatedAt: now
    });

    return this.formatListRecord(record);
  }

  async listLists(): Promise<EmailList[]> {
    const records = await this.base('EmailLists')
      .select({
        sort: [{ field: 'name', direction: 'asc' }]
      })
      .all();

    return records.map(record => this.formatListRecord(record));
  }

  async deleteList(listId: string): Promise<void> {
    await this.base('EmailLists').destroy(listId);
  }

  // ==========================================================================
  // Subscriber Management
  // ==========================================================================

  async addSubscriber(params: {
    email: string;
    firstName?: string;
    lastName?: string;
    phone?: string;
    listIds: string[];
    tags?: string[];
    customFields?: Record<string, any>;
    source?: string;
  }): Promise<Subscriber> {
    const now = new Date().toISOString();

    const record = await this.base('Subscribers').create({
      email: params.email,
      firstName: params.firstName,
      lastName: params.lastName,
      phone: params.phone,
      status: 'subscribed',
      listIds: params.listIds,
      tags: params.tags || [],
      customFields: JSON.stringify(params.customFields || {}),
      source: params.source || 'manual',
      subscribedAt: now
    });

    // Update list subscriber counts
    for (const listId of params.listIds) {
      await this.incrementListCount(listId, 1);
    }

    return this.formatSubscriberRecord(record);
  }

  async listSubscribers(params?: {
    listId?: string;
    status?: SubscriberStatus;
    tags?: string[];
    search?: string;
    limit?: number;
  }): Promise<Subscriber[]> {
    const filters: string[] = [];
    if (params?.status) filters.push(`{status} = '${params.status}'`);
    if (params?.search) filters.push(`SEARCH('${params.search}', {email})`);

    const filterFormula = filters.length > 0 ? `AND(${filters.join(', ')})` : undefined;

    const records = await this.base('Subscribers')
      .select({
        filterByFormula,
        maxRecords: params?.limit || 100,
        sort: [{ field: 'subscribedAt', direction: 'desc' }]
      })
      .all();

    let subscribers = records.map(record => this.formatSubscriberRecord(record));

    // Filter by listId if specified
    if (params?.listId) {
      subscribers = subscribers.filter(sub => sub.listIds.includes(params.listId!));
    }

    return subscribers;
  }

  async unsubscribe(subscriberId: string): Promise<Subscriber> {
    const record = await this.base('Subscribers').update(subscriberId, {
      status: 'unsubscribed',
      unsubscribedAt: new Date().toISOString()
    });

    return this.formatSubscriberRecord(record);
  }

  private async incrementListCount(listId: string, delta: number): Promise<void> {
    const records = await this.base('EmailLists').select({
      filterByFormula: `RECORD_ID() = '${listId}'`,
      maxRecords: 1
    }).all();

    if (records.length > 0) {
      const currentCount = records[0].fields.subscriberCount || 0;
      await this.base('EmailLists').update(listId, {
        subscriberCount: currentCount + delta,
        updatedAt: new Date().toISOString()
      });
    }
  }

  // ==========================================================================
  // Segment Management
  // ==========================================================================

  async createSegment(params: {
    name: string;
    listId: string;
    conditions: SegmentCondition[];
    matchType: 'all' | 'any';
  }): Promise<Segment> {
    const now = new Date().toISOString();

    const record = await this.base('Segments').create({
      name: params.name,
      listId: params.listId,
      conditions: JSON.stringify(params.conditions),
      matchType: params.matchType,
      subscriberCount: 0,
      createdAt: now,
      updatedAt: now
    });

    return this.formatSegmentRecord(record);
  }

  async listSegments(listId?: string): Promise<Segment[]> {
    const filterFormula = listId ? `{listId} = '${listId}'` : undefined;

    const records = await this.base('Segments')
      .select({
        filterByFormula,
        sort: [{ field: 'name', direction: 'asc' }]
      })
      .all();

    return records.map(record => this.formatSegmentRecord(record));
  }

  // ==========================================================================
  // Template Management
  // ==========================================================================

  async createTemplate(params: {
    name: string;
    description?: string;
    html: string;
    category: string;
    isPublic?: boolean;
    createdBy: string;
  }): Promise<EmailTemplate> {
    const now = new Date().toISOString();

    const record = await this.base('EmailTemplates').create({
      name: params.name,
      description: params.description,
      html: params.html,
      category: params.category,
      isPublic: params.isPublic || false,
      createdBy: params.createdBy,
      createdAt: now,
      updatedAt: now
    });

    return this.formatTemplateRecord(record);
  }

  async listTemplates(category?: string): Promise<EmailTemplate[]> {
    const filterFormula = category ? `{category} = '${category}'` : undefined;

    const records = await this.base('EmailTemplates')
      .select({
        filterByFormula,
        sort: [{ field: 'name', direction: 'asc' }]
      })
      .all();

    return records.map(record => this.formatTemplateRecord(record));
  }

  // ==========================================================================
  // Automation Workflows
  // ==========================================================================

  async createWorkflow(params: {
    name: string;
    description?: string;
    trigger: WorkflowTrigger;
    actions: WorkflowAction[];
    createdBy: string;
  }): Promise<AutomationWorkflow> {
    const now = new Date().toISOString();

    const record = await this.base('AutomationWorkflows').create({
      name: params.name,
      description: params.description,
      trigger: JSON.stringify(params.trigger),
      actions: JSON.stringify(params.actions),
      isActive: false,
      stats: JSON.stringify({
        triggered: 0,
        completed: 0,
        failed: 0,
        active: 0
      }),
      createdBy: params.createdBy,
      createdAt: now,
      updatedAt: now
    });

    return this.formatWorkflowRecord(record);
  }

  async listWorkflows(): Promise<AutomationWorkflow[]> {
    const records = await this.base('AutomationWorkflows')
      .select({
        sort: [{ field: 'name', direction: 'asc' }]
      })
      .all();

    return records.map(record => this.formatWorkflowRecord(record));
  }

  async activateWorkflow(workflowId: string): Promise<AutomationWorkflow> {
    const record = await this.base('AutomationWorkflows').update(workflowId, {
      isActive: true,
      updatedAt: new Date().toISOString()
    });

    return this.formatWorkflowRecord(record);
  }

  async deactivateWorkflow(workflowId: string): Promise<AutomationWorkflow> {
    const record = await this.base('AutomationWorkflows').update(workflowId, {
      isActive: false,
      updatedAt: new Date().toISOString()
    });

    return this.formatWorkflowRecord(record);
  }

  // ==========================================================================
  // Helper Methods
  // ==========================================================================

  private getEmptyStats(): CampaignStats {
    return {
      sent: 0,
      delivered: 0,
      bounced: 0,
      opened: 0,
      clicked: 0,
      unsubscribed: 0,
      complained: 0,
      openRate: 0,
      clickRate: 0,
      bounceRate: 0
    };
  }

  private formatCampaignRecord(record: any): EmailCampaign {
    return {
      id: record.id,
      name: record.fields.name,
      subject: record.fields.subject,
      preheader: record.fields.preheader,
      fromName: record.fields.fromName,
      fromEmail: record.fields.fromEmail,
      replyTo: record.fields.replyTo,
      content: JSON.parse(record.fields.content || '{}'),
      status: record.fields.status,
      type: record.fields.type,
      recipients: JSON.parse(record.fields.recipients || '{}'),
      scheduledAt: record.fields.scheduledAt,
      sentAt: record.fields.sentAt,
      stats: JSON.parse(record.fields.stats || '{}'),
      settings: JSON.parse(record.fields.settings || '{}'),
      tags: record.fields.tags || [],
      createdBy: record.fields.createdBy,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt
    };
  }

  private formatListRecord(record: any): EmailList {
    return {
      id: record.id,
      name: record.fields.name,
      description: record.fields.description,
      subscriberCount: record.fields.subscriberCount || 0,
      tags: record.fields.tags || [],
      doubleOptIn: record.fields.doubleOptIn,
      createdBy: record.fields.createdBy,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt
    };
  }

  private formatSubscriberRecord(record: any): Subscriber {
    return {
      id: record.id,
      email: record.fields.email,
      firstName: record.fields.firstName,
      lastName: record.fields.lastName,
      phone: record.fields.phone,
      status: record.fields.status,
      listIds: record.fields.listIds || [],
      tags: record.fields.tags || [],
      customFields: JSON.parse(record.fields.customFields || '{}'),
      source: record.fields.source,
      subscribedAt: record.fields.subscribedAt,
      unsubscribedAt: record.fields.unsubscribedAt,
      lastEmailedAt: record.fields.lastEmailedAt
    };
  }

  private formatSegmentRecord(record: any): Segment {
    return {
      id: record.id,
      name: record.fields.name,
      listId: record.fields.listId,
      conditions: JSON.parse(record.fields.conditions || '[]'),
      matchType: record.fields.matchType,
      subscriberCount: record.fields.subscriberCount || 0,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt
    };
  }

  private formatTemplateRecord(record: any): EmailTemplate {
    return {
      id: record.id,
      name: record.fields.name,
      description: record.fields.description,
      thumbnail: record.fields.thumbnail,
      html: record.fields.html,
      category: record.fields.category,
      isPublic: record.fields.isPublic,
      createdBy: record.fields.createdBy,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt
    };
  }

  private formatWorkflowRecord(record: any): AutomationWorkflow {
    return {
      id: record.id,
      name: record.fields.name,
      description: record.fields.description,
      trigger: JSON.parse(record.fields.trigger || '{}'),
      actions: JSON.parse(record.fields.actions || '[]'),
      isActive: record.fields.isActive,
      stats: JSON.parse(record.fields.stats || '{}'),
      createdBy: record.fields.createdBy,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt
    };
  }
}

export const emailService = new EmailService();
