import { Router, Request, Response } from 'express';
import customerService from './customerService.js';

const router = Router();

// ============================================================================
// CUSTOMER ENDPOINTS
// ============================================================================

/**
 * POST /api/customers
 * Create a new customer
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const customer = req.body;

    if (!customer.firstName || !customer.lastName || !customer.email || !customer.customerType) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: firstName, lastName, email, customerType'
      });
    }

    const result = await customerService.createCustomer(customer);

    if (result.success) {
      res.status(201).json({
        success: true,
        customerId: result.customerId,
        message: 'Customer created successfully'
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create customer'
    });
  }
});

/**
 * GET /api/customers/:customerId
 * Get customer by ID
 */
router.get('/:customerId', async (req: Request, res: Response) => {
  try {
    const { customerId } = req.params;
    const customer = await customerService.getCustomer(customerId);

    if (customer) {
      res.json({
        success: true,
        customer
      });
    } else {
      res.status(404).json({
        success: false,
        error: 'Customer not found'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch customer'
    });
  }
});

/**
 * GET /api/customers
 * List customers with optional filters
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const filters: any = {};

    if (req.query.customerType) {
      filters.customerType = req.query.customerType as string;
    }
    if (req.query.status) {
      filters.status = req.query.status as string;
    }
    if (req.query.industry) {
      filters.industry = req.query.industry as string;
    }
    if (req.query.assignedTo) {
      filters.assignedTo = req.query.assignedTo as string;
    }
    if (req.query.source) {
      filters.source = req.query.source as string;
    }
    if (req.query.tags) {
      filters.tags = (req.query.tags as string).split(',');
    }
    if (req.query.limit) {
      filters.limit = parseInt(req.query.limit as string);
    }

    const customers = await customerService.listCustomers(filters);

    res.json({
      success: true,
      count: customers.length,
      customers
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to list customers'
    });
  }
});

/**
 * PATCH /api/customers/:customerId
 * Update customer
 */
router.patch('/:customerId', async (req: Request, res: Response) => {
  try {
    const { customerId } = req.params;
    const updates = req.body;

    const result = await customerService.updateCustomer(customerId, updates);

    if (result.success) {
      res.json({
        success: true,
        message: 'Customer updated successfully'
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to update customer'
    });
  }
});

/**
 * DELETE /api/customers/:customerId
 * Delete customer
 */
router.delete('/:customerId', async (req: Request, res: Response) => {
  try {
    const { customerId } = req.params;
    const result = await customerService.deleteCustomer(customerId);

    if (result.success) {
      res.json({
        success: true,
        message: 'Customer deleted successfully'
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete customer'
    });
  }
});

/**
 * GET /api/customers/search
 * Search customers
 */
router.get('/search', async (req: Request, res: Response) => {
  try {
    const query = req.query.q as string;

    if (!query) {
      return res.status(400).json({
        success: false,
        error: 'query parameter (q) is required'
      });
    }

    const options: any = {};
    if (req.query.limit) {
      options.limit = parseInt(req.query.limit as string);
    }

    const customers = await customerService.searchCustomers(query, options);

    res.json({
      success: true,
      query,
      count: customers.length,
      customers
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to search customers'
    });
  }
});

// ============================================================================
// CUSTOMER STATISTICS ENDPOINTS
// ============================================================================

/**
 * GET /api/customers/stats/overview
 * Get customer statistics
 */
router.get('/stats/overview', async (req: Request, res: Response) => {
  try {
    const filters: any = {};

    if (req.query.assignedTo) {
      filters.assignedTo = req.query.assignedTo as string;
    }
    if (req.query.startDate) {
      filters.startDate = req.query.startDate as string;
    }
    if (req.query.endDate) {
      filters.endDate = req.query.endDate as string;
    }

    const stats = await customerService.getStatistics(filters);

    res.json({
      success: true,
      stats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch statistics'
    });
  }
});

// ============================================================================
// CUSTOMER CONTACT ENDPOINTS
// ============================================================================

/**
 * POST /api/customers/:customerId/contacts
 * Add contact to customer
 */
router.post('/:customerId/contacts', async (req: Request, res: Response) => {
  try {
    const { customerId } = req.params;
    const contact = { ...req.body, customerId };

    if (!contact.firstName || !contact.lastName || !contact.email) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: firstName, lastName, email'
      });
    }

    const result = await customerService.addContact(contact);

    if (result.success) {
      res.status(201).json({
        success: true,
        contactId: result.contactId,
        message: 'Contact added successfully'
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to add contact'
    });
  }
});

/**
 * GET /api/customers/:customerId/contacts
 * Get customer contacts
 */
router.get('/:customerId/contacts', async (req: Request, res: Response) => {
  try {
    const { customerId } = req.params;
    const contacts = await customerService.getContacts(customerId);

    res.json({
      success: true,
      count: contacts.length,
      contacts
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch contacts'
    });
  }
});

// ============================================================================
// CUSTOMER INTERACTION ENDPOINTS
// ============================================================================

/**
 * POST /api/customers/:customerId/interactions
 * Log customer interaction
 */
router.post('/:customerId/interactions', async (req: Request, res: Response) => {
  try {
    const { customerId } = req.params;
    const interaction = { ...req.body, customerId };

    if (!interaction.interactionType || !interaction.timestamp) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: interactionType, timestamp'
      });
    }

    const result = await customerService.logInteraction(interaction);

    if (result.success) {
      res.status(201).json({
        success: true,
        interactionId: result.interactionId,
        message: 'Interaction logged successfully'
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to log interaction'
    });
  }
});

/**
 * GET /api/customers/:customerId/interactions
 * Get customer interactions
 */
router.get('/:customerId/interactions', async (req: Request, res: Response) => {
  try {
    const { customerId } = req.params;
    const options: any = {};

    if (req.query.limit) {
      options.limit = parseInt(req.query.limit as string);
    }
    if (req.query.type) {
      options.type = req.query.type as string;
    }

    const interactions = await customerService.getInteractions(customerId, options);

    res.json({
      success: true,
      count: interactions.length,
      interactions
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch interactions'
    });
  }
});

// ============================================================================
// UTILITY ENDPOINTS
// ============================================================================

/**
 * POST /api/customers/clear-cache
 * Clear customers cache
 */
router.post('/clear-cache', (req: Request, res: Response) => {
  try {
    customerService.clearCache();
    res.json({
      success: true,
      message: 'Customers cache cleared successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to clear cache'
    });
  }
});

/**
 * GET /api/customers/health
 * Health check endpoint
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'Customers module operational',
    timestamp: new Date().toISOString(),
    services: {
      customerManagement: 'available',
      contacts: 'available',
      interactions: 'available',
      statistics: 'available'
    }
  });
});

export default router;
