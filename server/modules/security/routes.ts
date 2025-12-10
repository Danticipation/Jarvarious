import { Router, Request, Response } from "express";
import { securityService } from "./securityService.js";

const router = Router();

// ============================================================================
// Authentication Endpoints
// ============================================================================

/**
 * POST /api/security/auth/login
 * Authenticate user
 */
router.post('/auth/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    const ipAddress = req.ip || req.socket.remoteAddress || 'unknown';
    const userAgent = req.get('user-agent') || 'unknown';

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: email, password'
      });
    }

    const result = await securityService.authenticateUser({
      email,
      password,
      ipAddress,
      userAgent
    });

    if (!result.success) {
      return res.status(401).json(result);
    }

    res.json(result);
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/security/auth/register
 * Register new user
 */
router.post('/auth/register', async (req: Request, res: Response) => {
  try {
    const { email, password, firstName, lastName } = req.body;

    if (!email || !password || !firstName || !lastName) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: email, password, firstName, lastName'
      });
    }

    const user = await securityService.createUser({
      email,
      password,
      firstName,
      lastName
    });

    res.status(201).json({ success: true, user });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/security/auth/change-password
 * Change user password
 */
router.post('/auth/change-password', async (req: Request, res: Response) => {
  try {
    const { userId, currentPassword, newPassword } = req.body;

    if (!userId || !currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: userId, currentPassword, newPassword'
      });
    }

    const result = await securityService.changePassword({
      userId,
      currentPassword,
      newPassword
    });

    if (!result.success) {
      return res.status(400).json(result);
    }

    res.json(result);
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Multi-Factor Authentication (MFA) Endpoints
// ============================================================================

/**
 * POST /api/security/mfa/setup
 * Setup MFA for user
 */
router.post('/mfa/setup', async (req: Request, res: Response) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: userId'
      });
    }

    const mfaSetup = await securityService.setupMfa(userId);
    res.json({ success: true, mfaSetup });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/security/mfa/enable
 * Enable MFA for user
 */
router.post('/mfa/enable', async (req: Request, res: Response) => {
  try {
    const { userId, verificationCode } = req.body;

    if (!userId || !verificationCode) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: userId, verificationCode'
      });
    }

    const result = await securityService.enableMfa(userId, verificationCode);

    if (!result.success) {
      return res.status(400).json({ success: false, error: 'Invalid verification code' });
    }

    res.json(result);
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/security/mfa/verify
 * Verify MFA code
 */
router.post('/mfa/verify', async (req: Request, res: Response) => {
  try {
    const { userId, code } = req.body;

    if (!userId || !code) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: userId, code'
      });
    }

    const isValid = await securityService.verifyMfa(userId, code);
    res.json({ success: true, valid: isValid });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Roles & Permissions Endpoints
// ============================================================================

/**
 * POST /api/security/roles
 * Create role
 */
router.post('/roles', async (req: Request, res: Response) => {
  try {
    const { name, description, permissions, createdBy } = req.body;

    if (!name || !description || !permissions || !createdBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, description, permissions, createdBy'
      });
    }

    const role = await securityService.createRole({
      name,
      description,
      permissions,
      createdBy
    });

    res.status(201).json({ success: true, role });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/security/roles
 * List roles
 */
router.get('/roles', async (req: Request, res: Response) => {
  try {
    const roles = await securityService.listRoles();
    res.json({ success: true, count: roles.length, roles });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/security/roles/assign
 * Assign role to user
 */
router.post('/roles/assign', async (req: Request, res: Response) => {
  try {
    const { userId, roleId, assignedBy, expiresAt } = req.body;

    if (!userId || !roleId || !assignedBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: userId, roleId, assignedBy'
      });
    }

    const userRole = await securityService.assignRole({
      userId,
      roleId,
      assignedBy,
      expiresAt
    });

    res.status(201).json({ success: true, userRole });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/security/users/:userId/roles
 * Get user roles
 */
router.get('/users/:userId/roles', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    const roles = await securityService.getUserRoles(userId);
    res.json({ success: true, count: roles.length, roles });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/security/users/:userId/check-permission
 * Check if user has permission
 */
router.post('/users/:userId/check-permission', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { permission } = req.body;

    if (!permission) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: permission'
      });
    }

    const hasPermission = await securityService.checkPermission(userId, permission);
    res.json({ success: true, hasPermission });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// API Keys Endpoints
// ============================================================================

/**
 * POST /api/security/api-keys
 * Create API key
 */
router.post('/api-keys', async (req: Request, res: Response) => {
  try {
    const { name, userId, permissions, ipWhitelist, rateLimit, expiresAt } = req.body;

    if (!name || !userId || !permissions) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, userId, permissions'
      });
    }

    const result = await securityService.createApiKey({
      name,
      userId,
      permissions,
      ipWhitelist,
      rateLimit,
      expiresAt
    });

    res.status(201).json({ success: true, ...result });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/security/api-keys/validate
 * Validate API key
 */
router.post('/api-keys/validate', async (req: Request, res: Response) => {
  try {
    const { key } = req.body;

    if (!key) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: key'
      });
    }

    const apiKey = await securityService.validateApiKey(key);

    if (!apiKey) {
      return res.status(401).json({ success: false, error: 'Invalid or expired API key' });
    }

    res.json({ success: true, apiKey });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/security/api-keys/:keyId/revoke
 * Revoke API key
 */
router.post('/api-keys/:keyId/revoke', async (req: Request, res: Response) => {
  try {
    const { keyId } = req.params;

    await securityService.revokeApiKey(keyId);
    res.json({ success: true, message: 'API key revoked' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/security/users/:userId/api-keys
 * List user API keys
 */
router.get('/users/:userId/api-keys', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    const keys = await securityService.listApiKeys(userId);
    res.json({ success: true, count: keys.length, keys });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Security Policies Endpoints
// ============================================================================

/**
 * POST /api/security/policies
 * Create security policy
 */
router.post('/policies', async (req: Request, res: Response) => {
  try {
    const { name, type, rules, priority, createdBy } = req.body;

    if (!name || !type || !rules || priority === undefined || !createdBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, type, rules, priority, createdBy'
      });
    }

    const policy = await securityService.createPolicy({
      name,
      type,
      rules,
      priority,
      createdBy
    });

    res.status(201).json({ success: true, policy });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/security/policies
 * List security policies
 */
router.get('/policies', async (req: Request, res: Response) => {
  try {
    const { type } = req.query;

    const policies = await securityService.listPolicies(type as any);
    res.json({ success: true, count: policies.length, policies });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PATCH /api/security/policies/:policyId
 * Update security policy
 */
router.patch('/policies/:policyId', async (req: Request, res: Response) => {
  try {
    const { policyId } = req.params;
    const { rules, isEnabled } = req.body;

    const policy = await securityService.updatePolicy(policyId, {
      rules,
      isEnabled
    });

    res.json({ success: true, policy });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Security Incidents Endpoints
// ============================================================================

/**
 * POST /api/security/incidents
 * Create security incident
 */
router.post('/incidents', async (req: Request, res: Response) => {
  try {
    const { type, severity, userId, description, metadata, ipAddress } = req.body;

    if (!type || !severity || !description || !metadata) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: type, severity, description, metadata'
      });
    }

    const incident = await securityService.createIncident({
      type,
      severity,
      userId,
      description,
      metadata,
      ipAddress
    });

    res.status(201).json({ success: true, incident });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/security/incidents
 * List security incidents
 */
router.get('/incidents', async (req: Request, res: Response) => {
  try {
    const { status, severity, userId, limit } = req.query;

    const incidents = await securityService.listIncidents({
      status: status as string,
      severity: severity as string,
      userId: userId as string,
      limit: limit ? parseInt(limit as string) : undefined
    });

    res.json({ success: true, count: incidents.length, incidents });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Access Logging Endpoints
// ============================================================================

/**
 * GET /api/security/access-logs
 * Get access attempts
 */
router.get('/access-logs', async (req: Request, res: Response) => {
  try {
    const { userId, email, success, startDate, endDate, limit } = req.query;

    const attempts = await securityService.getAccessAttempts({
      userId: userId as string,
      email: email as string,
      success: success === 'true' ? true : success === 'false' ? false : undefined,
      startDate: startDate as string,
      endDate: endDate as string,
      limit: limit ? parseInt(limit as string) : undefined
    });

    res.json({ success: true, count: attempts.length, attempts });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Health Check Endpoint
// ============================================================================

/**
 * GET /api/security/health
 * Health check endpoint
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    module: 'security',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      authentication: 'available',
      mfa: 'available',
      roles: 'available',
      permissions: 'available',
      apiKeys: 'available',
      policies: 'available',
      incidents: 'available',
      accessLogs: 'available'
    }
  });
});

export default router;
