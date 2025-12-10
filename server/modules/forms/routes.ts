import { Router, Request, Response } from "express";
import { formsService } from "./formsService.js";

const router = Router();

// ============================================================================
// Form Management Endpoints
// ============================================================================

/**
 * POST /api/forms
 * Create form
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const { title, description, questions, settings, design, createdBy } = req.body;

    if (!title || !createdBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: title, createdBy'
      });
    }

    const form = await formsService.createForm({
      title,
      description,
      questions,
      settings,
      design,
      createdBy
    });

    res.status(201).json({ success: true, form });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/forms
 * List forms
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const { status, createdBy, search, limit } = req.query;

    const forms = await formsService.listForms({
      status: status as any,
      createdBy: createdBy as string,
      search: search as string,
      limit: limit ? parseInt(limit as string) : undefined
    });

    res.json({ success: true, count: forms.length, forms });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/forms/:formId
 * Get form
 */
router.get('/:formId', async (req: Request, res: Response) => {
  try {
    const { formId } = req.params;

    const form = await formsService.getForm(formId);
    if (!form) {
      return res.status(404).json({ success: false, error: 'Form not found' });
    }

    res.json({ success: true, form });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PATCH /api/forms/:formId
 * Update form
 */
router.patch('/:formId', async (req: Request, res: Response) => {
  try {
    const { formId } = req.params;
    const { title, description, questions, settings, design, logic, notifications, integrations } = req.body;

    const form = await formsService.updateForm(formId, {
      title,
      description,
      questions,
      settings,
      design,
      logic,
      notifications,
      integrations
    });

    res.json({ success: true, form });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/forms/:formId
 * Delete form
 */
router.delete('/:formId', async (req: Request, res: Response) => {
  try {
    const { formId } = req.params;

    await formsService.deleteForm(formId);
    res.json({ success: true, message: 'Form deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/forms/:formId/duplicate
 * Duplicate form
 */
router.post('/:formId/duplicate', async (req: Request, res: Response) => {
  try {
    const { formId } = req.params;
    const { createdBy } = req.body;

    if (!createdBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: createdBy'
      });
    }

    const form = await formsService.duplicateForm(formId, createdBy);
    res.status(201).json({ success: true, form });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/forms/:formId/publish
 * Publish form
 */
router.post('/:formId/publish', async (req: Request, res: Response) => {
  try {
    const { formId } = req.params;

    const form = await formsService.publishForm(formId);
    res.json({ success: true, form });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/forms/:formId/close
 * Close form
 */
router.post('/:formId/close', async (req: Request, res: Response) => {
  try {
    const { formId } = req.params;

    const form = await formsService.closeForm(formId);
    res.json({ success: true, form });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Response Management Endpoints
// ============================================================================

/**
 * POST /api/forms/:formId/responses
 * Submit form response
 */
router.post('/:formId/responses', async (req: Request, res: Response) => {
  try {
    const { formId } = req.params;
    const { answers, respondent, metadata } = req.body;

    if (!answers || !respondent || !metadata) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: answers, respondent, metadata'
      });
    }

    const response = await formsService.submitResponse({
      formId,
      answers,
      respondent,
      metadata
    });

    res.status(201).json({ success: true, response });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/forms/:formId/responses/partial
 * Save partial form response
 */
router.post('/:formId/responses/partial', async (req: Request, res: Response) => {
  try {
    const { formId } = req.params;
    const { answers, respondent, metadata } = req.body;

    if (!answers || !respondent || !metadata) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: answers, respondent, metadata'
      });
    }

    const response = await formsService.savePartialResponse({
      formId,
      answers,
      respondent,
      metadata
    });

    res.status(201).json({ success: true, response });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/forms/responses
 * List form responses
 */
router.get('/responses/all', async (req: Request, res: Response) => {
  try {
    const { formId, status, startDate, endDate, limit } = req.query;

    const responses = await formsService.listResponses({
      formId: formId as string,
      status: status as any,
      startDate: startDate as string,
      endDate: endDate as string,
      limit: limit ? parseInt(limit as string) : undefined
    });

    res.json({ success: true, count: responses.length, responses });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/forms/responses/:responseId
 * Get form response
 */
router.get('/responses/:responseId', async (req: Request, res: Response) => {
  try {
    const { responseId } = req.params;

    const response = await formsService.getResponse(responseId);
    if (!response) {
      return res.status(404).json({ success: false, error: 'Response not found' });
    }

    res.json({ success: true, response });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/forms/responses/:responseId
 * Delete form response
 */
router.delete('/responses/:responseId', async (req: Request, res: Response) => {
  try {
    const { responseId } = req.params;

    await formsService.deleteResponse(responseId);
    res.json({ success: true, message: 'Response deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/forms/:formId/export
 * Export form responses
 */
router.get('/:formId/export', async (req: Request, res: Response) => {
  try {
    const { formId } = req.params;
    const { format } = req.query;

    if (!format || !['csv', 'json', 'xlsx'].includes(format as string)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid format. Must be csv, json, or xlsx'
      });
    }

    const exportData = await formsService.exportResponses(formId, format as 'csv' | 'json' | 'xlsx');
    res.json({ success: true, export: exportData });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Template Management Endpoints
// ============================================================================

/**
 * POST /api/forms/templates
 * Create form template
 */
router.post('/templates/create', async (req: Request, res: Response) => {
  try {
    const { name, description, category, questions, settings, design, isPublic, createdBy } = req.body;

    if (!name || !description || !category || !questions || !settings || !design || !createdBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields'
      });
    }

    const template = await formsService.createTemplate({
      name,
      description,
      category,
      questions,
      settings,
      design,
      isPublic: isPublic !== undefined ? isPublic : true,
      createdBy
    });

    res.status(201).json({ success: true, template });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/forms/templates
 * List form templates
 */
router.get('/templates/list', async (req: Request, res: Response) => {
  try {
    const { category } = req.query;

    const templates = await formsService.listTemplates(category as string);
    res.json({ success: true, count: templates.length, templates });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/forms/templates/:templateId/use
 * Create form from template
 */
router.post('/templates/:templateId/use', async (req: Request, res: Response) => {
  try {
    const { templateId } = req.params;
    const { title, createdBy } = req.body;

    if (!title || !createdBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: title, createdBy'
      });
    }

    const form = await formsService.createFormFromTemplate(templateId, {
      title,
      createdBy
    });

    res.status(201).json({ success: true, form });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Analytics Endpoints
// ============================================================================

/**
 * GET /api/forms/:formId/analytics
 * Get form analytics
 */
router.get('/:formId/analytics', async (req: Request, res: Response) => {
  try {
    const { formId } = req.params;
    const { startDate, endDate } = req.query;

    if (!startDate || !endDate) {
      return res.status(400).json({
        success: false,
        error: 'Missing required query params: startDate, endDate'
      });
    }

    const analytics = await formsService.getFormAnalytics(formId, {
      startDate: startDate as string,
      endDate: endDate as string
    });

    res.json({ success: true, analytics });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Health Check Endpoint
// ============================================================================

/**
 * GET /api/forms/health
 * Health check endpoint
 */
router.get('/system/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    module: 'forms',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      forms: 'available',
      responses: 'available',
      templates: 'available',
      analytics: 'available'
    }
  });
});

export default router;
