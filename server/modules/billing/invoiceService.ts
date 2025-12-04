import {
  COMMAND_CENTER_BASE_ID,
  TABLE_NAMES,
  tableUrl,
  getAirtableApiKey
} from '../../../shared/airtableConfig.js';
import quoteService, { QuoteData, QuoteLineItem } from './quoteService.js';

export interface InvoiceData {
  invoiceId?: string;
  invoiceNumber?: string;
  quoteId?: string;
  quoteNumber?: string;
  companyName: string;
  contactName: string;
  email: string;
  phone?: string;
  billingAddress?: string;
  status?: InvoiceStatus;
  lineItems: InvoiceLineItem[];
  subtotal: number;
  discountPercent?: number;
  discountAmount?: number;
  taxRate?: number;
  taxAmount?: number;
  totalAmount: number;
  amountPaid?: number;
  amountDue?: number;
  paymentTerms?: string;
  dueDate?: string;
  issuedDate?: string;
  paidDate?: string;
  cancelledDate?: string;
  notes?: string;
  paymentMethod?: PaymentMethod;
  stripePaymentIntentId?: string;
  stripeInvoiceId?: string;
  createdBy?: string;
  createdAt?: string;
  updatedAt?: string;
  pdfUrl?: string;
}

export interface InvoiceLineItem {
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
  category?: 'setup' | 'monthly' | 'addon' | 'custom';
}

export type InvoiceStatus = 'draft' | 'sent' | 'paid' | 'partial' | 'overdue' | 'cancelled';
export type PaymentMethod = 'stripe' | 'credit_card' | 'bank_transfer' | 'check' | 'cash' | 'other';

interface CreateInvoiceRequest {
  companyName: string;
  contactName: string;
  email: string;
  phone?: string;
  billingAddress?: string;
  lineItems: InvoiceLineItem[];
  discountPercent?: number;
  taxRate?: number;
  paymentTerms?: string;
  dueInDays?: number;
  notes?: string;
  createdBy?: string;
}

interface CreateInvoiceFromQuoteRequest {
  quoteId: string;
  dueInDays?: number;
  additionalLineItems?: InvoiceLineItem[];
  notes?: string;
}

interface RecordPaymentRequest {
  invoiceId: string;
  amount: number;
  paymentMethod: PaymentMethod;
  paymentDate?: string;
  transactionId?: string;
  notes?: string;
}

class InvoiceService {
  private readonly INVOICES_TABLE = 'tblInvoicesAndBilling'; // Airtable table ID
  private readonly PAYMENTS_TABLE = 'tblPaymentTransactions'; // Airtable table ID

  /**
   * Create a new invoice from scratch
   */
  async createInvoice(request: CreateInvoiceRequest): Promise<{ success: boolean; invoiceId?: string; invoiceNumber?: string; error?: string }> {
    try {
      const apiKey = getAirtableApiKey();
      if (!apiKey) {
        return { success: false, error: 'Airtable API key not configured' };
      }

      // Generate unique invoice number
      const invoiceNumber = this.generateInvoiceNumber();
      const invoiceId = `invoice-${Date.now()}`;

      // Calculate totals
      const subtotal = request.lineItems.reduce((sum, item) => sum + item.total, 0);
      const discountAmount = request.discountPercent ? (subtotal * request.discountPercent / 100) : 0;
      const subtotalAfterDiscount = subtotal - discountAmount;
      const taxRate = request.taxRate || 0;
      const taxAmount = subtotalAfterDiscount * (taxRate / 100);
      const totalAmount = subtotalAfterDiscount + taxAmount;

      // Set due date
      const dueInDays = request.dueInDays || 30;
      const dueDate = new Date();
      dueDate.setDate(dueDate.getDate() + dueInDays);

      const timestamp = new Date().toISOString();

      // Create invoice record in Airtable
      const response = await fetch(tableUrl(COMMAND_CENTER_BASE_ID, this.INVOICES_TABLE), {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          records: [{
            fields: {
              'Invoice Number': invoiceNumber,
              'Invoice ID': invoiceId,
              'Company Name': request.companyName,
              'Contact Name': request.contactName,
              'Email': request.email,
              'Phone': request.phone || '',
              'Billing Address': request.billingAddress || '',
              'Status': 'draft',
              'Subtotal': subtotal,
              'Discount %': request.discountPercent || 0,
              'Discount Amount': discountAmount,
              'Tax Rate %': taxRate,
              'Tax Amount': taxAmount,
              'Total Amount': totalAmount,
              'Amount Paid': 0,
              'Amount Due': totalAmount,
              'Line Items': JSON.stringify(request.lineItems),
              'Payment Terms': request.paymentTerms || 'Net 30',
              'Due Date': dueDate.toISOString(),
              'Issued Date': timestamp,
              'Notes': request.notes || '',
              'Created By': request.createdBy || 'YoBot System',
              'Created Date': timestamp
            }
          }]
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Airtable invoice creation failed:', response.status, errorText);
        return { success: false, error: `Failed to create invoice: ${errorText}` };
      }

      const result = await response.json();
      const airtableRecordId = result.records?.[0]?.id;

      console.log(`Invoice created: ${invoiceNumber} (Airtable ID: ${airtableRecordId})`);

      return {
        success: true,
        invoiceId: airtableRecordId,
        invoiceNumber
      };

    } catch (error) {
      console.error('Error creating invoice:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error creating invoice'
      };
    }
  }

  /**
   * Create invoice from an accepted quote
   */
  async createInvoiceFromQuote(request: CreateInvoiceFromQuoteRequest): Promise<{ success: boolean; invoiceId?: string; invoiceNumber?: string; error?: string }> {
    try {
      // Fetch the quote
      const quote = await quoteService.getQuote(request.quoteId);
      if (!quote) {
        return { success: false, error: 'Quote not found' };
      }

      if (quote.status !== 'accepted') {
        return { success: false, error: 'Quote must be accepted before creating invoice' };
      }

      // Combine quote line items with any additional items
      const lineItems: InvoiceLineItem[] = [
        ...(quote.lineItems || []),
        ...(request.additionalLineItems || [])
      ];

      // Create invoice
      const result = await this.createInvoice({
        companyName: quote.companyName,
        contactName: quote.contactName,
        email: quote.email,
        phone: quote.phone,
        lineItems,
        discountPercent: quote.discountPercent,
        taxRate: quote.taxRate,
        dueInDays: request.dueInDays,
        notes: request.notes
      });

      if (result.success && result.invoiceId) {
        // Update invoice to link to quote
        await this.linkInvoiceToQuote(result.invoiceId, request.quoteId, quote.quoteNumber);

        // Mark quote as converted
        await quoteService.updateQuote({ quoteId: request.quoteId, status: 'converted' });
      }

      return result;

    } catch (error) {
      console.error('Error creating invoice from quote:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error creating invoice from quote'
      };
    }
  }

  /**
   * Get invoice by ID
   */
  async getInvoice(invoiceId: string): Promise<InvoiceData | null> {
    try {
      const apiKey = getAirtableApiKey();
      if (!apiKey) {
        console.warn('Airtable API key not configured');
        return null;
      }

      const response = await fetch(`${tableUrl(COMMAND_CENTER_BASE_ID, this.INVOICES_TABLE)}/${invoiceId}`, {
        headers: {
          'Authorization': `Bearer ${apiKey}`
        }
      });

      if (!response.ok) {
        console.error('Failed to fetch invoice:', response.status);
        return null;
      }

      const result = await response.json();
      return this.transformAirtableToInvoice(result);

    } catch (error) {
      console.error('Error fetching invoice:', error);
      return null;
    }
  }

  /**
   * List invoices with optional filters
   */
  async listInvoices(filters?: { status?: InvoiceStatus; companyName?: string }): Promise<InvoiceData[]> {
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

      const url = new URL(tableUrl(COMMAND_CENTER_BASE_ID, this.INVOICES_TABLE));
      if (filterFormula) {
        url.searchParams.append('filterByFormula', filterFormula);
      }

      const response = await fetch(url.toString(), {
        headers: {
          'Authorization': `Bearer ${apiKey}`
        }
      });

      if (!response.ok) {
        console.error('Failed to list invoices:', response.status);
        return [];
      }

      const result = await response.json();
      return result.records.map((record: any) => this.transformAirtableToInvoice(record));

    } catch (error) {
      console.error('Error listing invoices:', error);
      return [];
    }
  }

  /**
   * Update invoice status
   */
  async updateInvoiceStatus(invoiceId: string, status: InvoiceStatus): Promise<{ success: boolean; error?: string }> {
    try {
      const apiKey = getAirtableApiKey();
      if (!apiKey) {
        return { success: false, error: 'Airtable API key not configured' };
      }

      const fields: any = {
        'Status': status,
        'Updated Date': new Date().toISOString()
      };

      if (status === 'sent') {
        fields['Sent Date'] = new Date().toISOString();
      } else if (status === 'paid') {
        fields['Paid Date'] = new Date().toISOString();
      } else if (status === 'cancelled') {
        fields['Cancelled Date'] = new Date().toISOString();
      }

      const response = await fetch(`${tableUrl(COMMAND_CENTER_BASE_ID, this.INVOICES_TABLE)}/${invoiceId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ fields })
      });

      if (!response.ok) {
        const errorText = await response.text();
        return { success: false, error: errorText };
      }

      return { success: true };

    } catch (error) {
      console.error('Error updating invoice status:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error updating invoice'
      };
    }
  }

  /**
   * Record a payment for an invoice
   */
  async recordPayment(request: RecordPaymentRequest): Promise<{ success: boolean; error?: string }> {
    try {
      const apiKey = getAirtableApiKey();
      if (!apiKey) {
        return { success: false, error: 'Airtable API key not configured' };
      }

      // Get current invoice
      const invoice = await this.getInvoice(request.invoiceId);
      if (!invoice) {
        return { success: false, error: 'Invoice not found' };
      }

      // Calculate new amounts
      const amountPaid = (invoice.amountPaid || 0) + request.amount;
      const amountDue = invoice.totalAmount - amountPaid;

      // Determine new status
      let newStatus: InvoiceStatus = invoice.status || 'sent';
      if (amountDue <= 0) {
        newStatus = 'paid';
      } else if (amountPaid > 0) {
        newStatus = 'partial';
      }

      // Update invoice
      const updateFields: any = {
        'Amount Paid': amountPaid,
        'Amount Due': amountDue,
        'Status': newStatus,
        'Payment Method': request.paymentMethod,
        'Updated Date': new Date().toISOString()
      };

      if (newStatus === 'paid') {
        updateFields['Paid Date'] = request.paymentDate || new Date().toISOString();
      }

      const invoiceResponse = await fetch(`${tableUrl(COMMAND_CENTER_BASE_ID, this.INVOICES_TABLE)}/${request.invoiceId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ fields: updateFields })
      });

      if (!invoiceResponse.ok) {
        const errorText = await invoiceResponse.text();
        return { success: false, error: `Failed to update invoice: ${errorText}` };
      }

      // Record payment transaction
      const paymentDate = request.paymentDate || new Date().toISOString();
      const paymentResponse = await fetch(tableUrl(COMMAND_CENTER_BASE_ID, this.PAYMENTS_TABLE), {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          records: [{
            fields: {
              'Invoice Number': invoice.invoiceNumber,
              'Invoice ID': request.invoiceId,
              'Company Name': invoice.companyName,
              'Payment Amount': request.amount,
              'Payment Method': request.paymentMethod,
              'Payment Date': paymentDate,
              'Transaction ID': request.transactionId || '',
              'Notes': request.notes || '',
              'Recorded Date': new Date().toISOString()
            }
          }]
        })
      });

      if (!paymentResponse.ok) {
        console.error('Failed to record payment transaction (invoice still updated)');
      }

      console.log(`Payment recorded: $${request.amount} for invoice ${invoice.invoiceNumber}`);

      return { success: true };

    } catch (error) {
      console.error('Error recording payment:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error recording payment'
      };
    }
  }

  /**
   * Send invoice to customer
   */
  async sendInvoice(invoiceId: string): Promise<{ success: boolean; error?: string }> {
    return this.updateInvoiceStatus(invoiceId, 'sent');
  }

  /**
   * Cancel invoice
   */
  async cancelInvoice(invoiceId: string): Promise<{ success: boolean; error?: string }> {
    return this.updateInvoiceStatus(invoiceId, 'cancelled');
  }

  /**
   * Check for overdue invoices and mark them
   */
  async markOverdueInvoices(): Promise<{ overdueCount: number }> {
    try {
      const sentInvoices = await this.listInvoices({ status: 'sent' });
      const partialInvoices = await this.listInvoices({ status: 'partial' });
      const allInvoices = [...sentInvoices, ...partialInvoices];

      const now = new Date();
      let overdueCount = 0;

      for (const invoice of allInvoices) {
        if (invoice.dueDate) {
          const dueDate = new Date(invoice.dueDate);
          if (dueDate < now && invoice.invoiceId) {
            await this.updateInvoiceStatus(invoice.invoiceId, 'overdue');
            overdueCount++;
          }
        }
      }

      return { overdueCount };

    } catch (error) {
      console.error('Error marking overdue invoices:', error);
      return { overdueCount: 0 };
    }
  }

  /**
   * Create Stripe payment intent for invoice
   */
  async createStripePaymentIntent(invoiceId: string): Promise<{ success: boolean; clientSecret?: string; error?: string }> {
    try {
      if (!process.env.STRIPE_SECRET_KEY) {
        return { success: false, error: 'Stripe not configured' };
      }

      const invoice = await this.getInvoice(invoiceId);
      if (!invoice) {
        return { success: false, error: 'Invoice not found' };
      }

      const amountInCents = Math.round((invoice.amountDue || invoice.totalAmount) * 100);

      // Create Stripe payment intent
      const response = await fetch('https://api.stripe.com/v1/payment_intents', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${process.env.STRIPE_SECRET_KEY}`,
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: new URLSearchParams({
          amount: amountInCents.toString(),
          currency: 'usd',
          'metadata[invoice_number]': invoice.invoiceNumber || '',
          'metadata[company_name]': invoice.companyName,
          description: `Invoice ${invoice.invoiceNumber} - ${invoice.companyName}`
        })
      });

      if (!response.ok) {
        const errorText = await response.text();
        console.error('Stripe payment intent creation failed:', errorText);
        return { success: false, error: 'Failed to create payment intent' };
      }

      const paymentIntent = await response.json();

      // Update invoice with Stripe payment intent ID
      await this.updateInvoiceStripeInfo(invoiceId, paymentIntent.id);

      return {
        success: true,
        clientSecret: paymentIntent.client_secret
      };

    } catch (error) {
      console.error('Error creating Stripe payment intent:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  /**
   * Delete invoice (draft only)
   */
  async deleteInvoice(invoiceId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const invoice = await this.getInvoice(invoiceId);
      if (!invoice) {
        return { success: false, error: 'Invoice not found' };
      }

      if (invoice.status !== 'draft') {
        return { success: false, error: 'Only draft invoices can be deleted' };
      }

      const apiKey = getAirtableApiKey();
      if (!apiKey) {
        return { success: false, error: 'Airtable API key not configured' };
      }

      const response = await fetch(`${tableUrl(COMMAND_CENTER_BASE_ID, this.INVOICES_TABLE)}/${invoiceId}`, {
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
      console.error('Error deleting invoice:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error deleting invoice'
      };
    }
  }

  /**
   * Helper: Link invoice to quote
   */
  private async linkInvoiceToQuote(invoiceId: string, quoteId: string, quoteNumber?: string): Promise<void> {
    const apiKey = getAirtableApiKey();
    if (!apiKey) return;

    try {
      await fetch(`${tableUrl(COMMAND_CENTER_BASE_ID, this.INVOICES_TABLE)}/${invoiceId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          fields: {
            'Quote ID': quoteId,
            'Quote Number': quoteNumber || ''
          }
        })
      });
    } catch (error) {
      console.error('Error linking invoice to quote:', error);
    }
  }

  /**
   * Helper: Update invoice with Stripe info
   */
  private async updateInvoiceStripeInfo(invoiceId: string, paymentIntentId: string): Promise<void> {
    const apiKey = getAirtableApiKey();
    if (!apiKey) return;

    try {
      await fetch(`${tableUrl(COMMAND_CENTER_BASE_ID, this.INVOICES_TABLE)}/${invoiceId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          fields: {
            'Stripe Payment Intent ID': paymentIntentId
          }
        })
      });
    } catch (error) {
      console.error('Error updating invoice Stripe info:', error);
    }
  }

  /**
   * Helper: Transform Airtable record to InvoiceData
   */
  private transformAirtableToInvoice(record: any): InvoiceData {
    const fields = record.fields;

    return {
      invoiceId: record.id,
      invoiceNumber: fields['Invoice Number'],
      quoteId: fields['Quote ID'],
      quoteNumber: fields['Quote Number'],
      companyName: fields['Company Name'],
      contactName: fields['Contact Name'],
      email: fields['Email'],
      phone: fields['Phone'],
      billingAddress: fields['Billing Address'],
      status: fields['Status'] as InvoiceStatus,
      subtotal: fields['Subtotal'] || 0,
      discountPercent: fields['Discount %'] || 0,
      discountAmount: fields['Discount Amount'] || 0,
      taxRate: fields['Tax Rate %'] || 0,
      taxAmount: fields['Tax Amount'] || 0,
      totalAmount: fields['Total Amount'] || 0,
      amountPaid: fields['Amount Paid'] || 0,
      amountDue: fields['Amount Due'] || 0,
      lineItems: fields['Line Items'] ? JSON.parse(fields['Line Items']) : [],
      paymentTerms: fields['Payment Terms'],
      dueDate: fields['Due Date'],
      issuedDate: fields['Issued Date'],
      paidDate: fields['Paid Date'],
      cancelledDate: fields['Cancelled Date'],
      notes: fields['Notes'],
      paymentMethod: fields['Payment Method'] as PaymentMethod,
      stripePaymentIntentId: fields['Stripe Payment Intent ID'],
      stripeInvoiceId: fields['Stripe Invoice ID'],
      createdBy: fields['Created By'],
      createdAt: fields['Created Date'],
      updatedAt: fields['Updated Date'],
      pdfUrl: fields['PDF URL']
    };
  }

  /**
   * Helper: Generate unique invoice number
   */
  private generateInvoiceNumber(): string {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const random = Math.random().toString(36).substr(2, 4).toUpperCase();
    return `INV-${year}${month}-${random}`;
  }
}

export default new InvoiceService();
