import { Router, Request, Response } from "express";
import { exportService } from "./exportService.js";

const router = Router();

// ============================================================================
// Export Job Endpoints
// ============================================================================

/**
 * POST /api/export/jobs
 * Create export job
 */
router.post('/jobs', async (req: Request, res: Response) => {
  try {
    const { name, type, format, source, filters, columns, createdBy } = req.body;

    if (!name || !type || !format || !source || !createdBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, type, format, source, createdBy'
      });
    }

    const job = await exportService.createExportJob({
      name,
      type,
      format,
      source,
      filters,
      columns,
      createdBy
    });

    res.status(201).json({ success: true, job });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/export/jobs
 * List export jobs
 */
router.get('/jobs', async (req: Request, res: Response) => {
  try {
    const { status, format, createdBy, limit } = req.query;

    const jobs = await exportService.listExportJobs({
      status: status as any,
      format: format as any,
      createdBy: createdBy as string,
      limit: limit ? parseInt(limit as string) : undefined
    });

    res.json({ success: true, count: jobs.length, jobs });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/export/jobs/:jobId
 * Get export job
 */
router.get('/jobs/:jobId', async (req: Request, res: Response) => {
  try {
    const { jobId } = req.params;

    const job = await exportService.getExportJob(jobId);
    if (!job) {
      return res.status(404).json({ success: false, error: 'Export job not found' });
    }

    res.json({ success: true, job });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/export/jobs/:jobId/cancel
 * Cancel export job
 */
router.post('/jobs/:jobId/cancel', async (req: Request, res: Response) => {
  try {
    const { jobId } = req.params;

    const job = await exportService.cancelExportJob(jobId);
    res.json({ success: true, job });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Import Job Endpoints
// ============================================================================

/**
 * POST /api/export/import/jobs
 * Create import job
 */
router.post('/import/jobs', async (req: Request, res: Response) => {
  try {
    const { name, format, destination, mapping, validationRules, fileUrl, createdBy } = req.body;

    if (!name || !format || !destination || !fileUrl || !createdBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, format, destination, fileUrl, createdBy'
      });
    }

    const job = await exportService.createImportJob({
      name,
      format,
      destination,
      mapping,
      validationRules,
      fileUrl,
      createdBy
    });

    res.status(201).json({ success: true, job });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/export/import/jobs
 * List import jobs
 */
router.get('/import/jobs', async (req: Request, res: Response) => {
  try {
    const { status, createdBy, limit } = req.query;

    const jobs = await exportService.listImportJobs({
      status: status as any,
      createdBy: createdBy as string,
      limit: limit ? parseInt(limit as string) : undefined
    });

    res.json({ success: true, count: jobs.length, jobs });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/export/import/jobs/:jobId
 * Get import job
 */
router.get('/import/jobs/:jobId', async (req: Request, res: Response) => {
  try {
    const { jobId } = req.params;

    const job = await exportService.getImportJob(jobId);
    if (!job) {
      return res.status(404).json({ success: false, error: 'Import job not found' });
    }

    res.json({ success: true, job });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Export Template Endpoints
// ============================================================================

/**
 * POST /api/export/templates
 * Create export template
 */
router.post('/templates', async (req: Request, res: Response) => {
  try {
    const {
      name,
      description,
      source,
      format,
      columns,
      filters,
      sorting,
      isPublic,
      createdBy
    } = req.body;

    if (!name || !source || !format || !columns || !createdBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, source, format, columns, createdBy'
      });
    }

    const template = await exportService.createTemplate({
      name,
      description,
      source,
      format,
      columns,
      filters,
      sorting,
      isPublic,
      createdBy
    });

    res.status(201).json({ success: true, template });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/export/templates
 * List export templates
 */
router.get('/templates', async (req: Request, res: Response) => {
  try {
    const { isPublic, createdBy } = req.query;

    const templates = await exportService.listTemplates({
      isPublic: isPublic === 'true',
      createdBy: createdBy as string
    });

    res.json({ success: true, count: templates.length, templates });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/export/templates/:templateId
 * Delete export template
 */
router.delete('/templates/:templateId', async (req: Request, res: Response) => {
  try {
    const { templateId } = req.params;

    await exportService.deleteTemplate(templateId);
    res.json({ success: true, message: 'Template deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/export/templates/:templateId/export
 * Export from template
 */
router.post('/templates/:templateId/export', async (req: Request, res: Response) => {
  try {
    const { templateId } = req.params;
    const { createdBy } = req.body;

    if (!createdBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: createdBy'
      });
    }

    const job = await exportService.exportFromTemplate(templateId, createdBy);
    res.status(201).json({ success: true, job });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Scheduled Export Endpoints
// ============================================================================

/**
 * POST /api/export/scheduled
 * Create scheduled export
 */
router.post('/scheduled', async (req: Request, res: Response) => {
  try {
    const { name, templateId, source, format, schedule, recipients, createdBy } = req.body;

    if (!name || !source || !format || !schedule || !createdBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, source, format, schedule, createdBy'
      });
    }

    const scheduledExport = await exportService.createScheduledExport({
      name,
      templateId,
      source,
      format,
      schedule,
      recipients,
      createdBy
    });

    res.status(201).json({ success: true, scheduledExport });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/export/scheduled
 * List scheduled exports
 */
router.get('/scheduled', async (req: Request, res: Response) => {
  try {
    const { isActive } = req.query;

    const scheduledExports = await exportService.listScheduledExports({
      isActive: isActive === 'true'
    });

    res.json({ success: true, count: scheduledExports.length, scheduledExports });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/export/scheduled/:scheduledExportId
 * Delete scheduled export
 */
router.delete('/scheduled/:scheduledExportId', async (req: Request, res: Response) => {
  try {
    const { scheduledExportId } = req.params;

    await exportService.deleteScheduledExport(scheduledExportId);
    res.json({ success: true, message: 'Scheduled export deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Import Mapping Endpoints
// ============================================================================

/**
 * POST /api/export/import/mappings
 * Create import mapping
 */
router.post('/import/mappings', async (req: Request, res: Response) => {
  try {
    const {
      name,
      description,
      sourceFormat,
      destination,
      fieldMappings,
      validationRules,
      isPublic,
      createdBy
    } = req.body;

    if (!name || !sourceFormat || !destination || !fieldMappings || !validationRules || !createdBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, sourceFormat, destination, fieldMappings, validationRules, createdBy'
      });
    }

    const mapping = await exportService.createImportMapping({
      name,
      description,
      sourceFormat,
      destination,
      fieldMappings,
      validationRules,
      isPublic,
      createdBy
    });

    res.status(201).json({ success: true, mapping });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/export/import/mappings
 * List import mappings
 */
router.get('/import/mappings', async (req: Request, res: Response) => {
  try {
    const { isPublic } = req.query;

    const mappings = await exportService.listImportMappings({
      isPublic: isPublic === 'true'
    });

    res.json({ success: true, count: mappings.length, mappings });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Data Preview Endpoint
// ============================================================================

/**
 * POST /api/export/preview
 * Preview data before export
 */
router.post('/preview', async (req: Request, res: Response) => {
  try {
    const { source, filters, limit } = req.body;

    if (!source) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: source'
      });
    }

    const preview = await exportService.previewData({
      source,
      filters,
      limit
    });

    res.json({ success: true, preview });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Utility Endpoints
// ============================================================================

/**
 * POST /api/export/clear-cache
 * Clear export cache
 */
router.post('/clear-cache', async (req: Request, res: Response) => {
  try {
    await exportService.clearCache();
    res.json({ success: true, message: 'Cache cleared successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/export/health
 * Health check endpoint
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    module: 'export',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      exportJobs: 'available',
      importJobs: 'available',
      templates: 'available',
      scheduledExports: 'available',
      importMappings: 'available',
      dataPreview: 'available'
    }
  });
});

export default router;
