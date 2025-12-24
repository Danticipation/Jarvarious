import { Router, Request, Response } from 'express';
import { reportingService } from './reportingService.js';
import { dashboardService } from './dashboardService.js';

const router = Router();

// ============================================================================
// Report Management Endpoints
// ============================================================================

/**
 * POST /api/reporting/reports
 * Create a new report
 */
router.post('/reports', async (req: Request, res: Response) => {
  try {
    const reportData = req.body;

    if (
      !reportData.name ||
      !reportData.type ||
      !reportData.category ||
      !reportData.dataSource ||
      !reportData.columns ||
      !reportData.ownerId
    ) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields',
      });
    }

    const report = await reportingService.createReport(reportData);
    res.status(201).json({ success: true, report });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/reporting/reports/:reportId
 * Get report by ID
 */
router.get('/reports/:reportId', async (req: Request, res: Response) => {
  try {
    const { reportId } = req.params;

    const report = await reportingService.getReport(reportId);
    if (!report) {
      return res.status(404).json({ success: false, error: 'Report not found' });
    }

    res.json({ success: true, report });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/reporting/reports
 * List reports with filters
 */
router.get('/reports', async (req: Request, res: Response) => {
  try {
    const { ownerId, category, type, dataSource, shared } = req.query;

    const reports = await reportingService.listReports({
      ownerId: ownerId as string,
      category: category as any,
      type: type as any,
      dataSource: dataSource as any,
      shared: shared === 'true' ? true : shared === 'false' ? false : undefined,
    });

    res.json({ success: true, count: reports.length, reports });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PATCH /api/reporting/reports/:reportId
 * Update report
 */
router.patch('/reports/:reportId', async (req: Request, res: Response) => {
  try {
    const { reportId } = req.params;
    const updates = req.body;

    const report = await reportingService.updateReport(reportId, updates);
    res.json({ success: true, report });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/reporting/reports/:reportId
 * Delete report
 */
router.delete('/reports/:reportId', async (req: Request, res: Response) => {
  try {
    const { reportId } = req.params;

    await reportingService.deleteReport(reportId);
    res.json({ success: true, message: 'Report deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Report Execution Endpoints
// ============================================================================

/**
 * POST /api/reporting/reports/:reportId/execute
 * Execute a report
 */
router.post('/reports/:reportId/execute', async (req: Request, res: Response) => {
  try {
    const { reportId } = req.params;
    const { userId, triggeredBy, customFilters } = req.body;

    const execution = await reportingService.executeReport(reportId, {
      userId,
      triggeredBy: triggeredBy || 'manual',
      customFilters,
    });

    res.json({ success: true, execution });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/reporting/reports/:reportId/data
 * Get report data
 */
router.get('/reports/:reportId/data', async (req: Request, res: Response) => {
  try {
    const { reportId } = req.params;
    const { limit, offset } = req.query;

    const data = await reportingService.getReportData(reportId, {
      limit: limit ? parseInt(limit as string) : undefined,
      offset: offset ? parseInt(offset as string) : undefined,
    });

    res.json({ success: true, data });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/reporting/reports/:reportId/insights
 * Get report insights
 */
router.get('/reports/:reportId/insights', async (req: Request, res: Response) => {
  try {
    const { reportId } = req.params;

    const insights = await reportingService.getReportInsights(reportId);
    res.json({ success: true, insights });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/reporting/reports/:reportId/executions
 * Get report execution history
 */
router.get('/reports/:reportId/executions', async (req: Request, res: Response) => {
  try {
    const { reportId } = req.params;
    const { limit } = req.query;

    const executions = await reportingService.getReportExecutions(reportId, limit ? parseInt(limit as string) : 10);

    res.json({ success: true, count: executions.length, executions });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Report Templates Endpoints
// ============================================================================

/**
 * GET /api/reporting/templates
 * List report templates
 */
router.get('/templates', async (req: Request, res: Response) => {
  try {
    const { category } = req.query;

    const templates = reportingService.getReportTemplates(category as any);
    res.json({ success: true, count: templates.length, templates });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/reporting/templates/:templateId
 * Get report template by ID
 */
router.get('/templates/:templateId', (req: Request, res: Response) => {
  try {
    const { templateId } = req.params;

    const template = reportingService.getReportTemplate(templateId);
    if (!template) {
      return res.status(404).json({ success: false, error: 'Template not found' });
    }

    res.json({ success: true, template });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/reporting/templates/:templateId/create
 * Create report from template
 */
router.post('/templates/:templateId/create', async (req: Request, res: Response) => {
  try {
    const { templateId } = req.params;
    const { name, ownerId, filters, schedule } = req.body;

    if (!name || !ownerId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, ownerId',
      });
    }

    const report = await reportingService.createReportFromTemplate(templateId, {
      name,
      ownerId,
      filters,
      schedule,
    });

    res.status(201).json({ success: true, report });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Dashboard Management Endpoints
// ============================================================================

/**
 * POST /api/reporting/dashboards
 * Create a new dashboard
 */
router.post('/dashboards', async (req: Request, res: Response) => {
  try {
    const dashboardData = req.body;

    if (!dashboardData.name || !dashboardData.ownerId || !dashboardData.layout) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, ownerId, layout',
      });
    }

    const dashboard = await dashboardService.createDashboard(dashboardData);
    res.status(201).json({ success: true, dashboard });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/reporting/dashboards/:dashboardId
 * Get dashboard by ID
 */
router.get('/dashboards/:dashboardId', async (req: Request, res: Response) => {
  try {
    const { dashboardId } = req.params;

    const dashboard = await dashboardService.getDashboard(dashboardId);
    if (!dashboard) {
      return res.status(404).json({ success: false, error: 'Dashboard not found' });
    }

    res.json({ success: true, dashboard });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/reporting/dashboards
 * List dashboards with filters
 */
router.get('/dashboards', async (req: Request, res: Response) => {
  try {
    const { ownerId, shared } = req.query;

    const dashboards = await dashboardService.listDashboards({
      ownerId: ownerId as string,
      shared: shared === 'true' ? true : shared === 'false' ? false : undefined,
    });

    res.json({ success: true, count: dashboards.length, dashboards });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PATCH /api/reporting/dashboards/:dashboardId
 * Update dashboard
 */
router.patch('/dashboards/:dashboardId', async (req: Request, res: Response) => {
  try {
    const { dashboardId } = req.params;
    const updates = req.body;

    const dashboard = await dashboardService.updateDashboard(dashboardId, updates);
    res.json({ success: true, dashboard });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/reporting/dashboards/:dashboardId
 * Delete dashboard
 */
router.delete('/dashboards/:dashboardId', async (req: Request, res: Response) => {
  try {
    const { dashboardId } = req.params;

    await dashboardService.deleteDashboard(dashboardId);
    res.json({ success: true, message: 'Dashboard deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Widget Management Endpoints
// ============================================================================

/**
 * POST /api/reporting/dashboards/:dashboardId/widgets
 * Add widget to dashboard
 */
router.post('/dashboards/:dashboardId/widgets', async (req: Request, res: Response) => {
  try {
    const { dashboardId } = req.params;
    const widgetData = req.body;

    const dashboard = await dashboardService.addWidget(dashboardId, widgetData);
    res.json({ success: true, dashboard });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PATCH /api/reporting/dashboards/:dashboardId/widgets/:widgetId
 * Update widget
 */
router.patch('/dashboards/:dashboardId/widgets/:widgetId', async (req: Request, res: Response) => {
  try {
    const { dashboardId, widgetId } = req.params;
    const updates = req.body;

    const dashboard = await dashboardService.updateWidget(dashboardId, widgetId, updates);
    res.json({ success: true, dashboard });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/reporting/dashboards/:dashboardId/widgets/:widgetId
 * Remove widget from dashboard
 */
router.delete('/dashboards/:dashboardId/widgets/:widgetId', async (req: Request, res: Response) => {
  try {
    const { dashboardId, widgetId } = req.params;

    const dashboard = await dashboardService.removeWidget(dashboardId, widgetId);
    res.json({ success: true, dashboard });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/reporting/dashboards/:dashboardId/widgets/reorder
 * Reorder widgets
 */
router.post('/dashboards/:dashboardId/widgets/reorder', async (req: Request, res: Response) => {
  try {
    const { dashboardId } = req.params;
    const { widgetOrder } = req.body;

    if (!widgetOrder || !Array.isArray(widgetOrder)) {
      return res.status(400).json({
        success: false,
        error: 'widgetOrder must be an array',
      });
    }

    const dashboard = await dashboardService.reorderWidgets(dashboardId, widgetOrder);
    res.json({ success: true, dashboard });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/reporting/dashboards/:dashboardId/widgets/:widgetId/data
 * Get widget data
 */
router.get('/dashboards/:dashboardId/widgets/:widgetId/data', async (req: Request, res: Response) => {
  try {
    const { dashboardId, widgetId } = req.params;

    const data = await dashboardService.getWidgetData(dashboardId, widgetId);
    res.json({ success: true, data });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Dashboard Templates Endpoints
// ============================================================================

/**
 * GET /api/reporting/dashboard-templates
 * List dashboard templates
 */
router.get('/dashboard-templates', (req: Request, res: Response) => {
  try {
    const { category } = req.query;

    const templates = dashboardService.getDashboardTemplates(category as string);
    res.json({ success: true, count: templates.length, templates });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/reporting/dashboard-templates/:templateId
 * Get dashboard template by ID
 */
router.get('/dashboard-templates/:templateId', (req: Request, res: Response) => {
  try {
    const { templateId } = req.params;

    const template = dashboardService.getDashboardTemplate(templateId);
    if (!template) {
      return res.status(404).json({ success: false, error: 'Template not found' });
    }

    res.json({ success: true, template });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/reporting/dashboard-templates/:templateId/create
 * Create dashboard from template
 */
router.post('/dashboard-templates/:templateId/create', async (req: Request, res: Response) => {
  try {
    const { templateId } = req.params;
    const { name, ownerId, description } = req.body;

    if (!name || !ownerId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, ownerId',
      });
    }

    const dashboard = await dashboardService.createDashboardFromTemplate(templateId, {
      name,
      ownerId,
      description,
    });

    res.status(201).json({ success: true, dashboard });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Dashboard Data & Refresh Endpoints
// ============================================================================

/**
 * POST /api/reporting/dashboards/:dashboardId/refresh
 * Refresh dashboard data
 */
router.post('/dashboards/:dashboardId/refresh', async (req: Request, res: Response) => {
  try {
    const { dashboardId } = req.params;

    const data = await dashboardService.refreshDashboardData(dashboardId);
    res.json({ success: true, data });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Dashboard Snapshots Endpoints
// ============================================================================

/**
 * POST /api/reporting/dashboards/:dashboardId/snapshots
 * Create dashboard snapshot
 */
router.post('/dashboards/:dashboardId/snapshots', async (req: Request, res: Response) => {
  try {
    const { dashboardId } = req.params;
    const { name, description, createdBy } = req.body;

    if (!name || !createdBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, createdBy',
      });
    }

    const snapshot = await dashboardService.createSnapshot({
      dashboardId,
      name,
      description,
      createdBy,
    });

    res.status(201).json({ success: true, snapshot });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/reporting/dashboards/:dashboardId/snapshots
 * List dashboard snapshots
 */
router.get('/dashboards/:dashboardId/snapshots', async (req: Request, res: Response) => {
  try {
    const { dashboardId } = req.params;

    const snapshots = await dashboardService.listSnapshots(dashboardId);
    res.json({ success: true, count: snapshots.length, snapshots });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/reporting/snapshots/:snapshotId
 * Get snapshot by ID
 */
router.get('/snapshots/:snapshotId', async (req: Request, res: Response) => {
  try {
    const { snapshotId } = req.params;

    const snapshot = await dashboardService.getSnapshot(snapshotId);
    if (!snapshot) {
      return res.status(404).json({ success: false, error: 'Snapshot not found' });
    }

    res.json({ success: true, snapshot });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/reporting/snapshots/:snapshotId
 * Delete snapshot
 */
router.delete('/snapshots/:snapshotId', async (req: Request, res: Response) => {
  try {
    const { snapshotId } = req.params;

    await dashboardService.deleteSnapshot(snapshotId);
    res.json({ success: true, message: 'Snapshot deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Utility Endpoints
// ============================================================================

/**
 * POST /api/reporting/clear-cache
 * Clear reporting cache
 */
router.post('/clear-cache', async (req: Request, res: Response) => {
  try {
    await reportingService.clearCache();
    await dashboardService.clearCache();
    res.json({ success: true, message: 'Cache cleared successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/reporting/health
 * Health check endpoint
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    module: 'reporting',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      reports: 'available',
      dashboards: 'available',
      templates: 'available',
      insights: 'available',
      snapshots: 'available',
    },
  });
});

export default router;
