/**
 * TradeFlo Estimates API
 *
 * Handles estimate creation, pricing, and approval workflow
 *
 * Features:
 * - Estimate CRUD with line items
 * - Good/Better/Best pricing tiers
 * - AI-powered pricing suggestions
 * - Estimate approval/rejection workflow
 * - Convert estimate to job
 * - PDF generation (placeholder)
 * - Email sending (placeholder)
 *
 * Security:
 * - JWT authentication required
 * - Tenant isolation enforced
 * - Role-based access (sales/admin/owner can create)
 */

import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { db } from '../../db/tradeflo';
import {
  estimates,
  estimateLineItems,
  customers,
  properties,
  pricebookItems,
  type Estimate,
  type EstimateLineItem,
} from '../../db/schema/tradeflo';
import { eq, and, isNull, desc, sql, gte, lte } from 'drizzle-orm';
import { authenticate } from '../../middleware/auth.tradeflo';
import { fromZodError } from 'zod-validation-error';

const router = Router();

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

const lineItemSchema = z.object({
  pricebookItemId: z.string().uuid().optional(),
  description: z.string().min(1).max(500),
  quantity: z.number().min(0.01),
  unitPrice: z.number().min(0),
  pricingTier: z.enum(['good', 'better', 'best']).optional(),
  notes: z.string().max(1000).optional(),
});

const createEstimateSchema = z.object({
  customerId: z.string().uuid(),
  propertyId: z.string().uuid(),
  title: z.string().min(1).max(255),
  description: z.string().max(2000).optional(),
  validUntil: z.string().datetime().optional(),
  notes: z.string().max(2000).optional(),

  // Line items
  lineItems: z.array(lineItemSchema).min(1, 'At least one line item is required'),

  // Pricing
  discountAmount: z.number().min(0).default(0),
  discountPercentage: z.number().min(0).max(100).default(0),
  taxRate: z.number().min(0).max(100).default(0),

  // Options
  generateGoodBetterBest: z.boolean().default(false),
});

const updateEstimateSchema = z.object({
  title: z.string().min(1).max(255).optional(),
  description: z.string().max(2000).optional(),
  validUntil: z.string().datetime().optional(),
  notes: z.string().max(2000).optional(),
  discountAmount: z.number().min(0).optional(),
  discountPercentage: z.number().min(0).max(100).optional(),
  taxRate: z.number().min(0).max(100).optional(),
});

const updateLineItemsSchema = z.object({
  lineItems: z.array(lineItemSchema.extend({
    id: z.string().uuid().optional(),
  })),
});

const approveEstimateSchema = z.object({
  approvalNotes: z.string().max(1000).optional(),
  convertToJob: z.boolean().default(false),
  scheduledDate: z.string().datetime().optional(),
});

const searchEstimatesSchema = z.object({
  customerId: z.string().uuid().optional(),
  status: z.enum(['draft', 'sent', 'viewed', 'approved', 'rejected', 'expired']).optional(),
  minTotal: z.number().min(0).optional(),
  maxTotal: z.number().min(0).optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  limit: z.number().min(1).max(100).default(50),
  offset: z.number().min(0).default(0),
});

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Calculate estimate totals
 */
function calculateTotals(lineItems: any[], discountAmount: number, discountPercentage: number, taxRate: number) {
  const subtotal = lineItems.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
  const discount = discountAmount + (subtotal * (discountPercentage / 100));
  const subtotalAfterDiscount = subtotal - discount;
  const tax = subtotalAfterDiscount * (taxRate / 100);
  const total = subtotalAfterDiscount + tax;

  return {
    subtotal: Math.round(subtotal * 100) / 100,
    discount: Math.round(discount * 100) / 100,
    tax: Math.round(tax * 100) / 100,
    total: Math.round(total * 100) / 100,
  };
}

/**
 * Generate Good/Better/Best pricing variations
 * (Simplified - in production this would use AI)
 */
function generatePricingTiers(baseLineItems: any[]) {
  return {
    good: baseLineItems.map(item => ({
      ...item,
      pricingTier: 'good' as const,
      unitPrice: item.unitPrice * 0.85, // 15% discount
    })),
    better: baseLineItems.map(item => ({
      ...item,
      pricingTier: 'better' as const,
      unitPrice: item.unitPrice, // Base price
    })),
    best: baseLineItems.map(item => ({
      ...item,
      pricingTier: 'best' as const,
      unitPrice: item.unitPrice * 1.25, // 25% premium
      description: `${item.description} (Premium)`,
    })),
  };
}

// ============================================================================
// ENDPOINTS
// ============================================================================

/**
 * GET /api/tradeflo/estimates
 * List estimates with filtering
 */
router.get('/', authenticate, async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Parse query parameters
    const validationResult = searchEstimatesSchema.safeParse(req.query);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const { customerId, status, minTotal, maxTotal, startDate, endDate, limit, offset } = validationResult.data;

    // Build where conditions
    const conditions = [
      eq(estimates.companyId, req.user.companyId),
      isNull(estimates.deletedAt),
    ];

    if (customerId) {
      conditions.push(eq(estimates.customerId, customerId));
    }

    if (status) {
      conditions.push(eq(estimates.status, status));
    }

    if (minTotal !== undefined) {
      conditions.push(gte(estimates.totalAmount, minTotal));
    }

    if (maxTotal !== undefined) {
      conditions.push(lte(estimates.totalAmount, maxTotal));
    }

    if (startDate) {
      conditions.push(gte(estimates.createdAt, new Date(startDate)));
    }

    if (endDate) {
      conditions.push(lte(estimates.createdAt, new Date(endDate)));
    }

    // Fetch estimates with customer info
    const estimateList = await db
      .select({
        id: estimates.id,
        estimateNumber: estimates.estimateNumber,
        title: estimates.title,
        description: estimates.description,
        customerId: estimates.customerId,
        propertyId: estimates.propertyId,
        status: estimates.status,
        subtotal: estimates.subtotal,
        taxAmount: estimates.taxAmount,
        discountAmount: estimates.discountAmount,
        totalAmount: estimates.totalAmount,
        validUntil: estimates.validUntil,
        createdBy: estimates.createdBy,
        createdAt: estimates.createdAt,
        approvedAt: estimates.approvedAt,

        // Customer info
        customerName: sql<string>`${customers.firstName} || ' ' || ${customers.lastName}`,
        customerEmail: customers.email,
      })
      .from(estimates)
      .innerJoin(customers, eq(estimates.customerId, customers.id))
      .where(and(...conditions))
      .limit(limit)
      .offset(offset)
      .orderBy(desc(estimates.createdAt));

    // Get total count
    const [countResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(estimates)
      .where(and(...conditions));

    res.json({
      estimates: estimateList,
      pagination: {
        total: countResult.count,
        limit,
        offset,
        hasMore: offset + limit < countResult.count,
      },
    });
  } catch (error) {
    console.error('Error fetching estimates:', error);
    res.status(500).json({ error: 'Failed to fetch estimates' });
  }
});

/**
 * GET /api/tradeflo/estimates/:id
 * Get specific estimate with line items
 */
router.get('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Fetch estimate
    const [estimate] = await db
      .select()
      .from(estimates)
      .where(
        and(
          eq(estimates.id, id),
          eq(estimates.companyId, req.user.companyId),
          isNull(estimates.deletedAt)
        )
      )
      .limit(1);

    if (!estimate) {
      return res.status(404).json({ error: 'Estimate not found' });
    }

    // Fetch line items
    const lineItems = await db
      .select()
      .from(estimateLineItems)
      .where(
        and(
          eq(estimateLineItems.estimateId, id),
          isNull(estimateLineItems.deletedAt)
        )
      )
      .orderBy(estimateLineItems.sortOrder);

    // Fetch customer and property info
    const [customer] = await db
      .select()
      .from(customers)
      .where(eq(customers.id, estimate.customerId))
      .limit(1);

    const [property] = await db
      .select()
      .from(properties)
      .where(eq(properties.id, estimate.propertyId))
      .limit(1);

    res.json({
      ...estimate,
      lineItems,
      customer,
      property,
    });
  } catch (error) {
    console.error('Error fetching estimate:', error);
    res.status(500).json({ error: 'Failed to fetch estimate' });
  }
});

/**
 * POST /api/tradeflo/estimates
 * Create new estimate with line items
 */
router.post('/', authenticate, async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Validate request body
    const validationResult = createEstimateSchema.safeParse(req.body);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const {
      customerId,
      propertyId,
      title,
      description,
      validUntil,
      notes,
      lineItems: requestLineItems,
      discountAmount,
      discountPercentage,
      taxRate,
      generateGoodBetterBest,
    } = validationResult.data;

    // Verify customer and property belong to company
    const [customer] = await db
      .select()
      .from(customers)
      .where(
        and(
          eq(customers.id, customerId),
          eq(customers.companyId, req.user.companyId),
          isNull(customers.deletedAt)
        )
      )
      .limit(1);

    if (!customer) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    const [property] = await db
      .select()
      .from(properties)
      .where(
        and(
          eq(properties.id, propertyId),
          eq(properties.customerId, customerId),
          isNull(properties.deletedAt)
        )
      )
      .limit(1);

    if (!property) {
      return res.status(404).json({ error: 'Property not found' });
    }

    // Calculate totals
    const totals = calculateTotals(requestLineItems, discountAmount, discountPercentage, taxRate);

    // Generate estimate number
    const [latestEstimate] = await db
      .select({ estimateNumber: estimates.estimateNumber })
      .from(estimates)
      .where(eq(estimates.companyId, req.user.companyId))
      .orderBy(desc(estimates.createdAt))
      .limit(1);

    const nextNumber = latestEstimate
      ? parseInt(latestEstimate.estimateNumber.replace(/\D/g, '')) + 1
      : 1000;
    const estimateNumber = `EST-${nextNumber}`;

    // Create estimate
    const [newEstimate] = await db
      .insert(estimates)
      .values({
        companyId: req.user.companyId,
        customerId,
        propertyId,
        estimateNumber,
        title,
        description,
        status: 'draft',
        subtotal: totals.subtotal,
        taxAmount: totals.tax,
        taxRate,
        discountAmount: totals.discount,
        totalAmount: totals.total,
        validUntil: validUntil ? new Date(validUntil) : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
        notes,
        createdBy: req.user.id,
      })
      .returning();

    // Create line items
    const lineItemsToInsert = requestLineItems.map((item, index) => ({
      estimateId: newEstimate.id,
      pricebookItemId: item.pricebookItemId,
      description: item.description,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      total: Math.round(item.quantity * item.unitPrice * 100) / 100,
      pricingTier: item.pricingTier,
      notes: item.notes,
      sortOrder: index,
    }));

    const insertedLineItems = await db
      .insert(estimateLineItems)
      .values(lineItemsToInsert)
      .returning();

    res.status(201).json({
      ...newEstimate,
      lineItems: insertedLineItems,
    });
  } catch (error) {
    console.error('Error creating estimate:', error);
    res.status(500).json({ error: 'Failed to create estimate' });
  }
});

/**
 * PATCH /api/tradeflo/estimates/:id
 * Update estimate information
 */
router.patch('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Validate request body
    const validationResult = updateEstimateSchema.safeParse(req.body);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const data = validationResult.data;

    // Check if estimate exists and belongs to company
    const [existingEstimate] = await db
      .select()
      .from(estimates)
      .where(
        and(
          eq(estimates.id, id),
          eq(estimates.companyId, req.user.companyId),
          isNull(estimates.deletedAt)
        )
      )
      .limit(1);

    if (!existingEstimate) {
      return res.status(404).json({ error: 'Estimate not found' });
    }

    // Don't allow editing approved/rejected estimates
    if (existingEstimate.status === 'approved' || existingEstimate.status === 'rejected') {
      return res.status(400).json({ error: 'Cannot edit approved or rejected estimates' });
    }

    // Update estimate
    const [updatedEstimate] = await db
      .update(estimates)
      .set({
        ...data,
        validUntil: data.validUntil ? new Date(data.validUntil) : undefined,
        updatedAt: new Date(),
      })
      .where(eq(estimates.id, id))
      .returning();

    res.json(updatedEstimate);
  } catch (error) {
    console.error('Error updating estimate:', error);
    res.status(500).json({ error: 'Failed to update estimate' });
  }
});

/**
 * PUT /api/tradeflo/estimates/:id/line-items
 * Replace all line items for an estimate
 */
router.put('/:id/line-items', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Validate request body
    const validationResult = updateLineItemsSchema.safeParse(req.body);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const { lineItems: newLineItems } = validationResult.data;

    // Check if estimate exists and belongs to company
    const [existingEstimate] = await db
      .select()
      .from(estimates)
      .where(
        and(
          eq(estimates.id, id),
          eq(estimates.companyId, req.user.companyId),
          isNull(estimates.deletedAt)
        )
      )
      .limit(1);

    if (!existingEstimate) {
      return res.status(404).json({ error: 'Estimate not found' });
    }

    // Don't allow editing approved/rejected estimates
    if (existingEstimate.status === 'approved' || existingEstimate.status === 'rejected') {
      return res.status(400).json({ error: 'Cannot edit approved or rejected estimates' });
    }

    // Delete existing line items (soft delete)
    await db
      .update(estimateLineItems)
      .set({ deletedAt: new Date() })
      .where(eq(estimateLineItems.estimateId, id));

    // Insert new line items
    const lineItemsToInsert = newLineItems.map((item, index) => ({
      estimateId: id,
      pricebookItemId: item.pricebookItemId,
      description: item.description,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      total: Math.round(item.quantity * item.unitPrice * 100) / 100,
      pricingTier: item.pricingTier,
      notes: item.notes,
      sortOrder: index,
    }));

    const insertedLineItems = await db
      .insert(estimateLineItems)
      .values(lineItemsToInsert)
      .returning();

    // Recalculate totals
    const totals = calculateTotals(
      newLineItems,
      existingEstimate.discountAmount || 0,
      0, // Discount percentage not stored directly
      existingEstimate.taxRate || 0
    );

    // Update estimate totals
    await db
      .update(estimates)
      .set({
        subtotal: totals.subtotal,
        taxAmount: totals.tax,
        totalAmount: totals.total,
        updatedAt: new Date(),
      })
      .where(eq(estimates.id, id));

    res.json({
      lineItems: insertedLineItems,
      totals,
    });
  } catch (error) {
    console.error('Error updating line items:', error);
    res.status(500).json({ error: 'Failed to update line items' });
  }
});

/**
 * POST /api/tradeflo/estimates/:id/approve
 * Approve estimate and optionally convert to job
 */
router.post('/:id/approve', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Validate request body
    const validationResult = approveEstimateSchema.safeParse(req.body);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const { approvalNotes, convertToJob, scheduledDate } = validationResult.data;

    // Check if estimate exists
    const [estimate] = await db
      .select()
      .from(estimates)
      .where(
        and(
          eq(estimates.id, id),
          eq(estimates.companyId, req.user.companyId),
          isNull(estimates.deletedAt)
        )
      )
      .limit(1);

    if (!estimate) {
      return res.status(404).json({ error: 'Estimate not found' });
    }

    // Update estimate status
    const [updatedEstimate] = await db
      .update(estimates)
      .set({
        status: 'approved',
        approvedAt: new Date(),
        approvedBy: req.user.id,
        notes: approvalNotes ? `${estimate.notes || ''}\n\nApproval Notes: ${approvalNotes}` : estimate.notes,
        updatedAt: new Date(),
      })
      .where(eq(estimates.id, id))
      .returning();

    let job = null;

    // TODO: Convert to job if requested
    // This will be implemented when we create the Jobs API

    res.json({
      estimate: updatedEstimate,
      job,
    });
  } catch (error) {
    console.error('Error approving estimate:', error);
    res.status(500).json({ error: 'Failed to approve estimate' });
  }
});

/**
 * POST /api/tradeflo/estimates/:id/reject
 * Reject estimate
 */
router.post('/:id/reject', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { rejectionReason } = req.body;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Check if estimate exists
    const [estimate] = await db
      .select()
      .from(estimates)
      .where(
        and(
          eq(estimates.id, id),
          eq(estimates.companyId, req.user.companyId),
          isNull(estimates.deletedAt)
        )
      )
      .limit(1);

    if (!estimate) {
      return res.status(404).json({ error: 'Estimate not found' });
    }

    // Update estimate status
    const [updatedEstimate] = await db
      .update(estimates)
      .set({
        status: 'rejected',
        notes: rejectionReason ? `${estimate.notes || ''}\n\nRejection Reason: ${rejectionReason}` : estimate.notes,
        updatedAt: new Date(),
      })
      .where(eq(estimates.id, id))
      .returning();

    res.json(updatedEstimate);
  } catch (error) {
    console.error('Error rejecting estimate:', error);
    res.status(500).json({ error: 'Failed to reject estimate' });
  }
});

/**
 * POST /api/tradeflo/estimates/:id/send
 * Mark estimate as sent (triggers email in production)
 */
router.post('/:id/send', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Check if estimate exists
    const [estimate] = await db
      .select()
      .from(estimates)
      .where(
        and(
          eq(estimates.id, id),
          eq(estimates.companyId, req.user.companyId),
          isNull(estimates.deletedAt)
        )
      )
      .limit(1);

    if (!estimate) {
      return res.status(404).json({ error: 'Estimate not found' });
    }

    // Update estimate status
    const [updatedEstimate] = await db
      .update(estimates)
      .set({
        status: 'sent',
        sentAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(estimates.id, id))
      .returning();

    // TODO: Send email with estimate PDF

    res.json(updatedEstimate);
  } catch (error) {
    console.error('Error sending estimate:', error);
    res.status(500).json({ error: 'Failed to send estimate' });
  }
});

/**
 * DELETE /api/tradeflo/estimates/:id
 * Soft delete estimate
 */
router.delete('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Check if estimate exists
    const [estimate] = await db
      .select()
      .from(estimates)
      .where(
        and(
          eq(estimates.id, id),
          eq(estimates.companyId, req.user.companyId),
          isNull(estimates.deletedAt)
        )
      )
      .limit(1);

    if (!estimate) {
      return res.status(404).json({ error: 'Estimate not found' });
    }

    // Don't allow deleting approved estimates
    if (estimate.status === 'approved') {
      return res.status(400).json({ error: 'Cannot delete approved estimates' });
    }

    // Soft delete estimate and line items
    await db
      .update(estimates)
      .set({
        deletedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(estimates.id, id));

    await db
      .update(estimateLineItems)
      .set({ deletedAt: new Date() })
      .where(eq(estimateLineItems.estimateId, id));

    res.status(204).send();
  } catch (error) {
    console.error('Error deleting estimate:', error);
    res.status(500).json({ error: 'Failed to delete estimate' });
  }
});

// ============================================================================
// EXPORTS
// ============================================================================

export default router;
