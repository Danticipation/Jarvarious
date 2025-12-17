// Field Service Module - Main Entry Point
// This will be fully implemented in Phase 10 after all services are created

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
 * Initialize Field Service Module
 * Registers routes, sets up WebSocket server, and initializes services
 */
export async function initFieldServiceModule(app: Express, server: Server): Promise<void> {
  console.log('🏗️  Field Service module initialization pending - services are being implemented');

  // Phase 10: Will register routes and WebSocket here
  //  app.use('/api/field-service', fieldServiceRoutes);

  // Phase 10: Will set up WebSocket server here

  // Register API routes (Phase 6)
  const routes = await import('./routes');
  router.use(routes.default);

  // WebSocket already integrated in dispatchService
  // No separate WebSocket setup needed - dispatchService broadcasts via jobService events

  console.log('✅ Field Service module initialized');

  return router;
}

export * from './types';
export * from './constants';
