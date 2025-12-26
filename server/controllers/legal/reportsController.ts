/**
 * Reports Controller
 * Handles analytics and report generation
 */

import type { Request, Response } from 'express';
import { db } from '../../db.js';
import type { AuthenticatedRequest } from '../../middleware/authMiddleware.js';

// ============================================================================
// FINANCIAL REPORT
// ============================================================================

export async function getFinancialReport(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const { startDate, endDate, matterId } = req.query;

    // Revenue
    const revenueResult = await db.query(
      `SELECT
        SUM(amount_paid) as total_revenue,
        COUNT(*) as invoices_paid
       FROM invoices
       WHERE firm_id = $1
       AND status = 'paid'
       ${startDate ? 'AND paid_date >= $2' : ''}
       ${endDate ? 'AND paid_date <= $3' : ''}
       ${matterId ? 'AND matter_id = $4' : ''}`,
      [firmId, startDate, endDate, matterId].filter(Boolean)
    );

    // Accounts Receivable
    const arResult = await db.query(
      `SELECT
        SUM(total_amount - amount_paid) as outstanding_balance,
        COUNT(*) as invoices_outstanding
       FROM invoices
       WHERE firm_id = $1
       AND status IN ('sent', 'partially_paid')`,
      [firmId]
    );

    // Time Entries Value
    const timeValueResult = await db.query(
      `SELECT
        SUM(te.duration_minutes * te.hourly_rate / 60) as total_time_value,
        SUM(CASE WHEN te.is_billable THEN te.duration_minutes * te.hourly_rate / 60 ELSE 0 END) as billable_value,
        SUM(CASE WHEN te.is_billed THEN te.duration_minutes * te.hourly_rate / 60 ELSE 0 END) as billed_value
       FROM time_entries te
       JOIN matters m ON te.matter_id = m.id
       WHERE m.firm_id = $1
       ${startDate ? 'AND te.entry_date >= $2' : ''}
       ${endDate ? 'AND te.entry_date <= $3' : ''}`,
      [firmId, startDate, endDate].filter(Boolean)
    );

    // Trust Account Balances
    const trustResult = await db.query(
      `SELECT SUM(current_balance) as total_trust_balance
       FROM trust_accounts
       WHERE firm_id = $1`,
      [firmId]
    );

    res.json({
      success: true,
      data: {
        revenue: revenueResult.rows[0],
        accountsReceivable: arResult.rows[0],
        timeValue: timeValueResult.rows[0],
        trustAccounts: trustResult.rows[0],
        reportPeriod: {
          startDate: startDate || 'All time',
          endDate: endDate || new Date().toISOString().split('T')[0],
        },
      },
    });
  } catch (error) {
    console.error('Get financial report error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate financial report',
    });
  }
}

// ============================================================================
// PRODUCTIVITY REPORT
// ============================================================================

export async function getProductivityReport(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const { startDate, endDate, userId } = req.query;

    // Time entries by user
    const userTimeResult = await db.query(
      `SELECT
        u.id,
        u.first_name,
        u.last_name,
        COUNT(te.id) as entry_count,
        SUM(te.duration_minutes) as total_minutes,
        SUM(CASE WHEN te.is_billable THEN te.duration_minutes ELSE 0 END) as billable_minutes,
        SUM(te.duration_minutes * te.hourly_rate / 60) as total_value
       FROM users u
       LEFT JOIN time_entries te ON u.id = te.user_id
         ${startDate ? 'AND te.entry_date >= $2' : ''}
         ${endDate ? 'AND te.entry_date <= $3' : ''}
       WHERE u.firm_id = $1
       ${userId ? 'AND u.id = $4' : ''}
       GROUP BY u.id, u.first_name, u.last_name
       ORDER BY total_value DESC`,
      [firmId, startDate, endDate, userId].filter(Boolean)
    );

    // Utilization rates (billable vs non-billable)
    const utilizationResult = await db.query(
      `SELECT
        SUM(te.duration_minutes) as total_minutes,
        SUM(CASE WHEN te.is_billable THEN te.duration_minutes ELSE 0 END) as billable_minutes,
        ROUND(
          (SUM(CASE WHEN te.is_billable THEN te.duration_minutes ELSE 0 END)::numeric /
           NULLIF(SUM(te.duration_minutes), 0) * 100),
          2
        ) as utilization_rate
       FROM time_entries te
       JOIN matters m ON te.matter_id = m.id
       WHERE m.firm_id = $1
       ${startDate ? 'AND te.entry_date >= $2' : ''}
       ${endDate ? 'AND te.entry_date <= $3' : ''}`,
      [firmId, startDate, endDate].filter(Boolean)
    );

    // Average hourly rate
    const rateResult = await db.query(
      `SELECT
        AVG(hourly_rate) as avg_hourly_rate,
        MIN(hourly_rate) as min_hourly_rate,
        MAX(hourly_rate) as max_hourly_rate
       FROM time_entries te
       JOIN matters m ON te.matter_id = m.id
       WHERE m.firm_id = $1
       ${startDate ? 'AND te.entry_date >= $2' : ''}
       ${endDate ? 'AND te.entry_date <= $3' : ''}`,
      [firmId, startDate, endDate].filter(Boolean)
    );

    res.json({
      success: true,
      data: {
        userProductivity: userTimeResult.rows,
        utilization: utilizationResult.rows[0],
        rates: rateResult.rows[0],
        reportPeriod: {
          startDate: startDate || 'All time',
          endDate: endDate || new Date().toISOString().split('T')[0],
        },
      },
    });
  } catch (error) {
    console.error('Get productivity report error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate productivity report',
    });
  }
}

// ============================================================================
// AR AGING REPORT
// ============================================================================

export async function getARAgingReport(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;

    const result = await db.query(
      `SELECT
        i.id,
        i.invoice_number,
        i.invoice_date,
        i.due_date,
        i.total_amount,
        i.amount_paid,
        (i.total_amount - i.amount_paid) as balance,
        CURRENT_DATE - i.due_date as days_overdue,
        c.first_name as client_first_name,
        c.last_name as client_last_name,
        c.company_name as client_company_name,
        m.matter_name,
        m.matter_number,
        CASE
          WHEN CURRENT_DATE <= i.due_date THEN 'current'
          WHEN CURRENT_DATE - i.due_date <= 30 THEN '1-30'
          WHEN CURRENT_DATE - i.due_date <= 60 THEN '31-60'
          WHEN CURRENT_DATE - i.due_date <= 90 THEN '61-90'
          ELSE '90+'
        END as aging_bucket
       FROM invoices i
       JOIN clients c ON i.client_id = c.id
       LEFT JOIN matters m ON i.matter_id = m.id
       WHERE i.firm_id = $1
       AND i.status IN ('sent', 'partially_paid')
       AND (i.total_amount - i.amount_paid) > 0
       ORDER BY i.due_date ASC`,
      [firmId]
    );

    // Calculate aging summary
    const summary = {
      current: 0,
      '1-30': 0,
      '31-60': 0,
      '61-90': 0,
      '90+': 0,
      total: 0,
    };

    result.rows.forEach((row) => {
      const balance = parseFloat(row.balance);
      summary[row.aging_bucket as keyof typeof summary] += balance;
      summary.total += balance;
    });

    res.json({
      success: true,
      data: {
        invoices: result.rows,
        summary,
      },
    });
  } catch (error) {
    console.error('Get AR aging report error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate AR aging report',
    });
  }
}

// ============================================================================
// TIME SUMMARY REPORT
// ============================================================================

export async function getTimeSummaryReport(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const { startDate, endDate, groupBy = 'matter' } = req.query;

    let groupByField: string;
    let selectFields: string;
    let joinClause: string;

    if (groupBy === 'matter') {
      groupByField = 'm.id, m.matter_name, m.matter_number';
      selectFields = 'm.matter_name, m.matter_number';
      joinClause = 'JOIN matters m ON te.matter_id = m.id';
    } else if (groupBy === 'user') {
      groupByField = 'u.id, u.first_name, u.last_name';
      selectFields = 'u.first_name, u.last_name';
      joinClause = 'JOIN users u ON te.user_id = u.id JOIN matters m ON te.matter_id = m.id';
    } else if (groupBy === 'client') {
      groupByField = 'c.id, c.first_name, c.last_name, c.company_name';
      selectFields = 'c.first_name as client_first_name, c.last_name as client_last_name, c.company_name as client_company_name';
      joinClause = `
        JOIN matters m ON te.matter_id = m.id
        JOIN matter_clients mc ON m.id = mc.matter_id AND mc.is_primary = true
        JOIN clients c ON mc.client_id = c.id
      `;
    } else {
      groupByField = 'm.id, m.matter_name, m.matter_number';
      selectFields = 'm.matter_name, m.matter_number';
      joinClause = 'JOIN matters m ON te.matter_id = m.id';
    }

    const result = await db.query(
      `SELECT
        ${selectFields},
        COUNT(te.id) as entry_count,
        SUM(te.duration_minutes) as total_minutes,
        SUM(CASE WHEN te.is_billable THEN te.duration_minutes ELSE 0 END) as billable_minutes,
        SUM(CASE WHEN te.is_billed THEN te.duration_minutes ELSE 0 END) as billed_minutes,
        SUM(te.duration_minutes * te.hourly_rate / 60) as total_value,
        SUM(CASE WHEN te.is_billable THEN te.duration_minutes * te.hourly_rate / 60 ELSE 0 END) as billable_value,
        SUM(CASE WHEN te.is_billed THEN te.duration_minutes * te.hourly_rate / 60 ELSE 0 END) as billed_value
       FROM time_entries te
       ${joinClause}
       WHERE m.firm_id = $1
       ${startDate ? 'AND te.entry_date >= $2' : ''}
       ${endDate ? 'AND te.entry_date <= $3' : ''}
       GROUP BY ${groupByField}
       ORDER BY total_value DESC`,
      [firmId, startDate, endDate].filter(Boolean)
    );

    res.json({
      success: true,
      data: {
        summary: result.rows,
        groupBy,
        reportPeriod: {
          startDate: startDate || 'All time',
          endDate: endDate || new Date().toISOString().split('T')[0],
        },
      },
    });
  } catch (error) {
    console.error('Get time summary report error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate time summary report',
    });
  }
}

// ============================================================================
// MATTER PROFITABILITY REPORT
// ============================================================================

export async function getMatterProfitabilityReport(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const { matterId } = req.query;

    const result = await db.query(
      `SELECT
        m.id,
        m.matter_name,
        m.matter_number,
        m.billing_type,
        m.status,
        m.opened_date,
        m.closed_date,
        -- Time value
        COALESCE(SUM(te.duration_minutes * te.hourly_rate / 60), 0) as total_time_value,
        COALESCE(SUM(CASE WHEN te.is_billable THEN te.duration_minutes * te.hourly_rate / 60 ELSE 0 END), 0) as billable_time_value,
        -- Revenue
        COALESCE(SUM(i.amount_paid), 0) as revenue,
        COALESCE(SUM(i.total_amount - i.amount_paid), 0) as outstanding,
        -- Profitability
        COALESCE(SUM(i.amount_paid), 0) - COALESCE(SUM(te.duration_minutes * te.hourly_rate / 60), 0) as profit,
        CASE
          WHEN COALESCE(SUM(te.duration_minutes * te.hourly_rate / 60), 0) > 0
          THEN ROUND((COALESCE(SUM(i.amount_paid), 0) - COALESCE(SUM(te.duration_minutes * te.hourly_rate / 60), 0)) / COALESCE(SUM(te.duration_minutes * te.hourly_rate / 60), 1) * 100, 2)
          ELSE 0
        END as profit_margin,
        -- Realization rate (revenue / billable time value)
        CASE
          WHEN COALESCE(SUM(CASE WHEN te.is_billable THEN te.duration_minutes * te.hourly_rate / 60 ELSE 0 END), 0) > 0
          THEN ROUND(COALESCE(SUM(i.amount_paid), 0) / COALESCE(SUM(CASE WHEN te.is_billable THEN te.duration_minutes * te.hourly_rate / 60 ELSE 0 END), 1) * 100, 2)
          ELSE 0
        END as realization_rate
       FROM matters m
       LEFT JOIN time_entries te ON m.id = te.matter_id
       LEFT JOIN invoices i ON m.id = i.matter_id
       WHERE m.firm_id = $1
       ${matterId ? 'AND m.id = $2' : ''}
       GROUP BY m.id, m.matter_name, m.matter_number, m.billing_type, m.status, m.opened_date, m.closed_date
       ORDER BY revenue DESC`,
      [firmId, matterId].filter(Boolean)
    );

    res.json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error('Get matter profitability report error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate matter profitability report',
    });
  }
}

// ============================================================================
// GENERATE CUSTOM REPORT
// ============================================================================

export async function generateCustomReport(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const { reportType, startDate, endDate, filters } = req.body;

    // TODO: Implement custom report builder
    // This would allow users to create custom queries and visualizations

    res.json({
      success: true,
      message: 'Custom report generation endpoint (implementation pending)',
    });
  } catch (error) {
    console.error('Generate custom report error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate custom report',
    });
  }
}

// ============================================================================
// EXPORT REPORT
// ============================================================================

export async function exportReport(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const { reportType, format, data } = req.body;

    // TODO: Implement report export to PDF, Excel, CSV
    // This would involve:
    // 1. Taking report data
    // 2. Formatting it for the requested export format
    // 3. Generating file
    // 4. Returning download URL or file stream

    res.json({
      success: true,
      message: 'Report export endpoint (implementation pending)',
    });
  } catch (error) {
    console.error('Export report error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to export report',
    });
  }
}
