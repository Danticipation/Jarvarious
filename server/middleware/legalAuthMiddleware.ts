/**
 * LegalFlow Authorization Middleware
 * Role-based and ownership-based access control for legal practice management
 *
 * Security principles:
 * - Attorneys can access all data within their firm
 * - Clients can only access their own data
 * - Admins have full access
 * - Trust operations require attorney role minimum
 */

import { Response, NextFunction } from 'express';
import { AuthRequest } from '../auth.js';

/**
 * Define user roles for legal system
 */
export type LegalRole = 'admin' | 'attorney' | 'paralegal' | 'client' | 'staff';

/**
 * Extended auth request with legal-specific user properties
 */
export interface LegalAuthRequest extends AuthRequest {
  user?: {
    id: number;
    email: string;
    role: LegalRole;
    isActive: boolean;
    firmId?: string;
    clientId?: string;
    attorneyId?: string;
  };
}

/**
 * Middleware: Require specific role(s)
 * Usage: router.get('/admin-only', requireRole('admin'), handler)
 */
export function requireRole(...allowedRoles: LegalRole[]) {
  return (req: LegalAuthRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        error: 'Authentication required',
        code: 'AUTH_REQUIRED'
      });
      return;
    }

    if (!allowedRoles.includes(req.user.role as LegalRole)) {
      res.status(403).json({
        success: false,
        error: 'Insufficient permissions',
        code: 'FORBIDDEN',
        required: allowedRoles,
        current: req.user.role
      });
      return;
    }

    next();
  };
}

/**
 * Middleware: Require attorney, paralegal, or admin (staff roles)
 * Usage: router.post('/clients', requireStaffRole, handler)
 */
export function requireStaffRole(
  req: LegalAuthRequest,
  res: Response,
  next: NextFunction
): void {
  return requireRole('admin', 'attorney', 'paralegal')(req, res, next);
}

/**
 * Middleware: Require attorney or admin for sensitive operations
 * Usage: router.post('/trust/withdrawal', requireAttorneyRole, handler)
 */
export function requireAttorneyRole(
  req: LegalAuthRequest,
  res: Response,
  next: NextFunction
): void {
  return requireRole('admin', 'attorney')(req, res, next);
}

/**
 * Middleware: Verify client can only access their own data
 * Checks that the clientId in the URL matches the authenticated user's clientId
 * Attorneys and admins bypass this check
 *
 * Usage: router.get('/clients/:id', requireClientOwnership, handler)
 */
export function requireClientOwnership(
  req: LegalAuthRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    res.status(401).json({
      success: false,
      error: 'Authentication required',
      code: 'AUTH_REQUIRED'
    });
    return;
  }

  // Admins and attorneys can access all client data
  if (['admin', 'attorney', 'paralegal'].includes(req.user.role as string)) {
    next();
    return;
  }

  // Clients can only access their own data
  if (req.user.role === 'client') {
    const requestedClientId = req.params.id || req.params.clientId;

    if (!req.user.clientId) {
      res.status(403).json({
        success: false,
        error: 'Client ID not associated with user account',
        code: 'NO_CLIENT_ASSOCIATION'
      });
      return;
    }

    if (req.user.clientId !== requestedClientId) {
      res.status(403).json({
        success: false,
        error: 'Access denied: You can only access your own data',
        code: 'CLIENT_OWNERSHIP_VIOLATION'
      });
      return;
    }
  }

  next();
}

/**
 * Middleware: Verify matter ownership
 * Ensures clients can only access matters they're associated with
 * Attorneys can access all matters in their firm
 *
 * Usage: router.get('/matters/:id', requireMatterAccess, handler)
 */
export function requireMatterAccess(
  req: LegalAuthRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    res.status(401).json({
      success: false,
      error: 'Authentication required',
      code: 'AUTH_REQUIRED'
    });
    return;
  }

  // Admins and attorneys can access all matters
  if (['admin', 'attorney', 'paralegal'].includes(req.user.role as string)) {
    next();
    return;
  }

  // For clients, we'd need to query the database to verify matter belongs to their clientId
  // This is a simplified version - in production, add database check
  if (req.user.role === 'client') {
    // TODO: Add database query to verify matter ownership
    // For now, clients are restricted to portal endpoints only
    res.status(403).json({
      success: false,
      error: 'Access denied: Clients must use portal endpoints',
      code: 'USE_PORTAL_ENDPOINTS'
    });
    return;
  }

  next();
}

/**
 * Middleware: Verify document access
 * Ensures users can only access documents they have permission to view
 *
 * Usage: router.get('/documents/:id', requireDocumentAccess, handler)
 */
export function requireDocumentAccess(
  req: LegalAuthRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    res.status(401).json({
      success: false,
      error: 'Authentication required',
      code: 'AUTH_REQUIRED'
    });
    return;
  }

  // Admins and attorneys can access all documents
  if (['admin', 'attorney'].includes(req.user.role as string)) {
    next();
    return;
  }

  // Paralegals can access most documents
  if (req.user.role === 'paralegal') {
    // TODO: Add check for confidential/privileged documents
    next();
    return;
  }

  // Clients restricted to portal endpoints
  if (req.user.role === 'client') {
    res.status(403).json({
      success: false,
      error: 'Access denied: Clients must use portal endpoints',
      code: 'USE_PORTAL_ENDPOINTS'
    });
    return;
  }

  next();
}

/**
 * Middleware: Require dual approval for high-value trust transactions
 * Logs transaction for audit trail and requires manual approval
 *
 * Usage: router.post('/trust/withdrawal', requireDualApproval(10000), handler)
 */
export function requireDualApproval(thresholdAmount: number) {
  return (req: LegalAuthRequest, res: Response, next: NextFunction): void => {
    const amount = parseFloat(req.body.amount || '0');

    if (amount >= thresholdAmount) {
      // In production, this would create a pending approval record
      // and send notification to approvers
      console.warn(`🔐 DUAL APPROVAL REQUIRED: ${req.user?.email} attempting $${amount} transaction`);

      // For now, we'll just require admin role for high-value transactions
      if (req.user?.role !== 'admin') {
        res.status(403).json({
          success: false,
          error: `Transactions over $${thresholdAmount} require administrator approval`,
          code: 'DUAL_APPROVAL_REQUIRED',
          amount,
          threshold: thresholdAmount,
          message: 'Please contact an administrator to complete this transaction'
        });
        return;
      }
    }

    next();
  };
}

/**
 * Middleware: Audit log for sensitive operations
 * Logs all trust account operations, deletions, and sensitive data access
 *
 * Usage: router.post('/trust/withdrawal', auditLog('TRUST_WITHDRAWAL'), handler)
 */
export function auditLog(operation: string) {
  return (req: LegalAuthRequest, res: Response, next: NextFunction): void => {
    const auditEntry = {
      timestamp: new Date().toISOString(),
      operation,
      user: req.user?.email || 'anonymous',
      role: req.user?.role || 'unknown',
      ip: req.ip,
      userAgent: req.get('user-agent'),
      params: req.params,
      body: operation.includes('TRUST') || operation.includes('DELETE')
        ? req.body // Log full body for sensitive operations
        : undefined,
    };

    console.log('🔍 AUDIT LOG:', JSON.stringify(auditEntry));

    // In production, write to dedicated audit log table/service
    // TODO: Implement persistent audit logging

    next();
  };
}

/**
 * Middleware: Prevent modification of closed/archived matters
 * Usage: router.patch('/matters/:id', preventClosedMatterModification, handler)
 */
export function preventClosedMatterModification(
  req: LegalAuthRequest,
  res: Response,
  next: NextFunction
): void {
  // This would query the database to check matter status
  // For now, we'll let it through and handle in the service layer
  // TODO: Add database check for matter status
  next();
}

/**
 * Rate limit bypass for internal/system users
 * Usage: Combine with rate limiting middleware
 */
export function bypassRateLimitForInternal(
  req: LegalAuthRequest,
  res: Response,
  next: NextFunction
): void {
  // Admins and system users can bypass rate limits
  if (req.user?.role === 'admin' || req.user?.email?.endsWith('@system.internal')) {
    (req as any).skipRateLimit = true;
  }
  next();
}

/**
 * Client portal token verification
 * More lenient than attorney tokens - clients have longer sessions
 */
export function requirePortalAuth(
  req: LegalAuthRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    res.status(401).json({
      success: false,
      error: 'Portal authentication required',
      code: 'PORTAL_AUTH_REQUIRED'
    });
    return;
  }

  if (req.user.role !== 'client') {
    res.status(403).json({
      success: false,
      error: 'Portal access is for clients only',
      code: 'CLIENT_ROLE_REQUIRED'
    });
    return;
  }

  next();
}
