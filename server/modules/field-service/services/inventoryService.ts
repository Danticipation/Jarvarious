// Field Service Module - Inventory Service
// Stock tracking (warehouse + truck), transactions, reorder alerts, and job usage

import {
  Tables,
  fetchAllRecords,
  findRecordById,
  createRecord,
  updateRecord,
  combineFilters,
  buildLinkedRecordFilter,
  clearCache,
  clearTableCache,
} from './fieldServiceAirtable';
import type {
  InventoryItem,
  InventoryTransaction,
  Job,
  Technician,
  InventoryUsageRequest,
  InventoryTransferRequest,
  ServiceResponse,
} from '../types';
import {
  InventoryTransactionType,
  VALIDATION,
  DEFAULTS,
  ERROR_MESSAGES,
} from '../constants';
import type { InventoryTransactionTypeType } from '../constants';

// ============================================================================
// INVENTORY SERVICE CLASS
// ============================================================================

class InventoryService {
  /**
   * Create a new inventory item
   */
  async createInventoryItem(data: Partial<InventoryItem>): Promise<ServiceResponse<InventoryItem>> {
    try {
      // Validate required fields
      if (!data['Name'] || !data['Trade']) {
        return {
          success: false,
          error: 'Name and Trade are required',
        };
      }

      if (!data['Item Code']) {
        // Generate item code from name
        const code = data['Name']
          .toUpperCase()
          .replace(/[^A-Z0-9]/g, '')
          .substring(0, 10);
        data['Item Code'] = code;
      }

      const itemFields: Record<string, any> = {
        'Item Code': data['Item Code'],
        'Name': data['Name'],
        'Description': data['Description'],
        'Category': data['Category'],
        'Trade': data['Trade'],
        'SKU': data['SKU'],
        'UPC': data['UPC'],
        'Manufacturer': data['Manufacturer'],
        'Model Number': data['Model Number'],
        'Warehouse Quantity': data['Warehouse Quantity'] || 0,
        'Reorder Level': data['Reorder Level'] || 10,
        'Reorder Quantity': data['Reorder Quantity'] || 20,
        'Unit Cost': data['Unit Cost'],
        'Is Active': data['Is Active'] !== false,
      };

      if (data['Pricebook Item']) {
        itemFields['Pricebook Item'] = data['Pricebook Item'];
      }

      if (data['Photo']) {
        itemFields['Photo'] = data['Photo'];
      }

      if (data['Truck Quantities JSON']) {
        itemFields['Truck Quantities JSON'] =
          typeof data['Truck Quantities JSON'] === 'string'
            ? data['Truck Quantities JSON']
            : JSON.stringify(data['Truck Quantities JSON']);
      }

      const item = await createRecord<InventoryItem>(Tables.INVENTORY, itemFields);

      return { success: true, data: item };
    } catch (error: any) {
      console.error('Error creating inventory item:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get inventory item by ID
   */
  async getInventoryItemById(itemId: string): Promise<ServiceResponse<InventoryItem>> {
    try {
      const item = await findRecordById<InventoryItem>(Tables.INVENTORY, itemId);
      if (!item) {
        return { success: false, error: 'Inventory item not found' };
      }

      return { success: true, data: item };
    } catch (error: any) {
      console.error('Error fetching inventory item:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get inventory items with filters
   */
  async getInventoryItems(filters?: {
    trade?: string;
    category?: string;
    lowStockOnly?: boolean;
    isActive?: boolean;
    searchTerm?: string;
    limit?: number;
  }): Promise<ServiceResponse<InventoryItem[]>> {
    try {
      const filterParts: string[] = [];

      if (filters?.trade) {
        filterParts.push(`{Trade} = '${filters.trade}'`);
      }

      if (filters?.category) {
        filterParts.push(`{Category} = '${filters.category}'`);
      }

      if (filters?.isActive !== undefined) {
        filterParts.push(`{Is Active} = ${filters.isActive ? 'TRUE()' : 'FALSE()'}`);
      }

      if (filters?.lowStockOnly) {
        // Items where warehouse quantity is below reorder level
        filterParts.push(`{Warehouse Quantity} <= {Reorder Level}`);
      }

      if (filters?.searchTerm) {
        const search = filters.searchTerm.toLowerCase();
        filterParts.push(
          `OR(FIND('${search}', LOWER({Name})), FIND('${search}', LOWER({Item Code})), FIND('${search}', LOWER({SKU})))`
        );
      }

      const filterFormula = combineFilters(filterParts);

      const items = await fetchAllRecords<InventoryItem>(Tables.INVENTORY, {
        filterFormula,
        sort: [{ field: 'Name', direction: 'asc' }],
        maxRecords: filters?.limit || 200,
      });

      return { success: true, data: items };
    } catch (error: any) {
      console.error('Error fetching inventory items:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Update inventory item
   */
  async updateInventoryItem(
    itemId: string,
    updates: Partial<InventoryItem>
  ): Promise<ServiceResponse<InventoryItem>> {
    try {
      const item = await findRecordById<InventoryItem>(Tables.INVENTORY, itemId);
      if (!item) {
        return { success: false, error: 'Inventory item not found' };
      }

      const updateFields: Record<string, any> = {};

      const allowedFields = [
        'Name',
        'Description',
        'Category',
        'SKU',
        'UPC',
        'Manufacturer',
        'Model Number',
        'Warehouse Quantity',
        'Reorder Level',
        'Reorder Quantity',
        'Unit Cost',
        'Is Active',
        'Photo',
        'Truck Quantities JSON',
      ];

      for (const field of allowedFields) {
        if (updates[field as keyof InventoryItem] !== undefined) {
          if (field === 'Truck Quantities JSON' && typeof updates[field as keyof InventoryItem] === 'object') {
            updateFields[field] = JSON.stringify(updates[field as keyof InventoryItem]);
          } else {
            updateFields[field] = updates[field as keyof InventoryItem];
          }
        }
      }

      const updatedItem = await updateRecord<InventoryItem>(
        Tables.INVENTORY,
        itemId,
        updateFields
      );

      clearCache(`${Tables.INVENTORY}:${itemId}`);
      clearTableCache(Tables.INVENTORY);

      return { success: true, data: updatedItem };
    } catch (error: any) {
      console.error('Error updating inventory item:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Record inventory usage on a job (automatic deduction from truck/warehouse)
   */
  async recordJobUsage(
    request: InventoryUsageRequest,
    userId: string
  ): Promise<ServiceResponse<InventoryTransaction[]>> {
    try {
      // Validate job exists
      const job = await findRecordById<Job>(Tables.JOBS, request.jobId);
      if (!job) {
        return { success: false, error: 'Job not found' };
      }

      // Validate technician exists
      const technician = await findRecordById<Technician>(
        Tables.TECHNICIANS,
        request.technicianId
      );
      if (!technician) {
        return { success: false, error: 'Technician not found' };
      }

      const truckLocation = technician['Truck ID'] || 'UNKNOWN';
      const transactions: InventoryTransaction[] = [];

      for (const usageItem of request.items) {
        const item = await findRecordById<InventoryItem>(
          Tables.INVENTORY,
          usageItem.inventoryItemId
        );
        if (!item) {
          continue; // Skip invalid items
        }

        // Try to deduct from truck first, then warehouse
        let quantityRemaining = usageItem.quantity;
        let fromLocation = truckLocation;

        // Parse truck quantities
        const truckQuantities = item['Truck Quantities JSON']
          ? JSON.parse(item['Truck Quantities JSON'])
          : {};

        const truckQty = truckQuantities[truckLocation] || 0;

        if (truckQty >= quantityRemaining) {
          // Deduct entirely from truck
          truckQuantities[truckLocation] = truckQty - quantityRemaining;
        } else {
          // Deduct what's available from truck, rest from warehouse
          if (truckQty > 0) {
            truckQuantities[truckLocation] = 0;
            quantityRemaining -= truckQty;
          }

          // Deduct remainder from warehouse
          const warehouseQty = item['Warehouse Quantity'] || 0;
          if (warehouseQty < quantityRemaining) {
            return {
              success: false,
              error: `${ERROR_MESSAGES.INSUFFICIENT_STOCK}: ${item['Name']} (need ${quantityRemaining}, have ${warehouseQty})`,
            };
          }

          await updateRecord(Tables.INVENTORY, usageItem.inventoryItemId, {
            'Warehouse Quantity': warehouseQty - quantityRemaining,
          });

          fromLocation = 'Warehouse';
        }

        // Update truck quantities
        await updateRecord(Tables.INVENTORY, usageItem.inventoryItemId, {
          'Truck Quantities JSON': JSON.stringify(truckQuantities),
        });

        // Create transaction record
        const transactionFields: Record<string, any> = {
          'Inventory Item': [usageItem.inventoryItemId],
          'Transaction Type': InventoryTransactionType.USAGE,
          'Job': [request.jobId],
          'Technician': [request.technicianId],
          'From Location': fromLocation,
          'Quantity': usageItem.quantity,
          'Unit Cost': item['Unit Cost'],
          'Total Cost': (item['Unit Cost'] || 0) * usageItem.quantity,
          'Transaction Date': new Date().toISOString().split('T')[0],
          'Created By': userId,
        };

        const transaction = await createRecord<InventoryTransaction>(
          Tables.INVENTORY_TRANSACTIONS,
          transactionFields
        );

        transactions.push(transaction);

        clearCache(`${Tables.INVENTORY}:${usageItem.inventoryItemId}`);
      }

      clearTableCache(Tables.INVENTORY);
      clearTableCache(Tables.INVENTORY_TRANSACTIONS);

      return { success: true, data: transactions };
    } catch (error: any) {
      console.error('Error recording job usage:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Transfer inventory between locations (warehouse ↔ truck)
   */
  async transferInventory(
    request: InventoryTransferRequest,
    userId: string
  ): Promise<ServiceResponse<InventoryTransaction>> {
    try {
      const item = await findRecordById<InventoryItem>(
        Tables.INVENTORY,
        request.inventoryItemId
      );
      if (!item) {
        return { success: false, error: 'Inventory item not found' };
      }

      if (request.quantity <= 0) {
        return { success: false, error: ERROR_MESSAGES.INVALID_QUANTITY };
      }

      const truckQuantities = item['Truck Quantities JSON']
        ? JSON.parse(item['Truck Quantities JSON'])
        : {};

      // Handle transfer from warehouse to truck
      if (request.fromLocation === 'Warehouse') {
        const warehouseQty = item['Warehouse Quantity'] || 0;
        if (warehouseQty < request.quantity) {
          return {
            success: false,
            error: `${ERROR_MESSAGES.INSUFFICIENT_STOCK}: Only ${warehouseQty} available in warehouse`,
          };
        }

        // Deduct from warehouse
        await updateRecord(Tables.INVENTORY, request.inventoryItemId, {
          'Warehouse Quantity': warehouseQty - request.quantity,
        });

        // Add to truck
        const currentTruckQty = truckQuantities[request.toLocation] || 0;
        truckQuantities[request.toLocation] = currentTruckQty + request.quantity;

        await updateRecord(Tables.INVENTORY, request.inventoryItemId, {
          'Truck Quantities JSON': JSON.stringify(truckQuantities),
        });
      }
      // Handle transfer from truck to warehouse
      else {
        const truckQty = truckQuantities[request.fromLocation] || 0;
        if (truckQty < request.quantity) {
          return {
            success: false,
            error: `${ERROR_MESSAGES.INSUFFICIENT_STOCK}: Only ${truckQty} available in ${request.fromLocation}`,
          };
        }

        // Deduct from truck
        truckQuantities[request.fromLocation] = truckQty - request.quantity;

        await updateRecord(Tables.INVENTORY, request.inventoryItemId, {
          'Truck Quantities JSON': JSON.stringify(truckQuantities),
        });

        // Add to warehouse
        const warehouseQty = item['Warehouse Quantity'] || 0;
        await updateRecord(Tables.INVENTORY, request.inventoryItemId, {
          'Warehouse Quantity': warehouseQty + request.quantity,
        });
      }

      // Create transaction record
      const transactionFields: Record<string, any> = {
        'Inventory Item': [request.inventoryItemId],
        'Transaction Type': InventoryTransactionType.TRANSFER,
        'From Location': request.fromLocation,
        'To Location': request.toLocation,
        'Quantity': request.quantity,
        'Unit Cost': item['Unit Cost'],
        'Total Cost': (item['Unit Cost'] || 0) * request.quantity,
        'Transaction Date': new Date().toISOString().split('T')[0],
        'Notes': request.notes,
        'Created By': userId,
      };

      if (request.technicianId) {
        transactionFields['Technician'] = [request.technicianId];
      }

      const transaction = await createRecord<InventoryTransaction>(
        Tables.INVENTORY_TRANSACTIONS,
        transactionFields
      );

      clearCache(`${Tables.INVENTORY}:${request.inventoryItemId}`);
      clearTableCache(Tables.INVENTORY);
      clearTableCache(Tables.INVENTORY_TRANSACTIONS);

      return { success: true, data: transaction };
    } catch (error: any) {
      console.error('Error transferring inventory:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Restock inventory (add to warehouse)
   */
  async restockInventory(
    inventoryItemId: string,
    quantity: number,
    unitCost?: number,
    referenceNumber?: string,
    notes?: string,
    userId?: string
  ): Promise<ServiceResponse<InventoryTransaction>> {
    try {
      const item = await findRecordById<InventoryItem>(Tables.INVENTORY, inventoryItemId);
      if (!item) {
        return { success: false, error: 'Inventory item not found' };
      }

      if (quantity <= 0) {
        return { success: false, error: ERROR_MESSAGES.INVALID_QUANTITY };
      }

      // Update warehouse quantity
      const currentQty = item['Warehouse Quantity'] || 0;
      const newQty = currentQty + quantity;

      const updateFields: Record<string, any> = {
        'Warehouse Quantity': newQty,
        'Last Restock Date': new Date().toISOString().split('T')[0],
      };

      // Update unit cost if provided
      if (unitCost !== undefined) {
        updateFields['Unit Cost'] = unitCost;
      }

      await updateRecord(Tables.INVENTORY, inventoryItemId, updateFields);

      // Create transaction record
      const transactionFields: Record<string, any> = {
        'Inventory Item': [inventoryItemId],
        'Transaction Type': InventoryTransactionType.RESTOCK,
        'To Location': 'Warehouse',
        'Quantity': quantity,
        'Unit Cost': unitCost || item['Unit Cost'],
        'Total Cost': (unitCost || item['Unit Cost'] || 0) * quantity,
        'Transaction Date': new Date().toISOString().split('T')[0],
        'Reference Number': referenceNumber,
        'Notes': notes,
        'Created By': userId,
      };

      const transaction = await createRecord<InventoryTransaction>(
        Tables.INVENTORY_TRANSACTIONS,
        transactionFields
      );

      clearCache(`${Tables.INVENTORY}:${inventoryItemId}`);
      clearTableCache(Tables.INVENTORY);
      clearTableCache(Tables.INVENTORY_TRANSACTIONS);

      return { success: true, data: transaction };
    } catch (error: any) {
      console.error('Error restocking inventory:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Adjust inventory quantity (for corrections)
   */
  async adjustInventory(
    inventoryItemId: string,
    location: string,
    newQuantity: number,
    reason: string,
    userId: string
  ): Promise<ServiceResponse<InventoryTransaction>> {
    try {
      const item = await findRecordById<InventoryItem>(Tables.INVENTORY, inventoryItemId);
      if (!item) {
        return { success: false, error: 'Inventory item not found' };
      }

      if (newQuantity < 0) {
        return { success: false, error: ERROR_MESSAGES.INVALID_QUANTITY };
      }

      let oldQuantity = 0;

      if (location === 'Warehouse') {
        oldQuantity = item['Warehouse Quantity'] || 0;
        await updateRecord(Tables.INVENTORY, inventoryItemId, {
          'Warehouse Quantity': newQuantity,
        });
      } else {
        const truckQuantities = item['Truck Quantities JSON']
          ? JSON.parse(item['Truck Quantities JSON'])
          : {};
        oldQuantity = truckQuantities[location] || 0;
        truckQuantities[location] = newQuantity;
        await updateRecord(Tables.INVENTORY, inventoryItemId, {
          'Truck Quantities JSON': JSON.stringify(truckQuantities),
        });
      }

      const quantityDiff = newQuantity - oldQuantity;

      // Create transaction record
      const transactionFields: Record<string, any> = {
        'Inventory Item': [inventoryItemId],
        'Transaction Type': InventoryTransactionType.ADJUSTMENT,
        'To Location': location,
        'Quantity': Math.abs(quantityDiff),
        'Transaction Date': new Date().toISOString().split('T')[0],
        'Notes': `Adjustment: ${oldQuantity} → ${newQuantity}. Reason: ${reason}`,
        'Created By': userId,
      };

      const transaction = await createRecord<InventoryTransaction>(
        Tables.INVENTORY_TRANSACTIONS,
        transactionFields
      );

      clearCache(`${Tables.INVENTORY}:${inventoryItemId}`);
      clearTableCache(Tables.INVENTORY);
      clearTableCache(Tables.INVENTORY_TRANSACTIONS);

      return { success: true, data: transaction };
    } catch (error: any) {
      console.error('Error adjusting inventory:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get low stock items (for reorder alerts)
   */
  async getLowStockItems(): Promise<ServiceResponse<Array<InventoryItem & {
    quantityNeeded: number;
  }>>> {
    try {
      const items = await fetchAllRecords<InventoryItem>(Tables.INVENTORY, {
        filterFormula: 'AND({Is Active} = TRUE(), {Warehouse Quantity} <= {Reorder Level})',
        sort: [{ field: 'Warehouse Quantity', direction: 'asc' }],
      });

      const lowStockItems = items.map((item) => ({
        ...item,
        quantityNeeded: (item['Reorder Quantity'] || 0) - (item['Warehouse Quantity'] || 0),
      }));

      return { success: true, data: lowStockItems };
    } catch (error: any) {
      console.error('Error fetching low stock items:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get inventory transaction history
   */
  async getTransactionHistory(filters?: {
    inventoryItemId?: string;
    jobId?: string;
    technicianId?: string;
    transactionType?: InventoryTransactionTypeType;
    startDate?: string;
    endDate?: string;
    limit?: number;
  }): Promise<ServiceResponse<InventoryTransaction[]>> {
    try {
      const filterParts: string[] = [];

      if (filters?.inventoryItemId) {
        filterParts.push(buildLinkedRecordFilter('Inventory Item', filters.inventoryItemId));
      }

      if (filters?.jobId) {
        filterParts.push(buildLinkedRecordFilter('Job', filters.jobId));
      }

      if (filters?.technicianId) {
        filterParts.push(buildLinkedRecordFilter('Technician', filters.technicianId));
      }

      if (filters?.transactionType) {
        filterParts.push(`{Transaction Type} = '${filters.transactionType}'`);
      }

      if (filters?.startDate) {
        filterParts.push(`IS_AFTER({Transaction Date}, '${filters.startDate}')`);
      }

      if (filters?.endDate) {
        filterParts.push(`IS_BEFORE({Transaction Date}, '${filters.endDate}')`);
      }

      const filterFormula = combineFilters(filterParts);

      const transactions = await fetchAllRecords<InventoryTransaction>(
        Tables.INVENTORY_TRANSACTIONS,
        {
          filterFormula,
          sort: [{ field: 'Transaction Date', direction: 'desc' }],
          maxRecords: filters?.limit || 200,
        }
      );

      return { success: true, data: transactions };
    } catch (error: any) {
      console.error('Error fetching transaction history:', error);
      return { success: false, error: error.message };
    }
  }
}

// ============================================================================
// SINGLETON EXPORT
// ============================================================================

export const inventoryService = new InventoryService();
export default inventoryService;
