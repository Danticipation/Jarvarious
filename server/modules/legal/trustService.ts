/**
 * LegalBot Trust Accounting Service
 * YoBot Command Center - Legal Practice Management
 *
 * Handles trust transactions and IOLTA compliance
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
  LegalTrustTransactionFields,
  CreateTrustTransactionRequest,
  ServiceResponse,
  AirtableRecord,
  TrustTransactionType
} from './types';

// ============================================================================
// CREATE TRANSACTIONS
// ============================================================================

/**
 * Create a trust deposit
 */
export async function createTrustDeposit(
  request: CreateTrustTransactionRequest
): Promise<ServiceResponse<AirtableRecord<LegalTrustTransactionFields>>> {
  try {
    if (request.type !== TrustTransactionType.DEPOSIT) {
      return {
        success: false,
        error: 'Use createTrustDeposit only for deposits'
      };
    }

    // Get current balance
    const currentBalance = await getClientTrustBalance(request.clientId);
    const newBalance = (currentBalance.data?.balance || 0) + request.amount;

    // Build fields object
    const fields: Partial<LegalTrustTransactionFields> = {
      '🔗 Client': [request.clientId],
      '🔗 Matter': request.matterId ? [request.matterId] : undefined,
      '📅 Date': request.date,
      '📊 Type': TrustTransactionType.DEPOSIT,
      '💵 Amount': request.amount,
      '💰 Balance After': newBalance,
      '📋 Description': request.description,
      '👤 Authorized By': request.authorizedById ? [request.authorizedById] : undefined
    };

    const record = await createRecord<LegalTrustTransactionFields>(
      LEGAL_TABLES.TRUST_TRANSACTIONS,
      fields
    );

    console.log(`✅ Trust deposit: $${request.amount} for client ${request.clientId}. New balance: $${newBalance}`);

    return {
      success: true,
      data: record
    };
  } catch (error: any) {
    console.error('❌ Failed to create trust deposit:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Create a trust withdrawal
 */
export async function createTrustWithdrawal(
  request: CreateTrustTransactionRequest
): Promise<ServiceResponse<AirtableRecord<LegalTrustTransactionFields>>> {
  try {
    if (request.type !== TrustTransactionType.WITHDRAWAL) {
      return {
        success: false,
        error: 'Use createTrustWithdrawal only for withdrawals'
      };
    }

    // Get current balance and validate sufficient funds
    const currentBalance = await getClientTrustBalance(request.clientId);
    const balance = currentBalance.data?.balance || 0;

    if (balance < request.amount) {
      return {
        success: false,
        error: `Insufficient trust balance. Current: $${balance}, Requested: $${request.amount}`
      };
    }

    const newBalance = balance - request.amount;

    // Require authorization for withdrawals
    if (!request.authorizedById) {
      return {
        success: false,
        error: 'Trust withdrawals require authorization (authorizedById)'
      };
    }

    // Build fields object
    const fields: Partial<LegalTrustTransactionFields> = {
      '🔗 Client': [request.clientId],
      '🔗 Matter': request.matterId ? [request.matterId] : undefined,
      '📅 Date': request.date,
      '📊 Type': TrustTransactionType.WITHDRAWAL,
      '💵 Amount': request.amount,
      '💰 Balance After': newBalance,
      '📋 Description': request.description,
      '👤 Authorized By': [request.authorizedById]
    };

    const record = await createRecord<LegalTrustTransactionFields>(
      LEGAL_TABLES.TRUST_TRANSACTIONS,
      fields
    );

    console.log(`✅ Trust withdrawal: $${request.amount} for client ${request.clientId}. New balance: $${newBalance}`);

    return {
      success: true,
      data: record
    };
  } catch (error: any) {
    console.error('❌ Failed to create trust withdrawal:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// ============================================================================
// READ OPERATIONS
// ============================================================================

/**
 * Get client trust balance
 */
export async function getClientTrustBalance(
  clientId: string
): Promise<ServiceResponse<{
  balance: number;
  lastTransaction?: AirtableRecord<LegalTrustTransactionFields>;
}>> {
  try {
    // Get latest transaction for this client
    const result = await fetchRecords<LegalTrustTransactionFields>(
      LEGAL_TABLES.TRUST_TRANSACTIONS,
      {
        filterByFormula: `FIND("${clientId}", ARRAYJOIN({🔗 Client}))`,
        sort: [{ field: '📅 Date', direction: 'desc' }],
        maxRecords: 1
      }
    );

    if (result.records.length === 0) {
      return {
        success: true,
        data: { balance: 0 }
      };
    }

    const lastTransaction = result.records[0];
    const balance = lastTransaction.fields['💰 Balance After'] || 0;

    return {
      success: true,
      data: {
        balance,
        lastTransaction
      }
    };
  } catch (error: any) {
    console.error(`❌ Failed to get trust balance for client ${clientId}:`, error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Get trust transaction history
 */
export async function getTrustTransactionHistory(
  clientId: string,
  matterId?: string,
  fromDate?: string,
  toDate?: string
): Promise<ServiceResponse<AirtableRecord<LegalTrustTransactionFields>[]>> {
  try {
    let filterParts = [`FIND("${clientId}", ARRAYJOIN({🔗 Client}))`];

    if (matterId) {
      filterParts.push(`FIND("${matterId}", ARRAYJOIN({🔗 Matter}))`);
    }

    if (fromDate) {
      filterParts.push(`{📅 Date} >= '${fromDate}'`);
    }

    if (toDate) {
      filterParts.push(`{📅 Date} <= '${toDate}'`);
    }

    const filterFormula = filterParts.length === 1
      ? filterParts[0]
      : `AND(${filterParts.join(', ')})`;

    const result = await fetchRecords<LegalTrustTransactionFields>(
      LEGAL_TABLES.TRUST_TRANSACTIONS,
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
    console.error(`❌ Failed to get trust transaction history for client ${clientId}:`, error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// ============================================================================
// TRUST TO OPERATING TRANSFER
// ============================================================================

/**
 * Transfer funds from trust to operating account
 * This creates a trust withdrawal and a payment record
 */
export async function transferFromTrustToOperating(
  clientId: string,
  amount: number,
  invoiceId: string,
  description: string,
  authorizedById: string
): Promise<ServiceResponse<{
  trustTransaction: AirtableRecord<LegalTrustTransactionFields>;
  message: string;
}>> {
  try {
    // Create trust withdrawal
    const withdrawalResult = await createTrustWithdrawal({
      clientId,
      date: new Date().toISOString().split('T')[0],
      type: TrustTransactionType.WITHDRAWAL,
      amount,
      description: `${description} (Inv: ${invoiceId})`,
      authorizedById
    });

    if (!withdrawalResult.success) {
      return {
        success: false,
        error: withdrawalResult.error
      };
    }

    // NOTE: Payment record creation handled by billingService.recordPayment
    // This function focuses on the trust accounting side

    console.log(`✅ Transferred $${amount} from trust to operating for client ${clientId}`);

    return {
      success: true,
      data: {
        trustTransaction: withdrawalResult.data!,
        message: `Successfully transferred $${amount} from trust account. Use billingService.recordPayment() to record payment against invoice.`
      }
    };
  } catch (error: any) {
    console.error('❌ Failed to transfer from trust to operating:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// ============================================================================
// VALIDATION
// ============================================================================

/**
 * Validate client has sufficient trust balance
 */
export async function validateTrustBalance(
  clientId: string,
  amount: number
): Promise<ServiceResponse<{ sufficient: boolean; currentBalance: number; shortfall?: number }>> {
  try {
    const balanceResult = await getClientTrustBalance(clientId);

    if (!balanceResult.success) {
      return {
        success: false,
        error: balanceResult.error
      };
    }

    const currentBalance = balanceResult.data!.balance;
    const sufficient = currentBalance >= amount;
    const shortfall = sufficient ? undefined : amount - currentBalance;

    return {
      success: true,
      data: {
        sufficient,
        currentBalance,
        shortfall
      }
    };
  } catch (error: any) {
    console.error('❌ Failed to validate trust balance:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

// ============================================================================
// REPORTING
// ============================================================================

/**
 * Generate trust report for a client
 */
export async function generateTrustReport(
  clientId: string,
  fromDate: string,
  toDate: string
): Promise<ServiceResponse<{
  openingBalance: number;
  deposits: number;
  withdrawals: number;
  closingBalance: number;
  transactions: AirtableRecord<LegalTrustTransactionFields>[];
}>> {
  try {
    // Get opening balance (balance before fromDate)
    const beforeResult = await fetchRecords<LegalTrustTransactionFields>(
      LEGAL_TABLES.TRUST_TRANSACTIONS,
      {
        filterByFormula: `AND(FIND("${clientId}", ARRAYJOIN({🔗 Client})), {📅 Date} < '${fromDate}')`,
        sort: [{ field: '📅 Date', direction: 'desc' }],
        maxRecords: 1
      }
    );

    const openingBalance = beforeResult.records[0]?.fields['💰 Balance After'] || 0;

    // Get transactions in date range
    const transactionsResult = await getTrustTransactionHistory(
      clientId,
      undefined,
      fromDate,
      toDate
    );

    if (!transactionsResult.success) {
      return {
        success: false,
        error: transactionsResult.error
      };
    }

    const transactions = transactionsResult.data!;

    // Calculate deposits and withdrawals
    let deposits = 0;
    let withdrawals = 0;

    transactions.forEach(t => {
      const type = t.fields['📊 Type'];
      const amount = t.fields['💵 Amount'] || 0;

      if (type === TrustTransactionType.DEPOSIT) {
        deposits += amount;
      } else if (type === TrustTransactionType.WITHDRAWAL) {
        withdrawals += amount;
      }
    });

    const closingBalance = openingBalance + deposits - withdrawals;

    console.log(`✅ Generated trust report for client ${clientId}: Opening: $${openingBalance}, Deposits: $${deposits}, Withdrawals: $${withdrawals}, Closing: $${closingBalance}`);

    return {
      success: true,
      data: {
        openingBalance,
        deposits,
        withdrawals,
        closingBalance,
        transactions
      }
    };
  } catch (error: any) {
    console.error('❌ Failed to generate trust report:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}

/**
 * Three-way reconciliation for IOLTA compliance
 * Compares: Bank Balance vs. Client Balances vs. Airtable Balance
 *
 * NOTE: This is a framework - actual bank integration required
 */
export async function threeWayReconciliation(
  month: string,
  year: number
): Promise<ServiceResponse<{
  bankBalance: number;
  clientBalances: number;
  airtableBalance: number;
  reconciled: boolean;
  discrepancy?: number;
}>> {
  try {
    // TODO: Integrate with actual bank API to get trust account balance
    // For now, this is a placeholder showing the structure

    // Calculate sum of all client balances
    const allClients = await fetchRecords(
      LEGAL_TABLES.CLIENTS,
      {}
    );

    let clientBalances = 0;
    for (const client of allClients.records) {
      const balanceResult = await getClientTrustBalance(client.id);
      if (balanceResult.success) {
        clientBalances += balanceResult.data!.balance;
      }
    }

    // Get last transaction to determine Airtable total
    const lastTransaction = await fetchRecords<LegalTrustTransactionFields>(
      LEGAL_TABLES.TRUST_TRANSACTIONS,
      {
        sort: [{ field: '📅 Date', direction: 'desc' }],
        maxRecords: 1
      }
    );

    const airtableBalance = lastTransaction.records[0]?.fields['💰 Balance After'] || 0;

    // Placeholder bank balance - would come from bank API
    const bankBalance = 0; // TODO: Fetch from bank API

    const reconciled = (bankBalance === clientBalances) && (clientBalances === airtableBalance);
    const discrepancy = reconciled ? undefined : Math.abs(bankBalance - clientBalances);

    if (!reconciled) {
      console.warn(`⚠️ Trust reconciliation mismatch: Bank: $${bankBalance}, Clients: $${clientBalances}, Airtable: $${airtableBalance}`);
    } else {
      console.log(`✅ Trust account reconciled: $${bankBalance}`);
    }

    return {
      success: true,
      data: {
        bankBalance,
        clientBalances,
        airtableBalance,
        reconciled,
        discrepancy
      }
    };
  } catch (error: any) {
    console.error('❌ Failed to perform three-way reconciliation:', error.message);
    return {
      success: false,
      error: error.message
    };
  }
}
