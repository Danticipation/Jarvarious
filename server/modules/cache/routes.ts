import { Router, Request, Response } from "express";
import { cacheService } from "./cacheService.js";

const router = Router();

// ============================================================================
// Cache Operations Endpoints
// ============================================================================

/**
 * POST /api/cache
 * Set cache value
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const { key, value, namespace, ttl, tags } = req.body;

    if (!key || value === undefined) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: key, value'
      });
    }

    const entry = await cacheService.set({
      key,
      value,
      namespace,
      ttl,
      tags
    });

    res.status(201).json({ success: true, entry });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/cache/:key
 * Get cache value
 */
router.get('/:key', async (req: Request, res: Response) => {
  try {
    const { key } = req.params;
    const { namespace } = req.query;

    const value = await cacheService.get(key, namespace as string);

    if (value === null) {
      return res.status(404).json({ success: false, error: 'Key not found or expired' });
    }

    res.json({ success: true, value });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/cache/:key
 * Delete cache entry
 */
router.delete('/:key', async (req: Request, res: Response) => {
  try {
    const { key } = req.params;
    const { namespace } = req.query;

    await cacheService.delete(key, namespace as string);
    res.json({ success: true, message: 'Cache entry deleted' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/cache/:key/exists
 * Check if key exists
 */
router.get('/:key/exists', async (req: Request, res: Response) => {
  try {
    const { key } = req.params;
    const { namespace } = req.query;

    const exists = await cacheService.exists(key, namespace as string);
    res.json({ success: true, exists });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/cache/:key/increment
 * Increment numeric value
 */
router.post('/:key/increment', async (req: Request, res: Response) => {
  try {
    const { key } = req.params;
    const { namespace, amount } = req.body;

    const newValue = await cacheService.increment(key, namespace, amount);
    res.json({ success: true, value: newValue });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/cache/:key/decrement
 * Decrement numeric value
 */
router.post('/:key/decrement', async (req: Request, res: Response) => {
  try {
    const { key } = req.params;
    const { namespace, amount } = req.body;

    const newValue = await cacheService.decrement(key, namespace, amount);
    res.json({ success: true, value: newValue });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Cache Invalidation Endpoints
// ============================================================================

/**
 * POST /api/cache/invalidate/pattern
 * Invalidate by pattern
 */
router.post('/invalidate/pattern', async (req: Request, res: Response) => {
  try {
    const { pattern, namespace, invalidatedBy } = req.body;

    if (!pattern || !invalidatedBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: pattern, invalidatedBy'
      });
    }

    const invalidation = await cacheService.invalidateByPattern({
      pattern,
      namespace,
      invalidatedBy
    });

    res.json({ success: true, invalidation });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/cache/invalidate/tags
 * Invalidate by tags
 */
router.post('/invalidate/tags', async (req: Request, res: Response) => {
  try {
    const { tags, namespace } = req.body;

    if (!tags || !Array.isArray(tags)) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: tags (array)'
      });
    }

    const invalidatedCount = await cacheService.invalidateByTags(tags, namespace);
    res.json({ success: true, invalidatedKeys: invalidatedCount });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/cache/flush
 * Flush cache namespace or all
 */
router.post('/flush', async (req: Request, res: Response) => {
  try {
    const { namespace } = req.body;

    const deletedKeys = await cacheService.flush(namespace);
    res.json({ success: true, deletedKeys });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Session Management Endpoints
// ============================================================================

/**
 * POST /api/cache/sessions
 * Create session
 */
router.post('/sessions', async (req: Request, res: Response) => {
  try {
    const { userId, data, ipAddress, userAgent, ttl } = req.body;

    const session = await cacheService.createSession({
      userId,
      data,
      ipAddress,
      userAgent,
      ttl
    });

    res.status(201).json({ success: true, session });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/cache/sessions/:sessionId
 * Get session
 */
router.get('/sessions/:sessionId', async (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;

    const session = await cacheService.getSession(sessionId);
    if (!session) {
      return res.status(404).json({ success: false, error: 'Session not found or expired' });
    }

    res.json({ success: true, session });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PATCH /api/cache/sessions/:sessionId
 * Update session data
 */
router.patch('/sessions/:sessionId', async (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;
    const { data } = req.body;

    if (!data) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: data'
      });
    }

    const session = await cacheService.updateSession(sessionId, data);
    if (!session) {
      return res.status(404).json({ success: false, error: 'Session not found' });
    }

    res.json({ success: true, session });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/cache/sessions/:sessionId
 * Destroy session
 */
router.delete('/sessions/:sessionId', async (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;

    await cacheService.destroySession(sessionId);
    res.json({ success: true, message: 'Session destroyed' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/cache/sessions
 * Get active sessions
 */
router.get('/sessions', async (req: Request, res: Response) => {
  try {
    const { userId } = req.query;

    const sessions = await cacheService.getActiveSessions(userId as string);
    res.json({ success: true, count: sessions.length, sessions });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Cache Statistics Endpoints
// ============================================================================

/**
 * GET /api/cache/stats
 * Get cache statistics
 */
router.get('/stats', async (req: Request, res: Response) => {
  try {
    const { namespace } = req.query;

    const stats = await cacheService.getStats(namespace as string);
    res.json({ success: true, stats });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Cache Policy Endpoints
// ============================================================================

/**
 * POST /api/cache/policies
 * Create cache policy
 */
router.post('/policies', async (req: Request, res: Response) => {
  try {
    const { name, namespace, strategy, ttl, maxSize, evictionPolicy } = req.body;

    if (!name || !namespace || !strategy || !ttl || !evictionPolicy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, namespace, strategy, ttl, evictionPolicy'
      });
    }

    const policy = await cacheService.createPolicy({
      name,
      namespace,
      strategy,
      ttl,
      maxSize,
      evictionPolicy
    });

    res.status(201).json({ success: true, policy });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/cache/policies
 * List cache policies
 */
router.get('/policies', async (req: Request, res: Response) => {
  try {
    const policies = await cacheService.listPolicies();
    res.json({ success: true, count: policies.length, policies });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Distributed Locking Endpoints
// ============================================================================

/**
 * POST /api/cache/locks/acquire
 * Acquire distributed lock
 */
router.post('/locks/acquire', async (req: Request, res: Response) => {
  try {
    const { resource, ownerId, ttl } = req.body;

    if (!resource || !ownerId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: resource, ownerId'
      });
    }

    const lock = await cacheService.acquireLock({
      resource,
      ownerId,
      ttl
    });

    if (!lock) {
      return res.status(409).json({
        success: false,
        error: 'Lock already held by another owner'
      });
    }

    res.status(201).json({ success: true, lock });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/cache/locks/release
 * Release distributed lock
 */
router.post('/locks/release', async (req: Request, res: Response) => {
  try {
    const { resource, lockId } = req.body;

    if (!resource || !lockId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: resource, lockId'
      });
    }

    const released = await cacheService.releaseLock(resource, lockId);

    if (!released) {
      return res.status(404).json({
        success: false,
        error: 'Lock not found or not owned'
      });
    }

    res.json({ success: true, message: 'Lock released' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/cache/locks/extend
 * Extend lock TTL
 */
router.post('/locks/extend', async (req: Request, res: Response) => {
  try {
    const { resource, lockId, ttl } = req.body;

    if (!resource || !lockId || !ttl) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: resource, lockId, ttl'
      });
    }

    const extended = await cacheService.extendLock(resource, lockId, ttl);

    if (!extended) {
      return res.status(404).json({
        success: false,
        error: 'Lock not found or not owned'
      });
    }

    res.json({ success: true, message: 'Lock extended' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Utility Endpoints
// ============================================================================

/**
 * GET /api/cache/health
 * Health check endpoint
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    module: 'cache',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      cacheOperations: 'available',
      sessionManagement: 'available',
      invalidation: 'available',
      statistics: 'available',
      policies: 'available',
      distributedLocking: 'available'
    }
  });
});

export default router;
