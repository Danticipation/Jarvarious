// Field Service Module - API Routes
// REST endpoints for all field service operations

import { Router, Request, Response } from 'express';
import { jobService } from './services/jobService';
import { dispatchService } from './services/dispatchService';
import { customerService } from './services/customerService';
import { technicianService } from './services/technicianService';
import { estimateService } from './services/estimateService';
import { aiService } from './services/aiService';
import { paymentService } from './services/paymentService';
import { inventoryService } from './services/inventoryService';
import { pricebookService } from './services/pricebookService';
import { serviceAgreementService } from './services/serviceAgreementService';
import { gpsService } from './services/gpsService';
import { communicationService} from './services/communicationService';

const router = Router();

// Middleware to extract user ID from request (placeholder)
const getUserId = (req: Request): string => {
  return (req as any).user?.id || 'system';
};

// ============================================================================
// JOBS ROUTES
// ============================================================================

// Create job
router.post('/jobs', async (req: Request, res: Response) => {
  const result = await jobService.createJob(req.body, getUserId(req));
  res.status(result.success ? 201 : 400).json(result);
});

// Get job by ID
router.get('/jobs/:id', async (req: Request, res: Response) => {
  const result = await jobService.getJobById(req.params.id);
  res.status(result.success ? 200 : 404).json(result);
});

// Get jobs with filters
router.get('/jobs', async (req: Request, res: Response) => {
  const filters = {
    customerId: req.query.customerId as string,
    technicianId: req.query.technicianId as string,
    status: req.query.status as any,
    startDate: req.query.startDate as string,
    endDate: req.query.endDate as string,
    priority: req.query.priority as string,
    trade: req.query.trade as string,
    limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
  };
  const result = await jobService.getJobs(filters);
  res.status(result.success ? 200 : 400).json(result);
});

// Update job status
router.patch('/jobs/:id/status', async (req: Request, res: Response) => {
  const result = await jobService.updateJobStatus(
    {
      jobId: req.params.id,
      status: req.body.status,
      technicianNotes: req.body.technicianNotes,
      location: req.body.location,
    },
    getUserId(req)
  );
  res.status(result.success ? 200 : 400).json(result);
});

// Assign job to technician
router.post('/jobs/:id/assign', async (req: Request, res: Response) => {
  const result = await jobService.assignJob(
    {
      jobId: req.params.id,
      technicianId: req.body.technicianId,
      scheduledDate: req.body.scheduledDate,
      scheduledStartTime: req.body.scheduledStartTime,
      scheduledEndTime: req.body.scheduledEndTime,
    },
    getUserId(req)
  );
  res.status(result.success ? 200 : 400).json(result);
});

// Complete job
router.post('/jobs/:id/complete', async (req: Request, res: Response) => {
  const result = await jobService.completeJob(
    {
      jobId: req.params.id,
      workPerformed: req.body.workPerformed,
      diagnosis: req.body.diagnosis,
      technicianNotes: req.body.technicianNotes,
      signature: req.body.signature,
      photosBefore: req.body.photosBefore,
      photosAfter: req.body.photosAfter,
    },
    getUserId(req)
  );
  res.status(result.success ? 200 : 400).json(result);
});

// Add line item to job
router.post('/jobs/:id/line-items', async (req: Request, res: Response) => {
  const result = await jobService.addLineItem(req.params.id, req.body, getUserId(req));
  res.status(result.success ? 201 : 400).json(result);
});

// Delete job
router.delete('/jobs/:id', async (req: Request, res: Response) => {
  const result = await jobService.deleteJob(req.params.id);
  res.status(result.success ? 200 : 400).json(result);
});

// ============================================================================
// DISPATCH ROUTES
// ============================================================================

// Get dispatch board data
router.get('/dispatch/board', async (req: Request, res: Response) => {
  const date = req.query.date ? new Date(req.query.date as string) : new Date();
  const filters = {
    tradeFilter: req.query.trade as string,
    technicianIds: req.query.technicianIds
      ? (req.query.technicianIds as string).split(',')
      : undefined,
  };
  const result = await dispatchService.getDispatchBoardData(date, filters);
  res.status(result.success ? 200 : 400).json(result);
});

// Get AI dispatch suggestions for a job
router.get('/dispatch/suggestions/:jobId', async (req: Request, res: Response) => {
  const result = await dispatchService.getDispatchSuggestions(req.params.jobId);
  res.status(result.success ? 200 : 400).json(result);
});

// Assign job via dispatch
router.post('/dispatch/assign', async (req: Request, res: Response) => {
  const result = await dispatchService.assignJobToTechnician(
    {
      jobId: req.body.jobId,
      technicianId: req.body.technicianId,
      scheduledDate: req.body.scheduledDate,
      scheduledStartTime: req.body.scheduledStartTime,
      scheduledEndTime: req.body.scheduledEndTime,
    },
    getUserId(req)
  );
  res.status(result.success ? 200 : 400).json(result);
});

// Reschedule job
router.post('/dispatch/reschedule', async (req: Request, res: Response) => {
  const result = await dispatchService.rescheduleJob(
    req.body.jobId,
    req.body.scheduledDate,
    req.body.scheduledStartTime,
    req.body.scheduledEndTime,
    getUserId(req)
  );
  res.status(result.success ? 200 : 400).json(result);
});

// ============================================================================
// CUSTOMER ROUTES
// ============================================================================

// Create customer
router.post('/customers', async (req: Request, res: Response) => {
  const result = await customerService.createCustomer(req.body);
  res.status(result.success ? 201 : 400).json(result);
});

// Get customer by ID
router.get('/customers/:id', async (req: Request, res: Response) => {
  const result = await customerService.getCustomerById(req.params.id);
  res.status(result.success ? 200 : 404).json(result);
});

// Get customer with full details
router.get('/customers/:id/details', async (req: Request, res: Response) => {
  const result = await customerService.getCustomerWithDetails(req.params.id);
  res.status(result.success ? 200 : 404).json(result);
});

// Get customers with filters
router.get('/customers', async (req: Request, res: Response) => {
  const filters = {
    customerType: req.query.customerType as string,
    tier: req.query.tier as string,
    source: req.query.source as string,
    searchTerm: req.query.search as string,
    tags: req.query.tags ? (req.query.tags as string).split(',') : undefined,
    limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
  };
  const result = await customerService.getCustomers(filters);
  res.status(result.success ? 200 : 400).json(result);
});

// Update customer
router.patch('/customers/:id', async (req: Request, res: Response) => {
  const result = await customerService.updateCustomer(req.params.id, req.body);
  res.status(result.success ? 200 : 400).json(result);
});

// Delete customer
router.delete('/customers/:id', async (req: Request, res: Response) => {
  const result = await customerService.deleteCustomer(req.params.id);
  res.status(result.success ? 200 : 400).json(result);
});

// Create service location
router.post('/customers/:id/locations', async (req: Request, res: Response) => {
  const locationData = { ...req.body, Customer: [req.params.id] };
  const result = await customerService.createServiceLocation(locationData);
  res.status(result.success ? 201 : 400).json(result);
});

// Get service locations for customer
router.get('/customers/:id/locations', async (req: Request, res: Response) => {
  const result = await customerService.getServiceLocations(req.params.id);
  res.status(result.success ? 200 : 400).json(result);
});

// Update service location
router.patch('/locations/:id', async (req: Request, res: Response) => {
  const result = await customerService.updateServiceLocation(req.params.id, req.body);
  res.status(result.success ? 200 : 400).json(result);
});

// Create equipment
router.post('/customers/:id/equipment', async (req: Request, res: Response) => {
  const equipmentData = { ...req.body, Customer: [req.params.id] };
  const result = await customerService.createEquipment(equipmentData);
  res.status(result.success ? 201 : 400).json(result);
});

// Get equipment for customer
router.get('/customers/:id/equipment', async (req: Request, res: Response) => {
  const result = await customerService.getEquipment(req.params.id);
  res.status(result.success ? 200 : 400).json(result);
});

// Update equipment
router.patch('/equipment/:id', async (req: Request, res: Response) => {
  const result = await customerService.updateEquipment(req.params.id, req.body);
  res.status(result.success ? 200 : 400).json(result);
});

// ============================================================================
// TECHNICIAN ROUTES
// ============================================================================

// Create technician
router.post('/technicians', async (req: Request, res: Response) => {
  const result = await technicianService.createTechnician(req.body);
  res.status(result.success ? 201 : 400).json(result);
});

// Get technician by ID
router.get('/technicians/:id', async (req: Request, res: Response) => {
  const result = await technicianService.getTechnicianById(req.params.id);
  res.status(result.success ? 200 : 404).json(result);
});

// Get technicians with filters
router.get('/technicians', async (req: Request, res: Response) => {
  const filters = {
    trade: req.query.trade as any,
    status: req.query.status as any,
    isActive: req.query.isActive ? req.query.isActive === 'true' : undefined,
    limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
  };
  const result = await technicianService.getTechnicians(filters);
  res.status(result.success ? 200 : 400).json(result);
});

// Update technician
router.patch('/technicians/:id', async (req: Request, res: Response) => {
  const result = await technicianService.updateTechnician(req.params.id, req.body);
  res.status(result.success ? 200 : 400).json(result);
});

// Update technician location
router.post('/technicians/:id/location', async (req: Request, res: Response) => {
  const result = await technicianService.updateLocation(req.params.id, req.body);
  res.status(result.success ? 200 : 400).json(result);
});

// Get technician location history
router.get('/technicians/:id/location-history', async (req: Request, res: Response) => {
  const options = {
    startDate: req.query.startDate as string,
    endDate: req.query.endDate as string,
    limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
  };
  const result = await technicianService.getLocationHistory(req.params.id, options);
  res.status(result.success ? 200 : 400).json(result);
});

// Get technician's today jobs
router.get('/technicians/:id/today-jobs', async (req: Request, res: Response) => {
  const result = await technicianService.getTodayJobs(req.params.id);
  res.status(result.success ? 200 : 400).json(result);
});

// Get technician performance metrics
router.get('/technicians/:id/performance', async (req: Request, res: Response) => {
  const result = await technicianService.getPerformanceMetrics(
    req.params.id,
    req.query.startDate as string,
    req.query.endDate as string
  );
  res.status(result.success ? 200 : 400).json(result);
});

// Update technician status
router.post('/technicians/:id/status', async (req: Request, res: Response) => {
  const result = await technicianService.updateStatus(req.params.id, req.body.status);
  res.status(result.success ? 200 : 400).json(result);
});

// ============================================================================
// ESTIMATE ROUTES
// ============================================================================

// Create estimate
router.post('/estimates', async (req: Request, res: Response) => {
  const result = await estimateService.createEstimate(req.body, getUserId(req));
  res.status(result.success ? 201 : 400).json(result);
});

// Get estimate by ID
router.get('/estimates/:id', async (req: Request, res: Response) => {
  const result = await estimateService.getEstimateById(req.params.id);
  res.status(result.success ? 200 : 404).json(result);
});

// Get estimates for customer
router.get('/customers/:customerId/estimates', async (req: Request, res: Response) => {
  const filters = {
    status: req.query.status as string,
    limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
  };
  const result = await estimateService.getEstimatesForCustomer(req.params.customerId, filters);
  res.status(result.success ? 200 : 400).json(result);
});

// Add line item to estimate
router.post('/estimates/:id/line-items', async (req: Request, res: Response) => {
  const result = await estimateService.addLineItem(req.params.id, req.body);
  res.status(result.success ? 201 : 400).json(result);
});

// Update estimate status
router.patch('/estimates/:id/status', async (req: Request, res: Response) => {
  const result = await estimateService.updateEstimateStatus(
    req.params.id,
    req.body.status,
    req.body.notes
  );
  res.status(result.success ? 200 : 400).json(result);
});

// Mark estimate as sent
router.post('/estimates/:id/send', async (req: Request, res: Response) => {
  const result = await estimateService.markAsSent(req.params.id);
  res.status(result.success ? 200 : 400).json(result);
});

// Mark estimate as viewed
router.post('/estimates/:id/view', async (req: Request, res: Response) => {
  const result = await estimateService.markAsViewed(req.params.id);
  res.status(result.success ? 200 : 400).json(result);
});

// Approve estimate
router.post('/estimates/:id/approve', async (req: Request, res: Response) => {
  const result = await estimateService.approveEstimate(
    req.params.id,
    req.body.signature,
    req.body.signedByName
  );
  res.status(result.success ? 200 : 400).json(result);
});

// Decline estimate
router.post('/estimates/:id/decline', async (req: Request, res: Response) => {
  const result = await estimateService.declineEstimate(req.params.id, req.body.reason);
  res.status(result.success ? 200 : 400).json(result);
});

// Convert estimate to job
router.post('/estimates/:id/convert', async (req: Request, res: Response) => {
  const result = await estimateService.convertToJob(req.params.id, getUserId(req), req.body);
  res.status(result.success ? 201 : 400).json(result);
});

// Create good-better-best estimate
router.post('/estimates/good-better-best', async (req: Request, res: Response) => {
  const result = await estimateService.createGoodBetterBest(
    req.body.customerId,
    req.body.locationId,
    req.body.options,
    getUserId(req)
  );
  res.status(result.success ? 201 : 400).json(result);
});

// Calculate estimate totals
router.get('/estimates/:id/totals', async (req: Request, res: Response) => {
  const result = await estimateService.calculateTotals(
    req.params.id,
    req.query.option as string
  );
  res.status(result.success ? 200 : 400).json(result);
});

// ============================================================================
// AI ROUTES
// ============================================================================

// Get AI job recommendations
router.post('/ai/job-recommendations', async (req: Request, res: Response) => {
  const result = await aiService.getJobRecommendations(req.body);
  res.status(result.success ? 200 : 400).json(result);
});

// Score technicians for job
router.post('/ai/score-technicians', async (req: Request, res: Response) => {
  const result = await aiService.scoreTechniciansForJob(req.body.job, req.body.technicians);
  res.json(result);
});

// Generate AI estimate
router.post('/ai/generate-estimate', async (req: Request, res: Response) => {
  const result = await aiService.generateEstimate(req.body);
  res.status(result.success ? 200 : 400).json(result);
});

// Generate customer message
router.post('/ai/generate-message', async (req: Request, res: Response) => {
  const result = await aiService.generateCustomerMessage(req.body.messageType, req.body.context);
  res.status(result.success ? 200 : 400).json(result);
});

// Analyze call transcript
router.post('/ai/analyze-transcript', async (req: Request, res: Response) => {
  const result = await aiService.analyzeCallTranscript(req.body.transcript);
  res.status(result.success ? 200 : 400).json(result);
});

// ============================================================================
// PAYMENT ROUTES
// ============================================================================

// Create payment
router.post('/payments', async (req: Request, res: Response) => {
  const result = await paymentService.createPayment(req.body, getUserId(req));
  res.status(result.success ? 201 : 400).json(result);
});

// Get payment by ID
router.get('/payments/:id', async (req: Request, res: Response) => {
  const result = await paymentService.getPaymentById(req.params.id);
  res.status(result.success ? 200 : 404).json(result);
});

// Get payments with filters
router.get('/payments', async (req: Request, res: Response) => {
  const filters = {
    customerId: req.query.customerId as string,
    jobId: req.query.jobId as string,
    status: req.query.status as any,
    paymentMethod: req.query.paymentMethod as any,
    startDate: req.query.startDate as string,
    endDate: req.query.endDate as string,
    limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
  };
  const result = await paymentService.getPayments(filters);
  res.status(result.success ? 200 : 400).json(result);
});

// Refund payment
router.post('/payments/:id/refund', async (req: Request, res: Response) => {
  const result = await paymentService.refundPayment(
    {
      paymentId: req.params.id,
      amount: req.body.amount,
      reason: req.body.reason,
    },
    getUserId(req)
  );
  res.status(result.success ? 200 : 400).json(result);
});

// Get customer payment summary
router.get('/customers/:id/payment-summary', async (req: Request, res: Response) => {
  const result = await paymentService.getCustomerPaymentSummary(req.params.id);
  res.status(result.success ? 200 : 400).json(result);
});

// ============================================================================
// INVENTORY ROUTES
// ============================================================================

// Create inventory item
router.post('/inventory', async (req: Request, res: Response) => {
  const result = await inventoryService.createInventoryItem(req.body);
  res.status(result.success ? 201 : 400).json(result);
});

// Get inventory item by ID
router.get('/inventory/:id', async (req: Request, res: Response) => {
  const result = await inventoryService.getInventoryItemById(req.params.id);
  res.status(result.success ? 200 : 404).json(result);
});

// Get inventory items with filters
router.get('/inventory', async (req: Request, res: Response) => {
  const filters = {
    trade: req.query.trade as string,
    category: req.query.category as string,
    lowStockOnly: req.query.lowStockOnly === 'true',
    isActive: req.query.isActive ? req.query.isActive === 'true' : undefined,
    searchTerm: req.query.search as string,
    limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
  };
  const result = await inventoryService.getInventoryItems(filters);
  res.status(result.success ? 200 : 400).json(result);
});

// Update inventory item
router.patch('/inventory/:id', async (req: Request, res: Response) => {
  const result = await inventoryService.updateInventoryItem(req.params.id, req.body);
  res.status(result.success ? 200 : 400).json(result);
});

// Record job usage
router.post('/inventory/usage', async (req: Request, res: Response) => {
  const result = await inventoryService.recordJobUsage(req.body, getUserId(req));
  res.status(result.success ? 201 : 400).json(result);
});

// Transfer inventory
router.post('/inventory/transfer', async (req: Request, res: Response) => {
  const result = await inventoryService.transferInventory(req.body, getUserId(req));
  res.status(result.success ? 201 : 400).json(result);
});

// Restock inventory
router.post('/inventory/:id/restock', async (req: Request, res: Response) => {
  const result = await inventoryService.restockInventory(
    req.params.id,
    req.body.quantity,
    req.body.unitCost,
    req.body.referenceNumber,
    req.body.notes,
    getUserId(req)
  );
  res.status(result.success ? 201 : 400).json(result);
});

// Adjust inventory
router.post('/inventory/:id/adjust', async (req: Request, res: Response) => {
  const result = await inventoryService.adjustInventory(
    req.params.id,
    req.body.location,
    req.body.newQuantity,
    req.body.reason,
    getUserId(req)
  );
  res.status(result.success ? 201 : 400).json(result);
});

// Get low stock items
router.get('/inventory/alerts/low-stock', async (req: Request, res: Response) => {
  const result = await inventoryService.getLowStockItems();
  res.status(result.success ? 200 : 400).json(result);
});

// Get transaction history
router.get('/inventory/transactions', async (req: Request, res: Response) => {
  const filters = {
    inventoryItemId: req.query.itemId as string,
    jobId: req.query.jobId as string,
    technicianId: req.query.technicianId as string,
    transactionType: req.query.type as any,
    startDate: req.query.startDate as string,
    endDate: req.query.endDate as string,
    limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
  };
  const result = await inventoryService.getTransactionHistory(filters);
  res.status(result.success ? 200 : 400).json(result);
});

// ============================================================================
// PRICEBOOK ROUTES
// ============================================================================

// Create pricebook item
router.post('/pricebook', async (req: Request, res: Response) => {
  const result = await pricebookService.createPricebookItem(req.body);
  res.status(result.success ? 201 : 400).json(result);
});

// Get pricebook item by ID
router.get('/pricebook/:id', async (req: Request, res: Response) => {
  const result = await pricebookService.getPricebookItemById(req.params.id);
  res.status(result.success ? 200 : 404).json(result);
});

// Get pricebook items with filters
router.get('/pricebook', async (req: Request, res: Response) => {
  const filters = {
    trade: req.query.trade as any,
    category: req.query.category as string,
    itemType: req.query.itemType as any,
    isActive: req.query.isActive ? req.query.isActive === 'true' : undefined,
    searchTerm: req.query.search as string,
    limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
  };
  const result = await pricebookService.getPricebookItems(filters);
  res.status(result.success ? 200 : 400).json(result);
});

// Update pricebook item
router.patch('/pricebook/:id', async (req: Request, res: Response) => {
  const result = await pricebookService.updatePricebookItem(req.params.id, req.body);
  res.status(result.success ? 200 : 400).json(result);
});

// Delete pricebook item
router.delete('/pricebook/:id', async (req: Request, res: Response) => {
  const result = await pricebookService.deletePricebookItem(req.params.id);
  res.status(result.success ? 200 : 400).json(result);
});

// Get price for customer (with member discount)
router.get('/pricebook/:id/price', async (req: Request, res: Response) => {
  const isMember = req.query.isMember === 'true';
  const result = await pricebookService.getPriceForCustomer(req.params.id, isMember);
  res.status(result.success ? 200 : 400).json(result);
});

// Bulk update margins
router.post('/pricebook/bulk-update-margins', async (req: Request, res: Response) => {
  const result = await pricebookService.bulkUpdateMargins(
    req.body.trade,
    req.body.category,
    req.body.marginPercent
  );
  res.status(result.success ? 200 : 400).json(result);
});

// Get categories for trade
router.get('/pricebook/categories/:trade', async (req: Request, res: Response) => {
  const result = await pricebookService.getCategoriesForTrade(req.params.trade as any);
  res.status(result.success ? 200 : 400).json(result);
});

// ============================================================================
// SERVICE AGREEMENT ROUTES
// ============================================================================

// Create service agreement
router.post('/service-agreements', async (req: Request, res: Response) => {
  const createStripeSubscription = req.body.createStripeSubscription || false;
  const result = await serviceAgreementService.createServiceAgreement(
    req.body,
    getUserId(req),
    createStripeSubscription
  );
  res.status(result.success ? 201 : 400).json(result);
});

// Get service agreement by ID
router.get('/service-agreements/:id', async (req: Request, res: Response) => {
  const result = await serviceAgreementService.getServiceAgreementById(req.params.id);
  res.status(result.success ? 200 : 404).json(result);
});

// Get service agreements with filters
router.get('/service-agreements', async (req: Request, res: Response) => {
  const filters = {
    customerId: req.query.customerId as string,
    status: req.query.status as any,
    expiringInDays: req.query.expiringInDays
      ? parseInt(req.query.expiringInDays as string)
      : undefined,
    limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
  };
  const result = await serviceAgreementService.getServiceAgreements(filters);
  res.status(result.success ? 200 : 400).json(result);
});

// Update service agreement
router.patch('/service-agreements/:id', async (req: Request, res: Response) => {
  const result = await serviceAgreementService.updateServiceAgreement(req.params.id, req.body);
  res.status(result.success ? 200 : 400).json(result);
});

// Increment visits used
router.post('/service-agreements/:id/increment-visits', async (req: Request, res: Response) => {
  const result = await serviceAgreementService.incrementVisitsUsed(req.params.id);
  res.status(result.success ? 200 : 400).json(result);
});

// Cancel service agreement
router.post('/service-agreements/:id/cancel', async (req: Request, res: Response) => {
  const cancelStripeSubscription = req.body.cancelStripeSubscription || false;
  const result = await serviceAgreementService.cancelServiceAgreement(
    req.params.id,
    req.body.reason,
    cancelStripeSubscription
  );
  res.status(result.success ? 200 : 400).json(result);
});

// Renew service agreement
router.post('/service-agreements/:id/renew', async (req: Request, res: Response) => {
  const result = await serviceAgreementService.renewServiceAgreement(
    req.params.id,
    req.body.newEndDate
  );
  res.status(result.success ? 200 : 400).json(result);
});

// Check visits remaining
router.get('/service-agreements/:id/visits', async (req: Request, res: Response) => {
  const result = await serviceAgreementService.hasVisitsRemaining(req.params.id);
  res.status(result.success ? 200 : 400).json(result);
});

// Get expiring service agreements
router.get('/service-agreements/alerts/expiring', async (req: Request, res: Response) => {
  const days = req.query.days ? parseInt(req.query.days as string) : 30;
  const result = await serviceAgreementService.getExpiringServiceAgreements(days);
  res.status(result.success ? 200 : 400).json(result);
});

// ============================================================================
// GPS ROUTES
// ============================================================================

// Geocode address
router.post('/gps/geocode', async (req: Request, res: Response) => {
  const result = await gpsService.geocodeAddress(req.body.address);
  res.status(result.success ? 200 : 400).json(result);
});

// Reverse geocode
router.post('/gps/reverse-geocode', async (req: Request, res: Response) => {
  const result = await gpsService.reverseGeocode(req.body.latitude, req.body.longitude);
  res.status(result.success ? 200 : 400).json(result);
});

// Calculate travel time
router.post('/gps/travel-time', async (req: Request, res: Response) => {
  const result = await gpsService.calculateTravelTime(req.body.origin, req.body.destination);
  res.status(result.success ? 200 : 400).json(result);
});

// Optimize route
router.post('/gps/optimize-route', async (req: Request, res: Response) => {
  const result = await gpsService.optimizeRoute(req.body);
  res.status(result.success ? 200 : 400).json(result);
});

// Calculate ETA
router.post('/gps/eta', async (req: Request, res: Response) => {
  const currentTime = req.body.currentTime ? new Date(req.body.currentTime) : undefined;
  const result = await gpsService.calculateETA(
    req.body.currentLocation,
    req.body.destination,
    currentTime
  );
  res.status(result.success ? 200 : 400).json(result);
});

// ============================================================================
// COMMUNICATION ROUTES
// ============================================================================

// Log communication
router.post('/communications', async (req: Request, res: Response) => {
  const result = await communicationService.logCommunication(req.body, getUserId(req));
  res.status(result.success ? 201 : 400).json(result);
});

// Get communication by ID
router.get('/communications/:id', async (req: Request, res: Response) => {
  const result = await communicationService.getCommunicationById(req.params.id);
  res.status(result.success ? 200 : 404).json(result);
});

// Get communications with filters
router.get('/communications', async (req: Request, res: Response) => {
  const filters = {
    customerId: req.query.customerId as string,
    jobId: req.query.jobId as string,
    technicianId: req.query.technicianId as string,
    communicationType: req.query.type as any,
    direction: req.query.direction as any,
    startDate: req.query.startDate as string,
    endDate: req.query.endDate as string,
    limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
  };
  const result = await communicationService.getCommunications(filters);
  res.status(result.success ? 200 : 400).json(result);
});

// Get customer communication history
router.get('/customers/:id/communications', async (req: Request, res: Response) => {
  const limit = req.query.limit ? parseInt(req.query.limit as string) : undefined;
  const result = await communicationService.getCustomerHistory(req.params.id, limit);
  res.status(result.success ? 200 : 400).json(result);
});

// Get customer communication stats
router.get('/customers/:id/communication-stats', async (req: Request, res: Response) => {
  const result = await communicationService.getCustomerCommunicationStats(req.params.id);
  res.status(result.success ? 200 : 400).json(result);
});

// Update communication analysis
router.patch('/communications/:id/analysis', async (req: Request, res: Response) => {
  const result = await communicationService.updateCommunicationAnalysis(req.params.id, req.body);
  res.status(result.success ? 200 : 400).json(result);
});

// Send SMS
router.post('/communications/send-sms', async (req: Request, res: Response) => {
  const result = await communicationService.sendSMS(
    req.body.to,
    req.body.message,
    req.body.customerId,
    req.body.jobId
  );
  res.status(result.success ? 201 : 400).json(result);
});

// Send email
router.post('/communications/send-email', async (req: Request, res: Response) => {
  const result = await communicationService.sendEmail(
    req.body.to,
    req.body.subject,
    req.body.body,
    req.body.customerId,
    req.body.jobId
  );
  res.status(result.success ? 201 : 400).json(result);
});

// ============================================================================
// MOBILE APP ROUTES (for Technician Mobile App)
// ============================================================================

// Get today's jobs for mobile technician
router.get('/mobile/technician/:techId/today', async (req: Request, res: Response) => {
  const result = await technicianService.getTodayJobs(req.params.techId);
  res.status(result.success ? 200 : 400).json(result);
});

// Update location from mobile app
router.post('/mobile/technician/:techId/update-location', async (req: Request, res: Response) => {
  const result = await technicianService.updateLocation(req.params.techId, req.body);
  res.status(result.success ? 200 : 400).json(result);
});

// Complete job from mobile app
router.post('/mobile/jobs/:jobId/complete', async (req: Request, res: Response) => {
  const result = await jobService.completeJob(
    {
      jobId: req.params.jobId,
      workPerformed: req.body.workPerformed,
      diagnosis: req.body.diagnosis,
      technicianNotes: req.body.technicianNotes,
      signature: req.body.signature,
      photosBefore: req.body.photosBefore,
      photosAfter: req.body.photosAfter,
    },
    getUserId(req)
  );
  res.status(result.success ? 200 : 400).json(result);
});

// Collect payment from mobile app
router.post('/mobile/jobs/:jobId/collect-payment', async (req: Request, res: Response) => {
  const paymentData = {
    ...req.body,
    jobId: req.params.jobId,
    technicianId: req.body.technicianId,
  };
  const result = await paymentService.createPayment(paymentData, getUserId(req));
  res.status(result.success ? 201 : 400).json(result);
});

export default router;
