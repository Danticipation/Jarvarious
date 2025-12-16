/**
 * LegalBot Airtable Base Service
 * YoBot Command Center - Legal Practice Management
 *
 * VERIFIED: Matches patterns from airtableRouter.ts and airtable.ts
 */

import axios from 'axios';

// ============================================================================
// CONFIGURATION
// ============================================================================

const AIRTABLE_API_KEY = process.env.AIRTABLE_API_KEY || '';
const LEGAL_BASE_ID = process.env.LEGAL_BASE_ID || '';

if (!AIRTABLE_API_KEY) {
  console.warn('⚠️ AIRTABLE_API_KEY not configured for LegalBot');
}

if (!LEGAL_BASE_ID) {
  console.warn('⚠️ LEGAL_BASE_ID not configured for LegalBot');
}

// ============================================================================
// TABLE NAMES (With Emoji Prefixes)
// ============================================================================

export const LEGAL_TABLES = {
  CLIENTS: '⚖️ LegalBot Clients',
  MATTERS: '📂 Legal Matters',
  ATTORNEYS: '👨‍⚖️ Attorneys',
  DOCUMENTS: '📄 Legal Documents',
  DEADLINES: '⏰ Court Deadlines',
  TIME_ENTRIES: '⏱️ Time Entries',
  INVOICES: '🧾 Legal Invoices',
  PAYMENTS: '💳 Payments',
  TRUST_TRANSACTIONS: '🏦 Trust Transactions',
  INTAKE_FORMS: '📝 Intake Forms',
  INTAKE_RESPONSES: '📥 Intake Responses',
  COMMUNICATIONS: '📞 Communications Log',
  CONFLICT_CHECKS: '⚠️ Conflict Checks',
  COURT_RULES: '📚 Court Rules',
  RESEARCH_SESSIONS: '🔍 Research Sessions'
} as const;

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Build Airtable API URL for a table
 */
export function getTableUrl(tableName: string): string {
  return `https://api.airtable.com/v0/${LEGAL_BASE_ID}/${encodeURIComponent(tableName)}`;
}

/**
 * Build Airtable API URL for a specific record
 */
export function getRecordUrl(tableName: string, recordId: string): string {
  return `${getTableUrl(tableName)}/${recordId}`;
}

/**
 * Get default headers for Airtable API
 */
export function getHeaders(): Record<string, string> {
  return {
    'Authorization': `Bearer ${AIRTABLE_API_KEY}`,
    'Content-Type': 'application/json'
  };
}

// ============================================================================
// GENERIC CRUD OPERATIONS
// ============================================================================

/**
 * Fetch all records from a table with optional filtering
 */
export async function fetchRecords<T>(
  tableName: string,
  options?: {
    filterByFormula?: string;
    sort?: Array<{ field: string; direction: 'asc' | 'desc' }>;
    maxRecords?: number;
    offset?: string;
    fields?: string[];
  }
): Promise<{ records: Array<{ id: string; fields: T; createdTime?: string }>; offset?: string }> {
  try {
    const params = new URLSearchParams();

    if (options?.filterByFormula) {
      params.append('filterByFormula', options.filterByFormula);
    }

    if (options?.sort) {
      options.sort.forEach((s, i) => {
        params.append(`sort[${i}][field]`, s.field);
        params.append(`sort[${i}][direction]`, s.direction);
      });
    }

    if (options?.maxRecords) {
      params.append('maxRecords', options.maxRecords.toString());
    }

    if (options?.offset) {
      params.append('offset', options.offset);
    }

    if (options?.fields) {
      options.fields.forEach(f => params.append('fields[]', f));
    }

    const url = `${getTableUrl(tableName)}?${params.toString()}`;

    const response = await axios.get(url, { headers: getHeaders() });

    console.log(`✅ Fetched ${response.data.records.length} records from ${tableName}`);

    return {
      records: response.data.records,
      offset: response.data.offset
    };
  } catch (error: any) {
    console.error(`❌ Failed to fetch records from ${tableName}:`, error.message);
    throw error;
  }
}

/**
 * Fetch a single record by ID
 */
export async function fetchRecord<T>(
  tableName: string,
  recordId: string
): Promise<{ id: string; fields: T; createdTime?: string }> {
  try {
    const url = getRecordUrl(tableName, recordId);

    const response = await axios.get(url, { headers: getHeaders() });

    console.log(`✅ Fetched record ${recordId} from ${tableName}`);

    return response.data;
  } catch (error: any) {
    console.error(`❌ Failed to fetch record ${recordId} from ${tableName}:`, error.message);
    throw error;
  }
}

/**
 * Create a new record
 */
export async function createRecord<T>(
  tableName: string,
  fields: Partial<T>
): Promise<{ id: string; fields: T; createdTime?: string }> {
  try {
    const url = getTableUrl(tableName);

    const response = await axios.post(
      url,
      { fields },
      { headers: getHeaders() }
    );

    console.log(`✅ Created record in ${tableName}: ${response.data.id}`);

    return response.data;
  } catch (error: any) {
    console.error(`❌ Failed to create record in ${tableName}:`, error.message);
    throw error;
  }
}

/**
 * Update an existing record
 */
export async function updateRecord<T>(
  tableName: string,
  recordId: string,
  fields: Partial<T>
): Promise<{ id: string; fields: T; createdTime?: string }> {
  try {
    const url = getRecordUrl(tableName, recordId);

    const response = await axios.patch(
      url,
      { fields },
      { headers: getHeaders() }
    );

    console.log(`✅ Updated record ${recordId} in ${tableName}`);

    return response.data;
  } catch (error: any) {
    console.error(`❌ Failed to update record ${recordId} in ${tableName}:`, error.message);
    throw error;
  }
}

/**
 * Delete a record
 */
export async function deleteRecord(
  tableName: string,
  recordId: string
): Promise<{ id: string; deleted: boolean }> {
  try {
    const url = getRecordUrl(tableName, recordId);

    const response = await axios.delete(url, { headers: getHeaders() });

    console.log(`✅ Deleted record ${recordId} from ${tableName}`);

    return { id: response.data.id, deleted: response.data.deleted };
  } catch (error: any) {
    console.error(`❌ Failed to delete record ${recordId} from ${tableName}:`, error.message);
    throw error;
  }
}

/**
 * Create multiple records (batch - max 10 per request per Airtable API)
 */
export async function createRecords<T>(
  tableName: string,
  records: Array<{ fields: Partial<T> }>
): Promise<Array<{ id: string; fields: T; createdTime?: string }>> {
  try {
    // Airtable limits batch operations to 10 records
    const batches: Array<Array<{ fields: Partial<T> }>> = [];
    for (let i = 0; i < records.length; i += 10) {
      batches.push(records.slice(i, i + 10));
    }

    const results: Array<{ id: string; fields: T; createdTime?: string }> = [];

    for (const batch of batches) {
      const url = getTableUrl(tableName);

      const response = await axios.post(
        url,
        { records: batch },
        { headers: getHeaders() }
      );

      results.push(...response.data.records);
    }

    console.log(`✅ Created ${results.length} records in ${tableName}`);

    return results;
  } catch (error: any) {
    console.error(`❌ Failed to batch create records in ${tableName}:`, error.message);
    throw error;
  }
}

/**
 * Update multiple records (batch - max 10 per request per Airtable API)
 */
export async function updateRecords<T>(
  tableName: string,
  records: Array<{ id: string; fields: Partial<T> }>
): Promise<Array<{ id: string; fields: T; createdTime?: string }>> {
  try {
    const batches: Array<Array<{ id: string; fields: Partial<T> }>> = [];
    for (let i = 0; i < records.length; i += 10) {
      batches.push(records.slice(i, i + 10));
    }

    const results: Array<{ id: string; fields: T; createdTime?: string }> = [];

    for (const batch of batches) {
      const url = getTableUrl(tableName);

      const response = await axios.patch(
        url,
        { records: batch },
        { headers: getHeaders() }
      );

      results.push(...response.data.records);
    }

    console.log(`✅ Updated ${results.length} records in ${tableName}`);

    return results;
  } catch (error: any) {
    console.error(`❌ Failed to batch update records in ${tableName}:`, error.message);
    throw error;
  }
}

/**
 * Search records by formula
 */
export async function searchRecords<T>(
  tableName: string,
  searchField: string,
  searchValue: string,
  options?: {
    maxRecords?: number;
    fields?: string[];
  }
): Promise<Array<{ id: string; fields: T; createdTime?: string }>> {
  const filterByFormula = `SEARCH(LOWER("${searchValue}"), LOWER({${searchField}}))`;

  const result = await fetchRecords<T>(tableName, {
    filterByFormula,
    maxRecords: options?.maxRecords || 100,
    fields: options?.fields
  });

  return result.records;
}

/**
 * Find record by email (common pattern)
 */
export async function findByEmail<T>(
  tableName: string,
  email: string
): Promise<{ id: string; fields: T; createdTime?: string } | null> {
  const filterByFormula = `{📧 Email} = '${email}'`;

  const result = await fetchRecords<T>(tableName, {
    filterByFormula,
    maxRecords: 1
  });

  return result.records[0] || null;
}

/**
 * Check if record exists by field value
 */
export async function recordExists(
  tableName: string,
  field: string,
  value: string
): Promise<boolean> {
  const filterByFormula = `{${field}} = '${value}'`;

  const result = await fetchRecords(tableName, {
    filterByFormula,
    maxRecords: 1,
    fields: [field]
  });

  return result.records.length > 0;
}
