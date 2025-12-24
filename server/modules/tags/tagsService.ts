import Airtable from 'airtable';

// ============================================================================
// TypeScript Interfaces
// ============================================================================

export interface Tag {
  id: string;
  name: string;
  slug: string;
  description?: string;
  color?: string;
  category?: string;
  parentId?: string;
  children?: Tag[];
  usageCount: number;
  metadata?: Record<string, any>;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface TagCategory {
  id: string;
  name: string;
  slug: string;
  description?: string;
  color?: string;
  icon?: string;
  isSystem: boolean;
  tags?: Tag[];
  createdAt: string;
  updatedAt: string;
}

export interface TagAssignment {
  id: string;
  tagId: string;
  tag?: Tag;
  entityType: EntityType;
  entityId: string;
  module: ModuleType;
  assignedBy: string;
  assignedAt: string;
}

export type EntityType =
  | 'task'
  | 'customer'
  | 'contact'
  | 'deal'
  | 'ticket'
  | 'document'
  | 'report'
  | 'workflow'
  | 'automation'
  | 'calendar_event'
  | 'integration'
  | 'file'
  | 'conversation'
  | 'campaign'
  | 'knowledge_article'
  | 'custom';

export type ModuleType =
  | 'voice'
  | 'lead-scraper'
  | 'billing'
  | 'communications'
  | 'automation'
  | 'analytics'
  | 'knowledge'
  | 'qa'
  | 'tasks'
  | 'customers'
  | 'users'
  | 'notifications'
  | 'system-admin'
  | 'calendar'
  | 'integrations'
  | 'reporting'
  | 'files'
  | 'workflows'
  | 'settings'
  | 'ai'
  | 'search';

export interface TagSuggestion {
  id: string;
  entityType: EntityType;
  entityId: string;
  suggestedTags: Array<{
    tagId: string;
    tagName: string;
    confidence: number;
    reason: string;
  }>;
  createdAt: string;
}

export interface TagAnalytics {
  id: string;
  period: 'day' | 'week' | 'month' | 'year';
  startDate: string;
  endDate: string;
  metrics: {
    totalTags: number;
    totalAssignments: number;
    uniqueEntities: number;
    avgTagsPerEntity: number;
    newTagsCreated: number;
  };
  popularTags: Array<{
    tagId: string;
    tagName: string;
    usageCount: number;
    trend: 'up' | 'down' | 'stable';
  }>;
  tagsByCategory: Array<{
    category: string;
    count: number;
  }>;
  tagsByModule: Array<{
    module: string;
    count: number;
  }>;
  createdAt: string;
}

export interface TagRule {
  id: string;
  name: string;
  description?: string;
  condition: TagRuleCondition;
  actions: TagRuleAction[];
  isActive: boolean;
  priority: number;
  executionCount: number;
  lastExecutedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TagRuleCondition {
  field: string;
  operator: 'equals' | 'contains' | 'startsWith' | 'endsWith' | 'matches' | 'greaterThan' | 'lessThan';
  value: any;
  logicalOperator?: 'AND' | 'OR';
}

export interface TagRuleAction {
  type: 'add_tag' | 'remove_tag' | 'suggest_tag';
  tagId: string;
}

export interface TagMerge {
  id: string;
  sourceTagIds: string[];
  targetTagId: string;
  mergedBy: string;
  mergedAt: string;
  affectedEntities: number;
}

// ============================================================================
// Service Implementation
// ============================================================================

class TagsService {
  private base: Airtable.Base;
  private tagsCache: Map<string, { data: Tag[]; timestamp: number }> = new Map();
  private categoriesCache: Map<string, { data: TagCategory[]; timestamp: number }> = new Map();
  private CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  constructor() {
    if (!process.env.AIRTABLE_API_KEY || !process.env.AIRTABLE_BASE_ID) {
      throw new Error('Airtable credentials not configured');
    }
    this.base = new Airtable({ apiKey: process.env.AIRTABLE_API_KEY }).base(process.env.AIRTABLE_BASE_ID);
  }

  // ============================================================================
  // Tag Management
  // ============================================================================

  async createTag(data: {
    name: string;
    description?: string;
    color?: string;
    category?: string;
    parentId?: string;
    createdBy: string;
  }): Promise<Tag> {
    const now = new Date().toISOString();
    const slug = this.generateSlug(data.name);

    // Check for existing tag with same slug
    const existing = await this.getTagBySlug(slug);
    if (existing) {
      throw new Error(`Tag with slug "${slug}" already exists`);
    }

    const record = await this.base('Tags').create({
      name: data.name,
      slug,
      description: data.description,
      color: data.color || this.generateRandomColor(),
      category: data.category,
      parentId: data.parentId,
      usageCount: 0,
      metadata: JSON.stringify({}),
      createdBy: data.createdBy,
      createdAt: now,
      updatedAt: now,
    });

    this.tagsCache.clear();
    return this.mapRecordToTag(record);
  }

  async getTag(tagId: string): Promise<Tag | null> {
    try {
      const record = await this.base('Tags').find(tagId);
      return this.mapRecordToTag(record);
    } catch (error: any) {
      return null;
    }
  }

  async getTagBySlug(slug: string): Promise<Tag | null> {
    const records = await this.base('Tags')
      .select({
        filterByFormula: `{slug} = '${slug}'`,
        maxRecords: 1,
      })
      .all();

    return records.length > 0 ? this.mapRecordToTag(records[0]) : null;
  }

  async listTags(filters?: { category?: string; parentId?: string; search?: string }): Promise<Tag[]> {
    const cacheKey = JSON.stringify(filters || {});
    const cached = this.tagsCache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    let formula = '';

    if (filters?.category) {
      formula = `{category} = '${filters.category}'`;
    }

    if (filters?.parentId) {
      const parentFilter = `{parentId} = '${filters.parentId}'`;
      formula = formula ? `AND(${formula}, ${parentFilter})` : parentFilter;
    }

    if (filters?.search) {
      const searchFilter = `OR(FIND('${filters.search}', LOWER({name})), FIND('${filters.search}', LOWER({description})))`;
      formula = formula ? `AND(${formula}, ${searchFilter})` : searchFilter;
    }

    const query = formula
      ? this.base('Tags').select({
          filterByFormula: formula,
          sort: [{ field: 'usageCount', direction: 'desc' }],
        })
      : this.base('Tags').select({
          sort: [{ field: 'usageCount', direction: 'desc' }],
        });

    const records = await query.all();
    const tags = records.map(r => this.mapRecordToTag(r));

    this.tagsCache.set(cacheKey, { data: tags, timestamp: Date.now() });
    return tags;
  }

  async updateTag(
    tagId: string,
    updates: {
      name?: string;
      description?: string;
      color?: string;
      category?: string;
      parentId?: string;
    }
  ): Promise<Tag> {
    const updateData: any = {
      updatedAt: new Date().toISOString(),
    };

    if (updates.name) {
      updateData.name = updates.name;
      updateData.slug = this.generateSlug(updates.name);
    }
    if (updates.description !== undefined) updateData.description = updates.description;
    if (updates.color !== undefined) updateData.color = updates.color;
    if (updates.category !== undefined) updateData.category = updates.category;
    if (updates.parentId !== undefined) updateData.parentId = updates.parentId;

    const record = await this.base('Tags').update(tagId, updateData);
    this.tagsCache.clear();
    return this.mapRecordToTag(record);
  }

  async deleteTag(tagId: string): Promise<void> {
    // Remove all assignments first
    const assignments = await this.getTagAssignments(tagId);
    for (const assignment of assignments) {
      await this.base('TagAssignments').destroy(assignment.id);
    }

    // Delete the tag
    await this.base('Tags').destroy(tagId);
    this.tagsCache.clear();
  }

  async getTagHierarchy(tagId: string): Promise<Tag> {
    const tag = await this.getTag(tagId);
    if (!tag) {
      throw new Error('Tag not found');
    }

    // Get children
    const children = await this.listTags({ parentId: tagId });
    tag.children = children;

    return tag;
  }

  // ============================================================================
  // Tag Categories
  // ============================================================================

  async createCategory(data: {
    name: string;
    description?: string;
    color?: string;
    icon?: string;
    isSystem?: boolean;
  }): Promise<TagCategory> {
    const now = new Date().toISOString();
    const slug = this.generateSlug(data.name);

    const record = await this.base('TagCategories').create({
      name: data.name,
      slug,
      description: data.description,
      color: data.color || this.generateRandomColor(),
      icon: data.icon,
      isSystem: data.isSystem ?? false,
      createdAt: now,
      updatedAt: now,
    });

    this.categoriesCache.clear();
    return this.mapRecordToCategory(record);
  }

  async listCategories(): Promise<TagCategory[]> {
    const cacheKey = 'all';
    const cached = this.categoriesCache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    const records = await this.base('TagCategories')
      .select({ sort: [{ field: 'name', direction: 'asc' }] })
      .all();

    const categories = records.map(r => this.mapRecordToCategory(r));

    // Populate tags for each category
    for (const category of categories) {
      category.tags = await this.listTags({ category: category.name });
    }

    this.categoriesCache.set(cacheKey, { data: categories, timestamp: Date.now() });
    return categories;
  }

  async deleteCategory(categoryId: string): Promise<void> {
    const category = await this.base('TagCategories').find(categoryId);
    if (this.mapRecordToCategory(category).isSystem) {
      throw new Error('Cannot delete system category');
    }

    await this.base('TagCategories').destroy(categoryId);
    this.categoriesCache.clear();
  }

  // ============================================================================
  // Tag Assignments
  // ============================================================================

  async assignTag(data: {
    tagId: string;
    entityType: EntityType;
    entityId: string;
    module: ModuleType;
    assignedBy: string;
  }): Promise<TagAssignment> {
    // Check if assignment already exists
    const existing = await this.base('TagAssignments')
      .select({
        filterByFormula: `AND({tagId} = '${data.tagId}', {entityId} = '${data.entityId}')`,
        maxRecords: 1,
      })
      .all();

    if (existing.length > 0) {
      return this.mapRecordToAssignment(existing[0]);
    }

    const record = await this.base('TagAssignments').create({
      tagId: data.tagId,
      entityType: data.entityType,
      entityId: data.entityId,
      module: data.module,
      assignedBy: data.assignedBy,
      assignedAt: new Date().toISOString(),
    });

    // Increment usage count
    const tag = await this.getTag(data.tagId);
    if (tag) {
      await this.base('Tags').update(data.tagId, {
        usageCount: tag.usageCount + 1,
      });
      this.tagsCache.clear();
    }

    return this.mapRecordToAssignment(record);
  }

  async removeTag(data: { tagId: string; entityId: string }): Promise<void> {
    const records = await this.base('TagAssignments')
      .select({
        filterByFormula: `AND({tagId} = '${data.tagId}', {entityId} = '${data.entityId}')`,
      })
      .all();

    for (const record of records) {
      await this.base('TagAssignments').destroy(record.id);
    }

    // Decrement usage count
    const tag = await this.getTag(data.tagId);
    if (tag && tag.usageCount > 0) {
      await this.base('Tags').update(data.tagId, {
        usageCount: tag.usageCount - 1,
      });
      this.tagsCache.clear();
    }
  }

  async getEntityTags(entityId: string): Promise<TagAssignment[]> {
    const records = await this.base('TagAssignments')
      .select({
        filterByFormula: `{entityId} = '${entityId}'`,
      })
      .all();

    const assignments = records.map(r => this.mapRecordToAssignment(r));

    // Populate tag details
    for (const assignment of assignments) {
      assignment.tag = await this.getTag(assignment.tagId);
    }

    return assignments;
  }

  async getTagAssignments(tagId: string): Promise<TagAssignment[]> {
    const records = await this.base('TagAssignments')
      .select({
        filterByFormula: `{tagId} = '${tagId}'`,
      })
      .all();

    return records.map(r => this.mapRecordToAssignment(r));
  }

  async bulkAssignTags(data: {
    entityType: EntityType;
    entityId: string;
    module: ModuleType;
    tagIds: string[];
    assignedBy: string;
  }): Promise<TagAssignment[]> {
    const assignments: TagAssignment[] = [];

    for (const tagId of data.tagIds) {
      const assignment = await this.assignTag({
        tagId,
        entityType: data.entityType,
        entityId: data.entityId,
        module: data.module,
        assignedBy: data.assignedBy,
      });
      assignments.push(assignment);
    }

    return assignments;
  }

  // ============================================================================
  // Tag Suggestions
  // ============================================================================

  async getSuggestedTags(params: { entityType: EntityType; entityId: string; limit?: number }): Promise<TagSuggestion> {
    const limit = params.limit ?? 10;

    // Simulate tag suggestions based on similar entities
    const suggestedTags = [];

    // Get popular tags for this entity type
    const assignments = await this.base('TagAssignments')
      .select({
        filterByFormula: `{entityType} = '${params.entityType}'`,
      })
      .all();

    const tagCounts = new Map<string, number>();
    for (const record of assignments) {
      const tagId = record.fields.tagId as string;
      tagCounts.set(tagId, (tagCounts.get(tagId) || 0) + 1);
    }

    // Sort by count and get top tags
    const sortedTags = Array.from(tagCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, limit);

    for (const [tagId, count] of sortedTags) {
      const tag = await this.getTag(tagId);
      if (tag) {
        suggestedTags.push({
          tagId: tag.id,
          tagName: tag.name,
          confidence: Math.min(0.95, count / 100),
          reason: `Popular tag for ${params.entityType}`,
        });
      }
    }

    return {
      id: `suggestion_${Date.now()}`,
      entityType: params.entityType,
      entityId: params.entityId,
      suggestedTags,
      createdAt: new Date().toISOString(),
    };
  }

  // ============================================================================
  // Tag Analytics
  // ============================================================================

  async getAnalytics(params: {
    period: 'day' | 'week' | 'month' | 'year';
    startDate?: string;
    endDate?: string;
  }): Promise<TagAnalytics> {
    const now = new Date();
    let startDate: string = params.startDate || now.toISOString();
    let endDate: string = params.endDate || now.toISOString();

    // Get all tags and assignments
    const tags = await this.listTags();
    const allAssignments = await this.base('TagAssignments').select().all();

    // Calculate metrics
    const uniqueEntities = new Set(allAssignments.map(r => r.fields.entityId)).size;
    const avgTagsPerEntity = allAssignments.length / (uniqueEntities || 1);

    // Popular tags
    const tagUsage = new Map<string, number>();
    for (const record of allAssignments) {
      const tagId = record.fields.tagId as string;
      tagUsage.set(tagId, (tagUsage.get(tagId) || 0) + 1);
    }

    const popularTags = Array.from(tagUsage.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([tagId, count]) => {
        const tag = tags.find(t => t.id === tagId);
        return {
          tagId,
          tagName: tag?.name || 'Unknown',
          usageCount: count,
          trend: Math.random() > 0.5 ? 'up' : Math.random() > 0.5 ? 'down' : ('stable' as 'up' | 'down' | 'stable'),
        };
      });

    // Tags by category
    const categoryMap = new Map<string, number>();
    for (const tag of tags) {
      if (tag.category) {
        categoryMap.set(tag.category, (categoryMap.get(tag.category) || 0) + 1);
      }
    }

    const tagsByCategory = Array.from(categoryMap.entries()).map(([category, count]) => ({
      category,
      count,
    }));

    // Tags by module
    const moduleMap = new Map<string, number>();
    for (const record of allAssignments) {
      const module = record.fields.module as string;
      moduleMap.set(module, (moduleMap.get(module) || 0) + 1);
    }

    const tagsByModule = Array.from(moduleMap.entries()).map(([module, count]) => ({
      module,
      count,
    }));

    return {
      id: `analytics_${Date.now()}`,
      period: params.period,
      startDate,
      endDate,
      metrics: {
        totalTags: tags.length,
        totalAssignments: allAssignments.length,
        uniqueEntities,
        avgTagsPerEntity,
        newTagsCreated: Math.floor(tags.length * 0.1),
      },
      popularTags,
      tagsByCategory,
      tagsByModule,
      createdAt: now.toISOString(),
    };
  }

  // ============================================================================
  // Tag Operations
  // ============================================================================

  async mergeTags(params: { sourceTagIds: string[]; targetTagId: string; mergedBy: string }): Promise<TagMerge> {
    let affectedEntities = 0;

    // Reassign all assignments from source tags to target tag
    for (const sourceTagId of params.sourceTagIds) {
      const assignments = await this.getTagAssignments(sourceTagId);

      for (const assignment of assignments) {
        // Check if target tag already assigned to this entity
        const existingAssignment = await this.base('TagAssignments')
          .select({
            filterByFormula: `AND({tagId} = '${params.targetTagId}', {entityId} = '${assignment.entityId}')`,
            maxRecords: 1,
          })
          .all();

        if (existingAssignment.length === 0) {
          // Create new assignment with target tag
          await this.assignTag({
            tagId: params.targetTagId,
            entityType: assignment.entityType,
            entityId: assignment.entityId,
            module: assignment.module,
            assignedBy: params.mergedBy,
          });
        }

        // Remove old assignment
        await this.base('TagAssignments').destroy(assignment.id);
        affectedEntities++;
      }

      // Delete source tag
      await this.base('Tags').destroy(sourceTagId);
    }

    this.tagsCache.clear();

    return {
      id: `merge_${Date.now()}`,
      sourceTagIds: params.sourceTagIds,
      targetTagId: params.targetTagId,
      mergedBy: params.mergedBy,
      mergedAt: new Date().toISOString(),
      affectedEntities,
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

  private generateRandomColor(): string {
    const colors = [
      '#3b82f6',
      '#8b5cf6',
      '#ec4899',
      '#f43f5e',
      '#f97316',
      '#f59e0b',
      '#eab308',
      '#84cc16',
      '#22c55e',
      '#10b981',
      '#14b8a6',
      '#06b6d4',
      '#0ea5e9',
      '#6366f1',
      '#a855f7',
    ];
    return colors[Math.floor(Math.random() * colors.length)];
  }

  private mapRecordToTag(record: any): Tag {
    return {
      id: record.id,
      name: record.fields.name,
      slug: record.fields.slug,
      description: record.fields.description,
      color: record.fields.color,
      category: record.fields.category,
      parentId: record.fields.parentId,
      usageCount: record.fields.usageCount ?? 0,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {},
      createdBy: record.fields.createdBy,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private mapRecordToCategory(record: any): TagCategory {
    return {
      id: record.id,
      name: record.fields.name,
      slug: record.fields.slug,
      description: record.fields.description,
      color: record.fields.color,
      icon: record.fields.icon,
      isSystem: record.fields.isSystem ?? false,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private mapRecordToAssignment(record: any): TagAssignment {
    return {
      id: record.id,
      tagId: record.fields.tagId,
      entityType: record.fields.entityType,
      entityId: record.fields.entityId,
      module: record.fields.module,
      assignedBy: record.fields.assignedBy,
      assignedAt: record.fields.assignedAt,
    };
  }

  async clearCache(): Promise<void> {
    this.tagsCache.clear();
    this.categoriesCache.clear();
  }
}

export const tagsService = new TagsService();
