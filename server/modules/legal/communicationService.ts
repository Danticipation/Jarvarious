/**
 * LegalFlo Communication Service
 * YoBot Command Center - Legal Practice Management
 *
 * Unified communication routing for email, SMS, and portal notifications
 */

import { EventEmitter } from 'events';
import { createRecord, updateRecord, fetchRecords, LEGAL_TABLES } from './legalAirtable';

import { ServiceResponse, AirtableRecord } from './types';

import * as voiceService from './voiceService';

// ============================================================================
// CONFIGURATION
// ============================================================================

const communicationEmitter = new EventEmitter();

// ============================================================================
// TYPES
// ============================================================================

export interface CommunicationPreferences {
  clientId: string;
  emailEnabled: boolean;
  smsEnabled: boolean;
  portalEnabled: boolean;
  preferredMethod: 'email' | 'sms' | 'portal';
  deadlineReminders: boolean;
  invoiceNotifications: boolean;
  documentNotifications: boolean;
  courtDateReminders: boolean;
  emailAddress?: string;
  phoneNumber?: string;
}

export interface NotificationRequest {
  clientId: string;
  matterId?: string;
  type: 'deadline' | 'invoice' | 'document' | 'court_date' | 'general';
  subject: string;
  message: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  scheduledFor?: string; // ISO timestamp for scheduled sending
}

export interface CommunicationLog {
  logId: string;
  clientId: string;
  matterId?: string;
  channel: 'email' | 'sms' | 'portal' | 'voice';
  type: string;
  subject?: string;
  message: string;
  status: 'sent' | 'failed' | 'pending' | 'scheduled';
  sentAt?: string;
  failureReason?: string;
}

export interface BulkNotificationRequest {
  clientIds: string[];
  type: string;
  subject: string;
  message: string;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
}

// ============================================================================
// COMMUNICATION PREFERENCES
// ============================================================================

/**
 * Get communication preferences for a client
 */
export async function getPreferences(clientId: string): Promise<ServiceResponse<CommunicationPreferences>> {
  try {
    // In production, this would fetch from Airtable
    // For now, return default preferences
    const preferences: CommunicationPreferences = {
      clientId,
      emailEnabled: true,
      smsEnabled: true,
      portalEnabled: true,
      preferredMethod: 'email',
      deadlineReminders: true,
      invoiceNotifications: true,
      documentNotifications: true,
      courtDateReminders: true,
    };

    return {
      success: true,
      data: preferences,
    };
  } catch (error: any) {
    console.error(`❌ Failed to get preferences for client ${clientId}:`, error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Update communication preferences for a client
 */
export async function updatePreferences(
  clientId: string,
  preferences: Partial<CommunicationPreferences>
): Promise<ServiceResponse<CommunicationPreferences>> {
  try {
    console.log(`✅ Updated communication preferences for client ${clientId}`);

    return {
      success: true,
      data: {
        clientId,
        ...preferences,
      } as CommunicationPreferences,
    };
  } catch (error: any) {
    console.error(`❌ Failed to update preferences for client ${clientId}:`, error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

// ============================================================================
// NOTIFICATION ROUTING
// ============================================================================

/**
 * Send notification to client using their preferred method
 */
export async function sendNotification(request: NotificationRequest): Promise<ServiceResponse<CommunicationLog>> {
  try {
    // Get client preferences
    const prefsResult = await getPreferences(request.clientId);
    if (!prefsResult.success || !prefsResult.data) {
      return {
        success: false,
        error: 'Failed to get client preferences',
      };
    }

    const prefs = prefsResult.data;

    // Check if this notification type is enabled
    if (!isNotificationTypeEnabled(request.type, prefs)) {
      console.log(`⚠️ Notification type ${request.type} disabled for client ${request.clientId}`);
      return {
        success: false,
        error: `Notification type ${request.type} is disabled for this client`,
      };
    }

    // Route based on preferred method
    let channel: 'email' | 'sms' | 'portal' = prefs.preferredMethod;
    let status: 'sent' | 'failed' | 'pending' = 'pending';
    let failureReason: string | undefined;

    switch (channel) {
      case 'email':
        if (prefs.emailEnabled && prefs.emailAddress) {
          const result = await sendEmail(prefs.emailAddress, request.subject, request.message);
          status = result.success ? 'sent' : 'failed';
          failureReason = result.error;
        } else {
          status = 'failed';
          failureReason = 'Email not configured for client';
        }
        break;

      case 'sms':
        if (prefs.smsEnabled && prefs.phoneNumber) {
          const result = await voiceService.sendSMS(
            prefs.phoneNumber,
            `${request.subject}: ${request.message}`,
            request.matterId
          );
          status = result.success ? 'sent' : 'failed';
          failureReason = result.error;
        } else {
          status = 'failed';
          failureReason = 'SMS not configured for client';
        }
        break;

      case 'portal':
        if (prefs.portalEnabled) {
          const result = await sendPortalNotification(request.clientId, request.subject, request.message);
          status = result.success ? 'sent' : 'failed';
          failureReason = result.error;
        } else {
          status = 'failed';
          failureReason = 'Portal not enabled for client';
        }
        break;
    }

    const log: CommunicationLog = {
      logId: `comm_${Date.now()}`,
      clientId: request.clientId,
      matterId: request.matterId,
      channel,
      type: request.type,
      subject: request.subject,
      message: request.message,
      status,
      sentAt: status === 'sent' ? new Date().toISOString() : undefined,
      failureReason,
    };

    // Emit event
    communicationEmitter.emit('notification:sent', log);

    console.log(
      `${status === 'sent' ? '✅' : '❌'} Notification ${status} via ${channel} for client ${request.clientId}`
    );

    return {
      success: status === 'sent',
      data: log,
      error: failureReason,
    };
  } catch (error: any) {
    console.error('❌ Failed to send notification:', error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Send bulk notifications to multiple clients
 */
export async function sendBulkNotification(request: BulkNotificationRequest): Promise<
  ServiceResponse<{
    totalSent: number;
    totalFailed: number;
    logs: CommunicationLog[];
  }>
> {
  try {
    const logs: CommunicationLog[] = [];
    let totalSent = 0;
    let totalFailed = 0;

    for (const clientId of request.clientIds) {
      const result = await sendNotification({
        clientId,
        type: request.type,
        subject: request.subject,
        message: request.message,
        priority: request.priority,
      });

      if (result.data) {
        logs.push(result.data);
        if (result.data.status === 'sent') {
          totalSent++;
        } else {
          totalFailed++;
        }
      }
    }

    console.log(`✅ Bulk notification complete: ${totalSent} sent, ${totalFailed} failed`);

    return {
      success: true,
      data: {
        totalSent,
        totalFailed,
        logs,
      },
    };
  } catch (error: any) {
    console.error('❌ Failed to send bulk notification:', error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

// ============================================================================
// CHANNEL-SPECIFIC IMPLEMENTATIONS
// ============================================================================

/**
 * Send email (placeholder for email service integration)
 */
async function sendEmail(to: string, subject: string, body: string): Promise<ServiceResponse<void>> {
  try {
    // In production, integrate with email service (SendGrid, AWS SES, etc.)
    console.log(`📧 Email sent to ${to}: ${subject}`);

    return {
      success: true,
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Send portal notification
 */
async function sendPortalNotification(
  clientId: string,
  subject: string,
  message: string
): Promise<ServiceResponse<void>> {
  try {
    // In production, store in portal notifications table
    console.log(`🔔 Portal notification sent to client ${clientId}: ${subject}`);

    return {
      success: true,
    };
  } catch (error: any) {
    return {
      success: false,
      error: error.message,
    };
  }
}

// ============================================================================
// AUTOMATED NOTIFICATIONS
// ============================================================================

/**
 * Send deadline reminder
 */
export async function sendDeadlineReminder(
  clientId: string,
  matterId: string,
  deadlineName: string,
  dueDate: string,
  daysUntilDue: number
): Promise<ServiceResponse<CommunicationLog>> {
  const urgency = daysUntilDue <= 3 ? 'URGENT' : daysUntilDue <= 7 ? 'Important' : 'Upcoming';

  return sendNotification({
    clientId,
    matterId,
    type: 'deadline',
    subject: `${urgency}: Deadline Reminder - ${deadlineName}`,
    message: `You have a deadline "${deadlineName}" due on ${dueDate} (${daysUntilDue} days from now). Please review and take necessary action.`,
    priority: daysUntilDue <= 3 ? 'HIGH' : daysUntilDue <= 7 ? 'MEDIUM' : 'LOW',
  });
}

/**
 * Send invoice notification
 */
export async function sendInvoiceNotification(
  clientId: string,
  matterId: string,
  invoiceNumber: string,
  amount: number,
  dueDate: string
): Promise<ServiceResponse<CommunicationLog>> {
  return sendNotification({
    clientId,
    matterId,
    type: 'invoice',
    subject: `Invoice ${invoiceNumber} Ready for Review`,
    message: `Your invoice #${invoiceNumber} for $${amount.toFixed(2)} is ready. Payment is due by ${dueDate}. You can review and pay online through your client portal.`,
    priority: 'MEDIUM',
  });
}

/**
 * Send document ready notification
 */
export async function sendDocumentNotification(
  clientId: string,
  matterId: string,
  documentName: string,
  documentType: string
): Promise<ServiceResponse<CommunicationLog>> {
  return sendNotification({
    clientId,
    matterId,
    type: 'document',
    subject: `New Document Available: ${documentName}`,
    message: `A new ${documentType} document "${documentName}" has been uploaded to your matter. You can review it in your client portal.`,
    priority: 'LOW',
  });
}

/**
 * Send court date reminder
 */
export async function sendCourtDateReminder(
  clientId: string,
  matterId: string,
  courtName: string,
  hearingType: string,
  hearingDate: string,
  location: string
): Promise<ServiceResponse<CommunicationLog>> {
  return sendNotification({
    clientId,
    matterId,
    type: 'court_date',
    subject: `Court Hearing Reminder: ${hearingType}`,
    message: `Reminder: You have a ${hearingType} scheduled at ${courtName} on ${hearingDate}. Location: ${location}. Please arrive 15 minutes early.`,
    priority: 'HIGH',
  });
}

// ============================================================================
// COMMUNICATION LOGS
// ============================================================================

/**
 * Get communication history for a client
 */
export async function getCommunicationHistory(
  clientId: string,
  limit: number = 50
): Promise<ServiceResponse<CommunicationLog[]>> {
  try {
    // In production, fetch from Airtable
    // For now, return empty array
    return {
      success: true,
      data: [],
    };
  } catch (error: any) {
    console.error(`❌ Failed to get communication history for client ${clientId}:`, error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Get communication statistics
 */
export async function getCommunicationStats(
  clientId?: string,
  dateRange?: { from: string; to: string }
): Promise<
  ServiceResponse<{
    totalSent: number;
    totalFailed: number;
    byChannel: { email: number; sms: number; portal: number; voice: number };
    byType: Record<string, number>;
  }>
> {
  try {
    // In production, calculate from Airtable
    return {
      success: true,
      data: {
        totalSent: 0,
        totalFailed: 0,
        byChannel: { email: 0, sms: 0, portal: 0, voice: 0 },
        byType: {},
      },
    };
  } catch (error: any) {
    console.error('❌ Failed to get communication stats:', error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Check if notification type is enabled for client
 */
function isNotificationTypeEnabled(type: string, prefs: CommunicationPreferences): boolean {
  switch (type) {
    case 'deadline':
      return prefs.deadlineReminders;
    case 'invoice':
      return prefs.invoiceNotifications;
    case 'document':
      return prefs.documentNotifications;
    case 'court_date':
      return prefs.courtDateReminders;
    default:
      return true;
  }
}

// ============================================================================
// EVENT EMITTER EXPORTS
// ============================================================================

export { communicationEmitter };
