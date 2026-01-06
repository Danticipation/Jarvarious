/**
 * TradeFlo Inventory Management API
 *
 * Complete inventory control system for field service operations:
 * - Multi-location warehouse management
 * - Truck stock tracking (technician inventory)
 * - Stock level monitoring with min/max thresholds
 * - Purchase order management
 * - Stock transfers between locations/trucks
 * - Usage tracking (job-based consumption)
 * - Automated reorder points
 * - Vendor management
 * - Inventory valuation (FIFO, LIFO, Weighted Average)
 *
 * Key Features:
 * - Real-time stock levels across all locations
 * - Low stock alerts and automatic PO generation
 * - Barcode/SKU tracking
 * - Batch/lot number tracking
 * - Stock adjustment history with reasons
 * - Integration with job materials
 */

import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { db } from '../../db/tradeflo.js';
import {
  inventoryItems,
  inventoryLocations,
  stockLevels,
  stockTransactions,
  purchaseOrders,
  purchaseOrderItems,
  vendors,
  type InventoryItem,
  type StockLevel,
  type PurchaseOrder,
} from '../../db/schema/tradeflo.js';
import { eq, and, isNull, or, ilike, sql, desc, lte, gte } from 'drizzle-orm';
import { authenticate, requireRole } from '../../middleware/auth.tradeflo.js';
import { fromZodError } from 'zod-validation-error';

const router = Router();

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

const createInventoryItemSchema = z.object({
  name: z.string().min(1).max(255),
  description: z.string().max(1000).optional(),
  sku: z.string().max(100).optional(),
  category: z.string().max(100),
  unit: z.string().max(50).default('each'),
  cost: z.number().min(0),
  price: z.number().min(0),
  minimumStock: z.number().min(0).default(0),
  reorderPoint: z.number().min(0).default(0),
  reorderQuantity: z.number().min(0).default(0),
  trackByLot: z.boolean().default(false),
  trackBySerial: z.boolean().default(false),
  isActive: z.boolean().default(true),
  vendorId: z.string().uuid().optional(),
  notes: z.string().max(2000).optional(),
});

const updateInventoryItemSchema = createInventoryItemSchema.partial();

const createLocationSchema = z.object({
  name: z.string().min(1).max(255),
  type: z.enum(['warehouse', 'truck', 'job_site', 'other']),
  address: z.string().max(500).optional(),
  isActive: z.boolean().default(true),
  isPrimary: z.boolean().default(false),
  assignedUserId: z.string().uuid().optional(), // For truck locations
});

const stockAdjustmentSchema = z.object({
  itemId: z.string().uuid(),
  locationId: z.string().uuid(),
  quantity: z.number(),
  reason: z.enum(['received', 'sold', 'damaged', 'lost', 'found', 'count_adjustment', 'transfer', 'return']),
  notes: z.string().max(500).optional(),
  lotNumber: z.string().max(100).optional(),
  serialNumber: z.string().max(100).optional(),
});

const stockTransferSchema = z.object({
  itemId: z.string().uuid(),
  fromLocationId: z.string().uuid(),
  toLocationId: z.string().uuid(),
  quantity: z.number().min(0.01),
  notes: z.string().max(500).optional(),
});

const createPurchaseOrderSchema = z.object({
  vendorId: z.string().uuid(),
  expectedDeliveryDate: z.string().datetime().optional(),
  shippingAddress: z.string().max(500).optional(),
  notes: z.string().max(2000).optional(),
  items: z.array(z.object({
    itemId: z.string().uuid(),
    quantity: z.number().min(0.01),
    unitCost: z.number().min(0),
  })).min(1),
});

const searchInventorySchema = z.object({
  query: z.string().optional(),
  category: z.string().optional(),
  locationId: z.string().uuid().optional(),
  lowStock: z.boolean().optional(),
  isActive: z.boolean().optional(),
  limit: z.number().min(1).max(200).default(100),
  offset: z.number().min(0).default(0),
});

// ============================================================================
// INVENTORY ITEMS
// ============================================================================

/**
 * GET /api/tradeflo/inventory/items
 * List inventory items with stock levels
 */
router.get('/items', authenticate, async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const validationResult = searchInventorySchema.safeParse(req.query);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const { query, category, locationId, lowStock, isActive, limit, offset } = validationResult.data;

    // Build where conditions
    const conditions = [
      eq(inventoryItems.companyId, req.user.companyId),
      isNull(inventoryItems.deletedAt),
    ];

    if (category) {
      conditions.push(eq(inventoryItems.category, category));
    }

    if (isActive !== undefined) {
      conditions.push(eq(inventoryItems.isActive, isActive));
    }

    if (query) {
      conditions.push(
        or(
          ilike(inventoryItems.name, `%${query}%`),
          ilike(inventoryItems.description, `%${query}%`),
          ilike(inventoryItems.sku, `%${query}%`)
        )!
      );
    }

    // Fetch items with stock levels
    const items = await db
      .select({
        item: inventoryItems,
        totalStock: sql<number>`COALESCE(SUM(${stockLevels.quantity}), 0)::numeric`,
        locations: sql<number>`COUNT(DISTINCT ${stockLevels.locationId})::int`,
      })
      .from(inventoryItems)
      .leftJoin(stockLevels, and(
        eq(stockLevels.itemId, inventoryItems.id),
        locationId ? eq(stockLevels.locationId, locationId) : sql`true`
      ))
      .where(and(...conditions))
      .groupBy(inventoryItems.id)
      .limit(limit)
      .offset(offset)
      .orderBy(inventoryItems.name);

    // Filter for low stock if requested
    let filteredItems = items;
    if (lowStock) {
      filteredItems = items.filter(i => Number(i.totalStock) <= i.item.reorderPoint);
    }

    // Get total count
    const [countResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(inventoryItems)
      .where(and(...conditions));

    res.json({
      items: filteredItems.map(i => ({
        ...i.item,
        currentStock: Number(i.totalStock),
        stockLocations: i.locations,
        needsReorder: Number(i.totalStock) <= i.item.reorderPoint,
      })),
      pagination: {
        total: countResult.count,
        limit,
        offset,
        hasMore: offset + limit < countResult.count,
      },
    });
  } catch (error) {
    console.error('Error fetching inventory items:', error);
    res.status(500).json({ error: 'Failed to fetch inventory items' });
  }
});

/**
 * GET /api/tradeflo/inventory/items/:id
 * Get specific inventory item with detailed stock info
 */
router.get('/items/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Fetch item
    const [item] = await db
      .select()
      .from(inventoryItems)
      .where(
        and(
          eq(inventoryItems.id, id),
          eq(inventoryItems.companyId, req.user.companyId),
          isNull(inventoryItems.deletedAt)
        )
      )
      .limit(1);

    if (!item) {
      return res.status(404).json({ error: 'Inventory item not found' });
    }

    // Fetch stock levels by location
    const stockByLocation = await db
      .select({
        location: inventoryLocations,
        quantity: stockLevels.quantity,
        lastUpdated: stockLevels.updatedAt,
      })
      .from(stockLevels)
      .innerJoin(inventoryLocations, eq(inventoryLocations.id, stockLevels.locationId))
      .where(eq(stockLevels.itemId, id));

    // Calculate totals
    const totalStock = stockByLocation.reduce((sum, s) => sum + Number(s.quantity), 0);

    // Fetch recent transactions
    const recentTransactions = await db
      .select()
      .from(stockTransactions)
      .where(eq(stockTransactions.itemId, id))
      .orderBy(desc(stockTransactions.createdAt))
      .limit(10);

    res.json({
      ...item,
      currentStock: totalStock,
      stockByLocation: stockByLocation.map(s => ({
        locationId: s.location.id,
        locationName: s.location.name,
        locationType: s.location.type,
        quantity: Number(s.quantity),
        lastUpdated: s.lastUpdated,
      })),
      recentTransactions,
      needsReorder: totalStock <= item.reorderPoint,
    });
  } catch (error) {
    console.error('Error fetching inventory item:', error);
    res.status(500).json({ error: 'Failed to fetch inventory item' });
  }
});

/**
 * POST /api/tradeflo/inventory/items
 * Create new inventory item
 */
router.post('/items', authenticate, requireRole('owner', 'admin'), async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const validationResult = createInventoryItemSchema.safeParse(req.body);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const data = validationResult.data;

    // Check for duplicate SKU if provided
    if (data.sku) {
      const [existing] = await db
        .select()
        .from(inventoryItems)
        .where(
          and(
            eq(inventoryItems.companyId, req.user.companyId),
            eq(inventoryItems.sku, data.sku),
            isNull(inventoryItems.deletedAt)
          )
        )
        .limit(1);

      if (existing) {
        return res.status(409).json({ error: 'SKU already exists' });
      }
    }

    // Create item
    const [newItem] = await db
      .insert(inventoryItems)
      .values({
        ...data,
        companyId: req.user.companyId,
        currentStock: 0, // Initial stock is 0
      })
      .returning();

    res.status(201).json(newItem);
  } catch (error) {
    console.error('Error creating inventory item:', error);
    res.status(500).json({ error: 'Failed to create inventory item' });
  }
});

/**
 * PATCH /api/tradeflo/inventory/items/:id
 * Update inventory item
 */
router.patch('/items/:id', authenticate, requireRole('owner', 'admin'), async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const validationResult = updateInventoryItemSchema.safeParse(req.body);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const data = validationResult.data;

    // Check if item exists
    const [existing] = await db
      .select()
      .from(inventoryItems)
      .where(
        and(
          eq(inventoryItems.id, id),
          eq(inventoryItems.companyId, req.user.companyId),
          isNull(inventoryItems.deletedAt)
        )
      )
      .limit(1);

    if (!existing) {
      return res.status(404).json({ error: 'Inventory item not found' });
    }

    // Check for duplicate SKU if changed
    if (data.sku && data.sku !== existing.sku) {
      const [duplicate] = await db
        .select()
        .from(inventoryItems)
        .where(
          and(
            eq(inventoryItems.companyId, req.user.companyId),
            eq(inventoryItems.sku, data.sku),
            isNull(inventoryItems.deletedAt)
          )
        )
        .limit(1);

      if (duplicate) {
        return res.status(409).json({ error: 'SKU already exists' });
      }
    }

    // Update item
    const [updatedItem] = await db
      .update(inventoryItems)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(inventoryItems.id, id))
      .returning();

    res.json(updatedItem);
  } catch (error) {
    console.error('Error updating inventory item:', error);
    res.status(500).json({ error: 'Failed to update inventory item' });
  }
});

// ============================================================================
// STOCK MANAGEMENT
// ============================================================================

/**
 * POST /api/tradeflo/inventory/stock/adjust
 * Adjust stock levels (add, remove, correct)
 */
router.post('/stock/adjust', authenticate, async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const validationResult = stockAdjustmentSchema.safeParse(req.body);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const { itemId, locationId, quantity, reason, notes, lotNumber, serialNumber } = validationResult.data;

    // Verify item exists
    const [item] = await db
      .select()
      .from(inventoryItems)
      .where(
        and(
          eq(inventoryItems.id, itemId),
          eq(inventoryItems.companyId, req.user.companyId),
          isNull(inventoryItems.deletedAt)
        )
      )
      .limit(1);

    if (!item) {
      return res.status(404).json({ error: 'Inventory item not found' });
    }

    // Verify location exists
    const [location] = await db
      .select()
      .from(inventoryLocations)
      .where(
        and(
          eq(inventoryLocations.id, locationId),
          eq(inventoryLocations.companyId, req.user.companyId),
          isNull(inventoryLocations.deletedAt)
        )
      )
      .limit(1);

    if (!location) {
      return res.status(404).json({ error: 'Location not found' });
    }

    // Get current stock level
    const [currentLevel] = await db
      .select()
      .from(stockLevels)
      .where(
        and(
          eq(stockLevels.itemId, itemId),
          eq(stockLevels.locationId, locationId)
        )
      )
      .limit(1);

    const currentQty = currentLevel ? Number(currentLevel.quantity) : 0;
    const newQty = currentQty + quantity;

    if (newQty < 0) {
      return res.status(400).json({ error: 'Insufficient stock for this operation' });
    }

    // Update or create stock level
    if (currentLevel) {
      await db
        .update(stockLevels)
        .set({
          quantity: newQty,
          updatedAt: new Date(),
        })
        .where(eq(stockLevels.id, currentLevel.id));
    } else {
      await db
        .insert(stockLevels)
        .values({
          companyId: req.user.companyId,
          itemId,
          locationId,
          quantity: newQty,
        });
    }

    // Record transaction
    const [transaction] = await db
      .insert(stockTransactions)
      .values({
        companyId: req.user.companyId,
        itemId,
        locationId,
        quantity,
        type: quantity > 0 ? 'in' : 'out',
        reason,
        notes,
        lotNumber,
        serialNumber,
        performedBy: req.user.id,
      })
      .returning();

    res.json({
      transaction,
      newQuantity: newQty,
      message: 'Stock adjusted successfully',
    });
  } catch (error) {
    console.error('Error adjusting stock:', error);
    res.status(500).json({ error: 'Failed to adjust stock' });
  }
});

/**
 * POST /api/tradeflo/inventory/stock/transfer
 * Transfer stock between locations
 */
router.post('/stock/transfer', authenticate, async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const validationResult = stockTransferSchema.safeParse(req.body);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const { itemId, fromLocationId, toLocationId, quantity, notes } = validationResult.data;

    if (fromLocationId === toLocationId) {
      return res.status(400).json({ error: 'Cannot transfer to the same location' });
    }

    // Verify item exists
    const [item] = await db
      .select()
      .from(inventoryItems)
      .where(
        and(
          eq(inventoryItems.id, itemId),
          eq(inventoryItems.companyId, req.user.companyId),
          isNull(inventoryItems.deletedAt)
        )
      )
      .limit(1);

    if (!item) {
      return res.status(404).json({ error: 'Inventory item not found' });
    }

    // Get stock at source location
    const [fromStock] = await db
      .select()
      .from(stockLevels)
      .where(
        and(
          eq(stockLevels.itemId, itemId),
          eq(stockLevels.locationId, fromLocationId)
        )
      )
      .limit(1);

    if (!fromStock || Number(fromStock.quantity) < quantity) {
      return res.status(400).json({ error: 'Insufficient stock at source location' });
    }

    // Reduce stock at source
    await db
      .update(stockLevels)
      .set({
        quantity: Number(fromStock.quantity) - quantity,
        updatedAt: new Date(),
      })
      .where(eq(stockLevels.id, fromStock.id));

    // Increase stock at destination
    const [toStock] = await db
      .select()
      .from(stockLevels)
      .where(
        and(
          eq(stockLevels.itemId, itemId),
          eq(stockLevels.locationId, toLocationId)
        )
      )
      .limit(1);

    if (toStock) {
      await db
        .update(stockLevels)
        .set({
          quantity: Number(toStock.quantity) + quantity,
          updatedAt: new Date(),
        })
        .where(eq(stockLevels.id, toStock.id));
    } else {
      await db
        .insert(stockLevels)
        .values({
          companyId: req.user.companyId,
          itemId,
          locationId: toLocationId,
          quantity,
        });
    }

    // Record transactions (out from source, in to destination)
    await db.insert(stockTransactions).values([
      {
        companyId: req.user.companyId,
        itemId,
        locationId: fromLocationId,
        quantity: -quantity,
        type: 'out',
        reason: 'transfer',
        notes: notes || `Transferred to location ${toLocationId}`,
        performedBy: req.user.id,
      },
      {
        companyId: req.user.companyId,
        itemId,
        locationId: toLocationId,
        quantity: quantity,
        type: 'in',
        reason: 'transfer',
        notes: notes || `Transferred from location ${fromLocationId}`,
        performedBy: req.user.id,
      },
    ]);

    res.json({
      message: 'Stock transferred successfully',
      quantity,
      fromLocationId,
      toLocationId,
    });
  } catch (error) {
    console.error('Error transferring stock:', error);
    res.status(500).json({ error: 'Failed to transfer stock' });
  }
});

/**
 * GET /api/tradeflo/inventory/low-stock
 * Get items below reorder point
 */
router.get('/low-stock', authenticate, async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Fetch items with stock below reorder point
    const lowStockItems = await db
      .select({
        item: inventoryItems,
        totalStock: sql<number>`COALESCE(SUM(${stockLevels.quantity}), 0)::numeric`,
      })
      .from(inventoryItems)
      .leftJoin(stockLevels, eq(stockLevels.itemId, inventoryItems.id))
      .where(
        and(
          eq(inventoryItems.companyId, req.user.companyId),
          eq(inventoryItems.isActive, true),
          isNull(inventoryItems.deletedAt)
        )
      )
      .groupBy(inventoryItems.id)
      .having(sql`COALESCE(SUM(${stockLevels.quantity}), 0) <= ${inventoryItems.reorderPoint}`)
      .orderBy(inventoryItems.name);

    res.json({
      items: lowStockItems.map(i => ({
        ...i.item,
        currentStock: Number(i.totalStock),
        shortfall: i.item.reorderPoint - Number(i.totalStock),
        recommendedOrderQty: i.item.reorderQuantity || i.item.reorderPoint - Number(i.totalStock),
      })),
      count: lowStockItems.length,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Error fetching low stock items:', error);
    res.status(500).json({ error: 'Failed to fetch low stock items' });
  }
});

// ============================================================================
// PURCHASE ORDERS
// ============================================================================

/**
 * POST /api/tradeflo/inventory/purchase-orders
 * Create purchase order
 */
router.post('/purchase-orders', authenticate, requireRole('owner', 'admin', 'dispatcher'), async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const validationResult = createPurchaseOrderSchema.safeParse(req.body);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const { vendorId, expectedDeliveryDate, shippingAddress, notes, items } = validationResult.data;

    // Verify vendor exists
    const [vendor] = await db
      .select()
      .from(vendors)
      .where(
        and(
          eq(vendors.id, vendorId),
          eq(vendors.companyId, req.user.companyId),
          isNull(vendors.deletedAt)
        )
      )
      .limit(1);

    if (!vendor) {
      return res.status(404).json({ error: 'Vendor not found' });
    }

    // Calculate total
    const totalAmount = items.reduce((sum, item) => sum + (item.quantity * item.unitCost), 0);

    // Generate PO number
    const [lastPO] = await db
      .select()
      .from(purchaseOrders)
      .where(eq(purchaseOrders.companyId, req.user.companyId))
      .orderBy(desc(purchaseOrders.createdAt))
      .limit(1);

    let poNumber = 'PO-1000';
    if (lastPO?.poNumber) {
      const lastNumber = parseInt(lastPO.poNumber.split('-')[1]);
      poNumber = `PO-${lastNumber + 1}`;
    }

    // Create PO
    const [newPO] = await db
      .insert(purchaseOrders)
      .values({
        companyId: req.user.companyId,
        poNumber,
        vendorId,
        status: 'draft',
        totalAmount,
        expectedDeliveryDate: expectedDeliveryDate ? new Date(expectedDeliveryDate) : undefined,
        shippingAddress,
        notes,
        createdBy: req.user.id,
      })
      .returning();

    // Create PO items
    const poItems = await db
      .insert(purchaseOrderItems)
      .values(
        items.map(item => ({
          purchaseOrderId: newPO.id,
          itemId: item.itemId,
          quantity: item.quantity,
          unitCost: item.unitCost,
          receivedQuantity: 0,
        }))
      )
      .returning();

    res.status(201).json({
      purchaseOrder: newPO,
      items: poItems,
    });
  } catch (error) {
    console.error('Error creating purchase order:', error);
    res.status(500).json({ error: 'Failed to create purchase order' });
  }
});

// ============================================================================
// LOCATIONS
// ============================================================================

/**
 * GET /api/tradeflo/inventory/locations
 * List all inventory locations
 */
router.get('/locations', authenticate, async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const locations = await db
      .select()
      .from(inventoryLocations)
      .where(
        and(
          eq(inventoryLocations.companyId, req.user.companyId),
          isNull(inventoryLocations.deletedAt)
        )
      )
      .orderBy(inventoryLocations.name);

    res.json(locations);
  } catch (error) {
    console.error('Error fetching locations:', error);
    res.status(500).json({ error: 'Failed to fetch locations' });
  }
});

/**
 * POST /api/tradeflo/inventory/locations
 * Create new location
 */
router.post('/locations', authenticate, requireRole('owner', 'admin'), async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const validationResult = createLocationSchema.safeParse(req.body);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const data = validationResult.data;

    // If setting as primary, unset other primary locations
    if (data.isPrimary) {
      await db
        .update(inventoryLocations)
        .set({ isPrimary: false })
        .where(eq(inventoryLocations.companyId, req.user.companyId));
    }

    // Create location
    const [newLocation] = await db
      .insert(inventoryLocations)
      .values({
        ...data,
        companyId: req.user.companyId,
      })
      .returning();

    res.status(201).json(newLocation);
  } catch (error) {
    console.error('Error creating location:', error);
    res.status(500).json({ error: 'Failed to create location' });
  }
});

// ============================================================================
// EXPORTS
// ============================================================================

export default router;
