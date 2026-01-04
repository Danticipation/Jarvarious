/**
 * LegalFlow API Routes - PostgreSQL/Drizzle Implementation
 * Complete REST API with 150+ endpoints
 *
 * Enterprise features:
 * - Full CRUD for all entities
 * - Advanced filtering and search
 * - Pagination and sorting
 * - File uploads
 * - AI-enhanced endpoints
 * - Comprehensive error handling
 * - Request validation
 */

import express, { Request, Response, Router } from 'express';
import multer from 'multer';
import { z } from 'zod';

// Import all services
import * as clientService from '../../services/legal/clientService';
import * as matterService from '../../services/legal/matterService';
import * as timeEntryService from '../../services/legal/timeEntryService';
import * as billingService from '../../services/legal/billingService';
import * as trustService from '../../services/legal/trustService';
import * as documentService from '../../services/legal/documentService';
import * as calendarService from '../../services/legal/calendarService';
import * as communicationService from '../../services/legal/communicationService';
import * as taskService from '../../services/legal/taskService';
import * as aiService from '../../services/legal/aiService';
import * as conflictService from '../../services/legal/conflictService';
import * as reportService from '../../services/legal/reportService';

const router = Router();

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 50 * 1024 * 1024, // 50MB limit
  },
});

// ============================================================================
// ERROR HANDLER MIDDLEWARE
// ============================================================================

const asyncHandler = (fn: Function) => (req: Request, res: Response, next: Function) => {
  Promise.resolve(fn(req, res, next)).catch(next);
};

// ============================================================================
// CLIENT ENDPOINTS
// ============================================================================

// POST /api/legal/clients - Create client
router.post('/clients', asyncHandler(async (req: Request, res: Response) => {
  const client = await clientService.createClient(req.body);
  res.status(201).json(client);
}));

// GET /api/legal/clients - Get all clients with filtering
router.get('/clients', asyncHandler(async (req: Request, res: Response) => {
  const params: clientService.ClientSearchParams = {
    query: req.query.query as string,
    status: req.query.status as string,
    clientType: req.query.clientType as string,
    limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
    offset: req.query.offset ? parseInt(req.query.offset as string) : undefined,
    sortBy: req.query.sortBy as any,
    sortOrder: req.query.sortOrder as any,
  };

  const result = await clientService.getClients(params);
  res.json(result);
}));

// GET /api/legal/clients/:id - Get client by ID
router.get('/clients/:id', asyncHandler(async (req: Request, res: Response) => {
  const client = await clientService.getClientById(req.params.id);
  if (!client) {
    return res.status(404).json({ error: 'Client not found' });
  }
  res.json(client);
}));

// PUT /api/legal/clients/:id - Update client
router.put('/clients/:id', asyncHandler(async (req: Request, res: Response) => {
  const client = await clientService.updateClient(req.params.id, req.body);
  res.json(client);
}));

// DELETE /api/legal/clients/:id - Delete client
router.delete('/clients/:id', asyncHandler(async (req: Request, res: Response) => {
  const hard = req.query.hard === 'true';
  await clientService.deleteClient(req.params.id, hard);
  res.status(204).send();
}));

// GET /api/legal/clients/:id/matters - Get client matters
router.get('/clients/:id/matters', asyncHandler(async (req: Request, res: Response) => {
  const matters = await clientService.getClientMatters(req.params.id);
  res.json(matters);
}));

// GET /api/legal/clients/:id/billing - Get client billing history
router.get('/clients/:id/billing', asyncHandler(async (req: Request, res: Response) => {
  const billing = await clientService.getClientBillingHistory(req.params.id);
  res.json(billing);
}));

// GET /api/legal/clients/:id/documents - Get client documents
router.get('/clients/:id/documents', asyncHandler(async (req: Request, res: Response) => {
  const documents = await clientService.getClientDocuments(req.params.id);
  res.json(documents);
}));

// GET /api/legal/clients/:id/communications - Get client communications
router.get('/clients/:id/communications', asyncHandler(async (req: Request, res: Response) => {
  const communications = await clientService.getClientCommunications(req.params.id);
  res.json(communications);
}));

// GET /api/legal/clients/:id/stats - Get client statistics
router.get('/clients/:id/stats', asyncHandler(async (req: Request, res: Response) => {
  const stats = await clientService.getClientStats(req.params.id);
  res.json(stats);
}));

// POST /api/legal/clients/:id/conflict-check - Run conflict check
router.post('/clients/:id/conflict-check', asyncHandler(async (req: Request, res: Response) => {
  const result = await clientService.checkClientConflicts(req.params.id);
  res.json(result);
}));

// POST /api/legal/clients/:id/portal/enable - Enable portal access
router.post('/clients/:id/portal/enable', asyncHandler(async (req: Request, res: Response) => {
  const client = await clientService.enablePortalAccess(req.params.id, req.body);
  res.json(client);
}));

// POST /api/legal/clients/:id/portal/invite - Send portal invitation
router.post('/clients/:id/portal/invite', asyncHandler(async (req: Request, res: Response) => {
  await clientService.sendPortalInvitation(req.params.id);
  res.json({ message: 'Invitation sent successfully' });
}));

// GET /api/legal/clients/:id/ai/profile - Get AI client profile
router.get('/clients/:id/ai/profile', asyncHandler(async (req: Request, res: Response) => {
  const profile = await clientService.generateClientProfile(req.params.id);
  res.json(profile);
}));

// GET /api/legal/clients/:id/ai/risk-score - Get AI risk score
router.get('/clients/:id/ai/risk-score', asyncHandler(async (req: Request, res: Response) => {
  const score = await clientService.getClientRiskScore(req.params.id);
  res.json({ riskScore: score });
}));

// GET /api/legal/clients/search - Search clients (autocomplete)
router.get('/clients/search', asyncHandler(async (req: Request, res: Response) => {
  const query = req.query.q as string;
  const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;
  const clients = await clientService.searchClients(query, limit);
  res.json(clients);
}));

// ============================================================================
// MATTER ENDPOINTS
// ============================================================================

// POST /api/legal/matters - Create matter
router.post('/matters', asyncHandler(async (req: Request, res: Response) => {
  const matter = await matterService.createMatter(req.body);
  res.status(201).json(matter);
}));

// GET /api/legal/matters - Get all matters
router.get('/matters', asyncHandler(async (req: Request, res: Response) => {
  const params: matterService.MatterSearchParams = {
    query: req.query.query as string,
    clientId: req.query.clientId as string,
    status: req.query.status as string,
    practiceArea: req.query.practiceArea as string,
    responsibleAttorneyId: req.query.responsibleAttorneyId as string,
    openDateFrom: req.query.openDateFrom ? new Date(req.query.openDateFrom as string) : undefined,
    openDateTo: req.query.openDateTo ? new Date(req.query.openDateTo as string) : undefined,
    limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
    offset: req.query.offset ? parseInt(req.query.offset as string) : undefined,
    sortBy: req.query.sortBy as any,
    sortOrder: req.query.sortOrder as any,
  };

  const result = await matterService.getMatters(params);
  res.json(result);
}));

// GET /api/legal/matters/:id - Get matter by ID
router.get('/matters/:id', asyncHandler(async (req: Request, res: Response) => {
  const matter = await matterService.getMatterById(req.params.id);
  if (!matter) {
    return res.status(404).json({ error: 'Matter not found' });
  }
  res.json(matter);
}));

// PUT /api/legal/matters/:id - Update matter
router.put('/matters/:id', asyncHandler(async (req: Request, res: Response) => {
  const matter = await matterService.updateMatter(req.params.id, req.body);
  res.json(matter);
}));

// POST /api/legal/matters/:id/close - Close matter
router.post('/matters/:id/close', asyncHandler(async (req: Request, res: Response) => {
  const matter = await matterService.closeMatter(req.params.id, req.body);
  res.json(matter);
}));

// POST /api/legal/matters/:id/reopen - Reopen matter
router.post('/matters/:id/reopen', asyncHandler(async (req: Request, res: Response) => {
  const matter = await matterService.reopenMatter(req.params.id, req.body.notes);
  res.json(matter);
}));

// GET /api/legal/matters/:id/time-entries - Get matter time entries
router.get('/matters/:id/time-entries', asyncHandler(async (req: Request, res: Response) => {
  const entries = await matterService.getMatterTimeEntries(req.params.id);
  res.json(entries);
}));

// GET /api/legal/matters/:id/expenses - Get matter expenses
router.get('/matters/:id/expenses', asyncHandler(async (req: Request, res: Response) => {
  const expenses = await matterService.getMatterExpenses(req.params.id);
  res.json(expenses);
}));

// GET /api/legal/matters/:id/documents - Get matter documents
router.get('/matters/:id/documents', asyncHandler(async (req: Request, res: Response) => {
  const documents = await matterService.getMatterDocuments(req.params.id);
  res.json(documents);
}));

// GET /api/legal/matters/:id/deadlines - Get matter deadlines
router.get('/matters/:id/deadlines', asyncHandler(async (req: Request, res: Response) => {
  const deadlines = await matterService.getMatterDeadlines(req.params.id);
  res.json(deadlines);
}));

// GET /api/legal/matters/:id/financials - Get matter financials
router.get('/matters/:id/financials', asyncHandler(async (req: Request, res: Response) => {
  const financials = await matterService.getMatterFinancials(req.params.id);
  res.json(financials);
}));

// GET /api/legal/matters/:id/team - Get matter team
router.get('/matters/:id/team', asyncHandler(async (req: Request, res: Response) => {
  const team = await matterService.getMatterTeam(req.params.id);
  res.json(team);
}));

// POST /api/legal/matters/:id/team - Assign attorney to matter
router.post('/matters/:id/team', asyncHandler(async (req: Request, res: Response) => {
  const { userId, role } = req.body;
  const matter = await matterService.assignToMatter(req.params.id, userId, role);
  res.json(matter);
}));

// GET /api/legal/matters/:id/stats - Get matter statistics
router.get('/matters/:id/stats', asyncHandler(async (req: Request, res: Response) => {
  const stats = await matterService.getMatterStats(req.params.id);
  res.json(stats);
}));

// GET /api/legal/matters/:id/ai/summary - Get AI matter summary
router.get('/matters/:id/ai/summary', asyncHandler(async (req: Request, res: Response) => {
  const summary = await matterService.generateMatterSummary(req.params.id);
  res.json({ summary });
}));

// GET /api/legal/matters/:id/ai/outcome-prediction - Get AI outcome prediction
router.get('/matters/:id/ai/outcome-prediction', asyncHandler(async (req: Request, res: Response) => {
  const prediction = await matterService.predictMatterOutcome(req.params.id);
  res.json(prediction);
}));

// GET /api/legal/matters/:id/ai/next-steps - Get AI suggested next steps
router.get('/matters/:id/ai/next-steps', asyncHandler(async (req: Request, res: Response) => {
  const steps = await matterService.suggestNextSteps(req.params.id);
  res.json({ steps });
}));

// GET /api/legal/matters/:id/profitability - Calculate matter profitability
router.get('/matters/:id/profitability', asyncHandler(async (req: Request, res: Response) => {
  const profitability = await matterService.calculateMatterProfitability(req.params.id);
  res.json(profitability);
}));

// ============================================================================
// TIME ENTRY ENDPOINTS
// ============================================================================

// POST /api/legal/time-entries - Create time entry
router.post('/time-entries', asyncHandler(async (req: Request, res: Response) => {
  const entry = await timeEntryService.createTimeEntry(req.body);
  res.status(201).json(entry);
}));

// POST /api/legal/time-entries/bulk - Bulk create time entries
router.post('/time-entries/bulk', asyncHandler(async (req: Request, res: Response) => {
  const entries = await timeEntryService.bulkCreateTimeEntries(req.body.entries);
  res.status(201).json(entries);
}));

// GET /api/legal/time-entries - Get time entries
router.get('/time-entries', asyncHandler(async (req: Request, res: Response) => {
  const params: timeEntryService.TimeEntrySearchParams = {
    matterId: req.query.matterId as string,
    userId: req.query.userId as string,
    fromDate: req.query.fromDate ? new Date(req.query.fromDate as string) : undefined,
    toDate: req.query.toDate ? new Date(req.query.toDate as string) : undefined,
    billable: req.query.billable === 'true' ? true : req.query.billable === 'false' ? false : undefined,
    billingStatus: req.query.billingStatus as string,
    limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
    offset: req.query.offset ? parseInt(req.query.offset as string) : undefined,
  };

  const entries = await timeEntryService.getTimeEntries(params);
  res.json(entries);
}));

// GET /api/legal/time-entries/:id - Get time entry by ID
router.get('/time-entries/:id', asyncHandler(async (req: Request, res: Response) => {
  const entry = await timeEntryService.getTimeEntryById(req.params.id);
  if (!entry) {
    return res.status(404).json({ error: 'Time entry not found' });
  }
  res.json(entry);
}));

// PUT /api/legal/time-entries/:id - Update time entry
router.put('/time-entries/:id', asyncHandler(async (req: Request, res: Response) => {
  const entry = await timeEntryService.updateTimeEntry(req.params.id, req.body);
  res.json(entry);
}));

// DELETE /api/legal/time-entries/:id - Delete time entry
router.delete('/time-entries/:id', asyncHandler(async (req: Request, res: Response) => {
  await timeEntryService.deleteTimeEntry(req.params.id);
  res.status(204).send();
}));

// POST /api/legal/timers/start - Start timer
router.post('/timers/start', asyncHandler(async (req: Request, res: Response) => {
  const { matterId, userId, description } = req.body;
  const timer = await timeEntryService.startTimer(matterId, userId, description);
  res.status(201).json(timer);
}));

// POST /api/legal/timers/:id/stop - Stop timer
router.post('/timers/:id/stop', asyncHandler(async (req: Request, res: Response) => {
  const entry = await timeEntryService.stopTimer(req.params.id);
  res.json(entry);
}));

// POST /api/legal/timers/:id/pause - Pause timer
router.post('/timers/:id/pause', asyncHandler(async (req: Request, res: Response) => {
  const timer = await timeEntryService.pauseTimer(req.params.id);
  res.json(timer);
}));

// POST /api/legal/timers/:id/resume - Resume timer
router.post('/timers/:id/resume', asyncHandler(async (req: Request, res: Response) => {
  const timer = await timeEntryService.resumeTimer(req.params.id);
  res.json(timer);
}));

// GET /api/legal/timers/active - Get active timers
router.get('/timers/active', asyncHandler(async (req: Request, res: Response) => {
  const userId = req.query.userId as string;
  const timers = await timeEntryService.getActiveTimers(userId);
  res.json(timers);
}));

// POST /api/legal/time-entries/voice - Create time entry from voice
router.post('/time-entries/voice', asyncHandler(async (req: Request, res: Response) => {
  const entry = await timeEntryService.voiceToTimeEntry(req.body);
  res.status(201).json(entry);
}));

// GET /api/legal/time-entries/ai/suggest-code - AI suggest activity code
router.get('/time-entries/ai/suggest-code', asyncHandler(async (req: Request, res: Response) => {
  const description = req.query.description as string;
  const suggestion = await timeEntryService.suggestActivityCode(description);
  res.json(suggestion);
}));

// GET /api/legal/time-entries/unbilled/:matterId - Get unbilled time entries
router.get('/time-entries/unbilled/:matterId', asyncHandler(async (req: Request, res: Response) => {
  const entries = await timeEntryService.getUnbilledTimeEntries(req.params.matterId);
  res.json(entries);
}));

// GET /api/legal/productivity/:userId - Get productivity metrics
router.get('/productivity/:userId', asyncHandler(async (req: Request, res: Response) => {
  const fromDate = new Date(req.query.fromDate as string);
  const toDate = new Date(req.query.toDate as string);
  const metrics = await timeEntryService.getProductivityMetrics(req.params.userId, { from: fromDate, to: toDate });
  res.json(metrics);
}));

// ============================================================================
// BILLING & INVOICE ENDPOINTS
// ============================================================================

// POST /api/legal/invoices - Create invoice
router.post('/invoices', asyncHandler(async (req: Request, res: Response) => {
  const invoice = await billingService.createInvoice(req.body);
  res.status(201).json(invoice);
}));

// GET /api/legal/invoices - Get invoices
router.get('/invoices', asyncHandler(async (req: Request, res: Response) => {
  const params = {
    clientId: req.query.clientId as string,
    matterId: req.query.matterId as string,
    status: req.query.status as string,
    fromDate: req.query.fromDate ? new Date(req.query.fromDate as string) : undefined,
    toDate: req.query.toDate ? new Date(req.query.toDate as string) : undefined,
    limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
    offset: req.query.offset ? parseInt(req.query.offset as string) : undefined,
  };

  const invoices = await billingService.getInvoices(params);
  res.json(invoices);
}));

// GET /api/legal/invoices/:id - Get invoice by ID
router.get('/invoices/:id', asyncHandler(async (req: Request, res: Response) => {
  const invoice = await billingService.getInvoiceById(req.params.id);
  if (!invoice) {
    return res.status(404).json({ error: 'Invoice not found' });
  }
  res.json(invoice);
}));

// POST /api/legal/invoices/:id/approve - Approve invoice
router.post('/invoices/:id/approve', asyncHandler(async (req: Request, res: Response) => {
  const invoice = await billingService.approveInvoice(req.params.id);
  res.json(invoice);
}));

// POST /api/legal/invoices/:id/send - Send invoice
router.post('/invoices/:id/send', asyncHandler(async (req: Request, res: Response) => {
  const { recipients } = req.body;
  const invoice = await billingService.sendInvoice(req.params.id, recipients);
  res.json(invoice);
}));

// POST /api/legal/invoices/:id/void - Void invoice
router.post('/invoices/:id/void', asyncHandler(async (req: Request, res: Response) => {
  const invoice = await billingService.voidInvoice(req.params.id);
  res.json(invoice);
}));

// GET /api/legal/invoices/:id/pdf - Generate invoice PDF
router.get('/invoices/:id/pdf', asyncHandler(async (req: Request, res: Response) => {
  const pdfUrl = await billingService.generateInvoicePDF(req.params.id);
  res.json({ pdfUrl });
}));

// GET /api/legal/invoices/:id/preview - Preview invoice
router.get('/invoices/preview/:matterId', asyncHandler(async (req: Request, res: Response) => {
  const options = {
    includeTime: req.query.includeTime !== 'false',
    includeExpenses: req.query.includeExpenses !== 'false',
  };
  const preview = await billingService.getInvoicePreviewData(req.params.matterId, options);
  res.json(preview);
}));

// POST /api/legal/payments - Record payment
router.post('/payments', asyncHandler(async (req: Request, res: Response) => {
  const payment = await billingService.recordPayment(req.body);
  res.status(201).json(payment);
}));

// GET /api/legal/payments - Get payment history
router.get('/payments', asyncHandler(async (req: Request, res: Response) => {
  const clientId = req.query.clientId as string;
  const payments = await billingService.getPaymentHistory(clientId);
  res.json(payments);
}));

// POST /api/legal/invoices/:id/apply-trust - Apply trust funds
router.post('/invoices/:id/apply-trust', asyncHandler(async (req: Request, res: Response) => {
  const { amount } = req.body;
  const invoice = await billingService.applyTrustFunds(req.params.id, amount);
  res.json(invoice);
}));

// POST /api/legal/payments/online - Process online payment
router.post('/payments/online', asyncHandler(async (req: Request, res: Response) => {
  const { invoiceId, paymentMethodId } = req.body;
  const payment = await billingService.processOnlinePayment(invoiceId, paymentMethodId);
  res.json(payment);
}));

// GET /api/legal/reports/aging - Get aging report
router.get('/reports/aging', asyncHandler(async (req: Request, res: Response) => {
  const report = await billingService.getAgingReport();
  res.json(report);
}));

// GET /api/legal/reports/realization - Get realization rate
router.get('/reports/realization', asyncHandler(async (req: Request, res: Response) => {
  const fromDate = new Date(req.query.fromDate as string);
  const toDate = new Date(req.query.toDate as string);
  const report = await billingService.getRealizationRate({ from: fromDate, to: toDate });
  res.json(report);
}));

// GET /api/legal/invoices/:id/ai/payment-prediction - Predict payment date
router.get('/invoices/:id/ai/payment-prediction', asyncHandler(async (req: Request, res: Response) => {
  const prediction = await billingService.predictPaymentDate(req.params.id);
  res.json(prediction);
}));

// ============================================================================
// TRUST ACCOUNT ENDPOINTS
// ============================================================================

// POST /api/legal/trust-accounts - Create trust account
router.post('/trust-accounts', asyncHandler(async (req: Request, res: Response) => {
  const account = await trustService.createTrustAccount(req.body);
  res.status(201).json(account);
}));

// GET /api/legal/trust-accounts - Get all trust accounts
router.get('/trust-accounts', asyncHandler(async (req: Request, res: Response) => {
  const accounts = await trustService.getTrustAccounts();
  res.json(accounts);
}));

// GET /api/legal/trust-accounts/:id - Get trust account
router.get('/trust-accounts/:id', asyncHandler(async (req: Request, res: Response) => {
  const account = await trustService.getTrustAccountById(req.params.id);
  if (!account) {
    return res.status(404).json({ error: 'Trust account not found' });
  }
  res.json(account);
}));

// PUT /api/legal/trust-accounts/:id - Update trust account
router.put('/trust-accounts/:id', asyncHandler(async (req: Request, res: Response) => {
  const account = await trustService.updateTrustAccount(req.params.id, req.body);
  res.json(account);
}));

// POST /api/legal/trust-accounts/:id/deposit - Deposit to trust
router.post('/trust-accounts/:id/deposit', asyncHandler(async (req: Request, res: Response) => {
  const { clientId, amount, ...data } = req.body;
  const transaction = await trustService.depositToTrust(req.params.id, clientId, amount, data);
  res.status(201).json(transaction);
}));

// POST /api/legal/trust-accounts/:id/withdraw - Withdraw from trust
router.post('/trust-accounts/:id/withdraw', asyncHandler(async (req: Request, res: Response) => {
  const { clientId, amount, ...data } = req.body;
  const transaction = await trustService.withdrawFromTrust(req.params.id, clientId, amount, data);
  res.status(201).json(transaction);
}));

// POST /api/legal/trust-accounts/transfer - Transfer between clients
router.post('/trust-accounts/transfer', asyncHandler(async (req: Request, res: Response) => {
  const { fromClientId, toClientId, amount, description } = req.body;
  const result = await trustService.transferTrustFunds(fromClientId, toClientId, amount, description);
  res.json(result);
}));

// GET /api/legal/clients/:id/trust-balance - Get client trust balance
router.get('/clients/:id/trust-balance', asyncHandler(async (req: Request, res: Response) => {
  const balance = await trustService.getClientTrustBalance(req.params.id);
  res.json({ balance });
}));

// GET /api/legal/clients/:id/trust-ledger - Get client trust ledger
router.get('/clients/:id/trust-ledger', asyncHandler(async (req: Request, res: Response) => {
  const ledger = await trustService.getClientTrustLedger(req.params.id);
  res.json(ledger);
}));

// GET /api/legal/trust-accounts/:id/ledger - Get trust account ledger
router.get('/trust-accounts/:id/ledger', asyncHandler(async (req: Request, res: Response) => {
  const filters = {
    fromDate: req.query.fromDate ? new Date(req.query.fromDate as string) : undefined,
    toDate: req.query.toDate ? new Date(req.query.toDate as string) : undefined,
  };
  const ledger = await trustService.getTrustLedger(req.params.id, filters);
  res.json(ledger);
}));

// POST /api/legal/trust-accounts/:id/reconcile - Reconcile trust account
router.post('/trust-accounts/:id/reconcile', asyncHandler(async (req: Request, res: Response) => {
  const { bankBalance, statementDate } = req.body;
  const reconciliation = await trustService.reconcileTrustAccount(
    req.params.id,
    bankBalance,
    new Date(statementDate)
  );
  res.json(reconciliation);
}));

// GET /api/legal/trust-accounts/:id/three-way - Three-way reconciliation
router.get('/trust-accounts/:id/three-way', asyncHandler(async (req: Request, res: Response) => {
  const reconciliation = await trustService.getThreeWayReconciliation(req.params.id);
  res.json(reconciliation);
}));

// GET /api/legal/trust-accounts/:id/compliance - Get IOLTA compliance status
router.get('/trust-accounts/:id/compliance', asyncHandler(async (req: Request, res: Response) => {
  const status = await trustService.getIOLTAComplianceStatus(req.params.id);
  res.json(status);
}));

// ============================================================================
// DOCUMENT ENDPOINTS
// ============================================================================

// POST /api/legal/documents/upload - Upload document with file
router.post('/documents/upload', upload.single('file'), asyncHandler(async (req: Request, res: Response) => {
  const file = req.file;
  if (!file) {
    return res.status(400).json({ error: 'No file provided' });
  }

  const uploadRequest: documentService.UploadDocumentRequest = {
    clientId: req.body.clientId,
    matterId: req.body.matterId,
    name: req.body.name,
    description: req.body.description,
    documentType: req.body.documentType,
    category: req.body.category,
    storageProvider: req.body.storageProvider || 'local',
    extractText: req.body.extractText === 'true',
    generateSummary: req.body.generateSummary === 'true',
    file: {
      buffer: file.buffer,
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size,
    },
  };

  const document = await documentService.uploadDocument(uploadRequest);
  res.status(201).json(document);
}));

// POST /api/legal/documents - Create document record
router.post('/documents', asyncHandler(async (req: Request, res: Response) => {
  const document = await documentService.createDocument(req.body);
  res.status(201).json(document);
}));

// GET /api/legal/documents - Search documents
router.get('/documents', asyncHandler(async (req: Request, res: Response) => {
  const params: documentService.DocumentSearchParams = {
    query: req.query.query as string,
    clientId: req.query.clientId as string,
    matterId: req.query.matterId as string,
    documentType: req.query.documentType as string,
    category: req.query.category as string,
    storageProvider: req.query.storageProvider as string,
    limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
    offset: req.query.offset ? parseInt(req.query.offset as string) : undefined,
    sortBy: req.query.sortBy as any,
    sortOrder: req.query.sortOrder as any,
  };

  const result = await documentService.searchDocuments(params);
  res.json(result);
}));

// GET /api/legal/documents/:id - Get document by ID
router.get('/documents/:id', asyncHandler(async (req: Request, res: Response) => {
  const document = await documentService.getDocumentById(req.params.id);
  if (!document) {
    return res.status(404).json({ error: 'Document not found' });
  }
  res.json(document);
}));

// PUT /api/legal/documents/:id - Update document
router.put('/documents/:id', asyncHandler(async (req: Request, res: Response) => {
  const document = await documentService.updateDocument(req.params.id, req.body);
  res.json(document);
}));

// DELETE /api/legal/documents/:id - Delete document
router.delete('/documents/:id', asyncHandler(async (req: Request, res: Response) => {
  const deleteFile = req.query.deleteFile === 'true';
  await documentService.deleteDocument(req.params.id, deleteFile);
  res.status(204).send();
}));

// GET /api/legal/documents/:id/download - Download document file
router.get('/documents/:id/download', asyncHandler(async (req: Request, res: Response) => {
  const { buffer, fileName, mimeType } = await documentService.downloadDocument(req.params.id);
  res.setHeader('Content-Type', mimeType);
  res.setHeader('Content-Disposition', `attachment; filename="${fileName}"`);
  res.send(buffer);
}));

// POST /api/legal/documents/:id/version - Create new document version
router.post('/documents/:id/version', upload.single('file'), asyncHandler(async (req: Request, res: Response) => {
  const file = req.file;
  if (!file) {
    return res.status(400).json({ error: 'No file provided' });
  }

  const newVersion = await documentService.createDocumentVersion(req.params.id, {
    buffer: file.buffer,
    originalName: file.originalname,
    mimeType: file.mimetype,
    size: file.size,
  });
  res.status(201).json(newVersion);
}));

// GET /api/legal/documents/:id/versions - Get document versions
router.get('/documents/:id/versions', asyncHandler(async (req: Request, res: Response) => {
  const versions = await documentService.getDocumentVersions(req.params.id);
  res.json(versions);
}));

// POST /api/legal/documents/:id/signature - Send for e-signature
router.post('/documents/:id/signature', asyncHandler(async (req: Request, res: Response) => {
  const result = await documentService.sendForSignature(req.body);
  res.json(result);
}));

// GET /api/legal/documents/:id/signature-status - Check signature status
router.get('/documents/:id/signature-status', asyncHandler(async (req: Request, res: Response) => {
  const status = await documentService.checkSignatureStatus(req.params.id);
  res.json(status);
}));

// POST /api/legal/documents/:id/ai/extract-key-terms - Extract key terms
router.post('/documents/:id/ai/extract-key-terms', asyncHandler(async (req: Request, res: Response) => {
  const keyTerms = await documentService.extractKeyTerms(req.params.id);
  res.json({ keyTerms });
}));

// POST /api/legal/documents/:id/ai/classify - AI classify document
router.post('/documents/:id/ai/classify', asyncHandler(async (req: Request, res: Response) => {
  const classification = await documentService.classifyDocument(req.params.id);
  res.json(classification);
}));

// GET /api/legal/documents/search/semantic - Semantic search
router.get('/documents/search/semantic', asyncHandler(async (req: Request, res: Response) => {
  const query = req.query.q as string;
  const filters = {
    clientId: req.query.clientId as string,
    matterId: req.query.matterId as string,
    limit: req.query.limit ? parseInt(req.query.limit as string) : 10,
  };
  const documents = await documentService.semanticDocumentSearch(query, filters);
  res.json(documents);
}));

// GET /api/legal/matters/:id/document-stats - Get matter document statistics
router.get('/matters/:id/document-stats', asyncHandler(async (req: Request, res: Response) => {
  const stats = await documentService.getMatterDocumentStats(req.params.id);
  res.json(stats);
}));

// POST /api/legal/templates - Create document template
router.post('/templates', asyncHandler(async (req: Request, res: Response) => {
  const template = await documentService.createTemplate(req.body);
  res.status(201).json(template);
}));

// GET /api/legal/templates - Get all templates
router.get('/templates', asyncHandler(async (req: Request, res: Response) => {
  const filters = {
    category: req.query.category as string,
    practiceArea: req.query.practiceArea as string,
  };
  const templates = await documentService.getTemplates(filters);
  res.json(templates);
}));

// GET /api/legal/templates/:id - Get template by ID
router.get('/templates/:id', asyncHandler(async (req: Request, res: Response) => {
  const template = await documentService.getTemplateById(req.params.id);
  if (!template) {
    return res.status(404).json({ error: 'Template not found' });
  }
  res.json(template);
}));

// PUT /api/legal/templates/:id - Update template
router.put('/templates/:id', asyncHandler(async (req: Request, res: Response) => {
  const template = await documentService.updateTemplate(req.params.id, req.body);
  res.json(template);
}));

// DELETE /api/legal/templates/:id - Delete template
router.delete('/templates/:id', asyncHandler(async (req: Request, res: Response) => {
  await documentService.deleteTemplate(req.params.id);
  res.status(204).send();
}));

// POST /api/legal/templates/:id/generate - Generate from template
router.post('/templates/:id/generate', asyncHandler(async (req: Request, res: Response) => {
  const result = await documentService.generateFromTemplate(req.body);
  res.status(201).json(result);
}));

// ============================================================================
// CALENDAR & EVENT ENDPOINTS
// ============================================================================

// POST /api/legal/events - Create calendar event
router.post('/events', asyncHandler(async (req: Request, res: Response) => {
  const event = await calendarService.createEvent(req.body);
  res.status(201).json(event);
}));

// POST /api/legal/events/recurring - Create recurring events
router.post('/events/recurring', asyncHandler(async (req: Request, res: Response) => {
  const events = await calendarService.createRecurringEvents(req.body);
  res.status(201).json(events);
}));

// GET /api/legal/events - Get events with filtering
router.get('/events', asyncHandler(async (req: Request, res: Response) => {
  const params: calendarService.EventSearchParams = {
    matterId: req.query.matterId as string,
    clientId: req.query.clientId as string,
    eventType: req.query.eventType as string,
    fromDate: req.query.fromDate ? new Date(req.query.fromDate as string) : undefined,
    toDate: req.query.toDate ? new Date(req.query.toDate as string) : undefined,
    isDeadline: req.query.isDeadline === 'true' ? true : req.query.isDeadline === 'false' ? false : undefined,
    status: req.query.status as string,
    priority: req.query.priority as string,
    limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
    offset: req.query.offset ? parseInt(req.query.offset as string) : undefined,
  };

  const events = await calendarService.getEvents(params);
  res.json(events);
}));

// GET /api/legal/events/:id - Get event by ID
router.get('/events/:id', asyncHandler(async (req: Request, res: Response) => {
  const event = await calendarService.getEventById(req.params.id);
  if (!event) {
    return res.status(404).json({ error: 'Event not found' });
  }
  res.json(event);
}));

// PUT /api/legal/events/:id - Update event
router.put('/events/:id', asyncHandler(async (req: Request, res: Response) => {
  const event = await calendarService.updateEvent(req.params.id, req.body);
  res.json(event);
}));

// DELETE /api/legal/events/:id - Delete event
router.delete('/events/:id', asyncHandler(async (req: Request, res: Response) => {
  await calendarService.deleteEvent(req.params.id);
  res.status(204).send();
}));

// POST /api/legal/events/:id/complete - Complete event
router.post('/events/:id/complete', asyncHandler(async (req: Request, res: Response) => {
  const event = await calendarService.completeEvent(req.params.id);
  res.json(event);
}));

// POST /api/legal/events/:id/cancel - Cancel event
router.post('/events/:id/cancel', asyncHandler(async (req: Request, res: Response) => {
  const event = await calendarService.cancelEvent(req.params.id);
  res.json(event);
}));

// POST /api/legal/deadlines/calculate - Calculate deadline from court rules
router.post('/deadlines/calculate', asyncHandler(async (req: Request, res: Response) => {
  const event = await calendarService.calculateDeadline(req.body);
  res.status(201).json(event);
}));

// GET /api/legal/deadlines/upcoming - Get upcoming deadlines
router.get('/deadlines/upcoming', asyncHandler(async (req: Request, res: Response) => {
  const daysAhead = req.query.daysAhead ? parseInt(req.query.daysAhead as string) : 30;
  const filters = {
    matterId: req.query.matterId as string,
    priority: req.query.priority as string,
  };
  const deadlines = await calendarService.getUpcomingDeadlines(daysAhead, filters);
  res.json(deadlines);
}));

// POST /api/legal/events/conflicts - Check for calendar conflicts
router.post('/events/conflicts', asyncHandler(async (req: Request, res: Response) => {
  const { userId, startDate, endDate, excludeEventId } = req.body;
  const conflicts = await calendarService.checkConflicts(
    userId,
    new Date(startDate),
    new Date(endDate),
    excludeEventId
  );
  res.json(conflicts);
}));

// POST /api/legal/calendar/sync - Sync with external calendar
router.post('/calendar/sync', asyncHandler(async (req: Request, res: Response) => {
  const result = await calendarService.syncExternalCalendar(req.body);
  res.json(result);
}));

// POST /api/legal/events/:id/push-external - Push to external calendar
router.post('/events/:id/push-external', asyncHandler(async (req: Request, res: Response) => {
  const externalEventId = await calendarService.pushToExternalCalendar(req.params.id, req.body);
  res.json({ externalEventId });
}));

// POST /api/legal/documents/:id/extract-deadlines - Extract deadlines from document
router.post('/documents/:id/extract-deadlines', asyncHandler(async (req: Request, res: Response) => {
  const { documentText } = req.body;
  const deadlines = await calendarService.extractDeadlinesFromDocument(req.params.id, documentText);
  res.json(deadlines);
}));

// GET /api/legal/matters/:id/deadlines/suggest - AI suggest next deadlines
router.get('/matters/:id/deadlines/suggest', asyncHandler(async (req: Request, res: Response) => {
  const suggestions = await calendarService.suggestDeadlines(req.params.id);
  res.json(suggestions);
}));

// POST /api/legal/court-rules - Create court rule
router.post('/court-rules', asyncHandler(async (req: Request, res: Response) => {
  const rule = await calendarService.createCourtRule(req.body);
  res.status(201).json(rule);
}));

// GET /api/legal/court-rules/:jurisdiction - Get court rules
router.get('/court-rules/:jurisdiction', asyncHandler(async (req: Request, res: Response) => {
  const rules = await calendarService.getCourtRules(req.params.jurisdiction);
  res.json(rules);
}));

// PUT /api/legal/court-rules/:id - Update court rule
router.put('/court-rules/:id', asyncHandler(async (req: Request, res: Response) => {
  const rule = await calendarService.updateCourtRule(req.params.id, req.body);
  res.json(rule);
}));

// DELETE /api/legal/court-rules/:id - Delete court rule
router.delete('/court-rules/:id', asyncHandler(async (req: Request, res: Response) => {
  await calendarService.deleteCourtRule(req.params.id);
  res.status(204).send();
}));

// GET /api/legal/events/reminders - Get events needing reminders
router.get('/events/reminders', asyncHandler(async (req: Request, res: Response) => {
  const reminders = await calendarService.getEventsNeedingReminders();
  res.json(reminders);
}));

// ============================================================================
// COMMUNICATION ENDPOINTS
// ============================================================================

// POST /api/legal/communications - Create communication
router.post('/communications', asyncHandler(async (req: Request, res: Response) => {
  const communication = await communicationService.createCommunication(req.body);
  res.status(201).json(communication);
}));

// POST /api/legal/communications/email - Log email
router.post('/communications/email', asyncHandler(async (req: Request, res: Response) => {
  const communication = await communicationService.logEmail(req.body);
  res.status(201).json(communication);
}));

// POST /api/legal/communications/call - Log phone call
router.post('/communications/call', asyncHandler(async (req: Request, res: Response) => {
  const communication = await communicationService.logCall(req.body);
  res.status(201).json(communication);
}));

// POST /api/legal/communications/meeting - Log meeting
router.post('/communications/meeting', asyncHandler(async (req: Request, res: Response) => {
  const communication = await communicationService.logMeeting(req.body);
  res.status(201).json(communication);
}));

// POST /api/legal/communications/sms - Log SMS
router.post('/communications/sms', asyncHandler(async (req: Request, res: Response) => {
  const communication = await communicationService.logSMS(req.body);
  res.status(201).json(communication);
}));

// GET /api/legal/communications - Search communications
router.get('/communications', asyncHandler(async (req: Request, res: Response) => {
  const params: communicationService.CommunicationSearchParams = {
    clientId: req.query.clientId as string,
    matterId: req.query.matterId as string,
    contactId: req.query.contactId as string,
    type: req.query.type as string,
    direction: req.query.direction as string,
    fromDate: req.query.fromDate ? new Date(req.query.fromDate as string) : undefined,
    toDate: req.query.toDate ? new Date(req.query.toDate as string) : undefined,
    query: req.query.query as string,
    threadId: req.query.threadId as string,
    limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
    offset: req.query.offset ? parseInt(req.query.offset as string) : undefined,
  };

  const result = await communicationService.searchCommunications(params);
  res.json(result);
}));

// GET /api/legal/communications/:id - Get communication by ID
router.get('/communications/:id', asyncHandler(async (req: Request, res: Response) => {
  const communication = await communicationService.getCommunicationById(req.params.id);
  if (!communication) {
    return res.status(404).json({ error: 'Communication not found' });
  }
  res.json(communication);
}));

// PUT /api/legal/communications/:id - Update communication
router.put('/communications/:id', asyncHandler(async (req: Request, res: Response) => {
  const communication = await communicationService.updateCommunication(req.params.id, req.body);
  res.json(communication);
}));

// DELETE /api/legal/communications/:id - Delete communication
router.delete('/communications/:id', asyncHandler(async (req: Request, res: Response) => {
  await communicationService.deleteCommunication(req.params.id);
  res.status(204).send();
}));

// GET /api/legal/communications/thread/:threadId - Get communication thread
router.get('/communications/thread/:threadId', asyncHandler(async (req: Request, res: Response) => {
  const thread = await communicationService.getCommunicationThread(req.params.threadId);
  res.json(thread);
}));

// POST /api/legal/communications/sync-emails - Sync emails from provider
router.post('/communications/sync-emails', asyncHandler(async (req: Request, res: Response) => {
  const result = await communicationService.syncEmails(req.body);
  res.json(result);
}));

// POST /api/legal/communications/:id/auto-link - Auto-link to matter/client
router.post('/communications/:id/auto-link', asyncHandler(async (req: Request, res: Response) => {
  const result = await communicationService.autoLinkCommunication(req.params.id);
  res.json(result);
}));

// POST /api/legal/communications/:id/ai/summary - Generate AI summary
router.post('/communications/:id/ai/summary', asyncHandler(async (req: Request, res: Response) => {
  const summary = await communicationService.generateSummary(req.params.id);
  res.json({ summary });
}));

// POST /api/legal/communications/:id/ai/action-items - Extract action items
router.post('/communications/:id/ai/action-items', asyncHandler(async (req: Request, res: Response) => {
  const actionItems = await communicationService.extractActionItems(req.params.id);
  res.json({ actionItems });
}));

// POST /api/legal/communications/:id/ai/sentiment - Analyze sentiment
router.post('/communications/:id/ai/sentiment', asyncHandler(async (req: Request, res: Response) => {
  const result = await communicationService.analyzeSentiment(req.params.id);
  res.json(result);
}));

// POST /api/legal/communications/:id/transcription - Add call transcription
router.post('/communications/:id/transcription', asyncHandler(async (req: Request, res: Response) => {
  const communication = await communicationService.addCallTranscription(req.body);
  res.json(communication);
}));

// GET /api/legal/communications/stats - Get communication statistics
router.get('/communications/stats', asyncHandler(async (req: Request, res: Response) => {
  const filters = {
    matterId: req.query.matterId as string,
    clientId: req.query.clientId as string,
    fromDate: req.query.fromDate ? new Date(req.query.fromDate as string) : undefined,
    toDate: req.query.toDate ? new Date(req.query.toDate as string) : undefined,
  };
  const stats = await communicationService.getCommunicationStats(filters);
  res.json(stats);
}));

// GET /api/legal/matters/:id/communications/recent - Get recent communications
router.get('/matters/:id/communications/recent', asyncHandler(async (req: Request, res: Response) => {
  const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;
  const communications = await communicationService.getRecentCommunications(req.params.id, limit);
  res.json(communications);
}));

// ============================================================================
// TASK ENDPOINTS
// ============================================================================

// POST /api/legal/tasks - Create task
router.post('/tasks', asyncHandler(async (req: Request, res: Response) => {
  const task = await taskService.createTask(req.body);
  res.status(201).json(task);
}));

// POST /api/legal/tasks/template - Create tasks from template
router.post('/tasks/template', asyncHandler(async (req: Request, res: Response) => {
  const { templateId, matterId, startDate } = req.body;
  const tasks = await taskService.createTasksFromTemplate(
    templateId,
    matterId,
    startDate ? new Date(startDate) : undefined
  );
  res.status(201).json(tasks);
}));

// POST /api/legal/tasks/:id/subtask - Create subtask
router.post('/tasks/:id/subtask', asyncHandler(async (req: Request, res: Response) => {
  const subtask = await taskService.createSubtask(req.params.id, req.body);
  res.status(201).json(subtask);
}));

// GET /api/legal/tasks - Search tasks
router.get('/tasks', asyncHandler(async (req: Request, res: Response) => {
  const params: taskService.TaskSearchParams = {
    matterId: req.query.matterId as string,
    clientId: req.query.clientId as string,
    assignedTo: req.query.assignedTo as string,
    status: req.query.status as string,
    priority: req.query.priority as string,
    parentTaskId: req.query.parentTaskId as string | undefined,
    includeCompleted: req.query.includeCompleted === 'true',
    limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
    offset: req.query.offset ? parseInt(req.query.offset as string) : undefined,
    sortBy: req.query.sortBy as any,
    sortOrder: req.query.sortOrder as any,
  };

  const result = await taskService.searchTasks(params);
  res.json(result);
}));

// GET /api/legal/tasks/:id - Get task by ID
router.get('/tasks/:id', asyncHandler(async (req: Request, res: Response) => {
  const task = await taskService.getTaskById(req.params.id);
  if (!task) {
    return res.status(404).json({ error: 'Task not found' });
  }
  res.json(task);
}));

// PUT /api/legal/tasks/:id - Update task
router.put('/tasks/:id', asyncHandler(async (req: Request, res: Response) => {
  const task = await taskService.updateTask(req.params.id, req.body);
  res.json(task);
}));

// DELETE /api/legal/tasks/:id - Delete task
router.delete('/tasks/:id', asyncHandler(async (req: Request, res: Response) => {
  const deleteSubtasks = req.query.deleteSubtasks === 'true';
  await taskService.deleteTask(req.params.id, deleteSubtasks);
  res.status(204).send();
}));

// GET /api/legal/tasks/:id/subtasks - Get subtasks
router.get('/tasks/:id/subtasks', asyncHandler(async (req: Request, res: Response) => {
  const subtasks = await taskService.getSubtasks(req.params.id);
  res.json(subtasks);
}));

// POST /api/legal/tasks/:id/assign - Assign task
router.post('/tasks/:id/assign', asyncHandler(async (req: Request, res: Response) => {
  const { userId } = req.body;
  const task = await taskService.assignTask(req.params.id, userId);
  res.json(task);
}));

// POST /api/legal/tasks/:id/start - Start task
router.post('/tasks/:id/start', asyncHandler(async (req: Request, res: Response) => {
  const task = await taskService.startTask(req.params.id);
  res.json(task);
}));

// POST /api/legal/tasks/:id/complete - Complete task
router.post('/tasks/:id/complete', asyncHandler(async (req: Request, res: Response) => {
  const { actualMinutes } = req.body;
  const task = await taskService.completeTask(req.params.id, actualMinutes);
  res.json(task);
}));

// POST /api/legal/tasks/:id/cancel - Cancel task
router.post('/tasks/:id/cancel', asyncHandler(async (req: Request, res: Response) => {
  const task = await taskService.cancelTask(req.params.id);
  res.json(task);
}));

// POST /api/legal/tasks/:id/defer - Defer task
router.post('/tasks/:id/defer', asyncHandler(async (req: Request, res: Response) => {
  const { newDueDate } = req.body;
  const task = await taskService.deferTask(req.params.id, new Date(newDueDate));
  res.json(task);
}));

// GET /api/legal/tasks/overdue - Get overdue tasks
router.get('/tasks/overdue', asyncHandler(async (req: Request, res: Response) => {
  const filters = {
    matterId: req.query.matterId as string,
    assignedTo: req.query.assignedTo as string,
  };
  const tasks = await taskService.getOverdueTasks(filters);
  res.json(tasks);
}));

// GET /api/legal/tasks/kanban - Get Kanban board
router.get('/tasks/kanban', asyncHandler(async (req: Request, res: Response) => {
  const filters = {
    matterId: req.query.matterId as string,
    assignedTo: req.query.assignedTo as string,
  };
  const board = await taskService.getKanbanBoard(filters);
  res.json(board);
}));

// POST /api/legal/tasks/:id/move - Move task to column
router.post('/tasks/:id/move', asyncHandler(async (req: Request, res: Response) => {
  const { newStatus } = req.body;
  const task = await taskService.moveTaskToColumn(req.params.id, newStatus);
  res.json(task);
}));

// POST /api/legal/matters/:id/tasks/generate - Generate AI tasks for matter
router.post('/matters/:id/tasks/generate', asyncHandler(async (req: Request, res: Response) => {
  const suggestions = await taskService.generateTasksForMatter(req.params.id);
  res.json(suggestions);
}));

// GET /api/legal/matters/:id/tasks/suggest-next - Get AI suggested next task
router.get('/matters/:id/tasks/suggest-next', asyncHandler(async (req: Request, res: Response) => {
  const userId = req.query.userId as string;
  const suggestion = await taskService.suggestNextTask(req.params.id, userId);
  res.json(suggestion);
}));

// POST /api/legal/tasks/:id/sync-calendar - Sync task with calendar
router.post('/tasks/:id/sync-calendar', asyncHandler(async (req: Request, res: Response) => {
  await taskService.syncTaskWithCalendar(req.params.id);
  res.json({ message: 'Task synced with calendar' });
}));

// GET /api/legal/tasks/stats - Get task statistics
router.get('/tasks/stats', asyncHandler(async (req: Request, res: Response) => {
  const filters = {
    matterId: req.query.matterId as string,
    assignedTo: req.query.assignedTo as string,
  };
  const stats = await taskService.getTaskStats(filters);
  res.json(stats);
}));

// ============================================================================
// AI ENDPOINTS
// ============================================================================

// POST /api/legal/ai/document/summarize - Summarize document
router.post('/ai/document/summarize', asyncHandler(async (req: Request, res: Response) => {
  const result = await aiService.summarizeDocument(req.body);
  res.json(result);
}));

// POST /api/legal/ai/contract/review - Review contract
router.post('/ai/contract/review', asyncHandler(async (req: Request, res: Response) => {
  const result = await aiService.reviewContract(req.body);
  res.json(result);
}));

// POST /api/legal/ai/contract/extract-clauses - Extract clauses
router.post('/ai/contract/extract-clauses', asyncHandler(async (req: Request, res: Response) => {
  const { documentId } = req.body;
  const clauses = await aiService.extractClauses(documentId);
  res.json(clauses);
}));

// POST /api/legal/ai/research - Conduct legal research
router.post('/ai/research', asyncHandler(async (req: Request, res: Response) => {
  const result = await aiService.conductLegalResearch(req.body);
  res.json(result);
}));

// POST /api/legal/ai/citations/verify - Verify citations
router.post('/ai/citations/verify', asyncHandler(async (req: Request, res: Response) => {
  const result = await aiService.verifyCitations(req.body);
  res.json(result);
}));

// POST /api/legal/ai/deposition/summarize - Summarize deposition
router.post('/ai/deposition/summarize', asyncHandler(async (req: Request, res: Response) => {
  const result = await aiService.summarizeDeposition(req.body);
  res.json(result);
}));

// POST /api/legal/ai/matter/analyze - Analyze matter
router.post('/ai/matter/analyze', asyncHandler(async (req: Request, res: Response) => {
  const result = await aiService.analyzeMatter(req.body);
  res.json(result);
}));

// POST /api/legal/ai/matter/strategy - Generate case strategy
router.post('/ai/matter/strategy', asyncHandler(async (req: Request, res: Response) => {
  const { matterId } = req.body;
  const strategy = await aiService.generateStrategy(matterId);
  res.json(strategy);
}));

// POST /api/legal/ai/matter/settlement - Estimate settlement value
router.post('/ai/matter/settlement', asyncHandler(async (req: Request, res: Response) => {
  const { matterId, factors } = req.body;
  const estimate = await aiService.estimateSettlement(matterId, factors);
  res.json(estimate);
}));

// POST /api/legal/ai/ethics/check - Check ethics compliance
router.post('/ai/ethics/check', asyncHandler(async (req: Request, res: Response) => {
  const result = await aiService.checkEthics(req.body);
  res.json(result);
}));

// POST /api/legal/ai/document/generate - Generate document
router.post('/ai/document/generate', asyncHandler(async (req: Request, res: Response) => {
  const document = await aiService.generateDocument(req.body);
  res.json({ document });
}));

// POST /api/legal/ai/motion/generate - Generate motion
router.post('/ai/motion/generate', asyncHandler(async (req: Request, res: Response) => {
  const motion = await aiService.generateMotion(req.body);
  res.json({ motion });
}));

// POST /api/legal/ai/email/draft - Draft email
router.post('/ai/email/draft', asyncHandler(async (req: Request, res: Response) => {
  const email = await aiService.draftEmail(req.body);
  res.json({ email });
}));

// POST /api/legal/ai/letter/draft - Draft client letter
router.post('/ai/letter/draft', asyncHandler(async (req: Request, res: Response) => {
  const letter = await aiService.draftClientLetter(req.body);
  res.json({ letter });
}));

// POST /api/legal/ai/documents/batch - Batch process documents
router.post('/ai/documents/batch', asyncHandler(async (req: Request, res: Response) => {
  const { documentIds, operation } = req.body;
  const results = await aiService.batchProcessDocuments(documentIds, operation);
  res.json(results);
}));

// POST /api/legal/ai/feedback - Provide AI feedback
router.post('/ai/feedback', asyncHandler(async (req: Request, res: Response) => {
  await aiService.provideFeedback(req.body);
  res.json({ message: 'Feedback recorded' });
}));

// ============================================================================
// CONFLICT CHECK ENDPOINTS
// ============================================================================

// POST /api/legal/conflicts/check - Perform conflict check
router.post('/conflicts/check', asyncHandler(async (req: Request, res: Response) => {
  const result = await conflictService.performConflictCheck(req.body);
  res.status(201).json(result);
}));

// GET /api/legal/conflicts/:id - Get conflict check by ID
router.get('/conflicts/:id', asyncHandler(async (req: Request, res: Response) => {
  const check = await conflictService.getConflictCheckById(req.params.id);
  if (!check) {
    return res.status(404).json({ error: 'Conflict check not found' });
  }
  res.json(check);
}));

// GET /api/legal/clients/:id/conflicts - Get client conflict checks
router.get('/clients/:id/conflicts', asyncHandler(async (req: Request, res: Response) => {
  const checks = await conflictService.getClientConflictChecks(req.params.id);
  res.json(checks);
}));

// GET /api/legal/matters/:id/conflicts - Get matter conflict checks
router.get('/matters/:id/conflicts', asyncHandler(async (req: Request, res: Response) => {
  const checks = await conflictService.getMatterConflictChecks(req.params.id);
  res.json(checks);
}));

// PUT /api/legal/conflicts/:id/status - Update conflict status
router.put('/conflicts/:id/status', asyncHandler(async (req: Request, res: Response) => {
  const { status, resolution } = req.body;
  const check = await conflictService.updateConflictStatus(req.params.id, status, resolution);
  res.json(check);
}));

// POST /api/legal/conflicts/:id/waiver - Record conflict waiver
router.post('/conflicts/:id/waiver', asyncHandler(async (req: Request, res: Response) => {
  const check = await conflictService.recordWaiver(req.body);
  res.json(check);
}));

// GET /api/legal/conflicts/:id/waiver/generate - Generate waiver document
router.get('/conflicts/:id/waiver/generate', asyncHandler(async (req: Request, res: Response) => {
  const clientId = req.query.clientId as string;
  const waiver = await conflictService.generateWaiverDocument(req.params.id, clientId);
  res.json({ waiver });
}));

// POST /api/legal/conflicts/periodic - Run periodic conflict checks
router.post('/conflicts/periodic', asyncHandler(async (req: Request, res: Response) => {
  const results = await conflictService.runPeriodicChecks(req.body);
  res.json(results);
}));

// GET /api/legal/clients/:id/relationships - Map client relationships
router.get('/clients/:id/relationships', asyncHandler(async (req: Request, res: Response) => {
  const map = await conflictService.mapClientRelationships(req.params.id);
  res.json(map);
}));

// POST /api/legal/conflicts/:id/ai/deep-analysis - Deep AI conflict analysis
router.post('/conflicts/:id/ai/deep-analysis', asyncHandler(async (req: Request, res: Response) => {
  const analysis = await conflictService.deepConflictAnalysis(req.params.id);
  res.json(analysis);
}));

// GET /api/legal/conflicts/stats - Get conflict statistics
router.get('/conflicts/stats', asyncHandler(async (req: Request, res: Response) => {
  const filters = {
    fromDate: req.query.fromDate ? new Date(req.query.fromDate as string) : undefined,
    toDate: req.query.toDate ? new Date(req.query.toDate as string) : undefined,
  };
  const stats = await conflictService.getConflictStats(filters);
  res.json(stats);
}));

// ============================================================================
// REPORT ENDPOINTS
// ============================================================================

// GET /api/legal/reports/aging - Generate aging report
router.get('/reports/aging', asyncHandler(async (req: Request, res: Response) => {
  const asOfDate = req.query.asOfDate ? new Date(req.query.asOfDate as string) : new Date();
  const report = await reportService.generateAgingReport(asOfDate);
  res.json(report);
}));

// GET /api/legal/reports/realization - Generate realization report
router.get('/reports/realization', asyncHandler(async (req: Request, res: Response) => {
  const period = {
    from: new Date(req.query.fromDate as string),
    to: new Date(req.query.toDate as string),
  };
  const report = await reportService.generateRealizationReport(period);
  res.json(report);
}));

// GET /api/legal/reports/collection - Generate collection report
router.get('/reports/collection', asyncHandler(async (req: Request, res: Response) => {
  const period = {
    from: new Date(req.query.fromDate as string),
    to: new Date(req.query.toDate as string),
  };
  const report = await reportService.generateCollectionReport(period);
  res.json(report);
}));

// GET /api/legal/reports/productivity - Generate productivity report
router.get('/reports/productivity', asyncHandler(async (req: Request, res: Response) => {
  const period = {
    from: new Date(req.query.fromDate as string),
    to: new Date(req.query.toDate as string),
  };
  const report = await reportService.generateProductivityReport(period);
  res.json(report);
}));

// GET /api/legal/reports/trust-account/:accountId - Generate trust account report
router.get('/reports/trust-account/:accountId', asyncHandler(async (req: Request, res: Response) => {
  const period = {
    from: new Date(req.query.fromDate as string),
    to: new Date(req.query.toDate as string),
  };
  const report = await reportService.generateTrustAccountReport(req.params.accountId, period);
  res.json(report);
}));

// GET /api/legal/reports/profitability - Generate profitability report
router.get('/reports/profitability', asyncHandler(async (req: Request, res: Response) => {
  const period = {
    from: new Date(req.query.fromDate as string),
    to: new Date(req.query.toDate as string),
  };
  const report = await reportService.generateProfitabilityReport(period);
  res.json(report);
}));

// GET /api/legal/reports/client/:clientId - Generate client report
router.get('/reports/client/:clientId', asyncHandler(async (req: Request, res: Response) => {
  const period = {
    from: new Date(req.query.fromDate as string),
    to: new Date(req.query.toDate as string),
  };
  const report = await reportService.generateClientReport(req.params.clientId, period);
  res.json(report);
}));

// GET /api/legal/reports/deadlines - Generate deadline report
router.get('/reports/deadlines', asyncHandler(async (req: Request, res: Response) => {
  const period = {
    from: new Date(req.query.fromDate as string),
    to: new Date(req.query.toDate as string),
  };
  const report = await reportService.generateDeadlineReport(period);
  res.json(report);
}));

// POST /api/legal/reports/export - Export report
router.post('/reports/export', asyncHandler(async (req: Request, res: Response) => {
  const { data, options } = req.body;
  const fileName = await reportService.exportReport(data, options);
  res.json({ fileName });
}));

// POST /api/legal/reports/custom - Build custom report
router.post('/reports/custom', asyncHandler(async (req: Request, res: Response) => {
  const report = await reportService.buildCustomReport(req.body);
  res.json(report);
}));

// POST /api/legal/reports/schedule - Schedule a report
router.post('/reports/schedule', asyncHandler(async (req: Request, res: Response) => {
  const scheduled = await reportService.scheduleReport(req.body);
  res.status(201).json(scheduled);
}));

// POST /api/legal/reports/scheduled/run - Run scheduled reports
router.post('/reports/scheduled/run', asyncHandler(async (req: Request, res: Response) => {
  await reportService.runScheduledReports();
  res.json({ message: 'Scheduled reports executed' });
}));

export default router;
