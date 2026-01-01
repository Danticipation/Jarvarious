/**
 * LegalFlo - Protected Component Wrapper
 * Advanced access control with loading states and error handling
 */

import React from 'react';
import { useAuth } from '@/contexts/AuthContext';
import { usePermission, LegalRole, LegalPermission } from '@/hooks/legal/usePermission';
import { LegalCard } from './LegalCard';
import { LegalButton } from './LegalButton';
import { AlertCircle, Lock, ShieldAlert } from 'lucide-react';

// ============================================================================
// TYPES
// ============================================================================

export interface ProtectedComponentProps {
  /**
   * Permission(s) required to access component
   */
  permissions?: LegalPermission | LegalPermission[];

  /**
   * Role(s) required to access component
   */
  roles?: LegalRole | LegalRole[];

  /**
   * Logic mode for multiple permissions/roles
   * - 'any': User needs ANY of the requirements (OR logic)
   * - 'all': User needs ALL of the requirements (AND logic)
   * @default 'any'
   */
  mode?: 'any' | 'all';

  /**
   * Content to render when access check passes
   */
  children: React.ReactNode;

  /**
   * Custom fallback when access is denied
   */
  fallback?: React.ReactNode;

  /**
   * Show default "Access Denied" UI when access is denied
   * @default true
   */
  showAccessDenied?: boolean;

  /**
   * Require authentication (redirect to login if not authenticated)
   * @default true
   */
  requireAuth?: boolean;

  /**
   * Custom message for access denied screen
   */
  deniedMessage?: string;

  /**
   * Show loading state while checking permissions
   * @default false
   */
  showLoading?: boolean;

  /**
   * Additional className for wrapper
   */
  className?: string;
}

// ============================================================================
// DEFAULT ACCESS DENIED UI
// ============================================================================

const AccessDeniedUI: React.FC<{
  message?: string;
  onBack?: () => void;
}> = ({ message, onBack }) => {
  return (
    <div className="flex items-center justify-center min-h-[400px] p-8">
      <LegalCard className="max-w-md w-full text-center">
        <div className="flex flex-col items-center space-y-4 py-8">
          {/* Icon */}
          <div className="w-16 h-16 rounded-full bg-[var(--lf-danger)]/10 flex items-center justify-center">
            <Lock className="w-8 h-8 text-[var(--lf-danger)]" />
          </div>

          {/* Title */}
          <h2 className="text-2xl font-bold text-[var(--lf-text-primary)]">
            Access Denied
          </h2>

          {/* Message */}
          <p className="text-[var(--lf-text-secondary)] max-w-sm">
            {message || 'You do not have the required permissions to access this resource. Please contact your administrator if you believe this is an error.'}
          </p>

          {/* Warning */}
          <div className="flex items-start gap-3 p-4 bg-[var(--lf-warning)]/10 border border-[var(--lf-warning)]/20 rounded-lg">
            <ShieldAlert className="w-5 h-5 text-[var(--lf-warning)] flex-shrink-0 mt-0.5" />
            <p className="text-sm text-[var(--lf-text-secondary)] text-left">
              This action has been logged for security purposes.
            </p>
          </div>

          {/* Actions */}
          {onBack && (
            <div className="pt-4">
              <LegalButton variant="secondary" onClick={onBack}>
                Go Back
              </LegalButton>
            </div>
          )}
        </div>
      </LegalCard>
    </div>
  );
};

// ============================================================================
// LOADING UI
// ============================================================================

const LoadingUI: React.FC = () => {
  return (
    <div className="flex items-center justify-center min-h-[200px] p-8">
      <div className="flex flex-col items-center space-y-3">
        <div className="w-8 h-8 border-4 border-[var(--lf-primary)]/20 border-t-[var(--lf-primary)] rounded-full animate-spin" />
        <p className="text-sm text-[var(--lf-text-muted)]">
          Checking permissions...
        </p>
      </div>
    </div>
  );
};

// ============================================================================
// COMPONENT
// ============================================================================

export const ProtectedComponent: React.FC<ProtectedComponentProps> = ({
  permissions,
  roles,
  mode = 'any',
  children,
  fallback,
  showAccessDenied = true,
  requireAuth = true,
  deniedMessage,
  showLoading = false,
  className,
}) => {
  const { user, loading } = useAuth();
  const {
    hasPermission,
    hasAnyPermission,
    hasAllPermissions,
    hasLegalRole,
  } = usePermission();

  // Handle loading state
  if (showLoading && loading) {
    return <LoadingUI />;
  }

  // Handle unauthenticated users
  if (requireAuth && !user) {
    if (fallback) {
      return <>{fallback}</>;
    }
    return showAccessDenied ? (
      <AccessDeniedUI message="Please log in to access this resource." />
    ) : null;
  }

  // Check permissions
  const hasRequiredPermissions = React.useMemo(() => {
    if (!permissions) return true;

    const permList = Array.isArray(permissions) ? permissions : [permissions];

    if (permList.length === 1) {
      return hasPermission(permList[0]);
    }

    return mode === 'all'
      ? hasAllPermissions(permList)
      : hasAnyPermission(permList);
  }, [permissions, mode, hasPermission, hasAnyPermission, hasAllPermissions]);

  // Check roles
  const hasRequiredRoles = React.useMemo(() => {
    if (!roles) return true;
    return hasLegalRole(roles);
  }, [roles, hasLegalRole]);

  // Determine final access
  const hasAccess = React.useMemo(() => {
    // If both permissions and roles are specified
    if (permissions && roles) {
      return mode === 'all'
        ? hasRequiredPermissions && hasRequiredRoles
        : hasRequiredPermissions || hasRequiredRoles;
    }

    // If only permissions or only roles
    return hasRequiredPermissions && hasRequiredRoles;
  }, [permissions, roles, hasRequiredPermissions, hasRequiredRoles, mode]);

  // Render based on access
  if (!hasAccess) {
    if (fallback) {
      return <>{fallback}</>;
    }
    return showAccessDenied ? (
      <AccessDeniedUI
        message={deniedMessage}
        onBack={() => window.history.back()}
      />
    ) : null;
  }

  return <div className={className}>{children}</div>;
};

ProtectedComponent.displayName = 'ProtectedComponent';

// ============================================================================
// USAGE EXAMPLES
// ============================================================================

/**
 * Example 1: Permission-based protection
 *
 * <ProtectedComponent permissions="matter:create">
 *   <CreateMatterForm />
 * </ProtectedComponent>
 */

/**
 * Example 2: Role-based protection
 *
 * <ProtectedComponent roles={['partner', 'attorney']}>
 *   <AttorneyDashboard />
 * </ProtectedComponent>
 */

/**
 * Example 3: Combined permissions and roles (ANY logic)
 *
 * <ProtectedComponent
 *   permissions={['matter:edit', 'matter:delete']}
 *   roles="partner"
 *   mode="any"
 * >
 *   <MatterActions />
 * </ProtectedComponent>
 */

/**
 * Example 4: Combined permissions and roles (ALL logic)
 *
 * <ProtectedComponent
 *   permissions={['invoice:create', 'invoice:send']}
 *   roles="billing-clerk"
 *   mode="all"
 * >
 *   <InvoiceWorkflow />
 * </ProtectedComponent>
 */

/**
 * Example 5: Custom fallback
 *
 * <ProtectedComponent
 *   permissions="admin:full-access"
 *   fallback={<UpgradePrompt />}
 *   showAccessDenied={false}
 * >
 *   <AdminPanel />
 * </ProtectedComponent>
 */

/**
 * Example 6: With loading state
 *
 * <ProtectedComponent
 *   permissions="trust:reconcile"
 *   showLoading
 * >
 *   <TrustAccountReconciliation />
 * </ProtectedComponent>
 */

/**
 * Example 7: Custom denied message
 *
 * <ProtectedComponent
 *   permissions="report:financial"
 *   deniedMessage="Financial reports are only available to partners and billing staff."
 * >
 *   <FinancialReports />
 * </ProtectedComponent>
 */
