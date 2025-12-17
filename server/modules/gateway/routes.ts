import { Router, Request, Response } from "express";
import { gatewayService } from "./gatewayService.js";

const router = Router();

// ============================================================================
// API Key Management Endpoints
// ============================================================================

/**
 * POST /api/gateway/api-keys
 * Create a new API key
 */
router.post('/api-keys', async (req: Request, res: Response) => {
  try {
    const { name, userId, scopes, rateLimit, expiresAt } = req.body;

    if (!name || !userId || !scopes || !Array.isArray(scopes)) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, userId, scopes (array)'
      });
    }

    const apiKey = await gatewayService.createApiKey({
      name,
      userId,
      scopes,
      rateLimit,
      expiresAt
    });

    res.status(201).json({ success: true, apiKey });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/gateway/api-keys
 * List API keys
 */
router.get('/api-keys', async (req: Request, res: Response) => {
  try {
    const { userId, isActive } = req.query;

    const apiKeys = await gatewayService.listApiKeys({
      userId: userId as string,
      isActive: isActive === 'true'
    });

    res.json({ success: true, count: apiKeys.length, apiKeys });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/gateway/api-keys/:apiKeyId
 * Get API key by ID
 */
router.get('/api-keys/:apiKeyId', async (req: Request, res: Response) => {
  try {
    const { apiKeyId } = req.params;

    const apiKey = await gatewayService.getApiKey(apiKeyId);
    if (!apiKey) {
      return res.status(404).json({ success: false, error: 'API key not found' });
    }

    res.json({ success: true, apiKey });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PATCH /api/gateway/api-keys/:apiKeyId
 * Update API key
 */
router.patch('/api-keys/:apiKeyId', async (req: Request, res: Response) => {
  try {
    const { apiKeyId } = req.params;
    const { name, scopes, rateLimit, isActive, expiresAt } = req.body;

    const apiKey = await gatewayService.updateApiKey(apiKeyId, {
      name,
      scopes,
      rateLimit,
      isActive,
      expiresAt
    });

    res.json({ success: true, apiKey });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/gateway/api-keys/:apiKeyId/revoke
 * Revoke API key
 */
router.post('/api-keys/:apiKeyId/revoke', async (req: Request, res: Response) => {
  try {
    const { apiKeyId } = req.params;

    await gatewayService.revokeApiKey(apiKeyId);
    res.json({ success: true, message: 'API key revoked successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/gateway/api-keys/:apiKeyId/rotate
 * Rotate API key credentials
 */
router.post('/api-keys/:apiKeyId/rotate', async (req: Request, res: Response) => {
  try {
    const { apiKeyId } = req.params;

    const credentials = await gatewayService.rotateApiKey(apiKeyId);
    res.json({ success: true, credentials });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Rate Limiting Endpoints
// ============================================================================

/**
 * GET /api/gateway/rate-limit/:apiKeyId
 * Check rate limit status for API key
 */
router.get('/rate-limit/:apiKeyId', async (req: Request, res: Response) => {
  try {
    const { apiKeyId } = req.params;
    const { period } = req.query;

    const status = await gatewayService.checkRateLimit(
      apiKeyId,
      (period as any) || 'minute'
    );

    res.json({ success: true, status });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/gateway/rate-limit/:apiKeyId/increment
 * Increment rate limit counter
 */
router.post('/rate-limit/:apiKeyId/increment', async (req: Request, res: Response) => {
  try {
    const { apiKeyId } = req.params;
    const { period } = req.body;

    await gatewayService.incrementRateLimit(apiKeyId, period || 'minute');
    res.json({ success: true, message: 'Rate limit incremented' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Request Logging Endpoints
// ============================================================================

/**
 * POST /api/gateway/requests
 * Log API request
 */
router.post('/requests', async (req: Request, res: Response) => {
  try {
    const {
      apiKeyId,
      userId,
      method,
      path,
      query,
      headers,
      body,
      ipAddress,
      userAgent,
      responseStatus,
      responseTime,
      error
    } = req.body;

    if (!method || !path || !ipAddress) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: method, path, ipAddress'
      });
    }

    const request = await gatewayService.logRequest({
      apiKeyId,
      userId,
      method,
      path,
      query,
      headers,
      body,
      ipAddress,
      userAgent,
      responseStatus,
      responseTime,
      error
    });

    res.status(201).json({ success: true, request });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/gateway/requests
 * List API requests
 */
router.get('/requests', async (req: Request, res: Response) => {
  try {
    const { apiKeyId, userId, method, path, limit } = req.query;

    const requests = await gatewayService.listRequests({
      apiKeyId: apiKeyId as string,
      userId: userId as string,
      method: method as string,
      path: path as string,
      limit: limit ? parseInt(limit as string) : undefined
    });

    res.json({ success: true, count: requests.length, requests });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Route Management Endpoints
// ============================================================================

/**
 * POST /api/gateway/routes
 * Create a new route
 */
router.post('/routes', async (req: Request, res: Response) => {
  try {
    const {
      path,
      method,
      destination,
      requiresAuth,
      rateLimit,
      transformRequest,
      transformResponse
    } = req.body;

    if (!path || !method || !destination) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: path, method, destination'
      });
    }

    const route = await gatewayService.createRoute({
      path,
      method,
      destination,
      requiresAuth,
      rateLimit,
      transformRequest,
      transformResponse
    });

    res.status(201).json({ success: true, route });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/gateway/routes
 * List routes
 */
router.get('/routes', async (req: Request, res: Response) => {
  try {
    const { method, isActive } = req.query;

    const routes = await gatewayService.listRoutes({
      method: method as string,
      isActive: isActive === 'true'
    });

    res.json({ success: true, count: routes.length, routes });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/gateway/routes/:routeId
 * Delete route
 */
router.delete('/routes/:routeId', async (req: Request, res: Response) => {
  try {
    const { routeId } = req.params;

    await gatewayService.deleteRoute(routeId);
    res.json({ success: true, message: 'Route deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Metrics & Analytics Endpoints
// ============================================================================

/**
 * GET /api/gateway/metrics
 * Get gateway metrics
 */
router.get('/metrics', async (req: Request, res: Response) => {
  try {
    const { period, startDate, endDate } = req.query;

    if (!period) {
      return res.status(400).json({
        success: false,
        error: 'Missing required parameter: period (hour, day, week, month)'
      });
    }

    const metrics = await gatewayService.getMetrics({
      period: period as any,
      startDate: startDate as string,
      endDate: endDate as string
    });

    res.json({ success: true, metrics });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// IP Management Endpoints
// ============================================================================

/**
 * POST /api/gateway/ip-whitelist
 * Add IP to whitelist
 */
router.post('/ip-whitelist', async (req: Request, res: Response) => {
  try {
    const { apiKeyId, ipAddress, description } = req.body;

    if (!apiKeyId || !ipAddress) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: apiKeyId, ipAddress'
      });
    }

    const whitelist = await gatewayService.addIpToWhitelist({
      apiKeyId,
      ipAddress,
      description
    });

    res.status(201).json({ success: true, whitelist });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/gateway/ip-blacklist
 * Add IP to blacklist
 */
router.post('/ip-blacklist', async (req: Request, res: Response) => {
  try {
    const { ipAddress, reason, blockedBy, expiresAt } = req.body;

    if (!ipAddress || !reason || !blockedBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: ipAddress, reason, blockedBy'
      });
    }

    const blacklist = await gatewayService.addIpToBlacklist({
      ipAddress,
      reason,
      blockedBy,
      expiresAt
    });

    res.status(201).json({ success: true, blacklist });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/gateway/ip-blacklist/:ipAddress/check
 * Check if IP is blacklisted
 */
router.get('/ip-blacklist/:ipAddress/check', async (req: Request, res: Response) => {
  try {
    const { ipAddress } = req.params;

    const isBlacklisted = await gatewayService.isIpBlacklisted(ipAddress);
    res.json({ success: true, isBlacklisted });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Utility Endpoints
// ============================================================================

/**
 * POST /api/gateway/clear-cache
 * Clear gateway cache
 */
router.post('/clear-cache', async (req: Request, res: Response) => {
  try {
    await gatewayService.clearCache();
    res.json({ success: true, message: 'Cache cleared successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/gateway/health
 * Health check endpoint
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    module: 'gateway',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      apiKeyManagement: 'available',
      rateLimiting: 'available',
      requestLogging: 'available',
      routeManagement: 'available',
      metrics: 'available',
      ipManagement: 'available'
    }
  });
});

export default router;
