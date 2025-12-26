/**
 * Matters Controller
 * Handles matter/case management operations
 */

import type { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../../db.js';
import type { AuthenticatedRequest } from '../../middleware/authMiddleware.js';

// ============================================================================
// GET MATTERS
// ============================================================================

export async function getMatters(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const {
      page = 1,
      limit = 20,
      search,
      status,
      practiceArea,
      responsibleAttorneyId,
      sortBy = 'created_at',
      sortOrder = 'desc',
    } = req.query;

    const offset = (Number(page) - 1) * Number(limit);

    // Build query
    let whereConditions = ['m.firm_id = $1'];
    const queryParams: any[] = [firmId];
    let paramCount = 1;

    if (search) {
      paramCount++;
      whereConditions.push(`(
        m.matter_name ILIKE $${paramCount} OR
        m.matter_number ILIKE $${paramCount} OR
        m.court_case_number ILIKE $${paramCount}
      )`);
      queryParams.push(`%${search}%`);
    }

    if (status) {
      paramCount++;
      whereConditions.push(`m.status = $${paramCount}`);
      queryParams.push(status);
    }

    if (practiceArea) {
      paramCount++;
      whereConditions.push(`m.practice_area = $${paramCount}`);
      queryParams.push(practiceArea);
    }

    if (responsibleAttorneyId) {
      paramCount++;
      whereConditions.push(`m.responsible_attorney_id = $${paramCount}`);
      queryParams.push(responsibleAttorneyId);
    }

    const whereClause = whereConditions.join(' AND ');

    // Get total count
    const countResult = await db.query(
      `SELECT COUNT(*) as total FROM matters m WHERE ${whereClause}`,
      queryParams
    );
    const total = parseInt(countResult.rows[0].total);

    // Get matters with attorney info and client count
    queryParams.push(Number(limit), offset);
    const result = await db.query(
      `SELECT
        m.*,
        u.first_name as attorney_first_name,
        u.last_name as attorney_last_name,
        COUNT(DISTINCT mc.client_id) as client_count,
        COALESCE(SUM(te.duration_minutes * te.hourly_rate / 60), 0) as total_time_value
       FROM matters m
       LEFT JOIN users u ON m.responsible_attorney_id = u.id
       LEFT JOIN matter_clients mc ON m.id = mc.matter_id
       LEFT JOIN time_entries te ON m.id = te.matter_id AND te.is_billable = true
       WHERE ${whereClause}
       GROUP BY m.id, u.first_name, u.last_name
       ORDER BY m.${sortBy} ${sortOrder}
       LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`,
      queryParams
    );

    res.json({
      success: true,
      data: {
        matters: result.rows,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          totalPages: Math.ceil(total / Number(limit)),
        },
      },
    });
  } catch (error) {
    console.error('Get matters error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch matters',
    });
  }
}

// ============================================================================
// GET MATTER BY ID
// ============================================================================

export async function getMatterById(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const { id } = req.params;

    const result = await db.query(
      `SELECT
        m.*,
        ra.first_name as responsible_attorney_first_name,
        ra.last_name as responsible_attorney_last_name,
        ra.email as responsible_attorney_email,
        oa.first_name as originating_attorney_first_name,
        oa.last_name as originating_attorney_last_name
       FROM matters m
       LEFT JOIN users ra ON m.responsible_attorney_id = ra.id
       LEFT JOIN users oa ON m.originating_attorney_id = oa.id
       WHERE m.id = $1 AND m.firm_id = $2`,
      [id, firmId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Matter not found',
      });
    }

    // Get associated clients
    const clientsResult = await db.query(
      `SELECT c.*, mc.is_primary
       FROM clients c
       JOIN matter_clients mc ON c.id = mc.client_id
       WHERE mc.matter_id = $1
       ORDER BY mc.is_primary DESC, c.last_name, c.company_name`,
      [id]
    );

    // Get time entries summary
    const timeEntriesResult = await db.query(
      `SELECT
        COUNT(*) as entry_count,
        SUM(duration_minutes) as total_minutes,
        SUM(duration_minutes * hourly_rate / 60) as total_value,
        SUM(CASE WHEN is_billed THEN duration_minutes * hourly_rate / 60 ELSE 0 END) as billed_value
       FROM time_entries
       WHERE matter_id = $1`,
      [id]
    );

    // Get invoices summary
    const invoicesResult = await db.query(
      `SELECT
        COUNT(*) as invoice_count,
        SUM(total_amount) as total_invoiced,
        SUM(amount_paid) as total_paid,
        SUM(total_amount - amount_paid) as outstanding_balance
       FROM invoices
       WHERE matter_id = $1`,
      [id]
    );

    // Get upcoming deadlines
    const deadlinesResult = await db.query(
      `SELECT *
       FROM deadlines
       WHERE matter_id = $1
       AND deadline_date >= CURRENT_DATE
       AND status != 'completed'
       ORDER BY deadline_date ASC
       LIMIT 5`,
      [id]
    );

    // Get recent documents
    const documentsResult = await db.query(
      `SELECT id, file_name, document_type, status, created_at
       FROM documents
       WHERE matter_id = $1
       ORDER BY created_at DESC
       LIMIT 10`,
      [id]
    );

    res.json({
      success: true,
      data: {
        matter: result.rows[0],
        clients: clientsResult.rows,
        timeEntriesSummary: timeEntriesResult.rows[0],
        invoicesSummary: invoicesResult.rows[0],
        upcomingDeadlines: deadlinesResult.rows,
        recentDocuments: documentsResult.rows,
      },
    });
  } catch (error) {
    console.error('Get matter error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch matter',
    });
  }
}

// ============================================================================
// CREATE MATTER
// ============================================================================

export async function createMatter(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId, id: userId } = req.user!;
    const matterData = req.body;

    const matterId = uuidv4();

    // Generate matter number (e.g., MAT-2025-0001)
    const countResult = await db.query(
      'SELECT COUNT(*) as count FROM matters WHERE firm_id = $1',
      [firmId]
    );
    const matterCount = parseInt(countResult.rows[0].count) + 1;
    const year = new Date().getFullYear();
    const matterNumber = `MAT-${year}-${String(matterCount).padStart(4, '0')}`;

    await db.query('BEGIN');

    try {
      // Create matter
      const result = await db.query(
        `INSERT INTO matters (
          id, firm_id, matter_number, matter_name, matter_description,
          status, practice_area, matter_type,
          opened_date, statute_of_limitations_date,
          billing_type, hourly_rate, flat_fee_amount, contingency_percentage, retainer_amount,
          responsible_attorney_id, originating_attorney_id,
          court_name, court_case_number, judge_name, jurisdiction,
          conflict_waiver_obtained, risk_level, risk_notes,
          estimated_value, settlement_authority,
          tags, internal_notes,
          created_by, created_at, updated_at
        ) VALUES (
          $1, $2, $3, $4, $5,
          $6, $7, $8,
          $9, $10,
          $11, $12, $13, $14, $15,
          $16, $17,
          $18, $19, $20, $21,
          $22, $23, $24,
          $25, $26,
          $27, $28,
          $29, NOW(), NOW()
        ) RETURNING *`,
        [
          matterId, firmId, matterNumber, matterData.matterName, matterData.matterDescription,
          matterData.status || 'pending', matterData.practiceArea, matterData.matterType,
          matterData.openedDate || new Date().toISOString().split('T')[0],
          matterData.statuteOfLimitationsDate,
          matterData.billingType, matterData.hourlyRate, matterData.flatFeeAmount,
          matterData.contingencyPercentage, matterData.retainerAmount,
          matterData.responsibleAttorneyId, matterData.originatingAttorneyId,
          matterData.courtName, matterData.courtCaseNumber, matterData.judgeName,
          matterData.jurisdiction,
          matterData.conflictWaiverObtained || false, matterData.riskLevel, matterData.riskNotes,
          matterData.estimatedValue, matterData.settlementAuthority,
          matterData.tags ? JSON.stringify(matterData.tags) : null,
          matterData.internalNotes,
          userId,
        ]
      );

      // Associate clients with matter
      for (let i = 0; i < matterData.clientIds.length; i++) {
        const clientId = matterData.clientIds[i];
        const isPrimary = i === 0; // First client is primary

        await db.query(
          `INSERT INTO matter_clients (matter_id, client_id, is_primary)
           VALUES ($1, $2, $3)`,
          [matterId, clientId, isPrimary]
        );
      }

      await db.query('COMMIT');

      res.status(201).json({
        success: true,
        data: result.rows[0],
        message: 'Matter created successfully',
      });
    } catch (error) {
      await db.query('ROLLBACK');
      throw error;
    }
  } catch (error) {
    console.error('Create matter error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create matter',
    });
  }
}

// ============================================================================
// UPDATE MATTER
// ============================================================================

export async function updateMatter(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const { id } = req.params;
    const updates = req.body;

    // Check if matter exists and belongs to firm
    const checkResult = await db.query(
      'SELECT id FROM matters WHERE id = $1 AND firm_id = $2',
      [id, firmId]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Matter not found',
      });
    }

    // Build dynamic update query
    const updateFields: string[] = [];
    const updateValues: any[] = [];
    let paramCount = 0;

    const allowedFields = [
      'matter_name', 'matter_description', 'status', 'practice_area', 'matter_type',
      'opened_date', 'closed_date', 'statute_of_limitations_date',
      'billing_type', 'hourly_rate', 'flat_fee_amount', 'contingency_percentage', 'retainer_amount',
      'responsible_attorney_id', 'originating_attorney_id',
      'court_name', 'court_case_number', 'judge_name', 'jurisdiction',
      'conflict_waiver_obtained', 'risk_level', 'risk_notes',
      'estimated_value', 'settlement_authority',
      'tags', 'internal_notes',
    ];

    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        paramCount++;
        updateFields.push(`${field} = $${paramCount}`);
        updateValues.push(field === 'tags' ? JSON.stringify(updates[field]) : updates[field]);
      }
    }

    if (updateFields.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No valid fields to update',
      });
    }

    updateFields.push('updated_at = NOW()');
    updateValues.push(id, firmId);

    const result = await db.query(
      `UPDATE matters
       SET ${updateFields.join(', ')}
       WHERE id = $${paramCount + 1} AND firm_id = $${paramCount + 2}
       RETURNING *`,
      updateValues
    );

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Matter updated successfully',
    });
  } catch (error) {
    console.error('Update matter error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update matter',
    });
  }
}

// ============================================================================
// DELETE MATTER
// ============================================================================

export async function deleteMatter(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const { id } = req.params;

    // Check if matter has any time entries or invoices
    const checkResult = await db.query(
      `SELECT
        (SELECT COUNT(*) FROM time_entries WHERE matter_id = $1) as time_entries_count,
        (SELECT COUNT(*) FROM invoices WHERE matter_id = $1) as invoices_count`,
      [id]
    );

    const { time_entries_count, invoices_count } = checkResult.rows[0];

    if (parseInt(time_entries_count) > 0 || parseInt(invoices_count) > 0) {
      return res.status(400).json({
        success: false,
        error: 'Cannot delete matter with time entries or invoices. Please archive instead.',
      });
    }

    // Soft delete (archive)
    const result = await db.query(
      `UPDATE matters
       SET status = 'archived', updated_at = NOW()
       WHERE id = $1 AND firm_id = $2
       RETURNING id`,
      [id, firmId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Matter not found',
      });
    }

    res.json({
      success: true,
      message: 'Matter archived successfully',
    });
  } catch (error) {
    console.error('Delete matter error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete matter',
    });
  }
}

// ============================================================================
// UPDATE MATTER STATUS
// ============================================================================

export async function updateMatterStatus(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['pending', 'active', 'on_hold', 'closed', 'archived'];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid status',
      });
    }

    // Set closed_date if status is closed
    const closedDate = status === 'closed' ? new Date().toISOString().split('T')[0] : null;

    const result = await db.query(
      `UPDATE matters
       SET status = $1, closed_date = $2, updated_at = NOW()
       WHERE id = $3 AND firm_id = $4
       RETURNING *`,
      [status, closedDate, id, firmId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Matter not found',
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Matter status updated successfully',
    });
  } catch (error) {
    console.error('Update matter status error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update matter status',
    });
  }
}

// ============================================================================
// ADD TEAM MEMBER
// ============================================================================

export async function addTeamMember(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const { id } = req.params;
    const { userId, role } = req.body;

    // Check if matter exists
    const matterResult = await db.query(
      'SELECT id FROM matters WHERE id = $1 AND firm_id = $2',
      [id, firmId]
    );

    if (matterResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Matter not found',
      });
    }

    // Check if user exists in firm
    const userResult = await db.query(
      'SELECT id FROM users WHERE id = $1 AND firm_id = $2',
      [userId, firmId]
    );

    if (userResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'User not found',
      });
    }

    // Add team member (or update if exists)
    await db.query(
      `INSERT INTO matter_team (matter_id, user_id, role)
       VALUES ($1, $2, $3)
       ON CONFLICT (matter_id, user_id) DO UPDATE SET role = $3`,
      [id, userId, role || 'team_member']
    );

    res.json({
      success: true,
      message: 'Team member added successfully',
    });
  } catch (error) {
    console.error('Add team member error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to add team member',
    });
  }
}

// ============================================================================
// REMOVE TEAM MEMBER
// ============================================================================

export async function removeTeamMember(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const { id, userId } = req.params;

    // Check if matter exists
    const matterResult = await db.query(
      'SELECT id FROM matters WHERE id = $1 AND firm_id = $2',
      [id, firmId]
    );

    if (matterResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Matter not found',
      });
    }

    // Remove team member
    const result = await db.query(
      'DELETE FROM matter_team WHERE matter_id = $1 AND user_id = $2 RETURNING *',
      [id, userId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Team member not found',
      });
    }

    res.json({
      success: true,
      message: 'Team member removed successfully',
    });
  } catch (error) {
    console.error('Remove team member error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to remove team member',
    });
  }
}
