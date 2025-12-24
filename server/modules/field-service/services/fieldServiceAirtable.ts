// TradeFlow Module - Airtable Base Service
// Handles all Airtable operations with caching for trade service management

import * as Airtable from 'airtable';
import type { FieldSet, Records } from 'airtable';
import { DEFAULTS } from '../constants';

// ============================================================================
// CONFIGURATION
// ============================================================================

const AIRTABLE_API_KEY = process.env.AIRTABLE_API_KEY;
const FIELD_SERVICE_BASE_ID = process.env.FIELD_SERVICE_BASE_ID || process.env.COMMAND_CENTER_BASE_ID;

if (!AIRTABLE_API_KEY) {
  console.warn('⚠️  AIRTABLE_API_KEY not set. Field Service module will not function.');
}

if (!FIELD_SERVICE_BASE_ID) {
  console.warn('⚠️  FIELD_SERVICE_BASE_ID not set. Field Service module will not function.');
}

const base =
  AIRTABLE_API_KEY && FIELD_SERVICE_BASE_ID
    ? new (Airtable as any).default({ apiKey: AIRTABLE_API_KEY }).base(FIELD_SERVICE_BASE_ID)
    : null;

// ============================================================================
// TABLE REFERENCES
// ============================================================================

export const Tables = {
  CUSTOMERS: 'FS_Customers',
  SERVICE_LOCATIONS: 'FS_Service_Locations',
  EQUIPMENT: 'FS_Equipment',
  TECHNICIANS: 'FS_Technicians',
  JOBS: 'FS_Jobs',
  JOB_LINE_ITEMS: 'FS_Job_Line_Items',
  ESTIMATES: 'FS_Estimates',
  ESTIMATE_LINE_ITEMS: 'FS_Estimate_Line_Items',
  PRICEBOOK: 'FS_Pricebook',
  INVENTORY: 'FS_Inventory',
  INVENTORY_TRANSACTIONS: 'FS_Inventory_Transactions',
  SERVICE_AGREEMENTS: 'FS_Service_Agreements',
  PAYMENTS: 'FS_Payments',
  SCHEDULE_EVENTS: 'FS_Schedule_Events',
  GPS_LOCATIONS: 'FS_GPS_Locations',
  COMMUNICATIONS: 'FS_Communications',
  MARKETING_CAMPAIGNS: 'FS_Marketing_Campaigns',
  REVIEW_REQUESTS: 'FS_Review_Requests',
} as const;

export type TableName = (typeof Tables)[keyof typeof Tables];

// ============================================================================
// CACHE MANAGEMENT
// ============================================================================

interface CacheEntry<T> {
  data: T;
  expiry: number;
}

const cache = new Map<string, CacheEntry<any>>();

/**
 * Get cached data
 */
export function getCached<T>(key: string): T | null {
  const entry = cache.get(key);
  if (entry && entry.expiry > Date.now()) {
    return entry.data as T;
  }
  cache.delete(key);
  return null;
}

/**
 * Set cache data with TTL
 */
export function setCache<T>(key: string, data: T, ttl: number = DEFAULTS.CACHE_TTL): void {
  cache.set(key, {
    data,
    expiry: Date.now() + ttl,
  });
}

/**
 * Clear cache by prefix or all
 */
export function clearCache(prefix?: string): void {
  if (prefix) {
    const keys = Array.from(cache.keys());
    for (const key of keys) {
      if (key.startsWith(prefix)) {
        cache.delete(key);
      }
    }
  } else {
    cache.clear();
  }
}

/**
 * Clear cache for a specific table
 */
export function clearTableCache(tableName: TableName): void {
  clearCache(`${tableName}:`);
}

// ============================================================================
// BASE ACCESS
// ============================================================================

/**
 * Get Airtable base instance
 */
export function getBase() {
  if (!base) {
    throw new Error(
      'Field Service Airtable not configured. Set AIRTABLE_API_KEY and FIELD_SERVICE_BASE_ID environment variables.'
    );
  }
  return base;
}

/**
 * Get Airtable table instance
 */
export function getTable(tableName: TableName) {
  return getBase()(tableName);
}

/**
 * Check if Airtable is configured
 */
export function isConfigured(): boolean {
  return Boolean(AIRTABLE_API_KEY && FIELD_SERVICE_BASE_ID);
}

// ============================================================================
// GENERIC CRUD OPERATIONS
// ============================================================================

export interface FetchOptions {
  filterFormula?: string;
  sort?: Array<{ field: string; direction?: 'asc' | 'desc' }>;
  maxRecords?: number;
  fields?: string[];
  pageSize?: number;
}

/**
 * Fetch all records from a table
 */
export async function fetchAllRecords<T extends Record<string, any>>(
  tableName: TableName,
  options: FetchOptions = {}
): Promise<T[]> {
  try {
    const records: T[] = [];
    const table = getTable(tableName);

    const queryOptions: any = {
      pageSize: options.pageSize || 100,
    };

    if (options.filterFormula) {
      queryOptions.filterByFormula = options.filterFormula;
    }

    if (options.sort && options.sort.length > 0) {
      queryOptions.sort = options.sort;
    }

    if (options.maxRecords) {
      queryOptions.maxRecords = options.maxRecords;
    }

    if (options.fields && options.fields.length > 0) {
      queryOptions.fields = options.fields;
    }

    await table.select(queryOptions).eachPage((pageRecords, fetchNextPage) => {
      for (const record of pageRecords) {
        records.push({
          id: record.id,
          ...record.fields,
        } as T);
      }
      fetchNextPage();
    });

    return records;
  } catch (error: any) {
    console.error(`Error fetching records from ${tableName}:`, error.message);
    throw new Error(`Failed to fetch records from ${tableName}: ${error.message}`);
  }
}

/**
 * Fetch first page of records (for pagination)
 */
export async function fetchFirstPage<T extends Record<string, any>>(
  tableName: TableName,
  options: FetchOptions = {}
): Promise<{ records: T[]; offset?: string }> {
  try {
    const table = getTable(tableName);

    const queryOptions: any = {
      pageSize: options.maxRecords || 100,
    };

    if (options.filterFormula) {
      queryOptions.filterByFormula = options.filterFormula;
    }

    if (options.sort && options.sort.length > 0) {
      queryOptions.sort = options.sort;
    }

    if (options.fields && options.fields.length > 0) {
      queryOptions.fields = options.fields;
    }

    const page = await table.select(queryOptions).firstPage();

    const records = page.map(record => ({
      id: record.id,
      ...record.fields,
    })) as T[];

    // Get offset for next page if available
    const offset = (page as any)._offset;

    return { records, offset };
  } catch (error: any) {
    console.error(`Error fetching first page from ${tableName}:`, error.message);
    throw new Error(`Failed to fetch first page from ${tableName}: ${error.message}`);
  }
}

/**
 * Find a single record by ID
 */
export async function findRecordById<T extends Record<string, any>>(
  tableName: TableName,
  id: string
): Promise<T | null> {
  try {
    // Check cache first
    const cacheKey = `${tableName}:${id}`;
    const cached = getCached<T>(cacheKey);
    if (cached) {
      return cached;
    }

    const table = getTable(tableName);
    const record = await table.find(id);

    const result = {
      id: record.id,
      ...record.fields,
    } as T;

    // Cache the result
    setCache(cacheKey, result);

    return result;
  } catch (error: any) {
    if (error.statusCode === 404) {
      return null;
    }
    console.error(`Error finding record in ${tableName}:`, error.message);
    throw new Error(`Failed to find record in ${tableName}: ${error.message}`);
  }
}

/**
 * Find records by filter formula
 */
export async function findRecords<T extends Record<string, any>>(
  tableName: TableName,
  filterFormula: string,
  options: Omit<FetchOptions, 'filterFormula'> = {}
): Promise<T[]> {
  return fetchAllRecords<T>(tableName, { ...options, filterFormula });
}

/**
 * Create a single record
 */
export async function createRecord<T extends Record<string, any>>(tableName: TableName, fields: FieldSet): Promise<T> {
  try {
    const table = getTable(tableName);
    const record = await table.create(fields);

    const result = {
      id: record.id,
      ...record.fields,
    } as T;

    // Clear table cache
    clearTableCache(tableName);

    return result;
  } catch (error: any) {
    console.error(`Error creating record in ${tableName}:`, error.message);
    throw new Error(`Failed to create record in ${tableName}: ${error.message}`);
  }
}

/**
 * Create multiple records in batch
 */
export async function createRecords<T extends Record<string, any>>(
  tableName: TableName,
  recordsData: FieldSet[]
): Promise<T[]> {
  try {
    const table = getTable(tableName);
    const results: T[] = [];

    // Airtable API limits batch operations to 10 records at a time
    const batchSize = 10;
    for (let i = 0; i < recordsData.length; i += batchSize) {
      const batch = recordsData.slice(i, i + batchSize);
      const batchRecords = await table.create(batch);

      for (const record of batchRecords) {
        results.push({
          id: record.id,
          ...record.fields,
        } as T);
      }
    }

    // Clear table cache
    clearTableCache(tableName);

    return results;
  } catch (error: any) {
    console.error(`Error creating batch records in ${tableName}:`, error.message);
    throw new Error(`Failed to create batch records in ${tableName}: ${error.message}`);
  }
}

/**
 * Update a single record
 */
export async function updateRecord<T extends Record<string, any>>(
  tableName: TableName,
  id: string,
  fields: FieldSet
): Promise<T> {
  try {
    const table = getTable(tableName);
    const record = await table.update(id, fields);

    const result = {
      id: record.id,
      ...record.fields,
    } as T;

    // Clear cache for this specific record and table
    clearCache(`${tableName}:${id}`);
    clearTableCache(tableName);

    return result;
  } catch (error: any) {
    console.error(`Error updating record in ${tableName}:`, error.message);
    throw new Error(`Failed to update record in ${tableName}: ${error.message}`);
  }
}

/**
 * Update multiple records in batch
 */
export async function updateRecords<T extends Record<string, any>>(
  tableName: TableName,
  updates: Array<{ id: string; fields: FieldSet }>
): Promise<T[]> {
  try {
    const table = getTable(tableName);
    const results: T[] = [];

    // Airtable API limits batch operations to 10 records at a time
    const batchSize = 10;
    for (let i = 0; i < updates.length; i += batchSize) {
      const batch = updates.slice(i, i + batchSize);
      const batchRecords = await table.update(batch);

      for (const record of batchRecords) {
        results.push({
          id: record.id,
          ...record.fields,
        } as T);
      }
    }

    // Clear table cache
    clearTableCache(tableName);

    return results;
  } catch (error: any) {
    console.error(`Error updating batch records in ${tableName}:`, error.message);
    throw new Error(`Failed to update batch records in ${tableName}: ${error.message}`);
  }
}

/**
 * Delete a single record
 */
export async function deleteRecord(tableName: TableName, id: string): Promise<boolean> {
  try {
    const table = getTable(tableName);
    await table.destroy(id);

    // Clear cache
    clearCache(`${tableName}:${id}`);
    clearTableCache(tableName);

    return true;
  } catch (error: any) {
    console.error(`Error deleting record from ${tableName}:`, error.message);
    throw new Error(`Failed to delete record from ${tableName}: ${error.message}`);
  }
}

/**
 * Delete multiple records in batch
 */
export async function deleteRecords(tableName: TableName, ids: string[]): Promise<boolean> {
  try {
    const table = getTable(tableName);

    // Airtable API limits batch operations to 10 records at a time
    const batchSize = 10;
    for (let i = 0; i < ids.length; i += batchSize) {
      const batch = ids.slice(i, i + batchSize);
      await table.destroy(batch);
    }

    // Clear table cache
    clearTableCache(tableName);

    return true;
  } catch (error: any) {
    console.error(`Error deleting batch records from ${tableName}:`, error.message);
    throw new Error(`Failed to delete batch records from ${tableName}: ${error.message}`);
  }
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Build filter formula for searching across multiple fields
 */
export function buildSearchFilter(fields: string[], searchTerm: string): string {
  if (!searchTerm || fields.length === 0) {
    return '';
  }

  const conditions = fields.map(field => `FIND(LOWER("${searchTerm.toLowerCase()}"), LOWER({${field}}))`);

  return `OR(${conditions.join(', ')})`;
}

/**
 * Build filter formula for date range
 */
export function buildDateRangeFilter(field: string, startDate?: string, endDate?: string): string {
  const conditions: string[] = [];

  if (startDate) {
    conditions.push(`IS_AFTER({${field}}, "${startDate}")`);
  }

  if (endDate) {
    conditions.push(`IS_BEFORE({${field}}, "${endDate}")`);
  }

  if (conditions.length === 0) {
    return '';
  }

  return conditions.length === 1 ? conditions[0] : `AND(${conditions.join(', ')})`;
}

/**
 * Build filter formula for multiple values (OR condition)
 */
export function buildMultiValueFilter(field: string, values: string[]): string {
  if (values.length === 0) {
    return '';
  }

  if (values.length === 1) {
    return `{${field}} = "${values[0]}"`;
  }

  const conditions = values.map(value => `{${field}} = "${value}"`);
  return `OR(${conditions.join(', ')})`;
}

/**
 * Combine multiple filter formulas with AND
 */
export function combineFilters(filters: string[]): string {
  const nonEmpty = filters.filter(f => f.trim().length > 0);

  if (nonEmpty.length === 0) {
    return '';
  }

  if (nonEmpty.length === 1) {
    return nonEmpty[0];
  }

  return `AND(${nonEmpty.join(', ')})`;
}

/**
 * Build filter formula for linked records
 * In Airtable, linked records are arrays of record IDs
 * Use FIND() to check if a record ID exists in the linked field
 */
export function buildLinkedRecordFilter(fieldName: string, recordId: string): string {
  if (!recordId) {
    return '';
  }
  // Airtable FIND() returns position (0 if not found), so we check > 0
  return `FIND("${recordId}", ARRAYJOIN({${fieldName}})) > 0`;
}

/**
 * Format value for Airtable (handle arrays, objects, etc.)
 */
export function formatValue(value: any): any {
  if (value === null || value === undefined) {
    return null;
  }

  if (Array.isArray(value)) {
    return value;
  }

  if (typeof value === 'object') {
    return JSON.stringify(value);
  }

  return value;
}

/**
 * Parse value from Airtable (handle JSON strings)
 */
export function parseValue(value: any): any {
  if (typeof value === 'string') {
    // Try to parse as JSON
    try {
      return JSON.parse(value);
    } catch {
      return value;
    }
  }

  return value;
}

// ============================================================================
// HEALTH CHECK
// ============================================================================

/**
 * Test Airtable connection
 */
export async function healthCheck(): Promise<{
  configured: boolean;
  connected: boolean;
  error?: string;
}> {
  if (!isConfigured()) {
    return {
      configured: false,
      connected: false,
      error: 'AIRTABLE_API_KEY or FIELD_SERVICE_BASE_ID not set',
    };
  }

  try {
    // Try to fetch one record from Customers table as a test
    await fetchAllRecords(Tables.CUSTOMERS, { maxRecords: 1 });
    return {
      configured: true,
      connected: true,
    };
  } catch (error: any) {
    return {
      configured: true,
      connected: false,
      error: error.message,
    };
  }
}

// ============================================================================
// NUMBER GENERATION
// ============================================================================

/**
 * Generate next sequential number for a field (e.g., invoice number, payment number)
 * Finds the highest current value and increments by 1
 */
export async function generateNextNumber(tableName: TableName, fieldName: string, prefix: string = ''): Promise<string> {
  try {
    // Fetch all records sorted by the field in descending order
    const records = await fetchAllRecords<Record<string, any>>(tableName, {
      sort: [{ field: fieldName, direction: 'desc' }],
      maxRecords: 1,
      fields: [fieldName],
    });

    if (records.length === 0 || !records[0][fieldName]) {
      // No records yet, start at 1
      return `${prefix}1`;
    }

    // Extract number from the field value (remove prefix if present)
    const lastValue = String(records[0][fieldName]);
    const numberPart = lastValue.replace(prefix, '');
    const lastNumber = parseInt(numberPart, 10);

    if (isNaN(lastNumber)) {
      // If we can't parse a number, start at 1
      return `${prefix}1`;
    }

    // Increment and return
    return `${prefix}${lastNumber + 1}`;
  } catch (error: any) {
    console.error(`Error generating next number for ${tableName}.${fieldName}:`, error.message);
    // Fallback to timestamp-based number to avoid conflicts
    return `${prefix}${Date.now()}`;
  }
}

// ============================================================================
// EXPORTS
// ============================================================================

export default {
  Tables,
  getCached,
  setCache,
  clearCache,
  clearTableCache,
  getBase,
  getTable,
  isConfigured,
  fetchAllRecords,
  fetchFirstPage,
  findRecordById,
  findRecords,
  createRecord,
  createRecords,
  updateRecord,
  updateRecords,
  deleteRecord,
  deleteRecords,
  buildSearchFilter,
  buildDateRangeFilter,
  buildMultiValueFilter,
  combineFilters,
  buildLinkedRecordFilter,
  formatValue,
  parseValue,
  generateNextNumber,
  healthCheck,
};
