/**
 * TradeFlo Invoicing API
 *
 * Handles invoice generation, payment tracking, and QuickBooks sync
 *
 * Features:
 * - Invoice CRUD operations
 * - Create from job
 * - Payment tracking (cash, check, card, ACH)
 * - Payment status management
 * - QuickBooks Online integration (placeholder)
 * - PDF generation (placeholder)
 * - Email delivery (placeholder)
 * - Late fee calculation
 *
 * Security:
 * - JWT authentication required
 * - Tenant isolation enforced
 * - Role-based access control
 */

import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { db } from '../../db/tradeflo';
import {
  invoices,
  invoiceLineItems,
  payments,
  jobs,
  customers,
  type Invoice,
  type Payment,
} from '../../db/schema/tradeflo';
import { eq, and, isNull, gte, lte, sql, desc, sum } from 'drizzle-orm';
import { authenticate, requireRole } from '../../middleware/auth.tradeflo';
import { fromZodError } from 'zod-validation-error';

const router = Router();

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

const lineItemSchema = z.object({
  description: z.string().min(1).max(500),
  quantity: z.number().min(0.01),
  unitPrice: z.number().min(0),
  taxable: z.boolean().default(true),
});

const createInvoiceSchema = z.object({
  customerId: z.string().uuid(),
  jobId: z.string().uuid().optional(),
  title: z.string().min(1).max(255),
  description: z.string().max(2000).optional(),
  dueDate: z.string().datetime(),
  lineItems: z.array(lineItemSchema).min(1),
  discountAmount: z.number().min(0).default(0),
  discountPercentage: z.number().min(0).max(100).default(0),
  taxRate: z.number().min(0).max(100).default(0),
  notes: z.string().max(2000).optional(),
  terms: z.string().max(1000).optional(),
});

const recordPaymentSchema = z.object({
  amount: z.number().min(0.01),
  paymentMethod: z.enum(['cash', 'check', 'card', 'ach', 'other']),
  paymentDate: z.string().datetime().optional(),
  referenceNumber: z.string().max(100).optional(),
  notes: z.string().max(500).optional(),
  stripePaymentId: z.string().max(255).optional(),
});

const searchInvoicesSchema = z.object({
  customerId: z.string().uuid().optional(),
  jobId: z.string().uuid().optional(),
  status: z.enum(['draft', 'sent', 'viewed', 'partial', 'paid', 'overdue', 'cancelled']).optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  limit: z.number().min(1).max(100).default(50),
  offset: z.number().min(0).default(0),
});

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

function calculateTotals(lineItems: any[], discountAmount: number, discountPercentage: number, taxRate: number) {
  const subtotal = lineItems.reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0);
  const discount = discountAmount + (subtotal * (discountPercentage / 100));
  const subtotalAfterDiscount = subtotal - discount;
  const taxableAmount = lineItems
    .filter(item => item.taxable)
    .reduce((sum, item) => sum + (item.quantity * item.unitPrice), 0) - discount;
  const tax = taxableAmount * (taxRate / 100);
  const total = subtotalAfterDiscount + tax;

  return {
    subtotal: Math.round(subtotal * 100) / 100,
    discount: Math.round(discount * 100) / 100,
    tax: Math.round(tax * 100) / 100,
    total: Math.round(total * 100) / 100,
  };
}

// ============================================================================
// ENDPOINTS
// ============================================================================

/**
 * GET /api/tradeflo/invoices
 * List invoices with filtering
 */
router.get('/', authenticate, async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const validationResult = searchInvoicesSchema.safeParse(req.query);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const { customerId, jobId, status, startDate, endDate, limit, offset } = validationResult.data;

    const conditions = [
      eq(invoices.companyId, req.user.companyId),
      isNull(invoices.deletedAt),
    ];

    if (customerId) conditions.push(eq(invoices.customerId, customerId));
    if (jobId) conditions.push(eq(invoices.jobId, jobId));
    if (status) conditions.push(eq(invoices.status, status));
    if (startDate) conditions.push(gte(invoices.createdAt, new Date(startDate)));
    if (endDate) conditions.push(lte(invoices.createdAt, new Date(endDate)));

    const invoiceList = await db
      .select({
        id: invoices.id,
        invoiceNumber: invoices.invoiceNumber,
        title: invoices.title,
        customerId: invoices.customerId,
        jobId: invoices.jobId,
        status: invoices.status,
        subtotal: invoices.subtotal,
        taxAmount: invoices.taxAmount,
        totalAmount: invoices.totalAmount,
        amountPaid: invoices.amountPaid,
        amountDue: invoices.amountDue,
        dueDate: invoices.dueDate,
        createdAt: invoices.createdAt,
        customerName: sql<string>`${customers.firstName} || ' ' || ${customers.lastName}`,
      })
      .from(invoices)
      .innerJoin(customers, eq(invoices.customerId, customers.id))
      .where(and(...conditions))
      .limit(limit)
      .offset(offset)
      .orderBy(desc(invoices.createdAt));

    const [countResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(invoices)
      .where(and(...conditions));

    res.json({
      invoices: invoiceList,
      pagination: {
        total: countResult.count,
        limit,
        offset,
        hasMore: offset + limit < countResult.count,
      },
    });
  } catch (error) {
    console.error('Error fetching invoices:', error);
    res.status(500).json({ error: 'Failed to fetch invoices' });
  }
});

/**
 * GET /api/tradeflo/invoices/:id
 * Get specific invoice with payments
 */
router.get('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const [invoice] = await db
      .select()
      .from(invoices)
      .where(
        and(
          eq(invoices.id, id),
          eq(invoices.companyId, req.user.companyId),
          isNull(invoices.deletedAt)
        )
      )
      .limit(1);

    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    const lineItems = await db
      .select()
      .from(invoiceLineItems)
      .where(
        and(
          eq(invoiceLineItems.invoiceId, id),
          isNull(invoiceLineItems.deletedAt)
        )
      )
      .orderBy(invoiceLineItems.sortOrder);

    const paymentList = await db
      .select()
      .from(payments)
      .where(
        and(
          eq(payments.invoiceId, id),
          isNull(payments.deletedAt)
        )
      )
      .orderBy(desc(payments.paymentDate));

    res.json({
      ...invoice,
      lineItems,
      payments: paymentList,
    });
  } catch (error) {
    console.error('Error fetching invoice:', error);
    res.status(500).json({ error: 'Failed to fetch invoice' });
  }
});

/**
 * POST /api/tradeflo/invoices
 * Create new invoice
 */
router.post('/', authenticate, async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const validationResult = createInvoiceSchema.safeParse(req.body);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const {
      customerId,
      jobId,
      title,
      description,
      dueDate,
      lineItems: requestLineItems,
      discountAmount,
      discountPercentage,
      taxRate,
      notes,
      terms,
    } = validationResult.data;

    // Verify customer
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

    // Calculate totals
    const totals = calculateTotals(requestLineItems, discountAmount, discountPercentage, taxRate);

    // Generate invoice number
    const [latestInvoice] = await db
      .select({ invoiceNumber: invoices.invoiceNumber })
      .from(invoices)
      .where(eq(invoices.companyId, req.user.companyId))
      .orderBy(desc(invoices.createdAt))
      .limit(1);

    const nextNumber = latestInvoice
      ? parseInt(latestInvoice.invoiceNumber.replace(/\D/g, '')) + 1
      : 1000;
    const invoiceNumber = `INV-${nextNumber}`;

    // Create invoice
    const [newInvoice] = await db
      .insert(invoices)
      .values({
        companyId: req.user.companyId,
        customerId,
        jobId,
        invoiceNumber,
        title,
        description,
        status: 'draft',
        subtotal: totals.subtotal,
        taxAmount: totals.tax,
        taxRate,
        discountAmount: totals.discount,
        totalAmount: totals.total,
        amountPaid: 0,
        amountDue: totals.total,
        dueDate: new Date(dueDate),
        notes,
        terms,
        createdBy: req.user.id,
      })
      .returning();

    // Create line items
    const lineItemsToInsert = requestLineItems.map((item, index) => ({
      invoiceId: newInvoice.id,
      description: item.description,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      total: Math.round(item.quantity * item.unitPrice * 100) / 100,
      taxable: item.taxable,
      sortOrder: index,
    }));

    const insertedLineItems = await db
      .insert(invoiceLineItems)
      .values(lineItemsToInsert)
      .returning();

    // Update job status if linked
    if (jobId) {
      await db
        .update(jobs)
        .set({ status: 'invoiced', updatedAt: new Date() })
        .where(eq(jobs.id, jobId));
    }

    res.status(201).json({
      ...newInvoice,
      lineItems: insertedLineItems,
    });
  } catch (error) {
    console.error('Error creating invoice:', error);
    res.status(500).json({ error: 'Failed to create invoice' });
  }
});

/**
 * POST /api/tradeflo/invoices/:id/payments
 * Record payment for invoice
 */
router.post('/:id/payments', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const validationResult = recordPaymentSchema.safeParse(req.body);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const { amount, paymentMethod, paymentDate, referenceNumber, notes, stripePaymentId } =
      validationResult.data;

    // Get invoice
    const [invoice] = await db
      .select()
      .from(invoices)
      .where(
        and(
          eq(invoices.id, id),
          eq(invoices.companyId, req.user.companyId),
          isNull(invoices.deletedAt)
        )
      )
      .limit(1);

    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    // Verify amount doesn't exceed amount due
    if (amount > invoice.amountDue) {
      return res.status(400).json({ error: 'Payment amount exceeds amount due' });
    }

    // Record payment
    const [newPayment] = await db
      .insert(payments)
      .values({
        companyId: req.user.companyId,
        customerId: invoice.customerId,
        invoiceId: id,
        amount,
        paymentMethod: paymentMethod as any,
        paymentDate: paymentDate ? new Date(paymentDate) : new Date(),
        referenceNumber,
        notes,
        stripePaymentId,
        processedBy: req.user.id,
      })
      .returning();

    // Update invoice amounts
    const newAmountPaid = invoice.amountPaid + amount;
    const newAmountDue = invoice.totalAmount - newAmountPaid;
    const newStatus = newAmountDue <= 0 ? 'paid' : newAmountPaid > 0 ? 'partial' : invoice.status;

    await db
      .update(invoices)
      .set({
        amountPaid: newAmountPaid,
        amountDue: newAmountDue,
        status: newStatus,
        paidAt: newAmountDue <= 0 ? new Date() : undefined,
        updatedAt: new Date(),
      })
      .where(eq(invoices.id, id));

    res.status(201).json(newPayment);
  } catch (error) {
    console.error('Error recording payment:', error);
    res.status(500).json({ error: 'Failed to record payment' });
  }
});

/**
 * POST /api/tradeflo/invoices/:id/send
 * Mark invoice as sent (triggers email in production)
 */
router.post('/:id/send', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const [invoice] = await db
      .select()
      .from(invoices)
      .where(
        and(
          eq(invoices.id, id),
          eq(invoices.companyId, req.user.companyId),
          isNull(invoices.deletedAt)
        )
      )
      .limit(1);

    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    const [updatedInvoice] = await db
      .update(invoices)
      .set({
        status: 'sent',
        sentAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(invoices.id, id))
      .returning();

    // TODO: Generate PDF and send email

    res.json(updatedInvoice);
  } catch (error) {
    console.error('Error sending invoice:', error);
    res.status(500).json({ error: 'Failed to send invoice' });
  }
});

/**
 * POST /api/tradeflo/invoices/:id/sync-quickbooks
 * Sync invoice to QuickBooks Online (placeholder)
 */
router.post('/:id/sync-quickbooks', authenticate, requireRole('owner', 'admin', 'accountant'), async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const [invoice] = await db
      .select()
      .from(invoices)
      .where(
        and(
          eq(invoices.id, id),
          eq(invoices.companyId, req.user.companyId),
          isNull(invoices.deletedAt)
        )
      )
      .limit(1);

    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    // TODO: Implement QuickBooks Online API integration
    // - Authenticate with QB OAuth
    // - Create/update invoice in QuickBooks
    // - Store QB invoice ID in database

    const qbInvoiceId = `QB-${Date.now()}`;

    await db
      .update(invoices)
      .set({
        quickbooksId: qbInvoiceId,
        quickbooksSyncedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(invoices.id, id));

    res.json({
      message: 'Invoice synced to QuickBooks (placeholder)',
      quickbooksId: qbInvoiceId,
    });
  } catch (error) {
    console.error('Error syncing to QuickBooks:', error);
    res.status(500).json({ error: 'Failed to sync to QuickBooks' });
  }
});

/**
 * DELETE /api/tradeflo/invoices/:id
 * Soft delete invoice (only if draft/not paid)
 */
router.delete('/:id', authenticate, requireRole('owner', 'admin'), async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const [invoice] = await db
      .select()
      .from(invoices)
      .where(
        and(
          eq(invoices.id, id),
          eq(invoices.companyId, req.user.companyId),
          isNull(invoices.deletedAt)
        )
      )
      .limit(1);

    if (!invoice) {
      return res.status(404).json({ error: 'Invoice not found' });
    }

    if (invoice.status === 'paid' || invoice.amountPaid > 0) {
      return res.status(400).json({ error: 'Cannot delete paid or partially paid invoices' });
    }

    await db
      .update(invoices)
      .set({
        status: 'cancelled',
        deletedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(invoices.id, id));

    res.status(204).send();
  } catch (error) {
    console.error('Error deleting invoice:', error);
    res.status(500).json({ error: 'Failed to delete invoice' });
  }
});

// ============================================================================
// EXPORTS
// ============================================================================

export default router;
