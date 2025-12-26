/**
 * Calendar Controller
 * Handles calendar events, deadlines, and calendar sync operations
 */

import type { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../../db.js';
import type { AuthenticatedRequest } from '../../middleware/authMiddleware.js';

// ============================================================================
// GET EVENTS
// ============================================================================

export async function getEvents(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId, id: userId } = req.user!;
    const {
      startDate,
      endDate,
      matterId,
      eventType,
      userId: filterUserId,
    } = req.query;

    let whereConditions = ['e.firm_id = $1'];
    const queryParams: any[] = [firmId];
    let paramCount = 1;

    if (startDate) {
      paramCount++;
      whereConditions.push(`e.start_datetime >= $${paramCount}`);
      queryParams.push(startDate);
    }

    if (endDate) {
      paramCount++;
      whereConditions.push(`e.start_datetime <= $${paramCount}`);
      queryParams.push(endDate);
    }

    if (matterId) {
      paramCount++;
      whereConditions.push(`e.matter_id = $${paramCount}`);
      queryParams.push(matterId);
    }

    if (eventType) {
      paramCount++;
      whereConditions.push(`e.event_type = $${paramCount}`);
      queryParams.push(eventType);
    }

    if (filterUserId) {
      paramCount++;
      whereConditions.push(`(e.created_by = $${paramCount} OR EXISTS (
        SELECT 1 FROM event_attendees ea WHERE ea.event_id = e.id AND ea.user_id = $${paramCount}
      ))`);
      queryParams.push(filterUserId);
    }

    const whereClause = whereConditions.join(' AND ');

    const result = await db.query(
      `SELECT
        e.*,
        m.matter_name,
        m.matter_number,
        u.first_name as created_by_first_name,
        u.last_name as created_by_last_name
       FROM calendar_events e
       LEFT JOIN matters m ON e.matter_id = m.id
       LEFT JOIN users u ON e.created_by = u.id
       WHERE ${whereClause}
       ORDER BY e.start_datetime ASC`,
      queryParams
    );

    res.json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error('Get events error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch events',
    });
  }
}

// ============================================================================
// GET EVENT BY ID
// ============================================================================

export async function getEventById(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const { id } = req.params;

    const result = await db.query(
      `SELECT
        e.*,
        m.matter_name,
        m.matter_number
       FROM calendar_events e
       LEFT JOIN matters m ON e.matter_id = m.id
       WHERE e.id = $1 AND e.firm_id = $2`,
      [id, firmId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Event not found',
      });
    }

    // Get attendees
    const attendeesResult = await db.query(
      `SELECT
        ea.*,
        u.first_name,
        u.last_name,
        u.email
       FROM event_attendees ea
       JOIN users u ON ea.user_id = u.id
       WHERE ea.event_id = $1`,
      [id]
    );

    res.json({
      success: true,
      data: {
        event: result.rows[0],
        attendees: attendeesResult.rows,
      },
    });
  } catch (error) {
    console.error('Get event error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch event',
    });
  }
}

// ============================================================================
// CREATE EVENT
// ============================================================================

export async function createEvent(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId, id: userId } = req.user!;
    const eventData = req.body;

    const eventId = uuidv4();

    await db.query('BEGIN');

    try {
      const result = await db.query(
        `INSERT INTO calendar_events (
          id, firm_id, matter_id,
          title, description, event_type,
          start_datetime, end_datetime, is_all_day, timezone,
          location, court_name, courtroom,
          is_recurring, recurrence_rule,
          created_by, created_at, updated_at
        ) VALUES (
          $1, $2, $3,
          $4, $5, $6,
          $7, $8, $9, $10,
          $11, $12, $13,
          $14, $15,
          $16, NOW(), NOW()
        ) RETURNING *`,
        [
          eventId, firmId, eventData.matterId,
          eventData.title, eventData.description, eventData.eventType,
          eventData.startDatetime, eventData.endDatetime, eventData.isAllDay || false,
          eventData.timezone || 'America/New_York',
          eventData.location, eventData.courtName, eventData.courtroom,
          eventData.isRecurring || false, eventData.recurrenceRule,
          userId,
        ]
      );

      // Add attendees
      if (eventData.attendeeUserIds && eventData.attendeeUserIds.length > 0) {
        for (const attendeeId of eventData.attendeeUserIds) {
          await db.query(
            `INSERT INTO event_attendees (
              id, event_id, user_id, response_status
            ) VALUES ($1, $2, $3, 'pending')`,
            [uuidv4(), eventId, attendeeId]
          );
        }
      }

      await db.query('COMMIT');

      res.status(201).json({
        success: true,
        data: result.rows[0],
        message: 'Event created successfully',
      });
    } catch (error) {
      await db.query('ROLLBACK');
      throw error;
    }
  } catch (error) {
    console.error('Create event error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create event',
    });
  }
}

// ============================================================================
// UPDATE EVENT
// ============================================================================

export async function updateEvent(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const { id } = req.params;
    const updates = req.body;

    const checkResult = await db.query(
      'SELECT id FROM calendar_events WHERE id = $1 AND firm_id = $2',
      [id, firmId]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Event not found',
      });
    }

    const updateFields: string[] = [];
    const updateValues: any[] = [];
    let paramCount = 0;

    const allowedFields = [
      'title', 'description', 'event_type',
      'start_datetime', 'end_datetime', 'is_all_day', 'timezone',
      'location', 'court_name', 'courtroom',
      'is_recurring', 'recurrence_rule',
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
      `UPDATE calendar_events
       SET ${updateFields.join(', ')}
       WHERE id = $${paramCount + 1} AND firm_id = $${paramCount + 2}
       RETURNING *`,
      updateValues
    );

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Event updated successfully',
    });
  } catch (error) {
    console.error('Update event error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update event',
    });
  }
}

// ============================================================================
// DELETE EVENT
// ============================================================================

export async function deleteEvent(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const { id } = req.params;

    await db.query('BEGIN');

    try {
      // Delete attendees
      await db.query('DELETE FROM event_attendees WHERE event_id = $1', [id]);

      // Delete event
      const result = await db.query(
        'DELETE FROM calendar_events WHERE id = $1 AND firm_id = $2 RETURNING id',
        [id, firmId]
      );

      if (result.rows.length === 0) {
        await db.query('ROLLBACK');
        return res.status(404).json({
          success: false,
          error: 'Event not found',
        });
      }

      await db.query('COMMIT');

      res.json({
        success: true,
        message: 'Event deleted successfully',
      });
    } catch (error) {
      await db.query('ROLLBACK');
      throw error;
    }
  } catch (error) {
    console.error('Delete event error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete event',
    });
  }
}

// ============================================================================
// CALENDAR SYNC - GOOGLE
// ============================================================================

export async function connectGoogle(req: AuthenticatedRequest, res: Response) {
  try {
    // TODO: Implement Google Calendar OAuth flow
    res.json({
      success: true,
      message: 'Google Calendar sync endpoint (implementation pending)',
    });
  } catch (error) {
    console.error('Connect Google error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to connect Google Calendar',
    });
  }
}

export async function disconnectGoogle(req: AuthenticatedRequest, res: Response) {
  try {
    // TODO: Revoke Google Calendar access
    res.json({
      success: true,
      message: 'Google Calendar disconnected',
    });
  } catch (error) {
    console.error('Disconnect Google error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to disconnect Google Calendar',
    });
  }
}

// ============================================================================
// CALENDAR SYNC - OUTLOOK
// ============================================================================

export async function connectOutlook(req: AuthenticatedRequest, res: Response) {
  try {
    // TODO: Implement Outlook Calendar OAuth flow
    res.json({
      success: true,
      message: 'Outlook Calendar sync endpoint (implementation pending)',
    });
  } catch (error) {
    console.error('Connect Outlook error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to connect Outlook Calendar',
    });
  }
}

export async function disconnectOutlook(req: AuthenticatedRequest, res: Response) {
  try {
    // TODO: Revoke Outlook Calendar access
    res.json({
      success: true,
      message: 'Outlook Calendar disconnected',
    });
  } catch (error) {
    console.error('Disconnect Outlook error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to disconnect Outlook Calendar',
    });
  }
}

// ============================================================================
// DEADLINES
// ============================================================================

export async function getDeadlines(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const {
      matterId,
      startDate,
      endDate,
      status,
      priority,
    } = req.query;

    let whereConditions = ['d.firm_id = $1'];
    const queryParams: any[] = [firmId];
    let paramCount = 1;

    if (matterId) {
      paramCount++;
      whereConditions.push(`d.matter_id = $${paramCount}`);
      queryParams.push(matterId);
    }

    if (startDate) {
      paramCount++;
      whereConditions.push(`d.deadline_date >= $${paramCount}`);
      queryParams.push(startDate);
    }

    if (endDate) {
      paramCount++;
      whereConditions.push(`d.deadline_date <= $${paramCount}`);
      queryParams.push(endDate);
    }

    if (status) {
      paramCount++;
      whereConditions.push(`d.status = $${paramCount}`);
      queryParams.push(status);
    }

    if (priority) {
      paramCount++;
      whereConditions.push(`d.priority = $${paramCount}`);
      queryParams.push(priority);
    }

    const whereClause = whereConditions.join(' AND ');

    const result = await db.query(
      `SELECT
        d.*,
        m.matter_name,
        m.matter_number,
        u.first_name as assigned_to_first_name,
        u.last_name as assigned_to_last_name
       FROM deadlines d
       JOIN matters m ON d.matter_id = m.id
       LEFT JOIN users u ON d.assigned_to_user_id = u.id
       WHERE ${whereClause}
       ORDER BY d.deadline_date ASC, d.priority DESC`,
      queryParams
    );

    res.json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error('Get deadlines error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch deadlines',
    });
  }
}

export async function createDeadline(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId, id: userId } = req.user!;
    const deadlineData = req.body;

    const deadlineId = uuidv4();

    const result = await db.query(
      `INSERT INTO deadlines (
        id, firm_id, matter_id,
        deadline_date, deadline_time, title, description,
        deadline_type, priority, status,
        assigned_to_user_id,
        triggering_event, triggering_date, calculation_rule,
        jurisdiction, court_rule_citation,
        reminder_days_before,
        created_by, created_at, updated_at
      ) VALUES (
        $1, $2, $3,
        $4, $5, $6, $7,
        $8, $9, 'pending',
        $10,
        $11, $12, $13,
        $14, $15,
        $16,
        $17, NOW(), NOW()
      ) RETURNING *`,
      [
        deadlineId, firmId, deadlineData.matterId,
        deadlineData.deadlineDate, deadlineData.deadlineTime, deadlineData.title,
        deadlineData.description,
        deadlineData.deadlineType, deadlineData.priority || 'medium',
        deadlineData.assignedToUserId,
        deadlineData.triggeringEvent, deadlineData.triggeringDate, deadlineData.calculationRule,
        deadlineData.jurisdiction, deadlineData.courtRuleCitation,
        deadlineData.reminderDaysBefore ? JSON.stringify(deadlineData.reminderDaysBefore) : null,
        userId,
      ]
    );

    res.status(201).json({
      success: true,
      data: result.rows[0],
      message: 'Deadline created successfully',
    });
  } catch (error) {
    console.error('Create deadline error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create deadline',
    });
  }
}

export async function markDeadlineComplete(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const { id } = req.params;

    const result = await db.query(
      `UPDATE deadlines d
       SET status = 'completed', completed_date = CURRENT_DATE, updated_at = NOW()
       FROM matters m
       WHERE d.id = $1 AND d.matter_id = m.id AND m.firm_id = $2
       RETURNING d.*`,
      [id, firmId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Deadline not found',
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Deadline marked as completed',
    });
  } catch (error) {
    console.error('Mark deadline complete error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to mark deadline as completed',
    });
  }
}
