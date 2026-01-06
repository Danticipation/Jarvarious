/**
 * TradeFlo Jobs API
 *
 * Handles complete job lifecycle from scheduling to completion
 *
 * Features:
 * - Job CRUD operations
 * - Create from estimate
 * - Technician assignment and dispatch
 * - Schedule management
 * - Status workflow (scheduled → in_progress → completed → invoiced)
 * - Photos and notes
 * - Time tracking
 * - Invoice generation trigger
 *
 * Security:
 * - JWT authentication required
 * - Tenant isolation enforced
 * - Role-based access control
 */

import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { db } from '../../db/tradeflo';
import {
  jobs,
  jobTechnicians,
  customers,
  properties,
  tfUsers,
  estimates,
  type Job,
} from '../../db/schema/tradeflo';
import { eq, and, isNull, or, gte, lte, sql, desc, inArray } from 'drizzle-orm';
import { authenticate, requireRole } from '../../middleware/auth.tradeflo';
import { fromZodError } from 'zod-validation-error';

const router = Router();

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

const createJobSchema = z.object({
  customerId: z.string().uuid(),
  propertyId: z.string().uuid(),
  estimateId: z.string().uuid().optional(),
  title: z.string().min(1).max(255),
  description: z.string().max(2000).optional(),
  jobType: z.enum(['installation', 'repair', 'maintenance', 'inspection', 'emergency', 'consultation', 'other']),
  priority: z.enum(['low', 'normal', 'high', 'urgent']).default('normal'),

  // Scheduling
  scheduledStart: z.string().datetime(),
  scheduledEnd: z.string().datetime(),
  estimatedDuration: z.number().min(15).max(480).optional(), // minutes

  // Assignment
  technicianIds: z.array(z.string().uuid()).min(1, 'At least one technician required'),

  // Details
  specialInstructions: z.string().max(1000).optional(),
  internalNotes: z.string().max(2000).optional(),
  requiredEquipment: z.array(z.string()).default([]),
});

const updateJobSchema = z.object({
  title: z.string().min(1).max(255).optional(),
  description: z.string().max(2000).optional(),
  priority: z.enum(['low', 'normal', 'high', 'urgent']).optional(),
  scheduledStart: z.string().datetime().optional(),
  scheduledEnd: z.string().datetime().optional(),
  estimatedDuration: z.number().min(15).max(480).optional(),
  specialInstructions: z.string().max(1000).optional(),
  internalNotes: z.string().max(2000).optional(),
  requiredEquipment: z.array(z.string()).optional(),
});

const assignTechniciansSchema = z.object({
  technicianIds: z.array(z.string().uuid()).min(1),
});

const updateStatusSchema = z.object({
  status: z.enum(['scheduled', 'dispatched', 'in_progress', 'on_hold', 'completed', 'cancelled']),
  notes: z.string().max(1000).optional(),
});

const addPhotoSchema = z.object({
  photoUrl: z.string().url(),
  caption: z.string().max(255).optional(),
  category: z.enum(['before', 'progress', 'after', 'issue', 'other']).default('other'),
});

const addNoteSchema = z.object({
  note: z.string().min(1).max(2000),
  isInternal: z.boolean().default(false),
});

const createFromEstimateSchema = z.object({
  estimateId: z.string().uuid(),
  scheduledStart: z.string().datetime(),
  scheduledEnd: z.string().datetime(),
  technicianIds: z.array(z.string().uuid()).min(1),
  specialInstructions: z.string().max(1000).optional(),
});

const searchJobsSchema = z.object({
  customerId: z.string().uuid().optional(),
  technicianId: z.string().uuid().optional(),
  status: z.enum(['scheduled', 'dispatched', 'in_progress', 'on_hold', 'completed', 'cancelled', 'invoiced']).optional(),
  jobType: z.enum(['installation', 'repair', 'maintenance', 'inspection', 'emergency', 'consultation', 'other']).optional(),
  priority: z.enum(['low', 'normal', 'high', 'urgent']).optional(),
  startDate: z.string().datetime().optional(),
  endDate: z.string().datetime().optional(),
  limit: z.number().min(1).max(100).default(50),
  offset: z.number().min(0).default(0),
});

// ============================================================================
// ENDPOINTS
// ============================================================================

/**
 * GET /api/tradeflo/jobs
 * List jobs with filtering
 */
router.get('/', authenticate, async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Parse query parameters
    const validationResult = searchJobsSchema.safeParse(req.query);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const {
      customerId,
      technicianId,
      status,
      jobType,
      priority,
      startDate,
      endDate,
      limit,
      offset,
    } = validationResult.data;

    // Build where conditions
    const conditions = [
      eq(jobs.companyId, req.user.companyId),
      isNull(jobs.deletedAt),
    ];

    if (customerId) {
      conditions.push(eq(jobs.customerId, customerId));
    }

    if (status) {
      conditions.push(eq(jobs.status, status));
    }

    if (jobType) {
      conditions.push(eq(jobs.jobType, jobType));
    }

    if (priority) {
      conditions.push(eq(jobs.priority, priority));
    }

    if (startDate) {
      conditions.push(gte(jobs.scheduledStart, new Date(startDate)));
    }

    if (endDate) {
      conditions.push(lte(jobs.scheduledEnd, new Date(endDate)));
    }

    // Fetch jobs with customer info
    let query = db
      .select({
        id: jobs.id,
        jobNumber: jobs.jobNumber,
        title: jobs.title,
        description: jobs.description,
        customerId: jobs.customerId,
        propertyId: jobs.propertyId,
        estimateId: jobs.estimateId,
        status: jobs.status,
        jobType: jobs.jobType,
        priority: jobs.priority,
        scheduledStart: jobs.scheduledStart,
        scheduledEnd: jobs.scheduledEnd,
        actualStart: jobs.actualStart,
        actualEnd: jobs.actualEnd,
        createdAt: jobs.createdAt,

        // Customer info
        customerName: sql<string>`${customers.firstName} || ' ' || ${customers.lastName}`,
        customerEmail: customers.email,
      })
      .from(jobs)
      .innerJoin(customers, eq(jobs.customerId, customers.id))
      .where(and(...conditions))
      .limit(limit)
      .offset(offset)
      .orderBy(desc(jobs.scheduledStart));

    const jobList = await query;

    // If filtering by technician, get jobs assigned to that technician
    if (technicianId) {
      const techJobIds = await db
        .select({ jobId: jobTechnicians.jobId })
        .from(jobTechnicians)
        .where(
          and(
            eq(jobTechnicians.technicianId, technicianId),
            isNull(jobTechnicians.deletedAt)
          )
        );

      const jobIds = techJobIds.map(tj => tj.jobId);

      if (jobIds.length === 0) {
        return res.json({
          jobs: [],
          pagination: { total: 0, limit, offset, hasMore: false },
        });
      }
    }

    // Get total count
    const [countResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(jobs)
      .where(and(...conditions));

    res.json({
      jobs: jobList,
      pagination: {
        total: countResult.count,
        limit,
        offset,
        hasMore: offset + limit < countResult.count,
      },
    });
  } catch (error) {
    console.error('Error fetching jobs:', error);
    res.status(500).json({ error: 'Failed to fetch jobs' });
  }
});

/**
 * GET /api/tradeflo/jobs/:id
 * Get specific job with all details
 */
router.get('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Fetch job
    const [job] = await db
      .select()
      .from(jobs)
      .where(
        and(
          eq(jobs.id, id),
          eq(jobs.companyId, req.user.companyId),
          isNull(jobs.deletedAt)
        )
      )
      .limit(1);

    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    // Fetch assigned technicians
    const assignedTechs = await db
      .select({
        id: jobTechnicians.id,
        technicianId: jobTechnicians.technicianId,
        role: jobTechnicians.role,
        assignedAt: jobTechnicians.assignedAt,

        // Technician info
        firstName: tfUsers.firstName,
        lastName: tfUsers.lastName,
        email: tfUsers.email,
        phone: tfUsers.phone,
        photoUrl: tfUsers.photoUrl,
      })
      .from(jobTechnicians)
      .innerJoin(tfUsers, eq(jobTechnicians.technicianId, tfUsers.id))
      .where(
        and(
          eq(jobTechnicians.jobId, id),
          isNull(jobTechnicians.deletedAt)
        )
      );

    // Fetch customer and property
    const [customer] = await db
      .select()
      .from(customers)
      .where(eq(customers.id, job.customerId))
      .limit(1);

    const [property] = await db
      .select()
      .from(properties)
      .where(eq(properties.id, job.propertyId))
      .limit(1);

    res.json({
      ...job,
      technicians: assignedTechs,
      customer,
      property,
    });
  } catch (error) {
    console.error('Error fetching job:', error);
    res.status(500).json({ error: 'Failed to fetch job' });
  }
});

/**
 * POST /api/tradeflo/jobs
 * Create new job
 */
router.post('/', authenticate, async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Validate request body
    const validationResult = createJobSchema.safeParse(req.body);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const {
      customerId,
      propertyId,
      estimateId,
      title,
      description,
      jobType,
      priority,
      scheduledStart,
      scheduledEnd,
      estimatedDuration,
      technicianIds,
      specialInstructions,
      internalNotes,
      requiredEquipment,
    } = validationResult.data;

    // Verify customer and property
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

    // Verify technicians exist
    const techs = await db
      .select()
      .from(tfUsers)
      .where(
        and(
          inArray(tfUsers.id, technicianIds),
          eq(tfUsers.companyId, req.user.companyId),
          eq(tfUsers.isTechnician, true),
          isNull(tfUsers.deletedAt)
        )
      );

    if (techs.length !== technicianIds.length) {
      return res.status(400).json({ error: 'One or more technicians not found' });
    }

    // Generate job number
    const [latestJob] = await db
      .select({ jobNumber: jobs.jobNumber })
      .from(jobs)
      .where(eq(jobs.companyId, req.user.companyId))
      .orderBy(desc(jobs.createdAt))
      .limit(1);

    const nextNumber = latestJob
      ? parseInt(latestJob.jobNumber.replace(/\D/g, '')) + 1
      : 1000;
    const jobNumber = `JOB-${nextNumber}`;

    // Create job
    const [newJob] = await db
      .insert(jobs)
      .values({
        companyId: req.user.companyId,
        customerId,
        propertyId,
        estimateId,
        jobNumber,
        title,
        description,
        jobType: jobType as any,
        priority: priority as any,
        status: 'scheduled',
        scheduledStart: new Date(scheduledStart),
        scheduledEnd: new Date(scheduledEnd),
        estimatedDuration,
        specialInstructions,
        internalNotes,
        requiredEquipment,
        createdBy: req.user.id,
      })
      .returning();

    // Assign technicians
    const techAssignments = technicianIds.map((techId, index) => ({
      jobId: newJob.id,
      technicianId: techId,
      role: index === 0 ? ('lead' as const) : ('assistant' as const),
    }));

    await db.insert(jobTechnicians).values(techAssignments);

    res.status(201).json(newJob);
  } catch (error) {
    console.error('Error creating job:', error);
    res.status(500).json({ error: 'Failed to create job' });
  }
});

/**
 * POST /api/tradeflo/jobs/from-estimate
 * Create job from approved estimate
 */
router.post('/from-estimate', authenticate, async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Validate request body
    const validationResult = createFromEstimateSchema.safeParse(req.body);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const { estimateId, scheduledStart, scheduledEnd, technicianIds, specialInstructions } =
      validationResult.data;

    // Fetch estimate
    const [estimate] = await db
      .select()
      .from(estimates)
      .where(
        and(
          eq(estimates.id, estimateId),
          eq(estimates.companyId, req.user.companyId),
          isNull(estimates.deletedAt)
        )
      )
      .limit(1);

    if (!estimate) {
      return res.status(404).json({ error: 'Estimate not found' });
    }

    if (estimate.status !== 'approved') {
      return res.status(400).json({ error: 'Only approved estimates can be converted to jobs' });
    }

    // Check if job already exists for this estimate
    const [existingJob] = await db
      .select()
      .from(jobs)
      .where(
        and(
          eq(jobs.estimateId, estimateId),
          isNull(jobs.deletedAt)
        )
      )
      .limit(1);

    if (existingJob) {
      return res.status(409).json({ error: 'Job already exists for this estimate' });
    }

    // Create job from estimate
    const jobData = {
      customerId: estimate.customerId,
      propertyId: estimate.propertyId,
      estimateId: estimate.id,
      title: estimate.title,
      description: estimate.description || '',
      jobType: 'installation' as const, // Default, can be customized
      priority: 'normal' as const,
      scheduledStart: new Date(scheduledStart),
      scheduledEnd: new Date(scheduledEnd),
      technicianIds,
      specialInstructions,
    };

    // Use the regular create job logic
    const createResponse = await fetch(`${req.protocol}://${req.get('host')}/api/tradeflo/jobs`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: req.headers.authorization!,
      },
      body: JSON.stringify(jobData),
    });

    const newJob = await createResponse.json();

    res.status(201).json(newJob);
  } catch (error) {
    console.error('Error creating job from estimate:', error);
    res.status(500).json({ error: 'Failed to create job from estimate' });
  }
});

/**
 * PATCH /api/tradeflo/jobs/:id
 * Update job details
 */
router.patch('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Validate request body
    const validationResult = updateJobSchema.safeParse(req.body);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const data = validationResult.data;

    // Check if job exists
    const [existingJob] = await db
      .select()
      .from(jobs)
      .where(
        and(
          eq(jobs.id, id),
          eq(jobs.companyId, req.user.companyId),
          isNull(jobs.deletedAt)
        )
      )
      .limit(1);

    if (!existingJob) {
      return res.status(404).json({ error: 'Job not found' });
    }

    // Don't allow editing completed/cancelled/invoiced jobs
    if (['completed', 'cancelled', 'invoiced'].includes(existingJob.status)) {
      return res.status(400).json({ error: 'Cannot edit completed, cancelled, or invoiced jobs' });
    }

    // Update job
    const [updatedJob] = await db
      .update(jobs)
      .set({
        ...data,
        scheduledStart: data.scheduledStart ? new Date(data.scheduledStart) : undefined,
        scheduledEnd: data.scheduledEnd ? new Date(data.scheduledEnd) : undefined,
        updatedAt: new Date(),
      })
      .where(eq(jobs.id, id))
      .returning();

    res.json(updatedJob);
  } catch (error) {
    console.error('Error updating job:', error);
    res.status(500).json({ error: 'Failed to update job' });
  }
});

/**
 * PUT /api/tradeflo/jobs/:id/technicians
 * Update assigned technicians
 */
router.put('/:id/technicians', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Validate request body
    const validationResult = assignTechniciansSchema.safeParse(req.body);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const { technicianIds } = validationResult.data;

    // Check if job exists
    const [job] = await db
      .select()
      .from(jobs)
      .where(
        and(
          eq(jobs.id, id),
          eq(jobs.companyId, req.user.companyId),
          isNull(jobs.deletedAt)
        )
      )
      .limit(1);

    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    // Verify technicians exist
    const techs = await db
      .select()
      .from(tfUsers)
      .where(
        and(
          inArray(tfUsers.id, technicianIds),
          eq(tfUsers.companyId, req.user.companyId),
          eq(tfUsers.isTechnician, true),
          isNull(tfUsers.deletedAt)
        )
      );

    if (techs.length !== technicianIds.length) {
      return res.status(400).json({ error: 'One or more technicians not found' });
    }

    // Remove existing assignments (soft delete)
    await db
      .update(jobTechnicians)
      .set({ deletedAt: new Date() })
      .where(eq(jobTechnicians.jobId, id));

    // Create new assignments
    const techAssignments = technicianIds.map((techId, index) => ({
      jobId: id,
      technicianId: techId,
      role: index === 0 ? ('lead' as const) : ('assistant' as const),
    }));

    await db.insert(jobTechnicians).values(techAssignments);

    res.json({ message: 'Technicians updated successfully', technicianIds });
  } catch (error) {
    console.error('Error updating technicians:', error);
    res.status(500).json({ error: 'Failed to update technicians' });
  }
});

/**
 * POST /api/tradeflo/jobs/:id/status
 * Update job status (workflow transition)
 */
router.post('/:id/status', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Validate request body
    const validationResult = updateStatusSchema.safeParse(req.body);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const { status, notes } = validationResult.data;

    // Check if job exists
    const [job] = await db
      .select()
      .from(jobs)
      .where(
        and(
          eq(jobs.id, id),
          eq(jobs.companyId, req.user.companyId),
          isNull(jobs.deletedAt)
        )
      )
      .limit(1);

    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    // Status transition logic
    const updateData: any = {
      status,
      updatedAt: new Date(),
    };

    if (status === 'in_progress' && !job.actualStart) {
      updateData.actualStart = new Date();
    }

    if (status === 'completed' && !job.actualEnd) {
      updateData.actualEnd = new Date();
      updateData.completedBy = req.user.id;
    }

    if (notes) {
      updateData.internalNotes = job.internalNotes
        ? `${job.internalNotes}\n\n[${new Date().toISOString()}] ${notes}`
        : notes;
    }

    // Update job
    const [updatedJob] = await db
      .update(jobs)
      .set(updateData)
      .where(eq(jobs.id, id))
      .returning();

    res.json(updatedJob);
  } catch (error) {
    console.error('Error updating job status:', error);
    res.status(500).json({ error: 'Failed to update job status' });
  }
});

/**
 * POST /api/tradeflo/jobs/:id/photos
 * Add photo to job
 */
router.post('/:id/photos', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Validate request body
    const validationResult = addPhotoSchema.safeParse(req.body);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const { photoUrl, caption, category } = validationResult.data;

    // Check if job exists
    const [job] = await db
      .select()
      .from(jobs)
      .where(
        and(
          eq(jobs.id, id),
          eq(jobs.companyId, req.user.companyId),
          isNull(jobs.deletedAt)
        )
      )
      .limit(1);

    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    // Add photo to array
    const photos = job.photos || [];
    photos.push({
      url: photoUrl,
      caption,
      category,
      uploadedBy: req.user.id,
      uploadedAt: new Date().toISOString(),
    });

    // Update job
    await db
      .update(jobs)
      .set({
        photos,
        updatedAt: new Date(),
      })
      .where(eq(jobs.id, id));

    res.json({ message: 'Photo added successfully', photos });
  } catch (error) {
    console.error('Error adding photo:', error);
    res.status(500).json({ error: 'Failed to add photo' });
  }
});

/**
 * DELETE /api/tradeflo/jobs/:id
 * Soft delete job (only if not completed/invoiced)
 */
router.delete('/:id', authenticate, requireRole('owner', 'admin'), async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Check if job exists
    const [job] = await db
      .select()
      .from(jobs)
      .where(
        and(
          eq(jobs.id, id),
          eq(jobs.companyId, req.user.companyId),
          isNull(jobs.deletedAt)
        )
      )
      .limit(1);

    if (!job) {
      return res.status(404).json({ error: 'Job not found' });
    }

    // Don't allow deleting completed/invoiced jobs
    if (['completed', 'invoiced'].includes(job.status)) {
      return res.status(400).json({ error: 'Cannot delete completed or invoiced jobs' });
    }

    // Soft delete job
    await db
      .update(jobs)
      .set({
        status: 'cancelled',
        deletedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(jobs.id, id));

    res.status(204).send();
  } catch (error) {
    console.error('Error deleting job:', error);
    res.status(500).json({ error: 'Failed to delete job' });
  }
});

// ============================================================================
// EXPORTS
// ============================================================================

export default router;
