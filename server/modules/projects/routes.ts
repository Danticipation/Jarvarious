import { Router, Request, Response } from 'express';
import { projectsService } from './projectsService.js';

const router = Router();

// ============================================================================
// PROJECT ENDPOINTS
// ============================================================================

// POST /api/projects
router.post('/', async (req: Request, res: Response) => {
  try {
    const { name, description, status, priority, startDate, endDate, budget, currency, ownerId, teamIds, tags } =
      req.body;

    if (!name || !startDate || !ownerId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, startDate, ownerId',
      });
    }

    const project = await projectsService.createProject({
      name,
      description,
      status,
      priority,
      startDate,
      endDate,
      budget,
      currency,
      ownerId,
      teamIds,
      tags,
    });

    res.status(201).json({ success: true, project });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/projects
router.get('/', async (req: Request, res: Response) => {
  try {
    const { status, priority, ownerId, teamId, tags, limit } = req.query;

    const projects = await projectsService.listProjects({
      status: status as any,
      priority: priority as any,
      ownerId: ownerId as string,
      teamId: teamId as string,
      tags: tags ? String(tags).split(',') : undefined,
      limit: limit ? parseInt(limit as string) : undefined,
    });

    res.json({ success: true, count: projects.length, projects });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/projects/:projectId
router.get('/:projectId', async (req: Request, res: Response) => {
  try {
    const project = await projectsService.getProject(req.params.projectId);

    if (!project) {
      return res.status(404).json({ success: false, error: 'Project not found' });
    }

    res.json({ success: true, project });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/projects/:projectId
router.patch('/:projectId', async (req: Request, res: Response) => {
  try {
    const project = await projectsService.updateProject(req.params.projectId, req.body);
    res.json({ success: true, project });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE /api/projects/:projectId
router.delete('/:projectId', async (req: Request, res: Response) => {
  try {
    await projectsService.deleteProject(req.params.projectId);
    res.json({ success: true, message: 'Project deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/projects/:projectId/progress
router.post('/:projectId/progress', async (req: Request, res: Response) => {
  try {
    const project = await projectsService.updateProjectProgress(req.params.projectId);
    res.json({ success: true, project });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// MILESTONE ENDPOINTS
// ============================================================================

// POST /api/projects/:projectId/milestones
router.post('/:projectId/milestones', async (req: Request, res: Response) => {
  try {
    const { name, description, dueDate, dependencies, deliverables } = req.body;

    if (!name || !dueDate) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, dueDate',
      });
    }

    const milestone = await projectsService.createMilestone({
      projectId: req.params.projectId,
      name,
      description,
      dueDate,
      dependencies,
      deliverables,
    });

    res.status(201).json({ success: true, milestone });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/projects/:projectId/milestones
router.get('/:projectId/milestones', async (req: Request, res: Response) => {
  try {
    const milestones = await projectsService.listMilestones(req.params.projectId);
    res.json({ success: true, count: milestones.length, milestones });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/projects/milestones/:milestoneId
router.patch('/milestones/:milestoneId', async (req: Request, res: Response) => {
  try {
    const milestone = await projectsService.updateMilestone(req.params.milestoneId, req.body);
    res.json({ success: true, milestone });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/projects/milestones/:milestoneId/complete
router.post('/milestones/:milestoneId/complete', async (req: Request, res: Response) => {
  try {
    const milestone = await projectsService.completeMilestone(req.params.milestoneId);
    res.json({ success: true, milestone });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// SPRINT ENDPOINTS
// ============================================================================

// POST /api/projects/:projectId/sprints
router.post('/:projectId/sprints', async (req: Request, res: Response) => {
  try {
    const { name, goal, startDate, endDate, capacity } = req.body;

    if (!name || !startDate || !endDate || !capacity) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, startDate, endDate, capacity',
      });
    }

    const sprint = await projectsService.createSprint({
      projectId: req.params.projectId,
      name,
      goal,
      startDate,
      endDate,
      capacity,
    });

    res.status(201).json({ success: true, sprint });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/projects/:projectId/sprints
router.get('/:projectId/sprints', async (req: Request, res: Response) => {
  try {
    const { status } = req.query;
    const sprints = await projectsService.listSprints(req.params.projectId, status as any);
    res.json({ success: true, count: sprints.length, sprints });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/projects/sprints/:sprintId
router.patch('/sprints/:sprintId', async (req: Request, res: Response) => {
  try {
    const sprint = await projectsService.updateSprint(req.params.sprintId, req.body);
    res.json({ success: true, sprint });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/projects/sprints/:sprintId/start
router.post('/sprints/:sprintId/start', async (req: Request, res: Response) => {
  try {
    const sprint = await projectsService.startSprint(req.params.sprintId);
    res.json({ success: true, sprint });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/projects/sprints/:sprintId/complete
router.post('/sprints/:sprintId/complete', async (req: Request, res: Response) => {
  try {
    const sprint = await projectsService.completeSprint(req.params.sprintId);
    res.json({ success: true, sprint });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// PROJECT TASK ENDPOINTS
// ============================================================================

// POST /api/projects/:projectId/tasks
router.post('/:projectId/tasks', async (req: Request, res: Response) => {
  try {
    const {
      sprintId,
      milestoneId,
      title,
      description,
      priority,
      assigneeId,
      estimatedHours,
      storyPoints,
      dueDate,
      dependencies,
      tags,
    } = req.body;

    if (!title) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: title',
      });
    }

    const task = await projectsService.createProjectTask({
      projectId: req.params.projectId,
      sprintId,
      milestoneId,
      title,
      description,
      priority,
      assigneeId,
      estimatedHours,
      storyPoints,
      dueDate,
      dependencies,
      tags,
    });

    res.status(201).json({ success: true, task });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/projects/:projectId/tasks
router.get('/:projectId/tasks', async (req: Request, res: Response) => {
  try {
    const { sprintId, milestoneId, status, assigneeId } = req.query;

    const tasks = await projectsService.listProjectTasks(req.params.projectId, {
      sprintId: sprintId as string,
      milestoneId: milestoneId as string,
      status: status as any,
      assigneeId: assigneeId as string,
    });

    res.json({ success: true, count: tasks.length, tasks });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/projects/tasks/:taskId
router.patch('/tasks/:taskId', async (req: Request, res: Response) => {
  try {
    const task = await projectsService.updateProjectTask(req.params.taskId, req.body);
    res.json({ success: true, task });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE /api/projects/tasks/:taskId
router.delete('/tasks/:taskId', async (req: Request, res: Response) => {
  try {
    await projectsService.deleteProjectTask(req.params.taskId);
    res.json({ success: true, message: 'Task deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// RESOURCE ALLOCATION ENDPOINTS
// ============================================================================

// POST /api/projects/:projectId/resources
router.post('/:projectId/resources', async (req: Request, res: Response) => {
  try {
    const { userId, role, allocationPercentage, startDate, endDate, hourlyRate } = req.body;

    if (!userId || !role || !allocationPercentage || !startDate) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: userId, role, allocationPercentage, startDate',
      });
    }

    const allocation = await projectsService.allocateResource({
      projectId: req.params.projectId,
      userId,
      role,
      allocationPercentage,
      startDate,
      endDate,
      hourlyRate,
    });

    res.status(201).json({ success: true, allocation });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/projects/:projectId/resources
router.get('/:projectId/resources', async (req: Request, res: Response) => {
  try {
    const allocations = await projectsService.listResourceAllocations(req.params.projectId);
    res.json({ success: true, count: allocations.length, allocations });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/projects/resources/:allocationId
router.patch('/resources/:allocationId', async (req: Request, res: Response) => {
  try {
    const allocation = await projectsService.updateResourceAllocation(req.params.allocationId, req.body);
    res.json({ success: true, allocation });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// PROJECT TEMPLATE ENDPOINTS
// ============================================================================

// POST /api/projects/templates
router.post('/templates', async (req: Request, res: Response) => {
  try {
    const { name, description, category, milestones, tasks, estimatedDuration, isPublic, createdBy } = req.body;

    if (!name || !category || !createdBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, category, createdBy',
      });
    }

    const template = await projectsService.createTemplate({
      name,
      description,
      category,
      milestones: milestones || [],
      tasks: tasks || [],
      estimatedDuration: estimatedDuration || 30,
      isPublic: isPublic !== false,
      createdBy,
    });

    res.status(201).json({ success: true, template });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/projects/templates
router.get('/templates', async (req: Request, res: Response) => {
  try {
    const { category, isPublic } = req.query;

    const templates = await projectsService.listTemplates(
      category as string,
      isPublic !== undefined ? isPublic === 'true' : undefined
    );

    res.json({ success: true, count: templates.length, templates });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/projects/templates/:templateId/apply
router.post('/templates/:templateId/apply', async (req: Request, res: Response) => {
  try {
    const { name, ownerId, startDate } = req.body;

    if (!name || !ownerId || !startDate) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, ownerId, startDate',
      });
    }

    const project = await projectsService.applyTemplate(req.params.templateId, {
      name,
      ownerId,
      startDate,
    });

    res.status(201).json({ success: true, project });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// TIME TRACKING ENDPOINTS
// ============================================================================

// POST /api/projects/:projectId/time
router.post('/:projectId/time', async (req: Request, res: Response) => {
  try {
    const { taskId, userId, hours, date, description, billable } = req.body;

    if (!userId || !hours || !date) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: userId, hours, date',
      });
    }

    const timeEntry = await projectsService.logTime({
      projectId: req.params.projectId,
      taskId,
      userId,
      hours,
      date,
      description,
      billable,
    });

    res.status(201).json({ success: true, timeEntry });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/projects/:projectId/time
router.get('/:projectId/time', async (req: Request, res: Response) => {
  try {
    const { taskId, userId, startDate, endDate } = req.query;

    const timeEntries = await projectsService.listTimeEntries(req.params.projectId, {
      taskId: taskId as string,
      userId: userId as string,
      startDate: startDate as string,
      endDate: endDate as string,
    });

    res.json({ success: true, count: timeEntries.length, timeEntries });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// RISK MANAGEMENT ENDPOINTS
// ============================================================================

// POST /api/projects/:projectId/risks
router.post('/:projectId/risks', async (req: Request, res: Response) => {
  try {
    const { title, description, level, probability, impact, mitigation, owner } = req.body;

    if (!title || !description || !level || probability === undefined || impact === undefined) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: title, description, level, probability, impact',
      });
    }

    const risk = await projectsService.createRisk({
      projectId: req.params.projectId,
      title,
      description,
      level,
      probability,
      impact,
      mitigation,
      owner,
    });

    res.status(201).json({ success: true, risk });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/projects/:projectId/risks
router.get('/:projectId/risks', async (req: Request, res: Response) => {
  try {
    const { status } = req.query;
    const risks = await projectsService.listRisks(req.params.projectId, status as any);
    res.json({ success: true, count: risks.length, risks });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/projects/risks/:riskId
router.patch('/risks/:riskId', async (req: Request, res: Response) => {
  try {
    const risk = await projectsService.updateRisk(req.params.riskId, req.body);
    res.json({ success: true, risk });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// DEPENDENCY ENDPOINTS
// ============================================================================

// POST /api/projects/:projectId/dependencies
router.post('/:projectId/dependencies', async (req: Request, res: Response) => {
  try {
    const { fromTaskId, toTaskId, type, lag } = req.body;

    if (!fromTaskId || !toTaskId || !type) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: fromTaskId, toTaskId, type',
      });
    }

    const dependency = await projectsService.createDependency({
      projectId: req.params.projectId,
      fromTaskId,
      toTaskId,
      type,
      lag,
    });

    res.status(201).json({ success: true, dependency });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/projects/:projectId/dependencies
router.get('/:projectId/dependencies', async (req: Request, res: Response) => {
  try {
    const dependencies = await projectsService.listDependencies(req.params.projectId);
    res.json({ success: true, count: dependencies.length, dependencies });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// HEALTH CHECK
// ============================================================================

// GET /api/projects/system/health
router.get('/system/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    module: 'projects',
    status: 'healthy',
    timestamp: new Date().toISOString(),
  });
});

export default router;
