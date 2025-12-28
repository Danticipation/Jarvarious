/**
 * LegalFlow - Role-Based Access Control (RBAC) Middleware
 * Enforces permission checks on all protected routes
 */

import { Request, Response, NextFunction } from 'express';

// ============================================================================
// TYPES
// ============================================================================

export interface RBACUser {
  id: string;
  email: string;
  role: 'Attorney' | 'Paralegal' | 'Admin' | 'Billing' | 'Client' | 'Support';
  permissions: string[]; // Explicit permission overrides
  active: boolean;
}

export interface RBACRequest extends Request {
  user?: RBACUser;
}

export type Resource =
  | 'matters'
  | 'clients'
  | 'documents'
  | 'time'
  | 'invoices'
  | 'payments'
  | 'trust'
  | 'deadlines'
  | 'communications'
  | 'users'
  | 'settings'
  | 'audit-logs';

export type Action = 'create' | 'read' | 'update' | 'delete';

interface PermissionCondition {
  assignedOnly?: boolean; // Only records assigned to user
  ownOnly?: boolean; // Only user's own records
  excludeFields?: string[]; // Fields to exclude from response
}

// ============================================================================
// ROLE PERMISSIONS
// ============================================================================

/**
 * Default permissions for each role
 * Format: "resource:action"
 */
const ROLE_PERMISSIONS: Record<string, string[]> = {
  Attorney: [
    'matters:read', 'matters:create', 'matters:update',
    'clients:read', 'clients:create', 'clients:update',
    'documents:read', 'documents:create', 'documents:update', 'documents:delete',
    'time:read', 'time:create', 'time:update', 'time:delete',
    'invoices:read',
    'deadlines:read', 'deadlines:create', 'deadlines:update', 'deadlines:delete',
    'communications:read', 'communications:create', 'communications:update',
    'trust:read', // View only
    'audit-logs:read', // Own actions only
  ],
  Paralegal: [
    'matters:read', 'matters:update',
    'clients:read', 'clients:create', 'clients:update',
    'documents:read', 'documents:create', 'documents:update',
    'time:read', 'time:create', 'time:update',
    'deadlines:read', 'deadlines:create', 'deadlines:update',
    'communications:read', 'communications:create',
  ],
  Admin: [
    // Admin has ALL permissions via checkPermission logic
    '*:*',
  ],
  Billing: [
    'matters:read',
    'clients:read',
    'time:read', 'time:create', 'time:update', 'time:delete',
    'invoices:read', 'invoices:create', 'invoices:update',
    'payments:read', 'payments:create',
    'trust:read', 'trust:create', 'trust:update',
  ],
  Client: [
    'matters:read', // Own only
    'clients:read', // Self only
    'documents:read', 'documents:create', // Own matters only
    'invoices:read', // Own only
    'trust:read', // Own only
  ],
  Support: [
    'matters:read', // Limited read
    'clients:read',
    'communications:read',
  ],
};

/**
 * Conditions for role permissions
 */
const ROLE_CONDITIONS: Record<string, Record<string, PermissionCondition>> = {
  Attorney: {
    'matters:*': { assignedOnly: true }, // Only assigned matters
    'audit-logs:read': { ownOnly: true }, // Only own audit entries
  },
  Paralegal: {
    'matters:*': { assignedOnly: true, excludeFields: ['hourlyRate', 'totalBilled', 'totalUnbilled'] },
    'clients:*': { excludeFields: ['trustBalance', 'totalBilled', 'totalPaid'] },
  },
  Billing: {
    // No restrictions on financial data
  },
  Client: {
    'matters:read': { ownOnly: true },
    'clients:read': { ownOnly: true },
    'documents:*': { ownOnly: true },
    'invoices:read': { ownOnly: true },
    'trust:read': { ownOnly: true },
  },
  Support: {
    'matters:read': { excludeFields: ['totalBilled', 'totalUnbilled', 'hourlyRate'] },
    'clients:read': { excludeFields: ['trustBalance', 'totalBilled', 'totalPaid'] },
  },
};

// ============================================================================
// PERMISSION CHECKING
// ============================================================================

/**
 * Check if user has permission for resource and action
 */
export function checkPermission(
  user: RBACUser | undefined,
  resource: Resource,
  action: Action
): boolean {
  if (!user) return false;

  // Inactive users have no permissions
  if (!user.active) return false;

  // Admin has all permissions
  if (user.role === 'Admin') return true;

  const permissionKey = `${resource}:${action}`;

  // Check explicit permission overrides
  if (user.permissions.includes(permissionKey)) return true;
  if (user.permissions.includes(`${resource}:*`)) return true;
  if (user.permissions.includes('*:*')) return true;

  // Check role-based defaults
  const rolePermissions = ROLE_PERMISSIONS[user.role] || [];

  if (rolePermissions.includes(permissionKey)) return true;
  if (rolePermissions.includes(`${resource}:*`)) return true;
  if (rolePermissions.includes('*:*')) return true;

  return false;
}

/**
 * Get permission conditions for user's role and resource
 */
export function getPermissionConditions(
  user: RBACUser,
  resource: Resource,
  action: Action
): PermissionCondition {
  const roleConditions = ROLE_CONDITIONS[user.role] || {};

  // Check specific action
  const specificKey = `${resource}:${action}`;
  if (roleConditions[specificKey]) {
    return roleConditions[specificKey];
  }

  // Check wildcard action
  const wildcardKey = `${resource}:*`;
  if (roleConditions[wildcardKey]) {
    return roleConditions[wildcardKey];
  }

  return {};
}

/**
 * Filter response data based on user permissions and conditions
 */
export function filterByPermissions(
  user: RBACUser | undefined,
  resource: Resource,
  action: Action,
  data: any
): any {
  if (!user) return null;

  // Admin sees everything
  if (user.role === 'Admin') return data;

  const conditions = getPermissionConditions(user, resource, action);

  // Apply field exclusions
  if (conditions.excludeFields && conditions.excludeFields.length > 0) {
    if (Array.isArray(data)) {
      return data.map((item) => omitFields(item, conditions.excludeFields!));
    } else {
      return omitFields(data, conditions.excludeFields);
    }
  }

  return data;
}

/**
 * Check if user has access to specific record based on conditions
 */
export function checkRecordAccess(
  user: RBACUser,
  resource: Resource,
  action: Action,
  record: any
): boolean {
  // Admin has access to all records
  if (user.role === 'Admin') return true;

  const conditions = getPermissionConditions(user, resource, action);

  // Check assignedOnly condition (for matters)
  if (conditions.assignedOnly && resource === 'matters') {
    if (record.responsibleAttorney === user.id) return true;
    if (record.assignedAttorneys?.includes(user.id)) return true;
    return false;
  }

  // Check ownOnly condition
  if (conditions.ownOnly) {
    // For clients, check if record ID matches user's client ID
    if (resource === 'clients' && user.role === 'Client') {
      return record.id === user.id;
    }
    // For other resources, check owner/creator field
    if (record.createdBy === user.id) return true;
    if (record.owner === user.id) return true;
    if (record.userId === user.id) return true;
    return false;
  }

  return true; // No special conditions, access granted
}

/**
 * Omit specified fields from object
 */
function omitFields(obj: any, fields: string[]): any {
  if (!obj || typeof obj !== 'object') return obj;

  const result = { ...obj };
  fields.forEach((field) => {
    delete result[field];
  });
  return result;
}

// ============================================================================
// MIDDLEWARE
// ============================================================================

/**
 * Require permission middleware
 * Use on routes to enforce RBAC
 */
export function requirePermission(resource: Resource, action: Action) {
  return (req: RBACRequest, res: Response, next: NextFunction) => {
    const { user } = req;

    // Check authentication
    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized - Authentication required',
      });
    }

    // Check permission
    const hasPermission = checkPermission(user, resource, action);

    if (!hasPermission) {
      return res.status(403).json({
        success: false,
        error: `Forbidden - Insufficient permissions to ${action} ${resource}`,
      });
    }

    next();
  };
}

/**
 * Require role middleware
 * Use on routes that require specific role
 */
export function requireRole(...allowedRoles: RBACUser['role'][]) {
  return (req: RBACRequest, res: Response, next: NextFunction) => {
    const { user } = req;

    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized - Authentication required',
      });
    }

    if (!allowedRoles.includes(user.role)) {
      return res.status(403).json({
        success: false,
        error: `Forbidden - This action requires one of: ${allowedRoles.join(', ')}`,
      });
    }

    next();
  };
}

/**
 * Filter response middleware
 * Automatically filters response data based on permissions
 */
export function filterResponse(resource: Resource, action: Action) {
  return (req: RBACRequest, res: Response, next: NextFunction) => {
    const originalJson = res.json.bind(res);

    res.json = function (body: any) {
      if (body && body.success && body.data) {
        const filteredData = filterByPermissions(req.user, resource, action, body.data);
        body.data = filteredData;
      }
      return originalJson(body);
    };

    next();
  };
}

/**
 * Mock authentication middleware (for development)
 * In production, replace with real JWT/session auth
 */
export function mockAuth(req: RBACRequest, res: Response, next: NextFunction) {
  // TODO: Replace with real authentication
  // For now, mock an Attorney user
  req.user = {
    id: 'att-001',
    email: 'sarah.johnson@legalflow.com',
    role: 'Attorney',
    permissions: [],
    active: true,
  };

  next();
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Get all permissions for a role
 */
export function getRolePermissions(role: RBACUser['role']): string[] {
  return ROLE_PERMISSIONS[role] || [];
}

/**
 * Check if role can perform action on resource
 */
export function canRolePerform(
  role: RBACUser['role'],
  resource: Resource,
  action: Action
): boolean {
  const mockUser: RBACUser = {
    id: 'mock',
    email: 'mock@example.com',
    role,
    permissions: [],
    active: true,
  };

  return checkPermission(mockUser, resource, action);
}

/**
 * Get permission matrix for all roles
 */
export function getPermissionMatrix(): Record<string, Record<string, boolean>> {
  const roles: RBACUser['role'][] = ['Attorney', 'Paralegal', 'Admin', 'Billing', 'Client', 'Support'];
  const resources: Resource[] = ['matters', 'clients', 'documents', 'time', 'invoices', 'payments', 'trust'];
  const actions: Action[] = ['create', 'read', 'update', 'delete'];

  const matrix: Record<string, Record<string, boolean>> = {};

  roles.forEach((role) => {
    matrix[role] = {};
    resources.forEach((resource) => {
      actions.forEach((action) => {
        const key = `${resource}:${action}`;
        matrix[role][key] = canRolePerform(role, resource, action);
      });
    });
  });

  return matrix;
}

export default {
  requirePermission,
  requireRole,
  filterResponse,
  mockAuth,
  checkPermission,
  getPermissionConditions,
  filterByPermissions,
  checkRecordAccess,
  getRolePermissions,
  canRolePerform,
  getPermissionMatrix,
};
