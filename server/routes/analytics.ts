/**
 * Analytics API Routes
 * Business intelligence and reporting endpoints
 */

import express, { Request, Response } from 'express';
import { analyticsService } from '../services/analytics.js';
import { cache } from '../middleware/cacheMiddleware.js';

const router = express.Router();

// ============================================================================
// PLATFORM METRICS
// ============================================================================

/**
 * GET /api/analytics/platform
 * Get overall platform metrics
 */
router.get('/platform', cache(300), async (req: Request, res: Response) => {
  try {
    const metrics = await analyticsService.getPlatformMetrics();
    res.json({ success: true, data: metrics });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/analytics/module/:module
 * Get module-specific metrics
 */
router.get('/module/:module', cache(300), async (req: Request, res: Response) => {
  try {
    const { module } = req.params;
    const metrics = await analyticsService.getModuleMetrics(module);
    res.json({ success: true, data: metrics });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/analytics/timeseries
 * Get time-series data for metrics
 */
router.get('/timeseries', cache(300), async (req: Request, res: Response) => {
  try {
    const { module, startDate, endDate, groupBy, limit } = req.query;

    const data = await analyticsService.getTimeSeriesData({
      module: module as string,
      startDate: startDate ? new Date(startDate as string) : undefined,
      endDate: endDate ? new Date(endDate as string) : undefined,
      groupBy: (groupBy as 'hour' | 'day' | 'week' | 'month') || 'day',
      limit: limit ? parseInt(limit as string) : undefined,
    });

    res.json({ success: true, data });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// MODULE ANALYTICS
// ============================================================================

/**
 * GET /api/analytics/field-service
 * Get field service analytics
 */
router.get('/field-service', cache(300), async (req: Request, res: Response) => {
  try {
    const data = await analyticsService.getFieldServiceAnalytics({});
    res.json({ success: true, data });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/analytics/legal
 * Get legal module analytics
 */
router.get('/legal', cache(300), async (req: Request, res: Response) => {
  try {
    const data = await analyticsService.getLegalAnalytics({});
    res.json({ success: true, data });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// PERFORMANCE METRICS
// ============================================================================

/**
 * GET /api/analytics/performance
 * Get system performance metrics
 */
router.get('/performance', cache(60), async (req: Request, res: Response) => {
  try {
    const metrics = await analyticsService.getPerformanceMetrics();
    res.json({ success: true, data: metrics });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// REVENUE ANALYTICS
// ============================================================================

/**
 * GET /api/analytics/revenue
 * Get revenue analytics
 */
router.get('/revenue', cache(300), async (req: Request, res: Response) => {
  try {
    const { startDate, endDate } = req.query;

    const data = await analyticsService.getRevenueAnalytics({
      startDate: startDate ? new Date(startDate as string) : undefined,
      endDate: endDate ? new Date(endDate as string) : undefined,
    });

    res.json({ success: true, data });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// USER BEHAVIOR
// ============================================================================

/**
 * GET /api/analytics/user/:userId
 * Get user behavior metrics
 */
router.get('/user/:userId', cache(300), async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const metrics = await analyticsService.getUserBehaviorMetrics(userId);
    res.json({ success: true, data: metrics });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// CUSTOM METRICS
// ============================================================================

/**
 * POST /api/analytics/metric
 * Record custom metric
 */
router.post('/metric', async (req: Request, res: Response) => {
  try {
    const { name, value, module, tags } = req.body;

    if (!name || typeof value !== 'number') {
      return res.status(400).json({
        success: false,
        error: 'Name and numeric value are required',
      });
    }

    await analyticsService.recordMetric({ name, value, module, tags });

    res.status(201).json({
      success: true,
      message: 'Metric recorded successfully',
    });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/analytics/metric/:name
 * Get custom metrics by name
 */
router.get('/metric/:name', cache(300), async (req: Request, res: Response) => {
  try {
    const { name } = req.params;
    const { startDate, endDate, groupBy, limit } = req.query;

    const data = await analyticsService.getCustomMetrics(name, {
      startDate: startDate ? new Date(startDate as string) : undefined,
      endDate: endDate ? new Date(endDate as string) : undefined,
      groupBy: (groupBy as 'hour' | 'day' | 'week' | 'month') || 'day',
      limit: limit ? parseInt(limit as string) : undefined,
    });

    res.json({ success: true, data });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// CACHE MANAGEMENT
// ============================================================================

/**
 * POST /api/analytics/cache/clear
 * Clear analytics cache
 */
router.post('/cache/clear', async (req: Request, res: Response) => {
  try {
    await analyticsService.clearCache();
    res.json({ success: true, message: 'Analytics cache cleared' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// HEALTH CHECK
// ============================================================================

router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    service: 'Analytics',
    status: 'operational',
    timestamp: new Date().toISOString(),
  });
});

export default router;
