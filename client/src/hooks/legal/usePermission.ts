/**
 * LegalFlo - Permission Hook
 * Role-based access control for legal practice features
 */

import { useAuth } from '@/contexts/AuthContext';
import { useMemo, useCallback } from 'react';

// ============================================================================
// LEGAL-SPECIFIC PERMISSION TYPES
// ============================================================================

export type LegalRole =
  | 'attorney'
  | 'partner'
  | 'associate'
  | 'paralegal'
  | 'legal-admin'
  | 'billing-clerk'
  | 'client';

export type LegalPermission =
  // Matter management
  | 'matter:create'
  | 'matter:edit'
  | 'matter:delete'
  | 'matter:view'
  | 'matter:assign'
  | 'matter:close'

  // Client management
  | 'client:create'
  | 'client:edit'
  | 'client:delete'
  | 'client:view'
  | 'client:export'

  // Document management
  | 'document:create'
  | 'document:edit'
  | 'document:delete'
  | 'document:view'
  | 'document:download'
  | 'document:ai-extract'

  // Time & billing
  | 'time:create'
  | 'time:edit'
  | 'time:delete'
  | 'time:view'
  | 'time:approve'
  | 'invoice:create'
  | 'invoice:edit'
  | 'invoice:send'
  | 'invoice:void'
  | 'invoice:view'

  // Trust accounting
  | 'trust:create'
  | 'trust:edit'
  | 'trust:view'
  | 'trust:reconcile'
  | 'trust:transfer'

  // Calendar
  | 'calendar:create'
  | 'calendar:edit'
  | 'calendar:delete'
  | 'calendar:view'

  // Reports
  | 'report:view'
  | 'report:export'
  | 'report:financial'
  | 'report:analytics'

  // Settings
  | 'settings:view'
  | 'settings:edit'
  | 'settings:users'
  | 'settings:billing'

  // Admin
  | 'admin:full-access'
  | 'admin:audit-log';

// ============================================================================
// PERMISSION MATRIX
// ============================================================================

const LEGAL_ROLE_PERMISSIONS: Record<LegalRole, LegalPermission[]> = {
  // Partners have full access
  partner: [
    'admin:full-access',
    'admin:audit-log',
    'matter:create',
    'matter:edit',
    'matter:delete',
    'matter:view',
    'matter:assign',
    'matter:close',
    'client:create',
    'client:edit',
    'client:delete',
    'client:view',
    'client:export',
    'document:create',
    'document:edit',
    'document:delete',
    'document:view',
    'document:download',
    'document:ai-extract',
    'time:create',
    'time:edit',
    'time:delete',
    'time:view',
    'time:approve',
    'invoice:create',
    'invoice:edit',
    'invoice:send',
    'invoice:void',
    'invoice:view',
    'trust:create',
    'trust:edit',
    'trust:view',
    'trust:reconcile',
    'trust:transfer',
    'calendar:create',
    'calendar:edit',
    'calendar:delete',
    'calendar:view',
    'report:view',
    'report:export',
    'report:financial',
    'report:analytics',
    'settings:view',
    'settings:edit',
    'settings:users',
    'settings:billing',
  ],

  // Attorneys have broad access but not admin
  attorney: [
    'matter:create',
    'matter:edit',
    'matter:view',
    'matter:assign',
    'matter:close',
    'client:create',
    'client:edit',
    'client:view',
    'client:export',
    'document:create',
    'document:edit',
    'document:delete',
    'document:view',
    'document:download',
    'document:ai-extract',
    'time:create',
    'time:edit',
    'time:view',
    'time:approve',
    'invoice:view',
    'trust:view',
    'calendar:create',
    'calendar:edit',
    'calendar:delete',
    'calendar:view',
    'report:view',
    'report:export',
    'report:analytics',
    'settings:view',
  ],

  // Associates have similar to attorneys but limited matter creation
  associate: [
    'matter:edit',
    'matter:view',
    'client:view',
    'client:export',
    'document:create',
    'document:edit',
    'document:view',
    'document:download',
    'document:ai-extract',
    'time:create',
    'time:edit',
    'time:view',
    'invoice:view',
    'trust:view',
    'calendar:create',
    'calendar:edit',
    'calendar:delete',
    'calendar:view',
    'report:view',
    'report:export',
    'settings:view',
  ],

  // Paralegals have operational access
  paralegal: [
    'matter:view',
    'client:view',
    'document:create',
    'document:edit',
    'document:view',
    'document:download',
    'document:ai-extract',
    'time:create',
    'time:edit',
    'time:view',
    'calendar:create',
    'calendar:edit',
    'calendar:view',
    'report:view',
  ],

  // Legal admins handle administrative tasks
  'legal-admin': [
    'matter:view',
    'client:create',
    'client:edit',
    'client:view',
    'client:export',
    'document:create',
    'document:view',
    'document:download',
    'time:view',
    'invoice:create',
    'invoice:edit',
    'invoice:view',
    'trust:view',
    'calendar:create',
    'calendar:edit',
    'calendar:view',
    'report:view',
    'report:export',
    'settings:view',
    'settings:edit',
  ],

  // Billing clerks handle financial tasks
  'billing-clerk': [
    'client:view',
    'time:view',
    'time:approve',
    'invoice:create',
    'invoice:edit',
    'invoice:send',
    'invoice:view',
    'trust:view',
    'trust:edit',
    'report:view',
    'report:financial',
  ],

  // Clients have very limited read-only access
  client: [
    'matter:view',
    'document:view',
    'document:download',
    'invoice:view',
    'calendar:view',
  ],
};

// ============================================================================
// HOOK IMPLEMENTATION
// ============================================================================

export interface UsePermissionReturn {
  /**
   * Check if user has a specific permission
   */
  hasPermission: (permission: LegalPermission) => boolean;

  /**
   * Check if user has ANY of the specified permissions
   */
  hasAnyPermission: (permissions: LegalPermission[]) => boolean;

  /**
   * Check if user has ALL of the specified permissions
   */
  hasAllPermissions: (permissions: LegalPermission[]) => boolean;

  /**
   * Check if user has a specific legal role
   */
  hasLegalRole: (role: LegalRole | LegalRole[]) => boolean;

  /**
   * Get all permissions for current user
   */
  getUserPermissions: () => LegalPermission[];

  /**
   * Check if user can perform an action on a resource
   */
  can: (permission: LegalPermission) => boolean;

  /**
   * Check if user cannot perform an action (inverse of can)
   */
  cannot: (permission: LegalPermission) => boolean;
}

export function usePermission(): UsePermissionReturn {
  const { user, hasRole, hasPermission: hasSystemPermission } = useAuth();

  // Map user role to legal role (for demo purposes, using role from auth)
  // In production, this would come from user.legalRole or similar
  const legalRole = useMemo<LegalRole | null>(() => {
    if (!user) return null;

    // Map system roles to legal roles
    if (user.role === 'admin') return 'partner';
    if (user.role === 'manager') return 'attorney';
    if (user.role === 'agent') return 'paralegal';
    if (user.role === 'editor') return 'legal-admin';
    if (user.role === 'user') return 'client'; // Client users

    // Default to attorney for other authenticated users
    return 'attorney';
  }, [user]);

  // Get user's legal permissions
  const userPermissions = useMemo<LegalPermission[]>(() => {
    if (!legalRole) return [];
    return LEGAL_ROLE_PERMISSIONS[legalRole] || [];
  }, [legalRole]);

  // Check single permission
  const hasPermission = useCallback((permission: LegalPermission): boolean => {
    // Partners/admins with full access
    if (hasSystemPermission('full_system_access') ||
        userPermissions.includes('admin:full-access')) {
      return true;
    }

    return userPermissions.includes(permission);
  }, [userPermissions, hasSystemPermission]);

  // Check if user has ANY of the permissions
  const hasAnyPermission = useCallback((permissions: LegalPermission[]): boolean => {
    return permissions.some(p => hasPermission(p));
  }, [hasPermission]);

  // Check if user has ALL of the permissions
  const hasAllPermissions = useCallback((permissions: LegalPermission[]): boolean => {
    return permissions.every(p => hasPermission(p));
  }, [hasPermission]);

  // Check legal role
  const hasLegalRole = useCallback((role: LegalRole | LegalRole[]): boolean => {
    if (!legalRole) return false;
    const roles = Array.isArray(role) ? role : [role];
    return roles.includes(legalRole);
  }, [legalRole]);

  // Get all permissions
  const getUserPermissions = useCallback((): LegalPermission[] => {
    return userPermissions;
  }, [userPermissions]);

  return {
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    hasLegalRole,
    getUserPermissions,
    can: hasPermission,
    cannot: (permission) => !hasPermission(permission),
  };
}
