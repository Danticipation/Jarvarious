import Airtable from 'airtable';

const airtableApiKey = process.env.AIRTABLE_API_KEY || '';
const commandCenterBaseId = process.env.COMMAND_CENTER_BASE_ID || '';

const base = new Airtable({ apiKey: airtableApiKey }).base(commandCenterBaseId);

// ============================================================================
// TYPES
// ============================================================================

export interface KnowledgeDocument {
  documentId?: string;
  title: string;
  content: string;
  category?: string;
  tags?: string[];
  documentType: 'faq' | 'guide' | 'policy' | 'product' | 'customer' | 'internal' | 'other';
  status?: 'draft' | 'published' | 'archived';
  version?: number;
  author?: string;
  lastModifiedBy?: string;
  metadata?: Record<string, any>;
  createdAt?: string;
  updatedAt?: string;
  publishedAt?: string;
}

export interface KnowledgeSearchResult {
  documentId: string;
  title: string;
  content: string;
  category?: string;
  tags?: string[];
  documentType: string;
  score?: number;
  highlights?: string[];
  metadata?: Record<string, any>;
}

export interface SearchOptions {
  query: string;
  category?: string;
  documentType?: string;
  tags?: string[];
  status?: 'draft' | 'published' | 'archived';
  limit?: number;
  includeContent?: boolean;
}

// ============================================================================
// KNOWLEDGE SERVICE
// ============================================================================

class KnowledgeService {
  private documentsCache: Map<string, { data: KnowledgeDocument; timestamp: number }> = new Map();
  private readonly CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  /**
   * Create a new knowledge document
   */
  async createDocument(document: KnowledgeDocument): Promise<{ success: boolean; documentId?: string; error?: string }> {
    try {
      const now = new Date().toISOString();

      const record = await base('Knowledge_Documents').create([
        {
          fields: {
            title: document.title,
            content: document.content,
            category: document.category || '',
            tags: JSON.stringify(document.tags || []),
            document_type: document.documentType,
            status: document.status || 'draft',
            version: document.version || 1,
            author: document.author || 'system',
            last_modified_by: document.lastModifiedBy || document.author || 'system',
            metadata: JSON.stringify(document.metadata || {}),
            created_at: now,
            updated_at: now,
            published_at: document.status === 'published' ? now : ''
          }
        }
      ]);

      const documentId = record[0].id;
      console.log(`Knowledge document created: ${document.title}`);

      return { success: true, documentId };

    } catch (error) {
      console.error('Error creating knowledge document:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create document'
      };
    }
  }

  /**
   * Get document by ID
   */
  async getDocument(documentId: string): Promise<KnowledgeDocument | null> {
    const cached = this.documentsCache.get(documentId);
    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    try {
      const record = await base('Knowledge_Documents').find(documentId);

      const document: KnowledgeDocument = {
        documentId: record.id,
        title: record.get('title') as string,
        content: record.get('content') as string,
        category: record.get('category') as string,
        tags: record.get('tags') ? JSON.parse(record.get('tags') as string) : [],
        documentType: record.get('document_type') as KnowledgeDocument['documentType'],
        status: record.get('status') as KnowledgeDocument['status'],
        version: record.get('version') as number,
        author: record.get('author') as string,
        lastModifiedBy: record.get('last_modified_by') as string,
        metadata: record.get('metadata') ? JSON.parse(record.get('metadata') as string) : {},
        createdAt: record.get('created_at') as string,
        updatedAt: record.get('updated_at') as string,
        publishedAt: record.get('published_at') as string
      };

      this.documentsCache.set(documentId, { data: document, timestamp: Date.now() });
      return document;

    } catch (error) {
      console.error('Error fetching knowledge document:', error);
      return null;
    }
  }

  /**
   * List documents with optional filters
   */
  async listDocuments(filters: {
    category?: string;
    documentType?: string;
    status?: string;
    tags?: string[];
    limit?: number;
  } = {}): Promise<KnowledgeDocument[]> {
    try {
      const filterFormulas: string[] = [];

      if (filters.category) {
        filterFormulas.push(`{category} = '${filters.category}'`);
      }

      if (filters.documentType) {
        filterFormulas.push(`{document_type} = '${filters.documentType}'`);
      }

      if (filters.status) {
        filterFormulas.push(`{status} = '${filters.status}'`);
      }

      const records = await base('Knowledge_Documents')
        .select({
          maxRecords: filters.limit || 100,
          filterByFormula: filterFormulas.length > 0 ? `AND(${filterFormulas.join(', ')})` : '',
          sort: [{ field: 'updated_at', direction: 'desc' }]
        })
        .all();

      let documents = records.map(record => ({
        documentId: record.id,
        title: record.get('title') as string,
        content: record.get('content') as string,
        category: record.get('category') as string,
        tags: record.get('tags') ? JSON.parse(record.get('tags') as string) : [],
        documentType: record.get('document_type') as KnowledgeDocument['documentType'],
        status: record.get('status') as KnowledgeDocument['status'],
        version: record.get('version') as number,
        author: record.get('author') as string,
        lastModifiedBy: record.get('last_modified_by') as string,
        metadata: record.get('metadata') ? JSON.parse(record.get('metadata') as string) : {},
        createdAt: record.get('created_at') as string,
        updatedAt: record.get('updated_at') as string,
        publishedAt: record.get('published_at') as string
      }));

      // Filter by tags if provided
      if (filters.tags && filters.tags.length > 0) {
        documents = documents.filter(doc =>
          filters.tags!.some(tag => doc.tags?.includes(tag))
        );
      }

      return documents;

    } catch (error) {
      console.error('Error listing knowledge documents:', error);
      return [];
    }
  }

  /**
   * Update document
   */
  async updateDocument(documentId: string, updates: Partial<KnowledgeDocument>): Promise<{ success: boolean; error?: string }> {
    try {
      const fields: Record<string, any> = {
        updated_at: new Date().toISOString()
      };

      if (updates.title) fields.title = updates.title;
      if (updates.content) fields.content = updates.content;
      if (updates.category !== undefined) fields.category = updates.category;
      if (updates.tags !== undefined) fields.tags = JSON.stringify(updates.tags);
      if (updates.documentType) fields.document_type = updates.documentType;
      if (updates.status) {
        fields.status = updates.status;
        if (updates.status === 'published' && !updates.publishedAt) {
          fields.published_at = new Date().toISOString();
        }
      }
      if (updates.version) fields.version = updates.version;
      if (updates.lastModifiedBy) fields.last_modified_by = updates.lastModifiedBy;
      if (updates.metadata !== undefined) fields.metadata = JSON.stringify(updates.metadata);
      if (updates.publishedAt) fields.published_at = updates.publishedAt;

      await base('Knowledge_Documents').update([{ id: documentId, fields }]);

      // Increment version if content changed
      if (updates.content) {
        const currentDoc = await this.getDocument(documentId);
        if (currentDoc) {
          await base('Knowledge_Documents').update([
            {
              id: documentId,
              fields: { version: (currentDoc.version || 1) + 1 }
            }
          ]);
        }
      }

      // Clear cache
      this.documentsCache.delete(documentId);

      console.log(`Knowledge document updated: ${documentId}`);
      return { success: true };

    } catch (error) {
      console.error('Error updating knowledge document:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update document'
      };
    }
  }

  /**
   * Delete document
   */
  async deleteDocument(documentId: string): Promise<{ success: boolean; error?: string }> {
    try {
      await base('Knowledge_Documents').destroy([documentId]);
      this.documentsCache.delete(documentId);

      console.log(`Knowledge document deleted: ${documentId}`);
      return { success: true };

    } catch (error) {
      console.error('Error deleting knowledge document:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete document'
      };
    }
  }

  /**
   * Search documents by keyword
   */
  async searchDocuments(options: SearchOptions): Promise<KnowledgeSearchResult[]> {
    try {
      const filters: any = {
        status: options.status || 'published',
        limit: options.limit || 20
      };

      if (options.category) {
        filters.category = options.category;
      }

      if (options.documentType) {
        filters.documentType = options.documentType;
      }

      if (options.tags) {
        filters.tags = options.tags;
      }

      const documents = await this.listDocuments(filters);

      // Simple keyword search
      const query = options.query.toLowerCase();
      const results: KnowledgeSearchResult[] = [];

      for (const doc of documents) {
        const titleMatch = doc.title.toLowerCase().includes(query);
        const contentMatch = doc.content.toLowerCase().includes(query);

        if (titleMatch || contentMatch) {
          const score = this.calculateRelevanceScore(doc, query);
          const highlights = this.extractHighlights(doc.content, query);

          results.push({
            documentId: doc.documentId!,
            title: doc.title,
            content: options.includeContent !== false ? doc.content : '',
            category: doc.category,
            tags: doc.tags,
            documentType: doc.documentType,
            score,
            highlights,
            metadata: doc.metadata
          });
        }
      }

      // Sort by relevance score
      results.sort((a, b) => (b.score || 0) - (a.score || 0));

      return results.slice(0, options.limit || 20);

    } catch (error) {
      console.error('Error searching knowledge documents:', error);
      return [];
    }
  }

  /**
   * Get document statistics
   */
  async getStatistics(): Promise<{
    totalDocuments: number;
    byType: Record<string, number>;
    byCategory: Record<string, number>;
    byStatus: Record<string, number>;
    recentlyUpdated: KnowledgeDocument[];
  }> {
    try {
      const allDocuments = await this.listDocuments({ limit: 1000 });

      const byType: Record<string, number> = {};
      const byCategory: Record<string, number> = {};
      const byStatus: Record<string, number> = {};

      for (const doc of allDocuments) {
        byType[doc.documentType] = (byType[doc.documentType] || 0) + 1;
        if (doc.category) {
          byCategory[doc.category] = (byCategory[doc.category] || 0) + 1;
        }
        if (doc.status) {
          byStatus[doc.status] = (byStatus[doc.status] || 0) + 1;
        }
      }

      const recentlyUpdated = allDocuments
        .sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''))
        .slice(0, 10);

      return {
        totalDocuments: allDocuments.length,
        byType,
        byCategory,
        byStatus,
        recentlyUpdated
      };

    } catch (error) {
      console.error('Error fetching knowledge statistics:', error);
      return {
        totalDocuments: 0,
        byType: {},
        byCategory: {},
        byStatus: {},
        recentlyUpdated: []
      };
    }
  }

  /**
   * Bulk create documents
   */
  async bulkCreateDocuments(documents: KnowledgeDocument[]): Promise<{ success: boolean; count?: number; error?: string }> {
    try {
      const now = new Date().toISOString();

      const records = documents.map(doc => ({
        fields: {
          title: doc.title,
          content: doc.content,
          category: doc.category || '',
          tags: JSON.stringify(doc.tags || []),
          document_type: doc.documentType,
          status: doc.status || 'draft',
          version: doc.version || 1,
          author: doc.author || 'system',
          last_modified_by: doc.lastModifiedBy || doc.author || 'system',
          metadata: JSON.stringify(doc.metadata || {}),
          created_at: now,
          updated_at: now,
          published_at: doc.status === 'published' ? now : ''
        }
      }));

      // Airtable batch limit is 10 records
      const batches = [];
      for (let i = 0; i < records.length; i += 10) {
        batches.push(records.slice(i, i + 10));
      }

      let totalCreated = 0;
      for (const batch of batches) {
        const result = await base('Knowledge_Documents').create(batch);
        totalCreated += result.length;
        // Small delay between batches
        if (batches.length > 1) {
          await new Promise(resolve => setTimeout(resolve, 200));
        }
      }

      console.log(`Bulk created ${totalCreated} knowledge documents`);
      return { success: true, count: totalCreated };

    } catch (error) {
      console.error('Error bulk creating knowledge documents:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to bulk create documents'
      };
    }
  }

  /**
   * Clear documents cache
   */
  clearCache(): void {
    this.documentsCache.clear();
    console.log('Knowledge documents cache cleared');
  }

  // ============================================================================
  // PRIVATE HELPER METHODS
  // ============================================================================

  /**
   * Calculate relevance score for search result
   */
  private calculateRelevanceScore(document: KnowledgeDocument, query: string): number {
    const queryLower = query.toLowerCase();
    const titleLower = document.title.toLowerCase();
    const contentLower = document.content.toLowerCase();

    let score = 0;

    // Title exact match
    if (titleLower === queryLower) {
      score += 100;
    }

    // Title contains query
    if (titleLower.includes(queryLower)) {
      score += 50;
    }

    // Title starts with query
    if (titleLower.startsWith(queryLower)) {
      score += 25;
    }

    // Content contains query (count occurrences)
    const contentMatches = (contentLower.match(new RegExp(queryLower, 'g')) || []).length;
    score += Math.min(contentMatches * 5, 50);

    // Tag matches
    if (document.tags) {
      const tagMatches = document.tags.filter(tag => tag.toLowerCase().includes(queryLower)).length;
      score += tagMatches * 10;
    }

    // Category match
    if (document.category && document.category.toLowerCase().includes(queryLower)) {
      score += 15;
    }

    // Boost recently updated documents
    if (document.updatedAt) {
      const daysSinceUpdate = (Date.now() - new Date(document.updatedAt).getTime()) / (1000 * 60 * 60 * 24);
      if (daysSinceUpdate < 7) {
        score += 10;
      } else if (daysSinceUpdate < 30) {
        score += 5;
      }
    }

    return score;
  }

  /**
   * Extract highlights from content
   */
  private extractHighlights(content: string, query: string, contextLength: number = 100): string[] {
    const queryLower = query.toLowerCase();
    const contentLower = content.toLowerCase();
    const highlights: string[] = [];

    let index = 0;
    while (index < contentLower.length && highlights.length < 3) {
      const matchIndex = contentLower.indexOf(queryLower, index);
      if (matchIndex === -1) break;

      const start = Math.max(0, matchIndex - contextLength);
      const end = Math.min(content.length, matchIndex + query.length + contextLength);

      let highlight = content.substring(start, end);
      if (start > 0) highlight = '...' + highlight;
      if (end < content.length) highlight = highlight + '...';

      highlights.push(highlight);
      index = matchIndex + query.length;
    }

    return highlights;
  }
}

export default new KnowledgeService();
