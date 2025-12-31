// ============================================================================
// Support Airtable Adapter - Manages support data in Airtable
// ============================================================================

// ============================================================================
// Types
// ============================================================================

export interface SupportTicketRecord {
  id?: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  priority: 'low' | 'medium' | 'high' | 'critical';
  userId?: string;
  orgId?: string;
  title: string;
  summary: string;
  reproductionSteps?: string;
  expectedBehavior?: string;
  actualBehavior?: string;
  route?: string;
  errorCode?: string;
  transcript?: string; // JSON stringified
  context?: string; // JSON stringified
  createdAt: string;
  updatedAt?: string;
  resolvedAt?: string;
}

export interface KBArticleRecord {
  id?: string;
  title: string;
  slug: string;
  body: string;
  excerpt?: string;
  tags?: string[]; // Will be stored as comma-separated string
  productArea: string;
  status: 'draft' | 'published' | 'archived';
  createdAt: string;
  updatedAt: string;
}

interface AirtableConfig {
  baseId: string;
  apiKey: string;
  tables: {
    supportTickets: string;
    supportArticles: string;
  };
}

// ============================================================================
// Support Airtable Adapter Class
// ============================================================================

export class SupportAirtableAdapter {
  private config: AirtableConfig;

  constructor() {
    const apiKey = process.env.AIRTABLE_API_KEY;
    const baseId = process.env.AIRTABLE_BASE_ID || process.env.LEGAL_BASE_ID;

    if (!apiKey) {
      throw new Error('AIRTABLE_API_KEY not configured');
    }

    if (!baseId) {
      throw new Error('AIRTABLE_BASE_ID not configured');
    }

    this.config = {
      baseId,
      apiKey,
      tables: {
        supportTickets: 'SupportTickets',
        supportArticles: 'SupportArticles',
      },
    };
  }

  // ============================================================================
  // Private Helper Methods
  // ============================================================================

  private async makeRequest(endpoint: string, options: RequestInit = {}) {
    const url = `https://api.airtable.com/v0/${this.config.baseId}/${endpoint}`;

    const response = await fetch(url, {
      ...options,
      headers: {
        Authorization: `Bearer ${this.config.apiKey}`,
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(
        `Airtable API error: ${response.status} ${response.statusText} - ${errorText}`
      );
    }

    return response.json();
  }

  // ============================================================================
  // Support Tickets
  // ============================================================================

  /**
   * Create a new support ticket
   */
  async createTicket(ticket: Omit<SupportTicketRecord, 'id'>): Promise<SupportTicketRecord> {
    const record = {
      fields: {
        Status: ticket.status,
        Priority: ticket.priority,
        'User ID': ticket.userId,
        'Org ID': ticket.orgId,
        Title: ticket.title,
        Summary: ticket.summary,
        'Reproduction Steps': ticket.reproductionSteps,
        'Expected Behavior': ticket.expectedBehavior,
        'Actual Behavior': ticket.actualBehavior,
        Route: ticket.route,
        'Error Code': ticket.errorCode,
        Transcript: ticket.transcript,
        Context: ticket.context,
        'Created At': ticket.createdAt,
        'Updated At': ticket.updatedAt,
        'Resolved At': ticket.resolvedAt,
      },
    };

    const data = await this.makeRequest(this.config.tables.supportTickets, {
      method: 'POST',
      body: JSON.stringify(record),
    });

    return this.parseTicketRecord(data);
  }

  /**
   * Get ticket by ID
   */
  async getTicket(ticketId: string): Promise<SupportTicketRecord | null> {
    try {
      const data = await this.makeRequest(`${this.config.tables.supportTickets}/${ticketId}`);
      return this.parseTicketRecord(data);
    } catch (error) {
      return null;
    }
  }

  /**
   * Get all tickets for a user
   */
  async getTicketsByUser(userId: string): Promise<SupportTicketRecord[]> {
    const filterFormula = `{User ID} = '${userId}'`;

    const data = await this.makeRequest(
      `${this.config.tables.supportTickets}?filterByFormula=${encodeURIComponent(filterFormula)}`
    );

    return data.records.map((record: any) => this.parseTicketRecord(record));
  }

  /**
   * Update ticket status
   */
  async updateTicketStatus(
    ticketId: string,
    status: SupportTicketRecord['status']
  ): Promise<SupportTicketRecord> {
    const record = {
      fields: {
        Status: status,
        'Updated At': new Date().toISOString(),
        ...(status === 'resolved' && { 'Resolved At': new Date().toISOString() }),
      },
    };

    const data = await this.makeRequest(`${this.config.tables.supportTickets}/${ticketId}`, {
      method: 'PATCH',
      body: JSON.stringify(record),
    });

    return this.parseTicketRecord(data);
  }

  /**
   * Parse Airtable ticket record to our format
   */
  private parseTicketRecord(record: any): SupportTicketRecord {
    const fields = record.fields;

    return {
      id: record.id,
      status: fields.Status?.toLowerCase() || 'open',
      priority: fields.Priority?.toLowerCase() || 'medium',
      userId: fields['User ID'],
      orgId: fields['Org ID'],
      title: fields.Title,
      summary: fields.Summary,
      reproductionSteps: fields['Reproduction Steps'],
      expectedBehavior: fields['Expected Behavior'],
      actualBehavior: fields['Actual Behavior'],
      route: fields.Route,
      errorCode: fields['Error Code'],
      transcript: fields.Transcript,
      context: fields.Context,
      createdAt: fields['Created At'],
      updatedAt: fields['Updated At'],
      resolvedAt: fields['Resolved At'],
    };
  }

  // ============================================================================
  // Knowledge Base Articles
  // ============================================================================

  /**
   * Create a new KB article
   */
  async createArticle(article: Omit<KBArticleRecord, 'id'>): Promise<KBArticleRecord> {
    const record = {
      fields: {
        Title: article.title,
        Slug: article.slug,
        Body: article.body,
        Excerpt: article.excerpt,
        Tags: article.tags ? article.tags.join(', ') : '',
        'Product Area': article.productArea,
        Status: article.status,
        'Created At': article.createdAt,
        'Updated At': article.updatedAt,
      },
    };

    const data = await this.makeRequest(this.config.tables.supportArticles, {
      method: 'POST',
      body: JSON.stringify(record),
    });

    return this.parseArticleRecord(data);
  }

  /**
   * Get all published articles
   */
  async getPublishedArticles(): Promise<KBArticleRecord[]> {
    const filterFormula = `{Status} = 'published'`;

    const data = await this.makeRequest(
      `${this.config.tables.supportArticles}?filterByFormula=${encodeURIComponent(filterFormula)}`
    );

    return data.records.map((record: any) => this.parseArticleRecord(record));
  }

  /**
   * Search articles by keyword
   */
  async searchArticles(query: string): Promise<KBArticleRecord[]> {
    const filterFormula = `AND(
      {Status} = 'published',
      OR(
        FIND(LOWER('${query}'), LOWER({Title})),
        FIND(LOWER('${query}'), LOWER({Body})),
        FIND(LOWER('${query}'), LOWER({Tags}))
      )
    )`;

    try {
      const data = await this.makeRequest(
        `${this.config.tables.supportArticles}?filterByFormula=${encodeURIComponent(filterFormula)}`
      );

      return data.records.map((record: any) => this.parseArticleRecord(record));
    } catch (error) {
      console.error('Error searching articles:', error);
      return [];
    }
  }

  /**
   * Get article by slug
   */
  async getArticleBySlug(slug: string): Promise<KBArticleRecord | null> {
    const filterFormula = `{Slug} = '${slug}'`;

    try {
      const data = await this.makeRequest(
        `${this.config.tables.supportArticles}?filterByFormula=${encodeURIComponent(filterFormula)}`
      );

      if (data.records.length === 0) {
        return null;
      }

      return this.parseArticleRecord(data.records[0]);
    } catch (error) {
      return null;
    }
  }

  /**
   * Parse Airtable article record to our format
   */
  private parseArticleRecord(record: any): KBArticleRecord {
    const fields = record.fields;

    return {
      id: record.id,
      title: fields.Title,
      slug: fields.Slug,
      body: fields.Body,
      excerpt: fields.Excerpt,
      tags: fields.Tags ? fields.Tags.split(',').map((t: string) => t.trim()) : [],
      productArea: fields['Product Area'],
      status: fields.Status?.toLowerCase() || 'draft',
      createdAt: fields['Created At'],
      updatedAt: fields['Updated At'],
    };
  }
}

// ============================================================================
// Factory Function
// ============================================================================

/**
 * Create Support Airtable Adapter instance
 */
export function createSupportAirtableAdapter(): SupportAirtableAdapter {
  return new SupportAirtableAdapter();
}

// ============================================================================
// Export Default
// ============================================================================

export default SupportAirtableAdapter;
