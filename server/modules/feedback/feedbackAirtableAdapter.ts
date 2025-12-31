// ============================================================================
// Feedback Airtable Adapter - Manages feature requests and votes
// ============================================================================

// ============================================================================
// Types
// ============================================================================

export interface FeatureRequestRecord {
  id?: string;
  title: string;
  description: string;
  area: string;
  importance: 'nice-to-have' | 'important' | 'critical';
  status: 'under-review' | 'planned' | 'in-progress' | 'shipped' | 'declined';
  votes: number;
  userId?: string;
  userName?: string;
  tags?: string;
  internalNotes?: string;
  createdAt: string;
  updatedAt?: string;
  shippedAt?: string;
}

export interface FeatureVoteRecord {
  id?: string;
  requestId: string;
  userId: string;
  createdAt: string;
}

interface AirtableConfig {
  baseId: string;
  apiKey: string;
  tables: {
    featureRequests: string;
    featureVotes: string;
  };
}

// ============================================================================
// Feedback Airtable Adapter Class
// ============================================================================

export class FeedbackAirtableAdapter {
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
        featureRequests: 'FeatureRequests',
        featureVotes: 'FeatureVotes',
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
  // Feature Requests
  // ============================================================================

  /**
   * Create a new feature request
   */
  async createRequest(request: Omit<FeatureRequestRecord, 'id' | 'votes'>): Promise<FeatureRequestRecord> {
    const record = {
      fields: {
        Title: request.title,
        Description: request.description,
        Area: request.area,
        Importance: request.importance,
        Status: request.status,
        Votes: 0,
        'User ID': request.userId,
        'User Name': request.userName,
        Tags: request.tags,
        'Internal Notes': request.internalNotes,
        'Created At': request.createdAt,
        'Updated At': request.updatedAt,
        'Shipped At': request.shippedAt,
      },
    };

    const data = await this.makeRequest(this.config.tables.featureRequests, {
      method: 'POST',
      body: JSON.stringify(record),
    });

    return this.parseRequestRecord(data);
  }

  /**
   * Get all feature requests
   */
  async getAllRequests(): Promise<FeatureRequestRecord[]> {
    const data = await this.makeRequest(
      `${this.config.tables.featureRequests}?sort[0][field]=Votes&sort[0][direction]=desc`
    );

    return data.records.map((record: any) => this.parseRequestRecord(record));
  }

  /**
   * Get feature request by ID
   */
  async getRequest(requestId: string): Promise<FeatureRequestRecord | null> {
    try {
      const data = await this.makeRequest(`${this.config.tables.featureRequests}/${requestId}`);
      return this.parseRequestRecord(data);
    } catch (error) {
      return null;
    }
  }

  /**
   * Update feature request status (admin only)
   */
  async updateRequestStatus(
    requestId: string,
    status: FeatureRequestRecord['status'],
    internalNotes?: string
  ): Promise<FeatureRequestRecord> {
    const record = {
      fields: {
        Status: status,
        'Updated At': new Date().toISOString(),
        ...(internalNotes && { 'Internal Notes': internalNotes }),
        ...(status === 'shipped' && { 'Shipped At': new Date().toISOString() }),
      },
    };

    const data = await this.makeRequest(`${this.config.tables.featureRequests}/${requestId}`, {
      method: 'PATCH',
      body: JSON.stringify(record),
    });

    return this.parseRequestRecord(data);
  }

  /**
   * Update vote count for a request
   */
  async updateVoteCount(requestId: string, newVoteCount: number): Promise<void> {
    await this.makeRequest(`${this.config.tables.featureRequests}/${requestId}`, {
      method: 'PATCH',
      body: JSON.stringify({
        fields: {
          Votes: newVoteCount,
          'Updated At': new Date().toISOString(),
        },
      }),
    });
  }

  /**
   * Parse Airtable request record to our format
   */
  private parseRequestRecord(record: any): FeatureRequestRecord {
    const fields = record.fields;

    return {
      id: record.id,
      title: fields.Title,
      description: fields.Description,
      area: fields.Area,
      importance: fields.Importance?.toLowerCase() || 'nice-to-have',
      status: fields.Status?.toLowerCase() || 'under-review',
      votes: fields.Votes || 0,
      userId: fields['User ID'],
      userName: fields['User Name'],
      tags: fields.Tags,
      internalNotes: fields['Internal Notes'],
      createdAt: fields['Created At'],
      updatedAt: fields['Updated At'],
      shippedAt: fields['Shipped At'],
    };
  }

  // ============================================================================
  // Feature Votes
  // ============================================================================

  /**
   * Add a vote
   */
  async addVote(requestId: string, userId: string): Promise<FeatureVoteRecord> {
    const record = {
      fields: {
        'Request ID': requestId,
        'User ID': userId,
        'Created At': new Date().toISOString(),
      },
    };

    const data = await this.makeRequest(this.config.tables.featureVotes, {
      method: 'POST',
      body: JSON.stringify(record),
    });

    // Update vote count
    const currentVotes = await this.getVoteCount(requestId);
    await this.updateVoteCount(requestId, currentVotes + 1);

    return this.parseVoteRecord(data);
  }

  /**
   * Remove a vote
   */
  async removeVote(requestId: string, userId: string): Promise<void> {
    // Find the vote record
    const filterFormula = `AND({Request ID} = '${requestId}', {User ID} = '${userId}')`;

    const data = await this.makeRequest(
      `${this.config.tables.featureVotes}?filterByFormula=${encodeURIComponent(filterFormula)}`
    );

    if (data.records.length > 0) {
      const voteId = data.records[0].id;

      // Delete the vote
      await this.makeRequest(`${this.config.tables.featureVotes}/${voteId}`, {
        method: 'DELETE',
      });

      // Update vote count
      const currentVotes = await this.getVoteCount(requestId);
      await this.updateVoteCount(requestId, Math.max(0, currentVotes - 1));
    }
  }

  /**
   * Check if user has voted
   */
  async hasUserVoted(requestId: string, userId: string): Promise<boolean> {
    const filterFormula = `AND({Request ID} = '${requestId}', {User ID} = '${userId}')`;

    try {
      const data = await this.makeRequest(
        `${this.config.tables.featureVotes}?filterByFormula=${encodeURIComponent(filterFormula)}`
      );

      return data.records.length > 0;
    } catch (error) {
      return false;
    }
  }

  /**
   * Get vote count for a request
   */
  async getVoteCount(requestId: string): Promise<number> {
    const filterFormula = `{Request ID} = '${requestId}'`;

    try {
      const data = await this.makeRequest(
        `${this.config.tables.featureVotes}?filterByFormula=${encodeURIComponent(filterFormula)}`
      );

      return data.records.length;
    } catch (error) {
      return 0;
    }
  }

  /**
   * Get all votes for a user
   */
  async getUserVotes(userId: string): Promise<string[]> {
    const filterFormula = `{User ID} = '${userId}'`;

    try {
      const data = await this.makeRequest(
        `${this.config.tables.featureVotes}?filterByFormula=${encodeURIComponent(filterFormula)}`
      );

      return data.records.map((record: any) => record.fields['Request ID']);
    } catch (error) {
      return [];
    }
  }

  /**
   * Parse Airtable vote record to our format
   */
  private parseVoteRecord(record: any): FeatureVoteRecord {
    const fields = record.fields;

    return {
      id: record.id,
      requestId: fields['Request ID'],
      userId: fields['User ID'],
      createdAt: fields['Created At'],
    };
  }
}

// ============================================================================
// Factory Function
// ============================================================================

/**
 * Create Feedback Airtable Adapter instance
 */
export function createFeedbackAirtableAdapter(): FeedbackAirtableAdapter {
  return new FeedbackAirtableAdapter();
}

// ============================================================================
// Export Default
// ============================================================================

export default FeedbackAirtableAdapter;
