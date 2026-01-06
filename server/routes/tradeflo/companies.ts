/**
 * TradeFlo Companies API
 *
 * Handles company management (multi-tenant organizations)
 *
 * Features:
 * - CRUD operations with tenant isolation
 * - Company settings management
 * - Subscription and billing information
 * - Business profile and branding
 *
 * Security:
 * - JWT authentication required
 * - Role-based access control (owner/admin only for modifications)
 * - Tenant isolation enforced
 */

import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { db } from '../../db/tradeflo';
import { companies, type Company, type CompanySettings } from '../../db/schema/tradeflo';
import { eq, and, isNull, sql, desc } from 'drizzle-orm';
import { authenticate, requireRole, requireCompanyAccess } from '../../middleware/auth.tradeflo';
import { fromZodError } from 'zod-validation-error';

const router = Router();

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

const createCompanySchema = z.object({
  name: z.string().min(2, 'Company name must be at least 2 characters').max(255),
  businessType: z.enum([
    'roofing', 'plumbing', 'hvac', 'electrical', 'carpentry', 'painting',
    'landscaping', 'cleaning', 'pest_control', 'appliance_repair', 'general_contractor', 'other'
  ]),
  email: z.string().email(),
  phone: z.string().min(10).max(20),
  address: z.string().max(500).optional(),
  city: z.string().max(100).optional(),
  state: z.string().length(2).optional(),
  zipCode: z.string().max(10).optional(),
  website: z.string().url().optional(),
  logoUrl: z.string().url().optional(),
  timezone: z.string().default('America/New_York'),
  subscriptionTier: z.enum(['trial', 'starter', 'professional', 'enterprise']).default('trial'),
});

const updateCompanySchema = z.object({
  name: z.string().min(2).max(255).optional(),
  email: z.string().email().optional(),
  phone: z.string().min(10).max(20).optional(),
  address: z.string().max(500).optional(),
  city: z.string().max(100).optional(),
  state: z.string().length(2).optional(),
  zipCode: z.string().max(10).optional(),
  website: z.string().url().optional(),
  logoUrl: z.string().url().optional(),
  timezone: z.string().optional(),
  taxId: z.string().max(50).optional(),
  licenseNumber: z.string().max(100).optional(),
  insuranceNumber: z.string().max(100).optional(),
});

const updateSettingsSchema = z.object({
  features: z.object({
    schedulingEnabled: z.boolean().optional(),
    invoicingEnabled: z.boolean().optional(),
    inventoryEnabled: z.boolean().optional(),
    aiEnabled: z.boolean().optional(),
    mobileAppEnabled: z.boolean().optional(),
    customerPortalEnabled: z.boolean().optional(),
  }).optional(),
  notifications: z.object({
    emailNotifications: z.boolean().optional(),
    smsNotifications: z.boolean().optional(),
    pushNotifications: z.boolean().optional(),
  }).optional(),
  branding: z.object({
    primaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
    secondaryColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
    accentColor: z.string().regex(/^#[0-9A-Fa-f]{6}$/).optional(),
  }).optional(),
  scheduling: z.object({
    defaultJobDuration: z.number().min(15).max(480).optional(),
    workingHours: z.object({
      start: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).optional(),
      end: z.string().regex(/^([0-1]?[0-9]|2[0-3]):[0-5][0-9]$/).optional(),
    }).optional(),
    workingDays: z.array(z.number().min(0).max(6)).optional(),
  }).optional(),
  payments: z.object({
    acceptCash: z.boolean().optional(),
    acceptCheck: z.boolean().optional(),
    acceptCard: z.boolean().optional(),
    acceptACH: z.boolean().optional(),
    depositRequired: z.boolean().optional(),
    depositPercentage: z.number().min(0).max(100).optional(),
  }).optional(),
  invoicing: z.object({
    invoicePrefix: z.string().max(10).optional(),
    invoiceNumberStart: z.number().min(1).optional(),
    paymentTerms: z.number().min(0).max(365).optional(),
    lateFeePercentage: z.number().min(0).max(50).optional(),
  }).optional(),
});

// ============================================================================
// ENDPOINTS
// ============================================================================

/**
 * GET /api/tradeflo/companies
 * List companies (system admin) or get current user's company
 */
router.get('/', authenticate, async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // For now, users can only see their own company
    // In the future, super admins might see all companies
    const [company] = await db
      .select()
      .from(companies)
      .where(
        and(
          eq(companies.id, req.user.companyId),
          isNull(companies.deletedAt)
        )
      )
      .limit(1);

    if (!company) {
      return res.status(404).json({ error: 'Company not found' });
    }

    res.json(company);
  } catch (error) {
    console.error('Error fetching companies:', error);
    res.status(500).json({ error: 'Failed to fetch companies' });
  }
});

/**
 * GET /api/tradeflo/companies/:id
 * Get specific company by ID
 */
router.get('/:id', authenticate, requireCompanyAccess, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Enforce tenant isolation - users can only access their own company
    if (id !== req.user.companyId) {
      return res.status(403).json({ error: 'Access denied to this company' });
    }

    const [company] = await db
      .select()
      .from(companies)
      .where(
        and(
          eq(companies.id, id),
          isNull(companies.deletedAt)
        )
      )
      .limit(1);

    if (!company) {
      return res.status(404).json({ error: 'Company not found' });
    }

    res.json(company);
  } catch (error) {
    console.error('Error fetching company:', error);
    res.status(500).json({ error: 'Failed to fetch company' });
  }
});

/**
 * POST /api/tradeflo/companies
 * Create new company (typically during registration)
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    // Validate request body
    const validationResult = createCompanySchema.safeParse(req.body);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const data = validationResult.data;

    // Create company
    const [newCompany] = await db
      .insert(companies)
      .values({
        name: data.name,
        businessType: data.businessType as any,
        email: data.email,
        phone: data.phone,
        address: data.address,
        city: data.city,
        state: data.state,
        zipCode: data.zipCode,
        website: data.website,
        logoUrl: data.logoUrl,
        timezone: data.timezone,
        subscriptionTier: data.subscriptionTier as any,
        subscriptionStatus: 'trial',
        trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14 days trial
        settings: {
          features: {
            schedulingEnabled: true,
            invoicingEnabled: true,
            inventoryEnabled: true,
            aiEnabled: true,
            mobileAppEnabled: true,
            customerPortalEnabled: true,
          },
          notifications: {
            emailNotifications: true,
            smsNotifications: false,
            pushNotifications: true,
          },
          branding: {
            primaryColor: '#3B82F6',
            secondaryColor: '#1E40AF',
            accentColor: '#F59E0B',
          },
          scheduling: {
            defaultJobDuration: 60,
            workingHours: {
              start: '08:00',
              end: '17:00',
            },
            workingDays: [1, 2, 3, 4, 5], // Monday-Friday
          },
          payments: {
            acceptCash: true,
            acceptCheck: true,
            acceptCard: true,
            acceptACH: true,
            depositRequired: false,
            depositPercentage: 0,
          },
          invoicing: {
            invoicePrefix: 'INV',
            invoiceNumberStart: 1000,
            paymentTerms: 30,
            lateFeePercentage: 0,
          },
        },
      })
      .returning();

    res.status(201).json(newCompany);
  } catch (error) {
    console.error('Error creating company:', error);
    res.status(500).json({ error: 'Failed to create company' });
  }
});

/**
 * PATCH /api/tradeflo/companies/:id
 * Update company information
 */
router.patch('/:id', authenticate, requireRole('owner', 'admin'), async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Enforce tenant isolation
    if (id !== req.user.companyId) {
      return res.status(403).json({ error: 'Access denied to this company' });
    }

    // Validate request body
    const validationResult = updateCompanySchema.safeParse(req.body);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const data = validationResult.data;

    // Check if company exists
    const [existingCompany] = await db
      .select()
      .from(companies)
      .where(
        and(
          eq(companies.id, id),
          isNull(companies.deletedAt)
        )
      )
      .limit(1);

    if (!existingCompany) {
      return res.status(404).json({ error: 'Company not found' });
    }

    // Update company
    const [updatedCompany] = await db
      .update(companies)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(companies.id, id))
      .returning();

    res.json(updatedCompany);
  } catch (error) {
    console.error('Error updating company:', error);
    res.status(500).json({ error: 'Failed to update company' });
  }
});

/**
 * PUT /api/tradeflo/companies/:id/settings
 * Update company settings (merge with existing)
 */
router.put('/:id/settings', authenticate, requireRole('owner', 'admin'), async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Enforce tenant isolation
    if (id !== req.user.companyId) {
      return res.status(403).json({ error: 'Access denied to this company' });
    }

    // Validate request body
    const validationResult = updateSettingsSchema.safeParse(req.body);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const newSettings = validationResult.data;

    // Get existing company
    const [existingCompany] = await db
      .select()
      .from(companies)
      .where(
        and(
          eq(companies.id, id),
          isNull(companies.deletedAt)
        )
      )
      .limit(1);

    if (!existingCompany) {
      return res.status(404).json({ error: 'Company not found' });
    }

    // Merge settings (deep merge)
    const mergedSettings: CompanySettings = {
      ...existingCompany.settings,
      features: {
        ...(existingCompany.settings as CompanySettings).features,
        ...newSettings.features,
      },
      notifications: {
        ...(existingCompany.settings as CompanySettings).notifications,
        ...newSettings.notifications,
      },
      branding: {
        ...(existingCompany.settings as CompanySettings).branding,
        ...newSettings.branding,
      },
      scheduling: {
        ...(existingCompany.settings as CompanySettings).scheduling,
        ...(newSettings.scheduling && {
          defaultJobDuration: newSettings.scheduling.defaultJobDuration ?? (existingCompany.settings as CompanySettings).scheduling.defaultJobDuration,
          workingHours: {
            ...(existingCompany.settings as CompanySettings).scheduling.workingHours,
            ...newSettings.scheduling.workingHours,
          },
          workingDays: newSettings.scheduling.workingDays ?? (existingCompany.settings as CompanySettings).scheduling.workingDays,
        }),
      },
      payments: {
        ...(existingCompany.settings as CompanySettings).payments,
        ...newSettings.payments,
      },
      invoicing: {
        ...(existingCompany.settings as CompanySettings).invoicing,
        ...newSettings.invoicing,
      },
    };

    // Update company settings
    const [updatedCompany] = await db
      .update(companies)
      .set({
        settings: mergedSettings,
        updatedAt: new Date(),
      })
      .where(eq(companies.id, id))
      .returning();

    res.json(updatedCompany);
  } catch (error) {
    console.error('Error updating company settings:', error);
    res.status(500).json({ error: 'Failed to update company settings' });
  }
});

/**
 * DELETE /api/tradeflo/companies/:id
 * Soft delete company (owner only)
 */
router.delete('/:id', authenticate, requireRole('owner'), async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Enforce tenant isolation
    if (id !== req.user.companyId) {
      return res.status(403).json({ error: 'Access denied to this company' });
    }

    // Check if company exists
    const [existingCompany] = await db
      .select()
      .from(companies)
      .where(
        and(
          eq(companies.id, id),
          isNull(companies.deletedAt)
        )
      )
      .limit(1);

    if (!existingCompany) {
      return res.status(404).json({ error: 'Company not found' });
    }

    // Soft delete company
    await db
      .update(companies)
      .set({
        deletedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(companies.id, id));

    res.status(204).send();
  } catch (error) {
    console.error('Error deleting company:', error);
    res.status(500).json({ error: 'Failed to delete company' });
  }
});

/**
 * GET /api/tradeflo/companies/:id/stats
 * Get company statistics
 */
router.get('/:id/stats', authenticate, requireCompanyAccess, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Enforce tenant isolation
    if (id !== req.user.companyId) {
      return res.status(403).json({ error: 'Access denied to this company' });
    }

    // Get company stats (placeholder - will be implemented when other tables are available)
    const stats = {
      totalUsers: 0,
      totalCustomers: 0,
      totalJobs: 0,
      totalRevenue: 0,
      activeJobs: 0,
      completedJobs: 0,
      pendingInvoices: 0,
    };

    res.json(stats);
  } catch (error) {
    console.error('Error fetching company stats:', error);
    res.status(500).json({ error: 'Failed to fetch company statistics' });
  }
});

// ============================================================================
// EXPORTS
// ============================================================================

export default router;
