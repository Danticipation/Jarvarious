import { Router, Request, Response } from 'express';
import { jobsService } from './jobsService.js';

const router = Router();

// ============================================================================
// Job Management Endpoints
// ============================================================================

/**
 * POST /api/jobs
 * Create a new job
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const { name, type, queueName, priority, data, maxAttempts, scheduledAt, createdBy } = req.body;

    if (!name || !type || !queueName || !data || !createdBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, type, queueName, data, createdBy',
      });
    }

    const job = await jobsService.createJob({
      name,
      type,
      queueName,
      priority,
      data,
      maxAttempts,
      scheduledAt,
      createdBy,
    });

    res.status(201).json({ success: true, job });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/jobs
 * List jobs with filters
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const { queueName, status, type, limit } = req.query;

    const jobs = await jobsService.listJobs({
      queueName: queueName as string,
      status: status as any,
      type: type as any,
      limit: limit ? parseInt(limit as string) : undefined,
    });

    res.json({ success: true, count: jobs.length, jobs });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/jobs/:jobId
 * Get job by ID
 */
router.get('/:jobId', async (req: Request, res: Response) => {
  try {
    const { jobId } = req.params;

    const job = await jobsService.getJob(jobId);
    if (!job) {
      return res.status(404).json({ success: false, error: 'Job not found' });
    }

    res.json({ success: true, job });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PATCH /api/jobs/:jobId
 * Update job status/progress
 */
router.patch('/:jobId', async (req: Request, res: Response) => {
  try {
    const { jobId } = req.params;
    const { status, progress, result, error } = req.body;

    const job = await jobsService.updateJob(jobId, {
      status,
      progress,
      result,
      error,
    });

    res.json({ success: true, job });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/jobs/:jobId/retry
 * Retry a failed job
 */
router.post('/:jobId/retry', async (req: Request, res: Response) => {
  try {
    const { jobId } = req.params;

    const job = await jobsService.retryJob(jobId);
    res.json({ success: true, job });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/jobs/:jobId/cancel
 * Cancel a job
 */
router.post('/:jobId/cancel', async (req: Request, res: Response) => {
  try {
    const { jobId } = req.params;

    const job = await jobsService.cancelJob(jobId);
    res.json({ success: true, job });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/jobs/:jobId
 * Delete a job
 */
router.delete('/:jobId', async (req: Request, res: Response) => {
  try {
    const { jobId } = req.params;

    await jobsService.deleteJob(jobId);
    res.json({ success: true, message: 'Job deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Queue Management Endpoints
// ============================================================================

/**
 * POST /api/jobs/queues
 * Create a new queue
 */
router.post('/queues', async (req: Request, res: Response) => {
  try {
    const { name, description, concurrency } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: name',
      });
    }

    const queue = await jobsService.createQueue({
      name,
      description,
      concurrency,
    });

    res.status(201).json({ success: true, queue });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/jobs/queues
 * List all queues
 */
router.get('/queues', async (req: Request, res: Response) => {
  try {
    const queues = await jobsService.listQueues();
    res.json({ success: true, count: queues.length, queues });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/jobs/queues/:queueName
 * Get queue by name
 */
router.get('/queues/:queueName', async (req: Request, res: Response) => {
  try {
    const { queueName } = req.params;

    const queue = await jobsService.getQueue(queueName);
    if (!queue) {
      return res.status(404).json({ success: false, error: 'Queue not found' });
    }

    res.json({ success: true, queue });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/jobs/queues/:queueName/pause
 * Pause a queue
 */
router.post('/queues/:queueName/pause', async (req: Request, res: Response) => {
  try {
    const { queueName } = req.params;

    const queue = await jobsService.pauseQueue(queueName);
    res.json({ success: true, queue });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/jobs/queues/:queueName/resume
 * Resume a queue
 */
router.post('/queues/:queueName/resume', async (req: Request, res: Response) => {
  try {
    const { queueName } = req.params;

    const queue = await jobsService.resumeQueue(queueName);
    res.json({ success: true, queue });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Recurring Jobs Endpoints
// ============================================================================

/**
 * POST /api/jobs/recurring
 * Create recurring job
 */
router.post('/recurring', async (req: Request, res: Response) => {
  try {
    const { name, type, queueName, schedule, data, timezone, createdBy } = req.body;

    if (!name || !type || !queueName || !schedule || !data || !createdBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, type, queueName, schedule, data, createdBy',
      });
    }

    const recurringJob = await jobsService.createRecurringJob({
      name,
      type,
      queueName,
      schedule,
      data,
      timezone,
      createdBy,
    });

    res.status(201).json({ success: true, recurringJob });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/jobs/recurring
 * List recurring jobs
 */
router.get('/recurring', async (req: Request, res: Response) => {
  try {
    const { isActive } = req.query;

    const recurringJobs = await jobsService.listRecurringJobs({
      isActive: isActive === 'true',
    });

    res.json({ success: true, count: recurringJobs.length, recurringJobs });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/jobs/recurring/:recurringJobId
 * Delete recurring job
 */
router.delete('/recurring/:recurringJobId', async (req: Request, res: Response) => {
  try {
    const { recurringJobId } = req.params;

    await jobsService.deleteRecurringJob(recurringJobId);
    res.json({ success: true, message: 'Recurring job deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Job Chains Endpoints
// ============================================================================

/**
 * POST /api/jobs/chains
 * Create job chain
 */
router.post('/chains', async (req: Request, res: Response) => {
  try {
    const { name, jobs, createdBy } = req.body;

    if (!name || !jobs || !Array.isArray(jobs) || !createdBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, jobs (array), createdBy',
      });
    }

    const chain = await jobsService.createJobChain({
      name,
      jobs,
      createdBy,
    });

    res.status(201).json({ success: true, chain });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/jobs/chains/:chainId
 * Get job chain
 */
router.get('/chains/:chainId', async (req: Request, res: Response) => {
  try {
    const { chainId } = req.params;

    const chain = await jobsService.getJobChain(chainId);
    if (!chain) {
      return res.status(404).json({ success: false, error: 'Job chain not found' });
    }

    res.json({ success: true, chain });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/jobs/chains/:chainId/execute
 * Execute job chain
 */
router.post('/chains/:chainId/execute', async (req: Request, res: Response) => {
  try {
    const { chainId } = req.params;

    const chain = await jobsService.executeJobChain(chainId);
    res.json({ success: true, chain });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Batch Jobs Endpoints
// ============================================================================

/**
 * POST /api/jobs/batch
 * Create batch job
 */
router.post('/batch', async (req: Request, res: Response) => {
  try {
    const { name, type, items, createdBy } = req.body;

    if (!name || !type || !items || !Array.isArray(items) || !createdBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, type, items (array), createdBy',
      });
    }

    const batchJob = await jobsService.createBatchJob({
      name,
      type,
      items,
      createdBy,
    });

    res.status(201).json({ success: true, batchJob });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PATCH /api/jobs/batch/:batchJobId
 * Update batch job progress
 */
router.patch('/batch/:batchJobId', async (req: Request, res: Response) => {
  try {
    const { batchJobId } = req.params;
    const { processedItems, failedItems, status } = req.body;

    const batchJob = await jobsService.updateBatchJob(batchJobId, {
      processedItems,
      failedItems,
      status,
    });

    res.json({ success: true, batchJob });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Dead Letter Queue Endpoints
// ============================================================================

/**
 * POST /api/jobs/dead-letter
 * Move job to dead letter queue
 */
router.post('/dead-letter', async (req: Request, res: Response) => {
  try {
    const { jobId, reason } = req.body;

    if (!jobId || !reason) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: jobId, reason',
      });
    }

    const dlq = await jobsService.moveToDeadLetter(jobId, reason);
    res.status(201).json({ success: true, dlq });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/jobs/dead-letter
 * List dead letter queue items
 */
router.get('/dead-letter', async (req: Request, res: Response) => {
  try {
    const { limit } = req.query;

    const items = await jobsService.listDeadLetterQueue(limit ? parseInt(limit as string) : 100);

    res.json({ success: true, count: items.length, items });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/jobs/dead-letter/:dlqId/reprocess
 * Reprocess job from dead letter queue
 */
router.post('/dead-letter/:dlqId/reprocess', async (req: Request, res: Response) => {
  try {
    const { dlqId } = req.params;

    const job = await jobsService.reprocessFromDeadLetter(dlqId);
    res.json({ success: true, job });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Utility Endpoints
// ============================================================================

/**
 * POST /api/jobs/clear-cache
 * Clear jobs cache
 */
router.post('/clear-cache', async (req: Request, res: Response) => {
  try {
    await jobsService.clearCache();
    res.json({ success: true, message: 'Cache cleared successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/jobs/health
 * Health check endpoint
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    module: 'jobs',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      jobManagement: 'available',
      queueManagement: 'available',
      recurringJobs: 'available',
      jobChains: 'available',
      batchJobs: 'available',
      deadLetterQueue: 'available',
    },
  });
});

export default router;
