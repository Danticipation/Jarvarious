/**
 * TradeFlo Customers API
 *
 * Handles customer and property management
 *
 * Features:
 * - Customer CRUD operations with search
 * - Property management (multiple properties per customer)
 * - Contact history and notes
 * - Lead conversion tracking
 * - Customer portal access
 *
 * Security:
 * - JWT authentication required
 * - Tenant isolation enforced
 * - Customer data privacy
 */

import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { db } from '../../db/tradeflo';
import { customers, properties, type Customer, type Property } from '../../db/schema/tradeflo';
import { eq, and, isNull, or, ilike, sql, desc } from 'drizzle-orm';
import { authenticate, requireCompanyAccess } from '../../middleware/auth.tradeflo';
import { fromZodError } from 'zod-validation-error';

const router = Router();

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

const createCustomerSchema = z.object({
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  email: z.string().email().optional(),
  phone: z.string().min(10).max(20),
  phoneSecondary: z.string().min(10).max(20).optional(),
  customerType: z.enum(['residential', 'commercial']),
  businessName: z.string().max(255).optional(),
  preferredContactMethod: z.enum(['email', 'phone', 'sms', 'portal']).default('phone'),

  // Property information (primary property)
  property: z.object({
    address: z.string().min(1).max(500),
    city: z.string().min(1).max(100),
    state: z.string().length(2),
    zipCode: z.string().min(5).max(10),
    propertyType: z.enum(['single_family', 'multi_family', 'condo', 'townhouse', 'commercial', 'industrial', 'other']),
    yearBuilt: z.number().min(1800).max(new Date().getFullYear() + 1).optional(),
    squareFootage: z.number().min(0).optional(),
    lotSize: z.number().min(0).optional(),
    accessNotes: z.string().max(1000).optional(),
    gateCode: z.string().max(50).optional(),
    petInfo: z.string().max(500).optional(),
  }),

  // Optional fields
  notes: z.string().max(2000).optional(),
  referralSource: z.string().max(255).optional(),
  tags: z.array(z.string()).optional(),
});

const updateCustomerSchema = z.object({
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  email: z.string().email().optional(),
  phone: z.string().min(10).max(20).optional(),
  phoneSecondary: z.string().min(10).max(20).optional(),
  businessName: z.string().max(255).optional(),
  preferredContactMethod: z.enum(['email', 'phone', 'sms', 'portal']).optional(),
  customerStatus: z.enum(['active', 'inactive', 'blocked']).optional(),
  notes: z.string().max(2000).optional(),
  referralSource: z.string().max(255).optional(),
  tags: z.array(z.string()).optional(),
  portalAccess: z.boolean().optional(),
});

const createPropertySchema = z.object({
  customerId: z.string().uuid(),
  name: z.string().max(255).optional(),
  address: z.string().min(1).max(500),
  city: z.string().min(1).max(100),
  state: z.string().length(2),
  zipCode: z.string().min(5).max(10),
  propertyType: z.enum(['single_family', 'multi_family', 'condo', 'townhouse', 'commercial', 'industrial', 'other']),
  yearBuilt: z.number().min(1800).max(new Date().getFullYear() + 1).optional(),
  squareFootage: z.number().min(0).optional(),
  lotSize: z.number().min(0).optional(),
  accessNotes: z.string().max(1000).optional(),
  gateCode: z.string().max(50).optional(),
  petInfo: z.string().max(500).optional(),
  isPrimary: z.boolean().default(false),
});

const updatePropertySchema = z.object({
  name: z.string().max(255).optional(),
  address: z.string().min(1).max(500).optional(),
  city: z.string().min(1).max(100).optional(),
  state: z.string().length(2).optional(),
  zipCode: z.string().min(5).max(10).optional(),
  yearBuilt: z.number().min(1800).max(new Date().getFullYear() + 1).optional(),
  squareFootage: z.number().min(0).optional(),
  lotSize: z.number().min(0).optional(),
  accessNotes: z.string().max(1000).optional(),
  gateCode: z.string().max(50).optional(),
  petInfo: z.string().max(500).optional(),
  isPrimary: z.boolean().optional(),
});

const searchCustomersSchema = z.object({
  query: z.string().optional(),
  customerType: z.enum(['residential', 'commercial']).optional(),
  customerStatus: z.enum(['active', 'inactive', 'blocked']).optional(),
  tags: z.string().optional(), // Comma-separated tags
  limit: z.number().min(1).max(100).default(50),
  offset: z.number().min(0).default(0),
});

// ============================================================================
// CUSTOMER ENDPOINTS
// ============================================================================

/**
 * GET /api/tradeflo/customers
 * List all customers with optional filtering and search
 */
router.get('/', authenticate, async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Parse query parameters
    const validationResult = searchCustomersSchema.safeParse(req.query);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const { query, customerType, customerStatus, tags, limit, offset } = validationResult.data;

    // Build where conditions
    const conditions = [
      eq(customers.companyId, req.user.companyId),
      isNull(customers.deletedAt),
    ];

    if (customerType) {
      conditions.push(eq(customers.customerType, customerType));
    }

    if (customerStatus) {
      conditions.push(eq(customers.customerStatus, customerStatus));
    }

    if (query) {
      conditions.push(
        or(
          ilike(customers.firstName, `%${query}%`),
          ilike(customers.lastName, `%${query}%`),
          ilike(customers.email, `%${query}%`),
          ilike(customers.phone, `%${query}%`),
          ilike(customers.businessName, `%${query}%`)
        )!
      );
    }

    // Fetch customers
    const customerList = await db
      .select({
        id: customers.id,
        firstName: customers.firstName,
        lastName: customers.lastName,
        email: customers.email,
        phone: customers.phone,
        phoneSecondary: customers.phoneSecondary,
        customerType: customers.customerType,
        businessName: customers.businessName,
        customerStatus: customers.customerStatus,
        tags: customers.tags,
        totalJobs: customers.totalJobs,
        totalRevenue: customers.totalRevenue,
        lastJobDate: customers.lastJobDate,
        createdAt: customers.createdAt,
      })
      .from(customers)
      .where(and(...conditions))
      .limit(limit)
      .offset(offset)
      .orderBy(desc(customers.createdAt));

    // Get total count for pagination
    const [countResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(customers)
      .where(and(...conditions));

    res.json({
      customers: customerList,
      pagination: {
        total: countResult.count,
        limit,
        offset,
        hasMore: offset + limit < countResult.count,
      },
    });
  } catch (error) {
    console.error('Error fetching customers:', error);
    res.status(500).json({ error: 'Failed to fetch customers' });
  }
});

/**
 * GET /api/tradeflo/customers/:id
 * Get specific customer with their properties
 */
router.get('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Fetch customer
    const [customer] = await db
      .select()
      .from(customers)
      .where(
        and(
          eq(customers.id, id),
          eq(customers.companyId, req.user.companyId),
          isNull(customers.deletedAt)
        )
      )
      .limit(1);

    if (!customer) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    // Fetch customer's properties
    const customerProperties = await db
      .select()
      .from(properties)
      .where(
        and(
          eq(properties.customerId, id),
          isNull(properties.deletedAt)
        )
      )
      .orderBy(desc(properties.isPrimary), properties.createdAt);

    res.json({
      ...customer,
      properties: customerProperties,
    });
  } catch (error) {
    console.error('Error fetching customer:', error);
    res.status(500).json({ error: 'Failed to fetch customer' });
  }
});

/**
 * POST /api/tradeflo/customers
 * Create new customer with primary property
 */
router.post('/', authenticate, async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Validate request body
    const validationResult = createCustomerSchema.safeParse(req.body);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const { property: propertyData, ...customerData } = validationResult.data;

    // Create customer
    const [newCustomer] = await db
      .insert(customers)
      .values({
        ...customerData,
        companyId: req.user.companyId,
        customerStatus: 'active',
        totalJobs: 0,
        totalRevenue: 0,
        tags: customerData.tags || [],
      })
      .returning();

    // Create primary property
    const [newProperty] = await db
      .insert(properties)
      .values({
        ...propertyData,
        customerId: newCustomer.id,
        companyId: req.user.companyId,
        isPrimary: true,
      })
      .returning();

    res.status(201).json({
      ...newCustomer,
      properties: [newProperty],
    });
  } catch (error) {
    console.error('Error creating customer:', error);
    res.status(500).json({ error: 'Failed to create customer' });
  }
});

/**
 * PATCH /api/tradeflo/customers/:id
 * Update customer information
 */
router.patch('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Validate request body
    const validationResult = updateCustomerSchema.safeParse(req.body);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const data = validationResult.data;

    // Check if customer exists and belongs to company
    const [existingCustomer] = await db
      .select()
      .from(customers)
      .where(
        and(
          eq(customers.id, id),
          eq(customers.companyId, req.user.companyId),
          isNull(customers.deletedAt)
        )
      )
      .limit(1);

    if (!existingCustomer) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    // Update customer
    const [updatedCustomer] = await db
      .update(customers)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(customers.id, id))
      .returning();

    res.json(updatedCustomer);
  } catch (error) {
    console.error('Error updating customer:', error);
    res.status(500).json({ error: 'Failed to update customer' });
  }
});

/**
 * DELETE /api/tradeflo/customers/:id
 * Soft delete customer
 */
router.delete('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Check if customer exists and belongs to company
    const [existingCustomer] = await db
      .select()
      .from(customers)
      .where(
        and(
          eq(customers.id, id),
          eq(customers.companyId, req.user.companyId),
          isNull(customers.deletedAt)
        )
      )
      .limit(1);

    if (!existingCustomer) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    // Soft delete customer
    await db
      .update(customers)
      .set({
        customerStatus: 'inactive',
        deletedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(customers.id, id));

    res.status(204).send();
  } catch (error) {
    console.error('Error deleting customer:', error);
    res.status(500).json({ error: 'Failed to delete customer' });
  }
});

// ============================================================================
// PROPERTY ENDPOINTS
// ============================================================================

/**
 * GET /api/tradeflo/customers/:customerId/properties
 * List all properties for a customer
 */
router.get('/:customerId/properties', authenticate, async (req: Request, res: Response) => {
  try {
    const { customerId } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Verify customer belongs to company
    const [customer] = await db
      .select()
      .from(customers)
      .where(
        and(
          eq(customers.id, customerId),
          eq(customers.companyId, req.user.companyId),
          isNull(customers.deletedAt)
        )
      )
      .limit(1);

    if (!customer) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    // Fetch properties
    const customerProperties = await db
      .select()
      .from(properties)
      .where(
        and(
          eq(properties.customerId, customerId),
          isNull(properties.deletedAt)
        )
      )
      .orderBy(desc(properties.isPrimary), properties.createdAt);

    res.json(customerProperties);
  } catch (error) {
    console.error('Error fetching properties:', error);
    res.status(500).json({ error: 'Failed to fetch properties' });
  }
});

/**
 * POST /api/tradeflo/customers/:customerId/properties
 * Add new property to customer
 */
router.post('/:customerId/properties', authenticate, async (req: Request, res: Response) => {
  try {
    const { customerId } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Validate request body
    const validationResult = createPropertySchema.safeParse({
      ...req.body,
      customerId,
    });
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const data = validationResult.data;

    // Verify customer belongs to company
    const [customer] = await db
      .select()
      .from(customers)
      .where(
        and(
          eq(customers.id, customerId),
          eq(customers.companyId, req.user.companyId),
          isNull(customers.deletedAt)
        )
      )
      .limit(1);

    if (!customer) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    // If setting as primary, unset other primary properties
    if (data.isPrimary) {
      await db
        .update(properties)
        .set({ isPrimary: false })
        .where(eq(properties.customerId, customerId));
    }

    // Create property
    const [newProperty] = await db
      .insert(properties)
      .values({
        ...data,
        companyId: req.user.companyId,
      })
      .returning();

    res.status(201).json(newProperty);
  } catch (error) {
    console.error('Error creating property:', error);
    res.status(500).json({ error: 'Failed to create property' });
  }
});

/**
 * PATCH /api/tradeflo/properties/:propertyId
 * Update property information
 */
router.patch('/properties/:propertyId', authenticate, async (req: Request, res: Response) => {
  try {
    const { propertyId } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Validate request body
    const validationResult = updatePropertySchema.safeParse(req.body);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const data = validationResult.data;

    // Check if property exists and belongs to company
    const [existingProperty] = await db
      .select()
      .from(properties)
      .where(
        and(
          eq(properties.id, propertyId),
          eq(properties.companyId, req.user.companyId),
          isNull(properties.deletedAt)
        )
      )
      .limit(1);

    if (!existingProperty) {
      return res.status(404).json({ error: 'Property not found' });
    }

    // If setting as primary, unset other primary properties for this customer
    if (data.isPrimary) {
      await db
        .update(properties)
        .set({ isPrimary: false })
        .where(eq(properties.customerId, existingProperty.customerId));
    }

    // Update property
    const [updatedProperty] = await db
      .update(properties)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(properties.id, propertyId))
      .returning();

    res.json(updatedProperty);
  } catch (error) {
    console.error('Error updating property:', error);
    res.status(500).json({ error: 'Failed to update property' });
  }
});

/**
 * DELETE /api/tradeflo/properties/:propertyId
 * Soft delete property
 */
router.delete('/properties/:propertyId', authenticate, async (req: Request, res: Response) => {
  try {
    const { propertyId } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Check if property exists and belongs to company
    const [existingProperty] = await db
      .select()
      .from(properties)
      .where(
        and(
          eq(properties.id, propertyId),
          eq(properties.companyId, req.user.companyId),
          isNull(properties.deletedAt)
        )
      )
      .limit(1);

    if (!existingProperty) {
      return res.status(404).json({ error: 'Property not found' });
    }

    // Check if this is the only property for the customer
    const [propertyCount] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(properties)
      .where(
        and(
          eq(properties.customerId, existingProperty.customerId),
          isNull(properties.deletedAt)
        )
      );

    if (propertyCount.count <= 1) {
      return res.status(400).json({
        error: 'Cannot delete the only property for a customer. Delete the customer instead.'
      });
    }

    // Soft delete property
    await db
      .update(properties)
      .set({
        deletedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(properties.id, propertyId));

    res.status(204).send();
  } catch (error) {
    console.error('Error deleting property:', error);
    res.status(500).json({ error: 'Failed to delete property' });
  }
});

// ============================================================================
// EXPORTS
// ============================================================================

export default router;
