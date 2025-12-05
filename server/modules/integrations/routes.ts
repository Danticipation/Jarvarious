import { Router, Request, Response } from "express";
import { integrationsService } from "./integrationsService.js";
import { oauthService } from "./oauthService.js";

const router = Router();

// ============================================================================
// Integration Management Endpoints
// ============================================================================

/**
 * POST /api/integrations
 * Create a new integration
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const {
      userId,
      provider,
      displayName,
      config,
      credentials,
      capabilities,
      syncEnabled,
      syncFrequency,
      metadata
    } = req.body;

    if (!userId || !provider || !displayName) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: userId, provider, displayName'
      });
    }

    const integration = await integrationsService.createIntegration({
      userId,
      provider,
      displayName,
      config,
      credentials,
      capabilities,
      syncEnabled,
      syncFrequency,
      metadata
    });

    res.status(201).json({ success: true, integration });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/integrations/:integrationId
 * Get integration by ID
 */
router.get('/:integrationId', async (req: Request, res: Response) => {
  try {
    const { integrationId } = req.params;

    const integration = await integrationsService.getIntegration(integrationId);
    if (!integration) {
      return res.status(404).json({ success: false, error: 'Integration not found' });
    }

    res.json({ success: true, integration });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/integrations
 * List integrations with filters
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const { userId, provider, status, syncEnabled } = req.query;

    const integrations = await integrationsService.listIntegrations({
      userId: userId as string,
      provider: provider as any,
      status: status as any,
      syncEnabled: syncEnabled === 'true' ? true : syncEnabled === 'false' ? false : undefined
    });

    res.json({ success: true, count: integrations.length, integrations });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PATCH /api/integrations/:integrationId
 * Update integration
 */
router.patch('/:integrationId', async (req: Request, res: Response) => {
  try {
    const { integrationId } = req.params;
    const updates = req.body;

    const integration = await integrationsService.updateIntegration(integrationId, updates);
    res.json({ success: true, integration });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/integrations/:integrationId
 * Delete integration
 */
router.delete('/:integrationId', async (req: Request, res: Response) => {
  try {
    const { integrationId } = req.params;

    await integrationsService.deleteIntegration(integrationId);
    res.json({ success: true, message: 'Integration deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/integrations/:integrationId/refresh-token
 * Refresh OAuth access token
 */
router.post('/:integrationId/refresh-token', async (req: Request, res: Response) => {
  try {
    const { integrationId } = req.params;

    const integration = await integrationsService.refreshToken(integrationId);
    res.json({ success: true, integration });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/integrations/:integrationId/test-connection
 * Test integration connection
 */
router.post('/:integrationId/test-connection', async (req: Request, res: Response) => {
  try {
    const { integrationId } = req.params;

    const result = await integrationsService.testConnection(integrationId);
    res.json({ success: true, test: result });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// OAuth Flow Endpoints
// ============================================================================

/**
 * POST /api/integrations/oauth/authorize
 * Generate OAuth authorization URL
 */
router.post('/oauth/authorize', async (req: Request, res: Response) => {
  try {
    const { userId, provider, clientId, redirectUri, scopes, metadata } = req.body;

    if (!userId || !provider || !clientId || !redirectUri) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: userId, provider, clientId, redirectUri'
      });
    }

    const authUrl = await oauthService.generateAuthorizationUrl({
      userId,
      provider,
      clientId,
      redirectUri,
      scopes,
      metadata
    });

    res.json({ success: true, authUrl });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/integrations/oauth/callback
 * Handle OAuth callback and exchange code for token
 */
router.post('/oauth/callback', async (req: Request, res: Response) => {
  try {
    const { provider, code, state, clientId, clientSecret, redirectUri } = req.body;

    if (!provider || !code || !state || !clientId || !clientSecret || !redirectUri) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: provider, code, state, clientId, clientSecret, redirectUri'
      });
    }

    const tokenResponse = await oauthService.exchangeCodeForToken({
      provider,
      code,
      state,
      clientId,
      clientSecret,
      redirectUri
    });

    res.json({ success: true, tokens: tokenResponse });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/integrations/oauth/refresh
 * Refresh OAuth access token
 */
router.post('/oauth/refresh', async (req: Request, res: Response) => {
  try {
    const { provider, refreshToken, clientId, clientSecret } = req.body;

    if (!provider || !refreshToken || !clientId || !clientSecret) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: provider, refreshToken, clientId, clientSecret'
      });
    }

    const tokenResponse = await oauthService.refreshAccessToken({
      provider,
      refreshToken,
      clientId,
      clientSecret
    });

    res.json({ success: true, tokens: tokenResponse });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/integrations/oauth/revoke
 * Revoke OAuth token
 */
router.post('/oauth/revoke', async (req: Request, res: Response) => {
  try {
    const { provider, token, clientId, clientSecret } = req.body;

    if (!provider || !token || !clientId || !clientSecret) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: provider, token, clientId, clientSecret'
      });
    }

    await oauthService.revokeToken({
      provider,
      token,
      clientId,
      clientSecret
    });

    res.json({ success: true, message: 'Token revoked successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/integrations/oauth/providers
 * List available OAuth providers
 */
router.get('/oauth/providers', (req: Request, res: Response) => {
  try {
    const providers = oauthService.getAllProviderConfigs();
    res.json({ success: true, count: providers.length, providers });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/integrations/oauth/providers/:provider
 * Get OAuth provider configuration
 */
router.get('/oauth/providers/:provider', (req: Request, res: Response) => {
  try {
    const { provider } = req.params;
    const config = oauthService.getProviderConfig(provider as any);

    if (!config) {
      return res.status(404).json({ success: false, error: 'Provider not found' });
    }

    res.json({ success: true, config });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/integrations/oauth/cleanup-states
 * Cleanup expired OAuth states
 */
router.post('/oauth/cleanup-states', async (req: Request, res: Response) => {
  try {
    const count = await oauthService.cleanupExpiredStates();
    res.json({ success: true, message: `Cleaned up ${count} expired states` });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Webhook Endpoints
// ============================================================================

/**
 * POST /api/integrations/webhooks
 * Create webhook event (typically called by external services)
 */
router.post('/webhooks', async (req: Request, res: Response) => {
  try {
    const { integrationId, provider, eventType, payload, verified } = req.body;
    const headers = req.headers as Record<string, string>;

    if (!integrationId || !provider || !eventType) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: integrationId, provider, eventType'
      });
    }

    const webhookEvent = await integrationsService.createWebhookEvent({
      integrationId,
      provider,
      eventType,
      payload,
      headers,
      verified
    });

    res.status(201).json({ success: true, event: webhookEvent });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/integrations/webhooks/:eventId
 * Get webhook event by ID
 */
router.get('/webhooks/:eventId', async (req: Request, res: Response) => {
  try {
    const { eventId } = req.params;

    const event = await integrationsService.getWebhookEvent(eventId);
    if (!event) {
      return res.status(404).json({ success: false, error: 'Webhook event not found' });
    }

    res.json({ success: true, event });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/integrations/webhooks
 * List webhook events with filters
 */
router.get('/webhooks', async (req: Request, res: Response) => {
  try {
    const { integrationId, provider, processed, eventType } = req.query;

    const events = await integrationsService.listWebhookEvents({
      integrationId: integrationId as string,
      provider: provider as any,
      processed: processed === 'true' ? true : processed === 'false' ? false : undefined,
      eventType: eventType as string
    });

    res.json({ success: true, count: events.length, events });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/integrations/webhooks/:eventId/mark-processed
 * Mark webhook event as processed
 */
router.post('/webhooks/:eventId/mark-processed', async (req: Request, res: Response) => {
  try {
    const { eventId } = req.params;
    const { success, error } = req.body;

    const event = await integrationsService.markWebhookProcessed(
      eventId,
      success ?? true,
      error
    );

    res.json({ success: true, event });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/integrations/webhooks/:eventId/retry
 * Retry webhook event processing
 */
router.post('/webhooks/:eventId/retry', async (req: Request, res: Response) => {
  try {
    const { eventId } = req.params;

    const event = await integrationsService.retryWebhookEvent(eventId);
    res.json({ success: true, event });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Sync Management Endpoints
// ============================================================================

/**
 * POST /api/integrations/:integrationId/sync
 * Trigger data sync
 */
router.post('/:integrationId/sync', async (req: Request, res: Response) => {
  try {
    const { integrationId } = req.params;
    const { syncType } = req.body;

    const syncLog = await integrationsService.triggerSync(
      integrationId,
      syncType || 'manual'
    );

    res.json({ success: true, syncLog });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/integrations/:integrationId/sync-logs
 * Get sync logs for integration
 */
router.get('/:integrationId/sync-logs', async (req: Request, res: Response) => {
  try {
    const { integrationId } = req.params;
    const { limit } = req.query;

    const syncLogs = await integrationsService.getSyncLogs(
      integrationId,
      limit ? parseInt(limit as string) : 10
    );

    res.json({ success: true, count: syncLogs.length, syncLogs });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Integration Templates & Discovery
// ============================================================================

/**
 * GET /api/integrations/templates
 * List integration templates
 */
router.get('/templates/all', async (req: Request, res: Response) => {
  try {
    const { category } = req.query;

    const templates = integrationsService.getIntegrationTemplates(category as string);
    res.json({ success: true, count: templates.length, templates });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/integrations/templates/:provider
 * Get integration template by provider
 */
router.get('/templates/:provider', (req: Request, res: Response) => {
  try {
    const { provider } = req.params;

    const template = integrationsService.getIntegrationTemplate(provider as any);
    if (!template) {
      return res.status(404).json({ success: false, error: 'Template not found' });
    }

    res.json({ success: true, template });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/integrations/categories
 * List integration categories
 */
router.get('/categories/all', (req: Request, res: Response) => {
  try {
    const categories = integrationsService.getCategories();
    res.json({ success: true, count: categories.length, categories });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// API Usage & Statistics
// ============================================================================

/**
 * GET /api/integrations/:integrationId/usage-stats
 * Get API usage statistics
 */
router.get('/:integrationId/usage-stats', async (req: Request, res: Response) => {
  try {
    const { integrationId } = req.params;
    const { periodDays } = req.query;

    const stats = await integrationsService.getApiUsageStats(
      integrationId,
      periodDays ? parseInt(periodDays as string) : 7
    );

    res.json({ success: true, stats });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Utility Endpoints
// ============================================================================

/**
 * POST /api/integrations/clear-cache
 * Clear integrations cache
 */
router.post('/clear-cache', async (req: Request, res: Response) => {
  try {
    await integrationsService.clearCache();
    res.json({ success: true, message: 'Cache cleared successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/integrations/health
 * Health check endpoint
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    module: 'integrations',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      integrations: 'available',
      oauth: 'available',
      webhooks: 'available',
      sync: 'available',
      templates: 'available'
    }
  });
});

export default router;
