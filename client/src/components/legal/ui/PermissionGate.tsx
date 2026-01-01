/**
 * LegalFlo - Permission Gate Component
 * Conditionally renders children based on user permissions
 */

import React from 'react';
import { usePermission, LegalPermission } from '@/hooks/legal/usePermission';

// ============================================================================
// TYPES
// ============================================================================

export interface PermissionGateProps {
  /**
   * Permission(s) required to render children
   */
  permission: LegalPermission | LegalPermission[];

  /**
   * Logic mode for multiple permissions
   * - 'any': User needs ANY of the permissions (OR logic)
   * - 'all': User needs ALL of the permissions (AND logic)
   * @default 'any'
   */
  mode?: 'any' | 'all';

  /**
   * Content to render when permission check passes
   */
  children: React.ReactNode;

  /**
   * Optional fallback content when permission check fails
   */
  fallback?: React.ReactNode;

  /**
   * Render prop for more control over rendering
   */
  render?: (hasPermission: boolean) => React.ReactNode;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const PermissionGate: React.FC<PermissionGateProps> = ({
  permission,
  mode = 'any',
  children,
  fallback = null,
  render,
}) => {
  const { hasPermission, hasAnyPermission, hasAllPermissions } = usePermission();

  // Determine permission check
  const hasRequiredPermission = React.useMemo(() => {
    const permissions = Array.isArray(permission) ? permission : [permission];

    if (permissions.length === 1) {
      return hasPermission(permissions[0]);
    }

    return mode === 'all'
      ? hasAllPermissions(permissions)
      : hasAnyPermission(permissions);
  }, [permission, mode, hasPermission, hasAnyPermission, hasAllPermissions]);

  // Use render prop if provided
  if (render) {
    return <>{render(hasRequiredPermission)}</>;
  }

  // Default behavior
  return <>{hasRequiredPermission ? children : fallback}</>;
};

PermissionGate.displayName = 'PermissionGate';

// ============================================================================
// USAGE EXAMPLES
// ============================================================================

/**
 * Example 1: Single permission
 *
 * <PermissionGate permission="matter:create">
 *   <CreateMatterButton />
 * </PermissionGate>
 */

/**
 * Example 2: Multiple permissions with ANY logic
 *
 * <PermissionGate
 *   permission={['matter:edit', 'matter:delete']}
 *   mode="any"
 * >
 *   <MatterActions />
 * </PermissionGate>
 */

/**
 * Example 3: Multiple permissions with ALL logic
 *
 * <PermissionGate
 *   permission={['invoice:create', 'invoice:send']}
 *   mode="all"
 * >
 *   <InvoiceWorkflow />
 * </PermissionGate>
 */

/**
 * Example 4: With fallback content
 *
 * <PermissionGate
 *   permission="admin:full-access"
 *   fallback={<UpgradePrompt />}
 * >
 *   <AdminPanel />
 * </PermissionGate>
 */

/**
 * Example 5: Using render prop
 *
 * <PermissionGate
 *   permission="matter:edit"
 *   render={(canEdit) => (
 *     <Button disabled={!canEdit}>
 *       {canEdit ? 'Edit Matter' : 'View Only'}
 *     </Button>
 *   )}
 * />
 */
