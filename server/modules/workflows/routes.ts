import { Router, Request, Response } from "express";
import { workflowsService } from "./workflowsService.js";

const router = Router();

// ============================================================================
// Workflow Management Endpoints
// ============================================================================

/**
 * POST /api/workflows
 * Create a new workflow
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const workflowData = req.body;

    if (!workflowData.name || !workflowData.category || !workflowData.trigger ||
        !workflowData.steps || !workflowData.ownerId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields'
      });
    }

    const workflow = await workflowsService.createWorkflow(workflowData);
    res.status(201).json({ success: true, workflow });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/workflows/:workflowId
 * Get workflow by ID
 */
router.get('/:workflowId', async (req: Request, res: Response) => {
  try {
    const { workflowId } = req.params;

    const workflow = await workflowsService.getWorkflow(workflowId);
    if (!workflow) {
      return res.status(404).json({ success: false, error: 'Workflow not found' });
    }

    res.json({ success: true, workflow });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/workflows
 * List workflows with filters
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const { ownerId, category, status, shared } = req.query;

    const workflows = await workflowsService.listWorkflows({
      ownerId: ownerId as string,
      category: category as any,
      status: status as any,
      shared: shared === 'true' ? true : shared === 'false' ? false : undefined
    });

    res.json({ success: true, count: workflows.length, workflows });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PATCH /api/workflows/:workflowId
 * Update workflow
 */
router.patch('/:workflowId', async (req: Request, res: Response) => {
  try {
    const { workflowId } = req.params;
    const updates = req.body;

    const workflow = await workflowsService.updateWorkflow(workflowId, updates);
    res.json({ success: true, workflow });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/workflows/:workflowId
 * Delete workflow
 */
router.delete('/:workflowId', async (req: Request, res: Response) => {
  try {
    const { workflowId } = req.params;

    await workflowsService.deleteWorkflow(workflowId);
    res.json({ success: true, message: 'Workflow deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/workflows/:workflowId/publish
 * Publish workflow
 */
router.post('/:workflowId/publish', async (req: Request, res: Response) => {
  try {
    const { workflowId } = req.params;

    const workflow = await workflowsService.publishWorkflow(workflowId);
    res.json({ success: true, workflow });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Workflow Execution Endpoints
// ============================================================================

/**
 * POST /api/workflows/:workflowId/execute
 * Execute a workflow
 */
router.post('/:workflowId/execute', async (req: Request, res: Response) => {
  try {
    const { workflowId } = req.params;
    const { triggeredBy, triggerData } = req.body;

    if (!triggeredBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: triggeredBy'
      });
    }

    const execution = await workflowsService.executeWorkflow(
      workflowId,
      triggeredBy,
      triggerData
    );

    res.json({ success: true, execution });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/workflows/:workflowId/executions
 * List workflow executions
 */
router.get('/:workflowId/executions', async (req: Request, res: Response) => {
  try {
    const { workflowId } = req.params;
    const { limit } = req.query;

    const executions = await workflowsService.listExecutions(
      workflowId,
      limit ? parseInt(limit as string) : 50
    );

    res.json({ success: true, count: executions.length, executions });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/workflows/executions/:executionId
 * Get execution by ID
 */
router.get('/executions/:executionId', async (req: Request, res: Response) => {
  try {
    const { executionId } = req.params;

    const execution = await workflowsService.getExecution(executionId);
    if (!execution) {
      return res.status(404).json({ success: false, error: 'Execution not found' });
    }

    res.json({ success: true, execution });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/workflows/executions/:executionId/cancel
 * Cancel workflow execution
 */
router.post('/executions/:executionId/cancel', async (req: Request, res: Response) => {
  try {
    const { executionId } = req.params;

    const execution = await workflowsService.cancelExecution(executionId);
    res.json({ success: true, execution });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Workflow Templates Endpoints
// ============================================================================

/**
 * GET /api/workflows/templates
 * List workflow templates
 */
router.get('/templates/all', (req: Request, res: Response) => {
  try {
    const { category } = req.query;

    const templates = workflowsService.getWorkflowTemplates(category as any);
    res.json({ success: true, count: templates.length, templates });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/workflows/templates/:templateId
 * Get workflow template by ID
 */
router.get('/templates/:templateId', (req: Request, res: Response) => {
  try {
    const { templateId } = req.params;

    const template = workflowsService.getWorkflowTemplate(templateId);
    if (!template) {
      return res.status(404).json({ success: false, error: 'Template not found' });
    }

    res.json({ success: true, template });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/workflows/templates/:templateId/create
 * Create workflow from template
 */
router.post('/templates/:templateId/create', async (req: Request, res: Response) => {
  try {
    const { templateId } = req.params;
    const { name, ownerId, description } = req.body;

    if (!name || !ownerId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, ownerId'
      });
    }

    const workflow = await workflowsService.createWorkflowFromTemplate(templateId, {
      name,
      ownerId,
      description
    });

    res.status(201).json({ success: true, workflow });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Workflow Metrics Endpoints
// ============================================================================

/**
 * GET /api/workflows/:workflowId/metrics
 * Get workflow metrics
 */
router.get('/:workflowId/metrics', async (req: Request, res: Response) => {
  try {
    const { workflowId } = req.params;

    const metrics = await workflowsService.getWorkflowMetrics(workflowId);
    res.json({ success: true, metrics });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Utility Endpoints
// ============================================================================

/**
 * POST /api/workflows/clear-cache
 * Clear workflows cache
 */
router.post('/clear-cache', async (req: Request, res: Response) => {
  try {
    await workflowsService.clearCache();
    res.json({ success: true, message: 'Cache cleared successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/workflows/health
 * Health check endpoint
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    module: 'workflows',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      workflows: 'available',
      executions: 'available',
      templates: 'available',
      metrics: 'available'
    }
  });
});

export default router;
