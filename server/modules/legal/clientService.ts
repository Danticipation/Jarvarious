/**
 * LegalBot Client Service
 * YoBot Command Center - Legal Practice Management
 *
 * Handles all client-related CRUD operations
 */

import {
  fetchRecords,
  fetchRecord,
  createRecord,
  updateRecord,
  deleteRecord,
  findByEmail,
  LEGAL_TABLES
} from './legalAirtable';

import {
  LegalClientFields,
  CreateClientRequest,
  UpdateClientRequest,
  ClientType,
  BillingType,
  ConflictStatus,
  ServiceResponse,
  ClientStats,
  AirtableRecord,
  PaginatedResponse,
  LegalSearchParams
} from './types';

// ============================================================================
// CREATE
// ============================================================================

/**
 * Create a new legal client
 */
export async function createClient(
  request: CreateClientRequest
): Promise<ServiceResponse<AirtableRecord<LegalClientFields>>> {
  try {
    // Check for duplicate email
    const existing = await findByEmail<LegalClientFields>(
      LEGAL_TABLES.CLIENTS,
      request.email
    );

    if (existing) {
      return {
        success: false,
        error: `Client with email ${request.email} already exists`
      };
    }

    // Build fields object with emoji prefixes
    const fields: Partial<LegalClientFields> = {
      '👤 Client Name': request.name,
      '📧 Email': request.email,
      '📞 Phone': request.phone,
      '🏢 Company': request.company,
      '📍 Address': request.address,
      '🏷️ Client Type': request.clientType || ClientType.INDIVIDUAL,
      '💳 Billing Type': request.billingType || BillingType.HOURLY,
      '💰 Default Rate': request.defaultRate,
      '⚠️ Conflict Status': ConflictStatus.NOT_CHECKED,
      '📅 Intake Date': new Date().toISOString().split('T')[0],
      '📝 Notes': request.notes
    };

    const record = await createRecord<LegalClientFields>(
      LEGAL_TABLES.CLIENTS,
      fields
    );

    console.log(`✅ Created legal client: ${request.name} (${record.id})`);

    return {
      success: true,
      data: record
    };
  } catch (error: any) {
    console.error('❌ Failed to create legal client:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// ============================================================================
// READ
// ============================================================================

/**
 * Get client by ID
 */
export async function getClientById(
  clientId: string
): Promise<ServiceResponse<AirtableRecord<LegalClientFields>>> {
  try {
    const record = await fetchRecord<LegalClientFields>(
      LEGAL_TABLES.CLIENTS,
      clientId
    );

    return {
      success: true,
      data: record
    };
  } catch (error: any) {
    console.error(`❌ Failed to get client ${clientId}:`, error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Get client by email
 */
export async function getClientByEmail(
  email: string
): Promise<ServiceResponse<AirtableRecord<LegalClientFields> | null>> {
  try {
    const record = await findByEmail<LegalClientFields>(
      LEGAL_TABLES.CLIENTS,
      email
    );

    return {
      success: true,
      data: record
    };
  } catch (error: any) {
    console.error(`❌ Failed to get client by email ${email}:`, error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Get all clients with optional filtering
 */
export async function getClients(
  params?: LegalSearchParams
): Promise<ServiceResponse<PaginatedResponse<AirtableRecord<LegalClientFields>>>> {
  try {
    let filterParts: string[] = [];

    if (params?.query) {
      filterParts.push(
        `OR(SEARCH(LOWER("${params.query}"), LOWER({👤 Client Name})), SEARCH(LOWER("${params.query}"), LOWER({🏢 Company})))`
      );
    }

    if (params?.status) {
      filterParts.push(`{⚠️ Conflict Status} = '${params.status}'`);
    }

    const filterByFormula = filterParts.length > 0
      ? filterParts.length === 1
        ? filterParts[0]
        : `AND(${filterParts.join(', ')})`
      : undefined;

    const result = await fetchRecords<LegalClientFields>(
      LEGAL_TABLES.CLIENTS,
      {
        filterByFormula,
        maxRecords: params?.limit || 100,
        offset: params?.offset,
        sort: [{ field: '👤 Client Name', direction: 'asc' }]
      }
    );

    return {
      success: true,
      data: {
        records: result.records,
        offset: result.offset,
        hasMore: !!result.offset
      }
    };
  } catch (error: any) {
    console.error('❌ Failed to get clients:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Search clients by name or company (autocomplete)
 */
export async function searchClients(
  query: string,
  limit: number = 10
): Promise<ServiceResponse<AirtableRecord<LegalClientFields>[]>> {
  try {
    const filterByFormula = `OR(SEARCH(LOWER("${query}"), LOWER({👤 Client Name})), SEARCH(LOWER("${query}"), LOWER({🏢 Company})))`;

    const result = await fetchRecords<LegalClientFields>(
      LEGAL_TABLES.CLIENTS,
      {
        filterByFormula,
        maxRecords: limit,
        fields: ['👤 Client Name', '📧 Email', '🏢 Company', '📞 Phone']
      }
    );

    return {
      success: true,
      data: result.records
    };
  } catch (error: any) {
    console.error('❌ Failed to search clients:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// ============================================================================
// UPDATE
// ============================================================================

/**
 * Update a client
 */
export async function updateClient(
  clientId: string,
  request: UpdateClientRequest
): Promise<ServiceResponse<AirtableRecord<LegalClientFields>>> {
  try {
    // Build fields object with only provided values
    const fields: Partial<LegalClientFields> = {};

    if (request.name !== undefined) fields['👤 Client Name'] = request.name;
    if (request.email !== undefined) fields['📧 Email'] = request.email;
    if (request.phone !== undefined) fields['📞 Phone'] = request.phone;
    if (request.company !== undefined) fields['🏢 Company'] = request.company;
    if (request.address !== undefined) fields['📍 Address'] = request.address;
    if (request.clientType !== undefined) fields['🏷️ Client Type'] = request.clientType;
    if (request.billingType !== undefined) fields['💳 Billing Type'] = request.billingType;
    if (request.defaultRate !== undefined) fields['💰 Default Rate'] = request.defaultRate;
    if (request.conflictStatus !== undefined) fields['⚠️ Conflict Status'] = request.conflictStatus;
    if (request.notes !== undefined) fields['📝 Notes'] = request.notes;

    const record = await updateRecord<LegalClientFields>(
      LEGAL_TABLES.CLIENTS,
      clientId,
      fields
    );

    console.log(`✅ Updated legal client: ${clientId}`);

    return {
      success: true,
      data: record
    };
  } catch (error: any) {
    console.error(`❌ Failed to update client ${clientId}:`, error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Mark client conflict status
 */
export async function updateClientConflictStatus(
  clientId: string,
  status: ConflictStatus
): Promise<ServiceResponse<AirtableRecord<LegalClientFields>>> {
  try {
    const record = await updateRecord<LegalClientFields>(
      LEGAL_TABLES.CLIENTS,
      clientId,
      { '⚠️ Conflict Status': status }
    );

    console.log(`✅ Updated conflict status for client ${clientId}: ${status}`);

    return {
      success: true,
      data: record
    };
  } catch (error: any) {
    console.error(`❌ Failed to update conflict status for ${clientId}:`, error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// ============================================================================
// DELETE
// ============================================================================

/**
 * Delete a client (checks for existing matters first)
 */
export async function deleteClient(
  clientId: string
): Promise<ServiceResponse<{ deleted: boolean }>> {
  try {
    // Check for existing matters
    const mattersResult = await fetchRecords(
      LEGAL_TABLES.MATTERS,
      {
        filterByFormula: `FIND("${clientId}", ARRAYJOIN({🔗 Client}))`,
        maxRecords: 1
      }
    );

    if (mattersResult.records.length > 0) {
      return {
        success: false,
        error: 'Cannot delete client with existing matters. Close or transfer matters first.'
      };
    }

    const result = await deleteRecord(LEGAL_TABLES.CLIENTS, clientId);

    console.log(`✅ Deleted legal client: ${clientId}`);

    return {
      success: true,
      data: { deleted: result.deleted }
    };
  } catch (error: any) {
    console.error(`❌ Failed to delete client ${clientId}:`, error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// ============================================================================
// STATISTICS
// ============================================================================

/**
 * Get client statistics
 */
export async function getClientStats(
  clientId: string
): Promise<ServiceResponse<ClientStats>> {
  try {
    // Get all matters for this client
    const mattersResult = await fetchRecords(
      LEGAL_TABLES.MATTERS,
      {
        filterByFormula: `FIND("${clientId}", ARRAYJOIN({🔗 Client}))`
      }
    );

    const matters = mattersResult.records;
    const activeMatters = matters.filter(
      m => m.fields['📊 Status'] === 'Active' || m.fields['📊 Status'] === 'Intake'
    );

    // Get all invoices for this client
    const invoicesResult = await fetchRecords(
      LEGAL_TABLES.INVOICES,
      {
        filterByFormula: `FIND("${clientId}", ARRAYJOIN({🔗 Client}))`
      }
    );

    const totalBilled = invoicesResult.records.reduce(
      (sum, inv) => sum + (inv.fields['💵 Total'] || 0),
      0
    );

    const totalPaid = invoicesResult.records.reduce(
      (sum, inv) => sum + (inv.fields['💳 Amount Paid'] || 0),
      0
    );

    // Get trust balance
    const trustResult = await fetchRecords(
      LEGAL_TABLES.TRUST_TRANSACTIONS,
      {
        filterByFormula: `FIND("${clientId}", ARRAYJOIN({🔗 Client}))`,
        sort: [{ field: '📅 Date', direction: 'desc' }],
        maxRecords: 1
      }
    );

    const trustBalance = trustResult.records[0]?.fields['💰 Balance After'] || 0;

    return {
      success: true,
      data: {
        totalMatters: matters.length,
        activeMatters: activeMatters.length,
        totalBilled,
        totalPaid,
        trustBalance
      }
    };
  } catch (error: any) {
    console.error(`❌ Failed to get stats for client ${clientId}:`, error.message);
    return {
      success: false,
      error: error.message
    };
  }
}
