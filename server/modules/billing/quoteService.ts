import {
  COMMAND_CENTER_BASE_ID,
  TABLE_NAMES,
  tableUrl,
  getAirtableApiKey
} from '../../../shared/airtableConfig.js';
import { PDFGenerator, QuoteData as BasicQuoteData } from '../pdf/pdfGenerator.js';

// Extended quote interface for comprehensive billing
export interface QuoteData extends BasicQuoteData {
  quoteId?: string;
  quoteNumber?: string;
  status?: QuoteStatus;
  validUntil?: string;
  terms?: string;
  notes?: string;
  discountPercent?: number;
  discountAmount?: number;
  taxRate?: number;
  taxAmount?: number;
  lineItems?: QuoteLineItem[];
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
  sentAt?: string;
  acceptedAt?: string;
  rejectedAt?: string;
  expiresAt?: string;
  pdfUrl?: string;
  driveLink?: string;
}

export interface QuoteLineItem {
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
  category?: 'setup' | 'monthly' | 'addon' | 'custom';
}

export type QuoteStatus = 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired' | 'converted';

interface CreateQuoteRequest {
  companyName: string;
  contactName: string;
  email: string;
  phone?: string;
  serviceType: string;
  lineItems: QuoteLineItem[];
  discountPercent?: number;
  taxRate?: number;
  terms?: string;
  notes?: string;
  validDays?: number;
  createdBy?: string;
}

interface UpdateQuoteRequest {
  quoteId: string;
  status?: QuoteStatus;
  lineItems?: QuoteLineItem[];
  discountPercent?: number;
  terms?: string;
  notes?: string;
}

class QuoteService {
  private pdfGenerator: PDFGenerator;
  private readonly QUOTES_TABLE = 'tblQuotesAndProposals'; // Airtable table ID

  constructor() {
    this.pdfGenerator = new PDFGenerator();
  }

  /**
   * Create a new quote
   */
  async createQuote(request: CreateQuoteRequest): Promise<{ success: boolean; quoteId?: string; quoteNumber?: string; error?: string }> {
    try {
      const apiKey = getAirtableApiKey();
      if (!apiKey) {
        return { success: false, error: 'Airtable API key not configured' };
      }

      // Generate unique quote number
      const quoteNumber = this.generateQuoteNumber();
      const quoteId = `quote-${Date.now()}`;

      // Calculate totals
      const subtotal = request.lineItems.reduce((sum, item) => sum + item.total, 0);
      const discountAmount = request.discountPercent ? (subtotal * request.discountPercent / 100) : 0;
      const subtotalAfterDiscount = subtotal - discountAmount;
      const taxRate = request.taxRate || 0;
      const taxAmount = subtotalAfterDiscount * (taxRate / 100);
      const totalAmount = subtotalAfterDiscount + taxAmount;

      // Set expiration date
      const validDays = request.validDays || 30;
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + validDays);

      // Prepare line items for storage
      const setupFee = request.lineItems.find(item => item.category === 'setup')?.total || 0;
      const monthlyFee = request.lineItems.find(item => item.category === 'monthly')?.total || 0;

      // Create quote record in Airtable
      const timestamp = new Date().toISOString();
      const response = await fetch(tableUrl(COMMAND_CENTER_BASE_ID, this.QUOTES_TABLE), {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          records: [{
            fields: {
              'Quote Number': quoteNumber,
              'Quote ID': quoteId,
              'Company Name': request.companyName,
              'Contact Name': request.contactName,
              'Email': request.email,
              'Phone': request.phone || '',
              'Service Type': request.serviceType,
              'Status': 'draft',
              'Subtotal': subtotal,
              'Discount %': request.discountPercent || 0,
              'Discount Amount': discountAmount,
              'Tax Rate %': taxRate,
              'Tax Amount': taxAmount,
              'Total Amount': totalAmount,
              'Setup Fee': setupFee,
              'Monthly Fee': monthlyFee,
              'Line Items': JSON.stringify(request.lineItems),
              'Terms': request.terms || this.getDefaultTerms(),
              'Notes': request.notes || '',
              'Created By': request.createdBy || 'YoBot System',
              'Created Date': timestamp,
              'Valid Until': expiresAt.toISOString(),
              'Expires At': expiresAt.toISOString()
            }
          }]
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Airtable quote creation failed:', response.status, errorText);
        return { success: false, error: `Failed to create quote: ${errorText}` };
      }

      const result = await response.json();
      const airtableRecordId = result.records?.[0]?.id;

      console.log(`Quote created: ${quoteNumber} (Airtable ID: ${airtableRecordId})`);

      return {
        success: true,
        quoteId: airtableRecordId,
        quoteNumber
      };

    } catch (error) {
      console.error('Error creating quote:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error creating quote'
      };
    }
  }

  /**
   * Generate PDF for an existing quote
   */
  async generateQuotePDF(quoteId: string): Promise<{ success: boolean; filePath?: string; driveLink?: string; error?: string }> {
    try {
      // Fetch quote from Airtable
      const quote = await this.getQuote(quoteId);
      if (!quote) {
        return { success: false, error: 'Quote not found' };
      }

      // Prepare data for PDF generation
      const pdfData: BasicQuoteData = {
        companyName: quote.companyName,
        contactName: quote.contactName,
        email: quote.email,
        phone: quote.phone,
        serviceType: quote.serviceType,
        monthlyFee: quote.monthlyFee || 0,
        setupFee: quote.setupFee || 0,
        totalFirstMonth: (quote.setupFee || 0) + (quote.monthlyFee || 0)
      };

      // Generate PDF using existing generator
      const result = await this.pdfGenerator.generateQuotePDF(pdfData);

      if (result.success && result.driveLink) {
        // Update quote with PDF URL
        await this.updateQuotePdfUrl(quoteId, result.driveLink);
      }

      return result;

    } catch (error) {
      console.error('Error generating quote PDF:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error generating PDF'
      };
    }
  }

  /**
   * Get quote by ID
   */
  async getQuote(quoteId: string): Promise<QuoteData | null> {
    try {
      const apiKey = getAirtableApiKey();
      if (!apiKey) {
        console.warn('Airtable API key not configured');
        return null;
      }

      const response = await fetch(`${tableUrl(COMMAND_CENTER_BASE_ID, this.QUOTES_TABLE)}/${quoteId}`, {
        headers: {
          'Authorization': `Bearer ${apiKey}`
        }
      });

      if (!response.ok) {
        console.error('Failed to fetch quote:', response.status);
        return null;
      }

      const result = await response.json();
      return this.transformAirtableToQuote(result);

    } catch (error) {
      console.error('Error fetching quote:', error);
      return null;
    }
  }

  /**
   * List all quotes with optional filters
   */
  async listQuotes(filters?: { status?: QuoteStatus; companyName?: string }): Promise<QuoteData[]> {
    try {
      const apiKey = getAirtableApiKey();
      if (!apiKey) {
        console.warn('Airtable API key not configured');
        return [];
      }

      let filterFormula = '';
      if (filters?.status) {
        filterFormula = `{Status} = '${filters.status}'`;
      }
      if (filters?.companyName) {
        const companyFilter = `{Company Name} = '${filters.companyName}'`;
        filterFormula = filterFormula ? `AND(${filterFormula}, ${companyFilter})` : companyFilter;
      }

      const url = new URL(tableUrl(COMMAND_CENTER_BASE_ID, this.QUOTES_TABLE));
      if (filterFormula) {
        url.searchParams.append('filterByFormula', filterFormula);
      }

      const response = await fetch(url.toString(), {
        headers: {
          'Authorization': `Bearer ${apiKey}`
        }
      });

      if (!response.ok) {
        console.error('Failed to list quotes:', response.status);
        return [];
      }

      const result = await response.json();
      return result.records.map((record: any) => this.transformAirtableToQuote(record));

    } catch (error) {
      console.error('Error listing quotes:', error);
      return [];
    }
  }

  /**
   * Update quote
   */
  async updateQuote(request: UpdateQuoteRequest): Promise<{ success: boolean; error?: string }> {
    try {
      const apiKey = getAirtableApiKey();
      if (!apiKey) {
        return { success: false, error: 'Airtable API key not configured' };
      }

      const fields: any = {
        'Updated Date': new Date().toISOString()
      };

      if (request.status) {
        fields['Status'] = request.status;

        // Set timestamp based on status change
        if (request.status === 'sent') {
          fields['Sent Date'] = new Date().toISOString();
        } else if (request.status === 'accepted') {
          fields['Accepted Date'] = new Date().toISOString();
        } else if (request.status === 'rejected') {
          fields['Rejected Date'] = new Date().toISOString();
        }
      }

      if (request.lineItems) {
        const subtotal = request.lineItems.reduce((sum, item) => sum + item.total, 0);
        const discountPercent = request.discountPercent || 0;
        const discountAmount = subtotal * (discountPercent / 100);
        const subtotalAfterDiscount = subtotal - discountAmount;

        fields['Line Items'] = JSON.stringify(request.lineItems);
        fields['Subtotal'] = subtotal;
        fields['Discount Amount'] = discountAmount;
        fields['Total Amount'] = subtotalAfterDiscount;
      }

      if (request.discountPercent !== undefined) {
        fields['Discount %'] = request.discountPercent;
      }

      if (request.terms) {
        fields['Terms'] = request.terms;
      }

      if (request.notes) {
        fields['Notes'] = request.notes;
      }

      const response = await fetch(`${tableUrl(COMMAND_CENTER_BASE_ID, this.QUOTES_TABLE)}/${request.quoteId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ fields })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Failed to update quote:', response.status, errorText);
        return { success: false, error: errorText };
      }

      return { success: true };

    } catch (error) {
      console.error('Error updating quote:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error updating quote'
      };
    }
  }

  /**
   * Send quote to customer (update status to 'sent')
   */
  async sendQuote(quoteId: string): Promise<{ success: boolean; error?: string }> {
    return this.updateQuote({ quoteId, status: 'sent' });
  }

  /**
   * Accept quote
   */
  async acceptQuote(quoteId: string): Promise<{ success: boolean; error?: string }> {
    return this.updateQuote({ quoteId, status: 'accepted' });
  }

  /**
   * Reject quote
   */
  async rejectQuote(quoteId: string): Promise<{ success: boolean; error?: string }> {
    return this.updateQuote({ quoteId, status: 'rejected' });
  }

  /**
   * Check and mark expired quotes
   */
  async markExpiredQuotes(): Promise<{ expiredCount: number }> {
    try {
      const quotes = await this.listQuotes({ status: 'sent' });
      const now = new Date();
      let expiredCount = 0;

      for (const quote of quotes) {
        if (quote.expiresAt) {
          const expiryDate = new Date(quote.expiresAt);
          if (expiryDate < now && quote.quoteId) {
            await this.updateQuote({ quoteId: quote.quoteId, status: 'expired' });
            expiredCount++;
          }
        }
      }

      return { expiredCount };

    } catch (error) {
      console.error('Error marking expired quotes:', error);
      return { expiredCount: 0 };
    }
  }

  /**
   * Delete quote
   */
  async deleteQuote(quoteId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const apiKey = getAirtableApiKey();
      if (!apiKey) {
        return { success: false, error: 'Airtable API key not configured' };
      }

      const response = await fetch(`${tableUrl(COMMAND_CENTER_BASE_ID, this.QUOTES_TABLE)}/${quoteId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${apiKey}`
        }
      });

      if (!response.ok) {
        const errorText = await response.text();
        return { success: false, error: errorText };
      }

      return { success: true };

    } catch (error) {
      console.error('Error deleting quote:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error deleting quote'
      };
    }
  }

  /**
   * Helper: Update quote with PDF URL
   */
  private async updateQuotePdfUrl(quoteId: string, pdfUrl: string): Promise<void> {
    const apiKey = getAirtableApiKey();
    if (!apiKey) return;

    try {
      await fetch(`${tableUrl(COMMAND_CENTER_BASE_ID, this.QUOTES_TABLE)}/${quoteId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          fields: {
            'PDF URL': pdfUrl,
            'PDF Generated Date': new Date().toISOString()
          }
        })
      });
    } catch (error) {
      console.error('Error updating quote PDF URL:', error);
    }
  }

  /**
   * Helper: Transform Airtable record to QuoteData
   */
  private transformAirtableToQuote(record: any): QuoteData {
    const fields = record.fields;

    return {
      quoteId: record.id,
      quoteNumber: fields['Quote Number'],
      companyName: fields['Company Name'],
      contactName: fields['Contact Name'],
      email: fields['Email'],
      phone: fields['Phone'],
      serviceType: fields['Service Type'],
      status: fields['Status'] as QuoteStatus,
      monthlyFee: fields['Monthly Fee'] || 0,
      setupFee: fields['Setup Fee'] || 0,
      totalFirstMonth: (fields['Setup Fee'] || 0) + (fields['Monthly Fee'] || 0),
      discountPercent: fields['Discount %'] || 0,
      discountAmount: fields['Discount Amount'] || 0,
      taxRate: fields['Tax Rate %'] || 0,
      taxAmount: fields['Tax Amount'] || 0,
      lineItems: fields['Line Items'] ? JSON.parse(fields['Line Items']) : [],
      terms: fields['Terms'],
      notes: fields['Notes'],
      createdBy: fields['Created By'],
      createdAt: fields['Created Date'],
      updatedAt: fields['Updated Date'],
      sentAt: fields['Sent Date'],
      acceptedAt: fields['Accepted Date'],
      rejectedAt: fields['Rejected Date'],
      expiresAt: fields['Expires At'],
      validUntil: fields['Valid Until'],
      pdfUrl: fields['PDF URL'],
      driveLink: fields['PDF URL']
    };
  }

  /**
   * Helper: Generate unique quote number
   */
  private generateQuoteNumber(): string {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const random = Math.random().toString(36).substr(2, 4).toUpperCase();
    return `QT-${year}${month}-${random}`;
  }

  /**
   * Helper: Get default terms and conditions
   */
  private getDefaultTerms(): string {
    return `• Monthly fees are billed in advance on the same date each month
• Setup fee is a one-time charge due upon contract signing
• 30-day notice required for cancellation
• All services include 24/7 technical support and monitoring
• Quote valid for 30 days from issue date
• Payment terms: Net 30
• Late payments subject to 1.5% monthly interest
• Services subject to YoBot Master Service Agreement`;
  }
}

export default new QuoteService();
