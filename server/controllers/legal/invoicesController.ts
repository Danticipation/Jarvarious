/**
 * Invoices Controller
 * Handles invoice and payment operations
 */

import type { Request, Response } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../../db.js';
import type { AuthenticatedRequest } from '../../middleware/authMiddleware.js';

// ============================================================================
// GET INVOICES
// ============================================================================

export async function getInvoices(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const {
      page = 1,
      limit = 20,
      search,
      status,
      clientId,
      matterId,
      startDate,
      endDate,
      sortBy = 'invoice_date',
      sortOrder = 'desc',
    } = req.query;

    const offset = (Number(page) - 1) * Number(limit);

    // Build query
    let whereConditions = ['i.firm_id = $1'];
    const queryParams: any[] = [firmId];
    let paramCount = 1;

    if (search) {
      paramCount++;
      whereConditions.push(`i.invoice_number ILIKE $${paramCount}`);
      queryParams.push(`%${search}%`);
    }

    if (status) {
      paramCount++;
      whereConditions.push(`i.status = $${paramCount}`);
      queryParams.push(status);
    }

    if (clientId) {
      paramCount++;
      whereConditions.push(`i.client_id = $${paramCount}`);
      queryParams.push(clientId);
    }

    if (matterId) {
      paramCount++;
      whereConditions.push(`i.matter_id = $${paramCount}`);
      queryParams.push(matterId);
    }

    if (startDate) {
      paramCount++;
      whereConditions.push(`i.invoice_date >= $${paramCount}`);
      queryParams.push(startDate);
    }

    if (endDate) {
      paramCount++;
      whereConditions.push(`i.invoice_date <= $${paramCount}`);
      queryParams.push(endDate);
    }

    const whereClause = whereConditions.join(' AND ');

    // Get total count
    const countResult = await db.query(
      `SELECT COUNT(*) as total FROM invoices i WHERE ${whereClause}`,
      queryParams
    );
    const total = parseInt(countResult.rows[0].total);

    // Get invoices
    queryParams.push(Number(limit), offset);
    const result = await db.query(
      `SELECT
        i.*,
        c.first_name as client_first_name,
        c.last_name as client_last_name,
        c.company_name as client_company_name,
        c.email as client_email,
        m.matter_name,
        m.matter_number
       FROM invoices i
       JOIN clients c ON i.client_id = c.id
       LEFT JOIN matters m ON i.matter_id = m.id
       WHERE ${whereClause}
       ORDER BY i.${sortBy} ${sortOrder}
       LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`,
      queryParams
    );

    // Calculate totals
    const totalsResult = await db.query(
      `SELECT
        SUM(total_amount) as total_invoiced,
        SUM(amount_paid) as total_paid,
        SUM(total_amount - amount_paid) as outstanding_balance
       FROM invoices i
       WHERE ${whereClause}`,
      queryParams.slice(0, paramCount)
    );

    res.json({
      success: true,
      data: {
        invoices: result.rows,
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
    console.error('Get invoices error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch invoices',
    });
  }
}

// ============================================================================
// GET INVOICE BY ID
// ============================================================================

export async function getInvoiceById(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const { id } = req.params;

    const result = await db.query(
      `SELECT
        i.*,
        c.first_name as client_first_name,
        c.last_name as client_last_name,
        c.company_name as client_company_name,
        c.email as client_email,
        c.address_line1, c.address_line2, c.city, c.state, c.zip_code,
        m.matter_name,
        m.matter_number
       FROM invoices i
       JOIN clients c ON i.client_id = c.id
       LEFT JOIN matters m ON i.matter_id = m.id
       WHERE i.id = $1 AND i.firm_id = $2`,
      [id, firmId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Invoice not found',
      });
    }

    // Get line items
    const lineItemsResult = await db.query(
      `SELECT *
       FROM invoice_line_items
       WHERE invoice_id = $1
       ORDER BY line_number ASC`,
      [id]
    );

    // Get payments
    const paymentsResult = await db.query(
      `SELECT *
       FROM payments
       WHERE invoice_id = $1
       ORDER BY payment_date DESC`,
      [id]
    );

    res.json({
      success: true,
      data: {
        invoice: result.rows[0],
        lineItems: lineItemsResult.rows,
        payments: paymentsResult.rows,
      },
    });
  } catch (error) {
    console.error('Get invoice error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch invoice',
    });
  }
}

// ============================================================================
// CREATE INVOICE
// ============================================================================

export async function createInvoice(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId, id: userId } = req.user!;
    const invoiceData = req.body;

    const invoiceId = uuidv4();

    // Generate invoice number (e.g., INV-2025-0001)
    const countResult = await db.query(
      'SELECT COUNT(*) as count FROM invoices WHERE firm_id = $1',
      [firmId]
    );
    const invoiceCount = parseInt(countResult.rows[0].count) + 1;
    const year = new Date().getFullYear();
    const invoiceNumber = `INV-${year}-${String(invoiceCount).padStart(4, '0')}`;

    await db.query('BEGIN');

    try {
      // Calculate totals from line items
      let subtotal = 0;
      if (invoiceData.lineItems) {
        subtotal = invoiceData.lineItems.reduce((sum: number, item: any) => sum + item.amount, 0);
      }

      const taxAmount = subtotal * ((invoiceData.taxRate || 0) / 100);
      const totalAmount = subtotal + taxAmount;

      // Create invoice
      const invoiceResult = await db.query(
        `INSERT INTO invoices (
          id, firm_id, matter_id, client_id,
          invoice_number, invoice_date, due_date,
          subtotal, tax_rate, tax_amount, total_amount, amount_paid,
          status, payment_terms, late_fee_percentage,
          notes, internal_notes,
          created_by, created_at, updated_at
        ) VALUES (
          $1, $2, $3, $4,
          $5, $6, $7,
          $8, $9, $10, $11, 0,
          'draft', $12, $13,
          $14, $15,
          $16, NOW(), NOW()
        ) RETURNING *`,
        [
          invoiceId, firmId, invoiceData.matterId, invoiceData.clientId,
          invoiceNumber, invoiceData.invoiceDate, invoiceData.dueDate,
          subtotal, invoiceData.taxRate || 0, taxAmount, totalAmount,
          invoiceData.paymentTerms, invoiceData.lateFeePage,
          invoiceData.notes, invoiceData.internalNotes,
          userId,
        ]
      );

      // Create line items
      if (invoiceData.lineItems) {
        for (let i = 0; i < invoiceData.lineItems.length; i++) {
          const item = invoiceData.lineItems[i];
          await db.query(
            `INSERT INTO invoice_line_items (
              id, invoice_id, line_number,
              description, quantity, rate, amount, line_item_type
            ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
            [
              uuidv4(), invoiceId, i + 1,
              item.description, item.quantity, item.rate, item.amount,
              item.lineItemType || 'time',
            ]
          );
        }
      }

      // Mark time entries as billed if provided
      if (invoiceData.timeEntryIds && invoiceData.timeEntryIds.length > 0) {
        await db.query(
          `UPDATE time_entries
           SET is_billed = true, invoice_id = $1, updated_at = NOW()
           WHERE id = ANY($2::uuid[])`,
          [invoiceId, invoiceData.timeEntryIds]
        );
      }

      await db.query('COMMIT');

      res.status(201).json({
        success: true,
        data: invoiceResult.rows[0],
        message: 'Invoice created successfully',
      });
    } catch (error) {
      await db.query('ROLLBACK');
      throw error;
    }
  } catch (error) {
    console.error('Create invoice error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create invoice',
    });
  }
}

// ============================================================================
// UPDATE INVOICE
// ============================================================================

export async function updateInvoice(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const { id } = req.params;
    const updates = req.body;

    // Check if invoice exists and is editable
    const checkResult = await db.query(
      'SELECT id, status FROM invoices WHERE id = $1 AND firm_id = $2',
      [id, firmId]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Invoice not found',
      });
    }

    if (['paid', 'void'].includes(checkResult.rows[0].status)) {
      return res.status(400).json({
        success: false,
        error: 'Cannot update paid or voided invoices',
      });
    }

    // Build dynamic update query
    const updateFields: string[] = [];
    const updateValues: any[] = [];
    let paramCount = 0;

    const allowedFields = [
      'invoice_date', 'due_date', 'payment_terms', 'late_fee_percentage',
      'notes', 'internal_notes', 'tax_rate',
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
      `UPDATE invoices
       SET ${updateFields.join(', ')}
       WHERE id = $${paramCount + 1} AND firm_id = $${paramCount + 2}
       RETURNING *`,
      updateValues
    );

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Invoice updated successfully',
    });
  } catch (error) {
    console.error('Update invoice error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update invoice',
    });
  }
}

// ============================================================================
// DELETE INVOICE
// ============================================================================

export async function deleteInvoice(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const { id } = req.params;

    // Check if invoice exists and is deletable
    const checkResult = await db.query(
      'SELECT id, status, amount_paid FROM invoices WHERE id = $1 AND firm_id = $2',
      [id, firmId]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Invoice not found',
      });
    }

    if (parseFloat(checkResult.rows[0].amount_paid) > 0) {
      return res.status(400).json({
        success: false,
        error: 'Cannot delete invoice with payments',
      });
    }

    await db.query('BEGIN');

    try {
      // Unmark time entries
      await db.query(
        `UPDATE time_entries
         SET is_billed = false, invoice_id = NULL
         WHERE invoice_id = $1`,
        [id]
      );

      // Delete line items
      await db.query('DELETE FROM invoice_line_items WHERE invoice_id = $1', [id]);

      // Delete invoice
      await db.query('DELETE FROM invoices WHERE id = $1', [id]);

      await db.query('COMMIT');

      res.json({
        success: true,
        message: 'Invoice deleted successfully',
      });
    } catch (error) {
      await db.query('ROLLBACK');
      throw error;
    }
  } catch (error) {
    console.error('Delete invoice error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete invoice',
    });
  }
}

// ============================================================================
// SEND INVOICE
// ============================================================================

export async function sendInvoice(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const { id } = req.params;

    const result = await db.query(
      `UPDATE invoices
       SET status = 'sent', sent_date = NOW(), updated_at = NOW()
       WHERE id = $1 AND firm_id = $2 AND status = 'draft'
       RETURNING *`,
      [id, firmId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Invoice not found or already sent',
      });
    }

    // TODO: Send email with invoice PDF attached

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Invoice sent successfully',
    });
  } catch (error) {
    console.error('Send invoice error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to send invoice',
    });
  }
}

// ============================================================================
// MARK AS PAID
// ============================================================================

export async function markAsPaid(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const { id } = req.params;
    const { paymentAmount, paymentDate, paymentMethod } = req.body;

    const invoiceResult = await db.query(
      'SELECT total_amount, amount_paid FROM invoices WHERE id = $1 AND firm_id = $2',
      [id, firmId]
    );

    if (invoiceResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Invoice not found',
      });
    }

    const invoice = invoiceResult.rows[0];
    const newAmountPaid = parseFloat(invoice.amount_paid) + (paymentAmount || parseFloat(invoice.total_amount) - parseFloat(invoice.amount_paid));
    const isPaid = newAmountPaid >= parseFloat(invoice.total_amount);

    await db.query('BEGIN');

    try {
      // Record payment
      const paymentId = uuidv4();
      await db.query(
        `INSERT INTO payments (
          id, invoice_id, payment_date, amount, payment_method,
          created_at
        ) VALUES ($1, $2, $3, $4, $5, NOW())`,
        [paymentId, id, paymentDate || new Date().toISOString().split('T')[0], paymentAmount || (parseFloat(invoice.total_amount) - parseFloat(invoice.amount_paid)), paymentMethod || 'other']
      );

      // Update invoice
      const result = await db.query(
        `UPDATE invoices
         SET
           amount_paid = $1,
           status = $2,
           paid_date = $3,
           updated_at = NOW()
         WHERE id = $4
         RETURNING *`,
        [
          newAmountPaid,
          isPaid ? 'paid' : 'partially_paid',
          isPaid ? (new Date().toISOString().split('T')[0]) : null,
          id,
        ]
      );

      await db.query('COMMIT');

      res.json({
        success: true,
        data: result.rows[0],
        message: isPaid ? 'Invoice marked as paid' : 'Payment recorded',
      });
    } catch (error) {
      await db.query('ROLLBACK');
      throw error;
    }
  } catch (error) {
    console.error('Mark as paid error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to mark invoice as paid',
    });
  }
}

// ============================================================================
// VOID INVOICE
// ============================================================================

export async function voidInvoice(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const { id } = req.params;

    const result = await db.query(
      `UPDATE invoices
       SET status = 'void', updated_at = NOW()
       WHERE id = $1 AND firm_id = $2
       RETURNING *`,
      [id, firmId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Invoice not found',
      });
    }

    res.json({
      success: true,
      data: result.rows[0],
      message: 'Invoice voided successfully',
    });
  } catch (error) {
    console.error('Void invoice error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to void invoice',
    });
  }
}

// ============================================================================
// GENERATE PDF
// ============================================================================

export async function generatePDF(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const { id } = req.params;

    // TODO: Implement PDF generation using a library like PDFKit or Puppeteer
    // This would involve:
    // 1. Fetching invoice data with line items
    // 2. Fetching firm information
    // 3. Generating professional invoice PDF
    // 4. Returning PDF as download

    res.json({
      success: true,
      message: 'PDF generation endpoint (implementation pending)',
    });
  } catch (error) {
    console.error('Generate PDF error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to generate PDF',
    });
  }
}

// ============================================================================
// RECORD PAYMENT
// ============================================================================

export async function recordPayment(req: AuthenticatedRequest, res: Response) {
  try {
    const { id } = req.params;
    const { amount, paymentDate, paymentMethod, referenceNumber } = req.body;

    // Use the markAsPaid function
    req.body.paymentAmount = amount;
    return markAsPaid(req as AuthenticatedRequest, res);
  } catch (error) {
    console.error('Record payment error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to record payment',
    });
  }
}

// ============================================================================
// GET PAYMENTS
// ============================================================================

export async function getPayments(req: AuthenticatedRequest, res: Response) {
  try {
    const { firmId } = req.user!;
    const {
      page = 1,
      limit = 50,
      startDate,
      endDate,
      clientId,
    } = req.query;

    const offset = (Number(page) - 1) * Number(limit);

    let whereConditions = ['i.firm_id = $1'];
    const queryParams: any[] = [firmId];
    let paramCount = 1;

    if (startDate) {
      paramCount++;
      whereConditions.push(`p.payment_date >= $${paramCount}`);
      queryParams.push(startDate);
    }

    if (endDate) {
      paramCount++;
      whereConditions.push(`p.payment_date <= $${paramCount}`);
      queryParams.push(endDate);
    }

    if (clientId) {
      paramCount++;
      whereConditions.push(`i.client_id = $${paramCount}`);
      queryParams.push(clientId);
    }

    const whereClause = whereConditions.join(' AND ');

    const result = await db.query(
      `SELECT
        p.*,
        i.invoice_number,
        c.first_name as client_first_name,
        c.last_name as client_last_name,
        c.company_name as client_company_name
       FROM payments p
       JOIN invoices i ON p.invoice_id = i.id
       JOIN clients c ON i.client_id = c.id
       WHERE ${whereClause}
       ORDER BY p.payment_date DESC
       LIMIT $${paramCount + 1} OFFSET $${paramCount + 2}`,
      [...queryParams, Number(limit), offset]
    );

    res.json({
      success: true,
      data: result.rows,
    });
  } catch (error) {
    console.error('Get payments error:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch payments',
    });
  }
}
