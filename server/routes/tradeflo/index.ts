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
import authRoutes from './auth';
import companyRoutes from './companies';
import userRoutes from './users';
import customerRoutes from './customers';
import estimateRoutes from './estimates';
import pricebookRoutes from './pricebook';
import jobRoutes from './jobs';
import invoiceRoutes from './invoices';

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

export default router;
