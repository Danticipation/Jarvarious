import { Router, Request, Response } from 'express';
import systemAdminService from './systemAdminService.js';

const router = Router();

// ============================================================================
// AUDIT LOG ENDPOINTS
// ============================================================================

/**
 * POST /api/system-admin/audit/log
 * Log audit event
 */
router.post('/audit/log', async (req: Request, res: Response) => {
  try {
    const auditLog = req.body;

    if (!auditLog.action || !auditLog.resourceType) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: action, resourceType'
      });
    }

    const result = await systemAdminService.logAuditEvent(auditLog);

    if (result.success) {
      res.status(201).json({
        success: true,
        logId: result.logId,
        message: 'Audit event logged successfully'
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
      error: error instanceof Error ? error.message : 'Failed to log audit event'
    });
  }
});

/**
 * GET /api/system-admin/audit/log
 * Get audit logs with filters
 */
router.get('/audit/log', async (req: Request, res: Response) => {
  try {
    const filters: any = {};

    if (req.query.userId) {
      filters.userId = req.query.userId as string;
    }
    if (req.query.action) {
      filters.action = req.query.action as string;
    }
    if (req.query.resourceType) {
      filters.resourceType = req.query.resourceType as string;
    }
    if (req.query.status) {
      filters.status = req.query.status as string;
    }
    if (req.query.startDate) {
      filters.startDate = req.query.startDate as string;
    }
    if (req.query.endDate) {
      filters.endDate = req.query.endDate as string;
    }
    if (req.query.limit) {
      filters.limit = parseInt(req.query.limit as string);
    }

    const logs = await systemAdminService.getAuditLogs(filters);

    res.json({
      success: true,
      count: logs.length,
      data: logs
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch audit logs'
    });
  }
});

/**
 * GET /api/system-admin/audit/health
 * Audit system health check
 */
router.get('/audit/health', (req: Request, res: Response) => {
  res.status(200).send('OK');
});

// ============================================================================
// SYSTEM EVENT ENDPOINTS
// ============================================================================

/**
 * POST /api/system-admin/system/log-event
 * Log system event
 */
router.post('/system/log-event', async (req: Request, res: Response) => {
  try {
    const { module, trigger } = req.body;

    if (!module) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: module'
      });
    }

    const event = {
      module,
      eventType: 'manual_trigger',
      trigger,
      data: req.body
    };

    const result = await systemAdminService.logSystemEvent(event);

    if (result.success) {
      res.json({
        success: true,
        eventId: result.eventId,
        message: 'Event logged successfully',
        timestamp: new Date().toISOString()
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
      error: error instanceof Error ? error.message : 'Failed to log system event'
    });
  }
});

// ============================================================================
// DASHBOARD ENDPOINTS
// ============================================================================

/**
 * GET /api/system-admin/dashboard-metrics
 * Get dashboard metrics aggregated from all modules
 */
router.get('/dashboard-metrics', async (req: Request, res: Response) => {
  try {
    const metrics = await systemAdminService.getDashboardMetrics();

    res.json({
      success: true,
      data: metrics,
      mode: 'live',
      timestamp: new Date().toISOString()
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch dashboard metrics'
    });
  }
});

/**
 * GET /api/system-admin/live-activity
 * Get live activity across the system
 */
router.get('/live-activity', async (req: Request, res: Response) => {
  try {
    const activity = await systemAdminService.getLiveActivity();

    res.json({
      success: true,
      data: activity,
      mode: 'live'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch live activity'
    });
  }
});

/**
 * GET /api/system-admin/system-health
 * Get system health status
 */
router.get('/system-health', async (req: Request, res: Response) => {
  try {
    const health = await systemAdminService.getSystemHealth();

    const statusCode = health.status === 'healthy' ? 200 : health.status === 'degraded' ? 200 : 503;

    res.status(statusCode).json({
      success: health.status !== 'unhealthy',
      ...health
    });
  } catch (error) {
    res.status(503).json({
      success: false,
      status: 'unhealthy',
      error: error instanceof Error ? error.message : 'System health check failed',
      timestamp: new Date().toISOString()
    });
  }
});

/**
 * GET /api/system-admin/automation-performance
 * Get automation performance metrics
 */
router.get('/automation-performance', async (req: Request, res: Response) => {
  try {
    const performance = await systemAdminService.getAutomationPerformance();

    res.json({
      success: true,
      data: performance,
      mode: 'live'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch automation performance'
    });
  }
});

// ============================================================================
// MEMORY & PERFORMANCE ENDPOINTS
// ============================================================================

/**
 * GET /api/system-admin/memory/activity
 * Get memory activity and usage
 */
router.get('/memory/activity', (req: Request, res: Response) => {
  try {
    const memoryActivity = systemAdminService.getMemoryActivity();

    res.json({
      success: true,
      data: memoryActivity
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch memory activity'
    });
  }
});

// ============================================================================
// UTILITY ENDPOINTS
// ============================================================================

/**
 * POST /api/system-admin/clear-cache
 * Clear system admin cache
 */
router.post('/clear-cache', (req: Request, res: Response) => {
  try {
    systemAdminService.clearCache();
    res.json({
      success: true,
      message: 'System admin cache cleared successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to clear cache'
    });
  }
});

/**
 * GET /api/system-admin/health
 * Module health check
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'System admin module operational',
    timestamp: new Date().toISOString(),
    services: {
      audit: 'available',
      dashboard: 'available',
      monitoring: 'available',
      memory: 'available'
    }
  });
});

export default router;
