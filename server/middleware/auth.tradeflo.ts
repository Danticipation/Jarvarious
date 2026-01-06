/**
 * TradeFlo Authentication Middleware
 *
 * Express middleware for JWT authentication and authorization
 */

import { Request, Response, NextFunction } from 'express';
import { verifyToken, hasPermission, verifyCompanyAccess, AuthUser } from '../services/auth.tradeflo';

// Extend Express Request type
declare global {
  namespace Express {
    interface Request {
      user?: AuthUser;
      companyId?: string;
    }
  }
}

/**
 * Authenticate JWT token from Authorization header
 */
export async function authenticate(req: Request, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix
    const user = await verifyToken(token);

    req.user = user;
    req.companyId = user.companyId;

    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

/**
 * Require specific permission
 */
export function requirePermission(permission: string) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!hasPermission(req.user, permission)) {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }

    next();
  };
}

/**
 * Require specific role(s)
 */
export function requireRole(...roles: string[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (!roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient role' });
    }

    next();
  };
}

/**
 * Verify company access (tenant isolation)
 * Ensures user can only access data from their company
 */
export function requireCompanyAccess(req: Request, res: Response, next: NextFunction) {
  if (!req.user) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const companyId = req.params.companyId || req.body.companyId || req.query.companyId;

  if (companyId && !verifyCompanyAccess(req.user, companyId as string)) {
    return res.status(403).json({ error: 'Access denied to this company' });
  }

  next();
}

/**
 * Optional authentication - adds user to request if token present
 */
export async function optionalAuth(req: Request, res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;

    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.substring(7);
      const user = await verifyToken(token);
      req.user = user;
      req.companyId = user.companyId;
    }
  } catch (error) {
    // Ignore errors for optional auth
  }

  next();
}
