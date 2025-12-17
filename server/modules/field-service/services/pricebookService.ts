// Field Service Module - Pricebook Service
// Pricing management, member pricing, markup/margin calculations

import {
  Tables,
  fetchAllRecords,
  findRecordById,
  createRecord,
  updateRecord,
  deleteRecord,
  combineFilters,
  clearCache,
  clearTableCache,
} from './fieldServiceAirtable';
import type {
  PricebookItem,
  ServiceResponse,
} from '../types';
import {
  Trade,
  ItemType,
  ERROR_MESSAGES,
} from '../constants';
import type { TradeType, ItemTypeType } from '../constants';

// ============================================================================
// PRICEBOOK SERVICE CLASS
// ============================================================================

class PricebookService {
  /**
   * Create a new pricebook item
   */
  async createPricebookItem(data: Partial<PricebookItem>): Promise<ServiceResponse<PricebookItem>> {
    try {
      // Validate required fields
      if (!data['Name'] || !data['Trade'] || !data['Item Type']) {
        return {
          success: false,
          error: 'Name, Trade, and Item Type are required',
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

      // Calculate margin if cost and price provided
      let marginPercent = data['Margin Percent'];
      if (!marginPercent && data['Cost'] && data['Unit Price']) {
        marginPercent = ((data['Unit Price'] - data['Cost']) / data['Unit Price']) * 100;
      }

      const itemFields: Record<string, any> = {
        'Item Code': data['Item Code'],
        'Name': data['Name'],
        'Description': data['Description'],
        'Category': data['Category'] || 'General',
        'Trade': data['Trade'],
        'Item Type': data['Item Type'],
        'Unit Price': data['Unit Price'] || 0,
        'Member Price': data['Member Price'],
        'Cost': data['Cost'],
        'Margin Percent': marginPercent,
        'Is Taxable': data['Is Taxable'] !== false,
        'Is Active': data['Is Active'] !== false,
        'SKU': data['SKU'],
        'UPC': data['UPC'],
        'Manufacturer': data['Manufacturer'],
        'Model Number': data['Model Number'],
        'Warranty Months': data['Warranty Months'],
        'Labor Minutes': data['Labor Minutes'],
      };

      if (data['Photo']) {
        itemFields['Photo'] = data['Photo'];
      }

      const item = await createRecord<PricebookItem>(Tables.PRICEBOOK, itemFields);

      return { success: true, data: item };
    } catch (error: any) {
      console.error('Error creating pricebook item:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get pricebook item by ID
   */
  async getPricebookItemById(itemId: string): Promise<ServiceResponse<PricebookItem>> {
    try {
      const item = await findRecordById<PricebookItem>(Tables.PRICEBOOK, itemId);
      if (!item) {
        return { success: false, error: 'Pricebook item not found' };
      }

      return { success: true, data: item };
    } catch (error: any) {
      console.error('Error fetching pricebook item:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get pricebook items with filters
   */
  async getPricebookItems(filters?: {
    trade?: TradeType;
    category?: string;
    itemType?: ItemTypeType;
    isActive?: boolean;
    searchTerm?: string;
    limit?: number;
  }): Promise<ServiceResponse<PricebookItem[]>> {
    try {
      const filterParts: string[] = [];

      if (filters?.trade) {
        filterParts.push(`{Trade} = '${filters.trade}'`);
      }

      if (filters?.category) {
        filterParts.push(`{Category} = '${filters.category}'`);
      }

      if (filters?.itemType) {
        filterParts.push(`{Item Type} = '${filters.itemType}'`);
      }

      if (filters?.isActive !== undefined) {
        filterParts.push(`{Is Active} = ${filters.isActive ? 'TRUE()' : 'FALSE()'}`);
      }

      if (filters?.searchTerm) {
        const search = filters.searchTerm.toLowerCase();
        filterParts.push(
          `OR(FIND('${search}', LOWER({Name})), FIND('${search}', LOWER({Item Code})), FIND('${search}', LOWER({Description})))`
        );
      }

      const filterFormula = combineFilters(filterParts);

      const items = await fetchAllRecords<PricebookItem>(Tables.PRICEBOOK, {
        filterFormula,
        sort: [{ field: 'Name', direction: 'asc' }],
        maxRecords: filters?.limit || 200,
      });

      return { success: true, data: items };
    } catch (error: any) {
      console.error('Error fetching pricebook items:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Update pricebook item
   */
  async updatePricebookItem(
    itemId: string,
    updates: Partial<PricebookItem>
  ): Promise<ServiceResponse<PricebookItem>> {
    try {
      const item = await findRecordById<PricebookItem>(Tables.PRICEBOOK, itemId);
      if (!item) {
        return { success: false, error: 'Pricebook item not found' };
      }

      const updateFields: Record<string, any> = {};

      const allowedFields = [
        'Name',
        'Description',
        'Category',
        'Trade',
        'Item Type',
        'Unit Price',
        'Member Price',
        'Cost',
        'Margin Percent',
        'Is Taxable',
        'Is Active',
        'SKU',
        'UPC',
        'Manufacturer',
        'Model Number',
        'Warranty Months',
        'Labor Minutes',
        'Photo',
      ];

      for (const field of allowedFields) {
        if (updates[field as keyof PricebookItem] !== undefined) {
          updateFields[field] = updates[field as keyof PricebookItem];
        }
      }

      // Recalculate margin if cost or price changed
      if (
        (updateFields['Unit Price'] || updateFields['Cost']) &&
        !updateFields['Margin Percent']
      ) {
        const unitPrice = updateFields['Unit Price'] || item['Unit Price'] || 0;
        const cost = updateFields['Cost'] || item['Cost'] || 0;
        if (unitPrice > 0) {
          updateFields['Margin Percent'] = ((unitPrice - cost) / unitPrice) * 100;
        }
      }

      const updatedItem = await updateRecord<PricebookItem>(
        Tables.PRICEBOOK,
        itemId,
        updateFields
      );

      clearCache(`${Tables.PRICEBOOK}:${itemId}`);
      clearTableCache(Tables.PRICEBOOK);

      return { success: true, data: updatedItem };
    } catch (error: any) {
      console.error('Error updating pricebook item:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Delete pricebook item
   */
  async deletePricebookItem(itemId: string): Promise<ServiceResponse<boolean>> {
    try {
      const item = await findRecordById<PricebookItem>(Tables.PRICEBOOK, itemId);
      if (!item) {
        return { success: false, error: 'Pricebook item not found' };
      }

      await deleteRecord(Tables.PRICEBOOK, itemId);

      clearCache(`${Tables.PRICEBOOK}:${itemId}`);
      clearTableCache(Tables.PRICEBOOK);

      return { success: true, data: true };
    } catch (error: any) {
      console.error('Error deleting pricebook item:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get price for customer (applies member discount if applicable)
   */
  async getPriceForCustomer(
    itemId: string,
    isMember: boolean
  ): Promise<ServiceResponse<{
    unitPrice: number;
    memberPrice?: number;
    savings?: number;
    isMemberPrice: boolean;
  }>> {
    try {
      const item = await findRecordById<PricebookItem>(Tables.PRICEBOOK, itemId);
      if (!item) {
        return { success: false, error: 'Pricebook item not found' };
      }

      const unitPrice = item['Unit Price'] || 0;
      const memberPrice = item['Member Price'];

      if (isMember && memberPrice && memberPrice < unitPrice) {
        return {
          success: true,
          data: {
            unitPrice: memberPrice,
            memberPrice,
            savings: unitPrice - memberPrice,
            isMemberPrice: true,
          },
        };
      }

      return {
        success: true,
        data: {
          unitPrice,
          isMemberPrice: false,
        },
      };
    } catch (error: any) {
      console.error('Error getting price for customer:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Calculate markup from margin
   */
  calculateMarkupFromMargin(marginPercent: number): number {
    if (marginPercent <= 0 || marginPercent >= 100) {
      return 0;
    }
    return (marginPercent / (100 - marginPercent)) * 100;
  }

  /**
   * Calculate margin from markup
   */
  calculateMarginFromMarkup(markupPercent: number): number {
    if (markupPercent < 0) {
      return 0;
    }
    return (markupPercent / (100 + markupPercent)) * 100;
  }

  /**
   * Calculate price from cost and desired margin
   */
  calculatePriceFromMargin(cost: number, marginPercent: number): number {
    if (marginPercent <= 0 || marginPercent >= 100 || cost <= 0) {
      return cost;
    }
    return cost / (1 - marginPercent / 100);
  }

  /**
   * Calculate price from cost and desired markup
   */
  calculatePriceFromMarkup(cost: number, markupPercent: number): number {
    if (markupPercent < 0 || cost <= 0) {
      return cost;
    }
    return cost * (1 + markupPercent / 100);
  }

  /**
   * Bulk update prices by applying margin to all items
   */
  async bulkUpdateMargins(
    trade: TradeType,
    category: string,
    marginPercent: number
  ): Promise<ServiceResponse<{ updated: number; items: PricebookItem[] }>> {
    try {
      if (marginPercent <= 0 || marginPercent >= 100) {
        return {
          success: false,
          error: 'Margin percent must be between 0 and 100',
        };
      }

      const filterParts: string[] = [
        `{Trade} = '${trade}'`,
        `{Is Active} = TRUE()`,
      ];

      if (category) {
        filterParts.push(`{Category} = '${category}'`);
      }

      const filterFormula = combineFilters(filterParts);

      const items = await fetchAllRecords<PricebookItem>(Tables.PRICEBOOK, {
        filterFormula,
      });

      const updates: Array<{ id: string; fields: Record<string, any> }> = [];

      for (const item of items) {
        const cost = item['Cost'];
        if (cost && cost > 0) {
          const newPrice = this.calculatePriceFromMargin(cost, marginPercent);
          updates.push({
            id: item.id,
            fields: {
              'Unit Price': parseFloat(newPrice.toFixed(2)),
              'Margin Percent': marginPercent,
            },
          });
        }
      }

      if (updates.length === 0) {
        return {
          success: true,
          data: { updated: 0, items: [] },
          message: 'No items with cost found to update',
        };
      }

      // Update in batches of 10 (Airtable limit)
      const updatedItems: PricebookItem[] = [];
      for (let i = 0; i < updates.length; i += 10) {
        const batch = updates.slice(i, i + 10);
        for (const update of batch) {
          const updatedItem = await updateRecord<PricebookItem>(
            Tables.PRICEBOOK,
            update.id,
            update.fields
          );
          updatedItems.push(updatedItem);
        }
      }

      clearTableCache(Tables.PRICEBOOK);

      return {
        success: true,
        data: {
          updated: updatedItems.length,
          items: updatedItems,
        },
      };
    } catch (error: any) {
      console.error('Error bulk updating margins:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get categories for a trade
   */
  async getCategoriesForTrade(trade: TradeType): Promise<ServiceResponse<string[]>> {
    try {
      const items = await fetchAllRecords<PricebookItem>(Tables.PRICEBOOK, {
        filterFormula: `{Trade} = '${trade}'`,
      });

      const categories = new Set<string>();
      for (const item of items) {
        if (item['Category']) {
          categories.add(item['Category']);
        }
      }

      return { success: true, data: Array.from(categories).sort() };
    } catch (error: any) {
      console.error('Error getting categories:', error);
      return { success: false, error: error.message };
    }
  }
}

// ============================================================================
// SINGLETON EXPORT
// ============================================================================

export const pricebookService = new PricebookService();
export default pricebookService;
