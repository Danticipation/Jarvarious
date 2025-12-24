import Airtable from 'airtable';

// Initialize Airtable
const apiKey = process.env.AIRTABLE_API_KEY || '';
const baseId = process.env.AIRTABLE_BASE_ID || '';
const base = new Airtable({ apiKey }).base(baseId);

// Types
export type AssetStatus = 'available' | 'in-use' | 'maintenance' | 'retired' | 'disposed';
export type AssetType = 'it-equipment' | 'furniture' | 'vehicle' | 'machinery' | 'tool' | 'fixture' | 'other';
export type DepreciationMethod = 'straight-line' | 'declining-balance' | 'sum-of-years' | 'units-of-production';
export type MaintenanceType = 'preventive' | 'corrective' | 'predictive' | 'emergency';
export type MaintenanceStatus = 'scheduled' | 'in-progress' | 'completed' | 'cancelled';
export type DisposalMethod = 'sold' | 'donated' | 'recycled' | 'scrapped' | 'returned';

export interface Asset {
  id: string;
  assetTag: string;
  name: string;
  description?: string;
  type: AssetType;
  category: string;
  status: AssetStatus;
  serialNumber?: string;
  manufacturer?: string;
  model?: string;
  purchaseDate: string;
  purchasePrice: number;
  currency: string;
  currentValue: number;
  salvageValue: number;
  usefulLife: number; // years
  depreciationMethod: DepreciationMethod;
  location?: string;
  assignedTo?: string;
  assignedDate?: string;
  warrantyExpiry?: string;
  specifications: Record<string, any>;
  tags: string[];
  images: string[];
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface AssetAssignment {
  id: string;
  assetId: string;
  assignedTo: string;
  assignedBy: string;
  assignedDate: string;
  returnDate?: string;
  location?: string;
  notes?: string;
  isActive: boolean;
  createdAt: string;
}

export interface MaintenanceSchedule {
  id: string;
  assetId: string;
  maintenanceType: MaintenanceType;
  title: string;
  description?: string;
  scheduledDate: string;
  completedDate?: string;
  status: MaintenanceStatus;
  assignedTo?: string;
  cost?: number;
  currency: string;
  vendor?: string;
  notes?: string;
  nextMaintenanceDate?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Depreciation {
  id: string;
  assetId: string;
  periodStart: string;
  periodEnd: string;
  openingValue: number;
  depreciationAmount: number;
  closingValue: number;
  accumulatedDepreciation: number;
  method: DepreciationMethod;
  currency: string;
  createdAt: string;
}

export interface AssetDisposal {
  id: string;
  assetId: string;
  disposalDate: string;
  disposalMethod: DisposalMethod;
  salePrice?: number;
  buyerDetails?: string;
  reason: string;
  approvedBy?: string;
  documentationUrl?: string;
  currency: string;
  createdAt: string;
  createdBy: string;
}

export interface AssetAudit {
  id: string;
  title: string;
  description?: string;
  auditDate: string;
  conductedBy: string;
  assetsChecked: string[];
  discrepancies: {
    assetId: string;
    issue: string;
    resolved: boolean;
  }[];
  status: 'planned' | 'in-progress' | 'completed';
  createdAt: string;
  updatedAt: string;
}

class AssetsService {
  private base = base;

  // Asset Management
  async createAsset(params: {
    name: string;
    description?: string;
    type: AssetType;
    category: string;
    serialNumber?: string;
    manufacturer?: string;
    model?: string;
    purchaseDate: string;
    purchasePrice: number;
    currency?: string;
    salvageValue?: number;
    usefulLife: number;
    depreciationMethod?: DepreciationMethod;
    location?: string;
    warrantyExpiry?: string;
    specifications?: Record<string, any>;
    tags?: string[];
    images?: string[];
    createdBy: string;
  }): Promise<Asset> {
    const assetTag = this.generateAssetTag(params.type);
    const now = new Date().toISOString();
    const currency = params.currency || 'USD';

    const record = await this.base('Assets').create({
      assetTag,
      name: params.name,
      description: params.description,
      type: params.type,
      category: params.category,
      status: 'available',
      serialNumber: params.serialNumber,
      manufacturer: params.manufacturer,
      model: params.model,
      purchaseDate: params.purchaseDate,
      purchasePrice: params.purchasePrice,
      currency,
      currentValue: params.purchasePrice,
      salvageValue: params.salvageValue || 0,
      usefulLife: params.usefulLife,
      depreciationMethod: params.depreciationMethod || 'straight-line',
      location: params.location,
      warrantyExpiry: params.warrantyExpiry,
      specifications: params.specifications || {},
      tags: params.tags || [],
      images: params.images || [],
      createdAt: now,
      updatedAt: now,
      createdBy: params.createdBy,
    });

    return this.formatAssetRecord(record);
  }

  async getAsset(assetId: string): Promise<Asset | null> {
    try {
      const record = await this.base('Assets').find(assetId);
      return this.formatAssetRecord(record);
    } catch (error: any) {
      return null;
    }
  }

  async listAssets(filters: {
    status?: AssetStatus;
    type?: AssetType;
    category?: string;
    assignedTo?: string;
    location?: string;
    limit?: number;
  }): Promise<Asset[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters.status) conditions.push(`{status} = '${filters.status}'`);
    if (filters.type) conditions.push(`{type} = '${filters.type}'`);
    if (filters.category) conditions.push(`{category} = '${filters.category}'`);
    if (filters.assignedTo) conditions.push(`{assignedTo} = '${filters.assignedTo}'`);
    if (filters.location) conditions.push(`{location} = '${filters.location}'`);

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await this.base('Assets')
      .select({
        filterByFormula: filterFormula || undefined,
        maxRecords: filters.limit || 100,
        sort: [{ field: 'createdAt', direction: 'desc' }],
      })
      .all();

    return records.map(record => this.formatAssetRecord(record));
  }

  async updateAsset(assetId: string, updates: Partial<Asset>): Promise<Asset> {
    const updateData: any = {
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    const record = await this.base('Assets').update(assetId, updateData);
    return this.formatAssetRecord(record);
  }

  async deleteAsset(assetId: string): Promise<void> {
    await this.base('Assets').destroy(assetId);
  }

  // Asset Assignment
  async assignAsset(params: {
    assetId: string;
    assignedTo: string;
    assignedBy: string;
    location?: string;
    notes?: string;
  }): Promise<AssetAssignment> {
    const now = new Date().toISOString();

    // Update asset status
    await this.base('Assets').update(params.assetId, {
      status: 'in-use',
      assignedTo: params.assignedTo,
      assignedDate: now,
      updatedAt: now,
    });

    // Create assignment record
    const record = await this.base('AssetAssignments').create({
      assetId: params.assetId,
      assignedTo: params.assignedTo,
      assignedBy: params.assignedBy,
      assignedDate: now,
      location: params.location,
      notes: params.notes,
      isActive: true,
      createdAt: now,
    });

    return this.formatAssignmentRecord(record);
  }

  async returnAsset(assetId: string, notes?: string): Promise<Asset> {
    const now = new Date().toISOString();

    // Find active assignment
    const assignments = await this.base('AssetAssignments')
      .select({
        filterByFormula: `AND({assetId} = '${assetId}', {isActive} = TRUE())`,
      })
      .all();

    if (assignments.length > 0) {
      // Deactivate assignment
      await this.base('AssetAssignments').update(assignments[0].id, {
        isActive: false,
        returnDate: now,
        notes: notes ? `${assignments[0].fields.notes || ''}\nReturn: ${notes}` : assignments[0].fields.notes,
      });
    }

    // Update asset
    const record = await this.base('Assets').update(assetId, {
      status: 'available',
      assignedTo: null,
      assignedDate: null,
      updatedAt: now,
    });

    return this.formatAssetRecord(record);
  }

  async listAssignments(filters: {
    assetId?: string;
    assignedTo?: string;
    isActive?: boolean;
  }): Promise<AssetAssignment[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters.assetId) conditions.push(`{assetId} = '${filters.assetId}'`);
    if (filters.assignedTo) conditions.push(`{assignedTo} = '${filters.assignedTo}'`);
    if (filters.isActive !== undefined) {
      conditions.push(`{isActive} = ${filters.isActive ? 'TRUE()' : 'FALSE()'}`);
    }

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await this.base('AssetAssignments')
      .select({
        filterByFormula: filterFormula || undefined,
        sort: [{ field: 'assignedDate', direction: 'desc' }],
      })
      .all();

    return records.map(record => this.formatAssignmentRecord(record));
  }

  // Maintenance Management
  async scheduleMaintenance(params: {
    assetId: string;
    maintenanceType: MaintenanceType;
    title: string;
    description?: string;
    scheduledDate: string;
    assignedTo?: string;
    cost?: number;
    currency?: string;
    vendor?: string;
    notes?: string;
  }): Promise<MaintenanceSchedule> {
    const now = new Date().toISOString();

    const record = await this.base('MaintenanceSchedules').create({
      assetId: params.assetId,
      maintenanceType: params.maintenanceType,
      title: params.title,
      description: params.description,
      scheduledDate: params.scheduledDate,
      status: 'scheduled',
      assignedTo: params.assignedTo,
      cost: params.cost,
      currency: params.currency || 'USD',
      vendor: params.vendor,
      notes: params.notes,
      createdAt: now,
      updatedAt: now,
    });

    return this.formatMaintenanceRecord(record);
  }

  async completeMaintenance(
    maintenanceId: string,
    params: {
      completedDate: string;
      cost?: number;
      notes?: string;
      nextMaintenanceDate?: string;
    }
  ): Promise<MaintenanceSchedule> {
    const record = await this.base('MaintenanceSchedules').update(maintenanceId, {
      status: 'completed',
      completedDate: params.completedDate,
      cost: params.cost,
      notes: params.notes,
      nextMaintenanceDate: params.nextMaintenanceDate,
      updatedAt: new Date().toISOString(),
    });

    return this.formatMaintenanceRecord(record);
  }

  async listMaintenance(filters: {
    assetId?: string;
    status?: MaintenanceStatus;
    maintenanceType?: MaintenanceType;
    scheduledAfter?: string;
  }): Promise<MaintenanceSchedule[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters.assetId) conditions.push(`{assetId} = '${filters.assetId}'`);
    if (filters.status) conditions.push(`{status} = '${filters.status}'`);
    if (filters.maintenanceType) conditions.push(`{maintenanceType} = '${filters.maintenanceType}'`);
    if (filters.scheduledAfter) conditions.push(`IS_AFTER({scheduledDate}, '${filters.scheduledAfter}')`);

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await this.base('MaintenanceSchedules')
      .select({
        filterByFormula: filterFormula || undefined,
        sort: [{ field: 'scheduledDate', direction: 'asc' }],
      })
      .all();

    return records.map(record => this.formatMaintenanceRecord(record));
  }

  // Depreciation Management
  async calculateDepreciation(assetId: string, periodStart: string, periodEnd: string): Promise<Depreciation> {
    const asset = await this.getAsset(assetId);
    if (!asset) throw new Error('Asset not found');

    const now = new Date().toISOString();
    const yearsElapsed = this.calculateYears(asset.purchaseDate, periodEnd);

    let depreciationAmount = 0;
    let accumulatedDepreciation = 0;

    switch (asset.depreciationMethod) {
      case 'straight-line':
        const annualDepreciation = (asset.purchasePrice - asset.salvageValue) / asset.usefulLife;
        depreciationAmount = annualDepreciation * this.calculateYears(periodStart, periodEnd);
        accumulatedDepreciation = annualDepreciation * Math.min(yearsElapsed, asset.usefulLife);
        break;

      case 'declining-balance':
        const rate = 2 / asset.usefulLife; // Double-declining balance
        const bookValue = asset.purchasePrice - (await this.getAccumulatedDepreciation(assetId));
        depreciationAmount = bookValue * rate * this.calculateYears(periodStart, periodEnd);
        accumulatedDepreciation = (await this.getAccumulatedDepreciation(assetId)) + depreciationAmount;
        break;

      case 'sum-of-years':
        const sumOfYears = (asset.usefulLife * (asset.usefulLife + 1)) / 2;
        const remainingLife = Math.max(0, asset.usefulLife - Math.floor(yearsElapsed));
        depreciationAmount =
          (((asset.purchasePrice - asset.salvageValue) * remainingLife) / sumOfYears) *
          this.calculateYears(periodStart, periodEnd);
        accumulatedDepreciation = (await this.getAccumulatedDepreciation(assetId)) + depreciationAmount;
        break;

      case 'units-of-production':
        // Would require usage units data
        depreciationAmount = 0;
        accumulatedDepreciation = await this.getAccumulatedDepreciation(assetId);
        break;
    }

    const openingValue = asset.currentValue;
    const closingValue = Math.max(openingValue - depreciationAmount, asset.salvageValue);

    const record = await this.base('Depreciations').create({
      assetId,
      periodStart,
      periodEnd,
      openingValue,
      depreciationAmount,
      closingValue,
      accumulatedDepreciation,
      method: asset.depreciationMethod,
      currency: asset.currency,
      createdAt: now,
    });

    // Update asset current value
    await this.base('Assets').update(assetId, {
      currentValue: closingValue,
      updatedAt: now,
    });

    return this.formatDepreciationRecord(record);
  }

  async listDepreciations(assetId: string): Promise<Depreciation[]> {
    const records = await this.base('Depreciations')
      .select({
        filterByFormula: `{assetId} = '${assetId}'`,
        sort: [{ field: 'periodEnd', direction: 'desc' }],
      })
      .all();

    return records.map(record => this.formatDepreciationRecord(record));
  }

  private async getAccumulatedDepreciation(assetId: string): Promise<number> {
    const depreciations = await this.listDepreciations(assetId);
    return depreciations.reduce((sum, d) => sum + d.depreciationAmount, 0);
  }

  // Asset Disposal
  async disposeAsset(params: {
    assetId: string;
    disposalDate: string;
    disposalMethod: DisposalMethod;
    salePrice?: number;
    buyerDetails?: string;
    reason: string;
    approvedBy?: string;
    documentationUrl?: string;
    currency?: string;
    createdBy: string;
  }): Promise<AssetDisposal> {
    const now = new Date().toISOString();

    // Update asset status
    await this.base('Assets').update(params.assetId, {
      status: 'disposed',
      updatedAt: now,
    });

    // Create disposal record
    const record = await this.base('AssetDisposals').create({
      assetId: params.assetId,
      disposalDate: params.disposalDate,
      disposalMethod: params.disposalMethod,
      salePrice: params.salePrice,
      buyerDetails: params.buyerDetails,
      reason: params.reason,
      approvedBy: params.approvedBy,
      documentationUrl: params.documentationUrl,
      currency: params.currency || 'USD',
      createdAt: now,
      createdBy: params.createdBy,
    });

    return this.formatDisposalRecord(record);
  }

  async listDisposals(filters: { assetId?: string; disposalMethod?: DisposalMethod }): Promise<AssetDisposal[]> {
    let filterFormula = '';
    const conditions: string[] = [];

    if (filters.assetId) conditions.push(`{assetId} = '${filters.assetId}'`);
    if (filters.disposalMethod) conditions.push(`{disposalMethod} = '${filters.disposalMethod}'`);

    if (conditions.length > 0) {
      filterFormula = `AND(${conditions.join(', ')})`;
    }

    const records = await this.base('AssetDisposals')
      .select({
        filterByFormula: filterFormula || undefined,
        sort: [{ field: 'disposalDate', direction: 'desc' }],
      })
      .all();

    return records.map(record => this.formatDisposalRecord(record));
  }

  // Asset Audit
  async createAudit(params: {
    title: string;
    description?: string;
    auditDate: string;
    conductedBy: string;
    assetsChecked: string[];
  }): Promise<AssetAudit> {
    const now = new Date().toISOString();

    const record = await this.base('AssetAudits').create({
      title: params.title,
      description: params.description,
      auditDate: params.auditDate,
      conductedBy: params.conductedBy,
      assetsChecked: params.assetsChecked,
      discrepancies: [],
      status: 'planned',
      createdAt: now,
      updatedAt: now,
    });

    return this.formatAuditRecord(record);
  }

  async updateAudit(auditId: string, updates: Partial<AssetAudit>): Promise<AssetAudit> {
    const updateData: any = {
      ...updates,
      updatedAt: new Date().toISOString(),
    };

    const record = await this.base('AssetAudits').update(auditId, updateData);
    return this.formatAuditRecord(record);
  }

  async listAudits(filters: { status?: string }): Promise<AssetAudit[]> {
    let filterFormula = '';
    if (filters.status) {
      filterFormula = `{status} = '${filters.status}'`;
    }

    const records = await this.base('AssetAudits')
      .select({
        filterByFormula: filterFormula || undefined,
        sort: [{ field: 'auditDate', direction: 'desc' }],
      })
      .all();

    return records.map(record => this.formatAuditRecord(record));
  }

  // Helper methods
  private generateAssetTag(type: AssetType): string {
    const prefix = type.substring(0, 2).toUpperCase();
    const timestamp = Date.now().toString(36).toUpperCase();
    const random = Math.random().toString(36).substring(2, 6).toUpperCase();
    return `${prefix}-${timestamp}-${random}`;
  }

  private calculateYears(startDate: string, endDate: string): number {
    const start = new Date(startDate).getTime();
    const end = new Date(endDate).getTime();
    return (end - start) / (1000 * 60 * 60 * 24 * 365);
  }

  // Format methods
  private formatAssetRecord(record: any): Asset {
    return {
      id: record.id,
      assetTag: record.fields.assetTag,
      name: record.fields.name,
      description: record.fields.description,
      type: record.fields.type,
      category: record.fields.category,
      status: record.fields.status,
      serialNumber: record.fields.serialNumber,
      manufacturer: record.fields.manufacturer,
      model: record.fields.model,
      purchaseDate: record.fields.purchaseDate,
      purchasePrice: record.fields.purchasePrice,
      currency: record.fields.currency || 'USD',
      currentValue: record.fields.currentValue,
      salvageValue: record.fields.salvageValue || 0,
      usefulLife: record.fields.usefulLife,
      depreciationMethod: record.fields.depreciationMethod,
      location: record.fields.location,
      assignedTo: record.fields.assignedTo,
      assignedDate: record.fields.assignedDate,
      warrantyExpiry: record.fields.warrantyExpiry,
      specifications: record.fields.specifications || {},
      tags: record.fields.tags || [],
      images: record.fields.images || [],
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
      createdBy: record.fields.createdBy,
    };
  }

  private formatAssignmentRecord(record: any): AssetAssignment {
    return {
      id: record.id,
      assetId: record.fields.assetId,
      assignedTo: record.fields.assignedTo,
      assignedBy: record.fields.assignedBy,
      assignedDate: record.fields.assignedDate,
      returnDate: record.fields.returnDate,
      location: record.fields.location,
      notes: record.fields.notes,
      isActive: record.fields.isActive || false,
      createdAt: record.fields.createdAt,
    };
  }

  private formatMaintenanceRecord(record: any): MaintenanceSchedule {
    return {
      id: record.id,
      assetId: record.fields.assetId,
      maintenanceType: record.fields.maintenanceType,
      title: record.fields.title,
      description: record.fields.description,
      scheduledDate: record.fields.scheduledDate,
      completedDate: record.fields.completedDate,
      status: record.fields.status,
      assignedTo: record.fields.assignedTo,
      cost: record.fields.cost,
      currency: record.fields.currency || 'USD',
      vendor: record.fields.vendor,
      notes: record.fields.notes,
      nextMaintenanceDate: record.fields.nextMaintenanceDate,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private formatDepreciationRecord(record: any): Depreciation {
    return {
      id: record.id,
      assetId: record.fields.assetId,
      periodStart: record.fields.periodStart,
      periodEnd: record.fields.periodEnd,
      openingValue: record.fields.openingValue,
      depreciationAmount: record.fields.depreciationAmount,
      closingValue: record.fields.closingValue,
      accumulatedDepreciation: record.fields.accumulatedDepreciation,
      method: record.fields.method,
      currency: record.fields.currency || 'USD',
      createdAt: record.fields.createdAt,
    };
  }

  private formatDisposalRecord(record: any): AssetDisposal {
    return {
      id: record.id,
      assetId: record.fields.assetId,
      disposalDate: record.fields.disposalDate,
      disposalMethod: record.fields.disposalMethod,
      salePrice: record.fields.salePrice,
      buyerDetails: record.fields.buyerDetails,
      reason: record.fields.reason,
      approvedBy: record.fields.approvedBy,
      documentationUrl: record.fields.documentationUrl,
      currency: record.fields.currency || 'USD',
      createdAt: record.fields.createdAt,
      createdBy: record.fields.createdBy,
    };
  }

  private formatAuditRecord(record: any): AssetAudit {
    return {
      id: record.id,
      title: record.fields.title,
      description: record.fields.description,
      auditDate: record.fields.auditDate,
      conductedBy: record.fields.conductedBy,
      assetsChecked: record.fields.assetsChecked || [],
      discrepancies: record.fields.discrepancies || [],
      status: record.fields.status,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }
}

export const assetsService = new AssetsService();
