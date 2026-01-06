/**
 * TradeFlo Pricebook API
 *
 * Handles service catalog and pricing management
 *
 * Features:
 * - Pricebook item CRUD with Good/Better/Best tiers
 * - Category management
 * - Labor rates and material costs
 * - Bulk import/export
 * - Price history tracking
 *
 * Security:
 * - JWT authentication required
 * - Tenant isolation enforced
 * - Admin/owner role required for modifications
 */

import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { db } from '../../db/tradeflo';
import {
  pricebookItems,
  type PricebookItem,
} from '../../db/schema/tradeflo';
import { eq, and, isNull, or, ilike, sql, desc } from 'drizzle-orm';
import { authenticate, requireRole } from '../../middleware/auth.tradeflo';
import { fromZodError } from 'zod-validation-error';

const router = Router();

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

const createPricebookItemSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().max(1000).optional(),
  category: z.string().max(100),
  itemType: z.enum(['service', 'material', 'labor', 'equipment', 'fee']),
  unit: z.string().max(50).default('each'),

  // Pricing - Good/Better/Best
  priceGood: z.number().min(0),
  priceBetter: z.number().min(0),
  priceBest: z.number().min(0),

  // Cost
  cost: z.number().min(0).default(0),

  // Labor
  laborMinutes: z.number().min(0).default(0),

  // Inventory
  trackInventory: z.boolean().default(false),
  sku: z.string().max(100).optional(),
  minimumStock: z.number().min(0).default(0),

  // Tax
  taxable: z.boolean().default(true),

  // Status
  isActive: z.boolean().default(true),

  // Metadata
  tags: z.array(z.string()).default([]),
  notes: z.string().max(2000).optional(),
});

const updatePricebookItemSchema = z.object({
  name: z.string().min(1).max(255).optional(),
  description: z.string().max(1000).optional(),
  category: z.string().max(100).optional(),
  unit: z.string().max(50).optional(),
  priceGood: z.number().min(0).optional(),
  priceBetter: z.number().min(0).optional(),
  priceBest: z.number().min(0).optional(),
  cost: z.number().min(0).optional(),
  laborMinutes: z.number().min(0).optional(),
  trackInventory: z.boolean().optional(),
  sku: z.string().max(100).optional(),
  minimumStock: z.number().min(0).optional(),
  taxable: z.boolean().optional(),
  isActive: z.boolean().optional(),
  tags: z.array(z.string()).optional(),
  notes: z.string().max(2000).optional(),
});

const searchPricebookSchema = z.object({
  query: z.string().optional(),
  category: z.string().optional(),
  itemType: z.enum(['service', 'material', 'labor', 'equipment', 'fee']).optional(),
  isActive: z.boolean().optional(),
  tags: z.string().optional(), // Comma-separated
  limit: z.number().min(1).max(200).default(100),
  offset: z.number().min(0).default(0),
});

const bulkImportSchema = z.object({
  items: z.array(createPricebookItemSchema).min(1).max(500),
  replaceExisting: z.boolean().default(false),
});

// ============================================================================
// ENDPOINTS
// ============================================================================

/**
 * GET /api/tradeflo/pricebook
 * List pricebook items with filtering
 */
router.get('/', authenticate, async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Parse query parameters
    const validationResult = searchPricebookSchema.safeParse(req.query);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const { query, category, itemType, isActive, tags, limit, offset } = validationResult.data;

    // Build where conditions
    const conditions = [
      eq(pricebookItems.companyId, req.user.companyId),
      isNull(pricebookItems.deletedAt),
    ];

    if (category) {
      conditions.push(eq(pricebookItems.category, category));
    }

    if (itemType) {
      conditions.push(eq(pricebookItems.itemType, itemType));
    }

    if (isActive !== undefined) {
      conditions.push(eq(pricebookItems.isActive, isActive));
    }

    if (query) {
      conditions.push(
        or(
          ilike(pricebookItems.name, `%${query}%`),
          ilike(pricebookItems.description, `%${query}%`),
          ilike(pricebookItems.sku, `%${query}%`)
        )!
      );
    }

    // Fetch items
    const items = await db
      .select()
      .from(pricebookItems)
      .where(and(...conditions))
      .limit(limit)
      .offset(offset)
      .orderBy(pricebookItems.name);

    // Get total count
    const [countResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(pricebookItems)
      .where(and(...conditions));

    res.json({
      items,
      pagination: {
        total: countResult.count,
        limit,
        offset,
        hasMore: offset + limit < countResult.count,
      },
    });
  } catch (error) {
    console.error('Error fetching pricebook items:', error);
    res.status(500).json({ error: 'Failed to fetch pricebook items' });
  }
});

/**
 * GET /api/tradeflo/pricebook/categories
 * List all unique categories
 */
router.get('/categories', authenticate, async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const categories = await db
      .selectDistinct({ category: pricebookItems.category })
      .from(pricebookItems)
      .where(
        and(
          eq(pricebookItems.companyId, req.user.companyId),
          isNull(pricebookItems.deletedAt)
        )
      )
      .orderBy(pricebookItems.category);

    res.json(categories.map(c => c.category));
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({ error: 'Failed to fetch categories' });
  }
});

/**
 * GET /api/tradeflo/pricebook/:id
 * Get specific pricebook item
 */
router.get('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const [item] = await db
      .select()
      .from(pricebookItems)
      .where(
        and(
          eq(pricebookItems.id, id),
          eq(pricebookItems.companyId, req.user.companyId),
          isNull(pricebookItems.deletedAt)
        )
      )
      .limit(1);

    if (!item) {
      return res.status(404).json({ error: 'Pricebook item not found' });
    }

    res.json(item);
  } catch (error) {
    console.error('Error fetching pricebook item:', error);
    res.status(500).json({ error: 'Failed to fetch pricebook item' });
  }
});

/**
 * POST /api/tradeflo/pricebook
 * Create new pricebook item
 */
router.post('/', authenticate, requireRole('owner', 'admin'), async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Validate request body
    const validationResult = createPricebookItemSchema.safeParse(req.body);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const data = validationResult.data;

    // Check for duplicate SKU if provided
    if (data.sku) {
      const [existing] = await db
        .select()
        .from(pricebookItems)
        .where(
          and(
            eq(pricebookItems.companyId, req.user.companyId),
            eq(pricebookItems.sku, data.sku),
            isNull(pricebookItems.deletedAt)
          )
        )
        .limit(1);

      if (existing) {
        return res.status(409).json({ error: 'SKU already exists' });
      }
    }

    // Create item
    const [newItem] = await db
      .insert(pricebookItems)
      .values({
        ...data,
        companyId: req.user.companyId,
      })
      .returning();

    res.status(201).json(newItem);
  } catch (error) {
    console.error('Error creating pricebook item:', error);
    res.status(500).json({ error: 'Failed to create pricebook item' });
  }
});

/**
 * PATCH /api/tradeflo/pricebook/:id
 * Update pricebook item
 */
router.patch('/:id', authenticate, requireRole('owner', 'admin'), async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Validate request body
    const validationResult = updatePricebookItemSchema.safeParse(req.body);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const data = validationResult.data;

    // Check if item exists
    const [existingItem] = await db
      .select()
      .from(pricebookItems)
      .where(
        and(
          eq(pricebookItems.id, id),
          eq(pricebookItems.companyId, req.user.companyId),
          isNull(pricebookItems.deletedAt)
        )
      )
      .limit(1);

    if (!existingItem) {
      return res.status(404).json({ error: 'Pricebook item not found' });
    }

    // Check for duplicate SKU if changed
    if (data.sku && data.sku !== existingItem.sku) {
      const [duplicate] = await db
        .select()
        .from(pricebookItems)
        .where(
          and(
            eq(pricebookItems.companyId, req.user.companyId),
            eq(pricebookItems.sku, data.sku),
            isNull(pricebookItems.deletedAt)
          )
        )
        .limit(1);

      if (duplicate) {
        return res.status(409).json({ error: 'SKU already exists' });
      }
    }

    // Update item
    const [updatedItem] = await db
      .update(pricebookItems)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(pricebookItems.id, id))
      .returning();

    res.json(updatedItem);
  } catch (error) {
    console.error('Error updating pricebook item:', error);
    res.status(500).json({ error: 'Failed to update pricebook item' });
  }
});

/**
 * DELETE /api/tradeflo/pricebook/:id
 * Soft delete pricebook item
 */
router.delete('/:id', authenticate, requireRole('owner', 'admin'), async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Check if item exists
    const [item] = await db
      .select()
      .from(pricebookItems)
      .where(
        and(
          eq(pricebookItems.id, id),
          eq(pricebookItems.companyId, req.user.companyId),
          isNull(pricebookItems.deletedAt)
        )
      )
      .limit(1);

    if (!item) {
      return res.status(404).json({ error: 'Pricebook item not found' });
    }

    // Soft delete
    await db
      .update(pricebookItems)
      .set({
        isActive: false,
        deletedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(pricebookItems.id, id));

    res.status(204).send();
  } catch (error) {
    console.error('Error deleting pricebook item:', error);
    res.status(500).json({ error: 'Failed to delete pricebook item' });
  }
});

/**
 * POST /api/tradeflo/pricebook/bulk-import
 * Bulk import pricebook items
 */
router.post('/bulk-import', authenticate, requireRole('owner', 'admin'), async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Validate request body
    const validationResult = bulkImportSchema.safeParse(req.body);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const { items, replaceExisting } = validationResult.data;

    // If replacing, soft delete existing items
    if (replaceExisting) {
      await db
        .update(pricebookItems)
        .set({
          isActive: false,
          deletedAt: new Date(),
        })
        .where(eq(pricebookItems.companyId, req.user.companyId));
    }

    // Insert new items
    const itemsToInsert = items.map(item => ({
      ...item,
      companyId: req.user.companyId,
    }));

    const insertedItems = await db
      .insert(pricebookItems)
      .values(itemsToInsert)
      .returning();

    res.status(201).json({
      imported: insertedItems.length,
      items: insertedItems,
    });
  } catch (error) {
    console.error('Error bulk importing pricebook items:', error);
    res.status(500).json({ error: 'Failed to bulk import pricebook items' });
  }
});

/**
 * GET /api/tradeflo/pricebook/export
 * Export all pricebook items as JSON
 */
router.get('/export/json', authenticate, async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const items = await db
      .select()
      .from(pricebookItems)
      .where(
        and(
          eq(pricebookItems.companyId, req.user.companyId),
          isNull(pricebookItems.deletedAt)
        )
      )
      .orderBy(pricebookItems.category, pricebookItems.name);

    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', `attachment; filename="pricebook-export-${new Date().toISOString()}.json"`);
    res.json(items);
  } catch (error) {
    console.error('Error exporting pricebook:', error);
    res.status(500).json({ error: 'Failed to export pricebook' });
  }
});

// ============================================================================
// EXPORTS
// ============================================================================

export default router;
