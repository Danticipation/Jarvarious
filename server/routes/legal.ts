/**
 * LegalFlow API Routes
 * Legal practice management endpoints
 */

import type { Express, Request, Response } from 'express';
import { Router } from 'express';
import { db } from '../db.js';
import { validate } from '../middleware/validationMiddleware.js';
import { authenticateJWT, requireRole } from '../middleware/authMiddleware.js';
import {
  createClientSchema,
  updateClientSchema,
  createMatterSchema,
  updateMatterSchema,
  createTimeEntrySchema,
  createInvoiceSchema,
  createTrustTransactionSchema,
} from '../schemas/legalSchemas.js';

// Import controllers
import * as authController from '../controllers/legal/authController.js';
import * as clientsController from '../controllers/legal/clientsController.js';
import * as mattersController from '../controllers/legal/mattersController.js';
import * as timeEntriesController from '../controllers/legal/timeEntriesController.js';
import * as invoicesController from '../controllers/legal/invoicesController.js';
import * as trustController from '../controllers/legal/trustController.js';
import * as documentsController from '../controllers/legal/documentsController.js';
import * as calendarController from '../controllers/legal/calendarController.js';
import * as reportsController from '../controllers/legal/reportsController.js';
import * as dashboardController from '../controllers/legal/dashboardController.js';

const router = Router();

// ============================================================================
// AUTHENTICATION ROUTES (Public)
// ============================================================================

router.post('/auth/register', validate(createClientSchema, 'body'), authController.register);
router.post('/auth/login', authController.login);
router.post('/auth/logout', authenticateJWT, authController.logout);
router.post('/auth/refresh', authController.refreshToken);
router.post('/auth/forgot-password', authController.forgotPassword);
router.post('/auth/reset-password', authController.resetPassword);
router.post('/auth/verify-email', authController.verifyEmail);

// ============================================================================
// DASHBOARD (Protected)
// ============================================================================

router.get('/dashboard/stats', authenticateJWT, dashboardController.getDashboardStats);
router.get('/dashboard/activity', authenticateJWT, dashboardController.getRecentActivity);
router.get('/dashboard/deadlines', authenticateJWT, dashboardController.getUpcomingDeadlines);

// ============================================================================
// CLIENTS (Protected)
// ============================================================================

router.get('/clients', authenticateJWT, clientsController.getClients);
router.get('/clients/:id', authenticateJWT, clientsController.getClientById);
router.post('/clients', authenticateJWT, validate(createClientSchema, 'body'), clientsController.createClient);
router.put('/clients/:id', authenticateJWT, validate(updateClientSchema, 'body'), clientsController.updateClient);
router.delete('/clients/:id', authenticateJWT, requireRole(['attorney', 'admin']), clientsController.deleteClient);

// Client conflict checking
router.post('/clients/conflict-check', authenticateJWT, clientsController.conflictCheck);

// Client portal
router.post('/clients/:id/portal/enable', authenticateJWT, requireRole(['attorney', 'admin']), clientsController.enablePortal);
router.post('/clients/:id/portal/disable', authenticateJWT, requireRole(['attorney', 'admin']), clientsController.disablePortal);

// ============================================================================
// MATTERS (Protected)
// ============================================================================

router.get('/matters', authenticateJWT, mattersController.getMatters);
router.get('/matters/:id', authenticateJWT, mattersController.getMatterById);
router.post('/matters', authenticateJWT, validate(createMatterSchema, 'body'), mattersController.createMatter);
router.put('/matters/:id', authenticateJWT, validate(updateMatterSchema, 'body'), mattersController.updateMatter);
router.delete('/matters/:id', authenticateJWT, requireRole(['attorney', 'admin']), mattersController.deleteMatter);

// Matter status workflow
router.put('/matters/:id/status', authenticateJWT, mattersController.updateMatterStatus);

// Matter team
router.post('/matters/:id/team', authenticateJWT, mattersController.addTeamMember);
router.delete('/matters/:id/team/:userId', authenticateJWT, mattersController.removeTeamMember);

// ============================================================================
// TIME ENTRIES (Protected)
// ============================================================================

router.get('/time-entries', authenticateJWT, timeEntriesController.getTimeEntries);
router.get('/time-entries/:id', authenticateJWT, timeEntriesController.getTimeEntryById);
router.post('/time-entries', authenticateJWT, validate(createTimeEntrySchema, 'body'), timeEntriesController.createTimeEntry);
router.put('/time-entries/:id', authenticateJWT, timeEntriesController.updateTimeEntry);
router.delete('/time-entries/:id', authenticateJWT, timeEntriesController.deleteTimeEntry);

// Timer operations
router.post('/time-entries/timer/start', authenticateJWT, timeEntriesController.startTimer);
router.post('/time-entries/timer/stop', authenticateJWT, timeEntriesController.stopTimer);
router.get('/time-entries/timer/current', authenticateJWT, timeEntriesController.getCurrentTimer);

// Unbilled time
router.get('/time-entries/unbilled', authenticateJWT, timeEntriesController.getUnbilledTime);
router.post('/time-entries/bulk-invoice', authenticateJWT, timeEntriesController.bulkCreateInvoice);

// ============================================================================
// INVOICES & BILLING (Protected)
// ============================================================================

router.get('/invoices', authenticateJWT, invoicesController.getInvoices);
router.get('/invoices/:id', authenticateJWT, invoicesController.getInvoiceById);
router.post('/invoices', authenticateJWT, validate(createInvoiceSchema, 'body'), invoicesController.createInvoice);
router.put('/invoices/:id', authenticateJWT, invoicesController.updateInvoice);
router.delete('/invoices/:id', authenticateJWT, requireRole(['attorney', 'admin']), invoicesController.deleteInvoice);

// Invoice workflow
router.post('/invoices/:id/send', authenticateJWT, invoicesController.sendInvoice);
router.post('/invoices/:id/mark-paid', authenticateJWT, invoicesController.markAsPaid);
router.post('/invoices/:id/void', authenticateJWT, requireRole(['attorney', 'admin']), invoicesController.voidInvoice);

// Invoice PDF generation
router.get('/invoices/:id/pdf', authenticateJWT, invoicesController.generatePDF);

// Payments
router.post('/invoices/:id/payments', authenticateJWT, invoicesController.recordPayment);
router.get('/payments', authenticateJWT, invoicesController.getPayments);

// ============================================================================
// TRUST ACCOUNTING (Protected)
// ============================================================================

router.get('/trust/accounts', authenticateJWT, trustController.getTrustAccounts);
router.get('/trust/accounts/:id', authenticateJWT, trustController.getTrustAccountById);
router.get('/trust/accounts/:id/transactions', authenticateJWT, trustController.getTransactions);

router.post('/trust/transactions', authenticateJWT, validate(createTrustTransactionSchema, 'body'), trustController.createTransaction);

// Reconciliation
router.get('/trust/reconciliation', authenticateJWT, requireRole(['attorney', 'admin']), trustController.getReconciliationStatus);
router.post('/trust/reconciliation/three-way', authenticateJWT, requireRole(['attorney', 'admin']), trustController.performThreeWayReconciliation);

// Compliance reports
router.get('/trust/reports/iolta', authenticateJWT, requireRole(['attorney', 'admin']), trustController.generateIOLTAReport);
router.get('/trust/audit-log', authenticateJWT, requireRole(['attorney', 'admin']), trustController.getAuditLog);

// ============================================================================
// DOCUMENTS (Protected)
// ============================================================================

router.get('/documents', authenticateJWT, documentsController.getDocuments);
router.get('/documents/:id', authenticateJWT, documentsController.getDocumentById);
router.post('/documents/upload', authenticateJWT, documentsController.uploadDocument); // Uses multer middleware
router.delete('/documents/:id', authenticateJWT, documentsController.deleteDocument);

// Document operations
router.get('/documents/:id/download', authenticateJWT, documentsController.downloadDocument);
router.get('/documents/:id/preview', authenticateJWT, documentsController.previewDocument);
router.get('/documents/:id/versions', authenticateJWT, documentsController.getVersionHistory);

// E-Signature
router.post('/documents/:id/esignature/send', authenticateJWT, documentsController.sendForESignature);
router.get('/documents/:id/esignature/status', authenticateJWT, documentsController.getESignatureStatus);

// AI Document Generation
router.post('/documents/ai-generate', authenticateJWT, documentsController.aiGenerateDocument);

// Templates
router.get('/documents/templates', authenticateJWT, documentsController.getTemplates);
router.post('/documents/from-template', authenticateJWT, documentsController.createFromTemplate);

// ============================================================================
// CALENDAR & EVENTS (Protected)
// ============================================================================

router.get('/calendar/events', authenticateJWT, calendarController.getEvents);
router.get('/calendar/events/:id', authenticateJWT, calendarController.getEventById);
router.post('/calendar/events', authenticateJWT, calendarController.createEvent);
router.put('/calendar/events/:id', authenticateJWT, calendarController.updateEvent);
router.delete('/calendar/events/:id', authenticateJWT, calendarController.deleteEvent);

// Calendar sync
router.post('/calendar/sync/google/connect', authenticateJWT, calendarController.connectGoogle);
router.post('/calendar/sync/google/disconnect', authenticateJWT, calendarController.disconnectGoogle);
router.post('/calendar/sync/outlook/connect', authenticateJWT, calendarController.connectOutlook);
router.post('/calendar/sync/outlook/disconnect', authenticateJWT, calendarController.disconnectOutlook);

// Deadlines
router.get('/deadlines', authenticateJWT, calendarController.getDeadlines);
router.post('/deadlines', authenticateJWT, calendarController.createDeadline);
router.put('/deadlines/:id/complete', authenticateJWT, calendarController.markDeadlineComplete);

// ============================================================================
// REPORTS & ANALYTICS (Protected)
// ============================================================================

router.get('/reports/financial', authenticateJWT, reportsController.getFinancialReport);
router.get('/reports/productivity', authenticateJWT, reportsController.getProductivityReport);
router.get('/reports/ar-aging', authenticateJWT, reportsController.getARAgingReport);
router.get('/reports/time-summary', authenticateJWT, reportsController.getTimeSummaryReport);
router.get('/reports/matter-profitability', authenticateJWT, reportsController.getMatterProfitabilityReport);

// Custom reports
router.post('/reports/custom', authenticateJWT, reportsController.generateCustomReport);
router.post('/reports/export', authenticateJWT, reportsController.exportReport);

// ============================================================================
// COMMUNICATIONS (Protected)
// ============================================================================

router.get('/communications', authenticateJWT, (req: Request, res: Response) => {
  res.json({ success: true, data: [], message: 'Communications endpoint (coming soon)' });
});

router.post('/communications/email/send', authenticateJWT, (req: Request, res: Response) => {
  res.json({ success: true, message: 'Email sent (mock)' });
});

router.post('/communications/sms/send', authenticateJWT, (req: Request, res: Response) => {
  res.json({ success: true, message: 'SMS sent (mock)' });
});

// ============================================================================
// SETTINGS & ADMIN (Protected - Admin only)
// ============================================================================

router.get('/settings/firm', authenticateJWT, (req: Request, res: Response) => {
  res.json({ success: true, data: { name: 'Sample Firm', email: 'contact@firm.com' } });
});

router.put('/settings/firm', authenticateJWT, requireRole(['admin']), (req: Request, res: Response) => {
  res.json({ success: true, message: 'Firm settings updated' });
});

router.get('/settings/users', authenticateJWT, requireRole(['admin']), (req: Request, res: Response) => {
  res.json({ success: true, data: [] });
});

router.post('/settings/users', authenticateJWT, requireRole(['admin']), (req: Request, res: Response) => {
  res.json({ success: true, message: 'User created' });
});

// ============================================================================
// INTEGRATIONS (Protected - Admin only)
// ============================================================================

router.get('/integrations', authenticateJWT, (req: Request, res: Response) => {
  res.json({
    success: true,
    data: [
      { name: 'stripe', status: 'pending', type: 'payment' },
      { name: 'docusign', status: 'pending', type: 'esignature' },
      { name: 'quickbooks', status: 'pending', type: 'accounting' },
    ],
  });
});

router.post('/integrations/:name/connect', authenticateJWT, requireRole(['admin']), (req: Request, res: Response) => {
  const { name } = req.params;
  res.json({ success: true, message: `${name} integration connected (mock)` });
});

router.delete('/integrations/:name', authenticateJWT, requireRole(['admin']), (req: Request, res: Response) => {
  const { name } = req.params;
  res.json({ success: true, message: `${name} integration disconnected` });
});

// ============================================================================
// HEALTH CHECK (Public)
// ============================================================================

router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    service: 'LegalFlow API',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    status: 'operational',
  });
});

// ============================================================================
// EXPORT ROUTER
// ============================================================================

export default router;
