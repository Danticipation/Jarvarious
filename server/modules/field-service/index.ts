// TradeFlow Module - Main Entry Point
// Trade service management for HVAC, plumbing, electrical, and other field services

import { Router } from 'express';

// Export all services
export { customerService } from './services/customerService';
export { technicianService } from './services/technicianService';
export { jobService } from './services/jobService';
export { dispatchService } from './services/dispatchService';
export { estimateService } from './services/estimateService';
export { aiService } from './services/aiService';
export { paymentService } from './services/paymentService';
export { inventoryService } from './services/inventoryService';
export { pricebookService } from './services/pricebookService';
export { serviceAgreementService } from './services/serviceAgreementService';
export { gpsService } from './services/gpsService';
export { communicationService } from './services/communicationService';

// Export types
export * from './types';
export * from './constants';

// Export Airtable helpers
export {
  Tables,
  fetchAllRecords,
  findRecordById,
  createRecord,
  updateRecord,
  deleteRecord,
  healthCheck,
} from './services/fieldServiceAirtable';

/**
 * Initialize TradeFlow Module
 * Registers routes, sets up WebSocket server, and initializes services
 */
export async function initializeFieldServiceModule(app: any, server: any): Promise<any> {
  console.log('🔧 TradeFlow module initialization pending - services are being implemented');

  // Phase 10: Will register routes and WebSocket here
  //  app.use('/api/tradeflow', tradeflowRoutes);

  // Phase 10: Will set up WebSocket server here

  // Register API routes (Phase 6)
  const routes = await import('./routes');
  const router = Router();
  router.use(routes.default);

  // WebSocket already integrated in dispatchService
  // No separate WebSocket setup needed - dispatchService broadcasts via jobService events

  console.log('✅ TradeFlow module initialized');

  return router;
}
