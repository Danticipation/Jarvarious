import { Router, Request, Response } from "express";
import { webhooksService } from "./webhooksService.js";

const router = Router();

// ============================================================================
// Webhook Management Endpoints
// ============================================================================

/**
 * POST /api/webhooks
 * Create a new webhook
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const {
      name,
      url,
      description,
      events,
      secret,
      isActive,
      filters,
      headers,
      retryPolicy,
      createdBy
    } = req.body;

    if (!name || !url || !events || !Array.isArray(events) || !createdBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, url, events (array), createdBy'
      });
    }

    const webhook = await webhooksService.createWebhook({
      name,
      url,
      description,
      events,
      secret,
      isActive,
      filters,
      headers,
      retryPolicy,
      createdBy
    });

    res.status(201).json({ success: true, webhook });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/webhooks
 * List all webhooks with optional filters
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const { isActive, eventType, createdBy } = req.query;

    const webhooks = await webhooksService.listWebhooks({
      isActive: isActive === 'true',
      eventType: eventType as any,
      createdBy: createdBy as string
    });

    res.json({ success: true, count: webhooks.length, webhooks });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/webhooks/:webhookId
 * Get webhook by ID
 */
router.get('/:webhookId', async (req: Request, res: Response) => {
  try {
    const { webhookId } = req.params;

    const webhook = await webhooksService.getWebhook(webhookId);
    if (!webhook) {
      return res.status(404).json({ success: false, error: 'Webhook not found' });
    }

    res.json({ success: true, webhook });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PATCH /api/webhooks/:webhookId
 * Update webhook
 */
router.patch('/:webhookId', async (req: Request, res: Response) => {
  try {
    const { webhookId } = req.params;
    const {
      name,
      url,
      description,
      events,
      isActive,
      filters,
      headers,
      retryPolicy
    } = req.body;

    const webhook = await webhooksService.updateWebhook(webhookId, {
      name,
      url,
      description,
      events,
      isActive,
      filters,
      headers,
      retryPolicy
    });

    res.json({ success: true, webhook });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/webhooks/:webhookId
 * Delete webhook
 */
router.delete('/:webhookId', async (req: Request, res: Response) => {
  try {
    const { webhookId } = req.params;

    await webhooksService.deleteWebhook(webhookId);
    res.json({ success: true, message: 'Webhook deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/webhooks/:webhookId/regenerate-secret
 * Regenerate webhook secret
 */
router.post('/:webhookId/regenerate-secret', async (req: Request, res: Response) => {
  try {
    const { webhookId } = req.params;

    const result = await webhooksService.regenerateSecret(webhookId);
    res.json({ success: true, ...result });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Event Publishing Endpoints
// ============================================================================

/**
 * POST /api/webhooks/events
 * Publish a new event
 */
router.post('/events', async (req: Request, res: Response) => {
  try {
    const { type, source, data, metadata } = req.body;

    if (!type || !source || !data) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: type, source, data'
      });
    }

    const event = await webhooksService.publishEvent({
      type,
      source,
      data,
      metadata
    });

    res.status(201).json({ success: true, event });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/webhooks/events
 * List events with optional filters
 */
router.get('/events', async (req: Request, res: Response) => {
  try {
    const { type, source, limit } = req.query;

    const events = await webhooksService.listEvents({
      type: type as any,
      source: source as string,
      limit: limit ? parseInt(limit as string) : undefined
    });

    res.json({ success: true, count: events.length, events });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/webhooks/events/:eventId
 * Get event by ID
 */
router.get('/events/:eventId', async (req: Request, res: Response) => {
  try {
    const { eventId } = req.params;

    const event = await webhooksService.getEvent(eventId);
    if (!event) {
      return res.status(404).json({ success: false, error: 'Event not found' });
    }

    res.json({ success: true, event });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Webhook Delivery Endpoints
// ============================================================================

/**
 * GET /api/webhooks/deliveries
 * List webhook deliveries
 */
router.get('/deliveries', async (req: Request, res: Response) => {
  try {
    const { webhookId, eventId, status, limit } = req.query;

    const deliveries = await webhooksService.listDeliveries({
      webhookId: webhookId as string,
      eventId: eventId as string,
      status: status as string,
      limit: limit ? parseInt(limit as string) : undefined
    });

    res.json({ success: true, count: deliveries.length, deliveries });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/webhooks/deliveries/:deliveryId
 * Get delivery by ID
 */
router.get('/deliveries/:deliveryId', async (req: Request, res: Response) => {
  try {
    const { deliveryId } = req.params;

    const delivery = await webhooksService.getDelivery(deliveryId);
    if (!delivery) {
      return res.status(404).json({ success: false, error: 'Delivery not found' });
    }

    res.json({ success: true, delivery });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/webhooks/deliveries/:deliveryId/retry
 * Retry failed delivery
 */
router.post('/deliveries/:deliveryId/retry', async (req: Request, res: Response) => {
  try {
    const { deliveryId } = req.params;

    const delivery = await webhooksService.retryDelivery(deliveryId);
    res.json({ success: true, delivery });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Event Subscription Endpoints
// ============================================================================

/**
 * POST /api/webhooks/subscriptions
 * Create event subscription
 */
router.post('/subscriptions', async (req: Request, res: Response) => {
  try {
    const { userId, eventTypes, filters, endpoint, isActive } = req.body;

    if (!userId || !eventTypes || !Array.isArray(eventTypes)) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: userId, eventTypes (array)'
      });
    }

    const subscription = await webhooksService.createSubscription({
      userId,
      eventTypes,
      filters,
      endpoint,
      isActive
    });

    res.status(201).json({ success: true, subscription });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/webhooks/subscriptions/:userId
 * Get user's subscriptions
 */
router.get('/subscriptions/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    const subscriptions = await webhooksService.listSubscriptions(userId);
    res.json({ success: true, count: subscriptions.length, subscriptions });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/webhooks/subscriptions/:subscriptionId
 * Delete subscription
 */
router.delete('/subscriptions/:subscriptionId', async (req: Request, res: Response) => {
  try {
    const { subscriptionId } = req.params;

    await webhooksService.deleteSubscription(subscriptionId);
    res.json({ success: true, message: 'Subscription deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Analytics Endpoints
// ============================================================================

/**
 * GET /api/webhooks/analytics
 * Get webhook analytics
 */
router.get('/analytics', async (req: Request, res: Response) => {
  try {
    const { webhookId, period, startDate, endDate } = req.query;

    if (!period) {
      return res.status(400).json({
        success: false,
        error: 'Missing required parameter: period (hour, day, week, month)'
      });
    }

    const analytics = await webhooksService.getAnalytics({
      webhookId: webhookId as string,
      period: period as any,
      startDate: startDate as string,
      endDate: endDate as string
    });

    res.json({ success: true, analytics });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Utility Endpoints
// ============================================================================

/**
 * POST /api/webhooks/clear-cache
 * Clear webhooks cache
 */
router.post('/clear-cache', async (req: Request, res: Response) => {
  try {
    await webhooksService.clearCache();
    res.json({ success: true, message: 'Cache cleared successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/webhooks/health
 * Health check endpoint
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    module: 'webhooks',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      webhookManagement: 'available',
      eventPublishing: 'available',
      deliverySystem: 'available',
      subscriptions: 'available',
      analytics: 'available'
    }
  });
});

export default router;
