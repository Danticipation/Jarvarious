import { Router, Request, Response } from "express";
import { templatesService } from "./templatesService.js";

const router = Router();

// ============================================================================
// Template Management Endpoints
// ============================================================================

/**
 * POST /api/templates
 * Create a new template
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const {
      name,
      description,
      type,
      category,
      content,
      variables,
      isPublic,
      isSystem,
      status,
      createdBy
    } = req.body;

    if (!name || !type || !content || !createdBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, type, content, createdBy'
      });
    }

    const template = await templatesService.createTemplate({
      name,
      description,
      type,
      category,
      content,
      variables,
      isPublic,
      isSystem,
      status,
      createdBy
    });

    res.status(201).json({ success: true, template });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/templates
 * List all templates with optional filters
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const { type, category, status, isPublic, createdBy, search } = req.query;

    const templates = await templatesService.listTemplates({
      type: type as any,
      category: category as string,
      status: status as any,
      isPublic: isPublic === 'true',
      createdBy: createdBy as string,
      search: search as string
    });

    res.json({ success: true, count: templates.length, templates });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/templates/:templateId
 * Get template by ID
 */
router.get('/:templateId', async (req: Request, res: Response) => {
  try {
    const { templateId } = req.params;

    const template = await templatesService.getTemplate(templateId);
    if (!template) {
      return res.status(404).json({ success: false, error: 'Template not found' });
    }

    res.json({ success: true, template });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PATCH /api/templates/:templateId
 * Update template
 */
router.patch('/:templateId', async (req: Request, res: Response) => {
  try {
    const { templateId } = req.params;
    const {
      name,
      description,
      content,
      variables,
      category,
      status,
      isPublic,
      changeDescription,
      updatedBy
    } = req.body;

    if (!updatedBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: updatedBy'
      });
    }

    const template = await templatesService.updateTemplate(templateId, {
      name,
      description,
      content,
      variables,
      category,
      status,
      isPublic,
      changeDescription,
      updatedBy
    });

    res.json({ success: true, template });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/templates/:templateId
 * Delete template
 */
router.delete('/:templateId', async (req: Request, res: Response) => {
  try {
    const { templateId } = req.params;

    await templatesService.deleteTemplate(templateId);
    res.json({ success: true, message: 'Template deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/templates/:templateId/duplicate
 * Duplicate template
 */
router.post('/:templateId/duplicate', async (req: Request, res: Response) => {
  try {
    const { templateId } = req.params;
    const { name, createdBy } = req.body;

    if (!name || !createdBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, createdBy'
      });
    }

    const template = await templatesService.duplicateTemplate(templateId, {
      name,
      createdBy
    });

    res.status(201).json({ success: true, template });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Template Versions Endpoints
// ============================================================================

/**
 * GET /api/templates/:templateId/versions
 * Get all versions of a template
 */
router.get('/:templateId/versions', async (req: Request, res: Response) => {
  try {
    const { templateId } = req.params;

    const versions = await templatesService.getTemplateVersions(templateId);
    res.json({ success: true, count: versions.length, versions });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/templates/:templateId/versions/:version
 * Get specific version of a template
 */
router.get('/:templateId/versions/:version', async (req: Request, res: Response) => {
  try {
    const { templateId, version } = req.params;

    const templateVersion = await templatesService.getTemplateVersion(
      templateId,
      parseInt(version)
    );

    if (!templateVersion) {
      return res.status(404).json({ success: false, error: 'Version not found' });
    }

    res.json({ success: true, version: templateVersion });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Template Categories Endpoints
// ============================================================================

/**
 * POST /api/templates/categories
 * Create a new template category
 */
router.post('/categories', async (req: Request, res: Response) => {
  try {
    const { name, description, icon } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: name'
      });
    }

    const category = await templatesService.createCategory({
      name,
      description,
      icon
    });

    res.status(201).json({ success: true, category });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/templates/categories
 * List all template categories
 */
router.get('/categories', async (req: Request, res: Response) => {
  try {
    const categories = await templatesService.listCategories();
    res.json({ success: true, count: categories.length, categories });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/templates/categories/:categoryId
 * Delete template category
 */
router.delete('/categories/:categoryId', async (req: Request, res: Response) => {
  try {
    const { categoryId } = req.params;

    await templatesService.deleteCategory(categoryId);
    res.json({ success: true, message: 'Category deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Template Rendering Endpoints
// ============================================================================

/**
 * POST /api/templates/:templateId/render
 * Render template with variables
 */
router.post('/:templateId/render', async (req: Request, res: Response) => {
  try {
    const { templateId } = req.params;
    const { variables, format, renderedBy } = req.body;

    if (!variables || !renderedBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: variables, renderedBy'
      });
    }

    const render = await templatesService.renderTemplate({
      templateId,
      variables,
      format,
      renderedBy
    });

    res.json({ success: true, render });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/templates/preview
 * Preview template rendering without saving
 */
router.post('/preview', async (req: Request, res: Response) => {
  try {
    const { content, variables } = req.body;

    if (!content || !variables) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: content, variables'
      });
    }

    const preview = await templatesService.previewTemplate({
      content,
      variables
    });

    res.json({ success: true, preview });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Template Usage Endpoints
// ============================================================================

/**
 * POST /api/templates/:templateId/usage
 * Record template usage
 */
router.post('/:templateId/usage', async (req: Request, res: Response) => {
  try {
    const { templateId } = req.params;
    const { usedBy, context, variables, result, errorMessage } = req.body;

    if (!usedBy || !variables) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: usedBy, variables'
      });
    }

    const usage = await templatesService.recordUsage({
      templateId,
      usedBy,
      context,
      variables,
      result,
      errorMessage
    });

    res.status(201).json({ success: true, usage });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/templates/:templateId/usage
 * Get template usage history
 */
router.get('/:templateId/usage', async (req: Request, res: Response) => {
  try {
    const { templateId } = req.params;
    const { limit } = req.query;

    const usage = await templatesService.getTemplateUsage(
      templateId,
      limit ? parseInt(limit as string) : 100
    );

    res.json({ success: true, count: usage.length, usage });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Template Analytics Endpoints
// ============================================================================

/**
 * GET /api/templates/analytics
 * Get template analytics
 */
router.get('/analytics', async (req: Request, res: Response) => {
  try {
    const { templateId, period, startDate, endDate } = req.query;

    if (!period) {
      return res.status(400).json({
        success: false,
        error: 'Missing required parameter: period (day, week, month, year)'
      });
    }

    const analytics = await templatesService.getAnalytics({
      templateId: templateId as string,
      period: period as any,
      startDate: startDate as string,
      endDate: endDate as string
    });

    res.json({ success: true, analytics });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Utility Endpoints
// ============================================================================

/**
 * POST /api/templates/clear-cache
 * Clear templates cache
 */
router.post('/clear-cache', async (req: Request, res: Response) => {
  try {
    await templatesService.clearCache();
    res.json({ success: true, message: 'Cache cleared successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/templates/health
 * Health check endpoint
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    module: 'templates',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      templateManagement: 'available',
      versions: 'available',
      categories: 'available',
      rendering: 'available',
      usage: 'available',
      analytics: 'available'
    }
  });
});

export default router;
