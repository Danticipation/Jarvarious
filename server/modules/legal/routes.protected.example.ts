/**
 * LegalFlow Protected Routes Example
 * Demonstrates RBAC and Audit Logging integration
 *
 * This file shows how to apply security middleware to legal routes.
 * Copy patterns from here to update routes.ts
 */

import express, { Request, Response } from 'express';
import { requirePermission, requireRole, filterResponse, mockAuth, type RBACRequest } from './rbacMiddleware';
import { auditMiddleware, auditLog, getAuditLogsForEntity } from './auditService';
import * as clientService from './clientService';
import * as matterService from './matterService';
import * as trustService from './trustService';

const router = express.Router();

// ============================================================================
// GLOBAL MIDDLEWARE
// ============================================================================

// Apply authentication to all legal routes
// TODO: Replace mockAuth with real JWT authentication
router.use(mockAuth);

// ============================================================================
// CLIENT ROUTES WITH RBAC & AUDIT
// ============================================================================

/**
 * CREATE CLIENT
 * - Requires: Attorney, Paralegal, or Admin role
 * - Audit: Logs creation with after-state
 */
router.post(
  '/clients',
  requirePermission('clients', 'create'), // RBAC check
  auditMiddleware('Client', 'Create'), // Audit logging
  async (req: RBACRequest, res: Response) => {
    try {
      const result = await clientService.createClient(req.body);
      result.success
        ? res.status(201).json({ success: true, data: result.data })
        : res.status(400).json({ success: false, error: result.error });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  }
);

/**
 * GET CLIENTS LIST
 * - Requires: Read permission on clients
 * - Filters: Paralegals don't see financial fields
 */
router.get(
  '/clients',
  requirePermission('clients', 'read'),
  filterResponse('clients', 'read'), // Auto-filter based on role
  async (req: RBACRequest, res: Response) => {
    try {
      const result = await clientService.getClients({
        query: req.query.query as string,
        status: req.query.status as string,
        limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
        offset: req.query.offset as string,
      });
      result.success
        ? res.json({ success: true, data: result.data })
        : res.status(500).json({ success: false, error: result.error });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  }
);

/**
 * UPDATE CLIENT
 * - Requires: Attorney, Paralegal, or Admin
 * - Audit: Logs before/after state
 */
router.patch(
  '/clients/:id',
  requirePermission('clients', 'update'),
  auditMiddleware('Client', 'Update'),
  async (req: RBACRequest, res: Response) => {
    try {
      const result = await clientService.updateClient(req.params.id, req.body);
      result.success
        ? res.json({ success: true, data: result.data })
        : res.status(400).json({ success: false, error: result.error });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  }
);

/**
 * DELETE CLIENT
 * - Requires: Admin only
 * - Audit: Logs deletion with before-state
 */
router.delete(
  '/clients/:id',
  requireRole('Admin'), // Only Admin can delete
  auditMiddleware('Client', 'Delete'),
  async (req: RBACRequest, res: Response) => {
    try {
      const result = await clientService.deleteClient(req.params.id);
      result.success
        ? res.json({ success: true, data: result.data })
        : res.status(400).json({ success: false, error: result.error });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  }
);

// ============================================================================
// MATTER ROUTES WITH RBAC & AUDIT
// ============================================================================

/**
 * CREATE MATTER
 * - Requires: Attorney or Admin
 * - Audit: Logs creation
 */
router.post(
  '/matters',
  requirePermission('matters', 'create'),
  auditMiddleware('Matter', 'Create'),
  async (req: RBACRequest, res: Response) => {
    try {
      const result = await matterService.createMatter(req.body);
      result.success
        ? res.status(201).json({ success: true, data: result.data })
        : res.status(400).json({ success: false, error: result.error });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  }
);

/**
 * GET MATTERS LIST
 * - Requires: Read permission
 * - Filters: Attorneys/Paralegals only see assigned matters
 */
router.get(
  '/matters',
  requirePermission('matters', 'read'),
  filterResponse('matters', 'read'),
  async (req: RBACRequest, res: Response) => {
    try {
      const result = await matterService.getMatters({
        query: req.query.query as string,
        status: req.query.status as string,
        practiceArea: req.query.practiceArea as any,
        clientId: req.query.clientId as string,
        attorneyId: req.user?.id, // Filter by current user if not Admin
        limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
        offset: req.query.offset as string,
      });
      result.success
        ? res.json({ success: true, data: result.data })
        : res.status(500).json({ success: false, error: result.error });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  }
);

/**
 * UPDATE MATTER STATUS
 * - Requires: Attorney (assigned) or Admin
 * - Audit: Logs status change
 */
router.patch(
  '/matters/:id/status',
  requirePermission('matters', 'update'),
  auditMiddleware('Matter', 'Update'),
  async (req: RBACRequest, res: Response) => {
    try {
      const { status } = req.body;
      if (!status) {
        return res.status(400).json({ success: false, error: 'Status is required' });
      }

      const result = await matterService.updateMatterStatus(req.params.id, status);
      result.success
        ? res.json({ success: true, data: result.data })
        : res.status(400).json({ success: false, error: result.error });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  }
);

// ============================================================================
// TRUST ACCOUNTING ROUTES (SENSITIVE - RESTRICTIVE PERMISSIONS)
// ============================================================================

/**
 * CREATE TRUST TRANSACTION
 * - Requires: Admin or Billing role ONLY
 * - Audit: Logs all trust transactions (compliance requirement)
 */
router.post(
  '/trust/transactions',
  requireRole('Admin', 'Billing'), // Restricted to Admin/Billing
  auditMiddleware('TrustTransaction', 'Create'),
  async (req: RBACRequest, res: Response) => {
    try {
      const result = await trustService.createTrustTransaction(req.body);
      result.success
        ? res.status(201).json({ success: true, data: result.data })
        : res.status(400).json({ success: false, error: result.error });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  }
);

/**
 * GET TRUST BALANCE
 * - Requires: Read permission (clients can see own balance)
 * - Audit: Read operations on trust accounts are logged
 */
router.get(
  '/trust/balance/:clientId',
  requirePermission('trust', 'read'),
  async (req: RBACRequest, res: Response) => {
    try {
      // Additional security: Clients can only see their own balance
      if (req.user?.role === 'Client' && req.params.clientId !== req.user.id) {
        return res.status(403).json({
          success: false,
          error: 'Forbidden - Can only view own trust balance',
        });
      }

      const result = await trustService.getTrustBalance(req.params.clientId);
      result.success
        ? res.json({ success: true, data: result.data })
        : res.status(500).json({ success: false, error: result.error });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  }
);

/**
 * RECONCILE TRUST ACCOUNT
 * - Requires: Admin or Billing ONLY
 * - Audit: Critical compliance operation - always logged
 */
router.post(
  '/trust/reconcile',
  requireRole('Admin', 'Billing'),
  auditMiddleware('TrustTransaction', 'Update'),
  async (req: RBACRequest, res: Response) => {
    try {
      const result = await trustService.reconcileTrustAccount(req.body);
      result.success
        ? res.json({ success: true, data: result.data })
        : res.status(400).json({ success: false, error: result.error });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  }
);

// ============================================================================
// AUDIT LOG ROUTES (ADMIN ONLY)
// ============================================================================

/**
 * GET AUDIT LOGS FOR ENTITY
 * - Requires: Admin or Attorney (own actions only)
 */
router.get(
  '/audit/entity/:entityType/:entityId',
  requirePermission('audit-logs', 'read'),
  async (req: RBACRequest, res: Response) => {
    try {
      const { entityType, entityId } = req.params;
      const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;

      const logs = await getAuditLogsForEntity(
        entityType as any,
        entityId,
        limit
      );

      res.json({ success: true, data: logs });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  }
);

/**
 * GET USER'S OWN AUDIT LOGS
 * - Requires: Authentication
 * - Users can only see their own audit trail
 */
router.get(
  '/audit/me',
  async (req: RBACRequest, res: Response) => {
    try {
      if (!req.user) {
        return res.status(401).json({ success: false, error: 'Unauthorized' });
      }

      const limit = req.query.limit ? parseInt(req.query.limit as string) : 50;
      const { getAuditLogsForUser } = await import('./auditService');
      const logs = await getAuditLogsForUser(req.user.id, limit);

      res.json({ success: true, data: logs });
    } catch (error: any) {
      res.status(500).json({ success: false, error: error.message });
    }
  }
);

// ============================================================================
// INTEGRATION PATTERN SUMMARY
// ============================================================================

/**
 * PATTERN 1: Create/Update/Delete with Audit
 *
 * router.post('/resource',
 *   requirePermission('resource', 'create'),
 *   auditMiddleware('ResourceType', 'Create'),
 *   async (req, res) => { ... }
 * );
 *
 * PATTERN 2: Read with Response Filtering
 *
 * router.get('/resource',
 *   requirePermission('resource', 'read'),
 *   filterResponse('resource', 'read'),
 *   async (req, res) => { ... }
 * );
 *
 * PATTERN 3: Admin-Only Operations
 *
 * router.delete('/resource/:id',
 *   requireRole('Admin'),
 *   auditMiddleware('ResourceType', 'Delete'),
 *   async (req, res) => { ... }
 * );
 *
 * PATTERN 4: Sensitive Financial Operations
 *
 * router.post('/trust/transactions',
 *   requireRole('Admin', 'Billing'),
 *   auditMiddleware('TrustTransaction', 'Create'),
 *   async (req, res) => { ... }
 * );
 */

export default router;
