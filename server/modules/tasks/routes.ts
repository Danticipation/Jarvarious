import { Router, Request, Response } from 'express';
import taskService from './taskService.js';

const router = Router();

// ============================================================================
// TASK ENDPOINTS
// ============================================================================

/**
 * POST /api/tasks
 * Create a new task
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const task = req.body;

    if (!task.title || !task.taskType || !task.status || !task.priority) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: title, taskType, status, priority'
      });
    }

    const result = await taskService.createTask(task);

    if (result.success) {
      res.status(201).json({
        success: true,
        taskId: result.taskId,
        message: 'Task created successfully'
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
      error: error instanceof Error ? error.message : 'Failed to create task'
    });
  }
});

/**
 * GET /api/tasks/:taskId
 * Get task by ID
 */
router.get('/:taskId', async (req: Request, res: Response) => {
  try {
    const { taskId } = req.params;
    const task = await taskService.getTask(taskId);

    if (task) {
      res.json({
        success: true,
        task
      });
    } else {
      res.status(404).json({
        success: false,
        error: 'Task not found'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch task'
    });
  }
});

/**
 * GET /api/tasks
 * List tasks with optional filters
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const filters: any = {};

    if (req.query.status) {
      filters.status = req.query.status as string;
    }
    if (req.query.priority) {
      filters.priority = req.query.priority as string;
    }
    if (req.query.taskType) {
      filters.taskType = req.query.taskType as string;
    }
    if (req.query.assignedTo) {
      filters.assignedTo = req.query.assignedTo as string;
    }
    if (req.query.dueBefore) {
      filters.dueBefore = req.query.dueBefore as string;
    }
    if (req.query.dueAfter) {
      filters.dueAfter = req.query.dueAfter as string;
    }
    if (req.query.tags) {
      filters.tags = (req.query.tags as string).split(',');
    }
    if (req.query.limit) {
      filters.limit = parseInt(req.query.limit as string);
    }

    const tasks = await taskService.listTasks(filters);

    res.json({
      success: true,
      count: tasks.length,
      tasks
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to list tasks'
    });
  }
});

/**
 * PATCH /api/tasks/:taskId
 * Update task
 */
router.patch('/:taskId', async (req: Request, res: Response) => {
  try {
    const { taskId } = req.params;
    const updates = req.body;

    const result = await taskService.updateTask(taskId, updates);

    if (result.success) {
      res.json({
        success: true,
        message: 'Task updated successfully'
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
      error: error instanceof Error ? error.message : 'Failed to update task'
    });
  }
});

/**
 * DELETE /api/tasks/:taskId
 * Delete task
 */
router.delete('/:taskId', async (req: Request, res: Response) => {
  try {
    const { taskId } = req.params;
    const result = await taskService.deleteTask(taskId);

    if (result.success) {
      res.json({
        success: true,
        message: 'Task deleted successfully'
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
      error: error instanceof Error ? error.message : 'Failed to delete task'
    });
  }
});

/**
 * POST /api/tasks/bulk
 * Bulk create tasks
 */
router.post('/bulk', async (req: Request, res: Response) => {
  try {
    const { tasks } = req.body;

    if (!Array.isArray(tasks) || tasks.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'tasks must be a non-empty array'
      });
    }

    const result = await taskService.bulkCreateTasks(tasks);

    if (result.success) {
      res.status(201).json({
        success: true,
        count: result.count,
        message: 'Tasks created successfully'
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
      error: error instanceof Error ? error.message : 'Failed to bulk create tasks'
    });
  }
});

// ============================================================================
// TASK STATISTICS ENDPOINTS
// ============================================================================

/**
 * GET /api/tasks/stats/overview
 * Get task statistics
 */
router.get('/stats/overview', async (req: Request, res: Response) => {
  try {
    const filters: any = {};

    if (req.query.assignedTo) {
      filters.assignedTo = req.query.assignedTo as string;
    }
    if (req.query.startDate) {
      filters.startDate = req.query.startDate as string;
    }
    if (req.query.endDate) {
      filters.endDate = req.query.endDate as string;
    }

    const stats = await taskService.getStatistics(filters);

    res.json({
      success: true,
      stats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch statistics'
    });
  }
});

// ============================================================================
// TASK COMMENT ENDPOINTS
// ============================================================================

/**
 * POST /api/tasks/:taskId/comments
 * Add comment to task
 */
router.post('/:taskId/comments', async (req: Request, res: Response) => {
  try {
    const { taskId } = req.params;
    const { userId, comment } = req.body;

    if (!userId || !comment) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: userId, comment'
      });
    }

    const result = await taskService.addComment(taskId, userId, comment);

    if (result.success) {
      res.status(201).json({
        success: true,
        commentId: result.commentId,
        message: 'Comment added successfully'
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
      error: error instanceof Error ? error.message : 'Failed to add comment'
    });
  }
});

/**
 * GET /api/tasks/:taskId/comments
 * Get task comments
 */
router.get('/:taskId/comments', async (req: Request, res: Response) => {
  try {
    const { taskId } = req.params;
    const comments = await taskService.getComments(taskId);

    res.json({
      success: true,
      count: comments.length,
      comments
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch comments'
    });
  }
});

// ============================================================================
// UTILITY ENDPOINTS
// ============================================================================

/**
 * POST /api/tasks/clear-cache
 * Clear tasks cache
 */
router.post('/clear-cache', (req: Request, res: Response) => {
  try {
    taskService.clearCache();
    res.json({
      success: true,
      message: 'Tasks cache cleared successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to clear cache'
    });
  }
});

/**
 * GET /api/tasks/health
 * Health check endpoint
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'Tasks module operational',
    timestamp: new Date().toISOString(),
    services: {
      taskManagement: 'available',
      comments: 'available',
      statistics: 'available'
    }
  });
});

export default router;
