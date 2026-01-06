/**
 * TradeFlo API Routes Index
 *
 * Aggregates all TradeFlo routes under /api/tradeflo
 *
 * Route Structure:
 * - /api/tradeflo/auth - Authentication (login, register, logout, refresh)
 * - /api/tradeflo/companies - Company management
 * - /api/tradeflo/users - User management
 * - /api/tradeflo/customers - Customer and property management
 *
 * Security:
 * - Rate limiting applied at server level
 * - All routes except auth require JWT authentication
 * - Tenant isolation enforced on all data access
 */

import { Router } from 'express';
import authRoutes from './auth.js';
import companyRoutes from './companies.js';
import userRoutes from './users.js';
import customerRoutes from './customers.js';
import estimateRoutes from './estimates.js';
import pricebookRoutes from './pricebook.js';
import jobRoutes from './jobs.js';
import invoiceRoutes from './invoices.js';
import schedulingRoutes from './scheduling.js';
import analyticsRoutes from './analytics.js';
import inventoryRoutes from './inventory.js';
import serviceAgreementRoutes from './service-agreements.js';
import communicationsRoutes from './communications.js';
import equipmentRoutes from './equipment.js';

const router = Router();

// Health check for TradeFlo API
router.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    service: 'TradeFlo API',
    timestamp: new Date().toISOString(),
    version: '2.0.0',
  });
});

// Mount route modules
router.use('/auth', authRoutes);
router.use('/companies', companyRoutes);
router.use('/users', userRoutes);
router.use('/customers', customerRoutes);
router.use('/estimates', estimateRoutes);
router.use('/pricebook', pricebookRoutes);
router.use('/jobs', jobRoutes);
router.use('/invoices', invoiceRoutes);
router.use('/scheduling', schedulingRoutes);
router.use('/analytics', analyticsRoutes);
router.use('/inventory', inventoryRoutes);
router.use('/service-agreements', serviceAgreementRoutes);
router.use('/communications', communicationsRoutes);
router.use('/equipment', equipmentRoutes);

export default router;
