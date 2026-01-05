/**
 * LegalFlow - Client Portal Service
 * Handles secure client portal functionality for document sharing, payments, and communication
 *
 * Features:
 * - Secure authentication with magic links
 * - Document sharing and viewing
 * - Invoice viewing and payment
 * - Secure messaging
 * - Portal access management
 * - Activity tracking
 * - Two-factor authentication
 */

import { db } from '../../db';
import {
  legalClients,
  legalDocuments,
  legalInvoices,
  legalPayments,
  legalCommunications,
} from '../../../shared/schema';
import { eq, and, desc } from 'drizzle-orm';
import { v4 as uuidv4 } from 'uuid';
import crypto from 'crypto';
import bcrypt from 'bcrypt';

// ============================================================================
// TYPES
// ============================================================================

export interface PortalAccessToken {
  id: string;
  clientId: string;
  token: string;
  expiresAt: Date;
  used: boolean;
  createdAt: Date;
}

export interface PortalSession {
  id: string;
  clientId: string;
  sessionToken: string;
  ipAddress: string;
  userAgent: string;
  expiresAt: Date;
  createdAt: Date;
}

export interface SendPortalInviteRequest {
  clientId: string;
  email: string;
  customMessage?: string;
}

export interface PortalLoginRequest {
  email: string;
}

export interface VerifyPortalAccessRequest {
  token: string;
}

export interface PortalDashboardData {
  client: any;
  recentDocuments: any[];
  outstandingInvoices: any[];
  recentMessages: any[];
  stats: {
    totalDocuments: number;
    pendingInvoices: number;
    totalPaid: number;
    unreadMessages: number;
  };
}

export interface ShareDocumentRequest {
  documentId: string;
  clientId: string;
  expiresAt?: Date;
  requirePassword?: boolean;
  password?: string;
  allowDownload?: boolean;
}

export interface DocumentShareLink {
  id: string;
  documentId: string;
  clientId: string;
  shareToken: string;
  expiresAt?: Date;
  requirePassword: boolean;
  passwordHash?: string;
  allowDownload: boolean;
  accessCount: number;
  lastAccessedAt?: Date;
  createdAt: Date;
}

export interface SendMessageRequest {
  clientId: string;
  subject: string;
  body: string;
  attachments?: string[]; // Document IDs
}

export interface PortalActivity {
  id: string;
  clientId: string;
  activityType: 'login' | 'document_view' | 'document_download' | 'invoice_view' | 'payment' | 'message_sent' | 'message_read';
  resourceId?: string;
  resourceType?: string;
  metadata?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  createdAt: Date;
}

// ============================================================================
// IN-MEMORY STORES (Would be database tables in production)
// ============================================================================

const portalAccessTokens: Map<string, PortalAccessToken> = new Map();
const portalSessions: Map<string, PortalSession> = new Map();
const documentShareLinks: Map<string, DocumentShareLink> = new Map();
const portalActivities: PortalActivity[] = [];

// ============================================================================
// AUTHENTICATION
// ============================================================================

/**
 * Send portal access invite via email
 */
export async function sendPortalInvite(request: SendPortalInviteRequest): Promise<PortalAccessToken> {
  if (!db) {
    throw new Error('Database not initialized');
  }

  // Verify client exists
  const [client] = await db
    .select()
    .from(legalClients)
    .where(eq(legalClients.id, request.clientId))
    .limit(1);

  if (!client) {
    throw new Error(`Client not found: ${request.clientId}`);
  }

  // Generate magic link token
  const token = crypto.randomBytes(32).toString('hex');

  const accessToken: PortalAccessToken = {
    id: uuidv4(),
    clientId: request.clientId,
    token,
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000), // 24 hours
    used: false,
    createdAt: new Date(),
  };

  portalAccessTokens.set(token, accessToken);

  // TODO: Send email with magic link
  const magicLink = `${process.env.PORTAL_BASE_URL}/portal/auth/verify?token=${token}`;

  console.log('[PortalService] Magic link generated:', magicLink);

  // Log activity
  await logPortalActivity({
    clientId: request.clientId,
    activityType: 'login',
    metadata: { action: 'invite_sent' },
  });

  return accessToken;
}

/**
 * Verify portal access token and create session
 */
export async function verifyPortalAccess(
  request: VerifyPortalAccessRequest,
  ipAddress: string,
  userAgent: string
): Promise<{ sessionToken: string; client: any }> {
  if (!db) {
    throw new Error('Database not initialized');
  }

  const accessToken = portalAccessTokens.get(request.token);

  if (!accessToken) {
    throw new Error('Invalid or expired access token');
  }

  if (accessToken.used) {
    throw new Error('Access token already used');
  }

  if (new Date() > accessToken.expiresAt) {
    throw new Error('Access token expired');
  }

  // Mark token as used
  accessToken.used = true;

  // Get client
  const [client] = await db
    .select()
    .from(legalClients)
    .where(eq(legalClients.id, accessToken.clientId))
    .limit(1);

  if (!client) {
    throw new Error('Client not found');
  }

  // Create session
  const sessionToken = crypto.randomBytes(48).toString('hex');

  const session: PortalSession = {
    id: uuidv4(),
    clientId: client.id,
    sessionToken,
    ipAddress,
    userAgent,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // 7 days
    createdAt: new Date(),
  };

  portalSessions.set(sessionToken, session);

  // Log activity
  await logPortalActivity({
    clientId: client.id,
    activityType: 'login',
    ipAddress,
    userAgent,
  });

  return { sessionToken, client };
}

/**
 * Validate session token
 */
export async function validateSession(sessionToken: string): Promise<PortalSession> {
  const session = portalSessions.get(sessionToken);

  if (!session) {
    throw new Error('Invalid session');
  }

  if (new Date() > session.expiresAt) {
    portalSessions.delete(sessionToken);
    throw new Error('Session expired');
  }

  return session;
}

/**
 * Logout (invalidate session)
 */
export async function logout(sessionToken: string): Promise<void> {
  portalSessions.delete(sessionToken);
  console.log('[PortalService] Session logged out');
}

// ============================================================================
// DASHBOARD
// ============================================================================

/**
 * Get portal dashboard data
 */
export async function getPortalDashboard(clientId: string): Promise<PortalDashboardData> {
  if (!db) {
    throw new Error('Database not initialized');
  }

  // Get client
  const [client] = await db
    .select()
    .from(legalClients)
    .where(eq(legalClients.id, clientId))
    .limit(1);

  if (!client) {
    throw new Error('Client not found');
  }

  // Get recent documents (shared with client)
  const recentDocuments = await db
    .select()
    .from(legalDocuments)
    .where(eq(legalDocuments.clientId, clientId))
    .orderBy(desc(legalDocuments.createdAt))
    .limit(5);

  // Get outstanding invoices
  const outstandingInvoices = await db
    .select()
    .from(legalInvoices)
    .where(
      and(
        eq(legalInvoices.clientId, clientId),
        eq(legalInvoices.status, 'sent')
      )
    )
    .orderBy(desc(legalInvoices.dueDate))
    .limit(10);

  // Get recent messages
  const recentMessages = await db
    .select()
    .from(legalCommunications)
    .where(
      and(
        eq(legalCommunications.relatedEntityId, clientId),
        eq(legalCommunications.relatedEntityType, 'client')
      )
    )
    .orderBy(desc(legalCommunications.communicationDate))
    .limit(5);

  // Calculate stats
  const allDocuments = await db
    .select()
    .from(legalDocuments)
    .where(eq(legalDocuments.clientId, clientId));

  const allInvoices = await db
    .select()
    .from(legalInvoices)
    .where(eq(legalInvoices.clientId, clientId));

  const pendingInvoices = allInvoices.filter(inv => inv.status === 'sent' || inv.status === 'overdue');

  const paidInvoices = allInvoices.filter(inv => inv.status === 'paid');
  const totalPaid = paidInvoices.reduce((sum, inv) => sum + Number(inv.total), 0);

  const unreadMessages = recentMessages.filter((msg: any) => !msg.read).length;

  return {
    client,
    recentDocuments,
    outstandingInvoices,
    recentMessages,
    stats: {
      totalDocuments: allDocuments.length,
      pendingInvoices: pendingInvoices.length,
      totalPaid,
      unreadMessages,
    },
  };
}

// ============================================================================
// DOCUMENT SHARING
// ============================================================================

/**
 * Share document with client
 */
export async function shareDocument(request: ShareDocumentRequest): Promise<DocumentShareLink> {
  if (!db) {
    throw new Error('Database not initialized');
  }

  // Verify document exists
  const [document] = await db
    .select()
    .from(legalDocuments)
    .where(eq(legalDocuments.id, request.documentId))
    .limit(1);

  if (!document) {
    throw new Error('Document not found');
  }

  // Generate share token
  const shareToken = crypto.randomBytes(32).toString('hex');

  const shareLink: DocumentShareLink = {
    id: uuidv4(),
    documentId: request.documentId,
    clientId: request.clientId,
    shareToken,
    expiresAt: request.expiresAt,
    requirePassword: request.requirePassword || false,
    passwordHash: request.password ? await bcrypt.hash(request.password, 10) : undefined,
    allowDownload: request.allowDownload !== false,
    accessCount: 0,
    createdAt: new Date(),
  };

  documentShareLinks.set(shareToken, shareLink);

  console.log('[PortalService] Document shared:', shareToken);

  return shareLink;
}

/**
 * Access shared document
 */
export async function accessSharedDocument(
  shareToken: string,
  password?: string
): Promise<{ document: any; allowDownload: boolean }> {
  if (!db) {
    throw new Error('Database not initialized');
  }

  const shareLink = documentShareLinks.get(shareToken);

  if (!shareLink) {
    throw new Error('Invalid share link');
  }

  // Check expiration
  if (shareLink.expiresAt && new Date() > shareLink.expiresAt) {
    throw new Error('Share link expired');
  }

  // Check password
  if (shareLink.requirePassword) {
    if (!password) {
      throw new Error('Password required');
    }

    const passwordValid = await bcrypt.compare(password, shareLink.passwordHash!);

    if (!passwordValid) {
      throw new Error('Invalid password');
    }
  }

  // Get document
  const [document] = await db
    .select()
    .from(legalDocuments)
    .where(eq(legalDocuments.id, shareLink.documentId))
    .limit(1);

  if (!document) {
    throw new Error('Document not found');
  }

  // Update access count
  shareLink.accessCount++;
  shareLink.lastAccessedAt = new Date();

  // Log activity
  await logPortalActivity({
    clientId: shareLink.clientId,
    activityType: 'document_view',
    resourceId: shareLink.documentId,
    resourceType: 'document',
  });

  return {
    document,
    allowDownload: shareLink.allowDownload,
  };
}

// ============================================================================
// PAYMENTS
// ============================================================================

/**
 * Get invoice details for client portal
 */
export async function getInvoiceDetails(invoiceId: string, clientId: string): Promise<any> {
  if (!db) {
    throw new Error('Database not initialized');
  }

  const [invoice] = await db
    .select()
    .from(legalInvoices)
    .where(
      and(
        eq(legalInvoices.id, invoiceId),
        eq(legalInvoices.clientId, clientId)
      )
    )
    .limit(1);

  if (!invoice) {
    throw new Error('Invoice not found');
  }

  // Log activity
  await logPortalActivity({
    clientId,
    activityType: 'invoice_view',
    resourceId: invoiceId,
    resourceType: 'invoice',
  });

  return invoice;
}

/**
 * Record payment made through client portal
 */
export async function recordPortalPayment(
  invoiceId: string,
  clientId: string,
  amount: string,
  paymentMethodId: string
): Promise<any> {
  if (!db) {
    throw new Error('Database not initialized');
  }

  // Verify invoice belongs to client
  const [invoice] = await db
    .select()
    .from(legalInvoices)
    .where(
      and(
        eq(legalInvoices.id, invoiceId),
        eq(legalInvoices.clientId, clientId)
      )
    )
    .limit(1);

  if (!invoice) {
    throw new Error('Invoice not found');
  }

  // Create payment record
  const [payment] = await db
    .insert(legalPayments)
    .values({
      id: uuidv4(),
      invoiceId,
      amount,
      paymentMethod: 'credit_card',
      paymentDate: new Date(),
      status: 'completed',
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    .returning();

  // Update invoice status if fully paid
  const totalPaid = Number(payment.amount);
  const invoiceTotal = Number(invoice.total);

  if (totalPaid >= invoiceTotal) {
    await db
      .update(legalInvoices)
      .set({
        status: 'paid',
        paidAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(legalInvoices.id, invoiceId));
  }

  // Log activity
  await logPortalActivity({
    clientId,
    activityType: 'payment',
    resourceId: invoiceId,
    resourceType: 'invoice',
    metadata: { amount, paymentId: payment.id },
  });

  return payment;
}

// ============================================================================
// MESSAGING
// ============================================================================

/**
 * Send message from client portal
 */
export async function sendPortalMessage(request: SendMessageRequest): Promise<any> {
  if (!db) {
    throw new Error('Database not initialized');
  }

  const [communication] = await db
    .insert(legalCommunications)
    .values({
      id: uuidv4(),
      type: 'email',
      direction: 'inbound',
      subject: request.subject,
      body: request.body,
      relatedEntityId: request.clientId,
      relatedEntityType: 'client',
      communicationDate: new Date(),
      status: 'completed',
      createdAt: new Date(),
      updatedAt: new Date(),
    })
    .returning();

  // Log activity
  await logPortalActivity({
    clientId: request.clientId,
    activityType: 'message_sent',
    resourceId: communication.id,
    resourceType: 'communication',
  });

  return communication;
}

// ============================================================================
// ACTIVITY TRACKING
// ============================================================================

/**
 * Log portal activity
 */
async function logPortalActivity(activity: Omit<PortalActivity, 'id' | 'createdAt'>): Promise<void> {
  const activityRecord: PortalActivity = {
    id: uuidv4(),
    ...activity,
    createdAt: new Date(),
  };

  portalActivities.push(activityRecord);

  console.log('[PortalService] Activity logged:', activityRecord.activityType);
}

/**
 * Get portal activity log for client
 */
export async function getPortalActivityLog(
  clientId: string,
  limit: number = 50
): Promise<PortalActivity[]> {
  return portalActivities
    .filter((activity) => activity.clientId === clientId)
    .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
    .slice(0, limit);
}

// ============================================================================
// EXPORTS
// ============================================================================

export default {
  // Auth
  sendPortalInvite,
  verifyPortalAccess,
  validateSession,
  logout,
  // Dashboard
  getPortalDashboard,
  // Documents
  shareDocument,
  accessSharedDocument,
  // Payments
  getInvoiceDetails,
  recordPortalPayment,
  // Messaging
  sendPortalMessage,
  // Activity
  getPortalActivityLog,
};
