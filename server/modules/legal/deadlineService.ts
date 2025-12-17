/**
 * LegalBot Deadline Service
 * YoBot Command Center - Legal Practice Management
 *
 * Handles deadline tracking, reminders, and court rule calculations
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
  LegalDeadlineFields,
  LegalCourtRuleFields,
  CreateDeadlineRequest,
  ServiceResponse,
  AirtableRecord,
  DeadlineStatus,
  DeadlinePriority
} from './types';

// ============================================================================
// TYPES
// ============================================================================

export interface UpdateDeadlineRequest {
  name?: string;
  dueDate?: string;
  dueTime?: string;
  priority?: DeadlinePriority;
  assignedToId?: string;
  notes?: string;
}

// ============================================================================
// CREATE
// ============================================================================

/**
 * Create a new deadline
 */
export async function createDeadline(
  request: CreateDeadlineRequest
): Promise<ServiceResponse<AirtableRecord<LegalDeadlineFields>>> {
  try {
    // Validate matter exists
    const matterExists = await fetchRecord(
      LEGAL_TABLES.MATTERS,
      request.matterId
    ).catch(() => null);

    if (!matterExists) {
      return {
        success: false,
        error: `Matter ${request.matterId} not found`
      };
    }

    // Build fields object with emoji prefixes
    const fields: Partial<LegalDeadlineFields> = {
      '📋 Deadline Name': request.name,
      '🔗 Matter': [request.matterId],
      '📅 Due Date': request.dueDate,
      '⏰ Due Time': request.dueTime,
      '🚨 Priority': request.priority || DeadlinePriority.MEDIUM,
      '📊 Status': DeadlineStatus.PENDING,
      '📁 Deadline Type': request.deadlineType,
      '🔔 Reminder Days': request.reminderDays || 7,
      '👤 Assigned To': request.assignedToId ? [request.assignedToId] : undefined,
      '📝 Notes': request.notes,
      '✅ Completed': false
    };

    const record = await createRecord<LegalDeadlineFields>(
      LEGAL_TABLES.DEADLINES,
      fields
    );

    console.log(`✅ Created legal deadline: ${request.name} (${record.id})`);

    return {
      success: true,
      data: record
    };
  } catch (error: any) {
    console.error('❌ Failed to create legal deadline:', error.message);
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
 * Get deadline by ID
 */
export async function getDeadlineById(
  deadlineId: string
): Promise<ServiceResponse<AirtableRecord<LegalDeadlineFields>>> {
  try {
    const record = await fetchRecord<LegalDeadlineFields>(
      LEGAL_TABLES.DEADLINES,
      deadlineId
    );

    return {
      success: true,
      data: record
    };
  } catch (error: any) {
    console.error(`❌ Failed to get deadline ${deadlineId}:`, error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Get deadlines by matter
 */
export async function getDeadlinesByMatter(
  matterId: string
): Promise<ServiceResponse<AirtableRecord<LegalDeadlineFields>[]>> {
  try {
    const result = await fetchRecords<LegalDeadlineFields>(
      LEGAL_TABLES.DEADLINES,
      {
        filterByFormula: `FIND("${matterId}", ARRAYJOIN({🔗 Matter}))`,
        sort: [{ field: '📅 Due Date', direction: 'asc' }]
      }
    );

    return {
      success: true,
      data: result.records
    };
  } catch (error: any) {
    console.error(`❌ Failed to get deadlines for matter ${matterId}:`, error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Get upcoming deadlines within specified days
 */
export async function getUpcomingDeadlines(
  days: number = 30,
  attorneyId?: string
): Promise<ServiceResponse<AirtableRecord<LegalDeadlineFields>[]>> {
  try {
    const today = new Date();
    const futureDate = new Date(today);
    futureDate.setDate(today.getDate() + days);

    const todayStr = today.toISOString().split('T')[0];
    const futureStr = futureDate.toISOString().split('T')[0];

    let filterParts = [
      `{📅 Due Date} >= '${todayStr}'`,
      `{📅 Due Date} <= '${futureStr}'`,
      `{📊 Status} = 'Pending'`
    ];

    if (attorneyId) {
      filterParts.push(`FIND("${attorneyId}", ARRAYJOIN({👤 Assigned To}))`);
    }

    const filterByFormula = `AND(${filterParts.join(', ')})`;

    const result = await fetchRecords<LegalDeadlineFields>(
      LEGAL_TABLES.DEADLINES,
      {
        filterByFormula,
        sort: [{ field: '📅 Due Date', direction: 'asc' }],
        maxRecords: 100
      }
    );

    return {
      success: true,
      data: result.records
    };
  } catch (error: any) {
    console.error('❌ Failed to get upcoming deadlines:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Get overdue deadlines (CRITICAL for compliance)
 */
export async function getOverdueDeadlines(
  attorneyId?: string
): Promise<ServiceResponse<AirtableRecord<LegalDeadlineFields>[]>> {
  try {
    const today = new Date().toISOString().split('T')[0];

    let filterParts = [
      `{📅 Due Date} < '${today}'`,
      `{📊 Status} = 'Pending'`
    ];

    if (attorneyId) {
      filterParts.push(`FIND("${attorneyId}", ARRAYJOIN({👤 Assigned To}))`);
    }

    const filterByFormula = `AND(${filterParts.join(', ')})`;

    const result = await fetchRecords<LegalDeadlineFields>(
      LEGAL_TABLES.DEADLINES,
      {
        filterByFormula,
        sort: [{ field: '📅 Due Date', direction: 'asc' }],
        maxRecords: 100
      }
    );

    if (result.records.length > 0) {
      console.warn(`⚠️ CRITICAL: Found ${result.records.length} overdue deadlines!`);
    }

    return {
      success: true,
      data: result.records
    };
  } catch (error: any) {
    console.error('❌ Failed to get overdue deadlines:', error.message);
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
 * Update a deadline
 */
export async function updateDeadline(
  deadlineId: string,
  request: UpdateDeadlineRequest
): Promise<ServiceResponse<AirtableRecord<LegalDeadlineFields>>> {
  try {
    // Build fields object with only provided values
    const fields: Partial<LegalDeadlineFields> = {};

    if (request.name !== undefined) fields['📋 Deadline Name'] = request.name;
    if (request.dueDate !== undefined) fields['📅 Due Date'] = request.dueDate;
    if (request.dueTime !== undefined) fields['⏰ Due Time'] = request.dueTime;
    if (request.priority !== undefined) fields['🚨 Priority'] = request.priority;
    if (request.assignedToId !== undefined) fields['👤 Assigned To'] = [request.assignedToId];
    if (request.notes !== undefined) fields['📝 Notes'] = request.notes;

    const record = await updateRecord<LegalDeadlineFields>(
      LEGAL_TABLES.DEADLINES,
      deadlineId,
      fields
    );

    console.log(`✅ Updated legal deadline: ${deadlineId}`);

    return {
      success: true,
      data: record
    };
  } catch (error: any) {
    console.error(`❌ Failed to update deadline ${deadlineId}:`, error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Mark deadline as completed
 */
export async function completeDeadline(
  deadlineId: string
): Promise<ServiceResponse<AirtableRecord<LegalDeadlineFields>>> {
  try {
    const fields: Partial<LegalDeadlineFields> = {
      '📊 Status': DeadlineStatus.COMPLETED,
      '✅ Completed': true,
      '📅 Completed Date': new Date().toISOString().split('T')[0]
    };

    const record = await updateRecord<LegalDeadlineFields>(
      LEGAL_TABLES.DEADLINES,
      deadlineId,
      fields
    );

    console.log(`✅ Completed deadline: ${deadlineId}`);

    return {
      success: true,
      data: record
    };
  } catch (error: any) {
    console.error(`❌ Failed to complete deadline ${deadlineId}:`, error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Extend deadline with new due date
 */
export async function extendDeadline(
  deadlineId: string,
  newDueDate: string,
  reason: string
): Promise<ServiceResponse<AirtableRecord<LegalDeadlineFields>>> {
  try {
    // Get current deadline to append reason to notes
    const current = await fetchRecord<LegalDeadlineFields>(
      LEGAL_TABLES.DEADLINES,
      deadlineId
    );

    const existingNotes = current.fields['📝 Notes'] || '';
    const extensionNote = `\n[${new Date().toISOString().split('T')[0]}] Extended to ${newDueDate}: ${reason}`;

    const fields: Partial<LegalDeadlineFields> = {
      '📅 Due Date': newDueDate,
      '📊 Status': DeadlineStatus.EXTENDED,
      '📝 Notes': existingNotes + extensionNote
    };

    const record = await updateRecord<LegalDeadlineFields>(
      LEGAL_TABLES.DEADLINES,
      deadlineId,
      fields
    );

    console.log(`✅ Extended deadline ${deadlineId} to ${newDueDate}`);

    return {
      success: true,
      data: record
    };
  } catch (error: any) {
    console.error(`❌ Failed to extend deadline ${deadlineId}:`, error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// ============================================================================
// COURT RULES CALCULATION
// ============================================================================

/**
 * Calculate deadline based on court rule
 */
export async function calculateDeadlineFromRule(
  matterId: string,
  ruleId: string,
  triggerDate: string
): Promise<ServiceResponse<{ calculatedDate: string; businessDays: number }>> {
  try {
    // Fetch court rule
    const rule = await fetchRecord<LegalCourtRuleFields>(
      LEGAL_TABLES.COURT_RULES,
      ruleId
    );

    const days = rule.fields['📊 Days'] || 0;
    const dayType = rule.fields['📁 Day Type'] || 'Calendar';

    let calculatedDate = new Date(triggerDate);
    let businessDaysAdded = 0;

    if (dayType === 'Business') {
      // Add business days (skip weekends)
      let daysToAdd = days;
      while (daysToAdd > 0) {
        calculatedDate.setDate(calculatedDate.getDate() + 1);
        const dayOfWeek = calculatedDate.getDay();
        // Skip weekends (0 = Sunday, 6 = Saturday)
        if (dayOfWeek !== 0 && dayOfWeek !== 6) {
          daysToAdd--;
          businessDaysAdded++;
        }
      }
    } else if (dayType === 'Court') {
      // TODO: Implement court days calculation (requires court calendar/holidays)
      // For now, treat as business days
      let daysToAdd = days;
      while (daysToAdd > 0) {
        calculatedDate.setDate(calculatedDate.getDate() + 1);
        const dayOfWeek = calculatedDate.getDay();
        if (dayOfWeek !== 0 && dayOfWeek !== 6) {
          daysToAdd--;
          businessDaysAdded++;
        }
      }
      console.warn('⚠️ Court days calculation not fully implemented, using business days');
    } else {
      // Calendar days
      calculatedDate.setDate(calculatedDate.getDate() + days);
      businessDaysAdded = days;
    }

    const calculatedDateStr = calculatedDate.toISOString().split('T')[0];

    console.log(`✅ Calculated deadline: ${calculatedDateStr} (${businessDaysAdded} ${dayType} days)`);

    return {
      success: true,
      data: {
        calculatedDate: calculatedDateStr,
        businessDays: businessDaysAdded
      }
    };
  } catch (error: any) {
    console.error('❌ Failed to calculate deadline from rule:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}
