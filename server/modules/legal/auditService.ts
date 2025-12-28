/**
 * LegalFlow - Audit Logging Service
 * Comprehensive audit trail for all write operations
 */

import { legalAirtable } from './legalAirtable';
import type { RBACUser } from './rbacMiddleware';

// ============================================================================
// TYPES
// ============================================================================

export interface AuditEntry {
  user: string; // Attorney/user record ID
  action: 'Create' | 'Read' | 'Update' | 'Delete';
  entityType: string; // Matter, Client, Document, etc.
  entityId: string; // Record ID affected
  before?: any; // State before change (JSON)
  after?: any; // State after change (JSON)
  ipAddress?: string; // User IP address
  userAgent?: string; // Browser/client info
  success: boolean; // Action succeeded
  error?: string; // Error message if failed
  metadata?: Record<string, any>; // Additional context
}

export interface AIAuditEntry extends AuditEntry {
  action: 'ai_document_summary' | 'ai_deadline_extraction' | 'ai_template_draft' | 'ai_research' | 'ai_transcription' | 'ai_contract_review';
  metadata: {
    aiModel: string; // e.g., 'gpt-4', 'claude-3'
    confidence?: number; // 0-1
    processingTime: number; // ms
    tokensUsed?: number;
    costEstimate?: number; // USD
  };
}

type EntityTypeMap = {
  Matter: '📂 Legal Matters';
  Client: '⚖️ LegalFlo Clients';
  Document: '📄 Legal Documents';
  Deadline: '⏰ Court Deadlines';
  TimeEntry: '⏱️ Time Entries';
  Invoice: '🧾 Legal Invoices';
  TrustTransaction: '🏦 Trust Transactions';
  Communication: '📞 Communications Log';
  Attorney: '👨‍⚖️ Attorneys';
};

const ENTITY_TABLE_MAP: EntityTypeMap = {
  Matter: '📂 Legal Matters',
  Client: '⚖️ LegalFlo Clients',
  Document: '📄 Legal Documents',
  Deadline: '⏰ Court Deadlines',
  TimeEntry: '⏱️ Time Entries',
  Invoice: '🧾 Legal Invoices',
  TrustTransaction: '🏦 Trust Transactions',
  Communication: '📞 Communications Log',
  Attorney: '👨‍⚖️ Attorneys',
};

// ============================================================================
// AUDIT LOGGING FUNCTIONS
// ============================================================================

/**
 * Log action to Audit Logs table in Airtable
 */
export async function logAudit(entry: AuditEntry | AIAuditEntry): Promise<void> {
  try {
    // Prepare audit record for Airtable
    const auditRecord: Record<string, any> = {
      User: entry.user ? [entry.user] : undefined, // Link to Attorneys table
      Action: entry.action,
      'Entity Type': entry.entityType,
      'Entity ID': entry.entityId,
      Success: entry.success,
      'IP Address': entry.ipAddress,
      'User Agent': entry.userAgent,
      Error: entry.error,
    };

    // Add before/after JSON if present
    if (entry.before) {
      auditRecord.Before = JSON.stringify(sanitizeForAudit(entry.before), null, 2);
    }

    if (entry.after) {
      auditRecord.After = JSON.stringify(sanitizeForAudit(entry.after), null, 2);
    }

    // Add metadata for AI operations
    if ('metadata' in entry && entry.metadata) {
      const metadataField = {
        ...entry.metadata,
        timestamp: new Date().toISOString(),
      };
      auditRecord.Metadata = JSON.stringify(metadataField, null, 2);
    }

    // Write to Airtable
    await legalAirtable.createRecord('📋 Audit Logs', auditRecord);
  } catch (error) {
    // CRITICAL: Never fail request due to audit logging
    // Log to console/monitoring system instead
    console.error('❌ Failed to log audit entry:', {
      error: error instanceof Error ? error.message : String(error),
      entry: {
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId,
        user: entry.user,
      },
    });

    // TODO: Send to error monitoring service (Sentry, DataDog, etc.)
    // Audit log failures should trigger alerts but not block operations
  }
}

/**
 * Get entity snapshot for before/after comparison
 */
export async function getEntitySnapshot(
  entityType: keyof EntityTypeMap,
  entityId: string
): Promise<any | null> {
  try {
    const tableName = ENTITY_TABLE_MAP[entityType];
    if (!tableName) {
      console.warn(`Unknown entity type for snapshot: ${entityType}`);
      return null;
    }

    const response = await legalAirtable.fetchRecords(tableName, {
      filterByFormula: `RECORD_ID() = '${entityId}'`,
      maxRecords: 1,
    });

    if (response.records && response.records.length > 0) {
      return response.records[0].fields;
    }

    return null;
  } catch (error) {
    console.error(`Failed to get entity snapshot for ${entityType}:${entityId}:`, error);
    return null;
  }
}

/**
 * Sanitize sensitive data before logging to audit trail
 */
function sanitizeForAudit(data: any): any {
  if (!data || typeof data !== 'object') return data;

  const sensitiveFields = [
    'password',
    'passwordHash',
    'apiKey',
    'secret',
    'token',
    'accessToken',
    'refreshToken',
    'ssn',
    'socialSecurityNumber',
    'creditCard',
    'cvv',
  ];

  const sanitized = Array.isArray(data) ? [...data] : { ...data };

  for (const key in sanitized) {
    if (sensitiveFields.some((field) => key.toLowerCase().includes(field.toLowerCase()))) {
      sanitized[key] = '[REDACTED]';
    } else if (typeof sanitized[key] === 'object' && sanitized[key] !== null) {
      sanitized[key] = sanitizeForAudit(sanitized[key]);
    }
  }

  return sanitized;
}

// ============================================================================
// AUDIT MIDDLEWARE
// ============================================================================

/**
 * Audit middleware wrapper
 * Wraps route handlers to automatically log actions
 */
export function auditLog(entityType: keyof EntityTypeMap, action: 'Create' | 'Update' | 'Delete') {
  return (handler: Function) => {
    return async (req: any, res: any, next?: Function) => {
      const startTime = Date.now();
      let before: any = undefined;
      let after: any = undefined;
      let success = false;
      let error: string | undefined;
      let entityId = req.params.id || 'unknown';

      try {
        // Capture "before" state for updates/deletes
        if ((action === 'Update' || action === 'Delete') && req.params.id) {
          before = await getEntitySnapshot(entityType, req.params.id);
        }

        // Execute handler
        const result = await handler(req, res, next);

        // Capture "after" state for creates/updates
        if ((action === 'Create' || action === 'Update')) {
          // Try to get entity ID from result or request
          entityId = result?.id || result?.data?.id || req.params.id || 'unknown';
          if (entityId !== 'unknown') {
            after = await getEntitySnapshot(entityType, entityId);
          }
        }

        success = true;
        return result;
      } catch (err: any) {
        success = false;
        error = err.message || String(err);
        throw err; // Re-throw to maintain original error handling
      } finally {
        // Log audit entry asynchronously (don't block response)
        const processingTime = Date.now() - startTime;

        // Fire and forget - don't await
        logAudit({
          user: req.user?.id || 'system',
          action,
          entityType,
          entityId,
          before,
          after,
          ipAddress: req.ip || req.connection.remoteAddress,
          userAgent: req.get('User-Agent'),
          success,
          error,
          metadata: {
            processingTime,
            method: req.method,
            path: req.path,
          },
        }).catch((auditError) => {
          console.error('Audit logging failed:', auditError);
        });
      }
    };
  };
}

/**
 * Express middleware for automatic audit logging
 */
export function auditMiddleware(entityType: keyof EntityTypeMap, action: 'Create' | 'Update' | 'Delete') {
  return async (req: any, res: any, next: Function) => {
    const startTime = Date.now();
    const originalJson = res.json.bind(res);
    let before: any = undefined;

    // Capture "before" state for updates/deletes
    if ((action === 'Update' || action === 'Delete') && req.params.id) {
      before = await getEntitySnapshot(entityType, req.params.id);
    }

    // Intercept response
    res.json = function (body: any) {
      const success = body?.success === true;
      const entityId = body?.data?.id || req.params.id || 'unknown';
      const error = body?.error;
      const processingTime = Date.now() - startTime;

      // Log audit entry asynchronously
      logAudit({
        user: req.user?.id || 'system',
        action,
        entityType,
        entityId,
        before,
        after: body?.data,
        ipAddress: req.ip || req.connection.remoteAddress,
        userAgent: req.get('User-Agent'),
        success,
        error,
        metadata: {
          processingTime,
          method: req.method,
          path: req.path,
        },
      }).catch((auditError) => {
        console.error('Audit logging failed:', auditError);
      });

      return originalJson(body);
    };

    next();
  };
}

// ============================================================================
// AI-SPECIFIC AUDIT LOGGING
// ============================================================================

/**
 * Log AI operation to audit trail
 */
export async function logAIOperation(
  user: RBACUser | string,
  action: AIAuditEntry['action'],
  entityType: string,
  entityId: string,
  metadata: AIAuditEntry['metadata'],
  success: boolean,
  error?: string
): Promise<void> {
  const userId = typeof user === 'string' ? user : user.id;

  await logAudit({
    user: userId,
    action,
    entityType,
    entityId,
    success,
    error,
    metadata,
  });
}

// ============================================================================
// QUERY UTILITIES
// ============================================================================

/**
 * Get audit logs for specific entity
 */
export async function getAuditLogsForEntity(
  entityType: keyof EntityTypeMap,
  entityId: string,
  limit: number = 50
): Promise<any[]> {
  try {
    const response = await legalAirtable.fetchRecords('📋 Audit Logs', {
      filterByFormula: `AND({Entity Type} = '${entityType}', {Entity ID} = '${entityId}')`,
      sort: [{ field: 'Created', direction: 'desc' }],
      maxRecords: limit,
    });

    return response.records || [];
  } catch (error) {
    console.error(`Failed to fetch audit logs for ${entityType}:${entityId}:`, error);
    return [];
  }
}

/**
 * Get audit logs for specific user
 */
export async function getAuditLogsForUser(
  userId: string,
  limit: number = 50
): Promise<any[]> {
  try {
    const response = await legalAirtable.fetchRecords('📋 Audit Logs', {
      filterByFormula: `FIND('${userId}', ARRAYJOIN({User}))`,
      sort: [{ field: 'Created', direction: 'desc' }],
      maxRecords: limit,
    });

    return response.records || [];
  } catch (error) {
    console.error(`Failed to fetch audit logs for user ${userId}:`, error);
    return [];
  }
}

/**
 * Get failed actions from audit logs
 */
export async function getFailedActions(
  limit: number = 100
): Promise<any[]> {
  try {
    const response = await legalAirtable.fetchRecords('📋 Audit Logs', {
      filterByFormula: '{Success} = FALSE()',
      sort: [{ field: 'Created', direction: 'desc' }],
      maxRecords: limit,
    });

    return response.records || [];
  } catch (error) {
    console.error('Failed to fetch failed actions:', error);
    return [];
  }
}

/**
 * Get sensitive actions (trust, invoices, payments)
 */
export async function getSensitiveActions(
  startDate?: string,
  endDate?: string,
  limit: number = 100
): Promise<any[]> {
  try {
    let formula = `OR(
      {Entity Type} = 'TrustTransaction',
      {Entity Type} = 'Invoice',
      {Entity Type} = 'Payment'
    )`;

    if (startDate && endDate) {
      formula = `AND(
        ${formula},
        IS_AFTER({Created}, '${startDate}'),
        IS_BEFORE({Created}, '${endDate}')
      )`;
    }

    const response = await legalAirtable.fetchRecords('📋 Audit Logs', {
      filterByFormula: formula,
      sort: [{ field: 'Created', direction: 'desc' }],
      maxRecords: limit,
    });

    return response.records || [];
  } catch (error) {
    console.error('Failed to fetch sensitive actions:', error);
    return [];
  }
}

// ============================================================================
// EXPORTS
// ============================================================================

export default {
  logAudit,
  logAIOperation,
  getEntitySnapshot,
  auditLog,
  auditMiddleware,
  getAuditLogsForEntity,
  getAuditLogsForUser,
  getFailedActions,
  getSensitiveActions,
};
