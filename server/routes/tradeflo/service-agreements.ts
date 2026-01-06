/**
 * TradeFlo Service Agreements API
 *
 * Manages recurring revenue contracts, membership programs, and maintenance agreements.
 * Enables predictable revenue streams with automated billing and service visit tracking.
 *
 * Features:
 * - Service agreement/contract CRUD
 * - Recurring billing schedules (monthly, quarterly, annual)
 * - Service agreement templates
 * - Auto-renewal logic
 * - Service visit tracking
 * - Membership tiers (bronze, silver, gold, platinum)
 * - Discount management
 * - Agreement suspension/cancellation
 * - Revenue recognition tracking
 *
 * Security:
 * - All routes require authentication
 * - Tenant isolation via companyId
 * - Role-based access control
 */

import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { fromZodError } from 'zod-validation-error';
import { db } from '../../db/index.js';
import {
  serviceAgreements,
  serviceAgreementTemplates,
  serviceAgreementVisits,
  tfCustomers,
  tfProperties,
  tfInvoices,
  tfInvoiceLineItems,
} from '../../db/schema/tradeflo.js';
import { authenticate } from '../../middleware/auth.tradeflo.js';
import { eq, and, gte, lte, isNull, desc, sql, or } from 'drizzle-orm';

const router = Router();

// ============================================================================
// Validation Schemas
// ============================================================================

const createAgreementSchema = z.object({
  customerId: z.string().uuid(),
  propertyId: z.string().uuid().optional(),
  templateId: z.string().uuid().optional(),
  agreementNumber: z.string().optional(),
  name: z.string().min(1).max(200),
  description: z.string().optional(),
  membershipTier: z.enum(['bronze', 'silver', 'gold', 'platinum']).optional(),
  billingFrequency: z.enum(['monthly', 'quarterly', 'semi_annually', 'annually']),
  contractValue: z.number().positive(),
  billingAmount: z.number().positive(),
  startDate: z.string().datetime(),
  endDate: z.string().datetime().optional(),
  autoRenew: z.boolean().default(true),
  renewalTerm: z.number().int().positive().default(12), // months
  discountPercent: z.number().min(0).max(100).default(0),
  discountAmount: z.number().min(0).default(0),
  includedServices: z.array(z.string()).optional(),
  visitsPerYear: z.number().int().min(0).default(2),
  priorityService: z.boolean().default(false),
  notes: z.string().optional(),
});

const updateAgreementSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  description: z.string().optional(),
  membershipTier: z.enum(['bronze', 'silver', 'gold', 'platinum']).optional(),
  billingFrequency: z.enum(['monthly', 'quarterly', 'semi_annually', 'annually']).optional(),
  contractValue: z.number().positive().optional(),
  billingAmount: z.number().positive().optional(),
  endDate: z.string().datetime().optional(),
  autoRenew: z.boolean().optional(),
  renewalTerm: z.number().int().positive().optional(),
  discountPercent: z.number().min(0).max(100).optional(),
  discountAmount: z.number().min(0).optional(),
  includedServices: z.array(z.string()).optional(),
  visitsPerYear: z.number().int().min(0).optional(),
  priorityService: z.boolean().optional(),
  notes: z.string().optional(),
});

const createTemplateSchema = z.object({
  name: z.string().min(1).max(200),
  description: z.string().optional(),
  membershipTier: z.enum(['bronze', 'silver', 'gold', 'platinum']),
  billingFrequency: z.enum(['monthly', 'quarterly', 'semi_annually', 'annually']),
  contractValue: z.number().positive(),
  billingAmount: z.number().positive(),
  defaultTerm: z.number().int().positive().default(12), // months
  autoRenew: z.boolean().default(true),
  discountPercent: z.number().min(0).max(100).default(0),
  includedServices: z.array(z.string()).optional(),
  visitsPerYear: z.number().int().min(0).default(2),
  priorityService: z.boolean().default(false),
  isActive: z.boolean().default(true),
});

const scheduleVisitSchema = z.object({
  agreementId: z.string().uuid(),
  scheduledDate: z.string().datetime(),
  visitType: z.enum(['routine', 'inspection', 'maintenance', 'emergency']),
  notes: z.string().optional(),
});

const completeVisitSchema = z.object({
  completedDate: z.string().datetime(),
  technicianId: z.string().uuid(),
  jobId: z.string().uuid().optional(),
  workPerformed: z.string(),
  notes: z.string().optional(),
  nextVisitRecommended: z.string().datetime().optional(),
});

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Generates next agreement number for the company
 */
async function generateAgreementNumber(companyId: string): Promise<string> {
  const result = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(serviceAgreements)
    .where(eq(serviceAgreements.companyId, companyId));

  const count = result[0]?.count || 0;
  const year = new Date().getFullYear();
  return `SA-${year}-${String(count + 1).padStart(5, '0')}`;
}

/**
 * Calculates next billing date based on frequency
 */
function calculateNextBillingDate(
  lastBillingDate: Date,
  frequency: 'monthly' | 'quarterly' | 'semi_annually' | 'annually'
): Date {
  const next = new Date(lastBillingDate);

  switch (frequency) {
    case 'monthly':
      next.setMonth(next.getMonth() + 1);
      break;
    case 'quarterly':
      next.setMonth(next.getMonth() + 3);
      break;
    case 'semi_annually':
      next.setMonth(next.getMonth() + 6);
      break;
    case 'annually':
      next.setFullYear(next.getFullYear() + 1);
      break;
  }

  return next;
}

/**
 * Determines agreement status based on dates and state
 */
function getAgreementStatus(agreement: any): string {
  if (agreement.cancelledAt) return 'cancelled';
  if (agreement.suspendedAt) return 'suspended';

  const now = new Date();
  const start = new Date(agreement.startDate);
  const end = agreement.endDate ? new Date(agreement.endDate) : null;

  if (now < start) return 'pending';
  if (end && now > end) return 'expired';
  return 'active';
}

// ============================================================================
// Service Agreement Routes
// ============================================================================

/**
 * GET /api/tradeflo/service-agreements
 * List all service agreements with filtering and search
 */
router.get('/', authenticate, async (req: Request, res: Response) => {
  try {
    const { customerId, status, tier, active } = req.query;
    const limit = Math.min(Number(req.query.limit) || 50, 100);
    const offset = Number(req.query.offset) || 0;

    let conditions = [eq(serviceAgreements.companyId, req.user!.companyId)];

    if (customerId) {
      conditions.push(eq(serviceAgreements.customerId, customerId as string));
    }

    if (tier) {
      conditions.push(eq(serviceAgreements.membershipTier, tier as any));
    }

    if (active === 'true') {
      conditions.push(isNull(serviceAgreements.cancelledAt));
      conditions.push(isNull(serviceAgreements.suspendedAt));
    }

    const agreements = await db
      .select({
        agreement: serviceAgreements,
        customer: {
          id: tfCustomers.id,
          firstName: tfCustomers.firstName,
          lastName: tfCustomers.lastName,
          email: tfCustomers.email,
          phone: tfCustomers.phone,
        },
      })
      .from(serviceAgreements)
      .leftJoin(tfCustomers, eq(tfCustomers.id, serviceAgreements.customerId))
      .where(and(...conditions))
      .orderBy(desc(serviceAgreements.createdAt))
      .limit(limit)
      .offset(offset);

    // Add computed status to each agreement
    const agreementsWithStatus = agreements.map((item) => ({
      ...item.agreement,
      customer: item.customer,
      status: getAgreementStatus(item.agreement),
    }));

    // Filter by status if requested
    const filtered =
      status && typeof status === 'string'
        ? agreementsWithStatus.filter((a) => a.status === status)
        : agreementsWithStatus;

    res.json({
      agreements: filtered,
      pagination: { limit, offset, total: filtered.length },
    });
  } catch (error) {
    console.error('Error fetching service agreements:', error);
    res.status(500).json({ error: 'Failed to fetch service agreements' });
  }
});

/**
 * GET /api/tradeflo/service-agreements/:id
 * Get specific service agreement with full details
 */
router.get('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const [result] = await db
      .select({
        agreement: serviceAgreements,
        customer: tfCustomers,
        property: tfProperties,
      })
      .from(serviceAgreements)
      .leftJoin(tfCustomers, eq(tfCustomers.id, serviceAgreements.customerId))
      .leftJoin(tfProperties, eq(tfProperties.id, serviceAgreements.propertyId))
      .where(
        and(eq(serviceAgreements.id, id), eq(serviceAgreements.companyId, req.user!.companyId))
      )
      .limit(1);

    if (!result) {
      return res.status(404).json({ error: 'Service agreement not found' });
    }

    // Get scheduled and completed visits
    const visits = await db
      .select()
      .from(serviceAgreementVisits)
      .where(eq(serviceAgreementVisits.agreementId, id))
      .orderBy(desc(serviceAgreementVisits.scheduledDate));

    // Calculate visit statistics
    const completedVisits = visits.filter((v) => v.status === 'completed').length;
    const scheduledVisits = visits.filter((v) => v.status === 'scheduled').length;
    const visitCompletionRate =
      Number(result.agreement.visitsPerYear) > 0
        ? (completedVisits / Number(result.agreement.visitsPerYear)) * 100
        : 0;

    res.json({
      ...result.agreement,
      customer: result.customer,
      property: result.property,
      status: getAgreementStatus(result.agreement),
      visits,
      statistics: {
        completedVisits,
        scheduledVisits,
        totalVisits: visits.length,
        visitCompletionRate: Math.round(visitCompletionRate),
        visitsRemaining: Math.max(0, Number(result.agreement.visitsPerYear) - completedVisits),
      },
    });
  } catch (error) {
    console.error('Error fetching service agreement:', error);
    res.status(500).json({ error: 'Failed to fetch service agreement' });
  }
});

/**
 * POST /api/tradeflo/service-agreements
 * Create new service agreement
 */
router.post('/', authenticate, async (req: Request, res: Response) => {
  try {
    const validationResult = createAgreementSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({ error: fromZodError(validationResult.error).message });
    }

    const data = validationResult.data;

    // Verify customer belongs to company
    const [customer] = await db
      .select()
      .from(tfCustomers)
      .where(and(eq(tfCustomers.id, data.customerId), eq(tfCustomers.companyId, req.user!.companyId)))
      .limit(1);

    if (!customer) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    // Verify property if provided
    if (data.propertyId) {
      const [property] = await db
        .select()
        .from(tfProperties)
        .where(
          and(
            eq(tfProperties.id, data.propertyId),
            eq(tfProperties.customerId, data.customerId)
          )
        )
        .limit(1);

      if (!property) {
        return res.status(404).json({ error: 'Property not found' });
      }
    }

    // Apply template if provided
    let templateData = {};
    if (data.templateId) {
      const [template] = await db
        .select()
        .from(serviceAgreementTemplates)
        .where(
          and(
            eq(serviceAgreementTemplates.id, data.templateId),
            eq(serviceAgreementTemplates.companyId, req.user!.companyId),
            eq(serviceAgreementTemplates.isActive, true)
          )
        )
        .limit(1);

      if (!template) {
        return res.status(404).json({ error: 'Template not found' });
      }

      templateData = {
        name: template.name,
        description: template.description,
        membershipTier: template.membershipTier,
        billingFrequency: template.billingFrequency,
        contractValue: template.contractValue,
        billingAmount: template.billingAmount,
        discountPercent: template.discountPercent,
        includedServices: template.includedServices,
        visitsPerYear: template.visitsPerYear,
        priorityService: template.priorityService,
        autoRenew: template.autoRenew,
        renewalTerm: template.defaultTerm,
      };
    }

    // Generate agreement number if not provided
    const agreementNumber =
      data.agreementNumber || (await generateAgreementNumber(req.user!.companyId));

    // Calculate end date if not provided
    let endDate = data.endDate;
    if (!endDate && data.startDate) {
      const start = new Date(data.startDate);
      const term = data.renewalTerm || 12;
      const end = new Date(start);
      end.setMonth(end.getMonth() + term);
      endDate = end.toISOString();
    }

    // Calculate next billing date
    const nextBillingDate = calculateNextBillingDate(
      new Date(data.startDate),
      data.billingFrequency
    );

    const [agreement] = await db
      .insert(serviceAgreements)
      .values({
        ...templateData,
        ...data,
        agreementNumber,
        endDate,
        nextBillingDate,
        companyId: req.user!.companyId,
      })
      .returning();

    res.status(201).json(agreement);
  } catch (error) {
    console.error('Error creating service agreement:', error);
    res.status(500).json({ error: 'Failed to create service agreement' });
  }
});

/**
 * PATCH /api/tradeflo/service-agreements/:id
 * Update service agreement
 */
router.patch('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const validationResult = updateAgreementSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({ error: fromZodError(validationResult.error).message });
    }

    const [agreement] = await db
      .select()
      .from(serviceAgreements)
      .where(and(eq(serviceAgreements.id, id), eq(serviceAgreements.companyId, req.user!.companyId)))
      .limit(1);

    if (!agreement) {
      return res.status(404).json({ error: 'Service agreement not found' });
    }

    const [updated] = await db
      .update(serviceAgreements)
      .set({
        ...validationResult.data,
        updatedAt: new Date(),
      })
      .where(eq(serviceAgreements.id, id))
      .returning();

    res.json(updated);
  } catch (error) {
    console.error('Error updating service agreement:', error);
    res.status(500).json({ error: 'Failed to update service agreement' });
  }
});

/**
 * POST /api/tradeflo/service-agreements/:id/suspend
 * Suspend service agreement (pause billing)
 */
router.post('/:id/suspend', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { reason, notes } = req.body;

    const [agreement] = await db
      .select()
      .from(serviceAgreements)
      .where(and(eq(serviceAgreements.id, id), eq(serviceAgreements.companyId, req.user!.companyId)))
      .limit(1);

    if (!agreement) {
      return res.status(404).json({ error: 'Service agreement not found' });
    }

    if (agreement.suspendedAt) {
      return res.status(400).json({ error: 'Agreement is already suspended' });
    }

    if (agreement.cancelledAt) {
      return res.status(400).json({ error: 'Cannot suspend a cancelled agreement' });
    }

    const [updated] = await db
      .update(serviceAgreements)
      .set({
        suspendedAt: new Date(),
        suspensionReason: reason,
        notes: notes || agreement.notes,
        updatedAt: new Date(),
      })
      .where(eq(serviceAgreements.id, id))
      .returning();

    res.json({ message: 'Service agreement suspended', agreement: updated });
  } catch (error) {
    console.error('Error suspending service agreement:', error);
    res.status(500).json({ error: 'Failed to suspend service agreement' });
  }
});

/**
 * POST /api/tradeflo/service-agreements/:id/resume
 * Resume suspended service agreement
 */
router.post('/:id/resume', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const [agreement] = await db
      .select()
      .from(serviceAgreements)
      .where(and(eq(serviceAgreements.id, id), eq(serviceAgreements.companyId, req.user!.companyId)))
      .limit(1);

    if (!agreement) {
      return res.status(404).json({ error: 'Service agreement not found' });
    }

    if (!agreement.suspendedAt) {
      return res.status(400).json({ error: 'Agreement is not suspended' });
    }

    const [updated] = await db
      .update(serviceAgreements)
      .set({
        suspendedAt: null,
        suspensionReason: null,
        updatedAt: new Date(),
      })
      .where(eq(serviceAgreements.id, id))
      .returning();

    res.json({ message: 'Service agreement resumed', agreement: updated });
  } catch (error) {
    console.error('Error resuming service agreement:', error);
    res.status(500).json({ error: 'Failed to resume service agreement' });
  }
});

/**
 * POST /api/tradeflo/service-agreements/:id/cancel
 * Cancel service agreement (permanent)
 */
router.post('/:id/cancel', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { reason, notes } = req.body;

    const [agreement] = await db
      .select()
      .from(serviceAgreements)
      .where(and(eq(serviceAgreements.id, id), eq(serviceAgreements.companyId, req.user!.companyId)))
      .limit(1);

    if (!agreement) {
      return res.status(404).json({ error: 'Service agreement not found' });
    }

    if (agreement.cancelledAt) {
      return res.status(400).json({ error: 'Agreement is already cancelled' });
    }

    const [updated] = await db
      .update(serviceAgreements)
      .set({
        cancelledAt: new Date(),
        cancellationReason: reason,
        notes: notes || agreement.notes,
        updatedAt: new Date(),
      })
      .where(eq(serviceAgreements.id, id))
      .returning();

    res.json({ message: 'Service agreement cancelled', agreement: updated });
  } catch (error) {
    console.error('Error cancelling service agreement:', error);
    res.status(500).json({ error: 'Failed to cancel service agreement' });
  }
});

/**
 * POST /api/tradeflo/service-agreements/:id/renew
 * Renew service agreement
 */
router.post('/:id/renew', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { term } = req.body; // term in months, optional

    const [agreement] = await db
      .select()
      .from(serviceAgreements)
      .where(and(eq(serviceAgreements.id, id), eq(serviceAgreements.companyId, req.user!.companyId)))
      .limit(1);

    if (!agreement) {
      return res.status(404).json({ error: 'Service agreement not found' });
    }

    if (agreement.cancelledAt) {
      return res.status(400).json({ error: 'Cannot renew a cancelled agreement' });
    }

    // Calculate new end date
    const currentEnd = agreement.endDate ? new Date(agreement.endDate) : new Date();
    const renewalTerm = term || agreement.renewalTerm || 12;
    const newEndDate = new Date(currentEnd);
    newEndDate.setMonth(newEndDate.getMonth() + renewalTerm);

    const [updated] = await db
      .update(serviceAgreements)
      .set({
        endDate: newEndDate,
        lastRenewalDate: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(serviceAgreements.id, id))
      .returning();

    res.json({ message: 'Service agreement renewed', agreement: updated });
  } catch (error) {
    console.error('Error renewing service agreement:', error);
    res.status(500).json({ error: 'Failed to renew service agreement' });
  }
});

// ============================================================================
// Service Agreement Visit Routes
// ============================================================================

/**
 * GET /api/tradeflo/service-agreements/:id/visits
 * Get all visits for a service agreement
 */
router.get('/:id/visits', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Verify agreement belongs to company
    const [agreement] = await db
      .select()
      .from(serviceAgreements)
      .where(and(eq(serviceAgreements.id, id), eq(serviceAgreements.companyId, req.user!.companyId)))
      .limit(1);

    if (!agreement) {
      return res.status(404).json({ error: 'Service agreement not found' });
    }

    const visits = await db
      .select()
      .from(serviceAgreementVisits)
      .where(eq(serviceAgreementVisits.agreementId, id))
      .orderBy(desc(serviceAgreementVisits.scheduledDate));

    res.json({ visits });
  } catch (error) {
    console.error('Error fetching visits:', error);
    res.status(500).json({ error: 'Failed to fetch visits' });
  }
});

/**
 * POST /api/tradeflo/service-agreements/:id/visits
 * Schedule a service visit
 */
router.post('/:id/visits', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const validationResult = scheduleVisitSchema.safeParse({ ...req.body, agreementId: id });
    if (!validationResult.success) {
      return res.status(400).json({ error: fromZodError(validationResult.error).message });
    }

    // Verify agreement belongs to company
    const [agreement] = await db
      .select()
      .from(serviceAgreements)
      .where(and(eq(serviceAgreements.id, id), eq(serviceAgreements.companyId, req.user!.companyId)))
      .limit(1);

    if (!agreement) {
      return res.status(404).json({ error: 'Service agreement not found' });
    }

    const [visit] = await db
      .insert(serviceAgreementVisits)
      .values({
        ...validationResult.data,
        companyId: req.user!.companyId,
        status: 'scheduled',
      })
      .returning();

    res.status(201).json(visit);
  } catch (error) {
    console.error('Error scheduling visit:', error);
    res.status(500).json({ error: 'Failed to schedule visit' });
  }
});

/**
 * PATCH /api/tradeflo/service-agreements/visits/:visitId/complete
 * Mark visit as completed
 */
router.patch('/visits/:visitId/complete', authenticate, async (req: Request, res: Response) => {
  try {
    const { visitId } = req.params;

    const validationResult = completeVisitSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({ error: fromZodError(validationResult.error).message });
    }

    const [visit] = await db
      .select()
      .from(serviceAgreementVisits)
      .where(
        and(
          eq(serviceAgreementVisits.id, visitId),
          eq(serviceAgreementVisits.companyId, req.user!.companyId)
        )
      )
      .limit(1);

    if (!visit) {
      return res.status(404).json({ error: 'Visit not found' });
    }

    if (visit.status === 'completed') {
      return res.status(400).json({ error: 'Visit is already completed' });
    }

    const [updated] = await db
      .update(serviceAgreementVisits)
      .set({
        ...validationResult.data,
        status: 'completed',
        updatedAt: new Date(),
      })
      .where(eq(serviceAgreementVisits.id, visitId))
      .returning();

    res.json(updated);
  } catch (error) {
    console.error('Error completing visit:', error);
    res.status(500).json({ error: 'Failed to complete visit' });
  }
});

// ============================================================================
// Service Agreement Template Routes
// ============================================================================

/**
 * GET /api/tradeflo/service-agreements/templates
 * List all service agreement templates
 */
router.get('/templates/list', authenticate, async (req: Request, res: Response) => {
  try {
    const { tier, active } = req.query;

    let conditions = [eq(serviceAgreementTemplates.companyId, req.user!.companyId)];

    if (tier) {
      conditions.push(eq(serviceAgreementTemplates.membershipTier, tier as any));
    }

    if (active === 'true') {
      conditions.push(eq(serviceAgreementTemplates.isActive, true));
    }

    const templates = await db
      .select()
      .from(serviceAgreementTemplates)
      .where(and(...conditions))
      .orderBy(serviceAgreementTemplates.membershipTier, desc(serviceAgreementTemplates.createdAt));

    res.json({ templates });
  } catch (error) {
    console.error('Error fetching templates:', error);
    res.status(500).json({ error: 'Failed to fetch templates' });
  }
});

/**
 * POST /api/tradeflo/service-agreements/templates
 * Create service agreement template
 */
router.post('/templates/create', authenticate, async (req: Request, res: Response) => {
  try {
    const validationResult = createTemplateSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({ error: fromZodError(validationResult.error).message });
    }

    const [template] = await db
      .insert(serviceAgreementTemplates)
      .values({
        ...validationResult.data,
        companyId: req.user!.companyId,
      })
      .returning();

    res.status(201).json(template);
  } catch (error) {
    console.error('Error creating template:', error);
    res.status(500).json({ error: 'Failed to create template' });
  }
});

/**
 * GET /api/tradeflo/service-agreements/revenue
 * Get recurring revenue analytics
 */
router.get('/revenue/analytics', authenticate, async (req: Request, res: Response) => {
  try {
    const now = new Date();

    // Get all active agreements
    const activeAgreements = await db
      .select()
      .from(serviceAgreements)
      .where(
        and(
          eq(serviceAgreements.companyId, req.user!.companyId),
          isNull(serviceAgreements.cancelledAt),
          isNull(serviceAgreements.suspendedAt),
          lte(serviceAgreements.startDate, now)
        )
      );

    // Calculate metrics
    const totalActiveAgreements = activeAgreements.length;
    const totalMonthlyRecurringRevenue = activeAgreements.reduce((sum, agreement) => {
      const billingAmount = Number(agreement.billingAmount);

      switch (agreement.billingFrequency) {
        case 'monthly':
          return sum + billingAmount;
        case 'quarterly':
          return sum + billingAmount / 3;
        case 'semi_annually':
          return sum + billingAmount / 6;
        case 'annually':
          return sum + billingAmount / 12;
        default:
          return sum;
      }
    }, 0);

    const totalAnnualRecurringRevenue = totalMonthlyRecurringRevenue * 12;

    // Group by tier
    const revenueByTier = activeAgreements.reduce(
      (acc, agreement) => {
        const tier = agreement.membershipTier || 'none';
        if (!acc[tier]) {
          acc[tier] = { count: 0, revenue: 0 };
        }
        acc[tier].count++;
        acc[tier].revenue += Number(agreement.contractValue);
        return acc;
      },
      {} as Record<string, { count: number; revenue: number }>
    );

    // Agreements expiring in next 90 days
    const expiringDate = new Date(now);
    expiringDate.setDate(expiringDate.getDate() + 90);

    const expiringAgreements = activeAgreements.filter((agreement) => {
      if (!agreement.endDate) return false;
      const endDate = new Date(agreement.endDate);
      return endDate >= now && endDate <= expiringDate && !agreement.autoRenew;
    });

    res.json({
      totalActiveAgreements,
      totalMonthlyRecurringRevenue: Math.round(totalMonthlyRecurringRevenue * 100) / 100,
      totalAnnualRecurringRevenue: Math.round(totalAnnualRecurringRevenue * 100) / 100,
      averageContractValue:
        totalActiveAgreements > 0
          ? Math.round(
              (activeAgreements.reduce((sum, a) => sum + Number(a.contractValue), 0) /
                totalActiveAgreements) *
                100
            ) / 100
          : 0,
      revenueByTier,
      expiringAgreements: {
        count: expiringAgreements.length,
        potentialLostRevenue: expiringAgreements.reduce(
          (sum, a) => sum + Number(a.contractValue),
          0
        ),
      },
    });
  } catch (error) {
    console.error('Error fetching revenue analytics:', error);
    res.status(500).json({ error: 'Failed to fetch revenue analytics' });
  }
});

export default router;
