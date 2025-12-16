// Field Service Module - Airtable Service Layer
// Generic CRUD operations, caching, and filter helpers for Field Service Airtable base

import * as Airtable from 'airtable';
import { DEFAULTS } from '../constants';

// ============================================================================
// CONFIGURATION
// ============================================================================

const AIRTABLE_API_KEY = process.env.AIRTABLE_API_KEY;
const FIELD_SERVICE_BASE_ID = process.env.FIELD_SERVICE_BASE_ID;

if (!AIRTABLE_API_KEY) {
  throw new Error('AIRTABLE_API_KEY environment variable is required');
}

if (!FIELD_SERVICE_BASE_ID) {
  console.warn('⚠️  FIELD_SERVICE_BASE_ID not set. Field Service module will not function.');
}

// Initialize Airtable base
const base = FIELD_SERVICE_BASE_ID
  ? new (Airtable as any).default({ apiKey: AIRTABLE_API_KEY }).base(FIELD_SERVICE_BASE_ID)
  : null;

// ============================================================================
// TABLE NAMES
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

// ============================================================================
// CACHE MANAGEMENT
// ============================================================================

interface CacheEntry<T> {
  data: T;
  expiry: number;
}

const cache = new Map<string, CacheEntry<any>>();

/**
 * Get cached data if available and not expired
 */
export function getCached<T>(key: string): T | null {
  const entry = cache.get(key);
  if (!entry) {
    return null;
  }

  if (entry.expiry < Date.now()) {
    cache.delete(key);
    return null;
  }

  return entry.data as T;
}

/**
 * Set cache entry with TTL
 */
export function setCache<T>(key: string, data: T, ttl: number = DEFAULTS.CACHE_TTL): void {
  cache.set(key, {
    data,
    expiry: Date.now() + ttl,
  });
}

/**
 * Clear specific cache entry
 */
export function clearCache(key: string): void {
  cache.delete(key);
}

/**
 * Clear all cache entries for a table
 */
export function clearTableCache(tableName: string): void {
  const keysToDelete: string[] = [];
  const keys = Array.from(cache.keys());

  for (const key of keys) {
    if (key.startsWith(`${tableName}:`)) {
      keysToDelete.push(key);
    }
  }

  for (const key of keysToDelete) {
    cache.delete(key);
  }
}

/**
 * Clear all cache
 */
export function clearAllCache(): void {
  cache.clear();
}

/**
 * Get cache statistics
 */
export function getCacheStats(): { size: number; keys: string[] } {
  return {
    size: cache.size,
    keys: Array.from(cache.keys()),
  };
}

// ============================================================================
// GENERIC CRUD OPERATIONS
// ============================================================================

export interface FetchOptions {
  filterFormula?: string;
  sort?: Array<{ field: string; direction: 'asc' | 'desc' }>;
  maxRecords?: number;
  pageSize?: number;
  view?: string;
}

/**
 * Fetch all records from a table with optional filtering and sorting
 */
export async function fetchAllRecords<T>(
  tableName: string,
  options: FetchOptions = {}
): Promise<T[]> {
  if (!base) {
    throw new Error('Field Service Airtable base not configured');
  }

  const cacheKey = `${tableName}:list:${JSON.stringify(options)}`;
  const cached = getCached<T[]>(cacheKey);
  if (cached) {
    return cached;
  }

  const records: T[] = [];

  const selectOptions: any = {
    pageSize: options.pageSize || DEFAULTS.PAGE_SIZE,
  };

  if (options.filterFormula) {
    selectOptions.filterByFormula = options.filterFormula;
  }

  if (options.sort) {
    selectOptions.sort = options.sort;
  }

  if (options.maxRecords) {
    selectOptions.maxRecords = options.maxRecords;
  }

  if (options.view) {
    selectOptions.view = options.view;
  }

  await base(tableName)
    .select(selectOptions)
    .eachPage((pageRecords: any[], fetchNextPage: () => void) => {
      pageRecords.forEach((record) => {
        records.push({
          id: record.id,
          ...record.fields,
          createdTime: record.createdTime,
        } as T);
      });
      fetchNextPage();
    });

  setCache(cacheKey, records);
  return records;
}

/**
 * Find a single record by ID
 */
export async function findRecordById<T>(tableName: string, recordId: string): Promise<T | null> {
  if (!base) {
    throw new Error('Field Service Airtable base not configured');
  }

  const cacheKey = `${tableName}:${recordId}`;
  const cached = getCached<T>(cacheKey);
  if (cached) {
    return cached;
  }

  try {
    const record = await base(tableName).find(recordId);
    const data = {
      id: record.id,
      ...record.fields,
      createdTime: record.createdTime,
    } as T;

    setCache(cacheKey, data);
    return data;
  } catch (error: any) {
    if (error.statusCode === 404) {
      return null;
    }
    throw error;
  }
}

/**
 * Create a new record
 */
export async function createRecord<T>(
  tableName: string,
  fields: Record<string, any>
): Promise<T> {
  if (!base) {
    throw new Error('Field Service Airtable base not configured');
  }

  const record = await base(tableName).create(fields);
  const data = {
    id: record.id,
    ...record.fields,
    createdTime: record.createdTime,
  } as T;

  // Clear table cache since we added a record
  clearTableCache(tableName);

  return data;
}

/**
 * Create multiple records in batch
 */
export async function createRecords<T>(
  tableName: string,
  recordsData: Array<Record<string, any>>
): Promise<T[]> {
  if (!base) {
    throw new Error('Field Service Airtable base not configured');
  }

  // Airtable allows max 10 records per batch
  const BATCH_SIZE = 10;
  const results: T[] = [];

  for (let i = 0; i < recordsData.length; i += BATCH_SIZE) {
    const batch = recordsData.slice(i, i + BATCH_SIZE);
    const batchFields = batch.map((fields) => ({ fields }));

    const records = await base(tableName).create(batchFields);

    records.forEach((record: any) => {
      results.push({
        id: record.id,
        ...record.fields,
        createdTime: record.createdTime,
      } as T);
    });
  }

  // Clear table cache since we added records
  clearTableCache(tableName);

  return results;
}

/**
 * Update a record
 */
export async function updateRecord<T>(
  tableName: string,
  recordId: string,
  fields: Record<string, any>
): Promise<T> {
  if (!base) {
    throw new Error('Field Service Airtable base not configured');
  }

  const record = await base(tableName).update(recordId, fields);
  const data = {
    id: record.id,
    ...record.fields,
    createdTime: record.createdTime,
  } as T;

  // Clear cache for this record and table
  clearCache(`${tableName}:${recordId}`);
  clearTableCache(tableName);

  return data;
}

/**
 * Update multiple records in batch
 */
export async function updateRecords<T>(
  tableName: string,
  updates: Array<{ id: string; fields: Record<string, any> }>
): Promise<T[]> {
  if (!base) {
    throw new Error('Field Service Airtable base not configured');
  }

  // Airtable allows max 10 records per batch
  const BATCH_SIZE = 10;
  const results: T[] = [];

  for (let i = 0; i < updates.length; i += BATCH_SIZE) {
    const batch = updates.slice(i, i + BATCH_SIZE);
    const records = await base(tableName).update(batch);

    records.forEach((record: any) => {
      results.push({
        id: record.id,
        ...record.fields,
        createdTime: record.createdTime,
      } as T);
    });
  }

  // Clear cache
  updates.forEach((update) => clearCache(`${tableName}:${update.id}`));
  clearTableCache(tableName);

  return results;
}

/**
 * Delete a record
 */
export async function deleteRecord(tableName: string, recordId: string): Promise<boolean> {
  if (!base) {
    throw new Error('Field Service Airtable base not configured');
  }

  await base(tableName).destroy(recordId);

  // Clear cache
  clearCache(`${tableName}:${recordId}`);
  clearTableCache(tableName);

  return true;
}

/**
 * Delete multiple records in batch
 */
export async function deleteRecords(tableName: string, recordIds: string[]): Promise<boolean> {
  if (!base) {
    throw new Error('Field Service Airtable base not configured');
  }

  // Airtable allows max 10 records per batch
  const BATCH_SIZE = 10;

  for (let i = 0; i < recordIds.length; i += BATCH_SIZE) {
    const batch = recordIds.slice(i, i + BATCH_SIZE);
    await base(tableName).destroy(batch);
  }

  // Clear cache
  recordIds.forEach((id) => clearCache(`${tableName}:${id}`));
  clearTableCache(tableName);

  return true;
}

// ============================================================================
// FILTER FORMULA BUILDERS
// ============================================================================

/**
 * Build a search filter for multiple fields
 * Searches for a term across multiple text fields
 */
export function buildSearchFilter(fields: string[], searchTerm: string): string {
  const searchLower = searchTerm.toLowerCase();
  const conditions = fields.map((field) => `FIND('${searchLower}', LOWER({${field}}))`);
  return `OR(${conditions.join(', ')})`;
}

/**
 * Combine multiple filter conditions with AND
 */
export function combineFilters(filters: string[]): string {
  if (filters.length === 0) {
    return '';
  }
  if (filters.length === 1) {
    return filters[0];
  }
  return `AND(${filters.join(', ')})`;
}

/**
 * Combine multiple filter conditions with OR
 */
export function combineFiltersOr(filters: string[]): string {
  if (filters.length === 0) {
    return '';
  }
  if (filters.length === 1) {
    return filters[0];
  }
  return `OR(${filters.join(', ')})`;
}

/**
 * Build a date range filter
 */
export function buildDateRangeFilter(
  field: string,
  startDate?: string,
  endDate?: string
): string | null {
  const conditions: string[] = [];

  if (startDate) {
    conditions.push(`IS_AFTER({${field}}, '${startDate}')`);
  }

  if (endDate) {
    conditions.push(`IS_BEFORE({${field}}, '${endDate}')`);
  }

  if (conditions.length === 0) {
    return null;
  }

  return combineFilters(conditions);
}

/**
 * Build a linked record filter
 * Checks if a linked record field contains a specific record ID
 */
export function buildLinkedRecordFilter(field: string, recordId: string): string {
  return `FIND('${recordId}', ARRAYJOIN({${field}}))`;
}

/**
 * Build an array contains filter
 * Checks if an array field contains a specific value
 */
export function buildArrayContainsFilter(field: string, value: string): string {
  return `FIND('${value}', ARRAYJOIN({${field}}))`;
}

/**
 * Build a number range filter
 */
export function buildNumberRangeFilter(
  field: string,
  min?: number,
  max?: number
): string | null {
  const conditions: string[] = [];

  if (min !== undefined) {
    conditions.push(`{${field}} >= ${min}`);
  }

  if (max !== undefined) {
    conditions.push(`{${field}} <= ${max}`);
  }

  if (conditions.length === 0) {
    return null;
  }

  return combineFilters(conditions);
}

// ============================================================================
// HEALTH CHECK
// ============================================================================

/**
 * Check if Airtable base is accessible
 */
export async function healthCheck(): Promise<{
  connected: boolean;
  baseId?: string;
  error?: string;
}> {
  if (!base) {
    return {
      connected: false,
      error: 'FIELD_SERVICE_BASE_ID not configured',
    };
  }

  try {
    // Try to fetch a single record from Customers table to verify connection
    await base(Tables.CUSTOMERS).select({ maxRecords: 1 }).firstPage();

    return {
      connected: true,
      baseId: FIELD_SERVICE_BASE_ID,
    };
  } catch (error: any) {
    return {
      connected: false,
      baseId: FIELD_SERVICE_BASE_ID,
      error: error.message,
    };
  }
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Convert Airtable record to clean object
 */
export function recordToObject<T>(record: any): T {
  return {
    id: record.id,
    ...record.fields,
    createdTime: record.createdTime,
  } as T;
}

/**
 * Generate auto-incrementing number for records
 * Fetches the highest existing number and increments
 */
export async function generateNextNumber(
  tableName: string,
  field: string,
  prefix: string
): Promise<string> {
  const records = await fetchAllRecords(tableName, {
    sort: [{ field: 'Created At', direction: 'desc' }],
    maxRecords: 1,
  });

  let nextNumber = 1;

  if (records.length > 0) {
    const lastNumber = (records[0] as any)[field];
    if (lastNumber && typeof lastNumber === 'string') {
      const numberPart = lastNumber.replace(prefix, '');
      const parsed = parseInt(numberPart, 10);
      if (!isNaN(parsed)) {
        nextNumber = parsed + 1;
      }
    }
  }

  return `${prefix}${nextNumber.toString().padStart(6, '0')}`;
}

/**
 * Escape single quotes in filter formulas
 */
export function escapeFilterValue(value: string): string {
  return value.replace(/'/g, "\\'");
}
