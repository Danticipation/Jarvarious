import { Router, Request, Response } from "express";
import { emailService } from "./emailService.js";

const router = Router();

// ============================================================================
// Campaign Management Endpoints
// ============================================================================

/**
 * POST /api/email/campaigns
 * Create email campaign
 */
router.post('/campaigns', async (req: Request, res: Response) => {
  try {
    const {
      name,
      subject,
      preheader,
      fromName,
      fromEmail,
      replyTo,
      content,
      type,
      recipients,
      settings,
      tags,
      createdBy
    } = req.body;

    if (!name || !subject || !fromName || !fromEmail || !content || !type || !recipients || !createdBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields'
      });
    }

    const campaign = await emailService.createCampaign({
      name,
      subject,
      preheader,
      fromName,
      fromEmail,
      replyTo,
      content,
      type,
      recipients,
      settings,
      tags,
      createdBy
    });

    res.status(201).json({ success: true, campaign });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/email/campaigns
 * List email campaigns
 */
router.get('/campaigns', async (req: Request, res: Response) => {
  try {
    const { status, type, tags, search, limit } = req.query;

    const campaigns = await emailService.listCampaigns({
      status: status as any,
      type: type as any,
      tags: tags ? (tags as string).split(',') : undefined,
      search: search as string,
      limit: limit ? parseInt(limit as string) : undefined
    });

    res.json({ success: true, count: campaigns.length, campaigns });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/email/campaigns/:campaignId
 * Get email campaign
 */
router.get('/campaigns/:campaignId', async (req: Request, res: Response) => {
  try {
    const { campaignId } = req.params;

    const campaign = await emailService.getCampaign(campaignId);
    if (!campaign) {
      return res.status(404).json({ success: false, error: 'Campaign not found' });
    }

    res.json({ success: true, campaign });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PATCH /api/email/campaigns/:campaignId
 * Update email campaign
 */
router.patch('/campaigns/:campaignId', async (req: Request, res: Response) => {
  try {
    const { campaignId } = req.params;
    const { name, subject, content, recipients, settings, tags } = req.body;

    const campaign = await emailService.updateCampaign(campaignId, {
      name,
      subject,
      content,
      recipients,
      settings,
      tags
    });

    res.json({ success: true, campaign });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/email/campaigns/:campaignId
 * Delete email campaign
 */
router.delete('/campaigns/:campaignId', async (req: Request, res: Response) => {
  try {
    const { campaignId } = req.params;

    await emailService.deleteCampaign(campaignId);
    res.json({ success: true, message: 'Campaign deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/email/campaigns/:campaignId/schedule
 * Schedule email campaign
 */
router.post('/campaigns/:campaignId/schedule', async (req: Request, res: Response) => {
  try {
    const { campaignId } = req.params;
    const { scheduledAt } = req.body;

    if (!scheduledAt) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: scheduledAt'
      });
    }

    const campaign = await emailService.scheduleCampaign(campaignId, scheduledAt);
    res.json({ success: true, campaign });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/email/campaigns/:campaignId/send
 * Send email campaign
 */
router.post('/campaigns/:campaignId/send', async (req: Request, res: Response) => {
  try {
    const { campaignId } = req.params;

    const campaign = await emailService.sendCampaign(campaignId);
    res.json({ success: true, campaign });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// List Management Endpoints
// ============================================================================

/**
 * POST /api/email/lists
 * Create email list
 */
router.post('/lists', async (req: Request, res: Response) => {
  try {
    const { name, description, doubleOptIn, tags, createdBy } = req.body;

    if (!name || !createdBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, createdBy'
      });
    }

    const list = await emailService.createList({
      name,
      description,
      doubleOptIn,
      tags,
      createdBy
    });

    res.status(201).json({ success: true, list });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/email/lists
 * List email lists
 */
router.get('/lists', async (req: Request, res: Response) => {
  try {
    const lists = await emailService.listLists();
    res.json({ success: true, count: lists.length, lists });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/email/lists/:listId
 * Delete email list
 */
router.delete('/lists/:listId', async (req: Request, res: Response) => {
  try {
    const { listId } = req.params;

    await emailService.deleteList(listId);
    res.json({ success: true, message: 'List deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Subscriber Management Endpoints
// ============================================================================

/**
 * POST /api/email/subscribers
 * Add subscriber
 */
router.post('/subscribers', async (req: Request, res: Response) => {
  try {
    const { email, firstName, lastName, phone, listIds, tags, customFields, source } = req.body;

    if (!email || !listIds || listIds.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: email, listIds'
      });
    }

    const subscriber = await emailService.addSubscriber({
      email,
      firstName,
      lastName,
      phone,
      listIds,
      tags,
      customFields,
      source
    });

    res.status(201).json({ success: true, subscriber });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/email/subscribers
 * List subscribers
 */
router.get('/subscribers', async (req: Request, res: Response) => {
  try {
    const { listId, status, tags, search, limit } = req.query;

    const subscribers = await emailService.listSubscribers({
      listId: listId as string,
      status: status as any,
      tags: tags ? (tags as string).split(',') : undefined,
      search: search as string,
      limit: limit ? parseInt(limit as string) : undefined
    });

    res.json({ success: true, count: subscribers.length, subscribers });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/email/subscribers/:subscriberId/unsubscribe
 * Unsubscribe subscriber
 */
router.post('/subscribers/:subscriberId/unsubscribe', async (req: Request, res: Response) => {
  try {
    const { subscriberId } = req.params;

    const subscriber = await emailService.unsubscribe(subscriberId);
    res.json({ success: true, subscriber });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Segment Management Endpoints
// ============================================================================

/**
 * POST /api/email/segments
 * Create segment
 */
router.post('/segments', async (req: Request, res: Response) => {
  try {
    const { name, listId, conditions, matchType } = req.body;

    if (!name || !listId || !conditions || !matchType) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, listId, conditions, matchType'
      });
    }

    const segment = await emailService.createSegment({
      name,
      listId,
      conditions,
      matchType
    });

    res.status(201).json({ success: true, segment });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/email/segments
 * List segments
 */
router.get('/segments', async (req: Request, res: Response) => {
  try {
    const { listId } = req.query;

    const segments = await emailService.listSegments(listId as string);
    res.json({ success: true, count: segments.length, segments });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Template Management Endpoints
// ============================================================================

/**
 * POST /api/email/templates
 * Create email template
 */
router.post('/templates', async (req: Request, res: Response) => {
  try {
    const { name, description, html, category, isPublic, createdBy } = req.body;

    if (!name || !html || !category || !createdBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, html, category, createdBy'
      });
    }

    const template = await emailService.createTemplate({
      name,
      description,
      html,
      category,
      isPublic,
      createdBy
    });

    res.status(201).json({ success: true, template });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/email/templates
 * List email templates
 */
router.get('/templates', async (req: Request, res: Response) => {
  try {
    const { category } = req.query;

    const templates = await emailService.listTemplates(category as string);
    res.json({ success: true, count: templates.length, templates });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Automation Workflow Endpoints
// ============================================================================

/**
 * POST /api/email/workflows
 * Create automation workflow
 */
router.post('/workflows', async (req: Request, res: Response) => {
  try {
    const { name, description, trigger, actions, createdBy } = req.body;

    if (!name || !trigger || !actions || !createdBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, trigger, actions, createdBy'
      });
    }

    const workflow = await emailService.createWorkflow({
      name,
      description,
      trigger,
      actions,
      createdBy
    });

    res.status(201).json({ success: true, workflow });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/email/workflows
 * List automation workflows
 */
router.get('/workflows', async (req: Request, res: Response) => {
  try {
    const workflows = await emailService.listWorkflows();
    res.json({ success: true, count: workflows.length, workflows });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/email/workflows/:workflowId/activate
 * Activate automation workflow
 */
router.post('/workflows/:workflowId/activate', async (req: Request, res: Response) => {
  try {
    const { workflowId } = req.params;

    const workflow = await emailService.activateWorkflow(workflowId);
    res.json({ success: true, workflow });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/email/workflows/:workflowId/deactivate
 * Deactivate automation workflow
 */
router.post('/workflows/:workflowId/deactivate', async (req: Request, res: Response) => {
  try {
    const { workflowId } = req.params;

    const workflow = await emailService.deactivateWorkflow(workflowId);
    res.json({ success: true, workflow });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Health Check Endpoint
// ============================================================================

/**
 * GET /api/email/health
 * Health check endpoint
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    module: 'email',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      campaigns: 'available',
      lists: 'available',
      subscribers: 'available',
      segments: 'available',
      templates: 'available',
      workflows: 'available'
    }
  });
});

export default router;
