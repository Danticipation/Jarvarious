// Field Service Module - Entry Point
// Module initialization, exports, and route registration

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
 * Initialize Field Service module
 * Sets up routes, WebSocket handlers, and event listeners
 */
export async function initializeFieldServiceModule(app: any, io?: any): Promise<Router> {
  const router = Router();

  // Health check endpoint
  router.get('/health', async (req, res) => {
    const { healthCheck } = await import('./services/fieldServiceAirtable');
    const health = await healthCheck();

    res.json({
      module: 'field-service',
      status: health.connected ? 'healthy' : 'unhealthy',
      ...health,
    });
  });

  // Register API routes (Phase 6)
  const routes = await import('./routes');
  router.use(routes.default);

  // WebSocket already integrated in dispatchService
  // No separate WebSocket setup needed - dispatchService broadcasts via jobService events

  console.log('✅ Field Service module initialized');

  return router;
}

export default initializeFieldServiceModule;
