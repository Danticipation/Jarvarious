/**
 * LegalFlow - DocuSign E-Signature Integration Service
 * Handles electronic signature workflows with DocuSign
 *
 * Features:
 * - Envelope creation and sending
 * - Template-based document generation
 * - Multi-party signing workflows
 * - Signature status tracking
 * - Document retrieval
 * - Webhook event handling
 * - OAuth 2.0 authentication
 * - Embedded signing support
 */

import axios, { AxiosInstance } from 'axios';
import { db } from '../../db';
import { legalDocuments, legalClients } from '../../../shared/schema';
import { eq } from 'drizzle-orm';
import * as fs from 'fs/promises';

// ============================================================================
// TYPES
// ============================================================================

export interface DocuSignConfig {
  integratorKey: string; // Client ID
  clientSecret: string;
  redirectUri: string;
  environment: 'demo' | 'production';
  accountId?: string;
}

export interface DocuSignTokens {
  accessToken: string;
  refreshToken: string;
  expiresAt: Date;
  accountId: string;
}

export interface CreateEnvelopeRequest {
  emailSubject: string;
  emailMessage?: string;
  documentId: string;
  documentPath: string;
  documentName: string;
  recipients: EnvelopeRecipient[];
  status: 'created' | 'sent';
  templateId?: string;
}

export interface EnvelopeRecipient {
  name: string;
  email: string;
  recipientId: string;
  routingOrder: number;
  role?: string;
  clientUserId?: string; // For embedded signing
  tabs?: RecipientTabs;
}

export interface RecipientTabs {
  signHereTabs?: SignHereTab[];
  dateSignedTabs?: DateSignedTab[];
  textTabs?: TextTab[];
  checkboxTabs?: CheckboxTab[];
}

export interface SignHereTab {
  anchorString?: string;
  anchorXOffset?: string;
  anchorYOffset?: string;
  anchorUnits?: 'pixels' | 'mms' | 'cms';
  pageNumber?: string;
  xPosition?: string;
  yPosition?: string;
}

export interface DateSignedTab {
  anchorString?: string;
  anchorXOffset?: string;
  anchorYOffset?: string;
  pageNumber?: string;
  xPosition?: string;
  yPosition?: string;
}

export interface TextTab {
  tabLabel: string;
  value?: string;
  anchorString?: string;
  anchorXOffset?: string;
  anchorYOffset?: string;
  required?: boolean;
}

export interface CheckboxTab {
  tabLabel: string;
  selected?: boolean;
  anchorString?: string;
  anchorXOffset?: string;
  anchorYOffset?: string;
}

export interface EnvelopeStatus {
  envelopeId: string;
  status: string;
  sentDateTime?: string;
  deliveredDateTime?: string;
  signedDateTime?: string;
  completedDateTime?: string;
  declinedDateTime?: string;
  voidedDateTime?: string;
  recipients: RecipientStatus[];
}

export interface RecipientStatus {
  recipientId: string;
  name: string;
  email: string;
  status: string;
  signedDateTime?: string;
  deliveredDateTime?: string;
  declinedReason?: string;
}

export interface EmbeddedSigningUrl {
  url: string;
  expiresAt: Date;
}

// ============================================================================
// DOCUSIGN CLIENT
// ============================================================================

let dsConfig: DocuSignConfig | null = null;
let dsTokens: DocuSignTokens | null = null;
let dsClient: AxiosInstance | null = null;

const DS_AUTH_BASE = {
  demo: 'https://account-d.docusign.com',
  production: 'https://account.docusign.com',
};

const DS_API_BASE = {
  demo: 'https://demo.docusign.net/restapi',
  production: 'https://www.docusign.net/restapi',
};

/**
 * Initialize DocuSign client
 */
export function initializeDocuSign(config: DocuSignConfig, tokens?: DocuSignTokens): void {
  dsConfig = config;

  if (tokens) {
    dsTokens = tokens;
  }

  const baseURL = `${DS_API_BASE[config.environment]}/v2.1/accounts/${config.accountId || tokens?.accountId}`;

  dsClient = axios.create({
    baseURL,
    headers: {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    },
  });

  // Add request interceptor to add auth token
  dsClient.interceptors.request.use(
    async (config) => {
      if (dsTokens) {
        // Check if token is expired
        if (new Date() >= dsTokens.expiresAt) {
          await refreshAccessToken();
        }

        config.headers.Authorization = `Bearer ${dsTokens.accessToken}`;
      }
      return config;
    },
    (error) => {
      return Promise.reject(error);
    }
  );

  console.log('[DocuSign] Client initialized');
}

/**
 * Get DocuSign client instance
 */
function getDSClient(): AxiosInstance {
  if (!dsClient || !dsConfig) {
    throw new Error('DocuSign client not initialized. Call initializeDocuSign() first.');
  }
  return dsClient;
}

// ============================================================================
// OAUTH 2.0 AUTHENTICATION
// ============================================================================

/**
 * Get authorization URL for OAuth flow
 */
export function getAuthorizationUrl(state: string): string {
  if (!dsConfig) {
    throw new Error('DocuSign not initialized');
  }

  const authUrl = `${DS_AUTH_BASE[dsConfig.environment]}/oauth/auth`;
  const params = new URLSearchParams({
    response_type: 'code',
    scope: 'signature impersonation',
    client_id: dsConfig.integratorKey,
    redirect_uri: dsConfig.redirectUri,
    state,
  });

  return `${authUrl}?${params.toString()}`;
}

/**
 * Exchange authorization code for tokens
 */
export async function exchangeAuthorizationCode(code: string): Promise<DocuSignTokens> {
  if (!dsConfig) {
    throw new Error('DocuSign not initialized');
  }

  const tokenUrl = `${DS_AUTH_BASE[dsConfig.environment]}/oauth/token`;

  const response = await axios.post(
    tokenUrl,
    new URLSearchParams({
      grant_type: 'authorization_code',
      code,
    }),
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${Buffer.from(`${dsConfig.integratorKey}:${dsConfig.clientSecret}`).toString('base64')}`,
      },
    }
  );

  // Get user info to get account ID
  const userInfoResponse = await axios.get(
    `${DS_AUTH_BASE[dsConfig.environment]}/oauth/userinfo`,
    {
      headers: {
        'Authorization': `Bearer ${response.data.access_token}`,
      },
    }
  );

  const accountId = userInfoResponse.data.accounts[0].account_id;

  const tokens: DocuSignTokens = {
    accessToken: response.data.access_token,
    refreshToken: response.data.refresh_token,
    expiresAt: new Date(Date.now() + response.data.expires_in * 1000),
    accountId,
  };

  dsTokens = tokens;

  // Reinitialize client with new tokens
  if (dsConfig) {
    initializeDocuSign({ ...dsConfig, accountId }, tokens);
  }

  console.log('[DocuSign] Tokens obtained');

  return tokens;
}

/**
 * Refresh access token
 */
export async function refreshAccessToken(): Promise<DocuSignTokens> {
  if (!dsConfig || !dsTokens) {
    throw new Error('DocuSign not initialized or no refresh token available');
  }

  const tokenUrl = `${DS_AUTH_BASE[dsConfig.environment]}/oauth/token`;

  const response = await axios.post(
    tokenUrl,
    new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: dsTokens.refreshToken,
    }),
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${Buffer.from(`${dsConfig.integratorKey}:${dsConfig.clientSecret}`).toString('base64')}`,
      },
    }
  );

  dsTokens = {
    accessToken: response.data.access_token,
    refreshToken: response.data.refresh_token,
    expiresAt: new Date(Date.now() + response.data.expires_in * 1000),
    accountId: dsTokens.accountId,
  };

  console.log('[DocuSign] Tokens refreshed');

  return dsTokens;
}

/**
 * Revoke tokens
 */
export async function revokeTokens(): Promise<void> {
  if (!dsConfig || !dsTokens) {
    throw new Error('DocuSign not initialized');
  }

  const revokeUrl = `${DS_AUTH_BASE[dsConfig.environment]}/oauth/revoke`;

  await axios.post(
    revokeUrl,
    new URLSearchParams({
      token: dsTokens.refreshToken,
    }),
    {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Authorization': `Basic ${Buffer.from(`${dsConfig.integratorKey}:${dsConfig.clientSecret}`).toString('base64')}`,
      },
    }
  );

  dsTokens = null;

  console.log('[DocuSign] Tokens revoked');
}

// ============================================================================
// ENVELOPE OPERATIONS
// ============================================================================

/**
 * Create and send envelope
 */
export async function createEnvelope(request: CreateEnvelopeRequest): Promise<{ envelopeId: string }> {
  const client = getDSClient();

  if (!db) {
    throw new Error('Database not initialized');
  }

  // Read document file
  const documentBuffer = await fs.readFile(request.documentPath);
  const documentBase64 = documentBuffer.toString('base64');

  // Build envelope definition
  const envelopeDefinition = {
    emailSubject: request.emailSubject,
    emailMessage: request.emailMessage,
    status: request.status,
    documents: [
      {
        documentBase64,
        name: request.documentName,
        fileExtension: request.documentName.split('.').pop(),
        documentId: '1',
      },
    ],
    recipients: {
      signers: request.recipients.map((recipient) => ({
        email: recipient.email,
        name: recipient.name,
        recipientId: recipient.recipientId,
        routingOrder: recipient.routingOrder,
        roleName: recipient.role,
        clientUserId: recipient.clientUserId,
        tabs: recipient.tabs,
      })),
    },
  };

  const response = await client.post('/envelopes', envelopeDefinition);

  const envelopeId = response.data.envelopeId;

  // Update document record with envelope ID
  await db
    .update(legalDocuments)
    .set({
      docusignEnvelopeId: envelopeId,
      updatedAt: new Date(),
    })
    .where(eq(legalDocuments.id, request.documentId));

  console.log('[DocuSign] Envelope created:', envelopeId);

  return { envelopeId };
}

/**
 * Get envelope status
 */
export async function getEnvelopeStatus(envelopeId: string): Promise<EnvelopeStatus> {
  const client = getDSClient();

  const response = await client.get(`/envelopes/${envelopeId}`);

  const envelope = response.data;

  // Get recipients
  const recipientsResponse = await client.get(`/envelopes/${envelopeId}/recipients`);

  const recipients: RecipientStatus[] = recipientsResponse.data.signers.map((signer: any) => ({
    recipientId: signer.recipientId,
    name: signer.name,
    email: signer.email,
    status: signer.status,
    signedDateTime: signer.signedDateTime,
    deliveredDateTime: signer.deliveredDateTime,
    declinedReason: signer.declinedReason,
  }));

  return {
    envelopeId: envelope.envelopeId,
    status: envelope.status,
    sentDateTime: envelope.sentDateTime,
    deliveredDateTime: envelope.deliveredDateTime,
    signedDateTime: envelope.signedDateTime,
    completedDateTime: envelope.completedDateTime,
    declinedDateTime: envelope.declinedDateTime,
    voidedDateTime: envelope.voidedDateTime,
    recipients,
  };
}

/**
 * Get signed document
 */
export async function getSignedDocument(envelopeId: string, documentId: string = '1'): Promise<Buffer> {
  const client = getDSClient();

  const response = await client.get(`/envelopes/${envelopeId}/documents/${documentId}`, {
    responseType: 'arraybuffer',
    headers: {
      'Accept': 'application/pdf',
    },
  });

  return Buffer.from(response.data);
}

/**
 * Download all envelope documents
 */
export async function downloadEnvelopeDocuments(envelopeId: string): Promise<Buffer> {
  const client = getDSClient();

  const response = await client.get(`/envelopes/${envelopeId}/documents/combined`, {
    responseType: 'arraybuffer',
    headers: {
      'Accept': 'application/pdf',
    },
  });

  return Buffer.from(response.data);
}

/**
 * Void envelope
 */
export async function voidEnvelope(envelopeId: string, reason: string): Promise<void> {
  const client = getDSClient();

  await client.put(`/envelopes/${envelopeId}`, {
    status: 'voided',
    voidedReason: reason,
  });

  console.log('[DocuSign] Envelope voided:', envelopeId);
}

/**
 * Resend envelope
 */
export async function resendEnvelope(envelopeId: string): Promise<void> {
  const client = getDSClient();

  await client.put(`/envelopes/${envelopeId}`, {
    resendEnvelope: 'true',
  });

  console.log('[DocuSign] Envelope resent:', envelopeId);
}

// ============================================================================
// EMBEDDED SIGNING
// ============================================================================

/**
 * Create embedded signing URL
 */
export async function createEmbeddedSigningUrl(
  envelopeId: string,
  recipientId: string,
  clientUserId: string,
  returnUrl: string
): Promise<EmbeddedSigningUrl> {
  const client = getDSClient();

  const response = await client.post(`/envelopes/${envelopeId}/views/recipient`, {
    returnUrl,
    authenticationMethod: 'none',
    clientUserId,
    recipientId,
    userName: '',
    email: '',
  });

  return {
    url: response.data.url,
    expiresAt: new Date(Date.now() + 5 * 60 * 1000), // 5 minutes
  };
}

// ============================================================================
// TEMPLATES
// ============================================================================

/**
 * Create envelope from template
 */
export async function createEnvelopeFromTemplate(
  templateId: string,
  recipients: EnvelopeRecipient[],
  emailSubject: string,
  emailMessage?: string
): Promise<{ envelopeId: string }> {
  const client = getDSClient();

  const envelopeDefinition = {
    templateId,
    emailSubject,
    emailMessage,
    status: 'sent',
    templateRoles: recipients.map((recipient) => ({
      email: recipient.email,
      name: recipient.name,
      roleName: recipient.role,
      clientUserId: recipient.clientUserId,
      tabs: recipient.tabs,
    })),
  };

  const response = await client.post('/envelopes', envelopeDefinition);

  console.log('[DocuSign] Envelope created from template:', response.data.envelopeId);

  return { envelopeId: response.data.envelopeId };
}

/**
 * List templates
 */
export async function listTemplates(): Promise<any[]> {
  const client = getDSClient();

  const response = await client.get('/templates');

  return response.data.envelopeTemplates || [];
}

// ============================================================================
// WEBHOOK HANDLING
// ============================================================================

/**
 * Process webhook event from DocuSign Connect
 */
export async function processWebhookEvent(event: any): Promise<void> {
  console.log('[DocuSign] Processing webhook event:', event.event);

  if (!db) {
    throw new Error('Database not initialized');
  }

  const envelopeId = event.data?.envelopeId;

  if (!envelopeId) {
    console.warn('[DocuSign] No envelope ID in webhook event');
    return;
  }

  // Update document status based on envelope status
  const status = event.data?.envelopeSummary?.status;

  if (status === 'completed') {
    // Download signed document
    const signedPdf = await getSignedDocument(envelopeId);

    // Update document record
    // TODO: Save signed document to storage and update database

    console.log('[DocuSign] Document signed:', envelopeId);
  } else if (status === 'declined') {
    console.log('[DocuSign] Document declined:', envelopeId);
    // TODO: Notify admin and client
  } else if (status === 'voided') {
    console.log('[DocuSign] Document voided:', envelopeId);
    // TODO: Update document status
  }
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Send document for signature
 */
export async function sendDocumentForSignature(
  documentId: string,
  clientId: string,
  emailSubject: string,
  emailMessage?: string
): Promise<{ envelopeId: string }> {
  if (!db) {
    throw new Error('Database not initialized');
  }

  // Get document
  const [document] = await db
    .select()
    .from(legalDocuments)
    .where(eq(legalDocuments.id, documentId))
    .limit(1);

  if (!document) {
    throw new Error(`Document not found: ${documentId}`);
  }

  // Get client
  const [client] = await db
    .select()
    .from(legalClients)
    .where(eq(legalClients.id, clientId))
    .limit(1);

  if (!client) {
    throw new Error(`Client not found: ${clientId}`);
  }

  // Create envelope
  const envelope = await createEnvelope({
    emailSubject,
    emailMessage,
    documentId,
    documentPath: document.filePath,
    documentName: document.fileName,
    status: 'sent',
    recipients: [
      {
        name: client.type === 'individual'
          ? `${client.firstName} ${client.lastName}`
          : client.companyName || '',
        email: client.email || '',
        recipientId: '1',
        routingOrder: 1,
        tabs: {
          signHereTabs: [
            {
              anchorString: '/sn1/',
              anchorXOffset: '0',
              anchorYOffset: '0',
              anchorUnits: 'pixels',
            },
          ],
          dateSignedTabs: [
            {
              anchorString: '/ds1/',
              anchorXOffset: '0',
              anchorYOffset: '0',
            },
          ],
        },
      },
    ],
  });

  return envelope;
}

// ============================================================================
// EXPORTS
// ============================================================================

export default {
  initialize: initializeDocuSign,
  // Auth
  getAuthorizationUrl,
  exchangeAuthorizationCode,
  refreshAccessToken,
  revokeTokens,
  // Envelopes
  createEnvelope,
  getEnvelopeStatus,
  getSignedDocument,
  downloadEnvelopeDocuments,
  voidEnvelope,
  resendEnvelope,
  // Embedded Signing
  createEmbeddedSigningUrl,
  // Templates
  createEnvelopeFromTemplate,
  listTemplates,
  // Webhooks
  processWebhookEvent,
  // Helpers
  sendDocumentForSignature,
};
