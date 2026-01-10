/**
 * LegalFlo API Routes
 * YoBot Command Center - Legal Practice Management
 *
 * Complete REST API for all legal services
 *
 * SECURITY: All routes protected with authentication and authorization
 */

import express, { Request, Response } from 'express';

// Security Middleware
import { verifyToken } from '../../middleware/authMiddleware.js';
import {
  LegalAuthRequest,
  requireStaffRole,
  requireAttorneyRole,
  requireClientOwnership,
  requireMatterAccess,
  requireDocumentAccess,
  requireDualApproval,
  auditLog,
  requirePortalAuth
} from '../../middleware/legalAuthMiddleware.js';
import {
  authRateLimit,
  readRateLimit,
  writeRateLimit,
  expensiveOperationLimit
} from '../../middleware/rateLimitMiddleware.js';

// Import ALL services
import * as clientService from './clientService';
import * as matterService from './matterService';
import * as documentService from './documentService';
import * as deadlineService from './deadlineService';
import * as billingService from './billingService';
import * as trustService from './trustService';
import * as conflictService from './conflictService';
import * as aiDocumentService from './aiDocumentService';
import * as aiResearchService from './aiResearchService';
import * as voiceService from './voiceService';
import { portalAuth, portalData, portalMessaging, portalPayments } from './portalService';

const router = express.Router();

// ============================================================================
// SECURITY CONFIGURATION
// ============================================================================

// Public routes (no authentication required) - Must be defined BEFORE global auth
router.post('/portal/register', authRateLimit, async (req: Request, res: Response) => {
  try {
    const { clientId, email, password, firstName, lastName } = req.body;
    if (!clientId || !email || !password || !firstName || !lastName) {
      return res.status(400).json({
        success: false,
        error: 'clientId, email, password, firstName, and lastName are required',
      });
    }
    const result = await portalAuth.registerUser(clientId, email, password, firstName, lastName);
    result.success
      ? res.status(201).json({ success: true, data: result.data })
      : res.status(400).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/portal/login', authRateLimit, async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'email and password are required' });
    }
    const result = await portalAuth.login({ email, password });
    result.success
      ? res.status(200).json({ success: true, data: result.data })
      : res.status(401).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/health', (req, res) => {
  res.json({
    success: true,
    module: 'LegalFlo',
    status: 'operational',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
  });
});

// ============================================================================
// APPLY GLOBAL AUTHENTICATION
// All routes below this point require authentication
// ============================================================================
router.use(verifyToken);

// ============================================================================
// CLIENT ROUTES
// ============================================================================

// Create client - requires staff role + write rate limiting
router.post('/clients', requireStaffRole, writeRateLimit, async (req: LegalAuthRequest, res: Response) => {
  try {
    const result = await clientService.createClient(req.body);
    result.success
      ? res.status(201).json({ success: true, data: result.data })
      : res.status(400).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// List clients - requires staff role + read rate limiting
router.get('/clients', requireStaffRole, readRateLimit, async (req: LegalAuthRequest, res: Response) => {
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
});

// Search clients - requires staff role
router.get('/clients/search', requireStaffRole, readRateLimit, async (req: LegalAuthRequest, res: Response) => {
  try {
    const query = req.query.q as string;
    if (!query || query.length < 2) return res.json({ success: true, data: [] });
    const result = await clientService.searchClients(query, req.query.limit ? parseInt(req.query.limit as string) : 10);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Get client by ID - requires ownership check
router.get('/clients/:id', requireClientOwnership, readRateLimit, async (req: LegalAuthRequest, res: Response) => {
  try {
    const result = await clientService.getClientById(req.params.id);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(404).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/clients/:id/stats', async (req: Request, res: Response) => {
  try {
    const result = await clientService.getClientStats(req.params.id);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.patch('/clients/:id', async (req: Request, res: Response) => {
  try {
    const result = await clientService.updateClient(req.params.id, req.body);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(400).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.patch('/clients/:id/conflict-status', async (req: Request, res: Response) => {
  try {
    if (!req.body.status) return res.status(400).json({ success: false, error: 'Status is required' });
    const result = await clientService.updateClientConflictStatus(req.params.id, req.body.status);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(400).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Delete client - requires staff role + audit logging
router.delete('/clients/:id', requireStaffRole, auditLog('CLIENT_DELETE'), writeRateLimit, async (req: LegalAuthRequest, res: Response) => {
  try {
    const result = await clientService.deleteClient(req.params.id);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(400).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// MATTER ROUTES
// ============================================================================

router.post('/matters', async (req: Request, res: Response) => {
  try {
    const result = await matterService.createMatter(req.body);
    result.success
      ? res.status(201).json({ success: true, data: result.data })
      : res.status(400).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/matters', async (req: Request, res: Response) => {
  try {
    const result = await matterService.getMatters({
      query: req.query.query as string,
      status: req.query.status as string,
      practiceArea: req.query.practiceArea as any,
      clientId: req.query.clientId as string,
      attorneyId: req.query.attorneyId as string,
      limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
      offset: req.query.offset as string,
    });
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/matters/:id', async (req: Request, res: Response) => {
  try {
    const result = await matterService.getMatterById(req.params.id);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(404).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/matters/:id/stats', async (req: Request, res: Response) => {
  try {
    const result = await matterService.getMatterStats(req.params.id);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/clients/:clientId/matters', async (req: Request, res: Response) => {
  try {
    const result = await matterService.getMattersByClient(req.params.clientId);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.patch('/matters/:id', async (req: Request, res: Response) => {
  try {
    const result = await matterService.updateMatter(req.params.id, req.body);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(400).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.patch('/matters/:id/status', async (req: Request, res: Response) => {
  try {
    if (!req.body.status) return res.status(400).json({ success: false, error: 'Status is required' });
    const result = await matterService.updateMatterStatus(req.params.id, req.body.status);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(400).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/matters/:id/close', async (req: Request, res: Response) => {
  try {
    const { closeDate, status } = req.body;
    if (!closeDate || !status)
      return res.status(400).json({ success: false, error: 'closeDate and status are required' });
    const result = await matterService.closeMatter(req.params.id, closeDate, status);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(400).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// DOCUMENT ROUTES
// ============================================================================

router.post('/documents', async (req: Request, res: Response) => {
  try {
    const result = await documentService.createDocument(req.body);
    result.success
      ? res.status(201).json({ success: true, data: result.data })
      : res.status(400).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/documents/:id', async (req: Request, res: Response) => {
  try {
    const result = await documentService.getDocumentById(req.params.id);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(404).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/matters/:matterId/documents', async (req: Request, res: Response) => {
  try {
    const result = await documentService.getDocumentsByMatter(req.params.matterId);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.patch('/documents/:id', async (req: Request, res: Response) => {
  try {
    const result = await documentService.updateDocument(req.params.id, req.body);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(400).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.delete('/documents/:id', async (req: Request, res: Response) => {
  try {
    const result = await documentService.deleteDocument(req.params.id);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(400).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/documents/:id/versions', async (req: Request, res: Response) => {
  try {
    const result = await documentService.getDocumentVersionHistory(req.params.id);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/documents/:id/ai-summary', async (req: Request, res: Response) => {
  try {
    const result = await documentService.generateAISummary(req.params.id);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// DEADLINE ROUTES
// ============================================================================

router.post('/deadlines', async (req: Request, res: Response) => {
  try {
    const result = await deadlineService.createDeadline(req.body);
    result.success
      ? res.status(201).json({ success: true, data: result.data })
      : res.status(400).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/deadlines/:id', async (req: Request, res: Response) => {
  try {
    const result = await deadlineService.getDeadlineById(req.params.id);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(404).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/matters/:matterId/deadlines', async (req: Request, res: Response) => {
  try {
    const result = await deadlineService.getDeadlinesByMatter(req.params.matterId);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/deadlines/upcoming/:days', async (req: Request, res: Response) => {
  try {
    const days = parseInt(req.params.days) || 30;
    const result = await deadlineService.getUpcomingDeadlines(days, req.query.attorneyId as string);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/deadlines/overdue', async (req: Request, res: Response) => {
  try {
    const result = await deadlineService.getOverdueDeadlines(req.query.attorneyId as string);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.patch('/deadlines/:id', async (req: Request, res: Response) => {
  try {
    const result = await deadlineService.updateDeadline(req.params.id, req.body);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(400).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/deadlines/:id/complete', async (req: Request, res: Response) => {
  try {
    const result = await deadlineService.completeDeadline(req.params.id);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(400).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/deadlines/:id/extend', async (req: Request, res: Response) => {
  try {
    const { newDueDate, reason } = req.body;
    if (!newDueDate || !reason)
      return res.status(400).json({ success: false, error: 'newDueDate and reason are required' });
    const result = await deadlineService.extendDeadline(req.params.id, newDueDate, reason);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(400).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/deadlines/calculate-from-rule', async (req: Request, res: Response) => {
  try {
    const { matterId, ruleId, triggerDate } = req.body;
    if (!matterId || !ruleId || !triggerDate)
      return res.status(400).json({ success: false, error: 'matterId, ruleId, and triggerDate are required' });
    const result = await deadlineService.calculateDeadlineFromRule(matterId, ruleId, triggerDate);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(400).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// TIME ENTRY & BILLING ROUTES
// ============================================================================

router.post('/time-entries', async (req: Request, res: Response) => {
  try {
    const result = await billingService.createTimeEntry(req.body);
    result.success
      ? res.status(201).json({ success: true, data: result.data })
      : res.status(400).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/time-entries/:id', async (req: Request, res: Response) => {
  try {
    const result = await billingService.getTimeEntryById(req.params.id);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(404).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/matters/:matterId/time-entries', async (req: Request, res: Response) => {
  try {
    const unbilledOnly = req.query.unbilledOnly === 'true';
    const result = await billingService.getTimeEntriesByMatter(req.params.matterId, unbilledOnly);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/attorneys/:attorneyId/time-entries', async (req: Request, res: Response) => {
  try {
    const result = await billingService.getTimeEntriesByAttorney(
      req.params.attorneyId,
      req.query.fromDate as string,
      req.query.toDate as string
    );
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.patch('/time-entries/:id', async (req: Request, res: Response) => {
  try {
    const result = await billingService.updateTimeEntry(req.params.id, req.body);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(400).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.delete('/time-entries/:id', async (req: Request, res: Response) => {
  try {
    const result = await billingService.deleteTimeEntry(req.params.id);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(400).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/unbilled-time', async (req: Request, res: Response) => {
  try {
    const result = await billingService.getUnbilledTime(req.query.matterId as string, req.query.clientId as string);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// INVOICE ROUTES
// ============================================================================

router.post('/invoices', async (req: Request, res: Response) => {
  try {
    const result = await billingService.generateInvoice(req.body);
    result.success
      ? res.status(201).json({ success: true, data: result.data })
      : res.status(400).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/invoices/:id', async (req: Request, res: Response) => {
  try {
    const result = await billingService.getInvoiceById(req.params.id);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(404).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/clients/:clientId/invoices', async (req: Request, res: Response) => {
  try {
    const result = await billingService.getInvoicesByClient(req.params.clientId, req.query.status as any);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.patch('/invoices/:id/status', async (req: Request, res: Response) => {
  try {
    if (!req.body.status) return res.status(400).json({ success: false, error: 'Status is required' });
    const result = await billingService.updateInvoiceStatus(req.params.id, req.body.status);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(400).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/payments', async (req: Request, res: Response) => {
  try {
    const result = await billingService.recordPayment(req.body);
    result.success
      ? res.status(201).json({ success: true, data: result.data })
      : res.status(400).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/accounts-receivable', async (req: Request, res: Response) => {
  try {
    const result = await billingService.getOutstandingAR(req.query.clientId as string);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// TRUST ACCOUNT ROUTES
// ============================================================================

// Trust deposit - requires attorney role + audit logging + rate limiting
router.post('/trust/deposit', requireAttorneyRole, auditLog('TRUST_DEPOSIT'), writeRateLimit, async (req: LegalAuthRequest, res: Response) => {
  try {
    const result = await trustService.createTrustDeposit(req.body);
    result.success
      ? res.status(201).json({ success: true, data: result.data })
      : res.status(400).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Trust withdrawal - requires attorney role + dual approval for amounts >= $5,000 + audit
router.post('/trust/withdrawal', requireAttorneyRole, requireDualApproval(5000), auditLog('TRUST_WITHDRAWAL'), writeRateLimit, async (req: LegalAuthRequest, res: Response) => {
  try {
    const result = await trustService.createTrustWithdrawal(req.body);
    result.success
      ? res.status(201).json({ success: true, data: result.data })
      : res.status(400).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/trust/balance/:clientId', async (req: Request, res: Response) => {
  try {
    const result = await trustService.getClientTrustBalance(req.params.clientId);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/trust/history/:clientId', async (req: Request, res: Response) => {
  try {
    const result = await trustService.getTrustTransactionHistory(
      req.params.clientId,
      req.query.matterId as string,
      req.query.fromDate as string,
      req.query.toDate as string
    );
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// Trust to operating transfer - CRITICAL: requires attorney + dual approval + comprehensive audit
router.post('/trust/transfer-to-operating', requireAttorneyRole, requireDualApproval(1000), auditLog('TRUST_TRANSFER_TO_OPERATING'), writeRateLimit, async (req: LegalAuthRequest, res: Response) => {
  try {
    const { clientId, amount, invoiceId, description, authorizedById } = req.body;
    if (!clientId || !amount || !invoiceId || !description || !authorizedById) {
      return res
        .status(400)
        .json({ success: false, error: 'clientId, amount, invoiceId, description, and authorizedById are required' });
    }
    const result = await trustService.transferFromTrustToOperating(
      clientId,
      amount,
      invoiceId,
      description,
      authorizedById
    );
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(400).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/trust/validate-balance', async (req: Request, res: Response) => {
  try {
    const { clientId, amount } = req.body;
    if (!clientId || !amount)
      return res.status(400).json({ success: false, error: 'clientId and amount are required' });
    const result = await trustService.validateTrustBalance(clientId, amount);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(400).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/trust/report/:clientId', async (req: Request, res: Response) => {
  try {
    const { fromDate, toDate } = req.query;
    if (!fromDate || !toDate)
      return res.status(400).json({ success: false, error: 'fromDate and toDate query params are required' });
    const result = await trustService.generateTrustReport(req.params.clientId, fromDate as string, toDate as string);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/trust/reconcile/:month/:year', async (req: Request, res: Response) => {
  try {
    const result = await trustService.threeWayReconciliation(req.params.month, parseInt(req.params.year));
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// CONFLICT CHECKING ROUTES
// ============================================================================

router.post('/conflicts/check', async (req: Request, res: Response) => {
  try {
    const result = await conflictService.runConflictCheck(req.body);
    result.success
      ? res.status(201).json({ success: true, data: result.data })
      : res.status(400).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/conflicts/:id/link-client', async (req: Request, res: Response) => {
  try {
    const { clientId } = req.body;
    if (!clientId) return res.status(400).json({ success: false, error: 'clientId is required' });
    const result = await conflictService.linkConflictCheckToClient(req.params.id, clientId);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(400).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/conflicts/:id/waiver', async (req: Request, res: Response) => {
  try {
    const result = await conflictService.recordConflictWaiver({
      conflictCheckId: req.params.id,
      ...req.body,
    });
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(400).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/conflicts/:id/clear', async (req: Request, res: Response) => {
  try {
    const { clearanceReason, clearedById } = req.body;
    if (!clearanceReason || !clearedById) {
      return res.status(400).json({ success: false, error: 'clearanceReason and clearedById are required' });
    }
    const result = await conflictService.clearConflict(req.params.id, clearanceReason, clearedById);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(400).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/conflicts/pending', async (req: Request, res: Response) => {
  try {
    const result = await conflictService.getPendingConflictReviews();
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/clients/:clientId/conflicts', async (req: Request, res: Response) => {
  try {
    const result = await conflictService.getClientConflictHistory(req.params.clientId);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// AI DOCUMENT ANALYSIS ROUTES
// ============================================================================

router.post('/ai/analyze-document', async (req: Request, res: Response) => {
  try {
    const { documentId, documentContent } = req.body;
    if (!documentId || !documentContent) {
      return res.status(400).json({ success: false, error: 'documentId and documentContent are required' });
    }
    const result = await aiDocumentService.analyzeDocument(documentId, documentContent);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/ai/extract-clauses', async (req: Request, res: Response) => {
  try {
    const { documentId, documentContent } = req.body;
    if (!documentId || !documentContent) {
      return res.status(400).json({ success: false, error: 'documentId and documentContent are required' });
    }
    const result = await aiDocumentService.extractContractClauses(documentId, documentContent);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/ai/compare-documents', async (req: Request, res: Response) => {
  try {
    const { document1Id, document1Content, document2Id, document2Content } = req.body;
    if (!document1Id || !document1Content || !document2Id || !document2Content) {
      return res.status(400).json({
        success: false,
        error: 'document1Id, document1Content, document2Id, and document2Content are required',
      });
    }
    const result = await aiDocumentService.compareDocuments(
      document1Id,
      document1Content,
      document2Id,
      document2Content
    );
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/ai/client-summary', async (req: Request, res: Response) => {
  try {
    const { documentId, documentContent } = req.body;
    if (!documentId || !documentContent) {
      return res.status(400).json({ success: false, error: 'documentId and documentContent are required' });
    }
    const result = await aiDocumentService.generateClientSummary(documentId, documentContent);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/ai/batch-analyze', async (req: Request, res: Response) => {
  try {
    const { documentIds, documentContents } = req.body;
    if (!documentIds || !documentContents || !Array.isArray(documentIds)) {
      return res
        .status(400)
        .json({ success: false, error: 'documentIds (array) and documentContents (object) are required' });
    }
    const result = await aiDocumentService.batchAnalyzeDocuments(documentIds, documentContents);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// AI LEGAL RESEARCH ROUTES
// ============================================================================

router.post('/ai/research', async (req: Request, res: Response) => {
  try {
    const result = await aiResearchService.conductResearch(req.body);
    result.success
      ? res.status(201).json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/ai/research/:researchId/memo', async (req: Request, res: Response) => {
  try {
    const { matterId, query, cases } = req.body;
    if (!matterId || !query || !cases) {
      return res.status(400).json({ success: false, error: 'matterId, query, and cases are required' });
    }
    const result = await aiResearchService.generateLegalMemo(req.params.researchId, matterId, query, cases);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/ai/research/save-session', async (req: Request, res: Response) => {
  try {
    const { matterId, query, jurisdiction, practiceArea } = req.body;
    if (!matterId || !query) {
      return res.status(400).json({ success: false, error: 'matterId and query are required' });
    }
    const result = await aiResearchService.saveResearchSession(matterId, query, jurisdiction, practiceArea);
    result.success
      ? res.status(201).json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/matters/:matterId/research', async (req: Request, res: Response) => {
  try {
    const result = await aiResearchService.getResearchHistory(req.params.matterId);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/ai/research/:researchId', async (req: Request, res: Response) => {
  try {
    const result = await aiResearchService.getSavedResearch(req.params.researchId);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(404).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// VOICE & SMS ROUTES
// ============================================================================

router.post('/voice/call', async (req: Request, res: Response) => {
  try {
    const result = await voiceService.initiateCall(req.body);
    result.success
      ? res.status(201).json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.get('/voice/twiml', (req: Request, res: Response) => {
  const twiml = voiceService.generateCallTwiML();
  res.type('text/xml');
  res.send(twiml);
});

router.post('/voice/transcribe', async (req: Request, res: Response) => {
  try {
    const result = await voiceService.transcribeAudio(req.body);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/voice/summary', async (req: Request, res: Response) => {
  try {
    const { transcription, matterId } = req.body;
    if (!transcription || !matterId) {
      return res.status(400).json({ success: false, error: 'transcription and matterId are required' });
    }
    const result = await voiceService.generateCallSummary(transcription, matterId);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

router.post('/sms/send', async (req: Request, res: Response) => {
  try {
    const { to, message, matterId } = req.body;
    if (!to || !message) {
      return res.status(400).json({ success: false, error: 'to and message are required' });
    }
    const result = await voiceService.sendSMS(to, message, matterId);
    result.success
      ? res.json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// CLIENT PORTAL ROUTES
// ============================================================================

/**
 * POST /portal/register
 * Register new client portal user
 */
router.post('/portal/register', async (req: Request, res: Response) => {
  try {
    const { clientId, email, password, firstName, lastName } = req.body;
    if (!clientId || !email || !password || !firstName || !lastName) {
      return res.status(400).json({
        success: false,
        error: 'clientId, email, password, firstName, and lastName are required',
      });
    }
    const result = await portalAuth.registerUser(clientId, email, password, firstName, lastName);
    result.success
      ? res.status(201).json({ success: true, data: result.data })
      : res.status(400).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /portal/login
 * Authenticate portal user and get JWT token
 */
router.post('/portal/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'email and password are required' });
    }
    const result = await portalAuth.login({ email, password });
    result.success
      ? res.status(200).json({ success: true, data: result.data })
      : res.status(401).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /portal/refresh-token
 * Refresh JWT token
 */
router.post('/portal/refresh-token', async (req: Request, res: Response) => {
  try {
    const { token } = req.body;
    if (!token) {
      return res.status(400).json({ success: false, error: 'token is required' });
    }
    const result = portalAuth.refreshToken(token);
    result.success
      ? res.status(200).json({ success: true, data: result.data })
      : res.status(401).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /portal/reset-password
 * Reset password with reset token
 */
router.post('/portal/reset-password', async (req: Request, res: Response) => {
  try {
    const { email, newPassword, resetToken } = req.body;
    if (!email || !newPassword || !resetToken) {
      return res.status(400).json({ success: false, error: 'email, newPassword, and resetToken are required' });
    }
    const result = await portalAuth.resetPassword(email, newPassword, resetToken);
    result.success
      ? res.status(200).json({ success: true, message: 'Password reset successfully' })
      : res.status(400).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /portal/dashboard/:clientId
 * Get client portal dashboard data
 */
router.get('/portal/dashboard/:clientId', async (req: Request, res: Response) => {
  try {
    const result = await portalData.getPortalDashboard(req.params.clientId);
    result.success
      ? res.status(200).json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /portal/matters/:clientId
 * Get client matters (portal view)
 */
router.get('/portal/matters/:clientId', async (req: Request, res: Response) => {
  try {
    const result = await portalData.getClientMatters(req.params.clientId);
    result.success
      ? res.status(200).json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /portal/documents/:clientId
 * Get client documents (portal view)
 */
router.get('/portal/documents/:clientId', async (req: Request, res: Response) => {
  try {
    const matterId = req.query.matterId as string | undefined;
    const result = await portalData.getClientDocuments(req.params.clientId, matterId);
    result.success
      ? res.status(200).json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /portal/invoices/:clientId
 * Get client invoices (portal view)
 */
router.get('/portal/invoices/:clientId', async (req: Request, res: Response) => {
  try {
    const result = await portalData.getClientInvoices(req.params.clientId);
    result.success
      ? res.status(200).json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /portal/events/:clientId
 * Get upcoming events for client
 */
router.get('/portal/events/:clientId', async (req: Request, res: Response) => {
  try {
    const days = req.query.days ? parseInt(req.query.days as string) : 30;
    const result = await portalData.getUpcomingEvents(req.params.clientId, days);
    result.success
      ? res.status(200).json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /portal/notifications/:clientId
 * Get portal notifications
 */
router.get('/portal/notifications/:clientId', async (req: Request, res: Response) => {
  try {
    const unreadOnly = req.query.unreadOnly === 'true';
    const result = await portalData.getPortalNotifications(req.params.clientId, unreadOnly);
    result.success
      ? res.status(200).json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /portal/notifications/:id/read
 * Mark notification as read
 */
router.post('/portal/notifications/:id/read', async (req: Request, res: Response) => {
  try {
    const result = await portalData.markNotificationRead(req.params.id);
    result.success
      ? res.status(200).json({ success: true, message: 'Notification marked as read' })
      : res.status(400).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /portal/messages
 * Send message to attorney
 */
router.post('/portal/messages', async (req: Request, res: Response) => {
  try {
    const { clientId, matterId, subject, message } = req.body;
    if (!clientId || !matterId || !subject || !message) {
      return res.status(400).json({
        success: false,
        error: 'clientId, matterId, subject, and message are required',
      });
    }
    const result = await portalMessaging.sendMessageToAttorney(clientId, matterId, subject, message);
    result.success
      ? res.status(201).json({ success: true, data: result.data })
      : res.status(400).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /portal/messages/:clientId
 * Get message thread
 */
router.get('/portal/messages/:clientId', async (req: Request, res: Response) => {
  try {
    const matterId = req.query.matterId as string | undefined;
    const result = await portalMessaging.getMessageThread(req.params.clientId, matterId);
    result.success
      ? res.status(200).json({ success: true, data: result.data })
      : res.status(500).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /portal/payments
 * Process online payment via portal
 */
router.post('/portal/payments', async (req: Request, res: Response) => {
  try {
    const { clientId, invoiceId, amount, paymentMethod } = req.body;
    if (!clientId || !invoiceId || !amount || !paymentMethod) {
      return res.status(400).json({
        success: false,
        error: 'clientId, invoiceId, amount, and paymentMethod are required',
      });
    }
    const result = await portalPayments.processPortalPayment(clientId, invoiceId, amount, paymentMethod);
    result.success
      ? res.status(201).json({ success: true, data: result.data })
      : res.status(400).json({ success: false, error: result.error });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// HEALTH & INFO
// ============================================================================

router.get('/health', (req, res) => {
  res.json({
    success: true,
    module: 'LegalFlo',
    status: 'operational',
    version: '1.0.0',
    services: [
      'clients',
      'matters',
      'documents',
      'deadlines',
      'billing',
      'trust',
      'conflicts',
      'ai-analysis',
      'ai-research',
      'voice',
      'portal',
    ],
    timestamp: new Date().toISOString(),
  });
});

export default router;
