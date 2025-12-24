import Airtable from 'airtable';

const base = new Airtable({ apiKey: process.env.AIRTABLE_PAT }).base(process.env.AIRTABLE_BASE_ID!);

// Type definitions
export type ShipmentStatus = 'pending' | 'in-transit' | 'customs' | 'delivered' | 'delayed' | 'returned' | 'cancelled';
export type ShipmentMode = 'air' | 'sea' | 'rail' | 'road' | 'intermodal';
export type IncoTerm = 'EXW' | 'FCA' | 'CPT' | 'CIP' | 'DAP' | 'DPU' | 'DDP' | 'FAS' | 'FOB' | 'CFR' | 'CIF';
export type CarrierType =
  | 'freight-forwarder'
  | 'courier'
  | 'postal'
  | 'trucking'
  | 'airline'
  | 'shipping-line'
  | 'rail'
  | '3pl';
export type ForecastMethod =
  | 'moving-average'
  | 'weighted-average'
  | 'exponential-smoothing'
  | 'linear-regression'
  | 'seasonal';
export type ProcurementStatus =
  | 'requisition'
  | 'rfq-sent'
  | 'quotes-received'
  | 'evaluating'
  | 'approved'
  | 'po-issued'
  | 'completed'
  | 'cancelled';
export type QualityStatus = 'pending' | 'in-progress' | 'passed' | 'failed' | 'conditional-pass';
export type RiskLevel = 'low' | 'medium' | 'high' | 'critical';
export type RouteStatus = 'planned' | 'active' | 'completed' | 'cancelled';

export interface Supplier {
  id: string;
  supplierNumber: string; // SUP-XXXX-XXXX
  name: string;
  companyName?: string;
  supplierType?: string;
  status: 'active' | 'inactive' | 'suspended' | 'blacklisted';
  contactName?: string;
  email?: string;
  phone?: string;
  address?: {
    street?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
  };
  taxId?: string;
  bankDetails?: {
    accountName?: string;
    accountNumber?: string;
    bankName?: string;
    swiftCode?: string;
    iban?: string;
  };
  paymentTerms?: string;
  creditLimit?: number;
  currency?: string;
  leadTime?: number; // days
  minimumOrderValue?: number;
  rating?: number; // 1-5
  certifications?: string[];
  productCategories?: string[];
  annualVolume?: number;
  performanceScore?: number; // 0-100
  lastAuditDate?: string;
  nextAuditDate?: string;
  notes?: string;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface ProcurementRequest {
  id: string;
  requestNumber: string; // PRO-XXXX-XXXX
  title: string;
  description?: string;
  status: ProcurementStatus;
  priority?: 'low' | 'medium' | 'high' | 'urgent';
  requestedBy?: string;
  department?: string;
  items: Array<{
    productId?: string;
    productName: string;
    description?: string;
    quantity: number;
    unit?: string;
    estimatedPrice?: number;
    specifications?: string;
  }>;
  totalEstimatedValue?: number;
  currency?: string;
  budgetCode?: string;
  preferredSuppliers?: string[];
  deliveryLocation?: string;
  requiredByDate?: string;
  rfqSentDate?: string;
  rfqDeadline?: string;
  quotesReceived?: number;
  selectedQuoteId?: string;
  approvedBy?: string;
  approvedDate?: string;
  rejectionReason?: string;
  poNumber?: string;
  notes?: string;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface Shipment {
  id: string;
  shipmentNumber: string; // SHP-XXXX-XXXX
  status: ShipmentStatus;
  mode: ShipmentMode;
  incoTerm?: IncoTerm;
  originWarehouseId?: string;
  originAddress?: {
    name?: string;
    street?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
  };
  destinationWarehouseId?: string;
  destinationAddress?: {
    name?: string;
    street?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
  };
  carrierId?: string;
  carrierName?: string;
  trackingNumber?: string;
  billOfLading?: string;
  referenceNumber?: string;
  items: Array<{
    productId?: string;
    productName: string;
    quantity: number;
    weight?: number;
    volume?: number;
    value?: number;
  }>;
  totalWeight?: number;
  totalVolume?: number;
  totalValue?: number;
  currency?: string;
  shippingCost?: number;
  insuranceValue?: number;
  estimatedDepartureDate?: string;
  actualDepartureDate?: string;
  estimatedArrivalDate?: string;
  actualArrivalDate?: string;
  customsStatus?: string;
  customsClearanceDate?: string;
  deliverySignature?: string;
  deliveryNotes?: string;
  delayReason?: string;
  documents?: Array<{
    type: string;
    name: string;
    url: string;
  }>;
  milestones?: Array<{
    status: string;
    location?: string;
    timestamp: string;
    notes?: string;
  }>;
  notes?: string;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface Carrier {
  id: string;
  carrierNumber: string; // CAR-XXXX-XXXX
  name: string;
  carrierType: CarrierType;
  status: 'active' | 'inactive';
  contactName?: string;
  email?: string;
  phone?: string;
  address?: {
    street?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    country?: string;
  };
  servicesOffered?: ShipmentMode[];
  coverageAreas?: string[];
  trackingApiUrl?: string;
  trackingApiKey?: string;
  accountNumber?: string;
  paymentTerms?: string;
  currency?: string;
  rating?: number; // 1-5
  onTimeDeliveryRate?: number; // 0-100%
  averageTransitTime?: number; // days
  insuranceAvailable?: boolean;
  customsClearanceSupport?: boolean;
  pricing?: Array<{
    zone?: string;
    mode?: ShipmentMode;
    baseRate?: number;
    perKgRate?: number;
    perCbmRate?: number;
  }>;
  certifications?: string[];
  notes?: string;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface DemandForecast {
  id: string;
  forecastNumber: string; // FOR-XXXX-XXXX
  productId: string;
  productName?: string;
  warehouseId?: string;
  forecastPeriod: string; // e.g., "2025-01", "2025-Q1"
  method: ForecastMethod;
  historicalDataPoints?: number;
  forecastedDemand: number;
  confidence?: number; // 0-100%
  actualDemand?: number;
  accuracy?: number; // 0-100%
  seasonalityFactor?: number;
  trendFactor?: number;
  baselineDemand?: number;
  adjustments?: Array<{
    type: string;
    amount: number;
    reason: string;
  }>;
  safetyStock?: number;
  reorderPoint?: number;
  economicOrderQuantity?: number;
  leadTime?: number;
  generatedBy?: string;
  approvedBy?: string;
  notes?: string;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface Route {
  id: string;
  routeNumber: string; // ROU-XXXX-XXXX
  name: string;
  status: RouteStatus;
  vehicleId?: string;
  vehicleType?: string;
  driverId?: string;
  driverName?: string;
  origin: {
    warehouseId?: string;
    name: string;
    address: string;
    latitude?: number;
    longitude?: number;
  };
  destination: {
    warehouseId?: string;
    name: string;
    address: string;
    latitude?: number;
    longitude?: number;
  };
  stops?: Array<{
    sequence: number;
    location: string;
    address: string;
    latitude?: number;
    longitude?: number;
    estimatedArrival?: string;
    actualArrival?: string;
    action: string; // pickup, delivery
    shipmentIds?: string[];
    completed?: boolean;
  }>;
  totalDistance?: number; // km
  estimatedDuration?: number; // minutes
  actualDuration?: number;
  departureTime?: string;
  arrivalTime?: string;
  capacity?: {
    weight?: number;
    volume?: number;
    pallets?: number;
  };
  utilization?: {
    weight?: number;
    volume?: number;
    pallets?: number;
  };
  cost?: number;
  currency?: string;
  fuelCost?: number;
  tollCost?: number;
  optimizationScore?: number; // 0-100
  notes?: string;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface QualityInspection {
  id: string;
  inspectionNumber: string; // QIN-XXXX-XXXX
  inspectionType: 'receiving' | 'in-process' | 'final' | 'random' | 'supplier-audit';
  status: QualityStatus;
  shipmentId?: string;
  productId?: string;
  productName?: string;
  supplierId?: string;
  supplierName?: string;
  quantity: number;
  sampleSize?: number;
  inspectorId?: string;
  inspectorName?: string;
  inspectionDate: string;
  location?: string;
  checkpoints: Array<{
    name: string;
    description?: string;
    requirement: string;
    result: 'pass' | 'fail' | 'n/a';
    actualValue?: string;
    notes?: string;
  }>;
  defectsFound?: number;
  defectTypes?: Array<{
    type: string;
    severity: 'minor' | 'major' | 'critical';
    count: number;
    description?: string;
  }>;
  acceptedQuantity?: number;
  rejectedQuantity?: number;
  acceptanceRate?: number; // 0-100%
  overallScore?: number; // 0-100
  passed?: boolean;
  correctiveActions?: Array<{
    action: string;
    assignedTo?: string;
    dueDate?: string;
    status?: string;
  }>;
  photos?: string[];
  documents?: Array<{
    name: string;
    url: string;
  }>;
  notes?: string;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface SupplyChainRisk {
  id: string;
  riskNumber: string; // RSK-XXXX-XXXX
  title: string;
  description: string;
  riskLevel: RiskLevel;
  category?: 'supplier' | 'logistics' | 'demand' | 'geopolitical' | 'financial' | 'operational' | 'environmental';
  status: 'identified' | 'analyzing' | 'mitigating' | 'monitoring' | 'resolved' | 'accepted';
  probability?: number; // 0-100%
  impact?: number; // 0-100%
  riskScore?: number; // probability * impact
  affectedSuppliers?: string[];
  affectedProducts?: string[];
  affectedRegions?: string[];
  identifiedBy?: string;
  identifiedDate: string;
  mitigationPlan?: string;
  mitigationActions?: Array<{
    action: string;
    assignedTo?: string;
    dueDate?: string;
    status?: string;
    completedDate?: string;
  }>;
  contingencyPlan?: string;
  monitoringFrequency?: string;
  lastReviewDate?: string;
  nextReviewDate?: string;
  ownerId?: string;
  ownerName?: string;
  resolvedDate?: string;
  notes?: string;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface SupplyChainMetrics {
  id: string;
  metricsNumber: string; // MET-XXXX-XXXX
  period: string; // e.g., "2025-01", "2025-Q1", "2025"
  periodType: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly';
  perfectOrderRate?: number; // 0-100%
  onTimeDeliveryRate?: number; // 0-100%
  fillRate?: number; // 0-100%
  forecastAccuracy?: number; // 0-100%
  inventoryTurnover?: number;
  daysInventoryOutstanding?: number;
  cashToCashCycleTime?: number; // days
  supplierLeadTime?: number; // days
  orderCycleTime?: number; // days
  supplyChainCost?: number;
  currency?: string;
  freightCostPerUnit?: number;
  warehouseCostPerUnit?: number;
  totalShipments?: number;
  totalOrdersProcessed?: number;
  returnRate?: number; // 0-100%
  damageRate?: number; // 0-100%
  stockoutIncidents?: number;
  supplierDefectRate?: number; // 0-100%
  carbonFootprint?: number; // kg CO2
  notes?: string;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

// Service class
class SupplyChainService {
  private suppliersTable = base(process.env.AIRTABLE_TABLE_SC_SUPPLIERS || 'SCSuppliers');
  private procurementTable = base(process.env.AIRTABLE_TABLE_PROCUREMENT || 'Procurement');
  private shipmentsTable = base(process.env.AIRTABLE_TABLE_SHIPMENTS || 'Shipments');
  private carriersTable = base(process.env.AIRTABLE_TABLE_CARRIERS || 'Carriers');
  private forecastsTable = base(process.env.AIRTABLE_TABLE_DEMAND_FORECASTS || 'DemandForecasts');
  private routesTable = base(process.env.AIRTABLE_TABLE_ROUTES || 'Routes');
  private inspectionsTable = base(process.env.AIRTABLE_TABLE_QC_INSPECTIONS || 'QCInspections');
  private risksTable = base(process.env.AIRTABLE_TABLE_SC_RISKS || 'SCRisks');
  private metricsTable = base(process.env.AIRTABLE_TABLE_SC_METRICS || 'SCMetrics');

  private generateSupplierNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `SUP-${timestamp}-${random}`;
  }

  private generateProcurementNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `PRO-${timestamp}-${random}`;
  }

  private generateShipmentNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `SHP-${timestamp}-${random}`;
  }

  private generateCarrierNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `CAR-${timestamp}-${random}`;
  }

  private generateForecastNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `FOR-${timestamp}-${random}`;
  }

  private generateRouteNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `ROU-${timestamp}-${random}`;
  }

  private generateInspectionNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `QIN-${timestamp}-${random}`;
  }

  private generateRiskNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `RSK-${timestamp}-${random}`;
  }

  private generateMetricsNumber(): string {
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `MET-${timestamp}-${random}`;
  }

  // Supplier management
  async createSupplier(params: {
    name: string;
    companyName?: string;
    supplierType?: string;
    contactName?: string;
    email?: string;
    phone?: string;
    address?: {
      street?: string;
      city?: string;
      state?: string;
      postalCode?: string;
      country?: string;
    };
    taxId?: string;
    bankDetails?: {
      accountName?: string;
      accountNumber?: string;
      bankName?: string;
      swiftCode?: string;
      iban?: string;
    };
    paymentTerms?: string;
    creditLimit?: number;
    currency?: string;
    leadTime?: number;
    minimumOrderValue?: number;
    rating?: number;
    certifications?: string[];
    productCategories?: string[];
    annualVolume?: number;
    notes?: string;
    metadata?: Record<string, any>;
  }): Promise<Supplier> {
    const supplierNumber = this.generateSupplierNumber();
    const now = new Date().toISOString();

    const record = await this.suppliersTable.create({
      supplierNumber,
      name: params.name,
      companyName: params.companyName || '',
      supplierType: params.supplierType || '',
      status: 'active',
      contactName: params.contactName || '',
      email: params.email || '',
      phone: params.phone || '',
      address: params.address ? JSON.stringify(params.address) : '{}',
      taxId: params.taxId || '',
      bankDetails: params.bankDetails ? JSON.stringify(params.bankDetails) : '{}',
      paymentTerms: params.paymentTerms || '',
      creditLimit: params.creditLimit || 0,
      currency: params.currency || 'USD',
      leadTime: params.leadTime || 0,
      minimumOrderValue: params.minimumOrderValue || 0,
      rating: params.rating || 0,
      certifications: params.certifications ? JSON.stringify(params.certifications) : '[]',
      productCategories: params.productCategories ? JSON.stringify(params.productCategories) : '[]',
      annualVolume: params.annualVolume || 0,
      performanceScore: 0,
      notes: params.notes || '',
      metadata: params.metadata ? JSON.stringify(params.metadata) : '{}',
      createdAt: now,
      updatedAt: now,
    });

    return this.mapSupplierRecord(record);
  }

  async listSuppliers(filters?: {
    status?: string;
    supplierType?: string;
    minRating?: number;
    productCategory?: string;
    limit?: number;
  }): Promise<Supplier[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters?.status) {
      conditions.push(`{status} = '${filters.status}'`);
    }
    if (filters?.supplierType) {
      conditions.push(`{supplierType} = '${filters.supplierType}'`);
    }
    if (filters?.minRating) {
      conditions.push(`{rating} >= ${filters.minRating}`);
    }

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await this.suppliersTable
      .select({
        filterByFormula: filterFormula || undefined,
        maxRecords: filters?.limit || 100,
        sort: [{ field: 'name', direction: 'asc' }],
      })
      .all();

    return records.map(this.mapSupplierRecord);
  }

  async updateSupplier(supplierId: string, updates: Partial<Supplier>): Promise<Supplier> {
    const updateFields: any = {
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    if (updates.address) {
      updateFields.address = JSON.stringify(updates.address);
    }
    if (updates.bankDetails) {
      updateFields.bankDetails = JSON.stringify(updates.bankDetails);
    }
    if (updates.certifications) {
      updateFields.certifications = JSON.stringify(updates.certifications);
    }
    if (updates.productCategories) {
      updateFields.productCategories = JSON.stringify(updates.productCategories);
    }
    if (updates.metadata) {
      updateFields.metadata = JSON.stringify(updates.metadata);
    }

    const record = await this.suppliersTable.update(supplierId, updateFields);
    return this.mapSupplierRecord(record);
  }

  // Procurement management
  async createProcurementRequest(params: {
    title: string;
    description?: string;
    priority?: 'low' | 'medium' | 'high' | 'urgent';
    requestedBy?: string;
    department?: string;
    items: Array<{
      productId?: string;
      productName: string;
      description?: string;
      quantity: number;
      unit?: string;
      estimatedPrice?: number;
      specifications?: string;
    }>;
    currency?: string;
    budgetCode?: string;
    preferredSuppliers?: string[];
    deliveryLocation?: string;
    requiredByDate?: string;
    notes?: string;
    metadata?: Record<string, any>;
  }): Promise<ProcurementRequest> {
    const requestNumber = this.generateProcurementNumber();
    const now = new Date().toISOString();

    const totalEstimatedValue = params.items.reduce((sum, item) => sum + (item.estimatedPrice || 0) * item.quantity, 0);

    const record = await this.procurementTable.create({
      requestNumber,
      title: params.title,
      description: params.description || '',
      status: 'requisition',
      priority: params.priority || 'medium',
      requestedBy: params.requestedBy || '',
      department: params.department || '',
      items: JSON.stringify(params.items),
      totalEstimatedValue,
      currency: params.currency || 'USD',
      budgetCode: params.budgetCode || '',
      preferredSuppliers: params.preferredSuppliers ? JSON.stringify(params.preferredSuppliers) : '[]',
      deliveryLocation: params.deliveryLocation || '',
      requiredByDate: params.requiredByDate || '',
      quotesReceived: 0,
      notes: params.notes || '',
      metadata: params.metadata ? JSON.stringify(params.metadata) : '{}',
      createdAt: now,
      updatedAt: now,
    });

    return this.mapProcurementRecord(record);
  }

  async listProcurementRequests(filters?: {
    status?: ProcurementStatus;
    priority?: string;
    department?: string;
    requestedBy?: string;
    limit?: number;
  }): Promise<ProcurementRequest[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters?.status) {
      conditions.push(`{status} = '${filters.status}'`);
    }
    if (filters?.priority) {
      conditions.push(`{priority} = '${filters.priority}'`);
    }
    if (filters?.department) {
      conditions.push(`{department} = '${filters.department}'`);
    }
    if (filters?.requestedBy) {
      conditions.push(`{requestedBy} = '${filters.requestedBy}'`);
    }

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await this.procurementTable
      .select({
        filterByFormula: filterFormula || undefined,
        maxRecords: filters?.limit || 100,
        sort: [{ field: 'createdAt', direction: 'desc' }],
      })
      .all();

    return records.map(this.mapProcurementRecord);
  }

  async updateProcurementRequest(requestId: string, updates: Partial<ProcurementRequest>): Promise<ProcurementRequest> {
    const updateFields: any = {
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    if (updates.items) {
      updateFields.items = JSON.stringify(updates.items);
    }
    if (updates.preferredSuppliers) {
      updateFields.preferredSuppliers = JSON.stringify(updates.preferredSuppliers);
    }
    if (updates.metadata) {
      updateFields.metadata = JSON.stringify(updates.metadata);
    }

    const record = await this.procurementTable.update(requestId, updateFields);
    return this.mapProcurementRecord(record);
  }

  // Shipment management
  async createShipment(params: {
    mode: ShipmentMode;
    incoTerm?: IncoTerm;
    originWarehouseId?: string;
    originAddress?: {
      name?: string;
      street?: string;
      city?: string;
      state?: string;
      postalCode?: string;
      country?: string;
    };
    destinationWarehouseId?: string;
    destinationAddress?: {
      name?: string;
      street?: string;
      city?: string;
      state?: string;
      postalCode?: string;
      country?: string;
    };
    carrierId?: string;
    carrierName?: string;
    trackingNumber?: string;
    items: Array<{
      productId?: string;
      productName: string;
      quantity: number;
      weight?: number;
      volume?: number;
      value?: number;
    }>;
    currency?: string;
    shippingCost?: number;
    insuranceValue?: number;
    estimatedDepartureDate?: string;
    estimatedArrivalDate?: string;
    notes?: string;
    metadata?: Record<string, any>;
  }): Promise<Shipment> {
    const shipmentNumber = this.generateShipmentNumber();
    const now = new Date().toISOString();

    const totalWeight = params.items.reduce((sum, item) => sum + (item.weight || 0), 0);
    const totalVolume = params.items.reduce((sum, item) => sum + (item.volume || 0), 0);
    const totalValue = params.items.reduce((sum, item) => sum + (item.value || 0), 0);

    const record = await this.shipmentsTable.create({
      shipmentNumber,
      status: 'pending',
      mode: params.mode,
      incoTerm: params.incoTerm || '',
      originWarehouseId: params.originWarehouseId || '',
      originAddress: params.originAddress ? JSON.stringify(params.originAddress) : '{}',
      destinationWarehouseId: params.destinationWarehouseId || '',
      destinationAddress: params.destinationAddress ? JSON.stringify(params.destinationAddress) : '{}',
      carrierId: params.carrierId || '',
      carrierName: params.carrierName || '',
      trackingNumber: params.trackingNumber || '',
      items: JSON.stringify(params.items),
      totalWeight,
      totalVolume,
      totalValue,
      currency: params.currency || 'USD',
      shippingCost: params.shippingCost || 0,
      insuranceValue: params.insuranceValue || 0,
      estimatedDepartureDate: params.estimatedDepartureDate || '',
      estimatedArrivalDate: params.estimatedArrivalDate || '',
      documents: '[]',
      milestones: '[]',
      notes: params.notes || '',
      metadata: params.metadata ? JSON.stringify(params.metadata) : '{}',
      createdAt: now,
      updatedAt: now,
    });

    return this.mapShipmentRecord(record);
  }

  async listShipments(filters?: {
    status?: ShipmentStatus;
    mode?: ShipmentMode;
    carrierId?: string;
    originWarehouseId?: string;
    destinationWarehouseId?: string;
    limit?: number;
  }): Promise<Shipment[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters?.status) {
      conditions.push(`{status} = '${filters.status}'`);
    }
    if (filters?.mode) {
      conditions.push(`{mode} = '${filters.mode}'`);
    }
    if (filters?.carrierId) {
      conditions.push(`{carrierId} = '${filters.carrierId}'`);
    }
    if (filters?.originWarehouseId) {
      conditions.push(`{originWarehouseId} = '${filters.originWarehouseId}'`);
    }
    if (filters?.destinationWarehouseId) {
      conditions.push(`{destinationWarehouseId} = '${filters.destinationWarehouseId}'`);
    }

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await this.shipmentsTable
      .select({
        filterByFormula: filterFormula || undefined,
        maxRecords: filters?.limit || 100,
        sort: [{ field: 'createdAt', direction: 'desc' }],
      })
      .all();

    return records.map(this.mapShipmentRecord);
  }

  async updateShipment(shipmentId: string, updates: Partial<Shipment>): Promise<Shipment> {
    const updateFields: any = {
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    if (updates.originAddress) {
      updateFields.originAddress = JSON.stringify(updates.originAddress);
    }
    if (updates.destinationAddress) {
      updateFields.destinationAddress = JSON.stringify(updates.destinationAddress);
    }
    if (updates.items) {
      updateFields.items = JSON.stringify(updates.items);
    }
    if (updates.documents) {
      updateFields.documents = JSON.stringify(updates.documents);
    }
    if (updates.milestones) {
      updateFields.milestones = JSON.stringify(updates.milestones);
    }
    if (updates.metadata) {
      updateFields.metadata = JSON.stringify(updates.metadata);
    }

    const record = await this.shipmentsTable.update(shipmentId, updateFields);
    return this.mapShipmentRecord(record);
  }

  async trackShipment(
    shipmentId: string,
    milestone: {
      status: string;
      location?: string;
      timestamp: string;
      notes?: string;
    }
  ): Promise<Shipment> {
    const shipment = await this.shipmentsTable.find(shipmentId);
    const milestones = shipment.fields.milestones ? JSON.parse(shipment.fields.milestones as string) : [];
    milestones.push(milestone);

    const record = await this.shipmentsTable.update(shipmentId, {
      milestones: JSON.stringify(milestones),
      updatedAt: new Date().toISOString(),
    });

    return this.mapShipmentRecord(record);
  }

  // Carrier management
  async createCarrier(params: {
    name: string;
    carrierType: CarrierType;
    contactName?: string;
    email?: string;
    phone?: string;
    address?: {
      street?: string;
      city?: string;
      state?: string;
      postalCode?: string;
      country?: string;
    };
    servicesOffered?: ShipmentMode[];
    coverageAreas?: string[];
    accountNumber?: string;
    paymentTerms?: string;
    currency?: string;
    rating?: number;
    insuranceAvailable?: boolean;
    customsClearanceSupport?: boolean;
    certifications?: string[];
    notes?: string;
    metadata?: Record<string, any>;
  }): Promise<Carrier> {
    const carrierNumber = this.generateCarrierNumber();
    const now = new Date().toISOString();

    const record = await this.carriersTable.create({
      carrierNumber,
      name: params.name,
      carrierType: params.carrierType,
      status: 'active',
      contactName: params.contactName || '',
      email: params.email || '',
      phone: params.phone || '',
      address: params.address ? JSON.stringify(params.address) : '{}',
      servicesOffered: params.servicesOffered ? JSON.stringify(params.servicesOffered) : '[]',
      coverageAreas: params.coverageAreas ? JSON.stringify(params.coverageAreas) : '[]',
      accountNumber: params.accountNumber || '',
      paymentTerms: params.paymentTerms || '',
      currency: params.currency || 'USD',
      rating: params.rating || 0,
      onTimeDeliveryRate: 0,
      averageTransitTime: 0,
      insuranceAvailable: params.insuranceAvailable ?? false,
      customsClearanceSupport: params.customsClearanceSupport ?? false,
      pricing: '[]',
      certifications: params.certifications ? JSON.stringify(params.certifications) : '[]',
      notes: params.notes || '',
      metadata: params.metadata ? JSON.stringify(params.metadata) : '{}',
      createdAt: now,
      updatedAt: now,
    });

    return this.mapCarrierRecord(record);
  }

  async listCarriers(filters?: {
    status?: string;
    carrierType?: CarrierType;
    serviceOffered?: ShipmentMode;
    minRating?: number;
    limit?: number;
  }): Promise<Carrier[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters?.status) {
      conditions.push(`{status} = '${filters.status}'`);
    }
    if (filters?.carrierType) {
      conditions.push(`{carrierType} = '${filters.carrierType}'`);
    }
    if (filters?.minRating) {
      conditions.push(`{rating} >= ${filters.minRating}`);
    }

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await this.carriersTable
      .select({
        filterByFormula: filterFormula || undefined,
        maxRecords: filters?.limit || 100,
        sort: [{ field: 'name', direction: 'asc' }],
      })
      .all();

    return records.map(this.mapCarrierRecord);
  }

  async updateCarrier(carrierId: string, updates: Partial<Carrier>): Promise<Carrier> {
    const updateFields: any = {
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    if (updates.address) {
      updateFields.address = JSON.stringify(updates.address);
    }
    if (updates.servicesOffered) {
      updateFields.servicesOffered = JSON.stringify(updates.servicesOffered);
    }
    if (updates.coverageAreas) {
      updateFields.coverageAreas = JSON.stringify(updates.coverageAreas);
    }
    if (updates.pricing) {
      updateFields.pricing = JSON.stringify(updates.pricing);
    }
    if (updates.certifications) {
      updateFields.certifications = JSON.stringify(updates.certifications);
    }
    if (updates.metadata) {
      updateFields.metadata = JSON.stringify(updates.metadata);
    }

    const record = await this.carriersTable.update(carrierId, updateFields);
    return this.mapCarrierRecord(record);
  }

  // Demand forecasting
  async createForecast(params: {
    productId: string;
    productName?: string;
    warehouseId?: string;
    forecastPeriod: string;
    method: ForecastMethod;
    historicalDataPoints?: number;
    forecastedDemand: number;
    confidence?: number;
    seasonalityFactor?: number;
    trendFactor?: number;
    safetyStock?: number;
    reorderPoint?: number;
    economicOrderQuantity?: number;
    leadTime?: number;
    generatedBy?: string;
    notes?: string;
    metadata?: Record<string, any>;
  }): Promise<DemandForecast> {
    const forecastNumber = this.generateForecastNumber();
    const now = new Date().toISOString();

    const record = await this.forecastsTable.create({
      forecastNumber,
      productId: params.productId,
      productName: params.productName || '',
      warehouseId: params.warehouseId || '',
      forecastPeriod: params.forecastPeriod,
      method: params.method,
      historicalDataPoints: params.historicalDataPoints || 0,
      forecastedDemand: params.forecastedDemand,
      confidence: params.confidence || 0,
      seasonalityFactor: params.seasonalityFactor || 1,
      trendFactor: params.trendFactor || 1,
      baselineDemand: params.forecastedDemand,
      adjustments: '[]',
      safetyStock: params.safetyStock || 0,
      reorderPoint: params.reorderPoint || 0,
      economicOrderQuantity: params.economicOrderQuantity || 0,
      leadTime: params.leadTime || 0,
      generatedBy: params.generatedBy || '',
      notes: params.notes || '',
      metadata: params.metadata ? JSON.stringify(params.metadata) : '{}',
      createdAt: now,
      updatedAt: now,
    });

    return this.mapForecastRecord(record);
  }

  async listForecasts(filters?: {
    productId?: string;
    warehouseId?: string;
    forecastPeriod?: string;
    method?: ForecastMethod;
    limit?: number;
  }): Promise<DemandForecast[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters?.productId) {
      conditions.push(`{productId} = '${filters.productId}'`);
    }
    if (filters?.warehouseId) {
      conditions.push(`{warehouseId} = '${filters.warehouseId}'`);
    }
    if (filters?.forecastPeriod) {
      conditions.push(`{forecastPeriod} = '${filters.forecastPeriod}'`);
    }
    if (filters?.method) {
      conditions.push(`{method} = '${filters.method}'`);
    }

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await this.forecastsTable
      .select({
        filterByFormula: filterFormula || undefined,
        maxRecords: filters?.limit || 100,
        sort: [{ field: 'forecastPeriod', direction: 'desc' }],
      })
      .all();

    return records.map(this.mapForecastRecord);
  }

  // Route optimization
  async createRoute(params: {
    name: string;
    vehicleId?: string;
    vehicleType?: string;
    driverId?: string;
    driverName?: string;
    origin: {
      warehouseId?: string;
      name: string;
      address: string;
      latitude?: number;
      longitude?: number;
    };
    destination: {
      warehouseId?: string;
      name: string;
      address: string;
      latitude?: number;
      longitude?: number;
    };
    stops?: Array<{
      sequence: number;
      location: string;
      address: string;
      latitude?: number;
      longitude?: number;
      estimatedArrival?: string;
      action: string;
      shipmentIds?: string[];
    }>;
    totalDistance?: number;
    estimatedDuration?: number;
    departureTime?: string;
    capacity?: {
      weight?: number;
      volume?: number;
      pallets?: number;
    };
    cost?: number;
    currency?: string;
    notes?: string;
    metadata?: Record<string, any>;
  }): Promise<Route> {
    const routeNumber = this.generateRouteNumber();
    const now = new Date().toISOString();

    const record = await this.routesTable.create({
      routeNumber,
      name: params.name,
      status: 'planned',
      vehicleId: params.vehicleId || '',
      vehicleType: params.vehicleType || '',
      driverId: params.driverId || '',
      driverName: params.driverName || '',
      origin: JSON.stringify(params.origin),
      destination: JSON.stringify(params.destination),
      stops: params.stops ? JSON.stringify(params.stops) : '[]',
      totalDistance: params.totalDistance || 0,
      estimatedDuration: params.estimatedDuration || 0,
      departureTime: params.departureTime || '',
      capacity: params.capacity ? JSON.stringify(params.capacity) : '{}',
      utilization: '{}',
      cost: params.cost || 0,
      currency: params.currency || 'USD',
      fuelCost: 0,
      tollCost: 0,
      optimizationScore: 0,
      notes: params.notes || '',
      metadata: params.metadata ? JSON.stringify(params.metadata) : '{}',
      createdAt: now,
      updatedAt: now,
    });

    return this.mapRouteRecord(record);
  }

  async listRoutes(filters?: {
    status?: RouteStatus;
    vehicleId?: string;
    driverId?: string;
    limit?: number;
  }): Promise<Route[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters?.status) {
      conditions.push(`{status} = '${filters.status}'`);
    }
    if (filters?.vehicleId) {
      conditions.push(`{vehicleId} = '${filters.vehicleId}'`);
    }
    if (filters?.driverId) {
      conditions.push(`{driverId} = '${filters.driverId}'`);
    }

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await this.routesTable
      .select({
        filterByFormula: filterFormula || undefined,
        maxRecords: filters?.limit || 100,
        sort: [{ field: 'createdAt', direction: 'desc' }],
      })
      .all();

    return records.map(this.mapRouteRecord);
  }

  async updateRoute(routeId: string, updates: Partial<Route>): Promise<Route> {
    const updateFields: any = {
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    if (updates.origin) {
      updateFields.origin = JSON.stringify(updates.origin);
    }
    if (updates.destination) {
      updateFields.destination = JSON.stringify(updates.destination);
    }
    if (updates.stops) {
      updateFields.stops = JSON.stringify(updates.stops);
    }
    if (updates.capacity) {
      updateFields.capacity = JSON.stringify(updates.capacity);
    }
    if (updates.utilization) {
      updateFields.utilization = JSON.stringify(updates.utilization);
    }
    if (updates.metadata) {
      updateFields.metadata = JSON.stringify(updates.metadata);
    }

    const record = await this.routesTable.update(routeId, updateFields);
    return this.mapRouteRecord(record);
  }

  // Quality inspections
  async createInspection(params: {
    inspectionType: 'receiving' | 'in-process' | 'final' | 'random' | 'supplier-audit';
    shipmentId?: string;
    productId?: string;
    productName?: string;
    supplierId?: string;
    supplierName?: string;
    quantity: number;
    sampleSize?: number;
    inspectorId?: string;
    inspectorName?: string;
    inspectionDate: string;
    location?: string;
    checkpoints: Array<{
      name: string;
      description?: string;
      requirement: string;
      result: 'pass' | 'fail' | 'n/a';
      actualValue?: string;
      notes?: string;
    }>;
    defectsFound?: number;
    acceptedQuantity?: number;
    rejectedQuantity?: number;
    notes?: string;
    metadata?: Record<string, any>;
  }): Promise<QualityInspection> {
    const inspectionNumber = this.generateInspectionNumber();
    const now = new Date().toISOString();

    const passed = params.checkpoints.every(cp => cp.result !== 'fail');
    const acceptedQuantity = params.acceptedQuantity || (passed ? params.quantity : 0);
    const rejectedQuantity = params.rejectedQuantity || (passed ? 0 : params.quantity);
    const acceptanceRate = params.quantity > 0 ? (acceptedQuantity / params.quantity) * 100 : 0;

    const record = await this.inspectionsTable.create({
      inspectionNumber,
      inspectionType: params.inspectionType,
      status: 'completed',
      shipmentId: params.shipmentId || '',
      productId: params.productId || '',
      productName: params.productName || '',
      supplierId: params.supplierId || '',
      supplierName: params.supplierName || '',
      quantity: params.quantity,
      sampleSize: params.sampleSize || params.quantity,
      inspectorId: params.inspectorId || '',
      inspectorName: params.inspectorName || '',
      inspectionDate: params.inspectionDate,
      location: params.location || '',
      checkpoints: JSON.stringify(params.checkpoints),
      defectsFound: params.defectsFound || 0,
      defectTypes: '[]',
      acceptedQuantity,
      rejectedQuantity,
      acceptanceRate,
      overallScore: acceptanceRate,
      passed,
      correctiveActions: '[]',
      photos: '[]',
      documents: '[]',
      notes: params.notes || '',
      metadata: params.metadata ? JSON.stringify(params.metadata) : '{}',
      createdAt: now,
      updatedAt: now,
    });

    return this.mapInspectionRecord(record);
  }

  async listInspections(filters?: {
    inspectionType?: string;
    status?: QualityStatus;
    shipmentId?: string;
    productId?: string;
    supplierId?: string;
    limit?: number;
  }): Promise<QualityInspection[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters?.inspectionType) {
      conditions.push(`{inspectionType} = '${filters.inspectionType}'`);
    }
    if (filters?.status) {
      conditions.push(`{status} = '${filters.status}'`);
    }
    if (filters?.shipmentId) {
      conditions.push(`{shipmentId} = '${filters.shipmentId}'`);
    }
    if (filters?.productId) {
      conditions.push(`{productId} = '${filters.productId}'`);
    }
    if (filters?.supplierId) {
      conditions.push(`{supplierId} = '${filters.supplierId}'`);
    }

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await this.inspectionsTable
      .select({
        filterByFormula: filterFormula || undefined,
        maxRecords: filters?.limit || 100,
        sort: [{ field: 'inspectionDate', direction: 'desc' }],
      })
      .all();

    return records.map(this.mapInspectionRecord);
  }

  // Risk management
  async createRisk(params: {
    title: string;
    description: string;
    riskLevel: RiskLevel;
    category?: string;
    probability?: number;
    impact?: number;
    affectedSuppliers?: string[];
    affectedProducts?: string[];
    affectedRegions?: string[];
    identifiedBy?: string;
    identifiedDate: string;
    mitigationPlan?: string;
    contingencyPlan?: string;
    ownerId?: string;
    ownerName?: string;
    notes?: string;
    metadata?: Record<string, any>;
  }): Promise<SupplyChainRisk> {
    const riskNumber = this.generateRiskNumber();
    const now = new Date().toISOString();

    const probability = params.probability || 50;
    const impact = params.impact || 50;
    const riskScore = (probability * impact) / 100;

    const record = await this.risksTable.create({
      riskNumber,
      title: params.title,
      description: params.description,
      riskLevel: params.riskLevel,
      category: params.category || '',
      status: 'identified',
      probability,
      impact,
      riskScore,
      affectedSuppliers: params.affectedSuppliers ? JSON.stringify(params.affectedSuppliers) : '[]',
      affectedProducts: params.affectedProducts ? JSON.stringify(params.affectedProducts) : '[]',
      affectedRegions: params.affectedRegions ? JSON.stringify(params.affectedRegions) : '[]',
      identifiedBy: params.identifiedBy || '',
      identifiedDate: params.identifiedDate,
      mitigationPlan: params.mitigationPlan || '',
      mitigationActions: '[]',
      contingencyPlan: params.contingencyPlan || '',
      monitoringFrequency: 'monthly',
      ownerId: params.ownerId || '',
      ownerName: params.ownerName || '',
      notes: params.notes || '',
      metadata: params.metadata ? JSON.stringify(params.metadata) : '{}',
      createdAt: now,
      updatedAt: now,
    });

    return this.mapRiskRecord(record);
  }

  async listRisks(filters?: {
    riskLevel?: RiskLevel;
    category?: string;
    status?: string;
    ownerId?: string;
    limit?: number;
  }): Promise<SupplyChainRisk[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters?.riskLevel) {
      conditions.push(`{riskLevel} = '${filters.riskLevel}'`);
    }
    if (filters?.category) {
      conditions.push(`{category} = '${filters.category}'`);
    }
    if (filters?.status) {
      conditions.push(`{status} = '${filters.status}'`);
    }
    if (filters?.ownerId) {
      conditions.push(`{ownerId} = '${filters.ownerId}'`);
    }

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await this.risksTable
      .select({
        filterByFormula: filterFormula || undefined,
        maxRecords: filters?.limit || 100,
        sort: [{ field: 'riskScore', direction: 'desc' }],
      })
      .all();

    return records.map(this.mapRiskRecord);
  }

  async updateRisk(riskId: string, updates: Partial<SupplyChainRisk>): Promise<SupplyChainRisk> {
    const updateFields: any = {
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    if (updates.affectedSuppliers) {
      updateFields.affectedSuppliers = JSON.stringify(updates.affectedSuppliers);
    }
    if (updates.affectedProducts) {
      updateFields.affectedProducts = JSON.stringify(updates.affectedProducts);
    }
    if (updates.affectedRegions) {
      updateFields.affectedRegions = JSON.stringify(updates.affectedRegions);
    }
    if (updates.mitigationActions) {
      updateFields.mitigationActions = JSON.stringify(updates.mitigationActions);
    }
    if (updates.metadata) {
      updateFields.metadata = JSON.stringify(updates.metadata);
    }

    const record = await this.risksTable.update(riskId, updateFields);
    return this.mapRiskRecord(record);
  }

  // Metrics tracking
  async createMetrics(params: {
    period: string;
    periodType: 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly';
    perfectOrderRate?: number;
    onTimeDeliveryRate?: number;
    fillRate?: number;
    forecastAccuracy?: number;
    inventoryTurnover?: number;
    daysInventoryOutstanding?: number;
    cashToCashCycleTime?: number;
    supplierLeadTime?: number;
    orderCycleTime?: number;
    supplyChainCost?: number;
    currency?: string;
    totalShipments?: number;
    totalOrdersProcessed?: number;
    returnRate?: number;
    damageRate?: number;
    stockoutIncidents?: number;
    supplierDefectRate?: number;
    carbonFootprint?: number;
    notes?: string;
    metadata?: Record<string, any>;
  }): Promise<SupplyChainMetrics> {
    const metricsNumber = this.generateMetricsNumber();
    const now = new Date().toISOString();

    const record = await this.metricsTable.create({
      metricsNumber,
      period: params.period,
      periodType: params.periodType,
      perfectOrderRate: params.perfectOrderRate || 0,
      onTimeDeliveryRate: params.onTimeDeliveryRate || 0,
      fillRate: params.fillRate || 0,
      forecastAccuracy: params.forecastAccuracy || 0,
      inventoryTurnover: params.inventoryTurnover || 0,
      daysInventoryOutstanding: params.daysInventoryOutstanding || 0,
      cashToCashCycleTime: params.cashToCashCycleTime || 0,
      supplierLeadTime: params.supplierLeadTime || 0,
      orderCycleTime: params.orderCycleTime || 0,
      supplyChainCost: params.supplyChainCost || 0,
      currency: params.currency || 'USD',
      freightCostPerUnit: 0,
      warehouseCostPerUnit: 0,
      totalShipments: params.totalShipments || 0,
      totalOrdersProcessed: params.totalOrdersProcessed || 0,
      returnRate: params.returnRate || 0,
      damageRate: params.damageRate || 0,
      stockoutIncidents: params.stockoutIncidents || 0,
      supplierDefectRate: params.supplierDefectRate || 0,
      carbonFootprint: params.carbonFootprint || 0,
      notes: params.notes || '',
      metadata: params.metadata ? JSON.stringify(params.metadata) : '{}',
      createdAt: now,
      updatedAt: now,
    });

    return this.mapMetricsRecord(record);
  }

  async listMetrics(filters?: { period?: string; periodType?: string; limit?: number }): Promise<SupplyChainMetrics[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters?.period) {
      conditions.push(`{period} = '${filters.period}'`);
    }
    if (filters?.periodType) {
      conditions.push(`{periodType} = '${filters.periodType}'`);
    }

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await this.metricsTable
      .select({
        filterByFormula: filterFormula || undefined,
        maxRecords: filters?.limit || 100,
        sort: [{ field: 'period', direction: 'desc' }],
      })
      .all();

    return records.map(this.mapMetricsRecord);
  }

  // Mapping functions
  private mapSupplierRecord(record: any): Supplier {
    return {
      id: record.id,
      supplierNumber: record.fields.supplierNumber || '',
      name: record.fields.name || '',
      companyName: record.fields.companyName || '',
      supplierType: record.fields.supplierType || '',
      status: record.fields.status || 'active',
      contactName: record.fields.contactName || '',
      email: record.fields.email || '',
      phone: record.fields.phone || '',
      address: record.fields.address ? JSON.parse(record.fields.address) : {},
      taxId: record.fields.taxId || '',
      bankDetails: record.fields.bankDetails ? JSON.parse(record.fields.bankDetails) : {},
      paymentTerms: record.fields.paymentTerms || '',
      creditLimit: record.fields.creditLimit || 0,
      currency: record.fields.currency || 'USD',
      leadTime: record.fields.leadTime || 0,
      minimumOrderValue: record.fields.minimumOrderValue || 0,
      rating: record.fields.rating || 0,
      certifications: record.fields.certifications ? JSON.parse(record.fields.certifications) : [],
      productCategories: record.fields.productCategories ? JSON.parse(record.fields.productCategories) : [],
      annualVolume: record.fields.annualVolume || 0,
      performanceScore: record.fields.performanceScore || 0,
      lastAuditDate: record.fields.lastAuditDate || '',
      nextAuditDate: record.fields.nextAuditDate || '',
      notes: record.fields.notes || '',
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {},
      createdAt: record.fields.createdAt || '',
      updatedAt: record.fields.updatedAt || '',
    };
  }

  private mapProcurementRecord(record: any): ProcurementRequest {
    return {
      id: record.id,
      requestNumber: record.fields.requestNumber || '',
      title: record.fields.title || '',
      description: record.fields.description || '',
      status: record.fields.status || 'requisition',
      priority: record.fields.priority || 'medium',
      requestedBy: record.fields.requestedBy || '',
      department: record.fields.department || '',
      items: record.fields.items ? JSON.parse(record.fields.items) : [],
      totalEstimatedValue: record.fields.totalEstimatedValue || 0,
      currency: record.fields.currency || 'USD',
      budgetCode: record.fields.budgetCode || '',
      preferredSuppliers: record.fields.preferredSuppliers ? JSON.parse(record.fields.preferredSuppliers) : [],
      deliveryLocation: record.fields.deliveryLocation || '',
      requiredByDate: record.fields.requiredByDate || '',
      rfqSentDate: record.fields.rfqSentDate || '',
      rfqDeadline: record.fields.rfqDeadline || '',
      quotesReceived: record.fields.quotesReceived || 0,
      selectedQuoteId: record.fields.selectedQuoteId || '',
      approvedBy: record.fields.approvedBy || '',
      approvedDate: record.fields.approvedDate || '',
      rejectionReason: record.fields.rejectionReason || '',
      poNumber: record.fields.poNumber || '',
      notes: record.fields.notes || '',
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {},
      createdAt: record.fields.createdAt || '',
      updatedAt: record.fields.updatedAt || '',
    };
  }

  private mapShipmentRecord(record: any): Shipment {
    return {
      id: record.id,
      shipmentNumber: record.fields.shipmentNumber || '',
      status: record.fields.status || 'pending',
      mode: record.fields.mode || 'road',
      incoTerm: record.fields.incoTerm || '',
      originWarehouseId: record.fields.originWarehouseId || '',
      originAddress: record.fields.originAddress ? JSON.parse(record.fields.originAddress) : {},
      destinationWarehouseId: record.fields.destinationWarehouseId || '',
      destinationAddress: record.fields.destinationAddress ? JSON.parse(record.fields.destinationAddress) : {},
      carrierId: record.fields.carrierId || '',
      carrierName: record.fields.carrierName || '',
      trackingNumber: record.fields.trackingNumber || '',
      billOfLading: record.fields.billOfLading || '',
      referenceNumber: record.fields.referenceNumber || '',
      items: record.fields.items ? JSON.parse(record.fields.items) : [],
      totalWeight: record.fields.totalWeight || 0,
      totalVolume: record.fields.totalVolume || 0,
      totalValue: record.fields.totalValue || 0,
      currency: record.fields.currency || 'USD',
      shippingCost: record.fields.shippingCost || 0,
      insuranceValue: record.fields.insuranceValue || 0,
      estimatedDepartureDate: record.fields.estimatedDepartureDate || '',
      actualDepartureDate: record.fields.actualDepartureDate || '',
      estimatedArrivalDate: record.fields.estimatedArrivalDate || '',
      actualArrivalDate: record.fields.actualArrivalDate || '',
      customsStatus: record.fields.customsStatus || '',
      customsClearanceDate: record.fields.customsClearanceDate || '',
      deliverySignature: record.fields.deliverySignature || '',
      deliveryNotes: record.fields.deliveryNotes || '',
      delayReason: record.fields.delayReason || '',
      documents: record.fields.documents ? JSON.parse(record.fields.documents) : [],
      milestones: record.fields.milestones ? JSON.parse(record.fields.milestones) : [],
      notes: record.fields.notes || '',
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {},
      createdAt: record.fields.createdAt || '',
      updatedAt: record.fields.updatedAt || '',
    };
  }

  private mapCarrierRecord(record: any): Carrier {
    return {
      id: record.id,
      carrierNumber: record.fields.carrierNumber || '',
      name: record.fields.name || '',
      carrierType: record.fields.carrierType || 'trucking',
      status: record.fields.status || 'active',
      contactName: record.fields.contactName || '',
      email: record.fields.email || '',
      phone: record.fields.phone || '',
      address: record.fields.address ? JSON.parse(record.fields.address) : {},
      servicesOffered: record.fields.servicesOffered ? JSON.parse(record.fields.servicesOffered) : [],
      coverageAreas: record.fields.coverageAreas ? JSON.parse(record.fields.coverageAreas) : [],
      trackingApiUrl: record.fields.trackingApiUrl || '',
      trackingApiKey: record.fields.trackingApiKey || '',
      accountNumber: record.fields.accountNumber || '',
      paymentTerms: record.fields.paymentTerms || '',
      currency: record.fields.currency || 'USD',
      rating: record.fields.rating || 0,
      onTimeDeliveryRate: record.fields.onTimeDeliveryRate || 0,
      averageTransitTime: record.fields.averageTransitTime || 0,
      insuranceAvailable: record.fields.insuranceAvailable ?? false,
      customsClearanceSupport: record.fields.customsClearanceSupport ?? false,
      pricing: record.fields.pricing ? JSON.parse(record.fields.pricing) : [],
      certifications: record.fields.certifications ? JSON.parse(record.fields.certifications) : [],
      notes: record.fields.notes || '',
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {},
      createdAt: record.fields.createdAt || '',
      updatedAt: record.fields.updatedAt || '',
    };
  }

  private mapForecastRecord(record: any): DemandForecast {
    return {
      id: record.id,
      forecastNumber: record.fields.forecastNumber || '',
      productId: record.fields.productId || '',
      productName: record.fields.productName || '',
      warehouseId: record.fields.warehouseId || '',
      forecastPeriod: record.fields.forecastPeriod || '',
      method: record.fields.method || 'moving-average',
      historicalDataPoints: record.fields.historicalDataPoints || 0,
      forecastedDemand: record.fields.forecastedDemand || 0,
      confidence: record.fields.confidence || 0,
      actualDemand: record.fields.actualDemand || 0,
      accuracy: record.fields.accuracy || 0,
      seasonalityFactor: record.fields.seasonalityFactor || 1,
      trendFactor: record.fields.trendFactor || 1,
      baselineDemand: record.fields.baselineDemand || 0,
      adjustments: record.fields.adjustments ? JSON.parse(record.fields.adjustments) : [],
      safetyStock: record.fields.safetyStock || 0,
      reorderPoint: record.fields.reorderPoint || 0,
      economicOrderQuantity: record.fields.economicOrderQuantity || 0,
      leadTime: record.fields.leadTime || 0,
      generatedBy: record.fields.generatedBy || '',
      approvedBy: record.fields.approvedBy || '',
      notes: record.fields.notes || '',
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {},
      createdAt: record.fields.createdAt || '',
      updatedAt: record.fields.updatedAt || '',
    };
  }

  private mapRouteRecord(record: any): Route {
    return {
      id: record.id,
      routeNumber: record.fields.routeNumber || '',
      name: record.fields.name || '',
      status: record.fields.status || 'planned',
      vehicleId: record.fields.vehicleId || '',
      vehicleType: record.fields.vehicleType || '',
      driverId: record.fields.driverId || '',
      driverName: record.fields.driverName || '',
      origin: record.fields.origin ? JSON.parse(record.fields.origin) : { name: '', address: '' },
      destination: record.fields.destination ? JSON.parse(record.fields.destination) : { name: '', address: '' },
      stops: record.fields.stops ? JSON.parse(record.fields.stops) : [],
      totalDistance: record.fields.totalDistance || 0,
      estimatedDuration: record.fields.estimatedDuration || 0,
      actualDuration: record.fields.actualDuration || 0,
      departureTime: record.fields.departureTime || '',
      arrivalTime: record.fields.arrivalTime || '',
      capacity: record.fields.capacity ? JSON.parse(record.fields.capacity) : {},
      utilization: record.fields.utilization ? JSON.parse(record.fields.utilization) : {},
      cost: record.fields.cost || 0,
      currency: record.fields.currency || 'USD',
      fuelCost: record.fields.fuelCost || 0,
      tollCost: record.fields.tollCost || 0,
      optimizationScore: record.fields.optimizationScore || 0,
      notes: record.fields.notes || '',
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {},
      createdAt: record.fields.createdAt || '',
      updatedAt: record.fields.updatedAt || '',
    };
  }

  private mapInspectionRecord(record: any): QualityInspection {
    return {
      id: record.id,
      inspectionNumber: record.fields.inspectionNumber || '',
      inspectionType: record.fields.inspectionType || 'receiving',
      status: record.fields.status || 'pending',
      shipmentId: record.fields.shipmentId || '',
      productId: record.fields.productId || '',
      productName: record.fields.productName || '',
      supplierId: record.fields.supplierId || '',
      supplierName: record.fields.supplierName || '',
      quantity: record.fields.quantity || 0,
      sampleSize: record.fields.sampleSize || 0,
      inspectorId: record.fields.inspectorId || '',
      inspectorName: record.fields.inspectorName || '',
      inspectionDate: record.fields.inspectionDate || '',
      location: record.fields.location || '',
      checkpoints: record.fields.checkpoints ? JSON.parse(record.fields.checkpoints) : [],
      defectsFound: record.fields.defectsFound || 0,
      defectTypes: record.fields.defectTypes ? JSON.parse(record.fields.defectTypes) : [],
      acceptedQuantity: record.fields.acceptedQuantity || 0,
      rejectedQuantity: record.fields.rejectedQuantity || 0,
      acceptanceRate: record.fields.acceptanceRate || 0,
      overallScore: record.fields.overallScore || 0,
      passed: record.fields.passed ?? false,
      correctiveActions: record.fields.correctiveActions ? JSON.parse(record.fields.correctiveActions) : [],
      photos: record.fields.photos ? JSON.parse(record.fields.photos) : [],
      documents: record.fields.documents ? JSON.parse(record.fields.documents) : [],
      notes: record.fields.notes || '',
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {},
      createdAt: record.fields.createdAt || '',
      updatedAt: record.fields.updatedAt || '',
    };
  }

  private mapRiskRecord(record: any): SupplyChainRisk {
    return {
      id: record.id,
      riskNumber: record.fields.riskNumber || '',
      title: record.fields.title || '',
      description: record.fields.description || '',
      riskLevel: record.fields.riskLevel || 'medium',
      category: record.fields.category || '',
      status: record.fields.status || 'identified',
      probability: record.fields.probability || 0,
      impact: record.fields.impact || 0,
      riskScore: record.fields.riskScore || 0,
      affectedSuppliers: record.fields.affectedSuppliers ? JSON.parse(record.fields.affectedSuppliers) : [],
      affectedProducts: record.fields.affectedProducts ? JSON.parse(record.fields.affectedProducts) : [],
      affectedRegions: record.fields.affectedRegions ? JSON.parse(record.fields.affectedRegions) : [],
      identifiedBy: record.fields.identifiedBy || '',
      identifiedDate: record.fields.identifiedDate || '',
      mitigationPlan: record.fields.mitigationPlan || '',
      mitigationActions: record.fields.mitigationActions ? JSON.parse(record.fields.mitigationActions) : [],
      contingencyPlan: record.fields.contingencyPlan || '',
      monitoringFrequency: record.fields.monitoringFrequency || '',
      lastReviewDate: record.fields.lastReviewDate || '',
      nextReviewDate: record.fields.nextReviewDate || '',
      ownerId: record.fields.ownerId || '',
      ownerName: record.fields.ownerName || '',
      resolvedDate: record.fields.resolvedDate || '',
      notes: record.fields.notes || '',
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {},
      createdAt: record.fields.createdAt || '',
      updatedAt: record.fields.updatedAt || '',
    };
  }

  private mapMetricsRecord(record: any): SupplyChainMetrics {
    return {
      id: record.id,
      metricsNumber: record.fields.metricsNumber || '',
      period: record.fields.period || '',
      periodType: record.fields.periodType || 'monthly',
      perfectOrderRate: record.fields.perfectOrderRate || 0,
      onTimeDeliveryRate: record.fields.onTimeDeliveryRate || 0,
      fillRate: record.fields.fillRate || 0,
      forecastAccuracy: record.fields.forecastAccuracy || 0,
      inventoryTurnover: record.fields.inventoryTurnover || 0,
      daysInventoryOutstanding: record.fields.daysInventoryOutstanding || 0,
      cashToCashCycleTime: record.fields.cashToCashCycleTime || 0,
      supplierLeadTime: record.fields.supplierLeadTime || 0,
      orderCycleTime: record.fields.orderCycleTime || 0,
      supplyChainCost: record.fields.supplyChainCost || 0,
      currency: record.fields.currency || 'USD',
      freightCostPerUnit: record.fields.freightCostPerUnit || 0,
      warehouseCostPerUnit: record.fields.warehouseCostPerUnit || 0,
      totalShipments: record.fields.totalShipments || 0,
      totalOrdersProcessed: record.fields.totalOrdersProcessed || 0,
      returnRate: record.fields.returnRate || 0,
      damageRate: record.fields.damageRate || 0,
      stockoutIncidents: record.fields.stockoutIncidents || 0,
      supplierDefectRate: record.fields.supplierDefectRate || 0,
      carbonFootprint: record.fields.carbonFootprint || 0,
      notes: record.fields.notes || '',
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {},
      createdAt: record.fields.createdAt || '',
      updatedAt: record.fields.updatedAt || '',
    };
  }
}

export const supplyChainService = new SupplyChainService();
