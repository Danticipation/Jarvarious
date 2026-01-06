/**
 * LegalFlow - Health Check & Metrics Endpoints
 *
 * Production monitoring endpoints for:
 * - Liveness probes (is server running?)
 * - Readiness probes (is server ready to accept traffic?)
 * - Health checks (are dependencies healthy?)
 * - Metrics (performance and usage statistics)
 *
 * These endpoints should NOT require authentication
 */

import { Router, Request, Response } from 'express';
import { db } from '../db';
import { config } from '../lib/config';
import { openai } from '../lib/openai';

const router = Router();

// ============================================================================
// TYPES
// ============================================================================

interface HealthStatus {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: string;
  uptime: number;
  version: string;
  checks: HealthCheck[];
}

interface HealthCheck {
  name: string;
  status: 'pass' | 'warn' | 'fail';
  duration: number;
  message?: string;
  details?: any;
}

interface Metrics {
  timestamp: string;
  uptime: number;
  memory: {
    used: number;
    total: number;
    percentage: number;
  };
  cpu: {
    user: number;
    system: number;
  };
  process: {
    pid: number;
    nodeVersion: string;
    platform: string;
  };
  requests?: {
    total: number;
    perMinute: number;
    averageResponseTime: number;
  };
}

// ============================================================================
// METRICS TRACKING
// ============================================================================

const metrics = {
  startTime: Date.now(),
  requestCount: 0,
  responseTimes: [] as number[],
};

/**
 * Middleware to track request metrics
 */
export function trackMetrics(req: Request, res: Response, next: Function) {
  const start = Date.now();

  metrics.requestCount++;

  res.on('finish', () => {
    const duration = Date.now() - start;
    metrics.responseTimes.push(duration);

    // Keep only last 1000 response times
    if (metrics.responseTimes.length > 1000) {
      metrics.responseTimes.shift();
    }
  });

  next();
}

// ============================================================================
// HEALTH CHECK FUNCTIONS
// ============================================================================

/**
 * Check database connectivity
 */
async function checkDatabase(): Promise<HealthCheck> {
  const start = Date.now();
  try {
    if (!db) {
      return {
        name: 'database',
        status: 'fail',
        duration: Date.now() - start,
        message: 'Database not initialized',
      };
    }

    // Simple query to check connection
    await db.execute('SELECT 1');

    return {
      name: 'database',
      status: 'pass',
      duration: Date.now() - start,
      message: 'Database connection healthy',
    };
  } catch (error) {
    return {
      name: 'database',
      status: 'fail',
      duration: Date.now() - start,
      message: `Database error: ${(error as Error).message}`,
    };
  }
}

/**
 * Check AI service availability
 */
async function checkAI(): Promise<HealthCheck> {
  const start = Date.now();

  if (!config.features.aiFeatures) {
    return {
      name: 'ai',
      status: 'pass',
      duration: Date.now() - start,
      message: 'AI features disabled',
    };
  }

  if (!openai.isConfigured()) {
    return {
      name: 'ai',
      status: 'warn',
      duration: Date.now() - start,
      message: 'AI API key not configured',
    };
  }

  try {
    // Check rate limit status
    const rateLimit = openai.getRateLimitStatus();

    return {
      name: 'ai',
      status: rateLimit.remaining > 10 ? 'pass' : 'warn',
      duration: Date.now() - start,
      message: `OpenAI configured (${rateLimit.remaining} requests remaining)`,
      details: {
        provider: config.ai.provider,
        model: config.ai.model,
        rateLimitRemaining: rateLimit.remaining,
      },
    };
  } catch (error) {
    return {
      name: 'ai',
      status: 'warn',
      duration: Date.now() - start,
      message: `AI service check failed: ${(error as Error).message}`,
    };
  }
}

/**
 * Check memory usage
 */
function checkMemory(): HealthCheck {
  const start = Date.now();
  const usage = process.memoryUsage();
  const totalMemory = usage.heapTotal;
  const usedMemory = usage.heapUsed;
  const percentage = (usedMemory / totalMemory) * 100;

  let status: 'pass' | 'warn' | 'fail' = 'pass';
  let message = 'Memory usage normal';

  if (percentage > 90) {
    status = 'fail';
    message = 'Critical: Memory usage above 90%';
  } else if (percentage > 80) {
    status = 'warn';
    message = 'Warning: Memory usage above 80%';
  }

  return {
    name: 'memory',
    status,
    duration: Date.now() - start,
    message,
    details: {
      used: Math.round(usedMemory / 1024 / 1024),
      total: Math.round(totalMemory / 1024 / 1024),
      percentage: Math.round(percentage),
    },
  };
}

/**
 * Check disk space (if available)
 */
function checkDiskSpace(): HealthCheck {
  const start = Date.now();

  // Note: Disk space checking requires native modules or OS-specific commands
  // For now, we'll return a basic check
  return {
    name: 'disk',
    status: 'pass',
    duration: Date.now() - start,
    message: 'Disk space check not implemented',
  };
}

// ============================================================================
// ENDPOINTS
// ============================================================================

/**
 * GET /health - Simple health check (for load balancers)
 */
router.get('/', async (req: Request, res: Response) => {
  res.status(200).json({
    status: 'healthy',
    timestamp: new Date().toISOString(),
  });
});

/**
 * GET /health/live - Liveness probe
 * Returns 200 if server is running
 */
router.get('/live', (req: Request, res: Response) => {
  res.status(200).json({
    status: 'alive',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

/**
 * GET /health/ready - Readiness probe
 * Returns 200 if server is ready to accept traffic
 */
router.get('/ready', async (req: Request, res: Response) => {
  try {
    // Check critical dependencies
    const dbCheck = await checkDatabase();

    const ready = dbCheck.status === 'pass';

    res.status(ready ? 200 : 503).json({
      status: ready ? 'ready' : 'not_ready',
      timestamp: new Date().toISOString(),
      checks: [dbCheck],
    });
  } catch (error) {
    res.status(503).json({
      status: 'not_ready',
      timestamp: new Date().toISOString(),
      error: (error as Error).message,
    });
  }
});

/**
 * GET /health/detailed - Detailed health check with all dependencies
 */
router.get('/detailed', async (req: Request, res: Response) => {
  try {
    const checks: HealthCheck[] = [];

    // Run all health checks in parallel
    const [dbCheck, aiCheck] = await Promise.all([
      checkDatabase(),
      checkAI(),
    ]);

    checks.push(dbCheck);
    checks.push(aiCheck);
    checks.push(checkMemory());
    checks.push(checkDiskSpace());

    // Determine overall status
    const hasFailed = checks.some(c => c.status === 'fail');
    const hasWarning = checks.some(c => c.status === 'warn');

    let overallStatus: 'healthy' | 'degraded' | 'unhealthy' = 'healthy';
    if (hasFailed) {
      overallStatus = 'unhealthy';
    } else if (hasWarning) {
      overallStatus = 'degraded';
    }

    const response: HealthStatus = {
      status: overallStatus,
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      version: process.env.npm_package_version || '1.0.0',
      checks,
    };

    const statusCode = overallStatus === 'unhealthy' ? 503 : 200;
    res.status(statusCode).json(response);
  } catch (error) {
    res.status(500).json({
      status: 'unhealthy',
      timestamp: new Date().toISOString(),
      error: (error as Error).message,
    });
  }
});

/**
 * GET /health/metrics - Application metrics
 */
router.get('/metrics', (req: Request, res: Response) => {
  const memUsage = process.memoryUsage();
  const cpuUsage = process.cpuUsage();

  const uptime = Date.now() - metrics.startTime;
  const avgResponseTime = metrics.responseTimes.length > 0
    ? metrics.responseTimes.reduce((a, b) => a + b, 0) / metrics.responseTimes.length
    : 0;

  const metricsData: Metrics = {
    timestamp: new Date().toISOString(),
    uptime: Math.floor(uptime / 1000), // seconds
    memory: {
      used: Math.round(memUsage.heapUsed / 1024 / 1024), // MB
      total: Math.round(memUsage.heapTotal / 1024 / 1024), // MB
      percentage: Math.round((memUsage.heapUsed / memUsage.heapTotal) * 100),
    },
    cpu: {
      user: Math.round(cpuUsage.user / 1000), // microseconds to milliseconds
      system: Math.round(cpuUsage.system / 1000),
    },
    process: {
      pid: process.pid,
      nodeVersion: process.version,
      platform: process.platform,
    },
    requests: {
      total: metrics.requestCount,
      perMinute: Math.round((metrics.requestCount / uptime) * 60 * 1000),
      averageResponseTime: Math.round(avgResponseTime),
    },
  };

  res.status(200).json(metricsData);
});

/**
 * GET /health/config - Configuration status (safe - no secrets)
 */
router.get('/config', (req: Request, res: Response) => {
  res.status(200).json({
    environment: config.env,
    features: config.features,
    integrations: {
      ai: config.ai.enabled ? config.ai.provider : 'disabled',
      email: config.email.enabled ? config.email.provider : 'disabled',
      sms: config.sms.enabled ? config.sms.provider : 'disabled',
      storage: config.storage.provider,
      stripe: config.payments.stripe.enabled,
      docusign: config.integrations.docusign.enabled,
      quickbooks: config.integrations.quickbooks.enabled,
    },
    security: {
      rateLimitWindow: config.security.rateLimitWindow,
      rateLimitMax: config.security.rateLimitMax,
      helmet: config.security.enableHelmet,
    },
  });
});

// ============================================================================
// EXPORTS
// ============================================================================

export default router;
export { trackMetrics };
