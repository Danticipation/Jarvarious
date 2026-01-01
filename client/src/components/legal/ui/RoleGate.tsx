/**
 * LegalFlo - Role Gate Component
 * Conditionally renders children based on user legal role
 */

import React from 'react';
import { usePermission, LegalRole } from '@/hooks/legal/usePermission';

// ============================================================================
// TYPES
// ============================================================================

export interface RoleGateProps {
  /**
   * Legal role(s) required to render children
   */
  role: LegalRole | LegalRole[];

  /**
   * Content to render when role check passes
   */
  children: React.ReactNode;

  /**
   * Optional fallback content when role check fails
   */
  fallback?: React.ReactNode;

  /**
   * Render prop for more control over rendering
   */
  render?: (hasRole: boolean) => React.ReactNode;

  /**
   * Invert the check (show content when user does NOT have role)
   * @default false
   */
  invert?: boolean;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const RoleGate: React.FC<RoleGateProps> = ({
  role,
  children,
  fallback = null,
  render,
  invert = false,
}) => {
  const { hasLegalRole } = usePermission();

  // Determine role check
  const hasRequiredRole = React.useMemo(() => {
    const result = hasLegalRole(role);
    return invert ? !result : result;
  }, [role, hasLegalRole, invert]);

  // Use render prop if provided
  if (render) {
    return <>{render(hasRequiredRole)}</>;
  }

  // Default behavior
  return <>{hasRequiredRole ? children : fallback}</>;
};

RoleGate.displayName = 'RoleGate';

// ============================================================================
// USAGE EXAMPLES
// ============================================================================

/**
 * Example 1: Single role
 *
 * <RoleGate role="partner">
 *   <PartnerDashboard />
 * </RoleGate>
 */

/**
 * Example 2: Multiple roles
 *
 * <RoleGate role={['partner', 'attorney']}>
 *   <LegalBriefEditor />
 * </RoleGate>
 */

/**
 * Example 3: Inverted check (exclude role)
 *
 * <RoleGate role="client" invert>
 *   <InternalStaffTools />
 * </RoleGate>
 */

/**
 * Example 4: With fallback
 *
 * <RoleGate
 *   role="billing-clerk"
 *   fallback={<p>Billing access required</p>}
 * >
 *   <BillingDashboard />
 * </RoleGate>
 */

/**
 * Example 5: Using render prop
 *
 * <RoleGate
 *   role={['partner', 'attorney']}
 *   render={(isAttorney) => (
 *     <div className={isAttorney ? 'attorney-view' : 'staff-view'}>
 *       {isAttorney ? 'Attorney Dashboard' : 'Staff Dashboard'}
 *     </div>
 *   )}
 * />
 */
