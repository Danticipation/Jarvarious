/**
 * TradeFlo AI Services API
 *
 * Comprehensive AI services for trade businesses:
 * - AI Receptionist (voice agent, call handling, scheduling)
 * - AI Dispatcher (route optimization, technician matching)
 * - AI Estimator (photo analysis, estimate generation)
 * - AI Copilot (natural language commands, proactive suggestions)
 * - AI Coach (real-time coaching, performance feedback)
 *
 * Integrations:
 * - OpenAI GPT-4o (reasoning, function calling)
 * - Anthropic Claude (complex analysis)
 * - ElevenLabs (voice synthesis)
 * - Whisper/Deepgram (speech-to-text)
 * - Twilio (voice/SMS)
 */

import express, { Router, Request, Response } from 'express';
import { z } from 'zod';
import { db } from '../../db/index.js';
import { authenticate } from '../../middleware/auth.js';
import {
  aiAgents,
  aiConversations,
  jobs,
  customers,
  users,
  estimates,
  knowledgeBases,
  scheduleSlots,
  pricebookServices,
  pricebookParts
} from '../../db/schema/tradeflo.js';
import { eq, and, desc, sql, inArray } from 'drizzle-orm';

const router: Router = express.Router();

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

interface ConversationMessage {
  role: 'system' | 'user' | 'assistant' | 'function';
  content: string;
  name?: string;
  function_call?: any;
}

interface IntentClassification {
  intent: 'schedule_job' | 'request_quote' | 'emergency' | 'info_request' | 'complaint' | 'payment' | 'reschedule' | 'cancel';
  confidence: number;
  entities: Record<string, any>;
  suggestedAction: string;
}

interface TechnicianScore {
  technicianId: string;
  technicianName: string;
  score: number;
  breakdown: {
    skillsMatch: number;
    proximity: number;
    availability: number;
    performance: number;
    specialization: number;
    utilization: number;
  };
  estimatedDriveTime: number;
  nextAvailableSlot: Date;
  reason: string;
}

interface EstimateAnalysis {
  materials: Array<{
    itemId?: string;
    name: string;
    quantity: number;
    unit: string;
    estimatedCost: number;
  }>;
  laborHours: number;
  complexity: 'simple' | 'moderate' | 'complex' | 'expert';
  issues: string[];
  measurements: Record<string, number>;
  photos: Array<{
    url: string;
    analysis: string;
    detectedIssues: string[];
  }>;
  confidence: number;
}

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

const handleCallSchema = z.object({
  callSid: z.string(),
  from: z.string(),
  to: z.string(),
  callStatus: z.string().optional(),
  speech: z.string().optional(),
  digits: z.string().optional(),
});

const classifyIntentSchema = z.object({
  transcript: z.string().min(1),
  context: z.object({
    customerId: z.string().uuid().optional(),
    previousInteractions: z.number().optional(),
  }).optional(),
});

const dispatchOptimizeSchema = z.object({
  date: z.string().datetime(),
  technicianIds: z.array(z.string().uuid()).optional(),
  includeUnscheduled: z.boolean().default(true),
});

const findBestTechnicianSchema = z.object({
  jobId: z.string().uuid().optional(),
  jobType: z.string(),
  requiredSkills: z.array(z.string()).default([]),
  serviceAddress: z.object({
    latitude: z.number(),
    longitude: z.number(),
  }),
  preferredDate: z.string().datetime().optional(),
  urgency: z.enum(['low', 'normal', 'high', 'emergency']).default('normal'),
});

const generateEstimateSchema = z.object({
  customerId: z.string().uuid(),
  propertyId: z.string().uuid().optional(),
  jobType: z.string(),
  description: z.string(),
  photos: z.array(z.object({
    url: z.string().url(),
    caption: z.string().optional(),
  })).optional(),
  measurements: z.record(z.number()).optional(),
  preferredTier: z.enum(['good', 'better', 'best']).optional(),
});

const analyzePhotosSchema = z.object({
  photos: z.array(z.object({
    url: z.string().url(),
    type: z.enum(['exterior', 'interior', 'damage', 'equipment', 'other']).optional(),
  })),
  jobType: z.string(),
});

const analyzeBlueprintSchema = z.object({
  blueprintUrl: z.string().url(),
  projectType: z.string(), // 'residential', 'commercial', 'renovation', 'new_construction'
  tradeType: z.string(), // 'general', 'electrical', 'plumbing', 'hvac', 'roofing'
  includeAlternatives: z.boolean().default(true), // Generate Good/Better/Best
});

const copilotCommandSchema = z.object({
  command: z.string().min(1),
  context: z.object({
    currentPage: z.string().optional(),
    selectedRecords: z.array(z.string()).optional(),
  }).optional(),
});

const copilotSuggestSchema = z.object({
  context: z.object({
    currentPage: z.string(),
    userRole: z.string(),
    timeOfDay: z.string().optional(),
    pendingTasks: z.array(z.any()).optional(),
  }),
});

const coachRealTimeSchema = z.object({
  conversationId: z.string().uuid(),
  latestTranscript: z.string(),
  jobContext: z.object({
    jobId: z.string().uuid(),
    jobType: z.string(),
    estimatedValue: z.number().optional(),
  }),
});

const coachFeedbackSchema = z.object({
  conversationId: z.string().uuid(),
});

const synthesizeSpeechSchema = z.object({
  text: z.string().min(1).max(5000),
  voiceId: z.string().optional(),
  emotion: z.enum(['neutral', 'friendly', 'excited', 'empathetic', 'professional']).default('friendly'),
  speed: z.number().min(0.5).max(2.0).default(1.0),
});

const transcribeAudioSchema = z.object({
  audioUrl: z.string().url(),
  language: z.string().default('en'),
  jobId: z.string().uuid().optional(),
  callId: z.string().optional(),
});

// ============================================================================
// AI RECEPTIONIST - VOICE AGENT
// ============================================================================

/**
 * Handle incoming call (Twilio webhook)
 * POST /api/tradeflo/ai/receptionist/call/handle
 */
router.post('/receptionist/call/handle', async (req: Request, res: Response) => {
  try {
    const validation = handleCallSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: validation.error.errors
      });
    }

    const { callSid, from, to, speech, digits } = validation.data;

    // TODO: Implement Twilio Voice handling
    // 1. Fetch or create AI agent for this company
    // 2. If speech provided, process with GPT-4o for intent
    // 3. Generate appropriate response
    // 4. Return TwiML for text-to-speech response
    // 5. Log conversation to ai_conversations table

    // For now, return basic TwiML response
    const twiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say voice="Polly.Joanna">
    Thank you for calling! Our AI receptionist is currently being configured.
    Please hold while we connect you to a team member.
  </Say>
  <Dial>${process.env.FALLBACK_PHONE_NUMBER || '+15555555555'}</Dial>
</Response>`;

    res.type('text/xml');
    res.send(twiml);

  } catch (error) {
    console.error('AI receptionist call handling error:', error);
    const errorTwiml = `<?xml version="1.0" encoding="UTF-8"?>
<Response>
  <Say>We're sorry, we're experiencing technical difficulties. Please call back shortly.</Say>
  <Hangup/>
</Response>`;
    res.type('text/xml');
    res.send(errorTwiml);
  }
});

/**
 * AI SMS response
 * POST /api/tradeflo/ai/receptionist/sms/respond
 */
router.post('/receptionist/sms/respond', authenticate, async (req: Request, res: Response) => {
  try {
    const { from, body, messageSid } = req.body;
    const companyId = req.user!.companyId;

    // TODO: Implement AI SMS response
    // 1. Classify intent from SMS body
    // 2. Check if from known customer
    // 3. Generate appropriate response
    // 4. Send via Twilio
    // 5. Log to communications table

    res.json({
      messageSid,
      status: 'queued',
      message: 'AI response generation in progress'
    });

  } catch (error) {
    console.error('AI SMS response error:', error);
    res.status(500).json({
      error: 'Failed to generate AI response',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Classify intent from transcript
 * POST /api/tradeflo/ai/classify-intent
 */
router.post('/classify-intent', authenticate, async (req: Request, res: Response) => {
  try {
    const validation = classifyIntentSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: validation.error.errors
      });
    }

    const { transcript, context } = validation.data;

    // TODO: Implement GPT-4o intent classification
    // Using function calling to extract structured data

    // Placeholder implementation
    const classification: IntentClassification = {
      intent: 'schedule_job',
      confidence: 0.85,
      entities: {
        urgency: 'normal',
        serviceType: 'hvac',
        preferredDate: new Date().toISOString(),
      },
      suggestedAction: 'Check technician availability and offer time slots'
    };

    res.json(classification);

  } catch (error) {
    console.error('Intent classification error:', error);
    res.status(500).json({
      error: 'Failed to classify intent',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// ============================================================================
// AI DISPATCHER - ROUTE OPTIMIZATION & TECH MATCHING
// ============================================================================

/**
 * Optimize dispatch routes for a day
 * POST /api/tradeflo/ai/dispatcher/optimize
 */
router.post('/dispatcher/optimize', authenticate, async (req: Request, res: Response) => {
  try {
    const validation = dispatchOptimizeSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: validation.error.errors
      });
    }

    const { date, technicianIds, includeUnscheduled } = validation.data;
    const companyId = req.user!.companyId;

    // Fetch all jobs for the date
    const targetDate = new Date(date);
    const startOfDay = new Date(targetDate.setHours(0, 0, 0, 0));
    const endOfDay = new Date(targetDate.setHours(23, 59, 59, 999));

    const jobsForDay = await db
      .select()
      .from(jobs)
      .where(
        and(
          eq(jobs.companyId, companyId),
          sql`${jobs.scheduledStartTime} >= ${startOfDay} AND ${jobs.scheduledStartTime} <= ${endOfDay}`
        )
      );

    // Fetch technicians
    let technicians;
    if (technicianIds && technicianIds.length > 0) {
      technicians = await db
        .select()
        .from(users)
        .where(
          and(
            eq(users.companyId, companyId),
            eq(users.isTechnician, true),
            eq(users.status, 'active'),
            inArray(users.id, technicianIds)
          )
        );
    } else {
      technicians = await db
        .select()
        .from(users)
        .where(
          and(
            eq(users.companyId, companyId),
            eq(users.isTechnician, true),
            eq(users.status, 'active')
          )
        );
    }

    // TODO: Implement AI route optimization algorithm
    // 1. Group jobs by technician
    // 2. Calculate current total drive time using Google Maps API
    // 3. Use AI to find optimal order (traveling salesman problem)
    // 4. Consider time windows, skills, priorities
    // 5. Calculate savings

    res.json({
      currentRoutes: jobsForDay.length,
      optimizedRoutes: jobsForDay.length,
      timeSavings: 0, // minutes saved
      mileSavings: 0,
      optimizationScore: 0,
      recommendations: [
        'Route optimization algorithm not yet implemented'
      ],
      preview: jobsForDay.map(job => ({
        jobId: job.id,
        technicianId: job.primaryTechnicianId,
        scheduledTime: job.scheduledStartTime,
      }))
    });

  } catch (error) {
    console.error('Dispatch optimization error:', error);
    res.status(500).json({
      error: 'Failed to optimize dispatch',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Find best technician for a job (6-factor scoring)
 * POST /api/tradeflo/ai/dispatcher/assign-best
 */
router.post('/dispatcher/assign-best', authenticate, async (req: Request, res: Response) => {
  try {
    const validation = findBestTechnicianSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: validation.error.errors
      });
    }

    const { jobType, requiredSkills, serviceAddress, preferredDate, urgency } = validation.data;
    const companyId = req.user!.companyId;

    // Fetch all active technicians
    const technicians = await db
      .select()
      .from(users)
      .where(
        and(
          eq(users.companyId, companyId),
          eq(users.isTechnician, true),
          eq(users.status, 'active')
        )
      );

    if (technicians.length === 0) {
      return res.status(404).json({
        error: 'No active technicians found'
      });
    }

    // TODO: Implement 6-factor scoring algorithm
    // 1. Skills Match (40% weight) - Check technician skills vs required
    // 2. Location Proximity (25% weight) - Distance from current location
    // 3. Availability (15% weight) - Open time slots
    // 4. Performance Rating (10% weight) - Customer satisfaction scores
    // 5. Specialization (5% weight) - Job type expertise
    // 6. Utilization Rate (5% weight) - Current workload balance

    const scoredTechnicians: TechnicianScore[] = technicians.map(tech => {
      // Placeholder scoring
      const skillsMatch = 0.8;
      const proximity = 0.7;
      const availability = 0.9;
      const performance = 0.85;
      const specialization = 0.6;
      const utilization = 0.75;

      const totalScore =
        (skillsMatch * 0.40) +
        (proximity * 0.25) +
        (availability * 0.15) +
        (performance * 0.10) +
        (specialization * 0.05) +
        (utilization * 0.05);

      return {
        technicianId: tech.id,
        technicianName: `${tech.firstName} ${tech.lastName}`,
        score: Math.round(totalScore * 100),
        breakdown: {
          skillsMatch: Math.round(skillsMatch * 100),
          proximity: Math.round(proximity * 100),
          availability: Math.round(availability * 100),
          performance: Math.round(performance * 100),
          specialization: Math.round(specialization * 100),
          utilization: Math.round(utilization * 100),
        },
        estimatedDriveTime: 15, // minutes
        nextAvailableSlot: new Date(),
        reason: 'High skills match and excellent availability'
      };
    });

    // Sort by score descending
    scoredTechnicians.sort((a, b) => b.score - a.score);

    res.json({
      recommendations: scoredTechnicians,
      bestMatch: scoredTechnicians[0],
      algorithm: '6-factor AI scoring (skills, proximity, availability, performance, specialization, utilization)'
    });

  } catch (error) {
    console.error('Best technician matching error:', error);
    res.status(500).json({
      error: 'Failed to find best technician',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// ============================================================================
// AI ESTIMATOR - PHOTO ANALYSIS & ESTIMATE GENERATION
// ============================================================================

/**
 * Generate estimate from photos and description
 * POST /api/tradeflo/ai/estimator/generate
 */
router.post('/estimator/generate', authenticate, async (req: Request, res: Response) => {
  try {
    const validation = generateEstimateSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: validation.error.errors
      });
    }

    const { customerId, propertyId, jobType, description, photos, measurements } = validation.data;
    const companyId = req.user!.companyId;

    // Verify customer exists
    const customer = await db
      .select()
      .from(customers)
      .where(
        and(
          eq(customers.id, customerId),
          eq(customers.companyId, companyId)
        )
      )
      .limit(1);

    if (customer.length === 0) {
      return res.status(404).json({ error: 'Customer not found' });
    }

    // TODO: Implement AI estimate generation
    // 1. If photos provided, analyze with GPT-4 Vision
    // 2. Extract measurements from photos if possible
    // 3. Identify issues, damage, scope of work
    // 4. Calculate materials needed from pricebook
    // 5. Estimate labor hours based on job type and complexity
    // 6. Generate Good/Better/Best pricing options
    // 7. Create estimate record

    // Placeholder response
    res.json({
      estimateId: 'est_placeholder',
      confidence: 75,
      options: {
        good: {
          name: 'Good - Basic Option',
          total: 5000,
          materials: [],
          laborHours: 8,
          description: 'Standard materials with 1-year warranty'
        },
        better: {
          name: 'Better - Recommended',
          total: 7500,
          materials: [],
          laborHours: 10,
          description: 'Premium materials with 5-year warranty'
        },
        best: {
          name: 'Best - Premium',
          total: 12000,
          materials: [],
          laborHours: 12,
          description: 'Top-tier materials with lifetime warranty'
        }
      },
      aiNotes: 'AI estimate generation not yet fully implemented. Manual review recommended.',
      nextSteps: [
        'Review AI-generated estimate',
        'Adjust pricing if needed',
        'Send to customer for approval'
      ]
    });

  } catch (error) {
    console.error('AI estimate generation error:', error);
    res.status(500).json({
      error: 'Failed to generate estimate',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Analyze photos with AI
 * POST /api/tradeflo/ai/estimator/analyze-photos
 */
router.post('/estimator/analyze-photos', authenticate, async (req: Request, res: Response) => {
  try {
    const validation = analyzePhotosSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: validation.error.errors
      });
    }

    const { photos, jobType } = validation.data;

    // TODO: Implement GPT-4 Vision analysis
    // 1. Send photos to GPT-4 Vision API
    // 2. Ask specific questions based on job type
    // 3. Extract measurements, identify issues, detect materials
    // 4. Flag safety concerns

    const analysis: EstimateAnalysis = {
      materials: [
        {
          name: 'Asphalt shingles',
          quantity: 35,
          unit: 'squares',
          estimatedCost: 3500
        }
      ],
      laborHours: 16,
      complexity: 'moderate',
      issues: [
        'Minor shingle damage visible on north-facing slope',
        'Flashing around chimney shows signs of wear'
      ],
      measurements: {
        roofArea: 3500, // sqft
        pitch: 6, // 6/12 pitch
        stories: 2
      },
      photos: photos.map(photo => ({
        url: photo.url,
        analysis: 'Photo analysis not yet implemented - GPT-4 Vision integration required',
        detectedIssues: []
      })),
      confidence: 60
    };

    res.json(analysis);

  } catch (error) {
    console.error('Photo analysis error:', error);
    res.status(500).json({
      error: 'Failed to analyze photos',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Analyze blueprints/construction plans and generate complete BOM + estimate
 * POST /api/tradeflo/ai/estimator/analyze-blueprint
 *
 * This endpoint uses GPT-4 Vision to:
 * - Read construction blueprints/architectural plans
 * - Extract all measurements and dimensions
 * - Identify materials needed (complete Bill of Materials)
 * - Calculate quantities for all materials
 * - Estimate labor hours by trade
 * - Generate Good/Better/Best pricing options
 * - Create ready-to-send quote
 */
router.post('/estimator/analyze-blueprint', authenticate, async (req: Request, res: Response) => {
  try {
    const validation = analyzeBlueprintSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: validation.error.errors
      });
    }

    const { blueprintUrl, projectType, tradeType, includeAlternatives } = validation.data;
    const companyId = req.user!.companyId;

    // TODO: Implement comprehensive blueprint analysis with GPT-4 Vision
    //
    // STEP 1: Blueprint Reading & Measurement Extraction
    // - Use GPT-4 Vision to analyze the blueprint image
    // - Extract: room dimensions, wall lengths, ceiling heights, square footage
    // - Identify: number of rooms, bathrooms, floors, special features
    // - Detect: material specifications noted on plans
    // - Read: scale and calculate actual measurements
    //
    // STEP 2: Bill of Materials (BOM) Generation
    // Based on trade type, calculate materials needed:
    //
    // ELECTRICAL:
    // - Wire lengths (by gauge: 12AWG, 14AWG, etc.)
    // - Number of outlets, switches, breakers
    // - Light fixtures, junction boxes, conduit
    // - Panel upgrades, subpanels
    //
    // PLUMBING:
    // - Pipe lengths (by type: PEX, copper, PVC, etc.)
    // - Number of fixtures (sinks, toilets, showers, etc.)
    // - Fittings, valves, drain components
    // - Water heater size requirements
    //
    // HVAC:
    // - Ductwork square footage
    // - Equipment sizing (tons of cooling, BTU heating)
    // - Vents, registers, grilles
    // - Thermostat zones
    //
    // GENERAL CONTRACTING:
    // - Lumber (studs, joists, beams by dimension)
    // - Drywall sheets (by size)
    // - Insulation (by R-value and square footage)
    // - Flooring materials
    // - Doors, windows, trim
    //
    // ROOFING:
    // - Shingles/materials (by square footage with waste factor)
    // - Underlayment, ice & water shield
    // - Flashing, vents, ridge cap
    // - Nails, fasteners
    //
    // STEP 3: Cross-reference with Pricebook
    // - Match detected materials to company pricebook
    // - Get current pricing for each item
    // - Calculate extended costs (quantity × unit price)
    // - Apply waste factors (typically 10-15%)
    //
    // STEP 4: Labor Estimation
    // - Calculate labor hours by task type
    // - Apply production rates from historical data
    // - Factor in complexity, accessibility, code requirements
    // - Include time for: prep, installation, cleanup, inspection
    //
    // STEP 5: Generate Good/Better/Best Options
    // - GOOD: Economy materials, standard installation, 1-2 year warranty
    // - BETTER: Mid-grade materials, enhanced features, 5-10 year warranty
    // - BEST: Premium materials, all upgrades, lifetime warranty
    //
    // STEP 6: Price Optimization
    // - Apply desired profit margin (typically 25-40%)
    // - Consider market rates for similar projects
    // - Factor in company overhead allocation
    // - Add contingency for unknowns (typically 5-10%)

    // Placeholder response structure
    const blueprintAnalysis = {
      success: true,
      confidence: 85, // 0-100 confidence score in the analysis

      // Extracted measurements from blueprint
      measurements: {
        totalSquareFootage: 2400,
        floors: 2,
        bedrooms: 4,
        bathrooms: 2.5,
        roomDimensions: [
          { room: 'Living Room', dimensions: '20x15', sqft: 300 },
          { room: 'Kitchen', dimensions: '15x12', sqft: 180 },
          { room: 'Master Bedroom', dimensions: '16x14', sqft: 224 },
          // ... more rooms
        ],
        ceilingHeight: 9, // feet
        exteriorWallLength: 220, // linear feet
        interiorWallLength: 340, // linear feet
      },

      // Complete Bill of Materials
      billOfMaterials: [
        {
          category: 'Electrical',
          items: [
            { code: 'ELEC-001', name: '12/2 NM-B Wire', quantity: 850, unit: 'ft', unitCost: 0.42, totalCost: 357 },
            { code: 'ELEC-002', name: 'Duplex Outlets', quantity: 32, unit: 'ea', unitCost: 2.15, totalCost: 68.80 },
            { code: 'ELEC-003', name: 'Light Switches', quantity: 18, unit: 'ea', unitCost: 1.85, totalCost: 33.30 },
            { code: 'ELEC-004', name: '200A Main Panel', quantity: 1, unit: 'ea', unitCost: 485, totalCost: 485 },
            // ... more electrical items
          ],
          subtotal: 8450
        },
        {
          category: 'Plumbing',
          items: [
            { code: 'PLUMB-001', name: '3/4" PEX Tubing', quantity: 320, unit: 'ft', unitCost: 0.68, totalCost: 217.60 },
            { code: 'PLUMB-002', name: 'PEX Fittings Kit', quantity: 1, unit: 'kit', unitCost: 145, totalCost: 145 },
            { code: 'PLUMB-003', name: 'Water Heater (50gal)', quantity: 1, unit: 'ea', unitCost: 650, totalCost: 650 },
            // ... more plumbing items
          ],
          subtotal: 6200
        },
        {
          category: 'HVAC',
          items: [
            { code: 'HVAC-001', name: '3-Ton AC Unit', quantity: 1, unit: 'ea', unitCost: 2400, totalCost: 2400 },
            { code: 'HVAC-002', name: 'Furnace 80K BTU', quantity: 1, unit: 'ea', unitCost: 1800, totalCost: 1800 },
            { code: 'HVAC-003', name: 'Ductwork', quantity: 180, unit: 'lf', unitCost: 12, totalCost: 2160 },
            // ... more HVAC items
          ],
          subtotal: 9800
        },
        // ... more categories based on trade type
      ],

      // Labor estimation by trade
      laborEstimate: {
        byTrade: [
          {
            trade: 'Electrical',
            tasks: [
              { task: 'Rough-in wiring', hours: 48, rate: 85, cost: 4080 },
              { task: 'Panel installation', hours: 8, rate: 95, cost: 760 },
              { task: 'Fixture installation', hours: 16, rate: 75, cost: 1200 },
              { task: 'Final inspection prep', hours: 4, rate: 85, cost: 340 },
            ],
            totalHours: 76,
            totalCost: 6380
          },
          {
            trade: 'Plumbing',
            tasks: [
              { task: 'Rough-in piping', hours: 32, rate: 90, cost: 2880 },
              { task: 'Fixture installation', hours: 20, rate: 90, cost: 1800 },
              { task: 'Water heater install', hours: 6, rate: 95, cost: 570 },
            ],
            totalHours: 58,
            totalCost: 5250
          },
          {
            trade: 'HVAC',
            tasks: [
              { task: 'Equipment installation', hours: 16, rate: 95, cost: 1520 },
              { task: 'Ductwork installation', hours: 40, rate: 85, cost: 3400 },
              { task: 'System commissioning', hours: 8, rate: 95, cost: 760 },
            ],
            totalHours: 64,
            totalCost: 5680
          },
        ],
        totalLaborHours: 198,
        totalLaborCost: 17310
      },

      // Pricing options (Good/Better/Best)
      pricingOptions: includeAlternatives ? {
        good: {
          name: 'Standard Package',
          description: 'Quality materials meeting all code requirements',
          materials: 22450,
          labor: 17310,
          subtotal: 39760,
          overhead: 5964, // 15%
          profit: 9152, // 23%
          total: 54876,
          warranty: '1-year workmanship, manufacturer warranties',
          features: [
            'Code-compliant installation',
            'Standard-grade materials',
            'Basic warranty coverage',
            '60-day support'
          ]
        },
        better: {
          name: 'Professional Package',
          description: 'Enhanced materials with extended warranties',
          materials: 27800, // Upgraded materials
          labor: 18950, // More careful installation
          subtotal: 46750,
          overhead: 7013, // 15%
          profit: 12358, // 26%
          total: 66121,
          warranty: '5-year workmanship, extended manufacturer warranties',
          features: [
            'Premium-grade materials',
            'Enhanced efficiency options',
            'Extended warranty coverage',
            '1-year priority support',
            'Annual maintenance included (1st year)'
          ]
        },
        best: {
          name: 'Premium Package',
          description: 'Top-tier materials with comprehensive coverage',
          materials: 35400, // Premium materials
          labor: 21200, // White-glove installation
          subtotal: 56600,
          overhead: 8490, // 15%
          profit: 18098, // 32%
          total: 83188,
          warranty: '10-year workmanship, lifetime manufacturer warranties',
          features: [
            'Top-tier materials',
            'Smart home integration',
            'Energy-efficient options',
            'Lifetime warranty coverage',
            '3-year priority support',
            'Annual maintenance included (3 years)',
            'Emergency service priority'
          ]
        }
      } : null,

      // AI-generated recommendations
      recommendations: [
        'Consider upgrading to higher SEER rating for HVAC equipment - 15% energy savings',
        'Suggest whole-house surge protection - adds $450 but protects investment',
        'Recommend smart thermostats for better control - adds $320',
        'Low-flow fixtures can reduce water usage by 30% - minimal cost increase'
      ],

      // Project timeline estimate
      timeline: {
        designReview: '1-2 days',
        permitApproval: '2-4 weeks',
        electrical: '5-7 days',
        plumbing: '4-6 days',
        hvac: '4-5 days',
        inspection: '1-2 days',
        totalDuration: '6-8 weeks including permits'
      },

      // Detailed notes from AI analysis
      aiNotes: [
        'Blueprint appears to be for new construction residential project',
        'Electrical: 200A service adequate for home size',
        'Plumbing: Standard layout, efficient routing possible',
        'HVAC: Properly sized equipment for 2400 sqft with 9ft ceilings',
        'Note: Blueprint shows standard complexity - no unusual challenges detected',
        'Recommendation: Schedule site visit to verify field conditions'
      ],

      // Next steps for the estimate
      nextSteps: [
        'Review AI-generated BOM and verify against field conditions',
        'Adjust quantities if needed based on site-specific factors',
        'Select pricing option (Good/Better/Best) to present',
        'Customize package features if needed',
        'Generate professional quote document',
        'Schedule estimate presentation with customer',
        'Include financing options if applicable'
      ],

      // Confidence factors
      confidenceFactors: {
        measurementAccuracy: 90, // How confident in extracted measurements
        bomCompleteness: 85, // How complete is the BOM
        laborEstimate: 80, // Confidence in labor hours
        pricingAccuracy: 85, // Overall pricing confidence
        limitations: [
          'Blueprint analysis assumes standard construction methods',
          'Actual field conditions may reveal additional work needed',
          'Pricing based on current pricebook - subject to material cost changes',
          'Labor estimates based on normal conditions - site access may affect timing'
        ]
      }
    };

    res.json(blueprintAnalysis);

  } catch (error) {
    console.error('Blueprint analysis error:', error);
    res.status(500).json({
      error: 'Failed to analyze blueprint',
      message: error instanceof Error ? error.message : 'Unknown error',
      note: 'GPT-4 Vision blueprint analysis integration required'
    });
  }
});

// ============================================================================
// AI COPILOT - NATURAL LANGUAGE COMMANDS
// ============================================================================

/**
 * Process natural language command
 * POST /api/tradeflo/ai/copilot/command
 */
router.post('/copilot/command', authenticate, async (req: Request, res: Response) => {
  try {
    const validation = copilotCommandSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: validation.error.errors
      });
    }

    const { command, context } = validation.data;
    const companyId = req.user!.companyId;

    // TODO: Implement GPT-4o command processing with function calling
    // Examples:
    // - "Show me today's revenue" -> Query database, return result
    // - "Schedule John for the Smith job tomorrow morning" -> Create job assignment
    // - "Generate invoice for job #1234" -> Create invoice
    // - "What's our best-selling service?" -> Analytics query

    res.json({
      understood: true,
      intent: 'query',
      action: 'execute_query',
      result: {
        type: 'message',
        message: 'AI Copilot command processing not yet implemented. Natural language understanding coming soon.'
      },
      suggestions: [
        'Try specific commands like "list jobs" or "show revenue"',
        'Check the help documentation for supported commands'
      ]
    });

  } catch (error) {
    console.error('Copilot command error:', error);
    res.status(500).json({
      error: 'Failed to process command',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Get proactive suggestions
 * POST /api/tradeflo/ai/copilot/suggest
 */
router.post('/copilot/suggest', authenticate, async (req: Request, res: Response) => {
  try {
    const validation = copilotSuggestSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: validation.error.errors
      });
    }

    const { context } = validation.data;
    const companyId = req.user!.companyId;

    // TODO: Implement AI suggestion engine
    // Based on:
    // - Time of day
    // - User role
    // - Current page context
    // - Pending tasks
    // - Historical patterns

    res.json({
      suggestions: [
        {
          type: 'action',
          priority: 'high',
          title: 'Review 3 estimates awaiting customer response',
          action: '/estimates?status=sent',
          reason: 'These estimates have been sent over 3 days ago'
        },
        {
          type: 'insight',
          priority: 'medium',
          title: 'Schedule optimization available',
          action: '/dispatch',
          reason: 'AI detected 25 minutes in drive time savings for tomorrow'
        },
        {
          type: 'alert',
          priority: 'low',
          title: '2 invoices overdue',
          action: '/invoices?status=overdue',
          reason: 'Send payment reminders to improve cash flow'
        }
      ]
    });

  } catch (error) {
    console.error('Copilot suggestions error:', error);
    res.status(500).json({
      error: 'Failed to generate suggestions',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// ============================================================================
// AI COACH - REAL-TIME COACHING & FEEDBACK
// ============================================================================

/**
 * Get real-time coaching during conversation
 * POST /api/tradeflo/ai/coach/real-time
 */
router.post('/coach/real-time', authenticate, async (req: Request, res: Response) => {
  try {
    const validation = coachRealTimeSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: validation.error.errors
      });
    }

    const { conversationId, latestTranscript, jobContext } = validation.data;

    // TODO: Implement real-time AI coaching
    // 1. Analyze conversation transcript
    // 2. Detect upsell opportunities
    // 3. Suggest responses for technician
    // 4. Flag potential issues (customer dissatisfaction, etc.)

    res.json({
      insights: [
        {
          type: 'upsell_opportunity',
          confidence: 0.85,
          message: 'Customer mentioned their water heater is 8 years old',
          suggestion: 'Recommend preventive maintenance plan to avoid emergency replacement'
        }
      ],
      suggestedResponses: [
        'I noticed your water heater is getting older. Would you like me to inspect it while I\'m here?',
        'We offer a maintenance plan that could help extend its life and avoid emergency repairs.'
      ],
      flags: []
    });

  } catch (error) {
    console.error('Real-time coaching error:', error);
    res.status(500).json({
      error: 'Failed to provide coaching',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Generate post-call feedback
 * POST /api/tradeflo/ai/coach/feedback
 */
router.post('/coach/feedback', authenticate, async (req: Request, res: Response) => {
  try {
    const validation = coachFeedbackSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: validation.error.errors
      });
    }

    const { conversationId } = validation.data;

    // Fetch conversation
    const conversation = await db
      .select()
      .from(aiConversations)
      .where(eq(aiConversations.id, conversationId))
      .limit(1);

    if (conversation.length === 0) {
      return res.status(404).json({ error: 'Conversation not found' });
    }

    // TODO: Implement AI feedback generation
    // 1. Analyze full conversation
    // 2. Identify what went well
    // 3. Identify areas for improvement
    // 4. Detect missed opportunities
    // 5. Calculate performance score

    res.json({
      overallScore: 85,
      wentWell: [
        'Friendly and professional tone throughout',
        'Resolved customer issue efficiently',
        'Set clear expectations for next steps'
      ],
      improvements: [
        'Could have offered preventive maintenance plan (missed upsell)',
        'Forgot to request review at end of call'
      ],
      missedOpportunities: [
        'Customer mentioned needing plumbing work - could have scheduled estimate'
      ],
      keyMetrics: {
        callDuration: 420, // seconds
        sentiment: 'positive',
        issueResolved: true,
        upsellAttempted: false
      }
    });

  } catch (error) {
    console.error('Coaching feedback error:', error);
    res.status(500).json({
      error: 'Failed to generate feedback',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// ============================================================================
// VOICE SYNTHESIS & TRANSCRIPTION
// ============================================================================

/**
 * Synthesize text to speech
 * POST /api/tradeflo/ai/voice/synthesize
 */
router.post('/voice/synthesize', authenticate, async (req: Request, res: Response) => {
  try {
    const validation = synthesizeSpeechSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: validation.error.errors
      });
    }

    const { text, voiceId, emotion, speed } = validation.data;

    // TODO: Implement ElevenLabs TTS integration
    // 1. Send text to ElevenLabs API
    // 2. Apply voice settings (emotion, speed)
    // 3. Return audio stream or URL

    res.json({
      audioUrl: 'https://placeholder-audio-url.com/synthesized.mp3',
      duration: 5.2, // seconds
      voiceId: voiceId || 'default',
      message: 'ElevenLabs TTS integration not yet implemented'
    });

  } catch (error) {
    console.error('Speech synthesis error:', error);
    res.status(500).json({
      error: 'Failed to synthesize speech',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Transcribe audio to text
 * POST /api/tradeflo/ai/transcribe
 */
router.post('/transcribe', authenticate, async (req: Request, res: Response) => {
  try {
    const validation = transcribeAudioSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({
        error: 'Validation failed',
        details: validation.error.errors
      });
    }

    const { audioUrl, language, jobId, callId } = validation.data;

    // TODO: Implement Whisper/Deepgram transcription
    // 1. Download audio from URL
    // 2. Send to transcription service
    // 3. Process transcript
    // 4. Optionally save to database if jobId/callId provided

    res.json({
      transcript: 'Audio transcription not yet implemented - Whisper/Deepgram integration required',
      language,
      confidence: 0,
      duration: 0,
      words: []
    });

  } catch (error) {
    console.error('Transcription error:', error);
    res.status(500).json({
      error: 'Failed to transcribe audio',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

// ============================================================================
// AI AGENT MANAGEMENT
// ============================================================================

/**
 * List AI agents
 * GET /api/tradeflo/ai/agents
 */
router.get('/agents', authenticate, async (req: Request, res: Response) => {
  try {
    const companyId = req.user!.companyId;

    const agents = await db
      .select()
      .from(aiAgents)
      .where(eq(aiAgents.companyId, companyId))
      .orderBy(desc(aiAgents.createdAt));

    res.json({ agents });

  } catch (error) {
    console.error('List AI agents error:', error);
    res.status(500).json({
      error: 'Failed to list AI agents',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Get AI agent by ID
 * GET /api/tradeflo/ai/agents/:id
 */
router.get('/agents/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const companyId = req.user!.companyId;

    const agent = await db
      .select()
      .from(aiAgents)
      .where(
        and(
          eq(aiAgents.id, id),
          eq(aiAgents.companyId, companyId)
        )
      )
      .limit(1);

    if (agent.length === 0) {
      return res.status(404).json({ error: 'AI agent not found' });
    }

    res.json(agent[0]);

  } catch (error) {
    console.error('Get AI agent error:', error);
    res.status(500).json({
      error: 'Failed to get AI agent',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Create AI agent
 * POST /api/tradeflo/ai/agents
 */
router.post('/agents', authenticate, async (req: Request, res: Response) => {
  try {
    const companyId = req.user!.companyId;

    const newAgent = await db
      .insert(aiAgents)
      .values({
        companyId,
        ...req.body
      })
      .returning();

    res.status(201).json(newAgent[0]);

  } catch (error) {
    console.error('Create AI agent error:', error);
    res.status(500).json({
      error: 'Failed to create AI agent',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Update AI agent
 * PATCH /api/tradeflo/ai/agents/:id
 */
router.patch('/agents/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const companyId = req.user!.companyId;

    const updated = await db
      .update(aiAgents)
      .set({
        ...req.body,
        updatedAt: new Date()
      })
      .where(
        and(
          eq(aiAgents.id, id),
          eq(aiAgents.companyId, companyId)
        )
      )
      .returning();

    if (updated.length === 0) {
      return res.status(404).json({ error: 'AI agent not found' });
    }

    res.json(updated[0]);

  } catch (error) {
    console.error('Update AI agent error:', error);
    res.status(500).json({
      error: 'Failed to update AI agent',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Get AI agent conversations
 * GET /api/tradeflo/ai/agents/:id/conversations
 */
router.get('/agents/:id/conversations', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const companyId = req.user!.companyId;
    const { limit = 50, offset = 0 } = req.query;

    const conversations = await db
      .select()
      .from(aiConversations)
      .where(
        and(
          eq(aiConversations.agentId, id),
          eq(aiConversations.companyId, companyId)
        )
      )
      .orderBy(desc(aiConversations.startedAt))
      .limit(Number(limit))
      .offset(Number(offset));

    res.json({ conversations });

  } catch (error) {
    console.error('Get agent conversations error:', error);
    res.status(500).json({
      error: 'Failed to get conversations',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

/**
 * Get AI agent performance stats
 * GET /api/tradeflo/ai/agents/:id/stats
 */
router.get('/agents/:id/stats', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const companyId = req.user!.companyId;

    const agent = await db
      .select()
      .from(aiAgents)
      .where(
        and(
          eq(aiAgents.id, id),
          eq(aiAgents.companyId, companyId)
        )
      )
      .limit(1);

    if (agent.length === 0) {
      return res.status(404).json({ error: 'AI agent not found' });
    }

    // Get conversation stats
    const conversationStats = await db
      .select({
        total: sql<number>`count(*)`,
        successful: sql<number>`count(*) filter (where outcome IN ('job_booked', 'estimate_scheduled'))`,
        escalated: sql<number>`count(*) filter (where was_escalated = true)`,
        avgDuration: sql<number>`avg(duration_seconds)`
      })
      .from(aiConversations)
      .where(
        and(
          eq(aiConversations.agentId, id),
          eq(aiConversations.companyId, companyId)
        )
      );

    res.json({
      agent: agent[0],
      stats: conversationStats[0],
      successRate: conversationStats[0].total > 0
        ? (conversationStats[0].successful / conversationStats[0].total * 100).toFixed(1)
        : 0,
      escalationRate: conversationStats[0].total > 0
        ? (conversationStats[0].escalated / conversationStats[0].total * 100).toFixed(1)
        : 0
    });

  } catch (error) {
    console.error('Get agent stats error:', error);
    res.status(500).json({
      error: 'Failed to get agent stats',
      message: error instanceof Error ? error.message : 'Unknown error'
    });
  }
});

export default router;
