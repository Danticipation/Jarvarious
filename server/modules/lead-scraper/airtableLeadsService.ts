import { LEAD_ENGINE_BASE_ID, TABLE_NAMES, tableUrl, getAirtableApiKey } from '../../../shared/airtableConfig.js';

interface LeadToCreate {
  name: string;
  email: string;
  phone: string;
  company: string;
  website: string;
  title: string;
  location: string;
  leadSource: string;
  platform: string;
  sourceCampaignId: string;
  leadOwner: string;
}

class AirtableLeadsService {
  /**
   * Bulk create scraped leads in Airtable's Scraped Leads (Universal) table
   * Returns array of created record IDs
   */
  async bulkCreateScrapedLeads(leads: LeadToCreate[]): Promise<string[]> {
    const apiKey = getAirtableApiKey();
    if (!apiKey) {
      throw new Error('AIRTABLE_API_KEY not configured');
    }

    if (!leads || leads.length === 0) {
      console.warn('No leads provided for Airtable storage');
      return [];
    }

    const baseId = LEAD_ENGINE_BASE_ID;
    const tableName = TABLE_NAMES.SCRAPED_LEADS;

    if (!baseId) {
      throw new Error('LEAD_ENGINE_BASE_ID not configured in environment variables');
    }

    try {
      const timestamp = new Date().toISOString();

      // Transform leads to Airtable record format
      const airtableRecords = leads.map(lead => ({
        fields: {
          '👤 Full Name': lead.name,
          '📧 Email': lead.email || '',
          '📞 Phone': lead.phone || '',
          '🏢 Company': lead.company || '',
          '🌐 Website': lead.website || '',
          '💼 Job Title': lead.title || '',
          '📍 Location': lead.location || '',
          '📊 Lead Source': lead.leadSource,
          '🔧 Platform': lead.platform,
          '🆔 Source Campaign ID': lead.sourceCampaignId,
          '👥 Lead Owner': lead.leadOwner,
          '📅 Date Added': timestamp,
          '✅ Status': 'New',
          '⭐ Lead Quality Score': this.calculateLeadQuality(lead).toString(),
          '📝 Notes': `Auto-scraped via ${lead.platform} on ${new Date().toLocaleDateString()}`
        }
      }));

      // Split into batches of 10 (Airtable API limit)
      const batches: typeof airtableRecords[] = [];
      for (let i = 0; i < airtableRecords.length; i += 10) {
        batches.push(airtableRecords.slice(i, i + 10));
      }

      const createdRecordIds: string[] = [];

      for (const batch of batches) {
        const response = await fetch(tableUrl(baseId, tableName), {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            records: batch
          })
        });

        if (response.ok) {
          const result = await response.json();
          const recordIds = (result.records || []).map((r: any) => r.id);
          createdRecordIds.push(...recordIds);
          console.log(`✅ Stored batch of ${recordIds.length} leads in Airtable`);
        } else {
          const errorText = await response.text();
          console.error(`❌ Airtable storage failed for batch:`, response.status, errorText);
          throw new Error(`Airtable API error: ${response.status} - ${errorText}`);
        }

        // Add delay between batches to respect rate limits (5 requests per second)
        if (batches.length > 1) {
          await new Promise(resolve => setTimeout(resolve, 250));
        }
      }

      console.log(`📥 Successfully stored ${createdRecordIds.length}/${leads.length} leads in Airtable Scraped Leads table`);
      return createdRecordIds;

    } catch (error) {
      console.error('Error in bulkCreateScrapedLeads:', error);
      throw error;
    }
  }

  /**
   * Calculate lead quality score (0-100)
   * Based on completeness and quality of lead data
   */
  private calculateLeadQuality(lead: LeadToCreate): number {
    let score = 0;

    // Email presence and quality (30 points)
    if (lead.email && lead.email.includes('@') && !lead.email.includes('example')) {
      score += 30;
    }

    // Job title indicates decision maker (25 points)
    if (lead.title) {
      const decisionMakerTitles = ['ceo', 'cto', 'cfo', 'founder', 'director', 'vp', 'manager', 'head', 'chief', 'president', 'owner'];
      if (decisionMakerTitles.some(title => lead.title.toLowerCase().includes(title))) {
        score += 25;
      } else {
        score += 15;
      }
    }

    // Company information (20 points)
    if (lead.company && lead.company.length > 2) {
      score += 20;
    }

    // Phone number (15 points)
    if (lead.phone && lead.phone.length >= 10) {
      score += 15;
    }

    // Website/LinkedIn (10 points)
    if (lead.website && lead.website.length > 5) {
      score += 10;
    }

    return Math.min(score, 100);
  }

  /**
   * Get all scraped leads from Airtable
   * @param limit - Maximum number of records to retrieve
   * @param platform - Filter by platform (optional)
   */
  async getScrapedLeads(limit: number = 100, platform?: string): Promise<any[]> {
    const apiKey = getAirtableApiKey();
    if (!apiKey) {
      throw new Error('AIRTABLE_API_KEY not configured');
    }

    const baseId = LEAD_ENGINE_BASE_ID;
    const tableName = TABLE_NAMES.SCRAPED_LEADS;

    if (!baseId) {
      throw new Error('LEAD_ENGINE_BASE_ID not configured in environment variables');
    }

    try {
      let url = `${tableUrl(baseId, tableName)}?maxRecords=${limit}&sort[0][field]=📅 Date Added&sort[0][direction]=desc`;

      if (platform) {
        url += `&filterByFormula={🔧 Platform}='${platform}'`;
      }

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Airtable API error: ${response.status} - ${errorText}`);
      }

      const data = await response.json();
      return data.records || [];

    } catch (error) {
      console.error('Error fetching scraped leads:', error);
      throw error;
    }
  }
}

export default new AirtableLeadsService();
