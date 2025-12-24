import { Router, Request, Response } from 'express';
import { monitoringService } from './monitoringService.js';

const router = Router();

// ============================================================================
// Health Check Endpoints
// ============================================================================

/**
 * GET /api/monitoring/health/:service
 * Check health of specific service
 */
router.get('/health/:service', async (req: Request, res: Response) => {
  try {
    const { service } = req.params;

    const health = await monitoringService.checkHealth(service);
    res.json({ success: true, health });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/monitoring/health
 * Check health of all services
 */
router.get('/health', async (req: Request, res: Response) => {
  try {
    const healthChecks = await monitoringService.getAllServicesHealth();

    const healthyCount = healthChecks.filter(h => h.status === 'healthy').length;
    const overallStatus =
      healthyCount === healthChecks.length
        ? 'healthy'
        : healthyCount > healthChecks.length / 2
          ? 'degraded'
          : 'unhealthy';

    res.json({
      success: true,
      status: overallStatus,
      services: healthChecks,
      summary: {
        total: healthChecks.length,
        healthy: healthyCount,
        degraded: healthChecks.filter(h => h.status === 'degraded').length,
        unhealthy: healthChecks.filter(h => h.status === 'unhealthy').length,
      },
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// System Metrics Endpoints
// ============================================================================

/**
 * GET /api/monitoring/metrics/system
 * Get current system metrics
 */
router.get('/metrics/system', async (req: Request, res: Response) => {
  try {
    const metrics = await monitoringService.collectSystemMetrics();
    res.json({ success: true, metrics });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/monitoring/metrics/system/history
 * Get system metrics history
 */
router.get('/metrics/system/history', async (req: Request, res: Response) => {
  try {
    const { startDate, endDate, limit } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        error: 'Missing required parameters: startDate, endDate',
      });
    }

    const metrics = await monitoringService.getSystemMetricsHistory({
      startDate: startDate as string,
      endDate: endDate as string,
      limit: limit ? parseInt(limit as string) : undefined,
    });

    res.json({ success: true, count: metrics.length, metrics });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/monitoring/metrics/application
 * Get current application metrics
 */
router.get('/metrics/application', async (req: Request, res: Response) => {
  try {
    const metrics = await monitoringService.collectApplicationMetrics();
    res.json({ success: true, metrics });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Alert Management Endpoints
// ============================================================================

/**
 * POST /api/monitoring/alerts/rules
 * Create alert rule
 */
router.post('/alerts/rules', async (req: Request, res: Response) => {
  try {
    const { name, description, condition, severity, notificationChannels, cooldownPeriod } = req.body;

    if (!name || !condition || !severity || !notificationChannels) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, condition, severity, notificationChannels',
      });
    }

    const rule = await monitoringService.createAlertRule({
      name,
      description,
      condition,
      severity,
      notificationChannels,
      cooldownPeriod,
    });

    res.status(201).json({ success: true, rule });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/monitoring/alerts/rules
 * List alert rules
 */
router.get('/alerts/rules', async (req: Request, res: Response) => {
  try {
    const { isActive, severity } = req.query;

    const rules = await monitoringService.listAlertRules({
      isActive: isActive === 'true',
      severity: severity as any,
    });

    res.json({ success: true, count: rules.length, rules });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/monitoring/alerts
 * Create alert
 */
router.post('/alerts', async (req: Request, res: Response) => {
  try {
    const { name, severity, condition, message, affectedServices } = req.body;

    if (!name || !severity || !condition || !message || !affectedServices) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, severity, condition, message, affectedServices',
      });
    }

    const alert = await monitoringService.createAlert({
      name,
      severity,
      condition,
      message,
      affectedServices,
    });

    res.status(201).json({ success: true, alert });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/monitoring/alerts
 * List alerts
 */
router.get('/alerts', async (req: Request, res: Response) => {
  try {
    const { status, severity, limit } = req.query;

    const alerts = await monitoringService.listAlerts({
      status: status as string,
      severity: severity as any,
      limit: limit ? parseInt(limit as string) : undefined,
    });

    res.json({ success: true, count: alerts.length, alerts });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/monitoring/alerts/:alertId/acknowledge
 * Acknowledge alert
 */
router.post('/alerts/:alertId/acknowledge', async (req: Request, res: Response) => {
  try {
    const { alertId } = req.params;
    const { acknowledgedBy } = req.body;

    if (!acknowledgedBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: acknowledgedBy',
      });
    }

    const alert = await monitoringService.acknowledgeAlert(alertId, acknowledgedBy);
    res.json({ success: true, alert });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/monitoring/alerts/:alertId/resolve
 * Resolve alert
 */
router.post('/alerts/:alertId/resolve', async (req: Request, res: Response) => {
  try {
    const { alertId } = req.params;

    const alert = await monitoringService.resolveAlert(alertId);
    res.json({ success: true, alert });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Distributed Tracing Endpoints
// ============================================================================

/**
 * POST /api/monitoring/traces
 * Start a new trace
 */
router.post('/traces', async (req: Request, res: Response) => {
  try {
    const { traceId, spanId, parentSpanId, service, operation, tags } = req.body;

    if (!traceId || !spanId || !service || !operation) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: traceId, spanId, service, operation',
      });
    }

    const trace = await monitoringService.startTrace({
      traceId,
      spanId,
      parentSpanId,
      service,
      operation,
      tags,
    });

    res.status(201).json({ success: true, trace });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/monitoring/traces/:spanId/end
 * End a trace
 */
router.post('/traces/:spanId/end', async (req: Request, res: Response) => {
  try {
    const { spanId } = req.params;
    const { status } = req.body;

    const trace = await monitoringService.endTrace(spanId, status || 'ok');
    res.json({ success: true, trace });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/monitoring/traces
 * Get traces
 */
router.get('/traces', async (req: Request, res: Response) => {
  try {
    const { traceId, service, limit } = req.query;

    const traces = await monitoringService.getTraces({
      traceId: traceId as string,
      service: service as string,
      limit: limit ? parseInt(limit as string) : undefined,
    });

    res.json({ success: true, count: traces.length, traces });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Uptime & SLA Endpoints
// ============================================================================

/**
 * POST /api/monitoring/uptime/:service
 * Record uptime for service
 */
router.post('/uptime/:service', async (req: Request, res: Response) => {
  try {
    const { service } = req.params;

    const uptime = await monitoringService.recordUptime(service);
    res.status(201).json({ success: true, uptime });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/monitoring/sla
 * Create SLA
 */
router.post('/sla', async (req: Request, res: Response) => {
  try {
    const { name, service, target, period, startDate, endDate } = req.body;

    if (!name || !service || !target || !period || !startDate || !endDate) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, service, target, period, startDate, endDate',
      });
    }

    const sla = await monitoringService.createSLA({
      name,
      service,
      target,
      period,
      startDate,
      endDate,
    });

    res.status(201).json({ success: true, sla });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/monitoring/sla
 * List SLAs
 */
router.get('/sla', async (req: Request, res: Response) => {
  try {
    const { service, status } = req.query;

    const slas = await monitoringService.listSLAs({
      service: service as string,
      status: status as string,
    });

    res.json({ success: true, count: slas.length, slas });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/monitoring/sla/:slaId
 * Get SLA by ID
 */
router.get('/sla/:slaId', async (req: Request, res: Response) => {
  try {
    const { slaId } = req.params;

    const sla = await monitoringService.getSLA(slaId);
    if (!sla) {
      return res.status(404).json({ success: false, error: 'SLA not found' });
    }

    res.json({ success: true, sla });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Performance Report Endpoints
// ============================================================================

/**
 * POST /api/monitoring/reports/performance
 * Generate performance report
 */
router.post('/reports/performance', async (req: Request, res: Response) => {
  try {
    const { startDate, endDate } = req.body;

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: startDate, endDate',
      });
    }

    const report = await monitoringService.generatePerformanceReport({
      startDate,
      endDate,
    });

    res.status(201).json({ success: true, report });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Utility Endpoints
// ============================================================================

/**
 * POST /api/monitoring/clear-cache
 * Clear monitoring cache
 */
router.post('/clear-cache', async (req: Request, res: Response) => {
  try {
    await monitoringService.clearCache();
    res.json({ success: true, message: 'Cache cleared successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/monitoring/status
 * Get overall monitoring system status
 */
router.get('/status', (req: Request, res: Response) => {
  res.json({
    success: true,
    module: 'monitoring',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      healthChecks: 'available',
      systemMetrics: 'available',
      applicationMetrics: 'available',
      alerting: 'available',
      tracing: 'available',
      uptime: 'available',
      sla: 'available',
      reporting: 'available',
    },
  });
});

export default router;
