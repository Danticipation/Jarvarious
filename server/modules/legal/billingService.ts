/**
 * LegalBot Billing Service
 * YoBot Command Center - Legal Practice Management
 *
 * Handles time entries, invoicing, and payments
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
  LegalTimeEntryFields,
  LegalInvoiceFields,
  LegalPaymentFields,
  CreateTimeEntryRequest,
  CreateInvoiceRequest,
  ServiceResponse,
  AirtableRecord,
  InvoiceStatus,
  PaymentMethod
} from './types';

// ============================================================================
// TYPES
// ============================================================================

export interface UpdateTimeEntryRequest {
  date?: string;
  hours?: number;
  rate?: number;
  description?: string;
  taskCode?: string;
  billable?: boolean;
}

export interface CreatePaymentRequest {
  clientId: string;
  invoiceId?: string;
  paymentDate: string;
  amount: number;
  paymentMethod?: PaymentMethod;
  reference?: string;
  notes?: string;
}

// ============================================================================
// TIME ENTRIES - CREATE
// ============================================================================

/**
 * Create a new time entry
 */
export async function createTimeEntry(
  request: CreateTimeEntryRequest
): Promise<ServiceResponse<AirtableRecord<LegalTimeEntryFields>>> {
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

    // Calculate amount
    const hours = request.hours;
    const rate = request.rate || 0;
    const amount = hours * rate;

    // Build fields object with emoji prefixes
    const fields: Partial<LegalTimeEntryFields> = {
      '🔗 Matter': [request.matterId],
      '👤 Attorney': [request.attorneyId],
      '📅 Date': request.date,
      '⏱️ Hours': hours,
      '💰 Rate': rate,
      '💵 Amount': amount,
      '📋 Description': request.description,
      '🏷️ Task Code': request.taskCode,
      '💳 Billable': request.billable !== undefined ? request.billable : true
    };

    const record = await createRecord<LegalTimeEntryFields>(
      LEGAL_TABLES.TIME_ENTRIES,
      fields
    );

    console.log(`✅ Created time entry: ${hours}h @ $${rate} = $${amount} (${record.id})`);

    return {
      success: true,
      data: record
    };
  } catch (error: any) {
    console.error('❌ Failed to create time entry:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// ============================================================================
// TIME ENTRIES - READ
// ============================================================================

/**
 * Get time entry by ID
 */
export async function getTimeEntryById(
  entryId: string
): Promise<ServiceResponse<AirtableRecord<LegalTimeEntryFields>>> {
  try {
    const record = await fetchRecord<LegalTimeEntryFields>(
      LEGAL_TABLES.TIME_ENTRIES,
      entryId
    );

    return {
      success: true,
      data: record
    };
  } catch (error: any) {
    console.error(`❌ Failed to get time entry ${entryId}:`, error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Get time entries by matter
 */
export async function getTimeEntriesByMatter(
  matterId: string,
  unbilledOnly?: boolean
): Promise<ServiceResponse<AirtableRecord<LegalTimeEntryFields>[]>> {
  try {
    let filterFormula = `FIND("${matterId}", ARRAYJOIN({🔗 Matter}))`;

    if (unbilledOnly) {
      filterFormula = `AND(${filterFormula}, {🧾 Invoice} = BLANK())`;
    }

    const result = await fetchRecords<LegalTimeEntryFields>(
      LEGAL_TABLES.TIME_ENTRIES,
      {
        filterByFormula: filterFormula,
        sort: [{ field: '📅 Date', direction: 'desc' }]
      }
    );

    return {
      success: true,
      data: result.records
    };
  } catch (error: any) {
    console.error(`❌ Failed to get time entries for matter ${matterId}:`, error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Get time entries by attorney
 */
export async function getTimeEntriesByAttorney(
  attorneyId: string,
  fromDate?: string,
  toDate?: string
): Promise<ServiceResponse<AirtableRecord<LegalTimeEntryFields>[]>> {
  try {
    let filterParts = [`FIND("${attorneyId}", ARRAYJOIN({👤 Attorney}))`];

    if (fromDate) {
      filterParts.push(`{📅 Date} >= '${fromDate}'`);
    }

    if (toDate) {
      filterParts.push(`{📅 Date} <= '${toDate}'`);
    }

    const filterFormula = filterParts.length === 1
      ? filterParts[0]
      : `AND(${filterParts.join(', ')})`;

    const result = await fetchRecords<LegalTimeEntryFields>(
      LEGAL_TABLES.TIME_ENTRIES,
      {
        filterByFormula: filterFormula,
        sort: [{ field: '📅 Date', direction: 'desc' }]
      }
    );

    return {
      success: true,
      data: result.records
    };
  } catch (error: any) {
    console.error(`❌ Failed to get time entries for attorney ${attorneyId}:`, error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// ============================================================================
// TIME ENTRIES - UPDATE & DELETE
// ============================================================================

/**
 * Update a time entry
 */
export async function updateTimeEntry(
  entryId: string,
  request: UpdateTimeEntryRequest
): Promise<ServiceResponse<AirtableRecord<LegalTimeEntryFields>>> {
  try {
    // Get current entry
    const current = await fetchRecord<LegalTimeEntryFields>(
      LEGAL_TABLES.TIME_ENTRIES,
      entryId
    );

    // Check if already invoiced
    if (current.fields['🧾 Invoice'] && current.fields['🧾 Invoice'].length > 0) {
      return {
        success: false,
        error: 'Cannot update time entry that has already been invoiced'
      };
    }

    // Build fields object
    const fields: Partial<LegalTimeEntryFields> = {};

    if (request.date !== undefined) fields['📅 Date'] = request.date;
    if (request.hours !== undefined) fields['⏱️ Hours'] = request.hours;
    if (request.rate !== undefined) fields['💰 Rate'] = request.rate;
    if (request.description !== undefined) fields['📋 Description'] = request.description;
    if (request.taskCode !== undefined) fields['🏷️ Task Code'] = request.taskCode as any;
    if (request.billable !== undefined) fields['💳 Billable'] = request.billable;

    // Recalculate amount if hours or rate changed
    const newHours = request.hours !== undefined ? request.hours : current.fields['⏱️ Hours'];
    const newRate = request.rate !== undefined ? request.rate : current.fields['💰 Rate'];
    if (request.hours !== undefined || request.rate !== undefined) {
      fields['💵 Amount'] = (newHours || 0) * (newRate || 0);
    }

    const record = await updateRecord<LegalTimeEntryFields>(
      LEGAL_TABLES.TIME_ENTRIES,
      entryId,
      fields
    );

    console.log(`✅ Updated time entry: ${entryId}`);

    return {
      success: true,
      data: record
    };
  } catch (error: any) {
    console.error(`❌ Failed to update time entry ${entryId}:`, error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Delete a time entry (only if not invoiced)
 */
export async function deleteTimeEntry(
  entryId: string
): Promise<ServiceResponse<{ deleted: boolean }>> {
  try {
    // Check if already invoiced
    const entry = await fetchRecord<LegalTimeEntryFields>(
      LEGAL_TABLES.TIME_ENTRIES,
      entryId
    );

    if (entry.fields['🧾 Invoice'] && entry.fields['🧾 Invoice'].length > 0) {
      return {
        success: false,
        error: 'Cannot delete time entry that has already been invoiced'
      };
    }

    const result = await deleteRecord(LEGAL_TABLES.TIME_ENTRIES, entryId);

    console.log(`✅ Deleted time entry: ${entryId}`);

    return {
      success: true,
      data: { deleted: result.deleted }
    };
  } catch (error: any) {
    console.error(`❌ Failed to delete time entry ${entryId}:`, error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// ============================================================================
// UNBILLED TIME
// ============================================================================

/**
 * Get unbilled time for matter or client
 */
export async function getUnbilledTime(
  matterId?: string,
  clientId?: string
): Promise<ServiceResponse<{
  entries: AirtableRecord<LegalTimeEntryFields>[];
  totalHours: number;
  totalAmount: number;
}>> {
  try {
    let filterFormula = '{🧾 Invoice} = BLANK()';

    if (matterId) {
      filterFormula = `AND(${filterFormula}, FIND("${matterId}", ARRAYJOIN({🔗 Matter})))`;
    } else if (clientId) {
      // Get all matters for client first
      const mattersResult = await fetchRecords(
        LEGAL_TABLES.MATTERS,
        {
          filterByFormula: `FIND("${clientId}", ARRAYJOIN({🔗 Client}))`
        }
      );

      const matterIds = mattersResult.records.map(m => m.id);
      if (matterIds.length === 0) {
        return {
          success: true,
          data: { entries: [], totalHours: 0, totalAmount: 0 }
        };
      }

      const matterFilters = matterIds.map(id => `FIND("${id}", ARRAYJOIN({🔗 Matter}))`);
      filterFormula = `AND(${filterFormula}, OR(${matterFilters.join(', ')}))`;
    }

    const result = await fetchRecords<LegalTimeEntryFields>(
      LEGAL_TABLES.TIME_ENTRIES,
      {
        filterByFormula: filterFormula,
        sort: [{ field: '📅 Date', direction: 'desc' }]
      }
    );

    const totalHours = result.records.reduce(
      (sum, entry) => sum + (entry.fields['⏱️ Hours'] || 0),
      0
    );

    const totalAmount = result.records.reduce(
      (sum, entry) => sum + (entry.fields['💵 Amount'] || 0),
      0
    );

    return {
      success: true,
      data: {
        entries: result.records,
        totalHours,
        totalAmount
      }
    };
  } catch (error: any) {
    console.error('❌ Failed to get unbilled time:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// ============================================================================
// INVOICES - CREATE & GENERATE
// ============================================================================

/**
 * Generate an invoice
 */
export async function generateInvoice(
  request: CreateInvoiceRequest
): Promise<ServiceResponse<AirtableRecord<LegalInvoiceFields>>> {
  try {
    // Generate invoice number
    const year = new Date().getFullYear();
    const invoicesThisYear = await fetchRecords(
      LEGAL_TABLES.INVOICES,
      {
        filterByFormula: `YEAR({📅 Invoice Date}) = ${year}`,
        maxRecords: 1000
      }
    );
    const invoiceNumber = `INV-${year}-${String(invoicesThisYear.records.length + 1).padStart(4, '0')}`;

    // Get time entries if provided
    let subtotal = 0;
    if (request.timeEntryIds && request.timeEntryIds.length > 0) {
      for (const entryId of request.timeEntryIds) {
        const entry = await fetchRecord<LegalTimeEntryFields>(
          LEGAL_TABLES.TIME_ENTRIES,
          entryId
        );
        subtotal += entry.fields['💵 Amount'] || 0;
      }
    }

    // Calculate total (no tax for now)
    const tax = 0;
    const total = subtotal + tax;

    // Build fields object
    const fields: Partial<LegalInvoiceFields> = {
      '📋 Invoice Number': invoiceNumber,
      '🔗 Client': [request.clientId],
      '🔗 Matter': request.matterId ? [request.matterId] : undefined,
      '📅 Invoice Date': request.invoiceDate,
      '📅 Due Date': request.dueDate,
      '💰 Subtotal': subtotal,
      '💸 Tax': tax,
      '💵 Total': total,
      '💳 Amount Paid': 0,
      '📊 Status': InvoiceStatus.DRAFT,
      '🔗 Time Entries': request.timeEntryIds,
      '📝 Notes': request.notes
    };

    const invoice = await createRecord<LegalInvoiceFields>(
      LEGAL_TABLES.INVOICES,
      fields
    );

    console.log(`✅ Generated invoice: ${invoiceNumber} ($${total})`);

    return {
      success: true,
      data: invoice
    };
  } catch (error: any) {
    console.error('❌ Failed to generate invoice:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// ============================================================================
// INVOICES - READ
// ============================================================================

/**
 * Get invoice by ID
 */
export async function getInvoiceById(
  invoiceId: string
): Promise<ServiceResponse<AirtableRecord<LegalInvoiceFields>>> {
  try {
    const record = await fetchRecord<LegalInvoiceFields>(
      LEGAL_TABLES.INVOICES,
      invoiceId
    );

    return {
      success: true,
      data: record
    };
  } catch (error: any) {
    console.error(`❌ Failed to get invoice ${invoiceId}:`, error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Get invoices by client
 */
export async function getInvoicesByClient(
  clientId: string,
  status?: InvoiceStatus
): Promise<ServiceResponse<AirtableRecord<LegalInvoiceFields>[]>> {
  try {
    let filterFormula = `FIND("${clientId}", ARRAYJOIN({🔗 Client}))`;

    if (status) {
      filterFormula = `AND(${filterFormula}, {📊 Status} = '${status}')`;
    }

    const result = await fetchRecords<LegalInvoiceFields>(
      LEGAL_TABLES.INVOICES,
      {
        filterByFormula: filterFormula,
        sort: [{ field: '📅 Invoice Date', direction: 'desc' }]
      }
    );

    return {
      success: true,
      data: result.records
    };
  } catch (error: any) {
    console.error(`❌ Failed to get invoices for client ${clientId}:`, error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// ============================================================================
// INVOICES - UPDATE
// ============================================================================

/**
 * Update invoice status
 */
export async function updateInvoiceStatus(
  invoiceId: string,
  status: InvoiceStatus
): Promise<ServiceResponse<AirtableRecord<LegalInvoiceFields>>> {
  try {
    const fields: Partial<LegalInvoiceFields> = {
      '📊 Status': status
    };

    const record = await updateRecord<LegalInvoiceFields>(
      LEGAL_TABLES.INVOICES,
      invoiceId,
      fields
    );

    console.log(`✅ Updated invoice ${invoiceId} status to: ${status}`);

    return {
      success: true,
      data: record
    };
  } catch (error: any) {
    console.error(`❌ Failed to update invoice status ${invoiceId}:`, error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// ============================================================================
// PAYMENTS
// ============================================================================

/**
 * Record a payment
 */
export async function recordPayment(
  request: CreatePaymentRequest
): Promise<ServiceResponse<AirtableRecord<LegalPaymentFields>>> {
  try {
    // Build payment fields
    const paymentFields: Partial<LegalPaymentFields> = {
      '🔗 Client': [request.clientId],
      '🔗 Invoice': request.invoiceId ? [request.invoiceId] : undefined,
      '📅 Payment Date': request.paymentDate,
      '💵 Amount': request.amount,
      '💳 Payment Method': request.paymentMethod,
      '📋 Reference': request.reference,
      '📝 Notes': request.notes
    };

    const payment = await createRecord<LegalPaymentFields>(
      LEGAL_TABLES.PAYMENTS,
      paymentFields
    );

    // Update invoice if provided
    if (request.invoiceId) {
      const invoice = await fetchRecord<LegalInvoiceFields>(
        LEGAL_TABLES.INVOICES,
        request.invoiceId
      );

      const currentPaid = invoice.fields['💳 Amount Paid'] || 0;
      const newPaid = currentPaid + request.amount;
      const total = invoice.fields['💵 Total'] || 0;

      let newStatus: InvoiceStatus;
      if (newPaid >= total) {
        newStatus = InvoiceStatus.PAID;
      } else if (newPaid > 0) {
        newStatus = InvoiceStatus.PARTIAL;
      } else {
        newStatus = invoice.fields['📊 Status'] || InvoiceStatus.SENT;
      }

      await updateRecord<LegalInvoiceFields>(
        LEGAL_TABLES.INVOICES,
        request.invoiceId,
        {
          '💳 Amount Paid': newPaid,
          '📊 Status': newStatus
        }
      );
    }

    console.log(`✅ Recorded payment: $${request.amount} on ${request.paymentDate}`);

    return {
      success: true,
      data: payment
    };
  } catch (error: any) {
    console.error('❌ Failed to record payment:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// ============================================================================
// ACCOUNTS RECEIVABLE
// ============================================================================

/**
 * Get outstanding accounts receivable
 */
export async function getOutstandingAR(
  clientId?: string
): Promise<ServiceResponse<{ total: number; invoices: AirtableRecord<LegalInvoiceFields>[] }>> {
  try {
    let filterParts = [
      `NOT({📊 Status} = 'Paid')`,
      `NOT({📊 Status} = 'Void')`
    ];

    if (clientId) {
      filterParts.push(`FIND("${clientId}", ARRAYJOIN({🔗 Client}))`);
    }

    const filterFormula = `AND(${filterParts.join(', ')})`;

    const result = await fetchRecords<LegalInvoiceFields>(
      LEGAL_TABLES.INVOICES,
      {
        filterByFormula: filterFormula,
        sort: [{ field: '📅 Due Date', direction: 'asc' }]
      }
    );

    const total = result.records.reduce((sum, inv) => {
      const invoiceTotal = inv.fields['💵 Total'] || 0;
      const paid = inv.fields['💳 Amount Paid'] || 0;
      return sum + (invoiceTotal - paid);
    }, 0);

    return {
      success: true,
      data: {
        total,
        invoices: result.records
      }
    };
  } catch (error: any) {
    console.error('❌ Failed to get outstanding AR:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// ============================================================================
// LEDES EXPORT
// ============================================================================

/**
 * Export invoice to LEDES format
 * LEDES (Legal Electronic Data Exchange Standard) is used by corporate legal departments
 * NOTE: This is a simplified LEDES 1998B implementation
 */
export async function exportToLEDES(
  invoiceId: string
): Promise<ServiceResponse<{ ledesData: string; filename: string }>> {
  try {
    // Get invoice
    const invoice = await fetchRecord<LegalInvoiceFields>(
      LEGAL_TABLES.INVOICES,
      invoiceId
    );

    const invoiceNumber = invoice.fields['📋 Invoice Number'];
    const invoiceDate = invoice.fields['📅 Invoice Date'];
    const clientId = invoice.fields['🔗 Client']?.[0];
    const matterId = invoice.fields['🔗 Matter']?.[0];

    if (!clientId) {
      return {
        success: false,
        error: 'Invoice must have a client'
      };
    }

    // Get client info
    const client = await fetchRecord(LEGAL_TABLES.CLIENTS, clientId);
    const clientName = client.fields['👤 Client Name'];

    // Get matter info if available
    let matterName = '';
    if (matterId) {
      const matter = await fetchRecord(LEGAL_TABLES.MATTERS, matterId);
      matterName = matter.fields['📋 Matter Name'];
    }

    // Get time entries
    const timeEntryIds = invoice.fields['🔗 Time Entries'] || [];
    const timeEntries: AirtableRecord<LegalTimeEntryFields>[] = [];

    for (const entryId of timeEntryIds) {
      const entry = await fetchRecord<LegalTimeEntryFields>(
        LEGAL_TABLES.TIME_ENTRIES,
        entryId
      );
      timeEntries.push(entry);
    }

    // Build LEDES file
    // LEDES 1998B Format (pipe-delimited):
    // INVOICE_DATE|INVOICE_NUMBER|CLIENT_ID|LAW_FIRM_MATTER_ID|LINE_ITEM_NUMBER|
    // EXP_FEE_INV_ADJ_TYPE|LINE_ITEM_NUMBER_OF_UNITS|LINE_ITEM_ADJUSTMENT_AMOUNT|
    // LINE_ITEM_TOTAL|LINE_ITEM_DATE|LINE_ITEM_TASK_CODE|LINE_ITEM_EXPENSE_CODE|
    // LINE_ITEM_ACTIVITY_CODE|TIMEKEEPER_ID|LINE_ITEM_DESCRIPTION|LAW_FIRM_ID|
    // LINE_ITEM_UNIT_COST|UTBMS_CODE|TIMEKEEPER_NAME|TIMEKEEPER_CLASSIFICATION

    let ledesLines: string[] = [];
    let lineNumber = 1;

    for (const entry of timeEntries) {
      const attorneyId = entry.fields['👤 Attorney']?.[0];
      let timekeeperName = 'Unknown';
      let timekeeperClass = 'Associate';

      if (attorneyId) {
        try {
          const attorney = await fetchRecord(LEGAL_TABLES.ATTORNEYS, attorneyId);
          timekeeperName = attorney.fields['👤 Full Name'];
          timekeeperClass = attorney.fields['👔 Role'] || 'Associate';
        } catch (err) {
          // Attorney not found, use defaults
        }
      }

      const date = entry.fields['📅 Date'];
      const hours = entry.fields['⏱️ Hours'] || 0;
      const rate = entry.fields['💰 Rate'] || 0;
      const amount = entry.fields['💵 Amount'] || 0;
      const description = (entry.fields['📋 Description'] || '').replace(/[\r\n|]/g, ' ');
      const taskCode = entry.fields['🏷️ Task Code'] || 'L100';

      const ledesLine = [
        invoiceDate,              // INVOICE_DATE
        invoiceNumber,            // INVOICE_NUMBER
        clientName,               // CLIENT_ID
        matterName || 'General',  // LAW_FIRM_MATTER_ID
        lineNumber.toString(),    // LINE_ITEM_NUMBER
        'F',                      // EXP_FEE_INV_ADJ_TYPE (F=Fee)
        hours.toFixed(2),         // LINE_ITEM_NUMBER_OF_UNITS
        '0.00',                   // LINE_ITEM_ADJUSTMENT_AMOUNT
        amount.toFixed(2),        // LINE_ITEM_TOTAL
        date,                     // LINE_ITEM_DATE
        taskCode,                 // LINE_ITEM_TASK_CODE
        '',                       // LINE_ITEM_EXPENSE_CODE (blank for time)
        '',                       // LINE_ITEM_ACTIVITY_CODE
        attorneyId || 'UNKNOWN',  // TIMEKEEPER_ID
        description,              // LINE_ITEM_DESCRIPTION
        'YOBOT',                  // LAW_FIRM_ID
        rate.toFixed(2),          // LINE_ITEM_UNIT_COST
        '',                       // UTBMS_CODE
        timekeeperName,           // TIMEKEEPER_NAME
        timekeeperClass           // TIMEKEEPER_CLASSIFICATION
      ].join('|');

      ledesLines.push(ledesLine);
      lineNumber++;
    }

    const ledesData = ledesLines.join('\n');
    const filename = `${invoiceNumber.replace(/[^a-zA-Z0-9-]/g, '_')}_LEDES.txt`;

    console.log(`✅ Exported invoice ${invoiceNumber} to LEDES format (${timeEntries.length} line items)`);

    return {
      success: true,
      data: {
        ledesData,
        filename
      }
    };
  } catch (error: any) {
    console.error(`❌ Failed to export invoice to LEDES:`, error.message);
    return {
      success: false,
      error: error.message
    };
  }
}
