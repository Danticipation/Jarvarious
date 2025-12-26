/**
 * Trust Accounting Controller
 * Handles IOLTA-compliant trust account operations
 */

import type { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../../db.js';
import type { AuthenticatedRequest } from '../../middleware/authMiddleware.js';

// ============================================================================
// GET TRUST ACCOUNTS
// ============================================================================

export async function getTrustAccounts(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;

    const result = await db.query(
      `SELECT
        ta.*,
        (
          SELECT COALESCE(SUM(
            CASE
              WHEN transaction_type IN ('deposit', 'interest') THEN amount
              WHEN transaction_type IN ('withdrawal', 'transfer_to_operating') THEN -amount
              ELSE 0
            END
          ), 0)
          FROM trust_transactions tt
          WHERE tt.trust_account_id = ta.id
        ) as calculated_balance
       FROM trust_accounts ta
       WHERE ta.firm_id = $1
       ORDER BY ta.account_name ASC`,
      [firmId]
    );

    res.json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error('Get trust accounts error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch trust accounts',
    });
  }
}

// ============================================================================
// GET TRUST ACCOUNT BY ID
// ============================================================================

export async function getTrustAccountById(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const { id } = req.params;

    const result = await db.query(
      `SELECT
        ta.*,
        (
          SELECT COALESCE(SUM(
            CASE
              WHEN transaction_type IN ('deposit', 'interest') THEN amount
              WHEN transaction_type IN ('withdrawal', 'transfer_to_operating') THEN -amount
              ELSE 0
            END
          ), 0)
          FROM trust_transactions tt
          WHERE tt.trust_account_id = ta.id
        ) as calculated_balance
       FROM trust_accounts ta
       WHERE ta.id = $1 AND ta.firm_id = $2`,
      [id, firmId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Trust account not found',
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Get trust account error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch trust account',
    });
  }
}

// ============================================================================
// GET TRANSACTIONS
// ============================================================================

export async function getTransactions(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const { id } = req.params;
    const {
      page = 1,
      limit = 50,
      startDate,
      endDate,
      transactionType,
      clientId,
    } = req.query;

    const offset = (Number(page) - 1) * Number(limit);

    // Verify trust account belongs to firm
    const accountCheck = await db.query(
      'SELECT id FROM trust_accounts WHERE id = $1 AND firm_id = $2',
      [id, firmId]
    );

    if (accountCheck.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Trust account not found',
      });
    }

    // Build query
    let whereConditions = ['tt.trust_account_id = $1'];
    const queryParams: any[] = [id];
    let paramCount = 1;

    if (startDate) {
      paramCount++;
      whereConditions.push(`tt.transaction_date >= $${paramCount}`);
      queryParams.push(startDate);
    }

    if (endDate) {
      paramCount++;
      whereConditions.push(`tt.transaction_date <= $${paramCount}`);
      queryParams.push(endDate);
    }

    if (transactionType) {
      paramCount++;
      whereConditions.push(`tt.transaction_type = $${paramCount}`);
      queryParams.push(transactionType);
    }

    if (clientId) {
      paramCount++;
      whereConditions.push(`tt.client_id = $${paramCount}`);
      queryParams.push(clientId);
    }

    const whereClause = whereConditions.join(' AND ');

    // Get total count
    const countResult = await db.query(
      `SELECT COUNT(*) as total FROM trust_transactions tt WHERE ${whereClause}`,
      queryParams
    );
    const total = parseInt(countResult.rows[0].total);

    // Get transactions
    queryParams.push(Number(limit), offset);
    const result = await db.query(
      `SELECT
        tt.*,
        c.first_name as client_first_name,
        c.last_name as client_last_name,
        c.company_name as client_company_name,
        m.matter_name,
        m.matter_number,
        u.first_name as created_by_first_name,
        u.last_name as created_by_last_name
       FROM trust_transactions tt
       JOIN clients c ON tt.client_id = c.id
       LEFT JOIN matters m ON tt.matter_id = m.id
       LEFT JOIN users u ON tt.created_by = u.id
       WHERE ${whereClause}
       ORDER BY tt.transaction_date DESC, tt.created_at DESC
       LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`,
      queryParams
    );

    res.json({
      success: true,
      data: {
        transactions: result.rows,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          totalPages: Math.ceil(total / Number(limit)),
        },
      },
    });
  } catch (error) {
    console.error('Get transactions error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch transactions',
    });
  }
}

// ============================================================================
// CREATE TRANSACTION
// ============================================================================

export async function createTransaction(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId, id: userId } = req.user!;
    const transactionData = req.body;

    // Verify trust account belongs to firm
    const accountResult = await db.query(
      'SELECT id, current_balance FROM trust_accounts WHERE id = $1 AND firm_id = $2',
      [transactionData.trustAccountId, firmId]
    );

    if (accountResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Trust account not found',
      });
    }

    // Verify client belongs to firm
    const clientResult = await db.query(
      'SELECT id FROM clients WHERE id = $1 AND firm_id = $2',
      [transactionData.clientId, firmId]
    );

    if (clientResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Client not found',
      });
    }

    // Check if withdrawal would result in negative balance
    const currentBalance = parseFloat(accountResult.rows[0].current_balance);
    if (['withdrawal', 'transfer_to_operating'].includes(transactionData.transactionType)) {
      if (currentBalance < transactionData.amount) {
        return res.status(400).json({
          success: false,
          error: 'Insufficient trust account balance',
        });
      }
    }

    const transactionId = uuidv4();

    await db.query('BEGIN');

    try {
      // Create transaction (immutable record)
      const result = await db.query(
        `INSERT INTO trust_transactions (
          id, trust_account_id, client_id, matter_id,
          transaction_date, transaction_type, amount,
          description, reference_number,
          invoice_id, payment_id,
          created_by, created_at
        ) VALUES (
          $1, $2, $3, $4,
          $5, $6, $7,
          $8, $9,
          $10, $11,
          $12, NOW()
        ) RETURNING *`,
        [
          transactionId, transactionData.trustAccountId, transactionData.clientId,
          transactionData.matterId,
          transactionData.transactionDate, transactionData.transactionType,
          transactionData.amount,
          transactionData.description, transactionData.referenceNumber,
          transactionData.invoiceId, transactionData.paymentId,
          userId,
        ]
      );

      // Update trust account balance
      let balanceChange = 0;
      if (['deposit', 'interest'].includes(transactionData.transactionType)) {
        balanceChange = transactionData.amount;
      } else if (['withdrawal', 'transfer_to_operating'].includes(transactionData.transactionType)) {
        balanceChange = -transactionData.amount;
      }

      await db.query(
        `UPDATE trust_accounts
         SET current_balance = current_balance + $1, updated_at = NOW()
         WHERE id = $2`,
        [balanceChange, transactionData.trustAccountId]
      );

      // Create audit log entry
      await db.query(
        `INSERT INTO audit_logs (
          id, firm_id, user_id, entity_type, entity_id, action,
          changes, ip_address, created_at
        ) VALUES (
          $1, $2, $3, 'trust_transaction', $4, 'create',
          $5, $6, NOW()
        )`,
        [
          uuidv4(), firmId, userId, transactionId,
          JSON.stringify(result.rows[0]),
          req.ip || 'unknown',
        ]
      );

      await db.query('COMMIT');

      res.status(201).json({
        success: true,
        data: result.rows[0],
        message: 'Trust transaction recorded successfully',
      });
    } catch (error) {
      await db.query('ROLLBACK');
      throw error;
    }
  } catch (error) {
    console.error('Create transaction error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create transaction',
    });
  }
}

// ============================================================================
// GET RECONCILIATION STATUS
// ============================================================================

export async function getReconciliationStatus(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;

    const result = await db.query(
      `SELECT
        ta.id,
        ta.account_name,
        ta.current_balance as book_balance,
        ta.last_reconciled_date,
        ta.last_reconciled_balance
       FROM trust_accounts ta
       WHERE ta.firm_id = $1`,
      [firmId]
    );

    res.json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error('Get reconciliation status error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch reconciliation status',
    });
  }
}

// ============================================================================
// PERFORM THREE-WAY RECONCILIATION
// ============================================================================

export async function performThreeWayReconciliation(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const { trustAccountId, bankStatementBalance, reconciliationDate } = req.body;

    // Get trust account
    const accountResult = await db.query(
      'SELECT * FROM trust_accounts WHERE id = $1 AND firm_id = $2',
      [trustAccountId, firmId]
    );

    if (accountResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Trust account not found',
      });
    }

    // Calculate book balance
    const bookBalance = parseFloat(accountResult.rows[0].current_balance);

    // Calculate client ledger balance (sum of all client balances)
    const clientLedgerResult = await db.query(
      `SELECT
        client_id,
        COALESCE(SUM(
          CASE
            WHEN transaction_type IN ('deposit', 'interest') THEN amount
            WHEN transaction_type IN ('withdrawal', 'transfer_to_operating') THEN -amount
            ELSE 0
          END
        ), 0) as client_balance
       FROM trust_transactions
       WHERE trust_account_id = $1 AND transaction_date <= $2
       GROUP BY client_id`,
      [trustAccountId, reconciliationDate || new Date().toISOString().split('T')[0]]
    );

    const clientLedgerBalance = clientLedgerResult.rows.reduce(
      (sum, row) => sum + parseFloat(row.client_balance),
      0
    );

    // Three-way reconciliation check
    const bookMatchesBank = Math.abs(bookBalance - bankStatementBalance) < 0.01;
    const bookMatchesClient = Math.abs(bookBalance - clientLedgerBalance) < 0.01;
    const bankMatchesClient = Math.abs(bankStatementBalance - clientLedgerBalance) < 0.01;

    const isReconciled = bookMatchesBank && bookMatchesClient && bankMatchesClient;

    // Update last reconciled date if successful
    if (isReconciled) {
      await db.query(
        `UPDATE trust_accounts
         SET
           last_reconciled_date = $1,
           last_reconciled_balance = $2,
           updated_at = NOW()
         WHERE id = $3`,
        [reconciliationDate || new Date().toISOString().split('T')[0], bankStatementBalance, trustAccountId]
      );
    }

    res.json({
      success: true,
      data: {
        isReconciled,
        bookBalance,
        bankStatementBalance,
        clientLedgerBalance,
        discrepancies: {
          bookVsBank: bookBalance - bankStatementBalance,
          bookVsClient: bookBalance - clientLedgerBalance,
          bankVsClient: bankStatementBalance - clientLedgerBalance,
        },
        clientBalances: clientLedgerResult.rows,
      },
      message: isReconciled
        ? 'Three-way reconciliation successful'
        : 'Discrepancies found in reconciliation',
    });
  } catch (error) {
    console.error('Three-way reconciliation error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to perform reconciliation',
    });
  }
}

// ============================================================================
// GENERATE IOLTA REPORT
// ============================================================================

export async function generateIOLTAReport(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const { startDate, endDate, trustAccountId } = req.query;

    let whereConditions = ['ta.firm_id = $1'];
    const queryParams: any[] = [firmId];
    let paramCount = 1;

    if (trustAccountId) {
      paramCount++;
      whereConditions.push(`ta.id = $${paramCount}`);
      queryParams.push(trustAccountId);
    }

    // Get trust account summaries
    const accountsResult = await db.query(
      `SELECT
        ta.*,
        (
          SELECT COUNT(DISTINCT client_id)
          FROM trust_transactions tt
          WHERE tt.trust_account_id = ta.id
        ) as client_count
       FROM trust_accounts ta
       WHERE ${whereConditions.join(' AND ')}`,
      queryParams
    );

    // Get transaction summaries
    const transactionsResult = await db.query(
      `SELECT
        transaction_type,
        COUNT(*) as transaction_count,
        SUM(amount) as total_amount
       FROM trust_transactions tt
       JOIN trust_accounts ta ON tt.trust_account_id = ta.id
       WHERE ta.firm_id = $1
       ${startDate ? `AND tt.transaction_date >= $2` : ''}
       ${endDate ? `AND tt.transaction_date <= $3` : ''}
       GROUP BY transaction_type`,
      [firmId, startDate, endDate].filter(Boolean)
    );

    // Get interest earned
    const interestResult = await db.query(
      `SELECT
        COALESCE(SUM(amount), 0) as total_interest
       FROM trust_transactions tt
       JOIN trust_accounts ta ON tt.trust_account_id = ta.id
       WHERE ta.firm_id = $1
       AND tt.transaction_type = 'interest'
       ${startDate ? `AND tt.transaction_date >= $2` : ''}
       ${endDate ? `AND tt.transaction_date <= $3` : ''}`,
      [firmId, startDate, endDate].filter(Boolean)
    );

    res.json({
      success: true,
      data: {
        accounts: accountsResult.rows,
        transactionSummary: transactionsResult.rows,
        totalInterest: interestResult.rows[0].total_interest,
        reportPeriod: {
          startDate: startDate || 'Beginning',
          endDate: endDate || new Date().toISOString().split('T')[0],
        },
      },
    });
  } catch (error) {
    console.error('Generate IOLTA report error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate IOLTA report',
    });
  }
}

// ============================================================================
// GET AUDIT LOG
// ============================================================================

export async function getAuditLog(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const {
      page = 1,
      limit = 50,
      startDate,
      endDate,
      userId,
      entityType,
    } = req.query;

    const offset = (Number(page) - 1) * Number(limit);

    let whereConditions = ['al.firm_id = $1'];
    const queryParams: any[] = [firmId];
    let paramCount = 1;

    if (startDate) {
      paramCount++;
      whereConditions.push(`al.created_at >= $${paramCount}`);
      queryParams.push(startDate);
    }

    if (endDate) {
      paramCount++;
      whereConditions.push(`al.created_at <= $${paramCount}`);
      queryParams.push(endDate);
    }

    if (userId) {
      paramCount++;
      whereConditions.push(`al.user_id = $${paramCount}`);
      queryParams.push(userId);
    }

    if (entityType) {
      paramCount++;
      whereConditions.push(`al.entity_type = $${paramCount}`);
      queryParams.push(entityType);
    }

    const whereClause = whereConditions.join(' AND ');

    const result = await db.query(
      `SELECT
        al.*,
        u.first_name,
        u.last_name,
        u.email
       FROM audit_logs al
       JOIN users u ON al.user_id = u.id
       WHERE ${whereClause}
       ORDER BY al.created_at DESC
       LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`,
      [...queryParams, Number(limit), offset]
    );

    res.json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error('Get audit log error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch audit log',
    });
  }
}
