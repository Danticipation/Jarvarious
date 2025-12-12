import Airtable from 'airtable';

// Initialize Airtable
const base = new Airtable({ apiKey: process.env.AIRTABLE_API_KEY }).base(
  process.env.AIRTABLE_BASE_ID || ''
);

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export type CampaignStatus = 'draft' | 'scheduled' | 'running' | 'paused' | 'completed' | 'cancelled';
export type CampaignType = 'email' | 'sms' | 'social' | 'display' | 'search' | 'video' | 'native';
export type SegmentType = 'demographic' | 'behavioral' | 'geographic' | 'technographic' | 'firmographic';
export type TestStatus = 'draft' | 'running' | 'completed' | 'inconclusive';

export interface Campaign {
  id: string;
  name: string;
  description?: string;
  type: CampaignType;
  status: CampaignStatus;
  budget: number;
  spent: number;
  currency: string;
  startDate: string;
  endDate?: string;
  targetAudience: string[];
  goals: CampaignGoal[];
  channels: string[];
  creativeAssets: string[];
  trackingParams?: Record<string, string>;
  tags: string[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface CampaignGoal {
  type: 'impressions' | 'clicks' | 'conversions' | 'leads' | 'revenue';
  target: number;
  actual?: number;
}

export interface Audience {
  id: string;
  name: string;
  description?: string;
  segmentType: SegmentType;
  criteria: SegmentCriteria;
  size: number;
  isActive: boolean;
  tags: string[];
  createdBy: string;
  lastUpdated: string;
  createdAt: string;
}

export interface SegmentCriteria {
  age?: { min?: number; max?: number };
  gender?: string[];
  location?: { countries?: string[]; states?: string[]; cities?: string[] };
  interests?: string[];
  behaviors?: string[];
  deviceTypes?: string[];
  browserTypes?: string[];
  purchaseHistory?: { minAmount?: number; categories?: string[] };
  customFields?: Record<string, any>;
}

export interface ABTest {
  id: string;
  campaignId: string;
  name: string;
  hypothesis?: string;
  status: TestStatus;
  variants: TestVariant[];
  trafficSplit: number[]; // Percentage split for each variant
  startDate: string;
  endDate?: string;
  confidence: number; // 0-100
  winner?: string; // Variant ID
  metrics: TestMetrics;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface TestVariant {
  id: string;
  name: string;
  description?: string;
  content: any;
  impressions: number;
  clicks: number;
  conversions: number;
  revenue: number;
}

export interface TestMetrics {
  ctr: number[]; // Click-through rate per variant
  conversionRate: number[]; // Conversion rate per variant
  roas: number[]; // Return on ad spend per variant
  costPerConversion: number[]; // Cost per conversion per variant
}

export interface CampaignPerformance {
  id: string;
  campaignId: string;
  date: string;
  impressions: number;
  clicks: number;
  conversions: number;
  revenue: number;
  spent: number;
  ctr: number;
  cpc: number; // Cost per click
  cpa: number; // Cost per acquisition
  roas: number; // Return on ad spend
  conversionRate: number;
  createdAt: string;
}

export interface MarketingAsset {
  id: string;
  name: string;
  type: 'image' | 'video' | 'document' | 'landing-page' | 'email-template';
  url: string;
  thumbnailUrl?: string;
  size?: number;
  dimensions?: { width: number; height: number };
  mimeType?: string;
  tags: string[];
  campaignIds: string[];
  performance?: {
    views: number;
    clicks: number;
    conversions: number;
  };
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface Lead {
  id: string;
  campaignId?: string;
  source: string;
  email: string;
  firstName?: string;
  lastName?: string;
  company?: string;
  phone?: string;
  score: number; // Lead scoring 0-100
  status: 'new' | 'contacted' | 'qualified' | 'unqualified' | 'converted';
  customFields?: Record<string, any>;
  assignedTo?: string;
  capturedAt: string;
  createdAt: string;
  updatedAt: string;
}

export interface Attribution {
  id: string;
  leadId?: string;
  customerId?: string;
  touchpoints: Touchpoint[];
  attributionModel: 'first-click' | 'last-click' | 'linear' | 'time-decay' | 'position-based';
  revenue: number;
  createdAt: string;
}

export interface Touchpoint {
  campaignId: string;
  channel: string;
  timestamp: string;
  weight?: number; // Attribution weight 0-1
}

// ============================================================================
// SERVICE CLASS
// ============================================================================

class MarketingService {
  private base: Airtable.Base;

  constructor() {
    this.base = base;
  }

  // ==========================================================================
  // CAMPAIGN CRUD
  // ==========================================================================

  async createCampaign(params: {
    name: string;
    description?: string;
    type: CampaignType;
    budget: number;
    currency?: string;
    startDate: string;
    endDate?: string;
    targetAudience?: string[];
    goals?: CampaignGoal[];
    channels?: string[];
    creativeAssets?: string[];
    trackingParams?: Record<string, string>;
    tags?: string[];
    createdBy: string;
  }): Promise<Campaign> {
    const now = new Date().toISOString();

    const record = await this.base('Campaigns').create({
      name: params.name,
      description: params.description,
      type: params.type,
      status: 'draft',
      budget: params.budget,
      spent: 0,
      currency: params.currency || 'USD',
      startDate: params.startDate,
      endDate: params.endDate,
      targetAudience: JSON.stringify(params.targetAudience || []),
      goals: JSON.stringify(params.goals || []),
      channels: JSON.stringify(params.channels || []),
      creativeAssets: JSON.stringify(params.creativeAssets || []),
      trackingParams: params.trackingParams ? JSON.stringify(params.trackingParams) : undefined,
      tags: JSON.stringify(params.tags || []),
      createdBy: params.createdBy,
      createdAt: now,
      updatedAt: now
    });

    return this.formatCampaignRecord(record);
  }

  async getCampaign(campaignId: string): Promise<Campaign | null> {
    try {
      const record = await this.base('Campaigns').find(campaignId);
      return this.formatCampaignRecord(record);
    } catch (error) {
      return null;
    }
  }

  async listCampaigns(filters?: {
    type?: CampaignType;
    status?: CampaignStatus;
    createdBy?: string;
    tags?: string[];
    limit?: number;
  }): Promise<Campaign[]> {
    const formula = this.buildCampaignFilterFormula(filters);
    const records = await this.base('Campaigns')
      .select({
        filterByFormula: formula || undefined,
        maxRecords: filters?.limit || 100,
        sort: [{ field: 'createdAt', direction: 'desc' }]
      })
      .all();

    return records.map(r => this.formatCampaignRecord(r));
  }

  async updateCampaign(campaignId: string, updates: Partial<Campaign>): Promise<Campaign> {
    const updateData: any = { ...updates, updatedAt: new Date().toISOString() };

    if (updates.targetAudience) updateData.targetAudience = JSON.stringify(updates.targetAudience);
    if (updates.goals) updateData.goals = JSON.stringify(updates.goals);
    if (updates.channels) updateData.channels = JSON.stringify(updates.channels);
    if (updates.creativeAssets) updateData.creativeAssets = JSON.stringify(updates.creativeAssets);
    if (updates.trackingParams) updateData.trackingParams = JSON.stringify(updates.trackingParams);
    if (updates.tags) updateData.tags = JSON.stringify(updates.tags);

    const record = await this.base('Campaigns').update(campaignId, updateData);
    return this.formatCampaignRecord(record);
  }

  async deleteCampaign(campaignId: string): Promise<void> {
    await this.base('Campaigns').destroy(campaignId);
  }

  async updateCampaignStatus(campaignId: string, status: CampaignStatus): Promise<Campaign> {
    return this.updateCampaign(campaignId, { status } as any);
  }

  // ==========================================================================
  // AUDIENCE MANAGEMENT
  // ==========================================================================

  async createAudience(params: {
    name: string;
    description?: string;
    segmentType: SegmentType;
    criteria: SegmentCriteria;
    tags?: string[];
    createdBy: string;
  }): Promise<Audience> {
    const now = new Date().toISOString();

    // Calculate estimated audience size (simplified - would connect to actual data)
    const size = this.estimateAudienceSize(params.criteria);

    const record = await this.base('Audiences').create({
      name: params.name,
      description: params.description,
      segmentType: params.segmentType,
      criteria: JSON.stringify(params.criteria),
      size,
      isActive: true,
      tags: JSON.stringify(params.tags || []),
      createdBy: params.createdBy,
      lastUpdated: now,
      createdAt: now
    });

    return this.formatAudienceRecord(record);
  }

  async listAudiences(filters?: {
    segmentType?: SegmentType;
    isActive?: boolean;
  }): Promise<Audience[]> {
    let formula = '';
    const conditions: string[] = [];

    if (filters?.segmentType) conditions.push(`{segmentType} = '${filters.segmentType}'`);
    if (filters?.isActive !== undefined) {
      conditions.push(`{isActive} = ${filters.isActive ? 1 : 0}`);
    }

    if (conditions.length > 0) {
      formula = `AND(${conditions.join(', ')})`;
    }

    const records = await this.base('Audiences')
      .select({
        filterByFormula: formula || undefined,
        sort: [{ field: 'createdAt', direction: 'desc' }]
      })
      .all();

    return records.map(r => this.formatAudienceRecord(r));
  }

  async updateAudience(audienceId: string, updates: Partial<Audience>): Promise<Audience> {
    const updateData: any = { ...updates, lastUpdated: new Date().toISOString() };

    if (updates.criteria) {
      updateData.criteria = JSON.stringify(updates.criteria);
      updateData.size = this.estimateAudienceSize(updates.criteria);
    }
    if (updates.tags) updateData.tags = JSON.stringify(updates.tags);

    const record = await this.base('Audiences').update(audienceId, updateData);
    return this.formatAudienceRecord(record);
  }

  // ==========================================================================
  // A/B TESTING
  // ==========================================================================

  async createABTest(params: {
    campaignId: string;
    name: string;
    hypothesis?: string;
    variants: Omit<TestVariant, 'impressions' | 'clicks' | 'conversions' | 'revenue'>[];
    trafficSplit: number[];
    startDate: string;
    endDate?: string;
    createdBy: string;
  }): Promise<ABTest> {
    const now = new Date().toISOString();

    const variants: TestVariant[] = params.variants.map(v => ({
      ...v,
      impressions: 0,
      clicks: 0,
      conversions: 0,
      revenue: 0
    }));

    const record = await this.base('ABTests').create({
      campaignId: params.campaignId,
      name: params.name,
      hypothesis: params.hypothesis,
      status: 'draft',
      variants: JSON.stringify(variants),
      trafficSplit: JSON.stringify(params.trafficSplit),
      startDate: params.startDate,
      endDate: params.endDate,
      confidence: 0,
      metrics: JSON.stringify({ ctr: [], conversionRate: [], roas: [], costPerConversion: [] }),
      createdBy: params.createdBy,
      createdAt: now,
      updatedAt: now
    });

    return this.formatABTestRecord(record);
  }

  async getABTest(testId: string): Promise<ABTest | null> {
    try {
      const record = await this.base('ABTests').find(testId);
      return this.formatABTestRecord(record);
    } catch (error) {
      return null;
    }
  }

  async listABTests(campaignId: string): Promise<ABTest[]> {
    const records = await this.base('ABTests')
      .select({
        filterByFormula: `{campaignId} = '${campaignId}'`,
        sort: [{ field: 'createdAt', direction: 'desc' }]
      })
      .all();

    return records.map(r => this.formatABTestRecord(r));
  }

  async updateABTest(testId: string, updates: Partial<ABTest>): Promise<ABTest> {
    const updateData: any = { ...updates, updatedAt: new Date().toISOString() };

    if (updates.variants) updateData.variants = JSON.stringify(updates.variants);
    if (updates.trafficSplit) updateData.trafficSplit = JSON.stringify(updates.trafficSplit);
    if (updates.metrics) updateData.metrics = JSON.stringify(updates.metrics);

    const record = await this.base('ABTests').update(testId, updateData);
    return this.formatABTestRecord(record);
  }

  async declareWinner(testId: string, winnerId: string): Promise<ABTest> {
    return this.updateABTest(testId, {
      status: 'completed',
      winner: winnerId
    } as any);
  }

  // ==========================================================================
  // CAMPAIGN PERFORMANCE
  // ==========================================================================

  async recordPerformance(params: {
    campaignId: string;
    date: string;
    impressions: number;
    clicks: number;
    conversions: number;
    revenue: number;
    spent: number;
  }): Promise<CampaignPerformance> {
    const now = new Date().toISOString();

    const ctr = params.impressions > 0 ? (params.clicks / params.impressions) * 100 : 0;
    const cpc = params.clicks > 0 ? params.spent / params.clicks : 0;
    const cpa = params.conversions > 0 ? params.spent / params.conversions : 0;
    const roas = params.spent > 0 ? params.revenue / params.spent : 0;
    const conversionRate = params.clicks > 0 ? (params.conversions / params.clicks) * 100 : 0;

    const record = await this.base('CampaignPerformance').create({
      campaignId: params.campaignId,
      date: params.date,
      impressions: params.impressions,
      clicks: params.clicks,
      conversions: params.conversions,
      revenue: params.revenue,
      spent: params.spent,
      ctr,
      cpc,
      cpa,
      roas,
      conversionRate,
      createdAt: now
    });

    // Update campaign spent
    const campaign = await this.getCampaign(params.campaignId);
    if (campaign) {
      await this.updateCampaign(params.campaignId, {
        spent: campaign.spent + params.spent
      } as any);
    }

    return this.formatPerformanceRecord(record);
  }

  async getPerformance(filters: {
    campaignId: string;
    startDate?: string;
    endDate?: string;
  }): Promise<CampaignPerformance[]> {
    let formula = `{campaignId} = '${filters.campaignId}'`;

    if (filters.startDate) {
      formula = `AND(${formula}, {date} >= '${filters.startDate}')`;
    }
    if (filters.endDate) {
      formula = `AND(${formula}, {date} <= '${filters.endDate}')`;
    }

    const records = await this.base('CampaignPerformance')
      .select({
        filterByFormula: formula,
        sort: [{ field: 'date', direction: 'desc' }]
      })
      .all();

    return records.map(r => this.formatPerformanceRecord(r));
  }

  // ==========================================================================
  // MARKETING ASSETS
  // ==========================================================================

  async createAsset(params: {
    name: string;
    type: 'image' | 'video' | 'document' | 'landing-page' | 'email-template';
    url: string;
    thumbnailUrl?: string;
    size?: number;
    dimensions?: { width: number; height: number };
    mimeType?: string;
    tags?: string[];
    campaignIds?: string[];
    createdBy: string;
  }): Promise<MarketingAsset> {
    const now = new Date().toISOString();

    const record = await this.base('MarketingAssets').create({
      name: params.name,
      type: params.type,
      url: params.url,
      thumbnailUrl: params.thumbnailUrl,
      size: params.size,
      dimensions: params.dimensions ? JSON.stringify(params.dimensions) : undefined,
      mimeType: params.mimeType,
      tags: JSON.stringify(params.tags || []),
      campaignIds: JSON.stringify(params.campaignIds || []),
      performance: JSON.stringify({ views: 0, clicks: 0, conversions: 0 }),
      createdBy: params.createdBy,
      createdAt: now,
      updatedAt: now
    });

    return this.formatAssetRecord(record);
  }

  async listAssets(filters?: {
    type?: string;
    campaignId?: string;
    tags?: string[];
  }): Promise<MarketingAsset[]> {
    const formula = this.buildAssetFilterFormula(filters);
    const records = await this.base('MarketingAssets')
      .select({
        filterByFormula: formula || undefined,
        sort: [{ field: 'createdAt', direction: 'desc' }]
      })
      .all();

    return records.map(r => this.formatAssetRecord(r));
  }

  async updateAsset(assetId: string, updates: Partial<MarketingAsset>): Promise<MarketingAsset> {
    const updateData: any = { ...updates, updatedAt: new Date().toISOString() };

    if (updates.dimensions) updateData.dimensions = JSON.stringify(updates.dimensions);
    if (updates.tags) updateData.tags = JSON.stringify(updates.tags);
    if (updates.campaignIds) updateData.campaignIds = JSON.stringify(updates.campaignIds);
    if (updates.performance) updateData.performance = JSON.stringify(updates.performance);

    const record = await this.base('MarketingAssets').update(assetId, updateData);
    return this.formatAssetRecord(record);
  }

  // ==========================================================================
  // LEAD MANAGEMENT
  // ==========================================================================

  async createLead(params: {
    campaignId?: string;
    source: string;
    email: string;
    firstName?: string;
    lastName?: string;
    company?: string;
    phone?: string;
    customFields?: Record<string, any>;
    assignedTo?: string;
  }): Promise<Lead> {
    const now = new Date().toISOString();

    const record = await this.base('MarketingLeads').create({
      campaignId: params.campaignId,
      source: params.source,
      email: params.email,
      firstName: params.firstName,
      lastName: params.lastName,
      company: params.company,
      phone: params.phone,
      score: 0,
      status: 'new',
      customFields: params.customFields ? JSON.stringify(params.customFields) : undefined,
      assignedTo: params.assignedTo,
      capturedAt: now,
      createdAt: now,
      updatedAt: now
    });

    return this.formatLeadRecord(record);
  }

  async listLeads(filters?: {
    campaignId?: string;
    status?: string;
    assignedTo?: string;
    minScore?: number;
  }): Promise<Lead[]> {
    const formula = this.buildLeadFilterFormula(filters);
    const records = await this.base('MarketingLeads')
      .select({
        filterByFormula: formula || undefined,
        sort: [{ field: 'score', direction: 'desc' }]
      })
      .all();

    return records.map(r => this.formatLeadRecord(r));
  }

  async updateLead(leadId: string, updates: Partial<Lead>): Promise<Lead> {
    const updateData: any = { ...updates, updatedAt: new Date().toISOString() };
    if (updates.customFields) updateData.customFields = JSON.stringify(updates.customFields);

    const record = await this.base('MarketingLeads').update(leadId, updateData);
    return this.formatLeadRecord(record);
  }

  async updateLeadScore(leadId: string, score: number): Promise<Lead> {
    return this.updateLead(leadId, { score } as any);
  }

  // ==========================================================================
  // ATTRIBUTION
  // ==========================================================================

  async createAttribution(params: {
    leadId?: string;
    customerId?: string;
    touchpoints: Touchpoint[];
    attributionModel: 'first-click' | 'last-click' | 'linear' | 'time-decay' | 'position-based';
    revenue: number;
  }): Promise<Attribution> {
    const now = new Date().toISOString();

    // Calculate weights based on attribution model
    const touchpointsWithWeights = this.calculateAttributionWeights(
      params.touchpoints,
      params.attributionModel
    );

    const record = await this.base('Attributions').create({
      leadId: params.leadId,
      customerId: params.customerId,
      touchpoints: JSON.stringify(touchpointsWithWeights),
      attributionModel: params.attributionModel,
      revenue: params.revenue,
      createdAt: now
    });

    return this.formatAttributionRecord(record);
  }

  async getAttributions(filters?: {
    leadId?: string;
    customerId?: string;
    campaignId?: string;
  }): Promise<Attribution[]> {
    const formula = this.buildAttributionFilterFormula(filters);
    const records = await this.base('Attributions')
      .select({
        filterByFormula: formula || undefined
      })
      .all();

    return records.map(r => this.formatAttributionRecord(r));
  }

  // ==========================================================================
  // UTILITY METHODS
  // ==========================================================================

  private formatCampaignRecord(record: any): Campaign {
    return {
      id: record.id,
      name: record.fields.name,
      description: record.fields.description,
      type: record.fields.type,
      status: record.fields.status,
      budget: record.fields.budget,
      spent: record.fields.spent,
      currency: record.fields.currency,
      startDate: record.fields.startDate,
      endDate: record.fields.endDate,
      targetAudience: JSON.parse(record.fields.targetAudience || '[]'),
      goals: JSON.parse(record.fields.goals || '[]'),
      channels: JSON.parse(record.fields.channels || '[]'),
      creativeAssets: JSON.parse(record.fields.creativeAssets || '[]'),
      trackingParams: record.fields.trackingParams ? JSON.parse(record.fields.trackingParams) : undefined,
      tags: JSON.parse(record.fields.tags || '[]'),
      createdBy: record.fields.createdBy,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt
    };
  }

  private formatAudienceRecord(record: any): Audience {
    return {
      id: record.id,
      name: record.fields.name,
      description: record.fields.description,
      segmentType: record.fields.segmentType,
      criteria: JSON.parse(record.fields.criteria),
      size: record.fields.size,
      isActive: record.fields.isActive,
      tags: JSON.parse(record.fields.tags || '[]'),
      createdBy: record.fields.createdBy,
      lastUpdated: record.fields.lastUpdated,
      createdAt: record.fields.createdAt
    };
  }

  private formatABTestRecord(record: any): ABTest {
    return {
      id: record.id,
      campaignId: record.fields.campaignId,
      name: record.fields.name,
      hypothesis: record.fields.hypothesis,
      status: record.fields.status,
      variants: JSON.parse(record.fields.variants || '[]'),
      trafficSplit: JSON.parse(record.fields.trafficSplit || '[]'),
      startDate: record.fields.startDate,
      endDate: record.fields.endDate,
      confidence: record.fields.confidence,
      winner: record.fields.winner,
      metrics: JSON.parse(record.fields.metrics || '{}'),
      createdBy: record.fields.createdBy,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt
    };
  }

  private formatPerformanceRecord(record: any): CampaignPerformance {
    return {
      id: record.id,
      campaignId: record.fields.campaignId,
      date: record.fields.date,
      impressions: record.fields.impressions,
      clicks: record.fields.clicks,
      conversions: record.fields.conversions,
      revenue: record.fields.revenue,
      spent: record.fields.spent,
      ctr: record.fields.ctr,
      cpc: record.fields.cpc,
      cpa: record.fields.cpa,
      roas: record.fields.roas,
      conversionRate: record.fields.conversionRate,
      createdAt: record.fields.createdAt
    };
  }

  private formatAssetRecord(record: any): MarketingAsset {
    return {
      id: record.id,
      name: record.fields.name,
      type: record.fields.type,
      url: record.fields.url,
      thumbnailUrl: record.fields.thumbnailUrl,
      size: record.fields.size,
      dimensions: record.fields.dimensions ? JSON.parse(record.fields.dimensions) : undefined,
      mimeType: record.fields.mimeType,
      tags: JSON.parse(record.fields.tags || '[]'),
      campaignIds: JSON.parse(record.fields.campaignIds || '[]'),
      performance: JSON.parse(record.fields.performance || '{}'),
      createdBy: record.fields.createdBy,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt
    };
  }

  private formatLeadRecord(record: any): Lead {
    return {
      id: record.id,
      campaignId: record.fields.campaignId,
      source: record.fields.source,
      email: record.fields.email,
      firstName: record.fields.firstName,
      lastName: record.fields.lastName,
      company: record.fields.company,
      phone: record.fields.phone,
      score: record.fields.score,
      status: record.fields.status,
      customFields: record.fields.customFields ? JSON.parse(record.fields.customFields) : undefined,
      assignedTo: record.fields.assignedTo,
      capturedAt: record.fields.capturedAt,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt
    };
  }

  private formatAttributionRecord(record: any): Attribution {
    return {
      id: record.id,
      leadId: record.fields.leadId,
      customerId: record.fields.customerId,
      touchpoints: JSON.parse(record.fields.touchpoints || '[]'),
      attributionModel: record.fields.attributionModel,
      revenue: record.fields.revenue,
      createdAt: record.fields.createdAt
    };
  }

  private buildCampaignFilterFormula(filters?: any): string {
    if (!filters) return '';

    const conditions: string[] = [];

    if (filters.type) conditions.push(`{type} = '${filters.type}'`);
    if (filters.status) conditions.push(`{status} = '${filters.status}'`);
    if (filters.createdBy) conditions.push(`{createdBy} = '${filters.createdBy}'`);

    return conditions.length > 0 ? `AND(${conditions.join(', ')})` : '';
  }

  private buildAssetFilterFormula(filters?: any): string {
    if (!filters) return '';

    const conditions: string[] = [];

    if (filters.type) conditions.push(`{type} = '${filters.type}'`);

    return conditions.length > 0 ? `AND(${conditions.join(', ')})` : '';
  }

  private buildLeadFilterFormula(filters?: any): string {
    if (!filters) return '';

    const conditions: string[] = [];

    if (filters.campaignId) conditions.push(`{campaignId} = '${filters.campaignId}'`);
    if (filters.status) conditions.push(`{status} = '${filters.status}'`);
    if (filters.assignedTo) conditions.push(`{assignedTo} = '${filters.assignedTo}'`);
    if (filters.minScore) conditions.push(`{score} >= ${filters.minScore}`);

    return conditions.length > 0 ? `AND(${conditions.join(', ')})` : '';
  }

  private buildAttributionFilterFormula(filters?: any): string {
    if (!filters) return '';

    const conditions: string[] = [];

    if (filters.leadId) conditions.push(`{leadId} = '${filters.leadId}'`);
    if (filters.customerId) conditions.push(`{customerId} = '${filters.customerId}'`);

    return conditions.length > 0 ? `AND(${conditions.join(', ')})` : '';
  }

  private estimateAudienceSize(criteria: SegmentCriteria): number {
    // Simplified estimation - in real implementation, would query actual data
    return Math.floor(Math.random() * 100000) + 1000;
  }

  private calculateAttributionWeights(
    touchpoints: Touchpoint[],
    model: string
  ): Touchpoint[] {
    const count = touchpoints.length;

    return touchpoints.map((tp, index) => {
      let weight = 0;

      switch (model) {
        case 'first-click':
          weight = index === 0 ? 1 : 0;
          break;
        case 'last-click':
          weight = index === count - 1 ? 1 : 0;
          break;
        case 'linear':
          weight = 1 / count;
          break;
        case 'time-decay':
          weight = Math.pow(2, index) / (Math.pow(2, count) - 1);
          break;
        case 'position-based':
          if (index === 0 || index === count - 1) {
            weight = 0.4;
          } else {
            weight = 0.2 / (count - 2);
          }
          break;
      }

      return { ...tp, weight };
    });
  }
}

export const marketingService = new MarketingService();
export default marketingService;
