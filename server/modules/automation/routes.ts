import { Router, Request, Response } from 'express';
import automationService from './automationService.js';
import webhookService from './webhookService.js';
import workflowEngine from './workflowEngine.js';

const router = Router();

// ============================================================================
// AUTOMATION ENDPOINTS
// ============================================================================

/**
 * POST /api/automation/automations
 * Create a new automation
 */
router.post('/automations', async (req: Request, res: Response) => {
  try {
    const automation = req.body;
    const result = await automationService.createAutomation(automation);

    if (result.success) {
      res.status(201).json({
        success: true,
        automationId: result.automationId,
        message: 'Automation created successfully'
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
      error: error instanceof Error ? error.message : 'Failed to create automation'
    });
  }
});

/**
 * GET /api/automation/automations/:automationId
 * Get automation by ID
 */
router.get('/automations/:automationId', async (req: Request, res: Response) => {
  try {
    const { automationId } = req.params;
    const automation = await automationService.getAutomation(automationId);

    if (automation) {
      res.json({
        success: true,
        automation
      });
    } else {
      res.status(404).json({
        success: false,
        error: 'Automation not found'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch automation'
    });
  }
});

/**
 * GET /api/automation/automations
 * List automations with optional filters
 */
router.get('/automations', async (req: Request, res: Response) => {
  try {
    const filters: any = {};

    if (req.query.triggerType) {
      filters.triggerType = req.query.triggerType as string;
    }
    if (req.query.isActive !== undefined) {
      filters.isActive = req.query.isActive === 'true';
    }
    if (req.query.limit) {
      filters.limit = parseInt(req.query.limit as string);
    }

    const automations = await automationService.listAutomations(filters);

    res.json({
      success: true,
      count: automations.length,
      automations
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to list automations'
    });
  }
});

/**
 * PATCH /api/automation/automations/:automationId
 * Update automation
 */
router.patch('/automations/:automationId', async (req: Request, res: Response) => {
  try {
    const { automationId } = req.params;
    const updates = req.body;

    const result = await automationService.updateAutomation(automationId, updates);

    if (result.success) {
      res.json({
        success: true,
        message: 'Automation updated successfully'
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
      error: error instanceof Error ? error.message : 'Failed to update automation'
    });
  }
});

/**
 * DELETE /api/automation/automations/:automationId
 * Delete automation
 */
router.delete('/automations/:automationId', async (req: Request, res: Response) => {
  try {
    const { automationId } = req.params;
    const result = await automationService.deleteAutomation(automationId);

    if (result.success) {
      res.json({
        success: true,
        message: 'Automation deleted successfully'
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
      error: error instanceof Error ? error.message : 'Failed to delete automation'
    });
  }
});

/**
 * POST /api/automation/automations/:automationId/toggle
 * Toggle automation active status
 */
router.post('/automations/:automationId/toggle', async (req: Request, res: Response) => {
  try {
    const { automationId } = req.params;
    const { isActive } = req.body;

    if (typeof isActive !== 'boolean') {
      return res.status(400).json({
        success: false,
        error: 'isActive must be a boolean'
      });
    }

    const result = await automationService.toggleAutomation(automationId, isActive);

    if (result.success) {
      res.json({
        success: true,
        message: `Automation ${isActive ? 'activated' : 'deactivated'} successfully`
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
      error: error instanceof Error ? error.message : 'Failed to toggle automation'
    });
  }
});

/**
 * POST /api/automation/automations/:automationId/execute
 * Manually execute automation
 */
router.post('/automations/:automationId/execute', async (req: Request, res: Response) => {
  try {
    const { automationId } = req.params;
    const { triggerData = {}, triggeredBy = 'manual' } = req.body;

    const result = await workflowEngine.executeAutomation(automationId, triggerData, triggeredBy);

    if (result.success) {
      res.json({
        success: true,
        executionId: result.executionId,
        message: 'Automation executed successfully'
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
      error: error instanceof Error ? error.message : 'Failed to execute automation'
    });
  }
});

/**
 * GET /api/automation/executions
 * Get automation execution history
 */
router.get('/executions', async (req: Request, res: Response) => {
  try {
    const filters: any = {};

    if (req.query.automationId) {
      filters.automationId = req.query.automationId as string;
    }
    if (req.query.status) {
      filters.status = req.query.status as string;
    }
    if (req.query.limit) {
      filters.limit = parseInt(req.query.limit as string);
    }

    const executions = await automationService.getExecutions(filters);

    res.json({
      success: true,
      count: executions.length,
      executions
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch executions'
    });
  }
});

/**
 * POST /api/automation/clear-cache
 * Clear automation cache
 */
router.post('/clear-cache', (req: Request, res: Response) => {
  try {
    automationService.clearCache();
    res.json({
      success: true,
      message: 'Automation cache cleared successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to clear cache'
    });
  }
});

// ============================================================================
// WEBHOOK ENDPOINTS
// ============================================================================

/**
 * POST /api/automation/webhooks
 * Create a new webhook
 */
router.post('/webhooks', async (req: Request, res: Response) => {
  try {
    const webhook = req.body;
    const result = await webhookService.createWebhook(webhook);

    if (result.success) {
      res.status(201).json({
        success: true,
        webhookId: result.webhookId,
        message: 'Webhook created successfully'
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
      error: error instanceof Error ? error.message : 'Failed to create webhook'
    });
  }
});

/**
 * GET /api/automation/webhooks/:webhookId
 * Get webhook by ID
 */
router.get('/webhooks/:webhookId', async (req: Request, res: Response) => {
  try {
    const { webhookId } = req.params;
    const webhook = await webhookService.getWebhook(webhookId);

    if (webhook) {
      res.json({
        success: true,
        webhook
      });
    } else {
      res.status(404).json({
        success: false,
        error: 'Webhook not found'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch webhook'
    });
  }
});

/**
 * GET /api/automation/webhooks
 * List webhooks with optional filters
 */
router.get('/webhooks', async (req: Request, res: Response) => {
  try {
    const filters: any = {};

    if (req.query.event) {
      filters.event = req.query.event as string;
    }
    if (req.query.isActive !== undefined) {
      filters.isActive = req.query.isActive === 'true';
    }
    if (req.query.limit) {
      filters.limit = parseInt(req.query.limit as string);
    }

    const webhooks = await webhookService.listWebhooks(filters);

    res.json({
      success: true,
      count: webhooks.length,
      webhooks
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to list webhooks'
    });
  }
});

/**
 * POST /api/automation/webhooks/:webhookId/send
 * Send webhook
 */
router.post('/webhooks/:webhookId/send', async (req: Request, res: Response) => {
  try {
    const { webhookId } = req.params;
    const { event, payload } = req.body;

    if (!event || !payload) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: event, payload'
      });
    }

    const result = await webhookService.sendWebhook(webhookId, event, payload);

    if (result.success) {
      res.json({
        success: true,
        deliveryId: result.deliveryId,
        message: 'Webhook sent successfully'
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error,
        deliveryId: result.deliveryId
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to send webhook'
    });
  }
});

/**
 * POST /api/automation/webhooks/incoming/:source
 * Receive incoming webhook
 */
router.post('/webhooks/incoming/:source', async (req: Request, res: Response) => {
  try {
    const { source } = req.params;
    const payload = req.body;
    const headers = req.headers as Record<string, string>;

    // Extract signature from common header names
    const signature =
      headers['x-webhook-signature'] ||
      headers['x-signature'] ||
      headers['stripe-signature'] ||
      headers['x-twilio-signature'] ||
      '';

    // Extract event type from payload or headers
    const event =
      payload.event ||
      payload.type ||
      payload.eventType ||
      headers['x-event-type'] ||
      'webhook_received';

    const result = await webhookService.processIncomingWebhook(
      source,
      event,
      payload,
      headers,
      signature
    );

    if (result.success) {
      res.json({
        success: true,
        incomingId: result.incomingId,
        automationsTriggered: result.automationsTriggered,
        message: 'Webhook processed successfully'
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
      error: error instanceof Error ? error.message : 'Failed to process incoming webhook'
    });
  }
});

// ============================================================================
// HEALTH CHECK
// ============================================================================

/**
 * GET /api/automation/health
 * Health check endpoint
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'Automation module operational',
    timestamp: new Date().toISOString(),
    services: {
      automations: 'available',
      webhooks: 'available',
      workflows: 'available'
    }
  });
});

export default router;
