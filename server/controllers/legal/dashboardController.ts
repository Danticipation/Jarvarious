/**
 * Dashboard Controller
 * Handles dashboard statistics and activity feeds
 */

import type { Request, Response } from 'express';
import { db } from '../../db.js';
import type { AuthenticatedRequest } from '../../middleware/authMiddleware.js';

// ============================================================================
// GET DASHBOARD STATS
// ============================================================================

export async function getDashboardStats(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId, id: userId, role } = req.user!;

    // Get matters count and breakdown
    const mattersResult = await db.query(
      `SELECT
        COUNT(*) as total_matters,
        SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active_matters,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_matters,
        SUM(CASE WHEN status = 'on_hold' THEN 1 ELSE 0 END) as on_hold_matters,
        SUM(CASE WHEN status = 'closed' THEN 1 ELSE 0 END) as closed_matters
       FROM matters
       WHERE firm_id = $1
       ${role !== 'admin' ? 'AND responsible_attorney_id = $2' : ''}`,
      role !== 'admin' ? [firmId, userId] : [firmId]
    );

    // Get clients count
    const clientsResult = await db.query(
      `SELECT
        COUNT(*) as total_clients,
        SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as active_clients
       FROM clients
       WHERE firm_id = $1`,
      [firmId]
    );

    // Get financial stats
    const financialResult = await db.query(
      `SELECT
        -- Revenue (this month)
        COALESCE(SUM(CASE
          WHEN DATE_TRUNC('month', paid_date) = DATE_TRUNC('month', CURRENT_DATE)
          THEN amount_paid ELSE 0
        END), 0) as revenue_this_month,
        -- Revenue (last month)
        COALESCE(SUM(CASE
          WHEN DATE_TRUNC('month', paid_date) = DATE_TRUNC('month', CURRENT_DATE - INTERVAL '1 month')
          THEN amount_paid ELSE 0
        END), 0) as revenue_last_month,
        -- Outstanding AR
        COALESCE(SUM(CASE
          WHEN status IN ('sent', 'partially_paid')
          THEN total_amount - amount_paid ELSE 0
        END), 0) as outstanding_ar,
        -- Overdue invoices
        COALESCE(SUM(CASE
          WHEN status IN ('sent', 'partially_paid') AND due_date < CURRENT_DATE
          THEN total_amount - amount_paid ELSE 0
        END), 0) as overdue_amount
       FROM invoices
       WHERE firm_id = $1`,
      [firmId]
    );

    // Get time tracking stats
    const timeResult = await db.query(
      `SELECT
        -- Today's time
        COALESCE(SUM(CASE
          WHEN te.entry_date = CURRENT_DATE AND te.user_id = $2
          THEN te.duration_minutes ELSE 0
        END), 0) as today_minutes,
        -- This week's time
        COALESCE(SUM(CASE
          WHEN DATE_TRUNC('week', te.entry_date) = DATE_TRUNC('week', CURRENT_DATE) AND te.user_id = $2
          THEN te.duration_minutes ELSE 0
        END), 0) as week_minutes,
        -- Unbilled time value (firm-wide)
        COALESCE(SUM(CASE
          WHEN te.is_billable = true AND te.is_billed = false
          THEN te.duration_minutes * te.hourly_rate / 60 ELSE 0
        END), 0) as unbilled_value,
        -- Active timer check
        COUNT(CASE WHEN te.timer_running = true AND te.user_id = $2 THEN 1 END) > 0 as has_active_timer
       FROM time_entries te
       JOIN matters m ON te.matter_id = m.id
       WHERE m.firm_id = $1`,
      [firmId, userId]
    );

    // Get trust account balance
    const trustResult = await db.query(
      `SELECT COALESCE(SUM(current_balance), 0) as total_trust_balance
       FROM trust_accounts
       WHERE firm_id = $1`,
      [firmId]
    );

    // Get upcoming deadlines count
    const deadlinesResult = await db.query(
      `SELECT
        COUNT(*) as upcoming_deadlines,
        COUNT(CASE WHEN d.deadline_date < CURRENT_DATE THEN 1 END) as overdue_deadlines,
        COUNT(CASE WHEN d.deadline_date BETWEEN CURRENT_DATE AND CURRENT_DATE + INTERVAL '7 days' THEN 1 END) as due_this_week
       FROM deadlines d
       JOIN matters m ON d.matter_id = m.id
       WHERE m.firm_id = $1
       AND d.status = 'pending'
       ${role !== 'admin' ? 'AND (d.assigned_to_user_id = $2 OR m.responsible_attorney_id = $2)' : ''}`,
      role !== 'admin' ? [firmId, userId] : [firmId]
    );

    // Calculate revenue trend
    const revenueThisMonth = parseFloat(financialResult.rows[0].revenue_this_month);
    const revenueLastMonth = parseFloat(financialResult.rows[0].revenue_last_month);
    const revenueTrend = revenueLastMonth > 0
      ? ((revenueThisMonth - revenueLastMonth) / revenueLastMonth * 100).toFixed(1)
      : '0';

    res.json({
      success: true,
      data: {
        matters: {
          total: parseInt(mattersResult.rows[0].total_matters),
          active: parseInt(mattersResult.rows[0].active_matters),
          pending: parseInt(mattersResult.rows[0].pending_matters),
          onHold: parseInt(mattersResult.rows[0].on_hold_matters),
          closed: parseInt(mattersResult.rows[0].closed_matters),
        },
        clients: {
          total: parseInt(clientsResult.rows[0].total_clients),
          active: parseInt(clientsResult.rows[0].active_clients),
        },
        financial: {
          revenueThisMonth: parseFloat(financialResult.rows[0].revenue_this_month),
          revenueLastMonth: parseFloat(financialResult.rows[0].revenue_last_month),
          revenueTrend: parseFloat(revenueTrend),
          outstandingAR: parseFloat(financialResult.rows[0].outstanding_ar),
          overdueAmount: parseFloat(financialResult.rows[0].overdue_amount),
        },
        timeTracking: {
          todayMinutes: parseInt(timeResult.rows[0].today_minutes),
          weekMinutes: parseInt(timeResult.rows[0].week_minutes),
          unbilledValue: parseFloat(timeResult.rows[0].unbilled_value),
          hasActiveTimer: timeResult.rows[0].has_active_timer,
        },
        trustAccounts: {
          totalBalance: parseFloat(trustResult.rows[0].total_trust_balance),
        },
        deadlines: {
          upcoming: parseInt(deadlinesResult.rows[0].upcoming_deadlines),
          overdue: parseInt(deadlinesResult.rows[0].overdue_deadlines),
          dueThisWeek: parseInt(deadlinesResult.rows[0].due_this_week),
        },
      },
    });
  } catch (error) {
    console.error('Get dashboard stats error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch dashboard stats',
    });
  }
}

// ============================================================================
// GET RECENT ACTIVITY
// ============================================================================

export async function getRecentActivity(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId, id: userId, role } = req.user!;
    const { limit = 20 } = req.query;

    // Get recent time entries
    const timeEntriesResult = await db.query(
      `SELECT
        'time_entry' as activity_type,
        te.id,
        te.description as activity_description,
        te.entry_date as activity_date,
        te.created_at,
        m.matter_name,
        m.matter_number,
        u.first_name,
        u.last_name,
        te.duration_minutes,
        te.duration_minutes * te.hourly_rate / 60 as value
       FROM time_entries te
       JOIN matters m ON te.matter_id = m.id
       JOIN users u ON te.user_id = u.id
       WHERE m.firm_id = $1
       ${role !== 'admin' ? 'AND te.user_id = $2' : ''}
       ORDER BY te.created_at DESC
       LIMIT 5`,
      role !== 'admin' ? [firmId, userId] : [firmId]
    );

    // Get recent invoices
    const invoicesResult = await db.query(
      `SELECT
        'invoice' as activity_type,
        i.id,
        'Invoice ' || i.invoice_number || ' created' as activity_description,
        i.invoice_date as activity_date,
        i.created_at,
        m.matter_name,
        m.matter_number,
        c.first_name as client_first_name,
        c.last_name as client_last_name,
        c.company_name as client_company_name,
        i.status,
        i.total_amount as value
       FROM invoices i
       JOIN clients c ON i.client_id = c.id
       LEFT JOIN matters m ON i.matter_id = m.id
       WHERE i.firm_id = $1
       ORDER BY i.created_at DESC
       LIMIT 5`,
      [firmId]
    );

    // Get recent documents
    const documentsResult = await db.query(
      `SELECT
        'document' as activity_type,
        d.id,
        'Document uploaded: ' || d.file_name as activity_description,
        d.created_at as activity_date,
        d.created_at,
        m.matter_name,
        m.matter_number,
        d.document_type,
        d.file_size
       FROM documents d
       LEFT JOIN matters m ON d.matter_id = m.id
       WHERE d.firm_id = $1
       ORDER BY d.created_at DESC
       LIMIT 5`,
      [firmId]
    );

    // Get recent client additions
    const clientsResult = await db.query(
      `SELECT
        'client' as activity_type,
        c.id,
        'New client: ' || COALESCE(c.company_name, c.first_name || ' ' || c.last_name) as activity_description,
        c.created_at as activity_date,
        c.created_at,
        c.client_type,
        c.client_number
       FROM clients c
       WHERE c.firm_id = $1
       ORDER BY c.created_at DESC
       LIMIT 5`,
      [firmId]
    );

    // Get recent matter additions
    const mattersResult = await db.query(
      `SELECT
        'matter' as activity_type,
        m.id,
        'New matter: ' || m.matter_name as activity_description,
        m.opened_date as activity_date,
        m.created_at,
        m.matter_number,
        m.status,
        m.practice_area
       FROM matters m
       WHERE m.firm_id = $1
       ${role !== 'admin' ? 'AND m.responsible_attorney_id = $2' : ''}
       ORDER BY m.created_at DESC
       LIMIT 5`,
      role !== 'admin' ? [firmId, userId] : [firmId]
    );

    // Combine all activities and sort by date
    const allActivities = [
      ...timeEntriesResult.rows,
      ...invoicesResult.rows,
      ...documentsResult.rows,
      ...clientsResult.rows,
      ...mattersResult.rows,
    ]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, Number(limit));

    res.json({
      success: true,
      data: allActivities,
    });
  } catch (error) {
    console.error('Get recent activity error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch recent activity',
    });
  }
}

// ============================================================================
// GET UPCOMING DEADLINES
// ============================================================================

export async function getUpcomingDeadlines(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId, id: userId, role } = req.user!;
    const { limit = 10, daysAhead = 30 } = req.query;

    const result = await db.query(
      `SELECT
        d.*,
        m.matter_name,
        m.matter_number,
        c.first_name as client_first_name,
        c.last_name as client_last_name,
        c.company_name as client_company_name,
        u.first_name as assigned_to_first_name,
        u.last_name as assigned_to_last_name,
        d.deadline_date - CURRENT_DATE as days_until_deadline,
        CASE
          WHEN d.deadline_date < CURRENT_DATE THEN 'overdue'
          WHEN d.deadline_date = CURRENT_DATE THEN 'today'
          WHEN d.deadline_date <= CURRENT_DATE + INTERVAL '7 days' THEN 'this_week'
          ELSE 'upcoming'
        END as urgency
       FROM deadlines d
       JOIN matters m ON d.matter_id = m.id
       LEFT JOIN matter_clients mc ON m.id = mc.matter_id AND mc.is_primary = true
       LEFT JOIN clients c ON mc.client_id = c.id
       LEFT JOIN users u ON d.assigned_to_user_id = u.id
       WHERE m.firm_id = $1
       AND d.status = 'pending'
       AND d.deadline_date <= CURRENT_DATE + INTERVAL '${Number(daysAhead)} days'
       ${role !== 'admin' ? 'AND (d.assigned_to_user_id = $2 OR m.responsible_attorney_id = $2)' : ''}
       ORDER BY d.deadline_date ASC, d.priority DESC
       LIMIT $${role !== 'admin' ? 3 : 2}`,
      role !== 'admin' ? [firmId, userId, Number(limit)] : [firmId, Number(limit)]
    );

    res.json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error('Get upcoming deadlines error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch upcoming deadlines',
    });
  }
}
