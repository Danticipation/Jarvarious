import Airtable from 'airtable';

// ============================================================================
// TypeScript Interfaces
// ============================================================================

export interface SearchQuery {
  id: string;
  userId: string;
  query: string;
  filters?: SearchFilters;
  sort?: SearchSort;
  page?: number;
  pageSize?: number;
  facets?: string[];
  createdAt: string;
}

export interface SearchFilters {
  modules?: string[];
  types?: string[];
  dateRange?: {
    field: string;
    start?: string;
    end?: string;
  };
  status?: string[];
  tags?: string[];
  customFilters?: Record<string, any>;
}

export interface SearchSort {
  field: string;
  direction: 'asc' | 'desc';
}

export interface SearchResult {
  id: string;
  queryId: string;
  results: SearchResultItem[];
  totalCount: number;
  page: number;
  pageSize: number;
  facets?: SearchFacet[];
  executionTime: number; // ms
  createdAt: string;
}

export interface SearchResultItem {
  id: string;
  module: string;
  type: string;
  title: string;
  description?: string;
  url: string;
  score: number; // Relevance score 0-1
  highlights?: SearchHighlight[];
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt?: string;
}

export interface SearchHighlight {
  field: string;
  snippet: string;
  positions: number[];
}

export interface SearchFacet {
  field: string;
  values: Array<{
    value: string;
    count: number;
  }>;
}

export interface SearchIndex {
  id: string;
  module: string;
  type: string;
  status: 'active' | 'building' | 'failed' | 'paused';
  documentCount: number;
  lastIndexedAt?: string;
  config: IndexConfig;
  createdAt: string;
  updatedAt: string;
}

export interface IndexConfig {
  fields: IndexField[];
  boost?: Record<string, number>; // Field boost factors
  analyzer?: 'standard' | 'english' | 'simple' | 'whitespace';
  filters?: string[]; // Pre-indexing filters
}

export interface IndexField {
  name: string;
  type: 'text' | 'keyword' | 'number' | 'date' | 'boolean';
  indexed: boolean;
  stored: boolean;
  boost?: number;
}

export interface SavedSearch {
  id: string;
  userId: string;
  name: string;
  description?: string;
  query: string;
  filters?: SearchFilters;
  sort?: SearchSort;
  isPublic: boolean;
  alertEnabled: boolean;
  alertFrequency?: 'realtime' | 'hourly' | 'daily' | 'weekly';
  lastExecutedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface SearchSuggestion {
  id: string;
  query: string;
  type: 'autocomplete' | 'correction' | 'related';
  suggestions: string[];
  score: number;
  createdAt: string;
}

export interface SearchAnalytics {
  id: string;
  period: 'hour' | 'day' | 'week' | 'month';
  startDate: string;
  endDate: string;
  metrics: {
    totalSearches: number;
    uniqueUsers: number;
    avgResultsPerSearch: number;
    avgExecutionTime: number;
    zeroResultsRate: number;
    clickThroughRate: number;
  };
  topQueries: Array<{
    query: string;
    count: number;
    avgPosition: number;
  }>;
  topModules: Array<{
    module: string;
    count: number;
  }>;
  createdAt: string;
}

export interface SearchHistory {
  id: string;
  userId: string;
  query: string;
  filters?: SearchFilters;
  resultsCount: number;
  clickedResults?: string[];
  executionTime: number;
  createdAt: string;
}

export type SearchModule =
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
  | 'ai';

// ============================================================================
// Service Implementation
// ============================================================================

class SearchService {
  private base: Airtable.Base;
  private indexCache: Map<string, { data: SearchIndex[]; timestamp: number }> = new Map();
  private suggestionCache: Map<string, { data: SearchSuggestion; timestamp: number }> = new Map();
  private CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  constructor() {
    if (!process.env.AIRTABLE_API_KEY || !process.env.AIRTABLE_BASE_ID) {
      throw new Error('Airtable credentials not configured');
    }
    this.base = new Airtable({ apiKey: process.env.AIRTABLE_API_KEY }).base(process.env.AIRTABLE_BASE_ID);
  }

  // ============================================================================
  // Search Execution
  // ============================================================================

  async search(params: {
    userId: string;
    query: string;
    filters?: SearchFilters;
    sort?: SearchSort;
    page?: number;
    pageSize?: number;
    facets?: string[];
  }): Promise<SearchResult> {
    const startTime = Date.now();
    const now = new Date().toISOString();

    // Create search query record
    const queryRecord = await this.base('SearchQueries').create({
      userId: params.userId,
      query: params.query,
      filters: params.filters ? JSON.stringify(params.filters) : undefined,
      sort: params.sort ? JSON.stringify(params.sort) : undefined,
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 20,
      facets: params.facets ? JSON.stringify(params.facets) : undefined,
      createdAt: now,
    });

    // Simulate search execution (in production, integrate with Elasticsearch/Algolia)
    const results = await this.executeSearch(params);
    const facets = params.facets ? await this.computeFacets(params.facets, params.filters) : undefined;

    const executionTime = Date.now() - startTime;

    // Record search history
    await this.recordSearchHistory({
      userId: params.userId,
      query: params.query,
      filters: params.filters,
      resultsCount: results.length,
      executionTime,
    });

    return {
      id: queryRecord.id,
      queryId: queryRecord.id,
      results,
      totalCount: results.length,
      page: params.page ?? 1,
      pageSize: params.pageSize ?? 20,
      facets,
      executionTime,
      createdAt: now,
    };
  }

  private async executeSearch(params: {
    query: string;
    filters?: SearchFilters;
    sort?: SearchSort;
    page?: number;
    pageSize?: number;
  }): Promise<SearchResultItem[]> {
    // Simulate search results (in production, query actual search index)
    const mockResults: SearchResultItem[] = [];
    const modules: SearchModule[] = (params.filters?.modules as SearchModule[]) || this.getAllModules();
    const resultCount = 15 + Math.floor(Math.random() * 30);

    for (let i = 0; i < resultCount; i++) {
      const module = modules[Math.floor(Math.random() * modules.length)];
      mockResults.push({
        id: `result_${Date.now()}_${i}`,
        module,
        type: this.getRandomType(module),
        title: `${params.query} - Result ${i + 1}`,
        description: `This is a search result for "${params.query}" in ${module} module`,
        url: `/api/${module}/item_${i}`,
        score: 1 - i * 0.02,
        highlights: [
          {
            field: 'title',
            snippet: `...${params.query}...`,
            positions: [0],
          },
        ],
        createdAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
      });
    }

    // Apply sorting
    if (params.sort) {
      mockResults.sort((a, b) => {
        const field = params.sort!.field as keyof SearchResultItem;
        const direction = params.sort!.direction === 'asc' ? 1 : -1;
        return (a[field] as any) > (b[field] as any) ? direction : -direction;
      });
    }

    // Apply pagination
    const page = params.page ?? 1;
    const pageSize = params.pageSize ?? 20;
    const start = (page - 1) * pageSize;
    return mockResults.slice(start, start + pageSize);
  }

  private async computeFacets(facetFields: string[], filters?: SearchFilters): Promise<SearchFacet[]> {
    const facets: SearchFacet[] = [];

    for (const field of facetFields) {
      if (field === 'module') {
        facets.push({
          field: 'module',
          values: this.getAllModules().map(m => ({
            value: m,
            count: Math.floor(Math.random() * 100),
          })),
        });
      } else if (field === 'type') {
        facets.push({
          field: 'type',
          values: ['document', 'task', 'customer', 'report', 'automation'].map(t => ({
            value: t,
            count: Math.floor(Math.random() * 50),
          })),
        });
      }
    }

    return facets;
  }

  // ============================================================================
  // Search Indexing
  // ============================================================================

  async createIndex(data: { module: string; type: string; config: IndexConfig }): Promise<SearchIndex> {
    const now = new Date().toISOString();

    const record = await this.base('SearchIndexes').create({
      module: data.module,
      type: data.type,
      status: 'building',
      documentCount: 0,
      config: JSON.stringify(data.config),
      createdAt: now,
      updatedAt: now,
    });

    this.indexCache.clear();

    // Simulate index building
    setTimeout(async () => {
      await this.base('SearchIndexes').update(record.id, {
        status: 'active',
        documentCount: Math.floor(Math.random() * 10000),
        lastIndexedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    }, 3000);

    return this.mapRecordToSearchIndex(record);
  }

  async listIndexes(filters?: { module?: string; status?: string }): Promise<SearchIndex[]> {
    const cacheKey = JSON.stringify(filters || {});
    const cached = this.indexCache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    let query = this.base('SearchIndexes').select({ sort: [{ field: 'createdAt', direction: 'desc' }] });

    if (filters?.module) {
      query = this.base('SearchIndexes').select({
        filterByFormula: `{module} = '${filters.module}'`,
        sort: [{ field: 'createdAt', direction: 'desc' }],
      });
    }

    const records = await query.all();
    const indexes = records.map(r => this.mapRecordToSearchIndex(r));

    this.indexCache.set(cacheKey, { data: indexes, timestamp: Date.now() });
    return indexes;
  }

  async reindexModule(module: string): Promise<{ message: string; indexId: string }> {
    const indexes = await this.listIndexes({ module });

    for (const index of indexes) {
      await this.base('SearchIndexes').update(index.id, {
        status: 'building',
        updatedAt: new Date().toISOString(),
      });

      // Simulate reindexing
      setTimeout(async () => {
        await this.base('SearchIndexes').update(index.id, {
          status: 'active',
          documentCount: Math.floor(Math.random() * 10000),
          lastIndexedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }, 5000);
    }

    this.indexCache.clear();
    return {
      message: `Reindexing ${indexes.length} indexes for module ${module}`,
      indexId: indexes[0]?.id || '',
    };
  }

  // ============================================================================
  // Saved Searches
  // ============================================================================

  async createSavedSearch(data: {
    userId: string;
    name: string;
    description?: string;
    query: string;
    filters?: SearchFilters;
    sort?: SearchSort;
    isPublic?: boolean;
    alertEnabled?: boolean;
    alertFrequency?: 'realtime' | 'hourly' | 'daily' | 'weekly';
  }): Promise<SavedSearch> {
    const now = new Date().toISOString();

    const record = await this.base('SavedSearches').create({
      userId: data.userId,
      name: data.name,
      description: data.description,
      query: data.query,
      filters: data.filters ? JSON.stringify(data.filters) : undefined,
      sort: data.sort ? JSON.stringify(data.sort) : undefined,
      isPublic: data.isPublic ?? false,
      alertEnabled: data.alertEnabled ?? false,
      alertFrequency: data.alertFrequency,
      createdAt: now,
      updatedAt: now,
    });

    return this.mapRecordToSavedSearch(record);
  }

  async listSavedSearches(userId: string): Promise<SavedSearch[]> {
    const records = await this.base('SavedSearches')
      .select({
        filterByFormula: `OR({userId} = '${userId}', {isPublic} = TRUE())`,
        sort: [{ field: 'createdAt', direction: 'desc' }],
      })
      .all();

    return records.map(r => this.mapRecordToSavedSearch(r));
  }

  async executeSavedSearch(searchId: string, userId: string): Promise<SearchResult> {
    const record = await this.base('SavedSearches').find(searchId);
    const savedSearch = this.mapRecordToSavedSearch(record);

    // Update last executed timestamp
    await this.base('SavedSearches').update(searchId, {
      lastExecutedAt: new Date().toISOString(),
    });

    return this.search({
      userId,
      query: savedSearch.query,
      filters: savedSearch.filters,
      sort: savedSearch.sort,
    });
  }

  async deleteSavedSearch(searchId: string): Promise<void> {
    await this.base('SavedSearches').destroy(searchId);
  }

  // ============================================================================
  // Search Suggestions
  // ============================================================================

  async getSuggestions(params: {
    query: string;
    type?: 'autocomplete' | 'correction' | 'related';
    limit?: number;
  }): Promise<SearchSuggestion> {
    const cacheKey = `${params.query}_${params.type || 'autocomplete'}`;
    const cached = this.suggestionCache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    // Simulate suggestion generation
    const suggestions: string[] = [];
    const baseQuery = params.query.toLowerCase();
    const limit = params.limit ?? 10;

    if (params.type === 'correction') {
      // Simulate spell correction
      suggestions.push(baseQuery);
      if (Math.random() > 0.5) {
        suggestions.push(baseQuery.replace(/[aeiou]/, 'e'));
      }
    } else if (params.type === 'related') {
      // Simulate related queries
      suggestions.push(`${baseQuery} report`);
      suggestions.push(`${baseQuery} analysis`);
      suggestions.push(`${baseQuery} dashboard`);
    } else {
      // Autocomplete
      suggestions.push(`${baseQuery} report`);
      suggestions.push(`${baseQuery} dashboard`);
      suggestions.push(`${baseQuery} analytics`);
      suggestions.push(`${baseQuery} automation`);
      suggestions.push(`${baseQuery} workflow`);
    }

    const result: SearchSuggestion = {
      id: `suggestion_${Date.now()}`,
      query: params.query,
      type: params.type || 'autocomplete',
      suggestions: suggestions.slice(0, limit),
      score: 0.85 + Math.random() * 0.15,
      createdAt: new Date().toISOString(),
    };

    this.suggestionCache.set(cacheKey, { data: result, timestamp: Date.now() });
    return result;
  }

  // ============================================================================
  // Search Analytics
  // ============================================================================

  async getAnalytics(params: {
    period: 'hour' | 'day' | 'week' | 'month';
    startDate?: string;
    endDate?: string;
  }): Promise<SearchAnalytics> {
    const now = new Date();
    let startDate: string;
    let endDate: string = params.endDate || now.toISOString();

    switch (params.period) {
      case 'hour':
        startDate = params.startDate || new Date(now.getTime() - 60 * 60 * 1000).toISOString();
        break;
      case 'day':
        startDate = params.startDate || new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
        break;
      case 'week':
        startDate = params.startDate || new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();
        break;
      case 'month':
        startDate = params.startDate || new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
        break;
    }

    // Simulate analytics calculation
    return {
      id: `analytics_${Date.now()}`,
      period: params.period,
      startDate,
      endDate,
      metrics: {
        totalSearches: Math.floor(Math.random() * 10000),
        uniqueUsers: Math.floor(Math.random() * 1000),
        avgResultsPerSearch: 5 + Math.random() * 15,
        avgExecutionTime: 50 + Math.random() * 200,
        zeroResultsRate: Math.random() * 0.1,
        clickThroughRate: 0.3 + Math.random() * 0.5,
      },
      topQueries: [
        { query: 'customer reports', count: 245, avgPosition: 3.2 },
        { query: 'sales dashboard', count: 189, avgPosition: 2.5 },
        { query: 'task automation', count: 156, avgPosition: 4.1 },
        { query: 'billing invoices', count: 134, avgPosition: 1.8 },
        { query: 'workflow templates', count: 98, avgPosition: 3.7 },
      ],
      topModules: [
        { module: 'customers', count: 456 },
        { module: 'reporting', count: 389 },
        { module: 'tasks', count: 278 },
        { module: 'billing', count: 234 },
        { module: 'workflows', count: 198 },
      ],
      createdAt: now.toISOString(),
    };
  }

  // ============================================================================
  // Search History
  // ============================================================================

  async getSearchHistory(userId: string, limit = 50): Promise<SearchHistory[]> {
    const records = await this.base('SearchHistory')
      .select({
        filterByFormula: `{userId} = '${userId}'`,
        sort: [{ field: 'createdAt', direction: 'desc' }],
        maxRecords: limit,
      })
      .all();

    return records.map(r => this.mapRecordToSearchHistory(r));
  }

  async clearSearchHistory(userId: string): Promise<void> {
    const records = await this.base('SearchHistory')
      .select({ filterByFormula: `{userId} = '${userId}'` })
      .all();

    for (const record of records) {
      await this.base('SearchHistory').destroy(record.id);
    }
  }

  private async recordSearchHistory(data: {
    userId: string;
    query: string;
    filters?: SearchFilters;
    resultsCount: number;
    executionTime: number;
  }): Promise<void> {
    await this.base('SearchHistory').create({
      userId: data.userId,
      query: data.query,
      filters: data.filters ? JSON.stringify(data.filters) : undefined,
      resultsCount: data.resultsCount,
      executionTime: data.executionTime,
      createdAt: new Date().toISOString(),
    });
  }

  // ============================================================================
  // Helper Methods
  // ============================================================================

  private getAllModules(): SearchModule[] {
    return [
      'voice',
      'lead-scraper',
      'billing',
      'communications',
      'automation',
      'analytics',
      'knowledge',
      'qa',
      'tasks',
      'customers',
      'users',
      'notifications',
      'system-admin',
      'calendar',
      'integrations',
      'reporting',
      'files',
      'workflows',
      'settings',
      'ai',
    ];
  }

  private getRandomType(module: string): string {
    const types: Record<string, string[]> = {
      tasks: ['task', 'milestone', 'project'],
      customers: ['contact', 'company', 'deal'],
      files: ['document', 'image', 'video'],
      reporting: ['report', 'dashboard', 'chart'],
      workflows: ['workflow', 'process', 'automation'],
    };
    const moduleTypes = types[module] || ['item', 'record', 'entry'];
    return moduleTypes[Math.floor(Math.random() * moduleTypes.length)];
  }

  private mapRecordToSearchIndex(record: any): SearchIndex {
    return {
      id: record.id,
      module: record.fields.module,
      type: record.fields.type,
      status: record.fields.status,
      documentCount: record.fields.documentCount ?? 0,
      lastIndexedAt: record.fields.lastIndexedAt,
      config: record.fields.config ? JSON.parse(record.fields.config) : { fields: [] },
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private mapRecordToSavedSearch(record: any): SavedSearch {
    return {
      id: record.id,
      userId: record.fields.userId,
      name: record.fields.name,
      description: record.fields.description,
      query: record.fields.query,
      filters: record.fields.filters ? JSON.parse(record.fields.filters) : undefined,
      sort: record.fields.sort ? JSON.parse(record.fields.sort) : undefined,
      isPublic: record.fields.isPublic ?? false,
      alertEnabled: record.fields.alertEnabled ?? false,
      alertFrequency: record.fields.alertFrequency,
      lastExecutedAt: record.fields.lastExecutedAt,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private mapRecordToSearchHistory(record: any): SearchHistory {
    return {
      id: record.id,
      userId: record.fields.userId,
      query: record.fields.query,
      filters: record.fields.filters ? JSON.parse(record.fields.filters) : undefined,
      resultsCount: record.fields.resultsCount ?? 0,
      clickedResults: record.fields.clickedResults ? JSON.parse(record.fields.clickedResults) : undefined,
      executionTime: record.fields.executionTime ?? 0,
      createdAt: record.fields.createdAt,
    };
  }

  async clearCache(): Promise<void> {
    this.indexCache.clear();
    this.suggestionCache.clear();
  }
}

export const searchService = new SearchService();
