import { Router, Request, Response } from 'express';
import qaService from './qaService.js';

const router = Router();

// ============================================================================
// VALIDATION RULE ENDPOINTS
// ============================================================================

/**
 * POST /api/qa/rules
 * Create validation rule
 */
router.post('/rules', async (req: Request, res: Response) => {
  try {
    const rule = req.body;

    if (!rule.name || !rule.ruleType || !rule.targetTable || !rule.validationType || !rule.severity) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, ruleType, targetTable, validationType, severity'
      });
    }

    const result = await qaService.createRule(rule);

    if (result.success) {
      res.status(201).json({
        success: true,
        ruleId: result.ruleId,
        message: 'Validation rule created successfully'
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
      error: error instanceof Error ? error.message : 'Failed to create rule'
    });
  }
});

/**
 * GET /api/qa/rules/:ruleId
 * Get validation rule
 */
router.get('/rules/:ruleId', async (req: Request, res: Response) => {
  try {
    const { ruleId } = req.params;
    const rule = await qaService.getRule(ruleId);

    if (rule) {
      res.json({
        success: true,
        rule
      });
    } else {
      res.status(404).json({
        success: false,
        error: 'Rule not found'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch rule'
    });
  }
});

/**
 * GET /api/qa/rules
 * List validation rules
 */
router.get('/rules', async (req: Request, res: Response) => {
  try {
    const filters: any = {};

    if (req.query.targetTable) {
      filters.targetTable = req.query.targetTable as string;
    }
    if (req.query.ruleType) {
      filters.ruleType = req.query.ruleType as string;
    }
    if (req.query.isActive !== undefined) {
      filters.isActive = req.query.isActive === 'true';
    }
    if (req.query.limit) {
      filters.limit = parseInt(req.query.limit as string);
    }

    const rules = await qaService.listRules(filters);

    res.json({
      success: true,
      count: rules.length,
      rules
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to list rules'
    });
  }
});

/**
 * PATCH /api/qa/rules/:ruleId
 * Update validation rule
 */
router.patch('/rules/:ruleId', async (req: Request, res: Response) => {
  try {
    const { ruleId } = req.params;
    const updates = req.body;

    const result = await qaService.updateRule(ruleId, updates);

    if (result.success) {
      res.json({
        success: true,
        message: 'Rule updated successfully'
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
      error: error instanceof Error ? error.message : 'Failed to update rule'
    });
  }
});

/**
 * DELETE /api/qa/rules/:ruleId
 * Delete validation rule
 */
router.delete('/rules/:ruleId', async (req: Request, res: Response) => {
  try {
    const { ruleId } = req.params;
    const result = await qaService.deleteRule(ruleId);

    if (result.success) {
      res.json({
        success: true,
        message: 'Rule deleted successfully'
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
      error: error instanceof Error ? error.message : 'Failed to delete rule'
    });
  }
});

// ============================================================================
// VALIDATION ENDPOINTS
// ============================================================================

/**
 * POST /api/qa/validate
 * Validate record
 */
router.post('/validate', async (req: Request, res: Response) => {
  try {
    const { tableName, recordId, recordData } = req.body;

    if (!tableName || !recordId || !recordData) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: tableName, recordId, recordData'
      });
    }

    const result = await qaService.validateRecord(tableName, recordId, recordData);

    if (result.success) {
      const failedResults = result.results.filter(r => r.status === 'fail');
      const errorCount = failedResults.filter(r => r.severity === 'error').length;

      res.json({
        success: true,
        isValid: errorCount === 0,
        results: result.results,
        summary: {
          total: result.results.length,
          passed: result.results.filter(r => r.status === 'pass').length,
          failed: failedResults.length,
          errors: errorCount,
          warnings: failedResults.filter(r => r.severity === 'warning').length
        }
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
      error: error instanceof Error ? error.message : 'Validation failed'
    });
  }
});

/**
 * GET /api/qa/results
 * Get validation results
 */
router.get('/results', async (req: Request, res: Response) => {
  try {
    const filters: any = {};

    if (req.query.tableName) {
      filters.tableName = req.query.tableName as string;
    }
    if (req.query.recordId) {
      filters.recordId = req.query.recordId as string;
    }
    if (req.query.severity) {
      filters.severity = req.query.severity as string;
    }
    if (req.query.status) {
      filters.status = req.query.status as string;
    }
    if (req.query.limit) {
      filters.limit = parseInt(req.query.limit as string);
    }

    const results = await qaService.getValidationResults(filters);

    res.json({
      success: true,
      count: results.length,
      results
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch results'
    });
  }
});

// ============================================================================
// QUALITY REPORT ENDPOINTS
// ============================================================================

/**
 * GET /api/qa/quality-report/:tableName
 * Generate data quality report
 */
router.get('/quality-report/:tableName', async (req: Request, res: Response) => {
  try {
    const { tableName } = req.params;
    const report = await qaService.generateQualityReport(tableName);

    res.json({
      success: true,
      report
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to generate quality report'
    });
  }
});

// ============================================================================
// HEALTH CHECK ENDPOINTS
// ============================================================================

/**
 * GET /api/qa/health-checks
 * Perform system health checks
 */
router.get('/health-checks', async (req: Request, res: Response) => {
  try {
    const checks = await qaService.performHealthChecks();

    const overallStatus = checks.every(c => c.status === 'healthy')
      ? 'healthy'
      : checks.some(c => c.status === 'unhealthy')
      ? 'unhealthy'
      : 'degraded';

    res.json({
      success: true,
      overallStatus,
      checks
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to perform health checks'
    });
  }
});

/**
 * POST /api/qa/clear-cache
 * Clear QA cache
 */
router.post('/clear-cache', (req: Request, res: Response) => {
  try {
    qaService.clearCache();
    res.json({
      success: true,
      message: 'QA cache cleared successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to clear cache'
    });
  }
});

/**
 * GET /api/qa/health
 * Health check endpoint
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'QA module operational',
    timestamp: new Date().toISOString(),
    services: {
      validation: 'available',
      qualityReports: 'available',
      healthChecks: 'available'
    }
  });
});

export default router;
