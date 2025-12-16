/**
 * LegalBot API Routes
 * YoBot Command Center - Legal Practice Management
 *
 * VERIFIED: Matches route patterns from airtableRouter.ts and airtableRoutes.ts
 */

import express, { Request, Response } from 'express';

// Import services
import * as clientService from './clientService';
// import * as matterService from './matterService';
// import * as documentService from './documentService';
// import * as deadlineService from './deadlineService';
// import * as billingService from './billingService';
// import * as trustService from './trustService';

const router = express.Router();

// ============================================================================
// CLIENT ROUTES
// ============================================================================

/**
 * POST /api/legal/clients - Create a new client
 */
router.post('/clients', async (req: Request, res: Response) => {
  try {
    const result = await clientService.createClient(req.body);

    if (result.success) {
      res.status(201).json({ success: true, data: result.data });
    } else {
      res.status(400).json({ success: false, error: result.error });
    }
  } catch (error: any) {
    console.error('Create client error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/legal/clients - Get all clients with optional filtering
 */
router.get('/clients', async (req: Request, res: Response) => {
  try {
    const params = {
      query: req.query.query as string,
      status: req.query.status as string,
      limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
      offset: req.query.offset as string
    };

    const result = await clientService.getClients(params);

    if (result.success) {
      res.json({ success: true, data: result.data });
    } else {
      res.status(500).json({ success: false, error: result.error });
    }
  } catch (error: any) {
    console.error('Get clients error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/legal/clients/search - Search clients (autocomplete)
 */
router.get('/clients/search', async (req: Request, res: Response) => {
  try {
    const query = req.query.q as string;
    const limit = req.query.limit ? parseInt(req.query.limit as string) : 10;

    if (!query || query.length < 2) {
      return res.json({ success: true, data: [] });
    }

    const result = await clientService.searchClients(query, limit);

    if (result.success) {
      res.json({ success: true, data: result.data });
    } else {
      res.status(500).json({ success: false, error: result.error });
    }
  } catch (error: any) {
    console.error('Search clients error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/legal/clients/:id - Get client by ID
 */
router.get('/clients/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await clientService.getClientById(id);

    if (result.success) {
      res.json({ success: true, data: result.data });
    } else {
      res.status(404).json({ success: false, error: result.error });
    }
  } catch (error: any) {
    console.error('Get client error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/legal/clients/:id/stats - Get client statistics
 */
router.get('/clients/:id/stats', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await clientService.getClientStats(id);

    if (result.success) {
      res.json({ success: true, data: result.data });
    } else {
      res.status(500).json({ success: false, error: result.error });
    }
  } catch (error: any) {
    console.error('Get client stats error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PATCH /api/legal/clients/:id - Update client
 */
router.patch('/clients/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await clientService.updateClient(id, req.body);

    if (result.success) {
      res.json({ success: true, data: result.data });
    } else {
      res.status(400).json({ success: false, error: result.error });
    }
  } catch (error: any) {
    console.error('Update client error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PATCH /api/legal/clients/:id/conflict-status - Update conflict status
 */
router.patch('/clients/:id/conflict-status', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!status) {
      return res.status(400).json({ success: false, error: 'Status is required' });
    }

    const result = await clientService.updateClientConflictStatus(id, status);

    if (result.success) {
      res.json({ success: true, data: result.data });
    } else {
      res.status(400).json({ success: false, error: result.error });
    }
  } catch (error: any) {
    console.error('Update conflict status error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/legal/clients/:id - Delete client
 */
router.delete('/clients/:id', async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const result = await clientService.deleteClient(id);

    if (result.success) {
      res.json({ success: true, data: result.data });
    } else {
      res.status(400).json({ success: false, error: result.error });
    }
  } catch (error: any) {
    console.error('Delete client error:', error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// PLACEHOLDER ROUTES FOR OTHER SERVICES
// (Implement these in subsequent phases)
// ============================================================================

// Matters
router.get('/matters', (req, res) => res.json({ success: true, data: [], message: 'Not yet implemented' }));
router.post('/matters', (req, res) => res.json({ success: false, error: 'Not yet implemented' }));

// Documents
router.get('/documents', (req, res) => res.json({ success: true, data: [], message: 'Not yet implemented' }));
router.post('/documents', (req, res) => res.json({ success: false, error: 'Not yet implemented' }));

// Deadlines
router.get('/deadlines', (req, res) => res.json({ success: true, data: [], message: 'Not yet implemented' }));
router.post('/deadlines', (req, res) => res.json({ success: false, error: 'Not yet implemented' }));

// Time Entries
router.get('/time-entries', (req, res) => res.json({ success: true, data: [], message: 'Not yet implemented' }));
router.post('/time-entries', (req, res) => res.json({ success: false, error: 'Not yet implemented' }));

// Invoices
router.get('/invoices', (req, res) => res.json({ success: true, data: [], message: 'Not yet implemented' }));
router.post('/invoices', (req, res) => res.json({ success: false, error: 'Not yet implemented' }));

// Trust
router.get('/trust/balance/:clientId', (req, res) => res.json({ success: true, data: { balance: 0 }, message: 'Not yet implemented' }));
router.post('/trust/transactions', (req, res) => res.json({ success: false, error: 'Not yet implemented' }));

// Health check
router.get('/health', (req, res) => {
  res.json({
    success: true,
    module: 'LegalBot',
    status: 'operational',
    timestamp: new Date().toISOString()
  });
});

export default router;
