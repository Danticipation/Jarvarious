import Airtable from 'airtable';

// ============================================================================
// TypeScript Interfaces
// ============================================================================

export interface Template {
  id: string;
  name: string;
  slug: string;
  description?: string;
  type: TemplateType;
  category?: string;
  content: string;
  variables: TemplateVariable[];
  metadata?: Record<string, any>;
  isPublic: boolean;
  isSystem: boolean;
  usageCount: number;
  version: number;
  status: 'draft' | 'active' | 'archived';
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export type TemplateType =
  | 'email'
  | 'document'
  | 'workflow'
  | 'report'
  | 'message'
  | 'contract'
  | 'proposal'
  | 'invoice'
  | 'notification'
  | 'sms'
  | 'letter'
  | 'form'
  | 'custom';

export interface TemplateVariable {
  name: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'boolean' | 'array' | 'object';
  defaultValue?: any;
  required: boolean;
  description?: string;
  validation?: {
    pattern?: string;
    min?: number;
    max?: number;
    options?: string[];
  };
}

export interface TemplateVersion {
  id: string;
  templateId: string;
  version: number;
  content: string;
  variables: TemplateVariable[];
  changeDescription?: string;
  createdBy: string;
  createdAt: string;
}

export interface TemplateCategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
  icon?: string;
  templates?: Template[];
  createdAt: string;
  updatedAt: string;
}

export interface TemplateRender {
  id: string;
  templateId: string;
  template?: Template;
  variables: Record<string, any>;
  renderedContent: string;
  format?: 'html' | 'text' | 'markdown' | 'pdf';
  metadata?: Record<string, any>;
  renderedBy: string;
  renderedAt: string;
}

export interface TemplateUsage {
  id: string;
  templateId: string;
  template?: Template;
  usedBy: string;
  context?: {
    module?: string;
    entityType?: string;
    entityId?: string;
  };
  variables: Record<string, any>;
  result?: 'success' | 'error';
  errorMessage?: string;
  usedAt: string;
}

export interface TemplateAnalytics {
  id: string;
  templateId?: string;
  period: 'day' | 'week' | 'month' | 'year';
  startDate: string;
  endDate: string;
  metrics: {
    totalUsage: number;
    uniqueUsers: number;
    avgUsagePerDay: number;
    successRate: number;
    mostUsedTemplates: Array<{
      templateId: string;
      templateName: string;
      count: number;
    }>;
    usageByType: Array<{
      type: TemplateType;
      count: number;
    }>;
  };
  createdAt: string;
}

// ============================================================================
// Service Implementation
// ============================================================================

class TemplatesService {
  private base: Airtable.Base;
  private templatesCache: Map<string, { data: Template[]; timestamp: number }> = new Map();
  private categoriesCache: Map<string, { data: TemplateCategory[]; timestamp: number }> = new Map();
  private CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  constructor() {
    if (!process.env.AIRTABLE_API_KEY || !process.env.AIRTABLE_BASE_ID) {
      throw new Error('Airtable credentials not configured');
    }
    this.base = new Airtable({ apiKey: process.env.AIRTABLE_API_KEY }).base(process.env.AIRTABLE_BASE_ID);
  }

  // ============================================================================
  // Template Management
  // ============================================================================

  async createTemplate(data: {
    name: string;
    description?: string;
    type: TemplateType;
    category?: string;
    content: string;
    variables?: TemplateVariable[];
    isPublic?: boolean;
    isSystem?: boolean;
    status?: 'draft' | 'active' | 'archived';
    createdBy: string;
  }): Promise<Template> {
    const now = new Date().toISOString();
    const slug = this.generateSlug(data.name);

    const record = await this.base('Templates').create({
      name: data.name,
      slug,
      description: data.description,
      type: data.type,
      category: data.category,
      content: data.content,
      variables: JSON.stringify(data.variables || []),
      metadata: JSON.stringify({}),
      isPublic: data.isPublic ?? false,
      isSystem: data.isSystem ?? false,
      usageCount: 0,
      version: 1,
      status: data.status || 'draft',
      createdBy: data.createdBy,
      createdAt: now,
      updatedAt: now,
    });

    // Create initial version
    await this.createVersion({
      templateId: record.id,
      version: 1,
      content: data.content,
      variables: data.variables || [],
      changeDescription: 'Initial version',
      createdBy: data.createdBy,
    });

    this.templatesCache.clear();
    return this.mapRecordToTemplate(record);
  }

  async getTemplate(templateId: string): Promise<Template | null> {
    try {
      const record = await this.base('Templates').find(templateId);
      return this.mapRecordToTemplate(record);
    } catch (error: any) {
      return null;
    }
  }

  async getTemplateBySlug(slug: string): Promise<Template | null> {
    const records = await this.base('Templates')
      .select({
        filterByFormula: `{slug} = '${slug}'`,
        maxRecords: 1,
      })
      .all();

    return records.length > 0 ? this.mapRecordToTemplate(records[0]) : null;
  }

  async listTemplates(filters?: {
    type?: TemplateType;
    category?: string;
    status?: 'draft' | 'active' | 'archived';
    isPublic?: boolean;
    createdBy?: string;
    search?: string;
  }): Promise<Template[]> {
    const cacheKey = JSON.stringify(filters || {});
    const cached = this.templatesCache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    let formula = '';

    if (filters?.type) {
      formula = `{type} = '${filters.type}'`;
    }

    if (filters?.category) {
      const categoryFilter = `{category} = '${filters.category}'`;
      formula = formula ? `AND(${formula}, ${categoryFilter})` : categoryFilter;
    }

    if (filters?.status) {
      const statusFilter = `{status} = '${filters.status}'`;
      formula = formula ? `AND(${formula}, ${statusFilter})` : statusFilter;
    }

    if (filters?.isPublic !== undefined) {
      const publicFilter = `{isPublic} = ${filters.isPublic ? 'TRUE()' : 'FALSE()'}`;
      formula = formula ? `AND(${formula}, ${publicFilter})` : publicFilter;
    }

    if (filters?.createdBy) {
      const creatorFilter = `{createdBy} = '${filters.createdBy}'`;
      formula = formula ? `AND(${formula}, ${creatorFilter})` : creatorFilter;
    }

    if (filters?.search) {
      const searchFilter = `OR(FIND('${filters.search}', LOWER({name})), FIND('${filters.search}', LOWER({description})))`;
      formula = formula ? `AND(${formula}, ${searchFilter})` : searchFilter;
    }

    const query = formula
      ? this.base('Templates').select({
          filterByFormula: formula,
          sort: [{ field: 'usageCount', direction: 'desc' }],
        })
      : this.base('Templates').select({
          sort: [{ field: 'usageCount', direction: 'desc' }],
        });

    const records = await query.all();
    const templates = records.map(r => this.mapRecordToTemplate(r));

    this.templatesCache.set(cacheKey, { data: templates, timestamp: Date.now() });
    return templates;
  }

  async updateTemplate(
    templateId: string,
    updates: {
      name?: string;
      description?: string;
      content?: string;
      variables?: TemplateVariable[];
      category?: string;
      status?: 'draft' | 'active' | 'archived';
      isPublic?: boolean;
      changeDescription?: string;
      updatedBy: string;
    }
  ): Promise<Template> {
    const template = await this.getTemplate(templateId);
    if (!template) {
      throw new Error('Template not found');
    }

    const updateData: any = {
      updatedAt: new Date().toISOString(),
    };

    if (updates.name) {
      updateData.name = updates.name;
      updateData.slug = this.generateSlug(updates.name);
    }
    if (updates.description !== undefined) updateData.description = updates.description;
    if (updates.category !== undefined) updateData.category = updates.category;
    if (updates.status !== undefined) updateData.status = updates.status;
    if (updates.isPublic !== undefined) updateData.isPublic = updates.isPublic;

    // If content or variables changed, create new version
    if (updates.content || updates.variables) {
      const newVersion = template.version + 1;
      updateData.version = newVersion;

      if (updates.content) {
        updateData.content = updates.content;
      }
      if (updates.variables) {
        updateData.variables = JSON.stringify(updates.variables);
      }

      await this.createVersion({
        templateId,
        version: newVersion,
        content: updates.content || template.content,
        variables: updates.variables || template.variables,
        changeDescription: updates.changeDescription || 'Updated template',
        createdBy: updates.updatedBy,
      });
    }

    const record = await this.base('Templates').update(templateId, updateData);
    this.templatesCache.clear();
    return this.mapRecordToTemplate(record);
  }

  async deleteTemplate(templateId: string): Promise<void> {
    const template = await this.getTemplate(templateId);
    if (template?.isSystem) {
      throw new Error('Cannot delete system template');
    }

    await this.base('Templates').destroy(templateId);
    this.templatesCache.clear();
  }

  async duplicateTemplate(
    templateId: string,
    data: {
      name: string;
      createdBy: string;
    }
  ): Promise<Template> {
    const original = await this.getTemplate(templateId);
    if (!original) {
      throw new Error('Template not found');
    }

    return this.createTemplate({
      name: data.name,
      description: original.description,
      type: original.type,
      category: original.category,
      content: original.content,
      variables: original.variables,
      isPublic: false,
      status: 'draft',
      createdBy: data.createdBy,
    });
  }

  // ============================================================================
  // Template Versions
  // ============================================================================

  private async createVersion(data: {
    templateId: string;
    version: number;
    content: string;
    variables: TemplateVariable[];
    changeDescription?: string;
    createdBy: string;
  }): Promise<TemplateVersion> {
    const record = await this.base('TemplateVersions').create({
      templateId: data.templateId,
      version: data.version,
      content: data.content,
      variables: JSON.stringify(data.variables),
      changeDescription: data.changeDescription,
      createdBy: data.createdBy,
      createdAt: new Date().toISOString(),
    });

    return this.mapRecordToVersion(record);
  }

  async getTemplateVersions(templateId: string): Promise<TemplateVersion[]> {
    const records = await this.base('TemplateVersions')
      .select({
        filterByFormula: `{templateId} = '${templateId}'`,
        sort: [{ field: 'version', direction: 'desc' }],
      })
      .all();

    return records.map(r => this.mapRecordToVersion(r));
  }

  async getTemplateVersion(templateId: string, version: number): Promise<TemplateVersion | null> {
    const records = await this.base('TemplateVersions')
      .select({
        filterByFormula: `AND({templateId} = '${templateId}', {version} = ${version})`,
        maxRecords: 1,
      })
      .all();

    return records.length > 0 ? this.mapRecordToVersion(records[0]) : null;
  }

  // ============================================================================
  // Template Categories
  // ============================================================================

  async createCategory(data: { name: string; description?: string; icon?: string }): Promise<TemplateCategory> {
    const now = new Date().toISOString();
    const slug = this.generateSlug(data.name);

    const record = await this.base('TemplateCategories').create({
      name: data.name,
      slug,
      description: data.description,
      icon: data.icon,
      createdAt: now,
      updatedAt: now,
    });

    this.categoriesCache.clear();
    return this.mapRecordToCategory(record);
  }

  async listCategories(): Promise<TemplateCategory[]> {
    const cacheKey = 'all';
    const cached = this.categoriesCache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    const records = await this.base('TemplateCategories')
      .select({ sort: [{ field: 'name', direction: 'asc' }] })
      .all();

    const categories = records.map(r => this.mapRecordToCategory(r));

    // Populate templates for each category
    for (const category of categories) {
      category.templates = await this.listTemplates({ category: category.name });
    }

    this.categoriesCache.set(cacheKey, { data: categories, timestamp: Date.now() });
    return categories;
  }

  async deleteCategory(categoryId: string): Promise<void> {
    await this.base('TemplateCategories').destroy(categoryId);
    this.categoriesCache.clear();
  }

  // ============================================================================
  // Template Rendering
  // ============================================================================

  async renderTemplate(params: {
    templateId: string;
    variables: Record<string, any>;
    format?: 'html' | 'text' | 'markdown' | 'pdf';
    renderedBy: string;
  }): Promise<TemplateRender> {
    const template = await this.getTemplate(params.templateId);
    if (!template) {
      throw new Error('Template not found');
    }

    // Validate required variables
    for (const variable of template.variables) {
      if (variable.required && !params.variables[variable.name]) {
        throw new Error(`Missing required variable: ${variable.name}`);
      }
    }

    // Render template with variables
    let renderedContent = template.content;
    for (const [key, value] of Object.entries(params.variables)) {
      const regex = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
      renderedContent = renderedContent.replace(regex, String(value));
    }

    const now = new Date().toISOString();
    const record = await this.base('TemplateRenders').create({
      templateId: params.templateId,
      variables: JSON.stringify(params.variables),
      renderedContent,
      format: params.format || 'html',
      metadata: JSON.stringify({}),
      renderedBy: params.renderedBy,
      renderedAt: now,
    });

    // Increment usage count
    await this.base('Templates').update(params.templateId, {
      usageCount: template.usageCount + 1,
    });
    this.templatesCache.clear();

    const render = this.mapRecordToRender(record);
    render.template = template;
    return render;
  }

  async previewTemplate(params: { content: string; variables: Record<string, any> }): Promise<string> {
    let renderedContent = params.content;
    for (const [key, value] of Object.entries(params.variables)) {
      const regex = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
      renderedContent = renderedContent.replace(regex, String(value));
    }
    return renderedContent;
  }

  // ============================================================================
  // Template Usage Tracking
  // ============================================================================

  async recordUsage(data: {
    templateId: string;
    usedBy: string;
    context?: {
      module?: string;
      entityType?: string;
      entityId?: string;
    };
    variables: Record<string, any>;
    result?: 'success' | 'error';
    errorMessage?: string;
  }): Promise<TemplateUsage> {
    const record = await this.base('TemplateUsage').create({
      templateId: data.templateId,
      usedBy: data.usedBy,
      context: data.context ? JSON.stringify(data.context) : undefined,
      variables: JSON.stringify(data.variables),
      result: data.result || 'success',
      errorMessage: data.errorMessage,
      usedAt: new Date().toISOString(),
    });

    return this.mapRecordToUsage(record);
  }

  async getTemplateUsage(templateId: string, limit = 100): Promise<TemplateUsage[]> {
    const records = await this.base('TemplateUsage')
      .select({
        filterByFormula: `{templateId} = '${templateId}'`,
        sort: [{ field: 'usedAt', direction: 'desc' }],
        maxRecords: limit,
      })
      .all();

    const usages = records.map(r => this.mapRecordToUsage(r));

    // Populate template details
    const template = await this.getTemplate(templateId);
    for (const usage of usages) {
      usage.template = template;
    }

    return usages;
  }

  // ============================================================================
  // Template Analytics
  // ============================================================================

  async getAnalytics(params: {
    templateId?: string;
    period: 'day' | 'week' | 'month' | 'year';
    startDate?: string;
    endDate?: string;
  }): Promise<TemplateAnalytics> {
    const now = new Date();
    let startDate: string = params.startDate || now.toISOString();
    let endDate: string = params.endDate || now.toISOString();

    // Get all templates and usage
    const templates = await this.listTemplates();
    const allUsage = await this.base('TemplateUsage').select().all();

    // Filter by template if specified
    const filteredUsage = params.templateId
      ? allUsage.filter(r => r.fields.templateId === params.templateId)
      : allUsage;

    // Calculate metrics
    const uniqueUsers = new Set(filteredUsage.map(r => r.fields.usedBy)).size;
    const successfulUsage = filteredUsage.filter(r => r.fields.result === 'success').length;
    const successRate = filteredUsage.length > 0 ? successfulUsage / filteredUsage.length : 0;

    // Most used templates
    const templateUsageMap = new Map<string, number>();
    for (const usage of allUsage) {
      const templateId = usage.fields.templateId as string;
      templateUsageMap.set(templateId, (templateUsageMap.get(templateId) || 0) + 1);
    }

    const mostUsedTemplates = Array.from(templateUsageMap.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([templateId, count]) => {
        const template = templates.find(t => t.id === templateId);
        return {
          templateId,
          templateName: template?.name || 'Unknown',
          count,
        };
      });

    // Usage by type
    const typeUsageMap = new Map<TemplateType, number>();
    for (const usage of filteredUsage) {
      const template = templates.find(t => t.id === usage.fields.templateId);
      if (template) {
        typeUsageMap.set(template.type, (typeUsageMap.get(template.type) || 0) + 1);
      }
    }

    const usageByType = Array.from(typeUsageMap.entries()).map(([type, count]) => ({
      type,
      count,
    }));

    return {
      id: `analytics_${Date.now()}`,
      templateId: params.templateId,
      period: params.period,
      startDate,
      endDate,
      metrics: {
        totalUsage: filteredUsage.length,
        uniqueUsers,
        avgUsagePerDay: filteredUsage.length / 30,
        successRate,
        mostUsedTemplates,
        usageByType,
      },
      createdAt: now.toISOString(),
    };
  }

  // ============================================================================
  // Helper Methods
  // ============================================================================

  private generateSlug(text: string): string {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/[\s_-]+/g, '-')
      .replace(/^-+|-+$/g, '');
  }

  private mapRecordToTemplate(record: any): Template {
    return {
      id: record.id,
      name: record.fields.name,
      slug: record.fields.slug,
      description: record.fields.description,
      type: record.fields.type,
      category: record.fields.category,
      content: record.fields.content,
      variables: record.fields.variables ? JSON.parse(record.fields.variables) : [],
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {},
      isPublic: record.fields.isPublic ?? false,
      isSystem: record.fields.isSystem ?? false,
      usageCount: record.fields.usageCount ?? 0,
      version: record.fields.version ?? 1,
      status: record.fields.status || 'draft',
      createdBy: record.fields.createdBy,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private mapRecordToVersion(record: any): TemplateVersion {
    return {
      id: record.id,
      templateId: record.fields.templateId,
      version: record.fields.version,
      content: record.fields.content,
      variables: record.fields.variables ? JSON.parse(record.fields.variables) : [],
      changeDescription: record.fields.changeDescription,
      createdBy: record.fields.createdBy,
      createdAt: record.fields.createdAt,
    };
  }

  private mapRecordToCategory(record: any): TemplateCategory {
    return {
      id: record.id,
      name: record.fields.name,
      slug: record.fields.slug,
      description: record.fields.description,
      icon: record.fields.icon,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private mapRecordToRender(record: any): TemplateRender {
    return {
      id: record.id,
      templateId: record.fields.templateId,
      variables: record.fields.variables ? JSON.parse(record.fields.variables) : {},
      renderedContent: record.fields.renderedContent,
      format: record.fields.format,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {},
      renderedBy: record.fields.renderedBy,
      renderedAt: record.fields.renderedAt,
    };
  }

  private mapRecordToUsage(record: any): TemplateUsage {
    return {
      id: record.id,
      templateId: record.fields.templateId,
      usedBy: record.fields.usedBy,
      context: record.fields.context ? JSON.parse(record.fields.context) : undefined,
      variables: record.fields.variables ? JSON.parse(record.fields.variables) : {},
      result: record.fields.result,
      errorMessage: record.fields.errorMessage,
      usedAt: record.fields.usedAt,
    };
  }

  async clearCache(): Promise<void> {
    this.templatesCache.clear();
    this.categoriesCache.clear();
  }
}

export const templatesService = new TemplatesService();
