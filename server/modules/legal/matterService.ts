/**
 * LegalBot Matter Service
 * YoBot Command Center - Legal Practice Management
 *
 * Handles all matter-related CRUD operations
 */

import {
  fetchRecords,
  fetchRecord,
  createRecord,
  updateRecord,
  deleteRecord,
  LEGAL_TABLES
} from './legalAirtable';

import {
  LegalMatterFields,
  CreateMatterRequest,
  ServiceResponse,
  MatterStats,
  AirtableRecord,
  PaginatedResponse,
  LegalSearchParams,
  MatterStatus
} from './types';

// ============================================================================
// CREATE
// ============================================================================

/**
 * Create a new legal matter
 */
export async function createMatter(
  request: CreateMatterRequest
): Promise<ServiceResponse<AirtableRecord<LegalMatterFields>>> {
  try {
    // Validate client exists
    const clientExists = await fetchRecord(
      LEGAL_TABLES.CLIENTS,
      request.clientId
    ).catch(() => null);

    if (!clientExists) {
      return {
        success: false,
        error: `Client ${request.clientId} not found`
      };
    }

    // Build fields object with emoji prefixes
    const fields: Partial<LegalMatterFields> = {
      '📋 Matter Name': request.name,
      '🔗 Client': [request.clientId],
      '👨‍⚖️ Lead Attorney': request.leadAttorneyId ? [request.leadAttorneyId] : undefined,
      '📁 Practice Area': request.practiceArea,
      '📊 Status': MatterStatus.INTAKE,
      '💳 Billing Type': request.billingType,
      '💰 Estimated Value': request.estimatedValue,
      '⚖️ Court': request.court,
      '📋 Case Number': request.caseNumber,
      '👥 Opposing Party': request.opposingParty,
      '👨‍💼 Opposing Counsel': request.opposingCounsel,
      '📅 Open Date': new Date().toISOString().split('T')[0],
      '⏰ Statute of Limitations': request.statuteOfLimitations,
      '📝 Description': request.description
    };

    const record = await createRecord<LegalMatterFields>(
      LEGAL_TABLES.MATTERS,
      fields
    );

    console.log(`✅ Created legal matter: ${request.name} (${record.id})`);

    return {
      success: true,
      data: record
    };
  } catch (error: any) {
    console.error('❌ Failed to create legal matter:', error.message);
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
 * Get matter by ID
 */
export async function getMatterById(
  matterId: string
): Promise<ServiceResponse<AirtableRecord<LegalMatterFields>>> {
  try {
    const record = await fetchRecord<LegalMatterFields>(
      LEGAL_TABLES.MATTERS,
      matterId
    );

    return {
      success: true,
      data: record
    };
  } catch (error: any) {
    console.error(`❌ Failed to get matter ${matterId}:`, error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Get matters by client
 */
export async function getMattersByClient(
  clientId: string
): Promise<ServiceResponse<AirtableRecord<LegalMatterFields>[]>> {
  try {
    const result = await fetchRecords<LegalMatterFields>(
      LEGAL_TABLES.MATTERS,
      {
        filterByFormula: `FIND("${clientId}", ARRAYJOIN({🔗 Client}))`,
        sort: [{ field: '📅 Open Date', direction: 'desc' }]
      }
    );

    return {
      success: true,
      data: result.records
    };
  } catch (error: any) {
    console.error(`❌ Failed to get matters for client ${clientId}:`, error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Get all matters with optional filtering
 */
export async function getMatters(
  params?: LegalSearchParams
): Promise<ServiceResponse<PaginatedResponse<AirtableRecord<LegalMatterFields>>>> {
  try {
    let filterParts: string[] = [];

    if (params?.query) {
      filterParts.push(
        `OR(SEARCH(LOWER("${params.query}"), LOWER({📋 Matter Name})), SEARCH(LOWER("${params.query}"), LOWER({📋 Case Number})))`
      );
    }

    if (params?.status) {
      filterParts.push(`{📊 Status} = '${params.status}'`);
    }

    if (params?.practiceArea) {
      filterParts.push(`{📁 Practice Area} = '${params.practiceArea}'`);
    }

    if (params?.clientId) {
      filterParts.push(`FIND("${params.clientId}", ARRAYJOIN({🔗 Client}))`);
    }

    if (params?.attorneyId) {
      filterParts.push(`FIND("${params.attorneyId}", ARRAYJOIN({👨‍⚖️ Lead Attorney}))`);
    }

    const filterByFormula = filterParts.length > 0
      ? filterParts.length === 1
        ? filterParts[0]
        : `AND(${filterParts.join(', ')})`
      : undefined;

    const result = await fetchRecords<LegalMatterFields>(
      LEGAL_TABLES.MATTERS,
      {
        filterByFormula,
        maxRecords: params?.limit || 100,
        offset: params?.offset,
        sort: [{ field: '📅 Open Date', direction: 'desc' }]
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
    console.error('❌ Failed to get matters:', error.message);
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
 * Update a matter
 */
export async function updateMatter(
  matterId: string,
  request: Partial<CreateMatterRequest>
): Promise<ServiceResponse<AirtableRecord<LegalMatterFields>>> {
  try {
    // Build fields object with only provided values
    const fields: Partial<LegalMatterFields> = {};

    if (request.name !== undefined) fields['📋 Matter Name'] = request.name;
    if (request.leadAttorneyId !== undefined) fields['👨‍⚖️ Lead Attorney'] = [request.leadAttorneyId];
    if (request.practiceArea !== undefined) fields['📁 Practice Area'] = request.practiceArea;
    if (request.billingType !== undefined) fields['💳 Billing Type'] = request.billingType;
    if (request.estimatedValue !== undefined) fields['💰 Estimated Value'] = request.estimatedValue;
    if (request.court !== undefined) fields['⚖️ Court'] = request.court;
    if (request.caseNumber !== undefined) fields['📋 Case Number'] = request.caseNumber;
    if (request.opposingParty !== undefined) fields['👥 Opposing Party'] = request.opposingParty;
    if (request.opposingCounsel !== undefined) fields['👨‍💼 Opposing Counsel'] = request.opposingCounsel;
    if (request.statuteOfLimitations !== undefined) fields['⏰ Statute of Limitations'] = request.statuteOfLimitations;
    if (request.description !== undefined) fields['📝 Description'] = request.description;

    const record = await updateRecord<LegalMatterFields>(
      LEGAL_TABLES.MATTERS,
      matterId,
      fields
    );

    console.log(`✅ Updated legal matter: ${matterId}`);

    return {
      success: true,
      data: record
    };
  } catch (error: any) {
    console.error(`❌ Failed to update matter ${matterId}:`, error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Update matter status
 */
export async function updateMatterStatus(
  matterId: string,
  status: MatterStatus
): Promise<ServiceResponse<AirtableRecord<LegalMatterFields>>> {
  try {
    const fields: Partial<LegalMatterFields> = {
      '📊 Status': status
    };

    // If closing, set close date
    if (status.startsWith('Closed')) {
      fields['📅 Close Date'] = new Date().toISOString().split('T')[0];
    }

    const record = await updateRecord<LegalMatterFields>(
      LEGAL_TABLES.MATTERS,
      matterId,
      fields
    );

    console.log(`✅ Updated matter ${matterId} status to: ${status}`);

    return {
      success: true,
      data: record
    };
  } catch (error: any) {
    console.error(`❌ Failed to update matter status ${matterId}:`, error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Close a matter with outcome
 */
export async function closeMatter(
  matterId: string,
  closeDate: string,
  status: MatterStatus
): Promise<ServiceResponse<AirtableRecord<LegalMatterFields>>> {
  try {
    // Check for unbilled time
    const unbilledResult = await fetchRecords(
      LEGAL_TABLES.TIME_ENTRIES,
      {
        filterByFormula: `AND(FIND("${matterId}", ARRAYJOIN({🔗 Matter})), {🧾 Invoice} = BLANK())`,
        maxRecords: 1
      }
    );

    if (unbilledResult.records.length > 0) {
      console.warn(`⚠️ Matter ${matterId} has unbilled time entries`);
    }

    const fields: Partial<LegalMatterFields> = {
      '📊 Status': status,
      '📅 Close Date': closeDate
    };

    const record = await updateRecord<LegalMatterFields>(
      LEGAL_TABLES.MATTERS,
      matterId,
      fields
    );

    console.log(`✅ Closed matter ${matterId} with status: ${status}`);

    return {
      success: true,
      data: record
    };
  } catch (error: any) {
    console.error(`❌ Failed to close matter ${matterId}:`, error.message);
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
 * Get matter statistics
 */
export async function getMatterStats(
  matterId: string
): Promise<ServiceResponse<MatterStats>> {
  try {
    // Get all time entries for this matter
    const timeEntriesResult = await fetchRecords(
      LEGAL_TABLES.TIME_ENTRIES,
      {
        filterByFormula: `FIND("${matterId}", ARRAYJOIN({🔗 Matter}))`
      }
    );

    const timeEntries = timeEntriesResult.records;

    const totalHours = timeEntries.reduce(
      (sum, entry) => sum + (entry.fields['⏱️ Hours'] || 0),
      0
    );

    const totalBilled = timeEntries.reduce(
      (sum, entry) => sum + (entry.fields['💵 Amount'] || 0),
      0
    );

    const unbilledEntries = timeEntries.filter(
      entry => !entry.fields['🧾 Invoice'] || entry.fields['🧾 Invoice'].length === 0
    );

    const unbilledHours = unbilledEntries.reduce(
      (sum, entry) => sum + (entry.fields['⏱️ Hours'] || 0),
      0
    );

    const unbilledAmount = unbilledEntries.reduce(
      (sum, entry) => sum + (entry.fields['💵 Amount'] || 0),
      0
    );

    // Get upcoming deadlines
    const today = new Date().toISOString().split('T')[0];
    const deadlinesResult = await fetchRecords(
      LEGAL_TABLES.DEADLINES,
      {
        filterByFormula: `AND(FIND("${matterId}", ARRAYJOIN({🔗 Matter})), {📅 Due Date} >= '${today}', {📊 Status} = 'Pending')`,
        maxRecords: 100
      }
    );

    return {
      success: true,
      data: {
        totalTimeEntries: timeEntries.length,
        totalHours,
        totalBilled,
        unbilledHours,
        unbilledAmount,
        upcomingDeadlines: deadlinesResult.records.length
      }
    };
  } catch (error: any) {
    console.error(`❌ Failed to get stats for matter ${matterId}:`, error.message);
    return {
      success: false,
      error: error.message
    };
  }
}
