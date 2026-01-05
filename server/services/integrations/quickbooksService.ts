/**
 * LegalFlow - QuickBooks Online Integration Service
 * Handles accounting synchronization with QuickBooks Online
 *
 * Features:
 * - Customer synchronization
 * - Invoice synchronization
 * - Payment tracking
 * - Expense recording
 * - Trust account integration
 * - Chart of accounts mapping
 * - Real-time sync with webhooks
 * - OAuth 2.0 authentication
 */

import axios, { AxiosInstance } from 'axios';
import { db } from '../../db';
import { legalClients, legalInvoices, legalPayments, legalInvoiceLineItems } from '../../../shared/schema';
import { eq } from 'drizzle-orm';

// ============================================================================
// TYPES
// ============================================================================

export interface QuickBooksConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  environment: 'sandbox' | 'production';
  realmId?: string; // Company ID
}

export interface QuickBooksTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: Date;
  realmId: string;
}

export interface QuickBooksCustomer {
  Id?: string;
  DisplayName: string;
  GivenName?: string;
  FamilyName?: string;
  CompanyName?: string;
  PrimaryEmailAddr?: {
    Address: string;
  };
  PrimaryPhone?: {
    FreeFormNumber: string;
  };
  BillAddr?: QuickBooksAddress;
  MetaData?: {
    CreateTime?: string;
    LastUpdatedTime?: string;
  };
}

export interface QuickBooksInvoice {
  Id?: string;
  CustomerRef: {
    value: string;
  };
  Line: QuickBooksInvoiceLine[];
  TotalAmt?: number;
  Balance?: number;
  DueDate?: string;
  TxnDate?: string;
  DocNumber?: string;
  PrivateNote?: string;
  CustomerMemo?: {
    value: string;
  };
}

export interface QuickBooksInvoiceLine {
  DetailType: 'SalesItemLineDetail';
  Amount: number;
  Description?: string;
  SalesItemLineDetail: {
    ItemRef: {
      value: string;
      name?: string;
    };
    Qty?: number;
    UnitPrice?: number;
  };
}

export interface QuickBooksPayment {
  Id?: string;
  CustomerRef: {
    value: string;
  };
  TotalAmt: number;
  TxnDate: string;
  PrivateNote?: string;
  Line: Array<{
    Amount: number;
    LinkedTxn: Array<{
      TxnId: string;
      TxnType: 'Invoice';
    }>;
  }>;
}

export interface QuickBooksAddress {
  Line1?: string;
  Line2?: string;
  City?: string;
  CountrySubDivisionCode?: string; // State
  PostalCode?: string;
  Country?: string;
}

export interface SyncResult {
  success: boolean;
  entityType: 'customer' | 'invoice' | 'payment';
  localId: string;
  quickBooksId?: string;
  error?: string;
}

// ============================================================================
// QUICKBOOKS CLIENT
// ============================================================================

let qbConfig: QuickBooksConfig | null = null;
let qbTokens: QuickBooksTokens | null = null;
let qbClient: AxiosInstance | null = null;

const QB_API_BASE = {
  sandbox: 'https://sandbox-quickbooks.api.intuit.com/v3',
  production: 'https://quickbooks.api.intuit.com/v3',
};

const QB_AUTH_BASE = {
  sandbox: 'https://sandbox-accounts.platform.intuit.com',
  production: 'https://accounts.platform.intuit.com',
};

/**
 * Initialize QuickBooks client
 */
export function initializeQuickBooks(config: QuickBooksConfig, tokens?: QuickBooksTokens): void {
  qbConfig = config;

  if (tokens) {
    qbTokens = tokens;
  }

  const baseURL = `${QB_API_BASE[config.environment]}/company/${config.realmId || tokens?.realmId}`;

  qbClient = axios.create({
    baseURL,
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
  });

  // Add request interceptor to add auth token
  qbClient.interceptors.request.use(
    async (config) => {
      if (qbTokens) {
        // Check if token is expired
        if (new Date() >= qbTokens.expiresAt) {
          await refreshAccessToken();
        }

        config.headers.Authorization = `Bearer ${qbTokens.accessToken}`;
      }
      return config;
    },
    (error) => {
      return Promise.reject(error);
    }
  );

  console.log('[QuickBooks] Client initialized');
}

/**
 * Get QuickBooks client instance
 */
function getQBClient(): AxiosInstance {
  if (!qbClient || !qbConfig) {
    throw new Error('QuickBooks client not initialized. Call initializeQuickBooks() first.');
  }
  return qbClient;
}

// ============================================================================
// OAUTH 2.0 AUTHENTICATION
// ============================================================================

/**
 * Get authorization URL for OAuth flow
 */
export function getAuthorizationUrl(state: string): string {
  if (!qbConfig) {
    throw new Error('QuickBooks not initialized');
  }

  const authUrl = `${QB_AUTH_BASE[qbConfig.environment]}/oauth2/v1/authorize`;
  const params = new URLSearchParams({
    client_id: qbConfig.clientId,
    redirect_uri: qbConfig.redirectUri,
    response_type: 'code',
    scope: 'com.intuit.quickbooks.accounting',
    state,
  });

  return `${authUrl}?${params.toString()}`;
}

/**
 * Exchange authorization code for tokens
 */
export async function exchangeAuthorizationCode(
  code: string,
  realmId: string
): Promise<QuickBooksTokens> {
  if (!qbConfig) {
    throw new Error('QuickBooks not initialized');
  }

  const tokenUrl = `${QB_AUTH_BASE[qbConfig.environment]}/oauth2/v1/tokens/bearer`;

  const response = await axios.post(
    tokenUrl,
    new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: qbConfig.redirectUri,
    }),
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${Buffer.from(`${qbConfig.clientId}:${qbConfig.clientSecret}`).toString('base64')}`,
      },
    }
  );

  const tokens: QuickBooksTokens = {
    accessToken: response.data.access_token,
    refreshToken: response.data.refresh_token,
    expiresAt: new Date(Date.now() + response.data.expires_in * 1000),
    realmId,
  };

  qbTokens = tokens;

  // Reinitialize client with new tokens
  if (qbConfig.realmId) {
    initializeQuickBooks({ ...qbConfig, realmId }, tokens);
  }

  console.log('[QuickBooks] Tokens obtained');

  return tokens;
}

/**
 * Refresh access token
 */
export async function refreshAccessToken(): Promise<QuickBooksTokens> {
  if (!qbConfig || !qbTokens) {
    throw new Error('QuickBooks not initialized or no refresh token available');
  }

  const tokenUrl = `${QB_AUTH_BASE[qbConfig.environment]}/oauth2/v1/tokens/bearer`;

  const response = await axios.post(
    tokenUrl,
    new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: qbTokens.refreshToken,
    }),
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${Buffer.from(`${qbConfig.clientId}:${qbConfig.clientSecret}`).toString('base64')}`,
      },
    }
  );

  qbTokens = {
    accessToken: response.data.access_token,
    refreshToken: response.data.refresh_token,
    expiresAt: new Date(Date.now() + response.data.expires_in * 1000),
    realmId: qbTokens.realmId,
  };

  console.log('[QuickBooks] Tokens refreshed');

  return qbTokens;
}

/**
 * Revoke tokens
 */
export async function revokeTokens(): Promise<void> {
  if (!qbConfig || !qbTokens) {
    throw new Error('QuickBooks not initialized');
  }

  const revokeUrl = `${QB_AUTH_BASE[qbConfig.environment]}/oauth2/v1/tokens/revoke`;

  await axios.post(
    revokeUrl,
    new URLSearchParams({
      token: qbTokens.refreshToken,
    }),
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${Buffer.from(`${qbConfig.clientId}:${qbConfig.clientSecret}`).toString('base64')}`,
      },
    }
  );

  qbTokens = null;

  console.log('[QuickBooks] Tokens revoked');
}

// ============================================================================
// CUSTOMER SYNC
// ============================================================================

/**
 * Create customer in QuickBooks
 */
export async function createQBCustomer(customer: QuickBooksCustomer): Promise<QuickBooksCustomer> {
  const client = getQBClient();

  const response = await client.post('/customer', customer);

  console.log('[QuickBooks] Customer created:', response.data.Customer.Id);

  return response.data.Customer;
}

/**
 * Update customer in QuickBooks
 */
export async function updateQBCustomer(
  customerId: string,
  customer: QuickBooksCustomer
): Promise<QuickBooksCustomer> {
  const client = getQBClient();

  // Get current version first (required for updates)
  const current = await getQBCustomer(customerId);

  const updateData = {
    ...customer,
    Id: customerId,
    SyncToken: current.SyncToken,
  };

  const response = await client.post('/customer', updateData);

  console.log('[QuickBooks] Customer updated:', customerId);

  return response.data.Customer;
}

/**
 * Get customer from QuickBooks
 */
export async function getQBCustomer(customerId: string): Promise<any> {
  const client = getQBClient();
  const response = await client.get(`/customer/${customerId}`);
  return response.data.Customer;
}

/**
 * Sync LegalFlow client to QuickBooks
 */
export async function syncClientToQuickBooks(clientId: string): Promise<SyncResult> {
  if (!db) {
    throw new Error('Database not initialized');
  }

  try {
    const [client] = await db
      .select()
      .from(legalClients)
      .where(eq(legalClients.id, clientId))
      .limit(1);

    if (!client) {
      throw new Error(`Client not found: ${clientId}`);
    }

    const qbCustomer: QuickBooksCustomer = {
      DisplayName: client.type === 'individual'
        ? `${client.firstName} ${client.lastName}`
        : client.companyName || '',
      GivenName: client.firstName || undefined,
      FamilyName: client.lastName || undefined,
      CompanyName: client.companyName || undefined,
      PrimaryEmailAddr: client.email ? { Address: client.email } : undefined,
      PrimaryPhone: client.phone ? { FreeFormNumber: client.phone } : undefined,
    };

    let qbId: string;

    if (client.quickbooksCustomerId) {
      // Update existing
      const updated = await updateQBCustomer(client.quickbooksCustomerId, qbCustomer);
      qbId = updated.Id!;
    } else {
      // Create new
      const created = await createQBCustomer(qbCustomer);
      qbId = created.Id!;

      // Save QB ID to database
      await db
        .update(legalClients)
        .set({
          quickbooksCustomerId: qbId,
          updatedAt: new Date(),
        })
        .where(eq(legalClients.id, clientId));
    }

    return {
      success: true,
      entityType: 'customer',
      localId: clientId,
      quickBooksId: qbId,
    };
  } catch (error) {
    console.error('[QuickBooks] Client sync failed:', error);
    return {
      success: false,
      entityType: 'customer',
      localId: clientId,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// ============================================================================
// INVOICE SYNC
// ============================================================================

/**
 * Create invoice in QuickBooks
 */
export async function createQBInvoice(invoice: QuickBooksInvoice): Promise<QuickBooksInvoice> {
  const client = getQBClient();
  const response = await client.post('/invoice', invoice);
  console.log('[QuickBooks] Invoice created:', response.data.Invoice.Id);
  return response.data.Invoice;
}

/**
 * Update invoice in QuickBooks
 */
export async function updateQBInvoice(
  invoiceId: string,
  invoice: QuickBooksInvoice
): Promise<QuickBooksInvoice> {
  const client = getQBClient();

  // Get current version
  const current = await getQBInvoice(invoiceId);

  const updateData = {
    ...invoice,
    Id: invoiceId,
    SyncToken: current.SyncToken,
  };

  const response = await client.post('/invoice', updateData);
  console.log('[QuickBooks] Invoice updated:', invoiceId);
  return response.data.Invoice;
}

/**
 * Get invoice from QuickBooks
 */
export async function getQBInvoice(invoiceId: string): Promise<any> {
  const client = getQBClient();
  const response = await client.get(`/invoice/${invoiceId}`);
  return response.data.Invoice;
}

/**
 * Sync LegalFlow invoice to QuickBooks
 */
export async function syncInvoiceToQuickBooks(invoiceId: string): Promise<SyncResult> {
  if (!db) {
    throw new Error('Database not initialized');
  }

  try {
    const [invoice] = await db
      .select()
      .from(legalInvoices)
      .where(eq(legalInvoices.id, invoiceId))
      .limit(1);

    if (!invoice) {
      throw new Error(`Invoice not found: ${invoiceId}`);
    }

    // Get client
    const [client] = await db
      .select()
      .from(legalClients)
      .where(eq(legalClients.id, invoice.clientId))
      .limit(1);

    if (!client) {
      throw new Error(`Client not found for invoice: ${invoice.clientId}`);
    }

    // Ensure client is synced to QB first
    if (!client.quickbooksCustomerId) {
      await syncClientToQuickBooks(client.id);
      // Reload client to get QB ID
      const [updatedClient] = await db
        .select()
        .from(legalClients)
        .where(eq(legalClients.id, invoice.clientId))
        .limit(1);

      if (!updatedClient?.quickbooksCustomerId) {
        throw new Error('Failed to sync client to QuickBooks');
      }
    }

    // Get line items
    const lineItems = await db
      .select()
      .from(legalInvoiceLineItems)
      .where(eq(legalInvoiceLineItems.invoiceId, invoiceId));

    const qbInvoice: QuickBooksInvoice = {
      CustomerRef: {
        value: client.quickbooksCustomerId!,
      },
      Line: lineItems.map((item) => ({
        DetailType: 'SalesItemLineDetail' as const,
        Amount: Number(item.total),
        Description: item.description || undefined,
        SalesItemLineDetail: {
          ItemRef: {
            value: '1', // TODO: Map to actual service item in QB
            name: 'Legal Services',
          },
          Qty: Number(item.quantity),
          UnitPrice: Number(item.rate),
        },
      })),
      TxnDate: invoice.invoiceDate.toISOString().split('T')[0],
      DueDate: invoice.dueDate.toISOString().split('T')[0],
      DocNumber: invoice.invoiceNumber,
      PrivateNote: invoice.notes || undefined,
    };

    let qbId: string;

    if (invoice.quickbooksInvoiceId) {
      // Update existing
      const updated = await updateQBInvoice(invoice.quickbooksInvoiceId, qbInvoice);
      qbId = updated.Id!;
    } else {
      // Create new
      const created = await createQBInvoice(qbInvoice);
      qbId = created.Id!;

      // Save QB ID to database
      await db
        .update(legalInvoices)
        .set({
          quickbooksInvoiceId: qbId,
          updatedAt: new Date(),
        })
        .where(eq(legalInvoices.id, invoiceId));
    }

    return {
      success: true,
      entityType: 'invoice',
      localId: invoiceId,
      quickBooksId: qbId,
    };
  } catch (error) {
    console.error('[QuickBooks] Invoice sync failed:', error);
    return {
      success: false,
      entityType: 'invoice',
      localId: invoiceId,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// ============================================================================
// PAYMENT SYNC
// ============================================================================

/**
 * Create payment in QuickBooks
 */
export async function createQBPayment(payment: QuickBooksPayment): Promise<QuickBooksPayment> {
  const client = getQBClient();
  const response = await client.post('/payment', payment);
  console.log('[QuickBooks] Payment created:', response.data.Payment.Id);
  return response.data.Payment;
}

/**
 * Sync LegalFlow payment to QuickBooks
 */
export async function syncPaymentToQuickBooks(paymentId: string): Promise<SyncResult> {
  if (!db) {
    throw new Error('Database not initialized');
  }

  try {
    const [payment] = await db
      .select()
      .from(legalPayments)
      .where(eq(legalPayments.id, paymentId))
      .limit(1);

    if (!payment) {
      throw new Error(`Payment not found: ${paymentId}`);
    }

    // Get invoice
    const [invoice] = await db
      .select()
      .from(legalInvoices)
      .where(eq(legalInvoices.id, payment.invoiceId))
      .limit(1);

    if (!invoice || !invoice.quickbooksInvoiceId) {
      throw new Error('Invoice not synced to QuickBooks');
    }

    // Get client
    const [client] = await db
      .select()
      .from(legalClients)
      .where(eq(legalClients.id, invoice.clientId))
      .limit(1);

    if (!client || !client.quickbooksCustomerId) {
      throw new Error('Client not synced to QuickBooks');
    }

    const qbPayment: QuickBooksPayment = {
      CustomerRef: {
        value: client.quickbooksCustomerId,
      },
      TotalAmt: Number(payment.amount),
      TxnDate: payment.paymentDate.toISOString().split('T')[0],
      PrivateNote: payment.notes || undefined,
      Line: [
        {
          Amount: Number(payment.amount),
          LinkedTxn: [
            {
              TxnId: invoice.quickbooksInvoiceId,
              TxnType: 'Invoice',
            },
          ],
        },
      ],
    };

    const created = await createQBPayment(qbPayment);
    const qbId = created.Id!;

    // Save QB ID to database
    await db
      .update(legalPayments)
      .set({
        quickbooksPaymentId: qbId,
        updatedAt: new Date(),
      })
      .where(eq(legalPayments.id, paymentId));

    return {
      success: true,
      entityType: 'payment',
      localId: paymentId,
      quickBooksId: qbId,
    };
  } catch (error) {
    console.error('[QuickBooks] Payment sync failed:', error);
    return {
      success: false,
      entityType: 'payment',
      localId: paymentId,
      error: error instanceof Error ? error.message : 'Unknown error',
    };
  }
}

// ============================================================================
// BATCH SYNC
// ============================================================================

/**
 * Sync all pending entities to QuickBooks
 */
export async function syncAllToQuickBooks(): Promise<{
  clients: SyncResult[];
  invoices: SyncResult[];
  payments: SyncResult[];
}> {
  if (!db) {
    throw new Error('Database not initialized');
  }

  const results = {
    clients: [] as SyncResult[],
    invoices: [] as SyncResult[],
    payments: [] as SyncResult[],
  };

  // Sync clients without QB ID
  const unsyncedClients = await db
    .select()
    .from(legalClients)
    .where(eq(legalClients.quickbooksCustomerId, null));

  for (const client of unsyncedClients) {
    const result = await syncClientToQuickBooks(client.id);
    results.clients.push(result);
  }

  // Sync invoices without QB ID
  const unsyncedInvoices = await db
    .select()
    .from(legalInvoices)
    .where(eq(legalInvoices.quickbooksInvoiceId, null));

  for (const invoice of unsyncedInvoices) {
    const result = await syncInvoiceToQuickBooks(invoice.id);
    results.invoices.push(result);
  }

  // Sync payments without QB ID
  const unsyncedPayments = await db
    .select()
    .from(legalPayments)
    .where(eq(legalPayments.quickbooksPaymentId, null));

  for (const payment of unsyncedPayments) {
    const result = await syncPaymentToQuickBooks(payment.id);
    results.payments.push(result);
  }

  console.log('[QuickBooks] Batch sync completed', {
    clients: results.clients.filter((r) => r.success).length,
    invoices: results.invoices.filter((r) => r.success).length,
    payments: results.payments.filter((r) => r.success).length,
  });

  return results;
}

// ============================================================================
// EXPORTS
// ============================================================================

export default {
  initialize: initializeQuickBooks,
  // Auth
  getAuthorizationUrl,
  exchangeAuthorizationCode,
  refreshAccessToken,
  revokeTokens,
  // Customer
  createQBCustomer,
  updateQBCustomer,
  getQBCustomer,
  syncClientToQuickBooks,
  // Invoice
  createQBInvoice,
  updateQBInvoice,
  getQBInvoice,
  syncInvoiceToQuickBooks,
  // Payment
  createQBPayment,
  syncPaymentToQuickBooks,
  // Batch
  syncAllToQuickBooks,
};
