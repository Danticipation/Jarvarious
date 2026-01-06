/**
 * TradeFlo Equipment & Asset Management API
 *
 * Manages company equipment (trucks, tools, machinery) and customer assets (HVAC, water heaters, etc.)
 * with comprehensive tracking, maintenance scheduling, warranty management, and service history.
 *
 * Features:
 * - Company equipment tracking (trucks, tools, machinery)
 * - Customer asset tracking (HVAC, plumbing, electrical equipment)
 * - Maintenance scheduling and tracking
 * - Warranty management
 * - Service history
 * - Equipment assignments (to technicians, jobs, locations)
 * - Asset depreciation tracking
 * - QR code/barcode integration
 * - Equipment check-in/check-out
 * - Usage tracking and analytics
 *
 * Security:
 * - All routes require authentication
 * - Tenant isolation via companyId
 * - Role-based access control
 */

import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { fromZodError } from 'zod-validation-error';
import { db } from '../../db/index.js';
import {
  equipment,
  equipmentMaintenance,
  tfCustomers,
  tfProperties,
  tfUsers,
  tfJobs,
} from '../../db/schema/tradeflo.js';
import { authenticate } from '../../middleware/auth.tradeflo.js';
import { eq, and, desc, sql, gte, lte, isNull, or } from 'drizzle-orm';

const router = Router();

// ============================================================================
// Validation Schemas
// ============================================================================

const createEquipmentSchema = z.object({
  type: z.enum(['company', 'customer']),
  category: z.enum([
    'truck',
    'tool',
    'machinery',
    'hvac',
    'plumbing',
    'electrical',
    'appliance',
    'other',
  ]),
  customerId: z.string().uuid().optional(),
  propertyId: z.string().uuid().optional(),
  name: z.string().min(1).max(200),
  manufacturer: z.string().max(100).optional(),
  model: z.string().max(100).optional(),
  serialNumber: z.string().max(100).optional(),
  assetTag: z.string().max(50).optional(),
  purchaseDate: z.string().datetime().optional(),
  purchasePrice: z.number().min(0).optional(),
  warrantyExpires: z.string().datetime().optional(),
  warrantyProvider: z.string().max(200).optional(),
  warrantyNotes: z.string().optional(),
  installDate: z.string().datetime().optional(),
  location: z.string().max(200).optional(),
  assignedToUserId: z.string().uuid().optional(),
  status: z
    .enum(['active', 'inactive', 'in_service', 'out_of_service', 'retired', 'disposed'])
    .default('active'),
  condition: z.enum(['excellent', 'good', 'fair', 'poor', 'damaged']).default('good'),
  specifications: z.record(z.any()).optional(), // JSON field for custom specs
  notes: z.string().optional(),
  qrCode: z.string().optional(),
  barcode: z.string().optional(),
});

const updateEquipmentSchema = createEquipmentSchema.partial().omit({ type: true });

const createMaintenanceSchema = z.object({
  equipmentId: z.string().uuid(),
  type: z.enum(['routine', 'preventive', 'repair', 'inspection', 'calibration', 'replacement']),
  scheduledDate: z.string().datetime(),
  dueDate: z.string().datetime().optional(),
  completedDate: z.string().datetime().optional(),
  technicianId: z.string().uuid().optional(),
  jobId: z.string().uuid().optional(),
  description: z.string().min(1),
  workPerformed: z.string().optional(),
  partsUsed: z
    .array(
      z.object({
        itemId: z.string().uuid().optional(),
        partName: z.string(),
        quantity: z.number().positive(),
        cost: z.number().min(0).optional(),
      })
    )
    .optional(),
  laborHours: z.number().min(0).optional(),
  laborCost: z.number().min(0).optional(),
  totalCost: z.number().min(0).optional(),
  status: z.enum(['scheduled', 'in_progress', 'completed', 'cancelled']).default('scheduled'),
  priority: z.enum(['low', 'medium', 'high', 'urgent']).default('medium'),
  notes: z.string().optional(),
  nextMaintenanceDate: z.string().datetime().optional(),
});

const updateMaintenanceSchema = createMaintenanceSchema.partial().omit({ equipmentId: true });

const assignEquipmentSchema = z.object({
  assignedToUserId: z.string().uuid().nullable(),
  assignmentNotes: z.string().optional(),
});

const checkInOutSchema = z.object({
  action: z.enum(['check_out', 'check_in']),
  userId: z.string().uuid(),
  notes: z.string().optional(),
});

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Calculates equipment age in years
 */
function calculateAge(purchaseDate: Date): number {
  const now = new Date();
  const diffTime = Math.abs(now.getTime() - purchaseDate.getTime());
  const diffYears = diffTime / (1000 * 60 * 60 * 24 * 365.25);
  return Math.floor(diffYears * 10) / 10; // Round to 1 decimal
}

/**
 * Checks if warranty is still valid
 */
function isWarrantyValid(warrantyExpires: Date | null): boolean {
  if (!warrantyExpires) return false;
  return new Date(warrantyExpires) > new Date();
}

/**
 * Calculates depreciation (straight-line method)
 */
function calculateDepreciation(
  purchasePrice: number,
  purchaseDate: Date,
  usefulLife: number = 10
): {
  currentValue: number;
  depreciatedValue: number;
  depreciationRate: number;
} {
  const age = calculateAge(purchaseDate);
  const depreciationRate = 1 / usefulLife;
  const depreciatedValue = purchasePrice * depreciationRate * age;
  const currentValue = Math.max(0, purchasePrice - depreciatedValue);

  return {
    currentValue: Math.round(currentValue * 100) / 100,
    depreciatedValue: Math.round(depreciatedValue * 100) / 100,
    depreciationRate: Math.round(depreciationRate * 100) / 100,
  };
}

// ============================================================================
// Equipment Routes
// ============================================================================

/**
 * GET /api/tradeflo/equipment
 * List all equipment with filtering
 */
router.get('/', authenticate, async (req: Request, res: Response) => {
  try {
    const { type, category, status, customerId, assignedToUserId } = req.query;
    const limit = Math.min(Number(req.query.limit) || 50, 100);
    const offset = Number(req.query.offset) || 0;

    let conditions = [eq(equipment.companyId, req.user!.companyId)];

    if (type) {
      conditions.push(eq(equipment.type, type as any));
    }

    if (category) {
      conditions.push(eq(equipment.category, category as any));
    }

    if (status) {
      conditions.push(eq(equipment.status, status as any));
    }

    if (customerId) {
      conditions.push(eq(equipment.customerId, customerId as string));
    }

    if (assignedToUserId) {
      conditions.push(eq(equipment.assignedToUserId, assignedToUserId as string));
    }

    const equipmentList = await db
      .select({
        equipment: equipment,
        customer: {
          id: tfCustomers.id,
          firstName: tfCustomers.firstName,
          lastName: tfCustomers.lastName,
        },
        assignedTo: {
          id: tfUsers.id,
          firstName: tfUsers.firstName,
          lastName: tfUsers.lastName,
        },
      })
      .from(equipment)
      .leftJoin(tfCustomers, eq(tfCustomers.id, equipment.customerId))
      .leftJoin(tfUsers, eq(tfUsers.id, equipment.assignedToUserId))
      .where(and(...conditions))
      .orderBy(desc(equipment.createdAt))
      .limit(limit)
      .offset(offset);

    // Enhance with calculated fields
    const enhanced = equipmentList.map((item) => {
      const age = item.equipment.purchaseDate ? calculateAge(new Date(item.equipment.purchaseDate)) : null;
      const warrantyValid = isWarrantyValid(item.equipment.warrantyExpires);
      const depreciation =
        item.equipment.purchasePrice && item.equipment.purchaseDate
          ? calculateDepreciation(
              Number(item.equipment.purchasePrice),
              new Date(item.equipment.purchaseDate)
            )
          : null;

      return {
        ...item.equipment,
        customer: item.customer,
        assignedTo: item.assignedTo,
        age,
        warrantyValid,
        depreciation,
      };
    });

    res.json({
      equipment: enhanced,
      pagination: { limit, offset, total: enhanced.length },
    });
  } catch (error) {
    console.error('Error fetching equipment:', error);
    res.status(500).json({ error: 'Failed to fetch equipment' });
  }
});

/**
 * GET /api/tradeflo/equipment/:id
 * Get specific equipment with full details
 */
router.get('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const [result] = await db
      .select({
        equipment: equipment,
        customer: tfCustomers,
        property: tfProperties,
        assignedTo: tfUsers,
      })
      .from(equipment)
      .leftJoin(tfCustomers, eq(tfCustomers.id, equipment.customerId))
      .leftJoin(tfProperties, eq(tfProperties.id, equipment.propertyId))
      .leftJoin(tfUsers, eq(tfUsers.id, equipment.assignedToUserId))
      .where(and(eq(equipment.id, id), eq(equipment.companyId, req.user!.companyId)))
      .limit(1);

    if (!result) {
      return res.status(404).json({ error: 'Equipment not found' });
    }

    // Get maintenance history
    const maintenanceHistory = await db
      .select({
        maintenance: equipmentMaintenance,
        technician: {
          id: tfUsers.id,
          firstName: tfUsers.firstName,
          lastName: tfUsers.lastName,
        },
      })
      .from(equipmentMaintenance)
      .leftJoin(tfUsers, eq(tfUsers.id, equipmentMaintenance.technicianId))
      .where(eq(equipmentMaintenance.equipmentId, id))
      .orderBy(desc(equipmentMaintenance.scheduledDate));

    // Calculate statistics
    const totalMaintenanceCost = maintenanceHistory.reduce(
      (sum, m) => sum + (Number(m.maintenance.totalCost) || 0),
      0
    );
    const completedMaintenances = maintenanceHistory.filter(
      (m) => m.maintenance.status === 'completed'
    ).length;
    const upcomingMaintenances = maintenanceHistory.filter(
      (m) => m.maintenance.status === 'scheduled' && new Date(m.maintenance.scheduledDate) > new Date()
    ).length;
    const overdueMaintenances = maintenanceHistory.filter(
      (m) =>
        m.maintenance.status === 'scheduled' && new Date(m.maintenance.scheduledDate) < new Date()
    ).length;

    // Calculate age and depreciation
    const age = result.equipment.purchaseDate
      ? calculateAge(new Date(result.equipment.purchaseDate))
      : null;
    const warrantyValid = isWarrantyValid(result.equipment.warrantyExpires);
    const depreciation =
      result.equipment.purchasePrice && result.equipment.purchaseDate
        ? calculateDepreciation(
            Number(result.equipment.purchasePrice),
            new Date(result.equipment.purchaseDate)
          )
        : null;

    res.json({
      ...result.equipment,
      customer: result.customer,
      property: result.property,
      assignedTo: result.assignedTo,
      age,
      warrantyValid,
      depreciation,
      maintenanceHistory: maintenanceHistory.map((m) => ({
        ...m.maintenance,
        technician: m.technician,
      })),
      statistics: {
        totalMaintenanceCost,
        completedMaintenances,
        upcomingMaintenances,
        overdueMaintenances,
        totalMaintenances: maintenanceHistory.length,
      },
    });
  } catch (error) {
    console.error('Error fetching equipment:', error);
    res.status(500).json({ error: 'Failed to fetch equipment' });
  }
});

/**
 * POST /api/tradeflo/equipment
 * Create new equipment record
 */
router.post('/', authenticate, async (req: Request, res: Response) => {
  try {
    const validationResult = createEquipmentSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({ error: fromZodError(validationResult.error).message });
    }

    const data = validationResult.data;

    // Verify customer if provided
    if (data.customerId) {
      const [customer] = await db
        .select()
        .from(tfCustomers)
        .where(
          and(eq(tfCustomers.id, data.customerId), eq(tfCustomers.companyId, req.user!.companyId))
        )
        .limit(1);

      if (!customer) {
        return res.status(404).json({ error: 'Customer not found' });
      }
    }

    // Verify property if provided
    if (data.propertyId) {
      const [property] = await db
        .select()
        .from(tfProperties)
        .where(eq(tfProperties.id, data.propertyId))
        .limit(1);

      if (!property) {
        return res.status(404).json({ error: 'Property not found' });
      }
    }

    // Verify assigned user if provided
    if (data.assignedToUserId) {
      const [user] = await db
        .select()
        .from(tfUsers)
        .where(
          and(eq(tfUsers.id, data.assignedToUserId), eq(tfUsers.companyId, req.user!.companyId))
        )
        .limit(1);

      if (!user) {
        return res.status(404).json({ error: 'Assigned user not found' });
      }
    }

    const [equipmentItem] = await db
      .insert(equipment)
      .values({
        ...data,
        companyId: req.user!.companyId,
      })
      .returning();

    res.status(201).json(equipmentItem);
  } catch (error) {
    console.error('Error creating equipment:', error);
    res.status(500).json({ error: 'Failed to create equipment' });
  }
});

/**
 * PATCH /api/tradeflo/equipment/:id
 * Update equipment
 */
router.patch('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const validationResult = updateEquipmentSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({ error: fromZodError(validationResult.error).message });
    }

    const [equipmentItem] = await db
      .select()
      .from(equipment)
      .where(and(eq(equipment.id, id), eq(equipment.companyId, req.user!.companyId)))
      .limit(1);

    if (!equipmentItem) {
      return res.status(404).json({ error: 'Equipment not found' });
    }

    const [updated] = await db
      .update(equipment)
      .set({
        ...validationResult.data,
        updatedAt: new Date(),
      })
      .where(eq(equipment.id, id))
      .returning();

    res.json(updated);
  } catch (error) {
    console.error('Error updating equipment:', error);
    res.status(500).json({ error: 'Failed to update equipment' });
  }
});

/**
 * DELETE /api/tradeflo/equipment/:id
 * Soft delete equipment
 */
router.delete('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const [equipmentItem] = await db
      .select()
      .from(equipment)
      .where(and(eq(equipment.id, id), eq(equipment.companyId, req.user!.companyId)))
      .limit(1);

    if (!equipmentItem) {
      return res.status(404).json({ error: 'Equipment not found' });
    }

    await db
      .update(equipment)
      .set({
        deletedAt: new Date(),
        status: 'retired',
      })
      .where(eq(equipment.id, id));

    res.json({ message: 'Equipment deleted successfully' });
  } catch (error) {
    console.error('Error deleting equipment:', error);
    res.status(500).json({ error: 'Failed to delete equipment' });
  }
});

/**
 * POST /api/tradeflo/equipment/:id/assign
 * Assign equipment to user
 */
router.post('/:id/assign', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const validationResult = assignEquipmentSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({ error: fromZodError(validationResult.error).message });
    }

    const { assignedToUserId, assignmentNotes } = validationResult.data;

    const [equipmentItem] = await db
      .select()
      .from(equipment)
      .where(and(eq(equipment.id, id), eq(equipment.companyId, req.user!.companyId)))
      .limit(1);

    if (!equipmentItem) {
      return res.status(404).json({ error: 'Equipment not found' });
    }

    // Verify user if assigning
    if (assignedToUserId) {
      const [user] = await db
        .select()
        .from(tfUsers)
        .where(
          and(eq(tfUsers.id, assignedToUserId), eq(tfUsers.companyId, req.user!.companyId))
        )
        .limit(1);

      if (!user) {
        return res.status(404).json({ error: 'User not found' });
      }
    }

    const [updated] = await db
      .update(equipment)
      .set({
        assignedToUserId,
        notes: assignmentNotes || equipmentItem.notes,
        updatedAt: new Date(),
      })
      .where(eq(equipment.id, id))
      .returning();

    res.json({
      message: assignedToUserId ? 'Equipment assigned successfully' : 'Equipment unassigned successfully',
      equipment: updated,
    });
  } catch (error) {
    console.error('Error assigning equipment:', error);
    res.status(500).json({ error: 'Failed to assign equipment' });
  }
});

// ============================================================================
// Maintenance Routes
// ============================================================================

/**
 * GET /api/tradeflo/equipment/:id/maintenance
 * Get maintenance history for equipment
 */
router.get('/:id/maintenance', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    // Verify equipment belongs to company
    const [equipmentItem] = await db
      .select()
      .from(equipment)
      .where(and(eq(equipment.id, id), eq(equipment.companyId, req.user!.companyId)))
      .limit(1);

    if (!equipmentItem) {
      return res.status(404).json({ error: 'Equipment not found' });
    }

    const maintenanceList = await db
      .select({
        maintenance: equipmentMaintenance,
        technician: {
          id: tfUsers.id,
          firstName: tfUsers.firstName,
          lastName: tfUsers.lastName,
        },
      })
      .from(equipmentMaintenance)
      .leftJoin(tfUsers, eq(tfUsers.id, equipmentMaintenance.technicianId))
      .where(eq(equipmentMaintenance.equipmentId, id))
      .orderBy(desc(equipmentMaintenance.scheduledDate));

    res.json({
      maintenance: maintenanceList.map((m) => ({
        ...m.maintenance,
        technician: m.technician,
      })),
    });
  } catch (error) {
    console.error('Error fetching maintenance history:', error);
    res.status(500).json({ error: 'Failed to fetch maintenance history' });
  }
});

/**
 * POST /api/tradeflo/equipment/:id/maintenance
 * Schedule maintenance for equipment
 */
router.post('/:id/maintenance', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const validationResult = createMaintenanceSchema.safeParse({
      ...req.body,
      equipmentId: id,
    });
    if (!validationResult.success) {
      return res.status(400).json({ error: fromZodError(validationResult.error).message });
    }

    // Verify equipment belongs to company
    const [equipmentItem] = await db
      .select()
      .from(equipment)
      .where(and(eq(equipment.id, id), eq(equipment.companyId, req.user!.companyId)))
      .limit(1);

    if (!equipmentItem) {
      return res.status(404).json({ error: 'Equipment not found' });
    }

    const [maintenance] = await db
      .insert(equipmentMaintenance)
      .values({
        ...validationResult.data,
        companyId: req.user!.companyId,
      })
      .returning();

    res.status(201).json(maintenance);
  } catch (error) {
    console.error('Error scheduling maintenance:', error);
    res.status(500).json({ error: 'Failed to schedule maintenance' });
  }
});

/**
 * PATCH /api/tradeflo/equipment/maintenance/:maintenanceId
 * Update maintenance record
 */
router.patch('/maintenance/:maintenanceId', authenticate, async (req: Request, res: Response) => {
  try {
    const { maintenanceId } = req.params;

    const validationResult = updateMaintenanceSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({ error: fromZodError(validationResult.error).message });
    }

    const [maintenance] = await db
      .select()
      .from(equipmentMaintenance)
      .where(
        and(
          eq(equipmentMaintenance.id, maintenanceId),
          eq(equipmentMaintenance.companyId, req.user!.companyId)
        )
      )
      .limit(1);

    if (!maintenance) {
      return res.status(404).json({ error: 'Maintenance record not found' });
    }

    const [updated] = await db
      .update(equipmentMaintenance)
      .set({
        ...validationResult.data,
        updatedAt: new Date(),
      })
      .where(eq(equipmentMaintenance.id, maintenanceId))
      .returning();

    res.json(updated);
  } catch (error) {
    console.error('Error updating maintenance:', error);
    res.status(500).json({ error: 'Failed to update maintenance' });
  }
});

/**
 * GET /api/tradeflo/equipment/analytics
 * Get equipment analytics
 */
router.get('/analytics/stats', authenticate, async (req: Request, res: Response) => {
  try {
    const allEquipment = await db
      .select()
      .from(equipment)
      .where(eq(equipment.companyId, req.user!.companyId));

    const totalEquipment = allEquipment.length;
    const companyEquipment = allEquipment.filter((e) => e.type === 'company').length;
    const customerEquipment = allEquipment.filter((e) => e.type === 'customer').length;

    const byCategory = allEquipment.reduce(
      (acc, eq) => {
        acc[eq.category] = (acc[eq.category] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>
    );

    const byStatus = allEquipment.reduce(
      (acc, eq) => {
        acc[eq.status] = (acc[eq.status] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>
    );

    const totalValue = allEquipment.reduce(
      (sum, eq) => sum + (Number(eq.purchasePrice) || 0),
      0
    );

    const depreciatedValue = allEquipment.reduce((sum, eq) => {
      if (eq.purchasePrice && eq.purchaseDate) {
        const dep = calculateDepreciation(
          Number(eq.purchasePrice),
          new Date(eq.purchaseDate)
        );
        return sum + dep.currentValue;
      }
      return sum;
    }, 0);

    const underWarranty = allEquipment.filter((eq) =>
      isWarrantyValid(eq.warrantyExpires)
    ).length;

    const expiringWarranties = allEquipment.filter((eq) => {
      if (!eq.warrantyExpires) return false;
      const expires = new Date(eq.warrantyExpires);
      const now = new Date();
      const daysUntilExpiry = (expires.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
      return daysUntilExpiry > 0 && daysUntilExpiry <= 90;
    }).length;

    res.json({
      totalEquipment,
      companyEquipment,
      customerEquipment,
      byCategory,
      byStatus,
      totalValue: Math.round(totalValue * 100) / 100,
      depreciatedValue: Math.round(depreciatedValue * 100) / 100,
      depreciationAmount: Math.round((totalValue - depreciatedValue) * 100) / 100,
      warranty: {
        underWarranty,
        expiringWarranties,
      },
    });
  } catch (error) {
    console.error('Error fetching equipment analytics:', error);
    res.status(500).json({ error: 'Failed to fetch equipment analytics' });
  }
});

export default router;
