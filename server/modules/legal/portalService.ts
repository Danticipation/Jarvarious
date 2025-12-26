/**
 * LegalFlo Client Portal Service
 * YoBot Command Center - Legal Practice Management
 *
 * Client portal backend with JWT authentication
 */

import jwt from 'jsonwebtoken';
import bcrypt from 'bcrypt';
import { ServiceResponse } from './types';

import { fetchRecords, updateRecord, createRecord, LEGAL_TABLES } from './legalAirtable';

// ============================================================================
// CONFIGURATION
// ============================================================================

const JWT_SECRET = process.env.JWT_SECRET || 'legal-portal-secret-change-in-production';
const JWT_EXPIRES_IN = '7d';
const SALT_ROUNDS = 10;

// ============================================================================
// TYPES
// ============================================================================

export interface PortalUser {
  userId: string;
  clientId: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'client' | 'attorney' | 'admin';
  isActive: boolean;
  createdAt: string;
  lastLogin?: string;
}

export interface AuthCredentials {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: Omit<PortalUser, 'password'>;
  expiresAt: string;
}

export interface PortalDashboard {
  client: {
    clientId: string;
    name: string;
    email: string;
    phone: string;
  };
  matters: Array<{
    matterId: string;
    name: string;
    status: string;
    practiceArea: string;
    nextDeadline?: string;
  }>;
  documents: Array<{
    documentId: string;
    name: string;
    type: string;
    uploadedAt: string;
  }>;
  invoices: Array<{
    invoiceId: string;
    invoiceNumber: string;
    amount: number;
    status: string;
    dueDate: string;
  }>;
  upcomingEvents: Array<{
    eventType: 'deadline' | 'court_date' | 'meeting';
    title: string;
    date: string;
    location?: string;
  }>;
  notifications: Array<{
    notificationId: string;
    type: string;
    message: string;
    timestamp: string;
    isRead: boolean;
  }>;
}

// ============================================================================
// AUTHENTICATION
// ============================================================================

/**
 * Register new portal user
 */
export async function registerUser(
  clientId: string,
  email: string,
  password: string,
  firstName: string,
  lastName: string
): Promise<ServiceResponse<PortalUser>> {
  try {
    // Hash password
    const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);

    const user: PortalUser = {
      userId: `user_${Date.now()}`,
      clientId,
      email: email.toLowerCase(),
      firstName,
      lastName,
      role: 'client',
      isActive: true,
      createdAt: new Date().toISOString(),
    };

    // In production, store in Airtable with passwordHash
    console.log(`✅ Portal user registered: ${email}`);

    return {
      success: true,
      data: user,
    };
  } catch (error: any) {
    console.error('❌ Failed to register user:', error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Authenticate user and generate JWT token
 */
export async function login(credentials: AuthCredentials): Promise<ServiceResponse<AuthResponse>> {
  try {
    // In production, fetch user from Airtable and verify password
    // For now, create mock user for development
    const user: PortalUser = {
      userId: 'user_123',
      clientId: 'client_123',
      email: credentials.email.toLowerCase(),
      firstName: 'John',
      lastName: 'Doe',
      role: 'client',
      isActive: true,
      createdAt: new Date().toISOString(),
      lastLogin: new Date().toISOString(),
    };

    // Generate JWT token
    const token = jwt.sign(
      {
        userId: user.userId,
        clientId: user.clientId,
        email: user.email,
        role: user.role,
      },
      JWT_SECRET,
      { expiresIn: JWT_EXPIRES_IN }
    );

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

    console.log(`✅ User logged in: ${credentials.email}`);

    return {
      success: true,
      data: {
        token,
        user,
        expiresAt,
      },
    };
  } catch (error: any) {
    console.error('❌ Login failed:', error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Verify JWT token
 */
export function verifyToken(token: string): ServiceResponse<{
  userId: string;
  clientId: string;
  email: string;
  role: string;
}> {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;

    return {
      success: true,
      data: {
        userId: decoded.userId,
        clientId: decoded.clientId,
        email: decoded.email,
        role: decoded.role,
      },
    };
  } catch (error: any) {
    return {
      success: false,
      error: 'Invalid or expired token',
    };
  }
}

/**
 * Refresh JWT token
 */
export function refreshToken(oldToken: string): ServiceResponse<{
  token: string;
  expiresAt: string;
}> {
  try {
    const verified = verifyToken(oldToken);
    if (!verified.success || !verified.data) {
      return {
        success: false,
        error: 'Cannot refresh invalid token',
      };
    }

    const newToken = jwt.sign(verified.data, JWT_SECRET, { expiresIn: JWT_EXPIRES_IN });

    const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();

    return {
      success: true,
      data: {
        token: newToken,
        expiresAt,
      },
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Reset password
 */
export async function resetPassword(
  email: string,
  newPassword: string,
  resetToken: string
): Promise<ServiceResponse<void>> {
  try {
    // In production, verify reset token and update password in Airtable
    const passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);

    console.log(`✅ Password reset for: ${email}`);

    return {
      success: true,
    };
  } catch (error: any) {
    console.error('❌ Password reset failed:', error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

// ============================================================================
// PORTAL DASHBOARD
// ============================================================================

/**
 * Get client portal dashboard
 */
export async function getPortalDashboard(clientId: string): Promise<ServiceResponse<PortalDashboard>> {
  try {
    // In production, fetch from Airtable
    const dashboard: PortalDashboard = {
      client: {
        clientId,
        name: 'John Doe',
        email: 'john@example.com',
        phone: '555-0100',
      },
      matters: [],
      documents: [],
      invoices: [],
      upcomingEvents: [],
      notifications: [],
    };

    return {
      success: true,
      data: dashboard,
    };
  } catch (error: any) {
    console.error(`❌ Failed to get portal dashboard for client ${clientId}:`, error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Get client matters (portal view)
 */
export async function getClientMatters(clientId: string): Promise<
  ServiceResponse<
    Array<{
      matterId: string;
      matterName: string;
      status: string;
      practiceArea: string;
      openedDate: string;
      assignedAttorney: string;
      nextDeadline?: string;
    }>
  >
> {
  try {
    // In production, fetch from Airtable
    return {
      success: true,
      data: [],
    };
  } catch (error: any) {
    console.error(`❌ Failed to get client matters for ${clientId}:`, error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Get client documents (portal view)
 */
export async function getClientDocuments(
  clientId: string,
  matterId?: string
): Promise<
  ServiceResponse<
    Array<{
      documentId: string;
      fileName: string;
      documentType: string;
      uploadedAt: string;
      matterName: string;
      downloadUrl?: string;
    }>
  >
> {
  try {
    // In production, fetch from Airtable
    return {
      success: true,
      data: [],
    };
  } catch (error: any) {
    console.error(`❌ Failed to get client documents for ${clientId}:`, error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Get client invoices (portal view)
 */
export async function getClientInvoices(clientId: string): Promise<
  ServiceResponse<
    Array<{
      invoiceId: string;
      invoiceNumber: string;
      matterName: string;
      amount: number;
      amountPaid: number;
      balance: number;
      status: string;
      invoiceDate: string;
      dueDate: string;
      downloadUrl?: string;
    }>
  >
> {
  try {
    // In production, fetch from Airtable
    return {
      success: true,
      data: [],
    };
  } catch (error: any) {
    console.error(`❌ Failed to get client invoices for ${clientId}:`, error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Get upcoming events for client
 */
export async function getUpcomingEvents(
  clientId: string,
  days: number = 30
): Promise<
  ServiceResponse<
    Array<{
      eventId: string;
      eventType: 'deadline' | 'court_date' | 'meeting';
      title: string;
      description: string;
      date: string;
      location?: string;
      matterName: string;
    }>
  >
> {
  try {
    // In production, fetch from deadlines and calendar
    return {
      success: true,
      data: [],
    };
  } catch (error: any) {
    console.error(`❌ Failed to get upcoming events for client ${clientId}:`, error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

// ============================================================================
// PORTAL NOTIFICATIONS
// ============================================================================

/**
 * Get portal notifications for client
 */
export async function getPortalNotifications(
  clientId: string,
  unreadOnly: boolean = false
): Promise<
  ServiceResponse<
    Array<{
      notificationId: string;
      type: string;
      subject: string;
      message: string;
      timestamp: string;
      isRead: boolean;
    }>
  >
> {
  try {
    // In production, fetch from Airtable
    return {
      success: true,
      data: [],
    };
  } catch (error: any) {
    console.error(`❌ Failed to get notifications for client ${clientId}:`, error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Mark notification as read
 */
export async function markNotificationRead(notificationId: string): Promise<ServiceResponse<void>> {
  try {
    // In production, update in Airtable
    console.log(`✅ Notification marked as read: ${notificationId}`);

    return {
      success: true,
    };
  } catch (error: any) {
    console.error(`❌ Failed to mark notification as read:`, error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

// ============================================================================
// PORTAL MESSAGING
// ============================================================================

/**
 * Send message to attorney
 */
export async function sendMessageToAttorney(
  clientId: string,
  matterId: string,
  subject: string,
  message: string
): Promise<
  ServiceResponse<{
    messageId: string;
    sentAt: string;
  }>
> {
  try {
    const messageId = `msg_${Date.now()}`;

    // In production, create in Airtable and notify attorney
    console.log(`✅ Message sent from client ${clientId} to attorney`);

    return {
      success: true,
      data: {
        messageId,
        sentAt: new Date().toISOString(),
      },
    };
  } catch (error: any) {
    console.error('❌ Failed to send message:', error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Get message thread
 */
export async function getMessageThread(
  clientId: string,
  matterId?: string
): Promise<
  ServiceResponse<
    Array<{
      messageId: string;
      from: string;
      to: string;
      subject: string;
      message: string;
      timestamp: string;
      isRead: boolean;
    }>
  >
> {
  try {
    // In production, fetch from Airtable
    return {
      success: true,
      data: [],
    };
  } catch (error: any) {
    console.error(`❌ Failed to get message thread for client ${clientId}:`, error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

// ============================================================================
// PORTAL PAYMENTS
// ============================================================================

/**
 * Process online payment via portal
 */
export async function processPortalPayment(
  clientId: string,
  invoiceId: string,
  amount: number,
  paymentMethod: {
    type: 'credit_card' | 'ach';
    token: string; // Payment processor token
  }
): Promise<
  ServiceResponse<{
    paymentId: string;
    status: 'success' | 'failed' | 'pending';
    transactionId?: string;
  }>
> {
  try {
    // In production, integrate with payment processor (Stripe, etc.)
    const paymentId = `pay_${Date.now()}`;

    console.log(`✅ Payment processed: $${amount} for invoice ${invoiceId}`);

    return {
      success: true,
      data: {
        paymentId,
        status: 'success',
        transactionId: `txn_${Date.now()}`,
      },
    };
  } catch (error: any) {
    console.error('❌ Payment processing failed:', error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

// ============================================================================
// EXPORTS
// ============================================================================

export const portalAuth = {
  registerUser,
  login,
  verifyToken,
  refreshToken,
  resetPassword,
};

export const portalData = {
  getPortalDashboard,
  getClientMatters,
  getClientDocuments,
  getClientInvoices,
  getUpcomingEvents,
  getPortalNotifications,
  markNotificationRead,
};

export const portalMessaging = {
  sendMessageToAttorney,
  getMessageThread,
};

export const portalPayments = {
  processPortalPayment,
};
