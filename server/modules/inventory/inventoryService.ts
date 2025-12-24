import Airtable from 'airtable';

// Initialize Airtable
const base = new Airtable({ apiKey: process.env.AIRTABLE_API_KEY }).base(process.env.AIRTABLE_BASE_ID || '');

// ============================================================================
// TYPE DEFINITIONS
// ============================================================================

export type ProductStatus = 'active' | 'discontinued' | 'out-of-stock' | 'coming-soon';
export type StockStatus = 'in-stock' | 'low-stock' | 'out-of-stock' | 'backordered';
export type POStatus = 'draft' | 'submitted' | 'approved' | 'ordered' | 'received' | 'cancelled';
export type TransactionType = 'purchase' | 'sale' | 'adjustment' | 'transfer' | 'return';
export type WarehouseStatus = 'active' | 'inactive' | 'maintenance';

export interface Product {
  id: string;
  sku: string;
  name: string;
  description?: string;
  category: string;
  brand?: string;
  status: ProductStatus;
  unitPrice: number;
  costPrice: number;
  currency: string;
  weight?: number;
  dimensions?: {
    length: number;
    width: number;
    height: number;
    unit: string;
  };
  barcode?: string;
  images: string[];
  tags: string[];
  reorderPoint: number;
  reorderQuantity: number;
  leadTime: number; // days
  supplierId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StockLevel {
  id: string;
  productId: string;
  warehouseId: string;
  quantity: number;
  reservedQuantity: number;
  availableQuantity: number;
  status: StockStatus;
  location?: string; // bin/shelf location
  lastCountDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Warehouse {
  id: string;
  name: string;
  code: string;
  address: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
  status: WarehouseStatus;
  managerId?: string;
  capacity?: number;
  currentUtilization?: number;
  contactPhone?: string;
  contactEmail?: string;
  operatingHours?: string;
  createdAt: string;
  updatedAt: string;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplierId: string;
  warehouseId: string;
  status: POStatus;
  orderDate: string;
  expectedDeliveryDate?: string;
  actualDeliveryDate?: string;
  items: POItem[];
  subtotal: number;
  tax: number;
  shipping: number;
  total: number;
  currency: string;
  notes?: string;
  approvedBy?: string;
  approvedDate?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface POItem {
  productId: string;
  quantity: number;
  unitPrice: number;
  total: number;
  receivedQuantity?: number;
}

export interface StockTransaction {
  id: string;
  productId: string;
  warehouseId: string;
  type: TransactionType;
  quantity: number;
  unitCost?: number;
  totalCost?: number;
  referenceType?: string; // 'purchase-order', 'sale-order', 'adjustment'
  referenceId?: string;
  notes?: string;
  performedBy: string;
  transactionDate: string;
  createdAt: string;
}

export interface Supplier {
  id: string;
  name: string;
  code: string;
  contactName?: string;
  email?: string;
  phone?: string;
  address?: {
    street: string;
    city: string;
    state: string;
    zipCode: string;
    country: string;
  };
  paymentTerms?: string;
  leadTime?: number; // average days
  rating?: number; // 1-5
  isActive: boolean;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface StockAdjustment {
  id: string;
  productId: string;
  warehouseId: string;
  quantityBefore: number;
  quantityAfter: number;
  difference: number;
  reason: string;
  notes?: string;
  approvedBy?: string;
  performedBy: string;
  adjustmentDate: string;
  createdAt: string;
}

export interface InventoryAlert {
  id: string;
  type: 'low-stock' | 'out-of-stock' | 'overstock' | 'expiring-soon';
  productId: string;
  warehouseId?: string;
  currentQuantity: number;
  thresholdQuantity?: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  isResolved: boolean;
  resolvedDate?: string;
  createdAt: string;
}

// ============================================================================
// SERVICE CLASS
// ============================================================================

class InventoryService {
  private base: Airtable.Base;

  constructor() {
    this.base = base;
  }

  // ==========================================================================
  // PRODUCT CRUD
  // ==========================================================================

  async createProduct(params: {
    sku: string;
    name: string;
    description?: string;
    category: string;
    brand?: string;
    status?: ProductStatus;
    unitPrice: number;
    costPrice: number;
    currency?: string;
    weight?: number;
    dimensions?: any;
    barcode?: string;
    images?: string[];
    tags?: string[];
    reorderPoint?: number;
    reorderQuantity?: number;
    leadTime?: number;
    supplierId?: string;
  }): Promise<Product> {
    const now = new Date().toISOString();

    const record = await this.base('Products').create({
      sku: params.sku,
      name: params.name,
      description: params.description,
      category: params.category,
      brand: params.brand,
      status: params.status || 'active',
      unitPrice: params.unitPrice,
      costPrice: params.costPrice,
      currency: params.currency || 'USD',
      weight: params.weight,
      dimensions: params.dimensions ? JSON.stringify(params.dimensions) : undefined,
      barcode: params.barcode,
      images: JSON.stringify(params.images || []),
      tags: JSON.stringify(params.tags || []),
      reorderPoint: params.reorderPoint || 10,
      reorderQuantity: params.reorderQuantity || 50,
      leadTime: params.leadTime || 7,
      supplierId: params.supplierId,
      createdAt: now,
      updatedAt: now,
    });

    return this.formatProductRecord(record);
  }

  async getProduct(productId: string): Promise<Product | null> {
    try {
      const record = await this.base('Products').find(productId);
      return this.formatProductRecord(record);
    } catch (error: any) {
      return null;
    }
  }

  async listProducts(filters?: {
    category?: string;
    status?: ProductStatus;
    brand?: string;
    supplierId?: string;
    search?: string;
    limit?: number;
  }): Promise<Product[]> {
    const formula = this.buildProductFilterFormula(filters);
    const records = await this.base('Products')
      .select({
        filterByFormula: formula || undefined,
        maxRecords: filters?.limit || 100,
        sort: [{ field: 'name', direction: 'asc' }],
      })
      .all();

    return records.map(r => this.formatProductRecord(r));
  }

  async updateProduct(productId: string, updates: Partial<Product>): Promise<Product> {
    const updateData: any = { ...updates, updatedAt: new Date().toISOString() };

    if (updates.dimensions) updateData.dimensions = JSON.stringify(updates.dimensions);
    if (updates.images) updateData.images = JSON.stringify(updates.images);
    if (updates.tags) updateData.tags = JSON.stringify(updates.tags);

    const record = await this.base('Products').update(productId, updateData);
    return this.formatProductRecord(record);
  }

  async deleteProduct(productId: string): Promise<void> {
    await this.base('Products').destroy(productId);
  }

  // ==========================================================================
  // STOCK LEVEL MANAGEMENT
  // ==========================================================================

  async getStockLevel(productId: string, warehouseId: string): Promise<StockLevel | null> {
    const records = await this.base('StockLevels')
      .select({
        filterByFormula: `AND({productId} = '${productId}', {warehouseId} = '${warehouseId}')`,
      })
      .all();

    return records.length > 0 ? this.formatStockLevelRecord(records[0]) : null;
  }

  async listStockLevels(filters?: {
    productId?: string;
    warehouseId?: string;
    status?: StockStatus;
  }): Promise<StockLevel[]> {
    const formula = this.buildStockFilterFormula(filters);
    const records = await this.base('StockLevels')
      .select({
        filterByFormula: formula || undefined,
      })
      .all();

    return records.map(r => this.formatStockLevelRecord(r));
  }

  async updateStockLevel(params: {
    productId: string;
    warehouseId: string;
    quantity: number;
    reservedQuantity?: number;
    location?: string;
  }): Promise<StockLevel> {
    const existing = await this.getStockLevel(params.productId, params.warehouseId);
    const now = new Date().toISOString();

    const availableQuantity = params.quantity - (params.reservedQuantity || 0);
    const status: StockStatus = this.determineStockStatus(availableQuantity);

    if (existing) {
      const record = await this.base('StockLevels').update(existing.id, {
        quantity: params.quantity,
        reservedQuantity: params.reservedQuantity || existing.reservedQuantity,
        availableQuantity,
        status,
        location: params.location || existing.location,
        updatedAt: now,
      });
      return this.formatStockLevelRecord(record);
    } else {
      const record = await this.base('StockLevels').create({
        productId: params.productId,
        warehouseId: params.warehouseId,
        quantity: params.quantity,
        reservedQuantity: params.reservedQuantity || 0,
        availableQuantity,
        status,
        location: params.location,
        createdAt: now,
        updatedAt: now,
      });
      return this.formatStockLevelRecord(record);
    }
  }

  async getTotalStock(productId: string): Promise<number> {
    const stockLevels = await this.listStockLevels({ productId });
    return stockLevels.reduce((sum, level) => sum + level.availableQuantity, 0);
  }

  // ==========================================================================
  // WAREHOUSE MANAGEMENT
  // ==========================================================================

  async createWarehouse(params: {
    name: string;
    code: string;
    address: any;
    status?: WarehouseStatus;
    managerId?: string;
    capacity?: number;
    contactPhone?: string;
    contactEmail?: string;
    operatingHours?: string;
  }): Promise<Warehouse> {
    const now = new Date().toISOString();

    const record = await this.base('Warehouses').create({
      name: params.name,
      code: params.code,
      address: JSON.stringify(params.address),
      status: params.status || 'active',
      managerId: params.managerId,
      capacity: params.capacity,
      currentUtilization: 0,
      contactPhone: params.contactPhone,
      contactEmail: params.contactEmail,
      operatingHours: params.operatingHours,
      createdAt: now,
      updatedAt: now,
    });

    return this.formatWarehouseRecord(record);
  }

  async listWarehouses(status?: WarehouseStatus): Promise<Warehouse[]> {
    const records = await this.base('Warehouses')
      .select({
        filterByFormula: status ? `{status} = '${status}'` : undefined,
        sort: [{ field: 'name', direction: 'asc' }],
      })
      .all();

    return records.map(r => this.formatWarehouseRecord(r));
  }

  async updateWarehouse(warehouseId: string, updates: Partial<Warehouse>): Promise<Warehouse> {
    const updateData: any = { ...updates, updatedAt: new Date().toISOString() };
    if (updates.address) updateData.address = JSON.stringify(updates.address);

    const record = await this.base('Warehouses').update(warehouseId, updateData);
    return this.formatWarehouseRecord(record);
  }

  // ==========================================================================
  // PURCHASE ORDER MANAGEMENT
  // ==========================================================================

  async createPurchaseOrder(params: {
    supplierId: string;
    warehouseId: string;
    orderDate: string;
    expectedDeliveryDate?: string;
    items: POItem[];
    tax?: number;
    shipping?: number;
    currency?: string;
    notes?: string;
    createdBy: string;
  }): Promise<PurchaseOrder> {
    const now = new Date().toISOString();
    const poNumber = this.generatePONumber();

    const subtotal = params.items.reduce((sum, item) => sum + item.total, 0);
    const total = subtotal + (params.tax || 0) + (params.shipping || 0);

    const record = await this.base('PurchaseOrders').create({
      poNumber,
      supplierId: params.supplierId,
      warehouseId: params.warehouseId,
      status: 'draft',
      orderDate: params.orderDate,
      expectedDeliveryDate: params.expectedDeliveryDate,
      items: JSON.stringify(params.items),
      subtotal,
      tax: params.tax || 0,
      shipping: params.shipping || 0,
      total,
      currency: params.currency || 'USD',
      notes: params.notes,
      createdBy: params.createdBy,
      createdAt: now,
      updatedAt: now,
    });

    return this.formatPurchaseOrderRecord(record);
  }

  async getPurchaseOrder(poId: string): Promise<PurchaseOrder | null> {
    try {
      const record = await this.base('PurchaseOrders').find(poId);
      return this.formatPurchaseOrderRecord(record);
    } catch (error: any) {
      return null;
    }
  }

  async listPurchaseOrders(filters?: {
    supplierId?: string;
    warehouseId?: string;
    status?: POStatus;
    limit?: number;
  }): Promise<PurchaseOrder[]> {
    const formula = this.buildPOFilterFormula(filters);
    const records = await this.base('PurchaseOrders')
      .select({
        filterByFormula: formula || undefined,
        maxRecords: filters?.limit || 100,
        sort: [{ field: 'orderDate', direction: 'desc' }],
      })
      .all();

    return records.map(r => this.formatPurchaseOrderRecord(r));
  }

  async updatePurchaseOrder(poId: string, updates: Partial<PurchaseOrder>): Promise<PurchaseOrder> {
    const updateData: any = { ...updates, updatedAt: new Date().toISOString() };
    if (updates.items) updateData.items = JSON.stringify(updates.items);

    const record = await this.base('PurchaseOrders').update(poId, updateData);
    return this.formatPurchaseOrderRecord(record);
  }

  async approvePurchaseOrder(poId: string, approvedBy: string): Promise<PurchaseOrder> {
    return this.updatePurchaseOrder(poId, {
      status: 'approved',
      approvedBy,
      approvedDate: new Date().toISOString(),
    } as any);
  }

  async receivePurchaseOrder(params: {
    poId: string;
    receivedItems: { productId: string; quantity: number }[];
    performedBy: string;
  }): Promise<PurchaseOrder> {
    const po = await this.getPurchaseOrder(params.poId);
    if (!po) throw new Error('Purchase order not found');

    // Update stock levels
    for (const item of params.receivedItems) {
      const currentStock = await this.getStockLevel(item.productId, po.warehouseId);
      const newQuantity = (currentStock?.quantity || 0) + item.quantity;

      await this.updateStockLevel({
        productId: item.productId,
        warehouseId: po.warehouseId,
        quantity: newQuantity,
      });

      // Record transaction
      await this.recordTransaction({
        productId: item.productId,
        warehouseId: po.warehouseId,
        type: 'purchase',
        quantity: item.quantity,
        referenceType: 'purchase-order',
        referenceId: params.poId,
        performedBy: params.performedBy,
        transactionDate: new Date().toISOString(),
      });
    }

    // Update PO status
    return this.updatePurchaseOrder(params.poId, {
      status: 'received',
      actualDeliveryDate: new Date().toISOString(),
    } as any);
  }

  // ==========================================================================
  // STOCK TRANSACTIONS
  // ==========================================================================

  async recordTransaction(params: {
    productId: string;
    warehouseId: string;
    type: TransactionType;
    quantity: number;
    unitCost?: number;
    totalCost?: number;
    referenceType?: string;
    referenceId?: string;
    notes?: string;
    performedBy: string;
    transactionDate: string;
  }): Promise<StockTransaction> {
    const now = new Date().toISOString();

    const record = await this.base('StockTransactions').create({
      productId: params.productId,
      warehouseId: params.warehouseId,
      type: params.type,
      quantity: params.quantity,
      unitCost: params.unitCost,
      totalCost: params.totalCost,
      referenceType: params.referenceType,
      referenceId: params.referenceId,
      notes: params.notes,
      performedBy: params.performedBy,
      transactionDate: params.transactionDate,
      createdAt: now,
    });

    return this.formatTransactionRecord(record);
  }

  async listTransactions(filters?: {
    productId?: string;
    warehouseId?: string;
    type?: TransactionType;
    startDate?: string;
    endDate?: string;
    limit?: number;
  }): Promise<StockTransaction[]> {
    const formula = this.buildTransactionFilterFormula(filters);
    const records = await this.base('StockTransactions')
      .select({
        filterByFormula: formula || undefined,
        maxRecords: filters?.limit || 100,
        sort: [{ field: 'transactionDate', direction: 'desc' }],
      })
      .all();

    return records.map(r => this.formatTransactionRecord(r));
  }

  // ==========================================================================
  // SUPPLIER MANAGEMENT
  // ==========================================================================

  async createSupplier(params: {
    name: string;
    code: string;
    contactName?: string;
    email?: string;
    phone?: string;
    address?: any;
    paymentTerms?: string;
    leadTime?: number;
    rating?: number;
  }): Promise<Supplier> {
    const now = new Date().toISOString();

    const record = await this.base('Suppliers').create({
      name: params.name,
      code: params.code,
      contactName: params.contactName,
      email: params.email,
      phone: params.phone,
      address: params.address ? JSON.stringify(params.address) : undefined,
      paymentTerms: params.paymentTerms,
      leadTime: params.leadTime,
      rating: params.rating,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    });

    return this.formatSupplierRecord(record);
  }

  async listSuppliers(isActive?: boolean): Promise<Supplier[]> {
    const records = await this.base('Suppliers')
      .select({
        filterByFormula: isActive !== undefined ? `{isActive} = ${isActive ? 1 : 0}` : undefined,
        sort: [{ field: 'name', direction: 'asc' }],
      })
      .all();

    return records.map(r => this.formatSupplierRecord(r));
  }

  async updateSupplier(supplierId: string, updates: Partial<Supplier>): Promise<Supplier> {
    const updateData: any = { ...updates, updatedAt: new Date().toISOString() };
    if (updates.address) updateData.address = JSON.stringify(updates.address);

    const record = await this.base('Suppliers').update(supplierId, updateData);
    return this.formatSupplierRecord(record);
  }

  // ==========================================================================
  // STOCK ADJUSTMENTS
  // ==========================================================================

  async createAdjustment(params: {
    productId: string;
    warehouseId: string;
    quantityAfter: number;
    reason: string;
    notes?: string;
    approvedBy?: string;
    performedBy: string;
  }): Promise<StockAdjustment> {
    const now = new Date().toISOString();

    // Get current stock
    const currentStock = await this.getStockLevel(params.productId, params.warehouseId);
    const quantityBefore = currentStock?.quantity || 0;
    const difference = params.quantityAfter - quantityBefore;

    // Create adjustment record
    const record = await this.base('StockAdjustments').create({
      productId: params.productId,
      warehouseId: params.warehouseId,
      quantityBefore,
      quantityAfter: params.quantityAfter,
      difference,
      reason: params.reason,
      notes: params.notes,
      approvedBy: params.approvedBy,
      performedBy: params.performedBy,
      adjustmentDate: now,
      createdAt: now,
    });

    // Update stock level
    await this.updateStockLevel({
      productId: params.productId,
      warehouseId: params.warehouseId,
      quantity: params.quantityAfter,
    });

    // Record transaction
    await this.recordTransaction({
      productId: params.productId,
      warehouseId: params.warehouseId,
      type: 'adjustment',
      quantity: Math.abs(difference),
      notes: params.reason,
      performedBy: params.performedBy,
      transactionDate: now,
    });

    return this.formatAdjustmentRecord(record);
  }

  async listAdjustments(filters?: {
    productId?: string;
    warehouseId?: string;
    startDate?: string;
    endDate?: string;
  }): Promise<StockAdjustment[]> {
    let formula = '';
    const conditions: string[] = [];

    if (filters?.productId) conditions.push(`{productId} = '${filters.productId}'`);
    if (filters?.warehouseId) conditions.push(`{warehouseId} = '${filters.warehouseId}'`);
    if (filters?.startDate) conditions.push(`{adjustmentDate} >= '${filters.startDate}'`);
    if (filters?.endDate) conditions.push(`{adjustmentDate} <= '${filters.endDate}'`);

    if (conditions.length > 0) {
      formula = `AND(${conditions.join(', ')})`;
    }

    const records = await this.base('StockAdjustments')
      .select({
        filterByFormula: formula || undefined,
        sort: [{ field: 'adjustmentDate', direction: 'desc' }],
      })
      .all();

    return records.map(r => this.formatAdjustmentRecord(r));
  }

  // ==========================================================================
  // INVENTORY ALERTS
  // ==========================================================================

  async createAlert(params: {
    type: 'low-stock' | 'out-of-stock' | 'overstock' | 'expiring-soon';
    productId: string;
    warehouseId?: string;
    currentQuantity: number;
    thresholdQuantity?: number;
    severity: 'low' | 'medium' | 'high' | 'critical';
    message: string;
  }): Promise<InventoryAlert> {
    const now = new Date().toISOString();

    const record = await this.base('InventoryAlerts').create({
      type: params.type,
      productId: params.productId,
      warehouseId: params.warehouseId,
      currentQuantity: params.currentQuantity,
      thresholdQuantity: params.thresholdQuantity,
      severity: params.severity,
      message: params.message,
      isResolved: false,
      createdAt: now,
    });

    return this.formatAlertRecord(record);
  }

  async listAlerts(filters?: { productId?: string; type?: string; isResolved?: boolean }): Promise<InventoryAlert[]> {
    let formula = '';
    const conditions: string[] = [];

    if (filters?.productId) conditions.push(`{productId} = '${filters.productId}'`);
    if (filters?.type) conditions.push(`{type} = '${filters.type}'`);
    if (filters?.isResolved !== undefined) {
      conditions.push(`{isResolved} = ${filters.isResolved ? 1 : 0}`);
    }

    if (conditions.length > 0) {
      formula = `AND(${conditions.join(', ')})`;
    }

    const records = await this.base('InventoryAlerts')
      .select({
        filterByFormula: formula || undefined,
        sort: [{ field: 'createdAt', direction: 'desc' }],
      })
      .all();

    return records.map(r => this.formatAlertRecord(r));
  }

  async resolveAlert(alertId: string): Promise<InventoryAlert> {
    const record = await this.base('InventoryAlerts').update(alertId, {
      isResolved: true,
      resolvedDate: new Date().toISOString(),
    });

    return this.formatAlertRecord(record);
  }

  async checkLowStockAlerts(): Promise<InventoryAlert[]> {
    const products = await this.listProducts();
    const alerts: InventoryAlert[] = [];

    for (const product of products) {
      const totalStock = await this.getTotalStock(product.id);

      if (totalStock === 0) {
        const alert = await this.createAlert({
          type: 'out-of-stock',
          productId: product.id,
          currentQuantity: 0,
          thresholdQuantity: product.reorderPoint,
          severity: 'critical',
          message: `Product ${product.name} is out of stock`,
        });
        alerts.push(alert);
      } else if (totalStock <= product.reorderPoint) {
        const alert = await this.createAlert({
          type: 'low-stock',
          productId: product.id,
          currentQuantity: totalStock,
          thresholdQuantity: product.reorderPoint,
          severity: 'high',
          message: `Product ${product.name} is below reorder point (${totalStock} units remaining)`,
        });
        alerts.push(alert);
      }
    }

    return alerts;
  }

  // ==========================================================================
  // UTILITY METHODS
  // ==========================================================================

  private formatProductRecord(record: any): Product {
    return {
      id: record.id,
      sku: record.fields.sku,
      name: record.fields.name,
      description: record.fields.description,
      category: record.fields.category,
      brand: record.fields.brand,
      status: record.fields.status,
      unitPrice: record.fields.unitPrice,
      costPrice: record.fields.costPrice,
      currency: record.fields.currency,
      weight: record.fields.weight,
      dimensions: record.fields.dimensions ? JSON.parse(record.fields.dimensions) : undefined,
      barcode: record.fields.barcode,
      images: JSON.parse(record.fields.images || '[]'),
      tags: JSON.parse(record.fields.tags || '[]'),
      reorderPoint: record.fields.reorderPoint,
      reorderQuantity: record.fields.reorderQuantity,
      leadTime: record.fields.leadTime,
      supplierId: record.fields.supplierId,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private formatStockLevelRecord(record: any): StockLevel {
    return {
      id: record.id,
      productId: record.fields.productId,
      warehouseId: record.fields.warehouseId,
      quantity: record.fields.quantity,
      reservedQuantity: record.fields.reservedQuantity,
      availableQuantity: record.fields.availableQuantity,
      status: record.fields.status,
      location: record.fields.location,
      lastCountDate: record.fields.lastCountDate,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private formatWarehouseRecord(record: any): Warehouse {
    return {
      id: record.id,
      name: record.fields.name,
      code: record.fields.code,
      address: JSON.parse(record.fields.address),
      status: record.fields.status,
      managerId: record.fields.managerId,
      capacity: record.fields.capacity,
      currentUtilization: record.fields.currentUtilization,
      contactPhone: record.fields.contactPhone,
      contactEmail: record.fields.contactEmail,
      operatingHours: record.fields.operatingHours,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private formatPurchaseOrderRecord(record: any): PurchaseOrder {
    return {
      id: record.id,
      poNumber: record.fields.poNumber,
      supplierId: record.fields.supplierId,
      warehouseId: record.fields.warehouseId,
      status: record.fields.status,
      orderDate: record.fields.orderDate,
      expectedDeliveryDate: record.fields.expectedDeliveryDate,
      actualDeliveryDate: record.fields.actualDeliveryDate,
      items: JSON.parse(record.fields.items || '[]'),
      subtotal: record.fields.subtotal,
      tax: record.fields.tax,
      shipping: record.fields.shipping,
      total: record.fields.total,
      currency: record.fields.currency,
      notes: record.fields.notes,
      approvedBy: record.fields.approvedBy,
      approvedDate: record.fields.approvedDate,
      createdBy: record.fields.createdBy,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private formatTransactionRecord(record: any): StockTransaction {
    return {
      id: record.id,
      productId: record.fields.productId,
      warehouseId: record.fields.warehouseId,
      type: record.fields.type,
      quantity: record.fields.quantity,
      unitCost: record.fields.unitCost,
      totalCost: record.fields.totalCost,
      referenceType: record.fields.referenceType,
      referenceId: record.fields.referenceId,
      notes: record.fields.notes,
      performedBy: record.fields.performedBy,
      transactionDate: record.fields.transactionDate,
      createdAt: record.fields.createdAt,
    };
  }

  private formatSupplierRecord(record: any): Supplier {
    return {
      id: record.id,
      name: record.fields.name,
      code: record.fields.code,
      contactName: record.fields.contactName,
      email: record.fields.email,
      phone: record.fields.phone,
      address: record.fields.address ? JSON.parse(record.fields.address) : undefined,
      paymentTerms: record.fields.paymentTerms,
      leadTime: record.fields.leadTime,
      rating: record.fields.rating,
      isActive: record.fields.isActive,
      notes: record.fields.notes,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private formatAdjustmentRecord(record: any): StockAdjustment {
    return {
      id: record.id,
      productId: record.fields.productId,
      warehouseId: record.fields.warehouseId,
      quantityBefore: record.fields.quantityBefore,
      quantityAfter: record.fields.quantityAfter,
      difference: record.fields.difference,
      reason: record.fields.reason,
      notes: record.fields.notes,
      approvedBy: record.fields.approvedBy,
      performedBy: record.fields.performedBy,
      adjustmentDate: record.fields.adjustmentDate,
      createdAt: record.fields.createdAt,
    };
  }

  private formatAlertRecord(record: any): InventoryAlert {
    return {
      id: record.id,
      type: record.fields.type,
      productId: record.fields.productId,
      warehouseId: record.fields.warehouseId,
      currentQuantity: record.fields.currentQuantity,
      thresholdQuantity: record.fields.thresholdQuantity,
      severity: record.fields.severity,
      message: record.fields.message,
      isResolved: record.fields.isResolved,
      resolvedDate: record.fields.resolvedDate,
      createdAt: record.fields.createdAt,
    };
  }

  private buildProductFilterFormula(filters?: any): string {
    if (!filters) return '';

    const conditions: string[] = [];

    if (filters.category) conditions.push(`{category} = '${filters.category}'`);
    if (filters.status) conditions.push(`{status} = '${filters.status}'`);
    if (filters.brand) conditions.push(`{brand} = '${filters.brand}'`);
    if (filters.supplierId) conditions.push(`{supplierId} = '${filters.supplierId}'`);
    if (filters.search) {
      conditions.push(`OR(FIND('${filters.search}', {name}), FIND('${filters.search}', {sku}))`);
    }

    return conditions.length > 0 ? `AND(${conditions.join(', ')})` : '';
  }

  private buildStockFilterFormula(filters?: any): string {
    if (!filters) return '';

    const conditions: string[] = [];

    if (filters.productId) conditions.push(`{productId} = '${filters.productId}'`);
    if (filters.warehouseId) conditions.push(`{warehouseId} = '${filters.warehouseId}'`);
    if (filters.status) conditions.push(`{status} = '${filters.status}'`);

    return conditions.length > 0 ? `AND(${conditions.join(', ')})` : '';
  }

  private buildPOFilterFormula(filters?: any): string {
    if (!filters) return '';

    const conditions: string[] = [];

    if (filters.supplierId) conditions.push(`{supplierId} = '${filters.supplierId}'`);
    if (filters.warehouseId) conditions.push(`{warehouseId} = '${filters.warehouseId}'`);
    if (filters.status) conditions.push(`{status} = '${filters.status}'`);

    return conditions.length > 0 ? `AND(${conditions.join(', ')})` : '';
  }

  private buildTransactionFilterFormula(filters?: any): string {
    if (!filters) return '';

    const conditions: string[] = [];

    if (filters.productId) conditions.push(`{productId} = '${filters.productId}'`);
    if (filters.warehouseId) conditions.push(`{warehouseId} = '${filters.warehouseId}'`);
    if (filters.type) conditions.push(`{type} = '${filters.type}'`);
    if (filters.startDate) conditions.push(`{transactionDate} >= '${filters.startDate}'`);
    if (filters.endDate) conditions.push(`{transactionDate} <= '${filters.endDate}'`);

    return conditions.length > 0 ? `AND(${conditions.join(', ')})` : '';
  }

  private determineStockStatus(quantity: number): StockStatus {
    if (quantity === 0) return 'out-of-stock';
    if (quantity < 10) return 'low-stock';
    return 'in-stock';
  }

  private generatePONumber(): string {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000)
      .toString()
      .padStart(3, '0');
    return `PO-${timestamp}-${random}`;
  }
}

export const inventoryService = new InventoryService();
export default inventoryService;
