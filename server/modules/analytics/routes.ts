import { Router, Request, Response } from 'express';
import analyticsService from './analyticsService.js';
import reportingService from './reportingService.js';

const router = Router();

// ============================================================================
// ANALYTICS ENDPOINTS
// ============================================================================

/**
 * POST /api/analytics/metrics
 * Record a metric data point
 */
router.post('/metrics', async (req: Request, res: Response) => {
  try {
    const metric = req.body;

    if (!metric.metricType || !metric.name || metric.value === undefined) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: metricType, name, value'
      });
    }

    // Set timestamp if not provided
    if (!metric.timestamp) {
      metric.timestamp = new Date().toISOString();
    }

    const result = await analyticsService.recordMetric(metric);

    if (result.success) {
      res.status(201).json({
        success: true,
        metricId: result.metricId,
        message: 'Metric recorded successfully'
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
      error: error instanceof Error ? error.message : 'Failed to record metric'
    });
  }
});

/**
 * POST /api/analytics/metrics/batch
 * Record multiple metrics in batch
 */
router.post('/metrics/batch', async (req: Request, res: Response) => {
  try {
    const { metrics } = req.body;

    if (!Array.isArray(metrics) || metrics.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'metrics must be a non-empty array'
      });
    }

    // Set timestamps for metrics without them
    const now = new Date().toISOString();
    metrics.forEach(metric => {
      if (!metric.timestamp) {
        metric.timestamp = now;
      }
    });

    const result = await analyticsService.recordMetricsBatch(metrics);

    if (result.success) {
      res.status(201).json({
        success: true,
        count: result.count,
        message: 'Metrics batch recorded successfully'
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
      error: error instanceof Error ? error.message : 'Failed to record metrics batch'
    });
  }
});

/**
 * GET /api/analytics/dashboard
 * Get dashboard metrics
 */
router.get('/dashboard', async (req: Request, res: Response) => {
  try {
    const metrics = await analyticsService.getDashboardMetrics();

    res.json({
      success: true,
      data: metrics
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch dashboard metrics'
    });
  }
});

/**
 * GET /api/analytics/timeseries/:metricName
 * Get time series data for a metric
 */
router.get('/timeseries/:metricName', async (req: Request, res: Response) => {
  try {
    const { metricName } = req.params;

    const options: any = {};

    if (req.query.metricType) {
      options.metricType = req.query.metricType as string;
    }
    if (req.query.startDate) {
      options.startDate = req.query.startDate as string;
    }
    if (req.query.endDate) {
      options.endDate = req.query.endDate as string;
    }
    if (req.query.groupBy) {
      options.groupBy = req.query.groupBy as 'hour' | 'day' | 'week' | 'month';
    }

    const data = await analyticsService.getTimeSeriesData(metricName, options);

    res.json({
      success: true,
      metric: metricName,
      count: data.length,
      data
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch time series data'
    });
  }
});

/**
 * GET /api/analytics/aggregate/:metricName
 * Get aggregated metric value
 */
router.get('/aggregate/:metricName', async (req: Request, res: Response) => {
  try {
    const { metricName } = req.params;
    const aggregation = (req.query.aggregation as string) || 'sum';

    if (!['sum', 'avg', 'min', 'max', 'count'].includes(aggregation)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid aggregation type. Must be: sum, avg, min, max, count'
      });
    }

    const options: any = {};

    if (req.query.metricType) {
      options.metricType = req.query.metricType as string;
    }
    if (req.query.startDate) {
      options.startDate = req.query.startDate as string;
    }
    if (req.query.endDate) {
      options.endDate = req.query.endDate as string;
    }

    const result = await analyticsService.getAggregatedMetrics(
      metricName,
      aggregation as 'sum' | 'avg' | 'min' | 'max' | 'count',
      options
    );

    res.json({
      success: true,
      metric: metricName,
      aggregation,
      value: result.value,
      count: result.count
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to aggregate metrics'
    });
  }
});

/**
 * POST /api/analytics/clear-cache
 * Clear analytics cache
 */
router.post('/clear-cache', (req: Request, res: Response) => {
  try {
    analyticsService.clearCache();
    res.json({
      success: true,
      message: 'Analytics cache cleared successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to clear cache'
    });
  }
});

// ============================================================================
// REPORTING ENDPOINTS
// ============================================================================

/**
 * POST /api/analytics/reports
 * Create a new report configuration
 */
router.post('/reports', async (req: Request, res: Response) => {
  try {
    const report = req.body;

    if (!report.name || !report.reportType || !report.format) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, reportType, format'
      });
    }

    const result = await reportingService.createReport(report);

    if (result.success) {
      res.status(201).json({
        success: true,
        reportId: result.reportId,
        message: 'Report created successfully'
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
      error: error instanceof Error ? error.message : 'Failed to create report'
    });
  }
});

/**
 * GET /api/analytics/reports/:reportId
 * Get report configuration by ID
 */
router.get('/reports/:reportId', async (req: Request, res: Response) => {
  try {
    const { reportId } = req.params;
    const report = await reportingService.getReport(reportId);

    if (report) {
      res.json({
        success: true,
        report
      });
    } else {
      res.status(404).json({
        success: false,
        error: 'Report not found'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch report'
    });
  }
});

/**
 * GET /api/analytics/reports
 * List reports with optional filters
 */
router.get('/reports', async (req: Request, res: Response) => {
  try {
    const filters: any = {};

    if (req.query.reportType) {
      filters.reportType = req.query.reportType as string;
    }
    if (req.query.isActive !== undefined) {
      filters.isActive = req.query.isActive === 'true';
    }
    if (req.query.limit) {
      filters.limit = parseInt(req.query.limit as string);
    }

    const reports = await reportingService.listReports(filters);

    res.json({
      success: true,
      count: reports.length,
      reports
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to list reports'
    });
  }
});

/**
 * PATCH /api/analytics/reports/:reportId
 * Update report configuration
 */
router.patch('/reports/:reportId', async (req: Request, res: Response) => {
  try {
    const { reportId } = req.params;
    const updates = req.body;

    const result = await reportingService.updateReport(reportId, updates);

    if (result.success) {
      res.json({
        success: true,
        message: 'Report updated successfully'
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
      error: error instanceof Error ? error.message : 'Failed to update report'
    });
  }
});

/**
 * DELETE /api/analytics/reports/:reportId
 * Delete report configuration
 */
router.delete('/reports/:reportId', async (req: Request, res: Response) => {
  try {
    const { reportId } = req.params;
    const result = await reportingService.deleteReport(reportId);

    if (result.success) {
      res.json({
        success: true,
        message: 'Report deleted successfully'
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
      error: error instanceof Error ? error.message : 'Failed to delete report'
    });
  }
});

/**
 * POST /api/analytics/reports/:reportId/generate
 * Generate a report
 */
router.post('/reports/:reportId/generate', async (req: Request, res: Response) => {
  try {
    const { reportId } = req.params;
    const result = await reportingService.generateReport(reportId);

    if (result.success && result.report) {
      res.json({
        success: true,
        report: result.report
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
      error: error instanceof Error ? error.message : 'Failed to generate report'
    });
  }
});

/**
 * GET /api/analytics/reports/:reportId/export
 * Export a report in specified format
 */
router.get('/reports/:reportId/export', async (req: Request, res: Response) => {
  try {
    const { reportId } = req.params;
    const format = (req.query.format as string) || 'json';

    if (!['json', 'csv', 'pdf', 'html'].includes(format)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid format. Must be: json, csv, pdf, html'
      });
    }

    const result = await reportingService.exportReport(reportId, format as 'json' | 'csv' | 'pdf' | 'html');

    if (result.success && result.data) {
      // Set content type based on format
      switch (format) {
        case 'json':
          res.setHeader('Content-Type', 'application/json');
          break;
        case 'csv':
          res.setHeader('Content-Type', 'text/csv');
          res.setHeader('Content-Disposition', `attachment; filename="report-${reportId}.csv"`);
          break;
        case 'html':
          res.setHeader('Content-Type', 'text/html');
          break;
        case 'pdf':
          res.setHeader('Content-Type', 'application/pdf');
          res.setHeader('Content-Disposition', `attachment; filename="report-${reportId}.pdf"`);
          break;
      }

      res.send(result.data);
    } else {
      res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to export report'
    });
  }
});

/**
 * POST /api/analytics/reports/clear-cache
 * Clear reports cache
 */
router.post('/reports/clear-cache', (req: Request, res: Response) => {
  try {
    reportingService.clearCache();
    res.json({
      success: true,
      message: 'Reports cache cleared successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to clear cache'
    });
  }
});

// ============================================================================
// HEALTH CHECK
// ============================================================================

/**
 * GET /api/analytics/health
 * Health check endpoint
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'Analytics module operational',
    timestamp: new Date().toISOString(),
    services: {
      analytics: 'available',
      reporting: 'available'
    }
  });
});

export default router;
