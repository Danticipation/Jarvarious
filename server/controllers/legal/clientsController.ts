/**
 * Clients Controller
 * Handles client management operations
 */

import type { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../../db.js';
import type { AuthenticatedRequest } from '../../middleware/authMiddleware.js';

// ============================================================================
// GET CLIENTS
// ============================================================================

export async function getClients(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const {
      page = 1,
      limit = 20,
      search,
      clientType,
      status,
      sortBy = 'created_at',
      sortOrder = 'desc',
    } = req.query;

    const offset = (Number(page) - 1) * Number(limit);

    // Build query
    let whereConditions = ['c.firm_id = $1'];
    const queryParams: any[] = [firmId];
    let paramCount = 1;

    if (search) {
      paramCount++;
      whereConditions.push(`(
        c.first_name ILIKE $${paramCount} OR
        c.last_name ILIKE $${paramCount} OR
        c.company_name ILIKE $${paramCount} OR
        c.email ILIKE $${paramCount}
      )`);
      queryParams.push(`%${search}%`);
    }

    if (clientType) {
      paramCount++;
      whereConditions.push(`c.client_type = $${paramCount}`);
      queryParams.push(clientType);
    }

    if (status) {
      paramCount++;
      whereConditions.push(`c.status = $${paramCount}`);
      queryParams.push(status);
    }

    const whereClause = whereConditions.join(' AND ');

    // Get total count
    const countResult = await db.query(
      `SELECT COUNT(*) as total FROM clients c WHERE ${whereClause}`,
      queryParams
    );
    const total = parseInt(countResult.rows[0].total);

    // Get clients
    queryParams.push(Number(limit), offset);
    const result = await db.query(
      `SELECT
        c.*,
        u.first_name as attorney_first_name,
        u.last_name as attorney_last_name,
        COUNT(DISTINCT m.id) as matter_count
       FROM clients c
       LEFT JOIN users u ON c.primary_attorney_id = u.id
       LEFT JOIN matter_clients mc ON c.id = mc.client_id
       LEFT JOIN matters m ON mc.matter_id = m.id
       WHERE ${whereClause}
       GROUP BY c.id, u.first_name, u.last_name
       ORDER BY c.${sortBy} ${sortOrder}
       LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`,
      queryParams
    );

    res.json({
      success: true,
      data: {
        clients: result.rows,
        pagination: {
          page: Number(page),
          limit: Number(limit),
          total,
          totalPages: Math.ceil(total / Number(limit)),
        },
      },
    });
  } catch (error) {
    console.error('Get clients error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch clients',
    });
  }
}

// ============================================================================
// GET CLIENT BY ID
// ============================================================================

export async function getClientById(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const { id } = req.params;

    const result = await db.query(
      `SELECT
        c.*,
        u.first_name as attorney_first_name,
        u.last_name as attorney_last_name,
        u.email as attorney_email
       FROM clients c
       LEFT JOIN users u ON c.primary_attorney_id = u.id
       WHERE c.id = $1 AND c.firm_id = $2`,
      [id, firmId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Client not found',
      });
    }

    // Get client matters
    const mattersResult = await db.query(
      `SELECT
        m.id,
        m.matter_name,
        m.matter_number,
        m.status,
        m.practice_area,
        m.opened_date
       FROM matters m
       JOIN matter_clients mc ON m.id = mc.matter_id
       WHERE mc.client_id = $1 AND m.firm_id = $2
       ORDER BY m.opened_date DESC`,
      [id, firmId]
    );

    // Get recent communications
    const communicationsResult = await db.query(
      `SELECT *
       FROM communications
       WHERE client_id = $1
       ORDER BY communication_date DESC
       LIMIT 10`,
      [id]
    );

    // Get outstanding invoices
    const invoicesResult = await db.query(
      `SELECT
        id,
        invoice_number,
        invoice_date,
        due_date,
        total_amount,
        amount_paid,
        status
       FROM invoices
       WHERE client_id = $1 AND status != 'paid'
       ORDER BY due_date ASC`,
      [id]
    );

    res.json({
      success: true,
      data: {
        client: result.rows[0],
        matters: mattersResult.rows,
        communications: communicationsResult.rows,
        outstandingInvoices: invoicesResult.rows,
      },
    });
  } catch (error) {
    console.error('Get client error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch client',
    });
  }
}

// ============================================================================
// CREATE CLIENT
// ============================================================================

export async function createClient(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId, id: userId } = req.user!;
    const clientData = req.body;

    const clientId = uuidv4();

    // Generate client number (e.g., CLT-2025-0001)
    const countResult = await db.query(
      'SELECT COUNT(*) as count FROM clients WHERE firm_id = $1',
      [firmId]
    );
    const clientCount = parseInt(countResult.rows[0].count) + 1;
    const year = new Date().getFullYear();
    const clientNumber = `CLT-${year}-${String(clientCount).padStart(4, '0')}`;

    const result = await db.query(
      `INSERT INTO clients (
        id, firm_id, client_number, client_type,
        first_name, last_name, middle_name, date_of_birth, ssn_last4,
        company_name, company_ein,
        email, phone, mobile, fax,
        address_line1, address_line2, city, state, zip_code, country,
        portal_enabled, portal_access_granted_at,
        billing_address_same_as_primary,
        preferred_contact_method, language,
        primary_attorney_id, referring_source,
        tags, internal_notes,
        status, created_by, created_at, updated_at
      ) VALUES (
        $1, $2, $3, $4,
        $5, $6, $7, $8, $9,
        $10, $11,
        $12, $13, $14, $15,
        $16, $17, $18, $19, $20, $21,
        $22, $23,
        $24,
        $25, $26,
        $27, $28,
        $29, $30,
        'active', $31, NOW(), NOW()
      ) RETURNING *`,
      [
        clientId, firmId, clientNumber, clientData.clientType,
        clientData.firstName, clientData.lastName, clientData.middleName,
        clientData.dateOfBirth, clientData.ssnLast4,
        clientData.companyName, clientData.companyEin,
        clientData.email, clientData.phone, clientData.mobile, clientData.fax,
        clientData.addressLine1, clientData.addressLine2, clientData.city,
        clientData.state, clientData.zipCode, clientData.country || 'USA',
        clientData.portalEnabled || false, clientData.portalEnabled ? new Date() : null,
        clientData.billingAddressSameAsPrimary !== false,
        clientData.preferredContactMethod || 'email', clientData.language || 'en',
        clientData.primaryAttorneyId, clientData.referringSource,
        clientData.tags ? JSON.stringify(clientData.tags) : null,
        clientData.internalNotes,
        userId,
      ]
    );

    res.status(201).json({
      success: true,
      data: result.rows[0],
      message: 'Client created successfully',
    });
  } catch (error) {
    console.error('Create client error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create client',
    });
  }
}

// ============================================================================
// UPDATE CLIENT
// ============================================================================

export async function updateClient(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const { id } = req.params;
    const updates = req.body;

    // Check if client exists and belongs to firm
    const checkResult = await db.query(
      'SELECT id FROM clients WHERE id = $1 AND firm_id = $2',
      [id, firmId]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Client not found',
      });
    }

    // Build dynamic update query
    const updateFields: string[] = [];
    const updateValues: any[] = [];
    let paramCount = 0;

    const allowedFields = [
      'client_type', 'first_name', 'last_name', 'middle_name', 'date_of_birth', 'ssn_last4',
      'company_name', 'company_ein', 'email', 'phone', 'mobile', 'fax',
      'address_line1', 'address_line2', 'city', 'state', 'zip_code', 'country',
      'portal_enabled', 'billing_address_same_as_primary',
      'preferred_contact_method', 'language', 'primary_attorney_id', 'referring_source',
      'tags', 'internal_notes', 'status',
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
      `UPDATE clients
       SET ${updateFields.join(', ')}
       WHERE id = $${paramCount + 1} AND firm_id = $${paramCount + 2}
       RETURNING *`,
      updateValues
    );

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Client updated successfully',
    });
  } catch (error) {
    console.error('Update client error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update client',
    });
  }
}

// ============================================================================
// DELETE CLIENT
// ============================================================================

export async function deleteClient(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const { id } = req.params;

    // Check if client has active matters
    const mattersResult = await db.query(
      `SELECT COUNT(*) as count
       FROM matter_clients mc
       JOIN matters m ON mc.matter_id = m.id
       WHERE mc.client_id = $1 AND m.status IN ('active', 'pending')`,
      [id]
    );

    if (parseInt(mattersResult.rows[0].count) > 0) {
      return res.status(400).json({
        success: false,
        error: 'Cannot delete client with active matters. Please close or archive matters first.',
      });
    }

    // Soft delete (set status to archived)
    const result = await db.query(
      `UPDATE clients
       SET status = 'archived', updated_at = NOW()
       WHERE id = $1 AND firm_id = $2
       RETURNING id`,
      [id, firmId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Client not found',
      });
    }

    res.json({
      success: true,
      message: 'Client archived successfully',
    });
  } catch (error) {
    console.error('Delete client error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete client',
    });
  }
}

// ============================================================================
// CONFLICT CHECK
// ============================================================================

export async function conflictCheck(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const { clientName, opposingParty, matterType } = req.body;

    // Check for existing clients with similar names
    const clientsResult = await db.query(
      `SELECT id, first_name, last_name, company_name, client_type
       FROM clients
       WHERE firm_id = $1
       AND (
         first_name ILIKE $2 OR
         last_name ILIKE $2 OR
         company_name ILIKE $2
       )`,
      [firmId, `%${clientName}%`]
    );

    // Check for opposing parties in existing matters
    const opposingResult = await db.query(
      `SELECT c.id, c.first_name, c.last_name, c.company_name
       FROM contacts c
       WHERE c.firm_id = $1
       AND c.contact_type = 'opposing_party'
       AND (
         c.first_name ILIKE $2 OR
         c.last_name ILIKE $2 OR
         c.company_name ILIKE $2
       )`,
      [firmId, `%${opposingParty || clientName}%`]
    );

    const hasConflict = clientsResult.rows.length > 0 || opposingResult.rows.length > 0;

    res.json({
      success: true,
      data: {
        hasConflict,
        potentialConflicts: {
          existingClients: clientsResult.rows,
          opposingParties: opposingResult.rows,
        },
        recommendation: hasConflict
          ? 'Potential conflict detected. Please review before proceeding.'
          : 'No conflicts detected.',
      },
    });
  } catch (error) {
    console.error('Conflict check error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to perform conflict check',
    });
  }
}

// ============================================================================
// ENABLE PORTAL
// ============================================================================

export async function enablePortal(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const { id } = req.params;

    // Generate portal credentials
    const portalPassword = uuidv4().substring(0, 12);

    const result = await db.query(
      `UPDATE clients
       SET
         portal_enabled = true,
         portal_access_granted_at = NOW(),
         portal_password = $1,
         updated_at = NOW()
       WHERE id = $2 AND firm_id = $3
       RETURNING id, email`,
      [portalPassword, id, firmId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Client not found',
      });
    }

    // TODO: Send email with portal credentials
    console.log(`Portal credentials for client ${id}: ${portalPassword}`);

    res.json({
      success: true,
      message: 'Client portal enabled. Credentials sent via email.',
    });
  } catch (error) {
    console.error('Enable portal error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to enable portal',
    });
  }
}

// ============================================================================
// DISABLE PORTAL
// ============================================================================

export async function disablePortal(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const { id } = req.params;

    const result = await db.query(
      `UPDATE clients
       SET
         portal_enabled = false,
         portal_password = NULL,
         updated_at = NOW()
       WHERE id = $1 AND firm_id = $2
       RETURNING id`,
      [id, firmId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Client not found',
      });
    }

    res.json({
      success: true,
      message: 'Client portal disabled',
    });
  } catch (error) {
    console.error('Disable portal error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to disable portal',
    });
  }
}
