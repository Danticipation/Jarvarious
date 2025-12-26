/**
 * LegalFlo Analytics & Real-Time Dashboard Service
 * YoBot Command Center - Legal Practice Management
 *
 * Metrics tracking and WebSocket updates for live dashboards
 */

import { EventEmitter } from 'events';
import { fetchRecords, LEGAL_TABLES } from './legalAirtable';

import { ServiceResponse } from './types';

// ============================================================================
// CONFIGURATION
// ============================================================================

const analyticsEmitter = new EventEmitter();

// WebSocket clients registry (in production, use Redis or similar)
const wsClients: Map<string, any> = new Map();

// ============================================================================
// TYPES
// ============================================================================

export interface DashboardMetrics {
  overview: {
    totalClients: number;
    activeMatters: number;
    totalRevenue: number;
    outstandingAR: number;
    upcomingDeadlines: number;
    overdueDeadlines: number;
  };
  matters: {
    byStatus: Record<string, number>;
    byPracticeArea: Record<string, number>;
    recentActivity: number;
  };
  billing: {
    unbilledHours: number;
    unbilledAmount: number;
    monthlyRevenue: number;
    averageRealizationRate: number;
  };
  deadlines: {
    dueToday: number;
    dueThisWeek: number;
    dueThisMonth: number;
    overdue: number;
  };
  conflicts: {
    pending: number;
    resolved: number;
    highRisk: number;
  };
}

export interface AttorneyMetrics {
  attorneyId: string;
  attorneyName: string;
  activeMatters: number;
  billableHours: number;
  unbilledHours: number;
  revenueGenerated: number;
  upcomingDeadlines: number;
  averageHourlyRate: number;
}

export interface ClientMetrics {
  clientId: string;
  clientName: string;
  totalMatters: number;
  activeMatters: number;
  totalBilled: number;
  totalPaid: number;
  outstandingBalance: number;
  trustBalance: number;
  lastActivity: string;
}

export interface RevenueAnalytics {
  period: 'daily' | 'weekly' | 'monthly' | 'yearly';
  startDate: string;
  endDate: string;
  totalRevenue: number;
  billedAmount: number;
  collectedAmount: number;
  realizationRate: number;
  byPracticeArea: Record<string, number>;
  byAttorney: Record<string, number>;
  trend: Array<{ date: string; amount: number }>;
}

export interface ActivityLog {
  logId: string;
  timestamp: string;
  activityType:
    | 'matter_opened'
    | 'document_uploaded'
    | 'deadline_created'
    | 'invoice_generated'
    | 'payment_received'
    | 'client_created';
  userId: string;
  userName: string;
  details: string;
  relatedRecords: {
    clientId?: string;
    matterId?: string;
    documentId?: string;
  };
}

// ============================================================================
// DASHBOARD METRICS
// ============================================================================

/**
 * Get complete dashboard metrics
 */
export async function getDashboardMetrics(): Promise<ServiceResponse<DashboardMetrics>> {
  try {
    // In production, fetch actual data from Airtable
    const metrics: DashboardMetrics = {
      overview: {
        totalClients: 0,
        activeMatters: 0,
        totalRevenue: 0,
        outstandingAR: 0,
        upcomingDeadlines: 0,
        overdueDeadlines: 0,
      },
      matters: {
        byStatus: {},
        byPracticeArea: {},
        recentActivity: 0,
      },
      billing: {
        unbilledHours: 0,
        unbilledAmount: 0,
        monthlyRevenue: 0,
        averageRealizationRate: 0,
      },
      deadlines: {
        dueToday: 0,
        dueThisWeek: 0,
        dueThisMonth: 0,
        overdue: 0,
      },
      conflicts: {
        pending: 0,
        resolved: 0,
        highRisk: 0,
      },
    };

    return {
      success: true,
      data: metrics,
    };
  } catch (error: any) {
    console.error('❌ Failed to get dashboard metrics:', error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Get attorney performance metrics
 */
export async function getAttorneyMetrics(attorneyId?: string): Promise<ServiceResponse<AttorneyMetrics[]>> {
  try {
    // In production, calculate from Airtable data
    return {
      success: true,
      data: [],
    };
  } catch (error: any) {
    console.error('❌ Failed to get attorney metrics:', error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Get client metrics
 */
export async function getClientMetrics(clientId?: string): Promise<ServiceResponse<ClientMetrics[]>> {
  try {
    // In production, calculate from Airtable data
    return {
      success: true,
      data: [],
    };
  } catch (error: any) {
    console.error('❌ Failed to get client metrics:', error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

// ============================================================================
// REVENUE ANALYTICS
// ============================================================================

/**
 * Get revenue analytics for a period
 */
export async function getRevenueAnalytics(
  period: 'daily' | 'weekly' | 'monthly' | 'yearly',
  startDate?: string,
  endDate?: string
): Promise<ServiceResponse<RevenueAnalytics>> {
  try {
    const now = new Date();
    const start = startDate || new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    const end = endDate || now.toISOString();

    // In production, calculate from billing data
    const analytics: RevenueAnalytics = {
      period,
      startDate: start,
      endDate: end,
      totalRevenue: 0,
      billedAmount: 0,
      collectedAmount: 0,
      realizationRate: 0,
      byPracticeArea: {},
      byAttorney: {},
      trend: [],
    };

    return {
      success: true,
      data: analytics,
    };
  } catch (error: any) {
    console.error('❌ Failed to get revenue analytics:', error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Get practice area performance
 */
export async function getPracticeAreaAnalytics(): Promise<
  ServiceResponse<
    {
      practiceArea: string;
      matterCount: number;
      revenue: number;
      averageMatterValue: number;
      realizationRate: number;
    }[]
  >
> {
  try {
    // In production, aggregate from matters and billing data
    return {
      success: true,
      data: [],
    };
  } catch (error: any) {
    console.error('❌ Failed to get practice area analytics:', error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

// ============================================================================
// ACTIVITY TRACKING
// ============================================================================

/**
 * Log an activity event
 */
export async function logActivity(
  activityType: ActivityLog['activityType'],
  userId: string,
  userName: string,
  details: string,
  relatedRecords?: ActivityLog['relatedRecords']
): Promise<ServiceResponse<ActivityLog>> {
  try {
    const log: ActivityLog = {
      logId: `activity_${Date.now()}`,
      timestamp: new Date().toISOString(),
      activityType,
      userId,
      userName,
      details,
      relatedRecords: relatedRecords || {},
    };

    // Broadcast to WebSocket clients
    broadcastUpdate('activity', log);

    console.log(`📊 Activity logged: ${activityType} - ${details}`);

    return {
      success: true,
      data: log,
    };
  } catch (error: any) {
    console.error('❌ Failed to log activity:', error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Get recent activity logs
 */
export async function getActivityLogs(limit: number = 50, userId?: string): Promise<ServiceResponse<ActivityLog[]>> {
  try {
    // In production, fetch from Airtable
    return {
      success: true,
      data: [],
    };
  } catch (error: any) {
    console.error('❌ Failed to get activity logs:', error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

// ============================================================================
// REAL-TIME UPDATES - WEBSOCKET
// ============================================================================

/**
 * Register a WebSocket client for real-time updates
 */
export function registerWebSocketClient(clientId: string, ws: any): void {
  wsClients.set(clientId, ws);
  console.log(`✅ WebSocket client registered: ${clientId} (Total: ${wsClients.size})`);

  // Send initial metrics
  getDashboardMetrics().then(result => {
    if (result.success && result.data) {
      ws.send(
        JSON.stringify({
          type: 'metrics_update',
          data: result.data,
        })
      );
    }
  });
}

/**
 * Unregister a WebSocket client
 */
export function unregisterWebSocketClient(clientId: string): void {
  wsClients.delete(clientId);
  console.log(`✅ WebSocket client unregistered: ${clientId} (Total: ${wsClients.size})`);
}

/**
 * Broadcast update to all connected WebSocket clients
 */
export function broadcastUpdate(updateType: string, data: any): void {
  const message = JSON.stringify({
    type: updateType,
    data,
    timestamp: new Date().toISOString(),
  });

  let broadcastCount = 0;
  wsClients.forEach((ws, clientId) => {
    try {
      if (ws.readyState === 1) {
        // WebSocket.OPEN
        ws.send(message);
        broadcastCount++;
      } else {
        // Remove stale connections
        wsClients.delete(clientId);
      }
    } catch (error: any) {
      console.error(`❌ Failed to send to WebSocket client ${clientId}:`, error);
      wsClients.delete(clientId);
    }
  });

  if (broadcastCount > 0) {
    console.log(`📡 Broadcast ${updateType} to ${broadcastCount} clients`);
  }
}

/**
 * Send targeted update to specific client
 */
export function sendToClient(clientId: string, updateType: string, data: any): void {
  const ws = wsClients.get(clientId);
  if (ws && ws.readyState === 1) {
    const message = JSON.stringify({
      type: updateType,
      data,
      timestamp: new Date().toISOString(),
    });

    try {
      ws.send(message);
      console.log(`📤 Sent ${updateType} to client ${clientId}`);
    } catch (error: any) {
      console.error(`❌ Failed to send to client ${clientId}:`, error);
      wsClients.delete(clientId);
    }
  }
}

// ============================================================================
// METRICS HELPERS
// ============================================================================

/**
 * Calculate deadline distribution
 */
export async function getDeadlineDistribution(): Promise<
  ServiceResponse<{
    today: number;
    thisWeek: number;
    thisMonth: number;
    later: number;
    overdue: number;
  }>
> {
  try {
    // In production, calculate from deadline data
    return {
      success: true,
      data: {
        today: 0,
        thisWeek: 0,
        thisMonth: 0,
        later: 0,
        overdue: 0,
      },
    };
  } catch (error: any) {
    console.error('❌ Failed to get deadline distribution:', error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Calculate billing realization rate
 */
export async function getRealizationRate(
  attorneyId?: string,
  startDate?: string,
  endDate?: string
): Promise<
  ServiceResponse<{
    standardRate: number;
    billedRate: number;
    collectedRate: number;
    realizationPercentage: number;
  }>
> {
  try {
    // In production, calculate from time entries and invoices
    return {
      success: true,
      data: {
        standardRate: 0,
        billedRate: 0,
        collectedRate: 0,
        realizationPercentage: 0,
      },
    };
  } catch (error: any) {
    console.error('❌ Failed to get realization rate:', error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

/**
 * Get top clients by revenue
 */
export async function getTopClients(limit: number = 10): Promise<
  ServiceResponse<
    Array<{
      clientId: string;
      clientName: string;
      totalRevenue: number;
      matterCount: number;
    }>
  >
> {
  try {
    // In production, aggregate from billing data
    return {
      success: true,
      data: [],
    };
  } catch (error: any) {
    console.error('❌ Failed to get top clients:', error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

// ============================================================================
// AUTOMATED REPORTING
// ============================================================================

/**
 * Generate daily summary report
 */
export async function generateDailySummary(date?: string): Promise<
  ServiceResponse<{
    date: string;
    newClients: number;
    newMatters: number;
    documentsCreated: number;
    deadlinesCreated: number;
    invoicesGenerated: number;
    paymentsReceived: number;
    totalRevenue: number;
    billableHours: number;
  }>
> {
  try {
    const targetDate = date || new Date().toISOString().split('T')[0];

    // In production, aggregate from activity logs
    return {
      success: true,
      data: {
        date: targetDate,
        newClients: 0,
        newMatters: 0,
        documentsCreated: 0,
        deadlinesCreated: 0,
        invoicesGenerated: 0,
        paymentsReceived: 0,
        totalRevenue: 0,
        billableHours: 0,
      },
    };
  } catch (error: any) {
    console.error('❌ Failed to generate daily summary:', error.message);
    return {
      success: false,
      error: error.message,
    };
  }
}

// ============================================================================
// EVENT EMITTER EXPORTS
// ============================================================================

export { analyticsEmitter };
