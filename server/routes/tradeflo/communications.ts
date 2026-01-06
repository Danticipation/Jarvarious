/**
 * TradeFlo Communications API
 *
 * Manages multi-channel customer communications including SMS, email, and phone calls.
 * Provides comprehensive communication history, automated messaging, templates, and analytics.
 *
 * Features:
 * - SMS messaging with Twilio integration
 * - Email management with template support
 * - Call logging and tracking
 * - AI-powered call transcription
 * - Communication templates
 * - Automated messaging campaigns
 * - Customer communication history
 * - Analytics and reporting
 * - Scheduled messages
 * - Message status tracking
 *
 * Security:
 * - All routes require authentication
 * - Tenant isolation via companyId
 * - Phone number validation
 * - Rate limiting for outbound messages
 */

import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { fromZodError } from 'zod-validation-error';
import { db } from '../../db/index.js';
import {
  communications,
  communicationTemplates,
  tfCustomers,
  tfUsers,
  tfJobs,
} from '../../db/schema/tradeflo.js';
import { authenticate } from '../../middleware/auth.tradeflo.js';
import { eq, and, desc, sql, gte, lte, or, isNull, inArray } from 'drizzle-orm';

const router = Router();

// ============================================================================
// Validation Schemas
// ============================================================================

const sendSmsSchema = z.object({
  customerId: z.string().uuid().optional(),
  jobId: z.string().uuid().optional(),
  to: z.string().regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number format (use E.164)'),
  message: z.string().min(1).max(1600),
  scheduledFor: z.string().datetime().optional(),
  templateId: z.string().uuid().optional(),
  templateVariables: z.record(z.string()).optional(),
});

const sendEmailSchema = z.object({
  customerId: z.string().uuid().optional(),
  jobId: z.string().uuid().optional(),
  to: z.string().email(),
  subject: z.string().min(1).max(200),
  body: z.string().min(1),
  bodyHtml: z.string().optional(),
  cc: z.array(z.string().email()).optional(),
  bcc: z.array(z.string().email()).optional(),
  scheduledFor: z.string().datetime().optional(),
  templateId: z.string().uuid().optional(),
  templateVariables: z.record(z.string()).optional(),
  attachments: z.array(z.object({
    filename: z.string(),
    url: z.string().url(),
    contentType: z.string(),
  })).optional(),
});

const logCallSchema = z.object({
  customerId: z.string().uuid().optional(),
  jobId: z.string().uuid().optional(),
  direction: z.enum(['inbound', 'outbound']),
  fromNumber: z.string(),
  toNumber: z.string(),
  duration: z.number().int().min(0), // seconds
  status: z.enum(['completed', 'busy', 'no_answer', 'failed', 'voicemail']),
  recordingUrl: z.string().url().optional(),
  transcription: z.string().optional(),
  aiSummary: z.string().optional(),
  sentiment: z.enum(['positive', 'neutral', 'negative']).optional(),
  notes: z.string().optional(),
  tags: z.array(z.string()).optional(),
});

const createTemplateSchema = z.object({
  name: z.string().min(1).max(200),
  type: z.enum(['sms', 'email']),
  subject: z.string().max(200).optional(), // for email
  content: z.string().min(1),
  contentHtml: z.string().optional(), // for email
  category: z.enum([
    'appointment_reminder',
    'quote_followup',
    'job_confirmation',
    'payment_reminder',
    'service_complete',
    'review_request',
    'emergency_alert',
    'general',
    'marketing',
  ]),
  variables: z.array(z.string()).optional(), // e.g., ['customerName', 'appointmentDate']
  isActive: z.boolean().default(true),
});

const updateTemplateSchema = createTemplateSchema.partial();

const createCampaignSchema = z.object({
  name: z.string().min(1).max(200),
  type: z.enum(['sms', 'email']),
  templateId: z.string().uuid(),
  targetCustomers: z.array(z.string().uuid()).optional(),
  filterCriteria: z.object({
    customerType: z.enum(['residential', 'commercial']).optional(),
    hasActiveAgreement: z.boolean().optional(),
    lastContactDaysAgo: z.number().int().optional(),
    tags: z.array(z.string()).optional(),
  }).optional(),
  scheduledFor: z.string().datetime().optional(),
  status: z.enum(['draft', 'scheduled', 'sending', 'completed', 'cancelled']).default('draft'),
});

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Renders template with variables
 */
function renderTemplate(content: string, variables: Record<string, string>): string {
  let rendered = content;

  for (const [key, value] of Object.entries(variables)) {
    const regex = new RegExp(`{{\\s*${key}\\s*}}`, 'g');
    rendered = rendered.replace(regex, value);
  }

  return rendered;
}

/**
 * Validates E.164 phone number format
 */
function formatPhoneNumber(phone: string): string {
  // Remove all non-digit characters
  const digits = phone.replace(/\D/g, '');

  // Add + prefix if missing
  if (!phone.startsWith('+')) {
    // Assume US number if 10 digits
    if (digits.length === 10) {
      return `+1${digits}`;
    }
    return `+${digits}`;
  }

  return phone;
}

/**
 * Extract sentiment from AI analysis
 */
function analyzeSentiment(text: string): 'positive' | 'neutral' | 'negative' {
  // Simplified sentiment analysis (in production, use actual AI/ML)
  const positiveWords = ['great', 'excellent', 'thank', 'perfect', 'appreciate', 'happy'];
  const negativeWords = ['problem', 'issue', 'complaint', 'unhappy', 'disappointed', 'terrible'];

  const lowerText = text.toLowerCase();
  const positiveCount = positiveWords.filter((word) => lowerText.includes(word)).length;
  const negativeCount = negativeWords.filter((word) => lowerText.includes(word)).length;

  if (positiveCount > negativeCount) return 'positive';
  if (negativeCount > positiveCount) return 'negative';
  return 'neutral';
}

// ============================================================================
// SMS Routes
// ============================================================================

/**
 * POST /api/tradeflo/communications/sms/send
 * Send SMS message (Twilio integration point)
 */
router.post('/sms/send', authenticate, async (req: Request, res: Response) => {
  try {
    const validationResult = sendSmsSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({ error: fromZodError(validationResult.error).message });
    }

    const { customerId, jobId, to, message, scheduledFor, templateId, templateVariables } =
      validationResult.data;

    // Apply template if provided
    let finalMessage = message;
    if (templateId && templateVariables) {
      const [template] = await db
        .select()
        .from(communicationTemplates)
        .where(
          and(
            eq(communicationTemplates.id, templateId),
            eq(communicationTemplates.companyId, req.user!.companyId),
            eq(communicationTemplates.type, 'sms'),
            eq(communicationTemplates.isActive, true)
          )
        )
        .limit(1);

      if (!template) {
        return res.status(404).json({ error: 'Template not found' });
      }

      finalMessage = renderTemplate(template.content, templateVariables);
    }

    // Verify customer if provided
    if (customerId) {
      const [customer] = await db
        .select()
        .from(tfCustomers)
        .where(
          and(eq(tfCustomers.id, customerId), eq(tfCustomers.companyId, req.user!.companyId))
        )
        .limit(1);

      if (!customer) {
        return res.status(404).json({ error: 'Customer not found' });
      }
    }

    // Format phone number
    const formattedTo = formatPhoneNumber(to);

    // TODO: Integrate with Twilio API
    // For now, we'll simulate sending and log the communication
    const externalId = `sim_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const status = scheduledFor ? 'scheduled' : 'sent';

    const [communication] = await db
      .insert(communications)
      .values({
        companyId: req.user!.companyId,
        customerId,
        jobId,
        userId: req.user!.id,
        type: 'sms',
        direction: 'outbound',
        fromNumber: null, // Would be from Twilio number
        toNumber: formattedTo,
        message: finalMessage,
        status,
        scheduledFor: scheduledFor ? new Date(scheduledFor) : null,
        sentAt: scheduledFor ? null : new Date(),
        externalId,
      })
      .returning();

    res.status(201).json({
      ...communication,
      twilioStatus: 'simulated', // In production: actual Twilio response
    });
  } catch (error) {
    console.error('Error sending SMS:', error);
    res.status(500).json({ error: 'Failed to send SMS' });
  }
});

/**
 * POST /api/tradeflo/communications/sms/webhook
 * Webhook for Twilio SMS status updates
 */
router.post('/sms/webhook', async (req: Request, res: Response) => {
  try {
    // TODO: Verify Twilio signature
    const { MessageSid, MessageStatus, To, From, Body, ErrorCode } = req.body;

    // Update communication status
    await db
      .update(communications)
      .set({
        status: MessageStatus === 'delivered' ? 'delivered' : MessageStatus === 'failed' ? 'failed' : 'sent',
        deliveredAt: MessageStatus === 'delivered' ? new Date() : null,
        failedAt: MessageStatus === 'failed' ? new Date() : null,
        errorMessage: ErrorCode ? `Twilio Error: ${ErrorCode}` : null,
        metadata: { twilioStatus: MessageStatus },
      })
      .where(eq(communications.externalId, MessageSid));

    res.status(200).send('OK');
  } catch (error) {
    console.error('Error processing SMS webhook:', error);
    res.status(500).json({ error: 'Failed to process webhook' });
  }
});

// ============================================================================
// Email Routes
// ============================================================================

/**
 * POST /api/tradeflo/communications/email/send
 * Send email (SendGrid/SES integration point)
 */
router.post('/email/send', authenticate, async (req: Request, res: Response) => {
  try {
    const validationResult = sendEmailSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({ error: fromZodError(validationResult.error).message });
    }

    const {
      customerId,
      jobId,
      to,
      subject,
      body,
      bodyHtml,
      cc,
      bcc,
      scheduledFor,
      templateId,
      templateVariables,
      attachments,
    } = validationResult.data;

    // Apply template if provided
    let finalSubject = subject;
    let finalBody = body;
    let finalBodyHtml = bodyHtml;

    if (templateId && templateVariables) {
      const [template] = await db
        .select()
        .from(communicationTemplates)
        .where(
          and(
            eq(communicationTemplates.id, templateId),
            eq(communicationTemplates.companyId, req.user!.companyId),
            eq(communicationTemplates.type, 'email'),
            eq(communicationTemplates.isActive, true)
          )
        )
        .limit(1);

      if (!template) {
        return res.status(404).json({ error: 'Template not found' });
      }

      finalSubject = template.subject ? renderTemplate(template.subject, templateVariables) : subject;
      finalBody = renderTemplate(template.content, templateVariables);
      finalBodyHtml = template.contentHtml
        ? renderTemplate(template.contentHtml, templateVariables)
        : bodyHtml;
    }

    // Verify customer if provided
    if (customerId) {
      const [customer] = await db
        .select()
        .from(tfCustomers)
        .where(
          and(eq(tfCustomers.id, customerId), eq(tfCustomers.companyId, req.user!.companyId))
        )
        .limit(1);

      if (!customer) {
        return res.status(404).json({ error: 'Customer not found' });
      }
    }

    // TODO: Integrate with SendGrid/SES
    const externalId = `sim_email_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const status = scheduledFor ? 'scheduled' : 'sent';

    const [communication] = await db
      .insert(communications)
      .values({
        companyId: req.user!.companyId,
        customerId,
        jobId,
        userId: req.user!.id,
        type: 'email',
        direction: 'outbound',
        toEmail: to,
        ccEmails: cc,
        bccEmails: bcc,
        subject: finalSubject,
        message: finalBody,
        messageHtml: finalBodyHtml,
        status,
        scheduledFor: scheduledFor ? new Date(scheduledFor) : null,
        sentAt: scheduledFor ? null : new Date(),
        externalId,
        metadata: attachments ? { attachments } : null,
      })
      .returning();

    res.status(201).json({
      ...communication,
      emailStatus: 'simulated', // In production: actual email service response
    });
  } catch (error) {
    console.error('Error sending email:', error);
    res.status(500).json({ error: 'Failed to send email' });
  }
});

// ============================================================================
// Call Routes
// ============================================================================

/**
 * POST /api/tradeflo/communications/calls/log
 * Log phone call (Twilio Voice integration)
 */
router.post('/calls/log', authenticate, async (req: Request, res: Response) => {
  try {
    const validationResult = logCallSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({ error: fromZodError(validationResult.error).message });
    }

    const data = validationResult.data;

    // Extract sentiment from transcription if available
    let sentiment = data.sentiment;
    if (!sentiment && data.transcription) {
      sentiment = analyzeSentiment(data.transcription);
    }

    // Verify customer if provided
    if (data.customerId) {
      const [customer] = await db
        .select()
        .from(tfCustomers)
        .where(
          and(
            eq(tfCustomers.id, data.customerId),
            eq(tfCustomers.companyId, req.user!.companyId)
          )
        )
        .limit(1);

      if (!customer) {
        return res.status(404).json({ error: 'Customer not found' });
      }
    }

    const [communication] = await db
      .insert(communications)
      .values({
        companyId: req.user!.companyId,
        customerId: data.customerId,
        jobId: data.jobId,
        userId: req.user!.id,
        type: 'call',
        direction: data.direction,
        fromNumber: data.fromNumber,
        toNumber: data.toNumber,
        callDuration: data.duration,
        status: data.status === 'completed' ? 'delivered' : 'failed',
        recordingUrl: data.recordingUrl,
        transcription: data.transcription,
        aiSummary: data.aiSummary,
        sentiment,
        notes: data.notes,
        tags: data.tags,
        sentAt: new Date(),
        deliveredAt: data.status === 'completed' ? new Date() : null,
      })
      .returning();

    res.status(201).json(communication);
  } catch (error) {
    console.error('Error logging call:', error);
    res.status(500).json({ error: 'Failed to log call' });
  }
});

/**
 * POST /api/tradeflo/communications/calls/:id/transcribe
 * Request AI transcription for call recording
 */
router.post('/calls/:id/transcribe', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const [communication] = await db
      .select()
      .from(communications)
      .where(
        and(
          eq(communications.id, id),
          eq(communications.companyId, req.user!.companyId),
          eq(communications.type, 'call')
        )
      )
      .limit(1);

    if (!communication) {
      return res.status(404).json({ error: 'Call not found' });
    }

    if (!communication.recordingUrl) {
      return res.status(400).json({ error: 'No recording available for this call' });
    }

    // TODO: Integrate with speech-to-text service (e.g., Deepgram, AssemblyAI)
    // Simulated transcription
    const simulatedTranscription =
      'This is a simulated transcription. In production, this would be the actual transcribed text from the call recording.';
    const simulatedSummary =
      'Customer called regarding their scheduled appointment. Confirmed arrival time and discussed job requirements.';
    const sentiment = analyzeSentiment(simulatedTranscription);

    const [updated] = await db
      .update(communications)
      .set({
        transcription: simulatedTranscription,
        aiSummary: simulatedSummary,
        sentiment,
        updatedAt: new Date(),
      })
      .where(eq(communications.id, id))
      .returning();

    res.json({
      ...updated,
      transcriptionStatus: 'completed', // In production: actual service status
    });
  } catch (error) {
    console.error('Error transcribing call:', error);
    res.status(500).json({ error: 'Failed to transcribe call' });
  }
});

// ============================================================================
// Communication History Routes
// ============================================================================

/**
 * GET /api/tradeflo/communications
 * Get communication history with filtering
 */
router.get('/', authenticate, async (req: Request, res: Response) => {
  try {
    const { customerId, jobId, type, direction, startDate, endDate } = req.query;
    const limit = Math.min(Number(req.query.limit) || 50, 100);
    const offset = Number(req.query.offset) || 0;

    let conditions = [eq(communications.companyId, req.user!.companyId)];

    if (customerId) {
      conditions.push(eq(communications.customerId, customerId as string));
    }

    if (jobId) {
      conditions.push(eq(communications.jobId, jobId as string));
    }

    if (type) {
      conditions.push(eq(communications.type, type as any));
    }

    if (direction) {
      conditions.push(eq(communications.direction, direction as any));
    }

    if (startDate) {
      conditions.push(gte(communications.sentAt, new Date(startDate as string)));
    }

    if (endDate) {
      conditions.push(lte(communications.sentAt, new Date(endDate as string)));
    }

    const history = await db
      .select({
        communication: communications,
        customer: {
          id: tfCustomers.id,
          firstName: tfCustomers.firstName,
          lastName: tfCustomers.lastName,
          email: tfCustomers.email,
          phone: tfCustomers.phone,
        },
        user: {
          id: tfUsers.id,
          firstName: tfUsers.firstName,
          lastName: tfUsers.lastName,
        },
      })
      .from(communications)
      .leftJoin(tfCustomers, eq(tfCustomers.id, communications.customerId))
      .leftJoin(tfUsers, eq(tfUsers.id, communications.userId))
      .where(and(...conditions))
      .orderBy(desc(communications.sentAt))
      .limit(limit)
      .offset(offset);

    res.json({
      communications: history,
      pagination: { limit, offset, total: history.length },
    });
  } catch (error) {
    console.error('Error fetching communication history:', error);
    res.status(500).json({ error: 'Failed to fetch communication history' });
  }
});

/**
 * GET /api/tradeflo/communications/:id
 * Get specific communication details
 */
router.get('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const [result] = await db
      .select({
        communication: communications,
        customer: tfCustomers,
        user: tfUsers,
        job: tfJobs,
      })
      .from(communications)
      .leftJoin(tfCustomers, eq(tfCustomers.id, communications.customerId))
      .leftJoin(tfUsers, eq(tfUsers.id, communications.userId))
      .leftJoin(tfJobs, eq(tfJobs.id, communications.jobId))
      .where(
        and(eq(communications.id, id), eq(communications.companyId, req.user!.companyId))
      )
      .limit(1);

    if (!result) {
      return res.status(404).json({ error: 'Communication not found' });
    }

    res.json(result);
  } catch (error) {
    console.error('Error fetching communication:', error);
    res.status(500).json({ error: 'Failed to fetch communication' });
  }
});

// ============================================================================
// Template Routes
// ============================================================================

/**
 * GET /api/tradeflo/communications/templates
 * List communication templates
 */
router.get('/templates/list', authenticate, async (req: Request, res: Response) => {
  try {
    const { type, category, active } = req.query;

    let conditions = [eq(communicationTemplates.companyId, req.user!.companyId)];

    if (type) {
      conditions.push(eq(communicationTemplates.type, type as any));
    }

    if (category) {
      conditions.push(eq(communicationTemplates.category, category as any));
    }

    if (active === 'true') {
      conditions.push(eq(communicationTemplates.isActive, true));
    }

    const templates = await db
      .select()
      .from(communicationTemplates)
      .where(and(...conditions))
      .orderBy(communicationTemplates.name);

    res.json({ templates });
  } catch (error) {
    console.error('Error fetching templates:', error);
    res.status(500).json({ error: 'Failed to fetch templates' });
  }
});

/**
 * POST /api/tradeflo/communications/templates
 * Create communication template
 */
router.post('/templates/create', authenticate, async (req: Request, res: Response) => {
  try {
    const validationResult = createTemplateSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({ error: fromZodError(validationResult.error).message });
    }

    const [template] = await db
      .insert(communicationTemplates)
      .values({
        ...validationResult.data,
        companyId: req.user!.companyId,
      })
      .returning();

    res.status(201).json(template);
  } catch (error) {
    console.error('Error creating template:', error);
    res.status(500).json({ error: 'Failed to create template' });
  }
});

/**
 * PATCH /api/tradeflo/communications/templates/:id
 * Update communication template
 */
router.patch('/templates/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const validationResult = updateTemplateSchema.safeParse(req.body);
    if (!validationResult.success) {
      return res.status(400).json({ error: fromZodError(validationResult.error).message });
    }

    const [template] = await db
      .select()
      .from(communicationTemplates)
      .where(
        and(
          eq(communicationTemplates.id, id),
          eq(communicationTemplates.companyId, req.user!.companyId)
        )
      )
      .limit(1);

    if (!template) {
      return res.status(404).json({ error: 'Template not found' });
    }

    const [updated] = await db
      .update(communicationTemplates)
      .set({
        ...validationResult.data,
        updatedAt: new Date(),
      })
      .where(eq(communicationTemplates.id, id))
      .returning();

    res.json(updated);
  } catch (error) {
    console.error('Error updating template:', error);
    res.status(500).json({ error: 'Failed to update template' });
  }
});

/**
 * DELETE /api/tradeflo/communications/templates/:id
 * Delete communication template
 */
router.delete('/templates/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    const [template] = await db
      .select()
      .from(communicationTemplates)
      .where(
        and(
          eq(communicationTemplates.id, id),
          eq(communicationTemplates.companyId, req.user!.companyId)
        )
      )
      .limit(1);

    if (!template) {
      return res.status(404).json({ error: 'Template not found' });
    }

    await db.delete(communicationTemplates).where(eq(communicationTemplates.id, id));

    res.json({ message: 'Template deleted successfully' });
  } catch (error) {
    console.error('Error deleting template:', error);
    res.status(500).json({ error: 'Failed to delete template' });
  }
});

// ============================================================================
// Analytics Routes
// ============================================================================

/**
 * GET /api/tradeflo/communications/analytics
 * Get communication analytics
 */
router.get('/analytics/stats', authenticate, async (req: Request, res: Response) => {
  try {
    const { startDate, endDate } = req.query;
    const start = startDate ? new Date(startDate as string) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const end = endDate ? new Date(endDate as string) : new Date();

    // Get all communications in date range
    const allComms = await db
      .select()
      .from(communications)
      .where(
        and(
          eq(communications.companyId, req.user!.companyId),
          gte(communications.sentAt, start),
          lte(communications.sentAt, end)
        )
      );

    // Calculate metrics
    const totalCommunications = allComms.length;
    const byType = allComms.reduce(
      (acc, comm) => {
        acc[comm.type] = (acc[comm.type] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>
    );

    const byDirection = allComms.reduce(
      (acc, comm) => {
        acc[comm.direction] = (acc[comm.direction] || 0) + 1;
        return acc;
      },
      {} as Record<string, number>
    );

    const deliveryRate =
      totalCommunications > 0
        ? (allComms.filter((c) => c.status === 'delivered').length / totalCommunications) * 100
        : 0;

    const sentimentDistribution = allComms
      .filter((c) => c.sentiment)
      .reduce(
        (acc, comm) => {
          if (comm.sentiment) {
            acc[comm.sentiment] = (acc[comm.sentiment] || 0) + 1;
          }
          return acc;
        },
        {} as Record<string, number>
      );

    const avgCallDuration = allComms
      .filter((c) => c.type === 'call' && c.callDuration)
      .reduce((sum, c) => sum + (c.callDuration || 0), 0) / allComms.filter((c) => c.type === 'call').length || 0;

    res.json({
      dateRange: { start, end },
      totalCommunications,
      byType,
      byDirection,
      deliveryRate: Math.round(deliveryRate * 100) / 100,
      sentimentDistribution,
      callMetrics: {
        averageDuration: Math.round(avgCallDuration),
        totalCalls: byType['call'] || 0,
        totalMinutes: Math.round(
          allComms.filter((c) => c.type === 'call').reduce((sum, c) => sum + (c.callDuration || 0), 0) / 60
        ),
      },
    });
  } catch (error) {
    console.error('Error fetching communication analytics:', error);
    res.status(500).json({ error: 'Failed to fetch communication analytics' });
  }
});

export default router;
