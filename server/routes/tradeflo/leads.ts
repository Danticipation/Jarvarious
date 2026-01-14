/**
 * TradeFlo Leads API
 *
 * Multi-source lead capture and management:
 * - Google Local Services Ads (LSA)
 * - Thumbtack
 * - Angi (formerly HomeAdvisor/Angie's List)
 * - Website forms
 * - Phone calls
 * - Referrals
 *
 * Integrates with Command Center for:
 * - AI lead scoring
 * - Automated routing
 * - Follow-up sequences
 * - Conversion tracking
 */

import express, { Router, Request, Response } from 'express';
import { z } from 'zod';
import { db } from '../../db/index.js';
import { authenticate } from '../../middleware/auth.js';
import {
  leads,
  customers,
  users,
  jobs,
  estimates
} from '../../db/schema/tradeflo.js';
import { eq, and, desc, sql, gte, lte, inArray } from 'drizzle-orm';
import { commandCenterIntegration } from '../../services/tradeflo/CommandCenterIntegration.js';

const router: Router = express.Router();

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

const createLeadSchema = z.object({
  source: z.enum([
    'google_lsa',
    'google_ads',
    'thumbtack',
    'angi',
    'yelp',
    'facebook',
    'instagram',
    'website',
    'phone',
    'referral',
    'walk_in',
    'other'
  ]),
  sourceDetails: z.string().optional(),
  campaignId: z.string().optional(),

  // Contact info
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),

  // Address
  addressLine1: z.string().optional(),
  addressLine2: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  zipCode: z.string().optional(),

  // Job details
  tradeType: z.string().optional(),
  jobType: z.string().optional(),
  description: z.string().optional(),
  urgency: z.enum(['low', 'normal', 'high', 'emergency']).default('normal'),
  estimatedValue: z.number().optional(),

  // Referral info
  referredBy: z.string().uuid().optional(),

  // Metadata
  metadata: z.record(z.any()).optional(),
});

const updateLeadSchema = z.object({
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  addressLine1: z.string().optional(),
  city: z.string().optional(),
  state: z.string().optional(),
  zipCode: z.string().optional(),
  tradeType: z.string().optional(),
  jobType: z.string().optional(),
  description: z.string().optional(),
  urgency: z.enum(['low', 'normal', 'high', 'emergency']).optional(),
  estimatedValue: z.number().optional(),
  status: z.enum(['new', 'contacted', 'qualified', 'estimate_scheduled', 'won', 'lost']).optional(),
  statusReason: z.string().optional(),
  assignedToId: z.string().uuid().optional(),
  nextFollowUpAt: z.string().datetime().optional(),
});

const convertLeadSchema = z.object({
  createCustomer: z.boolean().default(true),
  createJob: z.boolean().default(false),
  createEstimate: z.boolean().default(false),
  jobDetails: z.object({
    tradeType: z.string(),
    jobType: z.string(),
    description: z.string(),
    scheduledStartTime: z.string().datetime().optional(),
  }).optional(),
});

const qualifyLeadSchema = z.object({
  includeRecommendations: z.boolean().default(true),
});

// ============================================================================
// LEAD MANAGEMENT
// ============================================================================

/**
 * List leads with filtering and pagination
 * GET /api/tradeflo/leads
 */
router.get('/', authenticate, async (req: Request, res: Response) => {
  try {
    const companyId = req.user!.companyId;
    const {
      status,
      source,
      assignedToId,
      minScore,
      urgency,
      dateFrom,
      dateTo,
      limit = 50,
      offset = 0,
    } = req.query;

    let query = db
      .select()
      .from(leads)
      .where(eq(leads.companyId, companyId))
      .$dynamic();

    if (status) {
      query = query.where(eq(leads.status, status as string));
    }
    if (source) {
      query = query.where(eq(leads.source, source as any));
    }
    if (assignedToId) {
      query = query.where(eq(leads.assignedToId, assignedToId as string));
    }
    if (minScore) {
      query = query.where(gte(leads.aiScore, Number(minScore)));
    }
    if (urgency) {
      query = query.where(eq(leads.urgency, urgency as any));
    }
    if (dateFrom) {
      query = query.where(gte(leads.createdAt, new Date(dateFrom as string)));
    }
    if (dateTo) {
      query = query.where(lte(leads.createdAt, new Date(dateTo as string)));
    }

    const allLeads = await query
      .orderBy(desc(leads.createdAt))
      .limit(Number(limit))
      .offset(Number(offset));

    // Get total count
    const countResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(leads)
      .where(eq(leads.companyId, companyId));

    res.json({
      leads: allLeads,
      pagination: {
        total: countResult[0].count,
        limit: Number(limit),
        offset: Number(offset),
      }
    });

  } catch (error) {
    console.error('List leads error:', error);
    res.status(500).json({
      error: 'Failed to list leads',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Get lead by ID
 * GET /api/tradeflo/leads/:id
 */
router.get('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const companyId = req.user!.companyId;

    const lead = await db
      .select()
      .from(leads)
      .where(
        and(
          eq(leads.id, id),
          eq(leads.companyId, companyId)
        )
      )
      .limit(1);

    if (lead.length === 0) {
      return res.status(404).json({ error: 'Lead not found' });
    }

    // Get Command Center lead score if available
    try {
      const leadScore = await commandCenterIntegration.getLeadScore(id);
      res.json({
        ...lead[0],
        commandCenterScore: leadScore
      });
    } catch (error) {
      // If Command Center integration fails, still return lead data
      res.json(lead[0]);
    }

  } catch (error) {
    console.error('Get lead error:', error);
    res.status(500).json({
      error: 'Failed to get lead',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Create lead
 * POST /api/tradeflo/leads
 */
router.post('/', authenticate, async (req: Request, res: Response) => {
  try {
    const validation = createLeadSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: validation.error.errors
      });
    }

    const companyId = req.user!.companyId;
    const leadData = validation.data;

    // Create lead in TradeFlo
    const newLead = await db
      .insert(leads)
      .values({
        companyId,
        ...leadData,
      })
      .returning();

    // Push to Command Center for scoring and routing
    try {
      await commandCenterIntegration.pushLeadToCommandCenter({
        id: newLead[0].id,
        companyId,
        ...leadData
      });
    } catch (error) {
      console.error('Failed to push lead to Command Center:', error);
      // Continue anyway - lead is created in TradeFlo
    }

    res.status(201).json(newLead[0]);

  } catch (error) {
    console.error('Create lead error:', error);
    res.status(500).json({
      error: 'Failed to create lead',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Update lead
 * PATCH /api/tradeflo/leads/:id
 */
router.patch('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const companyId = req.user!.companyId;

    const validation = updateLeadSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: validation.error.errors
      });
    }

    const updated = await db
      .update(leads)
      .set({
        ...validation.data,
        updatedAt: new Date()
      })
      .where(
        and(
          eq(leads.id, id),
          eq(leads.companyId, companyId)
        )
      )
      .returning();

    if (updated.length === 0) {
      return res.status(404).json({ error: 'Lead not found' });
    }

    // Sync status to Command Center if status changed
    if (validation.data.status) {
      try {
        await commandCenterIntegration.syncLeadStatus(id, validation.data.status, 'to_cc');
      } catch (error) {
        console.error('Failed to sync lead status to Command Center:', error);
      }
    }

    res.json(updated[0]);

  } catch (error) {
    console.error('Update lead error:', error);
    res.status(500).json({
      error: 'Failed to update lead',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Delete lead (soft delete)
 * DELETE /api/tradeflo/leads/:id
 */
router.delete('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const companyId = req.user!.companyId;

    const deleted = await db
      .update(leads)
      .set({ deletedAt: new Date() })
      .where(
        and(
          eq(leads.id, id),
          eq(leads.companyId, companyId)
        )
      )
      .returning();

    if (deleted.length === 0) {
      return res.status(404).json({ error: 'Lead not found' });
    }

    res.status(204).send();

  } catch (error) {
    console.error('Delete lead error:', error);
    res.status(500).json({
      error: 'Failed to delete lead',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// ============================================================================
// LEAD CONVERSION & QUALIFICATION
// ============================================================================

/**
 * Convert lead to customer (and optionally create job/estimate)
 * POST /api/tradeflo/leads/:id/convert
 */
router.post('/:id/convert', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const companyId = req.user!.companyId;

    const validation = convertLeadSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: validation.error.errors
      });
    }

    // Get lead
    const lead = await db
      .select()
      .from(leads)
      .where(
        and(
          eq(leads.id, id),
          eq(leads.companyId, companyId)
        )
      )
      .limit(1);

    if (lead.length === 0) {
      return res.status(404).json({ error: 'Lead not found' });
    }

    const leadData = lead[0];
    const { createCustomer, createJob, createEstimate, jobDetails } = validation.data;

    let customerId: string | null = null;
    let jobId: string | null = null;
    let estimateId: string | null = null;

    // Create customer
    if (createCustomer) {
      const newCustomer = await db
        .insert(customers)
        .values({
          companyId,
          firstName: leadData.firstName,
          lastName: leadData.lastName,
          email: leadData.email,
          phone: leadData.phone,
          addressLine1: leadData.addressLine1,
          city: leadData.city,
          state: leadData.state,
          zipCode: leadData.zipCode,
          source: leadData.source,
          sourceDetails: leadData.sourceDetails,
          referredBy: leadData.referredBy,
        })
        .returning();

      customerId = newCustomer[0].id;
    }

    // Create job if requested
    if (createJob && jobDetails && customerId) {
      const newJob = await db
        .insert(jobs)
        .values({
          companyId,
          customerId,
          jobNumber: `JOB-${Date.now()}`,
          name: `${jobDetails.jobType} - ${leadData.firstName} ${leadData.lastName}`,
          description: jobDetails.description,
          tradeType: jobDetails.tradeType as any,
          jobType: jobDetails.jobType as any,
          status: 'pending',
          scheduledStartTime: jobDetails.scheduledStartTime ? new Date(jobDetails.scheduledStartTime) : undefined,
        })
        .returning();

      jobId = newJob[0].id;
    }

    // Create estimate if requested
    if (createEstimate && customerId) {
      const newEstimate = await db
        .insert(estimates)
        .values({
          companyId,
          customerId,
          estimateNumber: `EST-${Date.now()}`,
          name: `${leadData.jobType || 'Service'} Estimate`,
          description: leadData.description,
          tradeType: leadData.tradeType as any,
          status: 'draft',
          options: [], // Will be filled in by estimator
        })
        .returning();

      estimateId = newEstimate[0].id;
    }

    // Update lead status to "won"
    await db
      .update(leads)
      .set({
        status: 'won',
        convertedToCustomerId: customerId,
        convertedToJobId: jobId,
        convertedAt: new Date(),
        updatedAt: new Date()
      })
      .where(eq(leads.id, id));

    res.json({
      success: true,
      customerId,
      jobId,
      estimateId,
      message: 'Lead converted successfully'
    });

  } catch (error) {
    console.error('Convert lead error:', error);
    res.status(500).json({
      error: 'Failed to convert lead',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * AI qualify lead (get Command Center lead score + recommendations)
 * POST /api/tradeflo/leads/:id/qualify
 */
router.post('/:id/qualify', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const companyId = req.user!.companyId;

    const validation = qualifyLeadSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: validation.error.errors
      });
    }

    // Get lead
    const lead = await db
      .select()
      .from(leads)
      .where(
        and(
          eq(leads.id, id),
          eq(leads.companyId, companyId)
        )
      )
      .limit(1);

    if (lead.length === 0) {
      return res.status(404).json({ error: 'Lead not found' });
    }

    // Get Command Center AI lead score
    const leadScore = await commandCenterIntegration.getLeadScore(id);

    // Update lead with AI score
    await db
      .update(leads)
      .set({
        aiScore: leadScore.score,
        aiScoreBreakdown: leadScore.breakdown as any,
        updatedAt: new Date()
      })
      .where(eq(leads.id, id));

    res.json({
      leadId: id,
      score: leadScore.score,
      breakdown: leadScore.breakdown,
      recommendation: leadScore.recommendation,
      priority: leadScore.priority,
      suggestedActions: [
        leadScore.priority === 'high' || leadScore.priority === 'critical'
          ? 'Contact immediately - high conversion probability'
          : 'Schedule follow-up within 24 hours',
        leadScore.score > 80
          ? 'Offer premium service options'
          : 'Start with Good/Better pricing options',
        'Add to automated follow-up sequence'
      ]
    });

  } catch (error) {
    console.error('Qualify lead error:', error);
    res.status(500).json({
      error: 'Failed to qualify lead',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// ============================================================================
// LEAD SOURCE WEBHOOKS
// ============================================================================

/**
 * Google Local Services Ads webhook
 * POST /api/tradeflo/leads/webhook/google-lsa
 */
router.post('/webhook/google-lsa', async (req: Request, res: Response) => {
  try {
    // TODO: Implement Google LSA webhook handler
    // Verify webhook signature
    // Parse lead data
    // Create lead in TradeFlo
    // Push to Command Center for scoring
    // Trigger automated follow-up

    console.log('Google LSA webhook received:', req.body);
    res.json({ received: true });

  } catch (error) {
    console.error('Google LSA webhook error:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

/**
 * Thumbtack webhook
 * POST /api/tradeflo/leads/webhook/thumbtack
 */
router.post('/webhook/thumbtack', async (req: Request, res: Response) => {
  try {
    // TODO: Implement Thumbtack webhook handler
    console.log('Thumbtack webhook received:', req.body);
    res.json({ received: true });

  } catch (error) {
    console.error('Thumbtack webhook error:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

/**
 * Angi (HomeAdvisor) webhook
 * POST /api/tradeflo/leads/webhook/angi
 */
router.post('/webhook/angi', async (req: Request, res: Response) => {
  try {
    // TODO: Implement Angi webhook handler
    console.log('Angi webhook received:', req.body);
    res.json({ received: true });

  } catch (error) {
    console.error('Angi webhook error:', error);
    res.status(500).json({ error: 'Webhook processing failed' });
  }
});

// ============================================================================
// LEAD ANALYTICS
// ============================================================================

/**
 * Get lead source statistics
 * GET /api/tradeflo/leads/sources/stats
 */
router.get('/sources/stats', authenticate, async (req: Request, res: Response) => {
  try {
    const companyId = req.user!.companyId;
    const { dateFrom, dateTo } = req.query;

    // Get lead counts by source
    let query = db
      .select({
        source: leads.source,
        count: sql<number>`count(*)`,
        avgScore: sql<number>`avg(${leads.aiScore})`,
        wonCount: sql<number>`count(*) filter (where status = 'won')`,
        totalValue: sql<number>`sum(${leads.estimatedValue})`,
      })
      .from(leads)
      .where(eq(leads.companyId, companyId))
      .groupBy(leads.source)
      .$dynamic();

    if (dateFrom) {
      query = query.where(gte(leads.createdAt, new Date(dateFrom as string)));
    }
    if (dateTo) {
      query = query.where(lte(leads.createdAt, new Date(dateTo as string)));
    }

    const stats = await query;

    // Calculate conversion rates
    const statsWithConversion = stats.map(stat => ({
      ...stat,
      conversionRate: stat.count > 0 ? (stat.wonCount / stat.count * 100).toFixed(1) : '0.0',
      avgValue: stat.wonCount > 0 ? (stat.totalValue / stat.wonCount).toFixed(0) : '0'
    }));

    res.json({
      sources: statsWithConversion,
      total: {
        leads: stats.reduce((sum, s) => sum + s.count, 0),
        won: stats.reduce((sum, s) => sum + s.wonCount, 0),
        value: stats.reduce((sum, s) => sum + s.totalValue, 0)
      }
    });

  } catch (error) {
    console.error('Lead source stats error:', error);
    res.status(500).json({
      error: 'Failed to get lead source stats',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;
