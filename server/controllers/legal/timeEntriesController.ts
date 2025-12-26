/**
 * Time Entries Controller
 * Handles time tracking and billing operations
 */

import type { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../../db.js';
import type { AuthenticatedRequest } from '../../middleware/authMiddleware.js';

// ============================================================================
// GET TIME ENTRIES
// ============================================================================

export async function getTimeEntries(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId, id: userId } = req.user!;
    const {
      page = 1,
      limit = 50,
      matterId,
      userId: filterUserId,
      startDate,
      endDate,
      isBillable,
      isBilled,
      sortBy = 'entry_date',
      sortOrder = 'desc',
    } = req.query;

    const offset = (Number(page) - 1) * Number(limit);

    // Build query
    let whereConditions = ['m.firm_id = $1'];
    const queryParams: any[] = [firmId];
    let paramCount = 1;

    if (matterId) {
      paramCount++;
      whereConditions.push(`te.matter_id = $${paramCount}`);
      queryParams.push(matterId);
    }

    if (filterUserId) {
      paramCount++;
      whereConditions.push(`te.user_id = $${paramCount}`);
      queryParams.push(filterUserId);
    }

    if (startDate) {
      paramCount++;
      whereConditions.push(`te.entry_date >= $${paramCount}`);
      queryParams.push(startDate);
    }

    if (endDate) {
      paramCount++;
      whereConditions.push(`te.entry_date <= $${paramCount}`);
      queryParams.push(endDate);
    }

    if (isBillable !== undefined) {
      paramCount++;
      whereConditions.push(`te.is_billable = $${paramCount}`);
      queryParams.push(isBillable === 'true');
    }

    if (isBilled !== undefined) {
      paramCount++;
      whereConditions.push(`te.is_billed = $${paramCount}`);
      queryParams.push(isBilled === 'true');
    }

    const whereClause = whereConditions.join(' AND ');

    // Get total count
    const countResult = await db.query(
      `SELECT COUNT(*) as total
       FROM time_entries te
       JOIN matters m ON te.matter_id = m.id
       WHERE ${whereClause}`,
      queryParams
    );
    const total = parseInt(countResult.rows[0].total);

    // Get time entries
    queryParams.push(Number(limit), offset);
    const result = await db.query(
      `SELECT
        te.*,
        m.matter_name,
        m.matter_number,
        u.first_name,
        u.last_name,
        c.first_name as client_first_name,
        c.last_name as client_last_name,
        c.company_name as client_company_name
       FROM time_entries te
       JOIN matters m ON te.matter_id = m.id
       JOIN users u ON te.user_id = u.id
       LEFT JOIN matter_clients mc ON m.id = mc.matter_id AND mc.is_primary = true
       LEFT JOIN clients c ON mc.client_id = c.id
       WHERE ${whereClause}
       ORDER BY te.${sortBy} ${sortOrder}
       LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`,
      queryParams
    );

    // Calculate totals
    const totalsResult = await db.query(
      `SELECT
        SUM(te.duration_minutes) as total_minutes,
        SUM(te.duration_minutes * te.hourly_rate / 60) as total_value,
        SUM(CASE WHEN te.is_billable THEN te.duration_minutes ELSE 0 END) as billable_minutes,
        SUM(CASE WHEN te.is_billable THEN te.duration_minutes * te.hourly_rate / 60 ELSE 0 END) as billable_value
       FROM time_entries te
       JOIN matters m ON te.matter_id = m.id
       WHERE ${whereClause}`,
      queryParams.slice(0, paramCount)
    );

    res.json({
      success: true,
      data: {
        timeEntries: result.rows,
        totals: totalsResult.rows[0],
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          totalPages: Math.ceil(total / Number(limit)),
        },
      },
    });
  } catch (error) {
    console.error('Get time entries error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch time entries',
    });
  }
}

// ============================================================================
// GET TIME ENTRY BY ID
// ============================================================================

export async function getTimeEntryById(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const { id } = req.params;

    const result = await db.query(
      `SELECT
        te.*,
        m.matter_name,
        m.matter_number,
        u.first_name,
        u.last_name,
        u.email
       FROM time_entries te
       JOIN matters m ON te.matter_id = m.id
       JOIN users u ON te.user_id = u.id
       WHERE te.id = $1 AND m.firm_id = $2`,
      [id, firmId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Time entry not found',
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
    });
  } catch (error) {
    console.error('Get time entry error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch time entry',
    });
  }
}

// ============================================================================
// CREATE TIME ENTRY
// ============================================================================

export async function createTimeEntry(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId, id: userId } = req.user!;
    const timeEntryData = req.body;

    const timeEntryId = uuidv4();

    // Verify matter belongs to firm
    const matterResult = await db.query(
      'SELECT id FROM matters WHERE id = $1 AND firm_id = $2',
      [timeEntryData.matterId, firmId]
    );

    if (matterResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Matter not found',
      });
    }

    const result = await db.query(
      `INSERT INTO time_entries (
        id, matter_id, user_id,
        entry_date, duration_minutes,
        hourly_rate, is_billable, is_billed,
        description, task_code, activity_type,
        created_at, updated_at
      ) VALUES (
        $1, $2, $3,
        $4, $5,
        $6, $7, false,
        $8, $9, $10,
        NOW(), NOW()
      ) RETURNING *`,
      [
        timeEntryId, timeEntryData.matterId, userId,
        timeEntryData.entryDate, timeEntryData.durationMinutes,
        timeEntryData.hourlyRate, timeEntryData.isBillable !== false,
        timeEntryData.description, timeEntryData.taskCode, timeEntryData.activityType,
      ]
    );

    res.status(201).json({
      success: true,
      data: result.rows[0],
      message: 'Time entry created successfully',
    });
  } catch (error) {
    console.error('Create time entry error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create time entry',
    });
  }
}

// ============================================================================
// UPDATE TIME ENTRY
// ============================================================================

export async function updateTimeEntry(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId, id: userId } = req.user!;
    const { id } = req.params;
    const updates = req.body;

    // Check if time entry exists and belongs to user/firm
    const checkResult = await db.query(
      `SELECT te.id, te.is_billed
       FROM time_entries te
       JOIN matters m ON te.matter_id = m.id
       WHERE te.id = $1 AND m.firm_id = $2`,
      [id, firmId]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Time entry not found',
      });
    }

    if (checkResult.rows[0].is_billed) {
      return res.status(400).json({
        success: false,
        error: 'Cannot update billed time entry',
      });
    }

    // Build dynamic update query
    const updateFields: string[] = [];
    const updateValues: any[] = [];
    let paramCount = 0;

    const allowedFields = [
      'entry_date', 'duration_minutes', 'hourly_rate',
      'is_billable', 'description', 'task_code', 'activity_type',
    ];

    for (const field of allowedFields) {
      if (updates[field] !== undefined) {
        paramCount++;
        updateFields.push(`${field} = $${paramCount}`);
        updateValues.push(updates[field]);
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
      `UPDATE time_entries te
       SET ${updateFields.join(', ')}
       FROM matters m
       WHERE te.id = $${paramCount + 1}
       AND te.matter_id = m.id
       AND m.firm_id = $${paramCount + 2}
       RETURNING te.*`,
      updateValues
    );

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Time entry updated successfully',
    });
  } catch (error) {
    console.error('Update time entry error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update time entry',
    });
  }
}

// ============================================================================
// DELETE TIME ENTRY
// ============================================================================

export async function deleteTimeEntry(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const { id } = req.params;

    // Check if time entry is billed
    const checkResult = await db.query(
      `SELECT te.id, te.is_billed
       FROM time_entries te
       JOIN matters m ON te.matter_id = m.id
       WHERE te.id = $1 AND m.firm_id = $2`,
      [id, firmId]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Time entry not found',
      });
    }

    if (checkResult.rows[0].is_billed) {
      return res.status(400).json({
        success: false,
        error: 'Cannot delete billed time entry',
      });
    }

    await db.query('DELETE FROM time_entries WHERE id = $1', [id]);

    res.json({
      success: true,
      message: 'Time entry deleted successfully',
    });
  } catch (error) {
    console.error('Delete time entry error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete time entry',
    });
  }
}

// ============================================================================
// START TIMER
// ============================================================================

export async function startTimer(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId, id: userId } = req.user!;
    const { matterId, description } = req.body;

    // Check if there's already an active timer
    const activeTimerResult = await db.query(
      `SELECT id
       FROM time_entries
       WHERE user_id = $1 AND timer_running = true`,
      [userId]
    );

    if (activeTimerResult.rows.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'You already have an active timer running',
      });
    }

    // Verify matter belongs to firm
    const matterResult = await db.query(
      'SELECT hourly_rate FROM matters WHERE id = $1 AND firm_id = $2',
      [matterId, firmId]
    );

    if (matterResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Matter not found',
      });
    }

    const timeEntryId = uuidv4();

    const result = await db.query(
      `INSERT INTO time_entries (
        id, matter_id, user_id,
        entry_date, duration_minutes, hourly_rate,
        description, timer_running, timer_start_time,
        is_billable, is_billed,
        created_at, updated_at
      ) VALUES (
        $1, $2, $3,
        CURRENT_DATE, 0, $4,
        $5, true, NOW(),
        true, false,
        NOW(), NOW()
      ) RETURNING *`,
      [timeEntryId, matterId, userId, matterResult.rows[0].hourly_rate, description || '']
    );

    res.status(201).json({
      success: true,
      data: result.rows[0],
      message: 'Timer started successfully',
    });
  } catch (error) {
    console.error('Start timer error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to start timer',
    });
  }
}

// ============================================================================
// STOP TIMER
// ============================================================================

export async function stopTimer(req: AuthenticatedRequest, res: Response) {
  try {
    const { id: userId } = req.user!;
    const { timeEntryId, description } = req.body;

    // Get the active timer
    const timerResult = await db.query(
      `SELECT id, timer_start_time
       FROM time_entries
       WHERE id = $1 AND user_id = $2 AND timer_running = true`,
      [timeEntryId, userId]
    );

    if (timerResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Active timer not found',
      });
    }

    const timer = timerResult.rows[0];
    const startTime = new Date(timer.timer_start_time);
    const now = new Date();
    const durationMinutes = Math.round((now.getTime() - startTime.getTime()) / 60000);

    // Update the time entry
    const result = await db.query(
      `UPDATE time_entries
       SET
         duration_minutes = $1,
         description = COALESCE($2, description),
         timer_running = false,
         updated_at = NOW()
       WHERE id = $3
       RETURNING *`,
      [durationMinutes, description, timeEntryId]
    );

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Timer stopped successfully',
    });
  } catch (error) {
    console.error('Stop timer error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to stop timer',
    });
  }
}

// ============================================================================
// GET CURRENT TIMER
// ============================================================================

export async function getCurrentTimer(req: AuthenticatedRequest, res: Response) {
  try {
    const { id: userId } = req.user!;

    const result = await db.query(
      `SELECT
        te.*,
        m.matter_name,
        m.matter_number,
        EXTRACT(EPOCH FROM (NOW() - te.timer_start_time)) / 60 as elapsed_minutes
       FROM time_entries te
       JOIN matters m ON te.matter_id = m.id
       WHERE te.user_id = $1 AND te.timer_running = true`,
      [userId]
    );

    res.json({
      success: true,
      data: result.rows[0] || null,
    });
  } catch (error) {
    console.error('Get current timer error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to get current timer',
    });
  }
}

// ============================================================================
// GET UNBILLED TIME
// ============================================================================

export async function getUnbilledTime(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const { matterId, clientId } = req.query;

    let whereConditions = ['m.firm_id = $1', 'te.is_billable = true', 'te.is_billed = false'];
    const queryParams: any[] = [firmId];
    let paramCount = 1;

    if (matterId) {
      paramCount++;
      whereConditions.push(`te.matter_id = $${paramCount}`);
      queryParams.push(matterId);
    }

    if (clientId) {
      paramCount++;
      whereConditions.push(`mc.client_id = $${paramCount}`);
      queryParams.push(clientId);
    }

    const whereClause = whereConditions.join(' AND ');

    const result = await db.query(
      `SELECT
        te.*,
        m.matter_name,
        m.matter_number,
        c.first_name as client_first_name,
        c.last_name as client_last_name,
        c.company_name as client_company_name,
        u.first_name,
        u.last_name
       FROM time_entries te
       JOIN matters m ON te.matter_id = m.id
       JOIN users u ON te.user_id = u.id
       LEFT JOIN matter_clients mc ON m.id = mc.matter_id AND mc.is_primary = true
       LEFT JOIN clients c ON mc.client_id = c.id
       WHERE ${whereClause}
       ORDER BY te.entry_date DESC, m.matter_number`,
      queryParams
    );

    // Calculate totals
    const totalsResult = await db.query(
      `SELECT
        COUNT(*) as entry_count,
        SUM(te.duration_minutes) as total_minutes,
        SUM(te.duration_minutes * te.hourly_rate / 60) as total_value
       FROM time_entries te
       JOIN matters m ON te.matter_id = m.id
       LEFT JOIN matter_clients mc ON m.id = mc.matter_id AND mc.is_primary = true
       WHERE ${whereClause}`,
      queryParams
    );

    res.json({
      success: true,
      data: {
        timeEntries: result.rows,
        totals: totalsResult.rows[0],
      },
    });
  } catch (error) {
    console.error('Get unbilled time error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch unbilled time',
    });
  }
}

// ============================================================================
// BULK CREATE INVOICE FROM TIME ENTRIES
// ============================================================================

export async function bulkCreateInvoice(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const { timeEntryIds, invoiceDate, dueDate } = req.body;

    if (!timeEntryIds || timeEntryIds.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No time entries selected',
      });
    }

    // TODO: Implement full invoice creation logic
    // This would involve:
    // 1. Validating all time entries belong to the same matter/client
    // 2. Creating an invoice with line items
    // 3. Marking time entries as billed
    // 4. Calculating totals with tax

    res.json({
      success: true,
      message: 'Bulk invoice creation (implementation pending)',
    });
  } catch (error) {
    console.error('Bulk create invoice error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create invoice',
    });
  }
}
