import { Router, Request, Response } from "express";
import { tenancyService } from "./tenancyService.js";

const router = Router();

// ============================================================================
// Tenant Management Endpoints
// ============================================================================

/**
 * POST /api/tenancy/tenants
 * Create tenant
 */
router.post('/tenants', async (req: Request, res: Response) => {
  try {
    const {
      name,
      slug,
      plan,
      isolationLevel,
      domain,
      billingEmail,
      technicalEmail,
      ownerId,
      settings
    } = req.body;

    if (!name || !slug || !plan || !isolationLevel || !billingEmail || !technicalEmail || !ownerId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, slug, plan, isolationLevel, billingEmail, technicalEmail, ownerId'
      });
    }

    const tenant = await tenancyService.createTenant({
      name,
      slug,
      plan,
      isolationLevel,
      domain,
      billingEmail,
      technicalEmail,
      ownerId,
      settings
    });

    res.status(201).json({ success: true, tenant });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/tenancy/tenants
 * List tenants
 */
router.get('/tenants', async (req: Request, res: Response) => {
  try {
    const { status, plan, ownerId, limit } = req.query;

    const tenants = await tenancyService.listTenants({
      status: status as any,
      plan: plan as any,
      ownerId: ownerId as string,
      limit: limit ? parseInt(limit as string) : undefined
    });

    res.json({ success: true, count: tenants.length, tenants });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/tenancy/tenants/:tenantId
 * Get tenant
 */
router.get('/tenants/:tenantId', async (req: Request, res: Response) => {
  try {
    const { tenantId } = req.params;

    const tenant = await tenancyService.getTenant(tenantId);
    if (!tenant) {
      return res.status(404).json({ success: false, error: 'Tenant not found' });
    }

    res.json({ success: true, tenant });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/tenancy/tenants/slug/:slug
 * Get tenant by slug
 */
router.get('/tenants/slug/:slug', async (req: Request, res: Response) => {
  try {
    const { slug } = req.params;

    const tenant = await tenancyService.getTenantBySlug(slug);
    if (!tenant) {
      return res.status(404).json({ success: false, error: 'Tenant not found' });
    }

    res.json({ success: true, tenant });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PATCH /api/tenancy/tenants/:tenantId
 * Update tenant
 */
router.patch('/tenants/:tenantId', async (req: Request, res: Response) => {
  try {
    const { tenantId } = req.params;
    const { name, status, domain, customDomains, logo, primaryColor, settings } = req.body;

    const tenant = await tenancyService.updateTenant(tenantId, {
      name,
      status,
      domain,
      customDomains,
      logo,
      primaryColor,
      settings
    });

    res.json({ success: true, tenant });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/tenancy/tenants/:tenantId
 * Delete tenant (soft delete)
 */
router.delete('/tenants/:tenantId', async (req: Request, res: Response) => {
  try {
    const { tenantId } = req.params;

    await tenancyService.deleteTenant(tenantId);
    res.json({ success: true, message: 'Tenant deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/tenancy/tenants/:tenantId/change-plan
 * Change tenant plan
 */
router.post('/tenants/:tenantId/change-plan', async (req: Request, res: Response) => {
  try {
    const { tenantId } = req.params;
    const { newPlan } = req.body;

    if (!newPlan) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: newPlan'
      });
    }

    const tenant = await tenancyService.changeTenantPlan(tenantId, newPlan);
    res.json({ success: true, tenant });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Tenant Users & Invitations Endpoints
// ============================================================================

/**
 * POST /api/tenancy/tenants/:tenantId/users
 * Add user to tenant
 */
router.post('/tenants/:tenantId/users', async (req: Request, res: Response) => {
  try {
    const { tenantId } = req.params;
    const { userId, role, permissions, invitedBy } = req.body;

    if (!userId || !role || !invitedBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: userId, role, invitedBy'
      });
    }

    const tenantUser = await tenancyService.addUserToTenant({
      tenantId,
      userId,
      role,
      permissions,
      invitedBy
    });

    res.status(201).json({ success: true, tenantUser });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/tenancy/tenants/:tenantId/users
 * List tenant users
 */
router.get('/tenants/:tenantId/users', async (req: Request, res: Response) => {
  try {
    const { tenantId } = req.params;

    const users = await tenancyService.listTenantUsers(tenantId);
    res.json({ success: true, count: users.length, users });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/tenancy/tenants/:tenantId/users/:userId
 * Remove user from tenant
 */
router.delete('/tenants/:tenantId/users/:userId', async (req: Request, res: Response) => {
  try {
    const { tenantId, userId } = req.params;

    await tenancyService.removeUserFromTenant(tenantId, userId);
    res.json({ success: true, message: 'User removed from tenant' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/tenancy/tenants/:tenantId/invitations
 * Create tenant invitation
 */
router.post('/tenants/:tenantId/invitations', async (req: Request, res: Response) => {
  try {
    const { tenantId } = req.params;
    const { email, role, invitedBy } = req.body;

    if (!email || !role || !invitedBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: email, role, invitedBy'
      });
    }

    const invitation = await tenancyService.createTenantInvitation({
      tenantId,
      email,
      role,
      invitedBy
    });

    res.status(201).json({ success: true, invitation });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/tenancy/tenants/:tenantId/invitations
 * List tenant invitations
 */
router.get('/tenants/:tenantId/invitations', async (req: Request, res: Response) => {
  try {
    const { tenantId } = req.params;

    const invitations = await tenancyService.listTenantInvitations(tenantId);
    res.json({ success: true, count: invitations.length, invitations });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Resource Quotas & Usage Endpoints
// ============================================================================

/**
 * POST /api/tenancy/tenants/:tenantId/usage
 * Update tenant usage
 */
router.post('/tenants/:tenantId/usage', async (req: Request, res: Response) => {
  try {
    const { tenantId } = req.params;
    const {
      incrementUsers,
      decrementUsers,
      incrementStorage,
      decrementStorage,
      incrementApiCalls,
      incrementProjects,
      decrementProjects,
      incrementWorkflows,
      decrementWorkflows
    } = req.body;

    const usage = await tenancyService.updateTenantUsage(tenantId, {
      incrementUsers,
      decrementUsers,
      incrementStorage,
      decrementStorage,
      incrementApiCalls,
      incrementProjects,
      decrementProjects,
      incrementWorkflows,
      decrementWorkflows
    });

    res.json({ success: true, usage });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/tenancy/tenants/:tenantId/quota/:resource
 * Check quota for specific resource
 */
router.get('/tenants/:tenantId/quota/:resource', async (req: Request, res: Response) => {
  try {
    const { tenantId, resource } = req.params;

    const quotaCheck = await tenancyService.checkQuota(tenantId, resource as any);
    res.json({ success: true, ...quotaCheck });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Tenant Audit Logging Endpoints
// ============================================================================

/**
 * POST /api/tenancy/tenants/:tenantId/audit-logs
 * Log tenant action
 */
router.post('/tenants/:tenantId/audit-logs', async (req: Request, res: Response) => {
  try {
    const { tenantId } = req.params;
    const { userId, action, resource, resourceId, metadata, ipAddress, userAgent } = req.body;

    if (!userId || !action || !resource) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: userId, action, resource'
      });
    }

    const log = await tenancyService.logTenantAction({
      tenantId,
      userId,
      action,
      resource,
      resourceId,
      metadata,
      ipAddress,
      userAgent
    });

    res.status(201).json({ success: true, log });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/tenancy/tenants/:tenantId/audit-logs
 * Get tenant audit logs
 */
router.get('/tenants/:tenantId/audit-logs', async (req: Request, res: Response) => {
  try {
    const { tenantId } = req.params;
    const { userId, action, resource, startDate, endDate, limit } = req.query;

    const logs = await tenancyService.getTenantAuditLogs({
      tenantId,
      userId: userId as string,
      action: action as string,
      resource: resource as string,
      startDate: startDate as string,
      endDate: endDate as string,
      limit: limit ? parseInt(limit as string) : undefined
    });

    res.json({ success: true, count: logs.length, logs });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Tenant Data Export Endpoints
// ============================================================================

/**
 * POST /api/tenancy/tenants/:tenantId/data-exports
 * Request data export
 */
router.post('/tenants/:tenantId/data-exports', async (req: Request, res: Response) => {
  try {
    const { tenantId } = req.params;
    const { requestedBy, format, includeUsers, includeData, includeSettings } = req.body;

    if (!requestedBy || !format) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: requestedBy, format'
      });
    }

    const dataExport = await tenancyService.requestDataExport({
      tenantId,
      requestedBy,
      format,
      includeUsers: includeUsers !== false,
      includeData: includeData !== false,
      includeSettings: includeSettings !== false
    });

    res.status(201).json({ success: true, dataExport });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/tenancy/tenants/:tenantId/data-exports
 * List data exports
 */
router.get('/tenants/:tenantId/data-exports', async (req: Request, res: Response) => {
  try {
    const { tenantId } = req.params;

    const exports = await tenancyService.listDataExports(tenantId);
    res.json({ success: true, count: exports.length, exports });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Health Check Endpoint
// ============================================================================

/**
 * GET /api/tenancy/health
 * Health check endpoint
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    module: 'tenancy',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      tenantManagement: 'available',
      userManagement: 'available',
      invitations: 'available',
      quotas: 'available',
      auditLogs: 'available',
      dataExport: 'available'
    }
  });
});

export default router;
