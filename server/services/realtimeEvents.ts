/**
 * Real-time Event Emitters
 * Convenience functions for emitting WebSocket events across modules
 */

import { websocketService } from './websocket.js';

// ============================================================================
// FIELD SERVICE EVENTS
// ============================================================================

export function emitJobUpdate(jobId: string, data: any): void {
  websocketService.emitToRoom(`job:${jobId}`, 'job_updated', {
    jobId,
    ...data,
    timestamp: new Date().toISOString(),
  });
}

export function emitJobAssigned(jobId: string, technicianId: string, data: any): void {
  websocketService.emitToRoom(`job:${jobId}`, 'job_assigned', {
    jobId,
    technicianId,
    ...data,
    timestamp: new Date().toISOString(),
  });

  websocketService.emitToUser(technicianId, 'new_job_assignment', {
    jobId,
    ...data,
    timestamp: new Date().toISOString(),
  });
}

export function emitTechnicianLocation(technicianId: string, lat: number, lng: number): void {
  websocketService.emitToNamespace('/field-service', 'technician_location_update', {
    technicianId,
    lat,
    lng,
    timestamp: new Date().toISOString(),
  });
}

export function emitDispatchUpdate(data: any): void {
  websocketService.emitToNamespace('/field-service', 'dispatch_update', {
    ...data,
    timestamp: new Date().toISOString(),
  });
}

// ============================================================================
// LEGAL EVENTS
// ============================================================================

export function emitMatterUpdate(matterId: string, data: any): void {
  websocketService.emitToRoom(`matter:${matterId}`, 'matter_updated', {
    matterId,
    ...data,
    timestamp: new Date().toISOString(),
  });
}

export function emitDocumentUploaded(matterId: string, clientId: string, document: any): void {
  websocketService.emitToRoom(`matter:${matterId}`, 'document_uploaded', {
    matterId,
    document,
    timestamp: new Date().toISOString(),
  });

  websocketService.emitToRoom(`client:${clientId}`, 'new_document', {
    matterId,
    document,
    timestamp: new Date().toISOString(),
  });
}

export function emitDeadlineReminder(clientId: string, deadline: any): void {
  websocketService.emitToRoom(`client:${clientId}`, 'deadline_reminder', {
    deadline,
    timestamp: new Date().toISOString(),
  });
}

export function emitInvoiceGenerated(clientId: string, invoice: any): void {
  websocketService.emitToRoom(`client:${clientId}`, 'new_invoice', {
    invoice,
    timestamp: new Date().toISOString(),
  });
}

export function emitClientMessage(clientId: string, message: any): void {
  websocketService.emitToRoom(`client:${clientId}`, 'new_message', {
    message,
    timestamp: new Date().toISOString(),
  });
}

// ============================================================================
// NOTIFICATION EVENTS
// ============================================================================

export function emitNotification(userId: string, notification: {
  type: string;
  title: string;
  message: string;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  action?: { label: string; url: string };
}): void {
  websocketService.emitToUser(userId, 'notification', {
    ...notification,
    timestamp: new Date().toISOString(),
  });
}

export function emitSystemAlert(alert: {
  type: 'info' | 'warning' | 'error' | 'success';
  title: string;
  message: string;
}): void {
  websocketService.broadcast('system_alert', {
    ...alert,
    timestamp: new Date().toISOString(),
  });
}

// ============================================================================
// USER PRESENCE EVENTS
// ============================================================================

export function emitUserOnline(userId: string, metadata?: any): void {
  websocketService.broadcast('user_online', {
    userId,
    metadata,
    timestamp: new Date().toISOString(),
  });
}

export function emitUserOffline(userId: string): void {
  websocketService.broadcast('user_offline', {
    userId,
    timestamp: new Date().toISOString(),
  });
}

export function emitUserTyping(roomId: string, userId: string, isTyping: boolean): void {
  websocketService.emitToRoom(roomId, 'user_typing', {
    userId,
    isTyping,
    timestamp: new Date().toISOString(),
  });
}

// ============================================================================
// DATA SYNC EVENTS
// ============================================================================

export function emitDataSync(entity: string, action: 'created' | 'updated' | 'deleted', data: any): void {
  websocketService.broadcast('data_sync', {
    entity,
    action,
    data,
    timestamp: new Date().toISOString(),
  });
}

// ============================================================================
// EXPORTS
// ============================================================================

export default {
  // Field Service
  emitJobUpdate,
  emitJobAssigned,
  emitTechnicianLocation,
  emitDispatchUpdate,

  // Legal
  emitMatterUpdate,
  emitDocumentUploaded,
  emitDeadlineReminder,
  emitInvoiceGenerated,
  emitClientMessage,

  // Notifications
  emitNotification,
  emitSystemAlert,

  // Presence
  emitUserOnline,
  emitUserOffline,
  emitUserTyping,

  // Data Sync
  emitDataSync,
};
