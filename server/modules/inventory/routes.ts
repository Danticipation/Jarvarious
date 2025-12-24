import { Router, Request, Response } from 'express';
import { inventoryService } from './inventoryService.js';

const router = Router();

// ============================================================================
// PRODUCT ENDPOINTS
// ============================================================================

// POST /api/inventory/products
router.post('/products', async (req: Request, res: Response) => {
  try {
    const {
      sku,
      name,
      description,
      category,
      brand,
      status,
      unitPrice,
      costPrice,
      currency,
      weight,
      dimensions,
      barcode,
      images,
      tags,
      reorderPoint,
      reorderQuantity,
      leadTime,
      supplierId,
    } = req.body;

    if (!sku || !name || !category || unitPrice === undefined || costPrice === undefined) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: sku, name, category, unitPrice, costPrice',
      });
    }

    const product = await inventoryService.createProduct({
      sku,
      name,
      description,
      category,
      brand,
      status,
      unitPrice,
      costPrice,
      currency,
      weight,
      dimensions,
      barcode,
      images,
      tags,
      reorderPoint,
      reorderQuantity,
      leadTime,
      supplierId,
    });

    res.status(201).json({ success: true, product });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/inventory/products
router.get('/products', async (req: Request, res: Response) => {
  try {
    const { category, status, brand, supplierId, search, limit } = req.query;

    const products = await inventoryService.listProducts({
      category: category as string,
      status: status as any,
      brand: brand as string,
      supplierId: supplierId as string,
      search: search as string,
      limit: limit ? parseInt(limit as string) : undefined,
    });

    res.json({ success: true, count: products.length, products });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/inventory/products/:productId
router.get('/products/:productId', async (req: Request, res: Response) => {
  try {
    const product = await inventoryService.getProduct(req.params.productId);

    if (!product) {
      return res.status(404).json({ success: false, error: 'Product not found' });
    }

    res.json({ success: true, product });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/inventory/products/:productId
router.patch('/products/:productId', async (req: Request, res: Response) => {
  try {
    const product = await inventoryService.updateProduct(req.params.productId, req.body);
    res.json({ success: true, product });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE /api/inventory/products/:productId
router.delete('/products/:productId', async (req: Request, res: Response) => {
  try {
    await inventoryService.deleteProduct(req.params.productId);
    res.json({ success: true, message: 'Product deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/inventory/products/:productId/total-stock
router.get('/products/:productId/total-stock', async (req: Request, res: Response) => {
  try {
    const totalStock = await inventoryService.getTotalStock(req.params.productId);
    res.json({ success: true, totalStock });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// STOCK LEVEL ENDPOINTS
// ============================================================================

// GET /api/inventory/stock
router.get('/stock', async (req: Request, res: Response) => {
  try {
    const { productId, warehouseId, status } = req.query;

    const stockLevels = await inventoryService.listStockLevels({
      productId: productId as string,
      warehouseId: warehouseId as string,
      status: status as any,
    });

    res.json({ success: true, count: stockLevels.length, stockLevels });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/inventory/stock/:productId/:warehouseId
router.get('/stock/:productId/:warehouseId', async (req: Request, res: Response) => {
  try {
    const stockLevel = await inventoryService.getStockLevel(req.params.productId, req.params.warehouseId);

    if (!stockLevel) {
      return res.status(404).json({ success: false, error: 'Stock level not found' });
    }

    res.json({ success: true, stockLevel });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/inventory/stock/update
router.post('/stock/update', async (req: Request, res: Response) => {
  try {
    const { productId, warehouseId, quantity, reservedQuantity, location } = req.body;

    if (!productId || !warehouseId || quantity === undefined) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: productId, warehouseId, quantity',
      });
    }

    const stockLevel = await inventoryService.updateStockLevel({
      productId,
      warehouseId,
      quantity,
      reservedQuantity,
      location,
    });

    res.json({ success: true, stockLevel });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// WAREHOUSE ENDPOINTS
// ============================================================================

// POST /api/inventory/warehouses
router.post('/warehouses', async (req: Request, res: Response) => {
  try {
    const { name, code, address, status, managerId, capacity, contactPhone, contactEmail, operatingHours } = req.body;

    if (!name || !code || !address) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, code, address',
      });
    }

    const warehouse = await inventoryService.createWarehouse({
      name,
      code,
      address,
      status,
      managerId,
      capacity,
      contactPhone,
      contactEmail,
      operatingHours,
    });

    res.status(201).json({ success: true, warehouse });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/inventory/warehouses
router.get('/warehouses', async (req: Request, res: Response) => {
  try {
    const { status } = req.query;
    const warehouses = await inventoryService.listWarehouses(status as any);
    res.json({ success: true, count: warehouses.length, warehouses });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/inventory/warehouses/:warehouseId
router.patch('/warehouses/:warehouseId', async (req: Request, res: Response) => {
  try {
    const warehouse = await inventoryService.updateWarehouse(req.params.warehouseId, req.body);
    res.json({ success: true, warehouse });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// PURCHASE ORDER ENDPOINTS
// ============================================================================

// POST /api/inventory/purchase-orders
router.post('/purchase-orders', async (req: Request, res: Response) => {
  try {
    const {
      supplierId,
      warehouseId,
      orderDate,
      expectedDeliveryDate,
      items,
      tax,
      shipping,
      currency,
      notes,
      createdBy,
    } = req.body;

    if (!supplierId || !warehouseId || !orderDate || !items || !items.length || !createdBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: supplierId, warehouseId, orderDate, items, createdBy',
      });
    }

    const purchaseOrder = await inventoryService.createPurchaseOrder({
      supplierId,
      warehouseId,
      orderDate,
      expectedDeliveryDate,
      items,
      tax,
      shipping,
      currency,
      notes,
      createdBy,
    });

    res.status(201).json({ success: true, purchaseOrder });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/inventory/purchase-orders
router.get('/purchase-orders', async (req: Request, res: Response) => {
  try {
    const { supplierId, warehouseId, status, limit } = req.query;

    const purchaseOrders = await inventoryService.listPurchaseOrders({
      supplierId: supplierId as string,
      warehouseId: warehouseId as string,
      status: status as any,
      limit: limit ? parseInt(limit as string) : undefined,
    });

    res.json({ success: true, count: purchaseOrders.length, purchaseOrders });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/inventory/purchase-orders/:poId
router.get('/purchase-orders/:poId', async (req: Request, res: Response) => {
  try {
    const purchaseOrder = await inventoryService.getPurchaseOrder(req.params.poId);

    if (!purchaseOrder) {
      return res.status(404).json({ success: false, error: 'Purchase order not found' });
    }

    res.json({ success: true, purchaseOrder });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/inventory/purchase-orders/:poId
router.patch('/purchase-orders/:poId', async (req: Request, res: Response) => {
  try {
    const purchaseOrder = await inventoryService.updatePurchaseOrder(req.params.poId, req.body);
    res.json({ success: true, purchaseOrder });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/inventory/purchase-orders/:poId/approve
router.post('/purchase-orders/:poId/approve', async (req: Request, res: Response) => {
  try {
    const { approvedBy } = req.body;

    if (!approvedBy) {
      return res.status(400).json({ success: false, error: 'Missing approvedBy field' });
    }

    const purchaseOrder = await inventoryService.approvePurchaseOrder(req.params.poId, approvedBy);

    res.json({ success: true, purchaseOrder });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/inventory/purchase-orders/:poId/receive
router.post('/purchase-orders/:poId/receive', async (req: Request, res: Response) => {
  try {
    const { receivedItems, performedBy } = req.body;

    if (!receivedItems || !receivedItems.length || !performedBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: receivedItems, performedBy',
      });
    }

    const purchaseOrder = await inventoryService.receivePurchaseOrder({
      poId: req.params.poId,
      receivedItems,
      performedBy,
    });

    res.json({ success: true, purchaseOrder });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// STOCK TRANSACTION ENDPOINTS
// ============================================================================

// POST /api/inventory/transactions
router.post('/transactions', async (req: Request, res: Response) => {
  try {
    const {
      productId,
      warehouseId,
      type,
      quantity,
      unitCost,
      totalCost,
      referenceType,
      referenceId,
      notes,
      performedBy,
      transactionDate,
    } = req.body;

    if (!productId || !warehouseId || !type || !quantity || !performedBy || !transactionDate) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: productId, warehouseId, type, quantity, performedBy, transactionDate',
      });
    }

    const transaction = await inventoryService.recordTransaction({
      productId,
      warehouseId,
      type,
      quantity,
      unitCost,
      totalCost,
      referenceType,
      referenceId,
      notes,
      performedBy,
      transactionDate,
    });

    res.status(201).json({ success: true, transaction });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/inventory/transactions
router.get('/transactions', async (req: Request, res: Response) => {
  try {
    const { productId, warehouseId, type, startDate, endDate, limit } = req.query;

    const transactions = await inventoryService.listTransactions({
      productId: productId as string,
      warehouseId: warehouseId as string,
      type: type as any,
      startDate: startDate as string,
      endDate: endDate as string,
      limit: limit ? parseInt(limit as string) : undefined,
    });

    res.json({ success: true, count: transactions.length, transactions });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// SUPPLIER ENDPOINTS
// ============================================================================

// POST /api/inventory/suppliers
router.post('/suppliers', async (req: Request, res: Response) => {
  try {
    const { name, code, contactName, email, phone, address, paymentTerms, leadTime, rating } = req.body;

    if (!name || !code) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, code',
      });
    }

    const supplier = await inventoryService.createSupplier({
      name,
      code,
      contactName,
      email,
      phone,
      address,
      paymentTerms,
      leadTime,
      rating,
    });

    res.status(201).json({ success: true, supplier });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/inventory/suppliers
router.get('/suppliers', async (req: Request, res: Response) => {
  try {
    const { isActive } = req.query;
    const suppliers = await inventoryService.listSuppliers(isActive !== undefined ? isActive === 'true' : undefined);
    res.json({ success: true, count: suppliers.length, suppliers });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/inventory/suppliers/:supplierId
router.patch('/suppliers/:supplierId', async (req: Request, res: Response) => {
  try {
    const supplier = await inventoryService.updateSupplier(req.params.supplierId, req.body);
    res.json({ success: true, supplier });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// STOCK ADJUSTMENT ENDPOINTS
// ============================================================================

// POST /api/inventory/adjustments
router.post('/adjustments', async (req: Request, res: Response) => {
  try {
    const { productId, warehouseId, quantityAfter, reason, notes, approvedBy, performedBy } = req.body;

    if (!productId || !warehouseId || quantityAfter === undefined || !reason || !performedBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: productId, warehouseId, quantityAfter, reason, performedBy',
      });
    }

    const adjustment = await inventoryService.createAdjustment({
      productId,
      warehouseId,
      quantityAfter,
      reason,
      notes,
      approvedBy,
      performedBy,
    });

    res.status(201).json({ success: true, adjustment });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/inventory/adjustments
router.get('/adjustments', async (req: Request, res: Response) => {
  try {
    const { productId, warehouseId, startDate, endDate } = req.query;

    const adjustments = await inventoryService.listAdjustments({
      productId: productId as string,
      warehouseId: warehouseId as string,
      startDate: startDate as string,
      endDate: endDate as string,
    });

    res.json({ success: true, count: adjustments.length, adjustments });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// INVENTORY ALERT ENDPOINTS
// ============================================================================

// POST /api/inventory/alerts
router.post('/alerts', async (req: Request, res: Response) => {
  try {
    const { type, productId, warehouseId, currentQuantity, thresholdQuantity, severity, message } = req.body;

    if (!type || !productId || currentQuantity === undefined || !severity || !message) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: type, productId, currentQuantity, severity, message',
      });
    }

    const alert = await inventoryService.createAlert({
      type,
      productId,
      warehouseId,
      currentQuantity,
      thresholdQuantity,
      severity,
      message,
    });

    res.status(201).json({ success: true, alert });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/inventory/alerts
router.get('/alerts', async (req: Request, res: Response) => {
  try {
    const { productId, type, isResolved } = req.query;

    const alerts = await inventoryService.listAlerts({
      productId: productId as string,
      type: type as string,
      isResolved: isResolved !== undefined ? isResolved === 'true' : undefined,
    });

    res.json({ success: true, count: alerts.length, alerts });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/inventory/alerts/:alertId/resolve
router.post('/alerts/:alertId/resolve', async (req: Request, res: Response) => {
  try {
    const alert = await inventoryService.resolveAlert(req.params.alertId);
    res.json({ success: true, alert });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/inventory/alerts/check-low-stock
router.post('/alerts/check-low-stock', async (req: Request, res: Response) => {
  try {
    const alerts = await inventoryService.checkLowStockAlerts();
    res.json({ success: true, count: alerts.length, alerts });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// HEALTH CHECK
// ============================================================================

// GET /api/inventory/health
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    module: 'inventory',
    status: 'healthy',
    timestamp: new Date().toISOString(),
  });
});

export default router;
