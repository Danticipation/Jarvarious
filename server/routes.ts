import type { Express } from 'express';
import airtableRouter from './modules/airtable/airtableRouter.js';
import { db } from './db.js';
import { callLogs, knowledgeItems, metrics as metricsTable, users } from '../shared/schema.js';
import { desc, eq, count, sql } from 'drizzle-orm';
import { validate } from './middleware/validationMiddleware.js';
import { systemModeSchema, systemEventSchema, contentCreationSchema, pipelineStartSchema } from './schemas/commonSchemas.js';
import { handleDatabaseError, withRetry } from './utils/dbErrorHandler.js';
import fieldServiceRouter from './modules/field-service/routes.js';
import twoFactorRouter from './modules/auth/twoFactorRoutes.js';
import legalRouter from './modules/legal/routes.js';
import analyticsRouter from './routes/analytics.js';
// Temporarily disabled TradeFlo to focus on LegalFlow
// import tradeFloRouter from './routes/tradeflo/index.js';

const logger = {
  info: console.log,
  error: console.error,
};

let systemMode = 'live';

export async function registerRoutes(app: Express, io?: any): Promise<void> {
  // Airtable routes
  app.use('/api/airtable', airtableRouter);

  // TradeFlow (Field Service) module - PRODUCTION READY
  try {
    app.use('/api/field-service', fieldServiceRouter);
    logger.info('✅ TradeFlow module registered at /api/field-service');
  } catch (error) {
    logger.error('❌ Failed to initialize TradeFlow module:', error);
  }

  // Two-Factor Authentication (2FA/MFA) - ENTERPRISE SECURITY
  try {
    app.use('/api/auth/2fa', twoFactorRouter);
    logger.info('✅ 2FA/MFA authentication registered at /api/auth/2fa');
  } catch (error) {
    logger.error('❌ Failed to initialize 2FA module:', error);
  }

  // LegalFlo - Legal Practice Management with Client Portal
  try {
    app.use('/api/legal', legalRouter);
    logger.info('✅ LegalFlo module registered at /api/legal (includes client portal)');
  } catch (error) {
    logger.error('❌ Failed to initialize LegalFlo module:', error);
  }

  // Analytics - Business Intelligence & Reporting
  try {
    app.use('/api/analytics', analyticsRouter);
    logger.info('✅ Analytics module registered at /api/analytics');
  } catch (error) {
    logger.error('❌ Failed to initialize Analytics module:', error);
  }

  // TradeFlo - AI-Native Field Service Management Platform (temporarily disabled)
  // Focus on LegalFlow platform first
  /* try {
    app.use('/api/tradeflo', tradeFloRouter);
    logger.info('✅ TradeFlo module registered at /api/tradeflo');
  } catch (error) {
    logger.error('❌ Failed to initialize TradeFlo module:', error);
  } */

  // System mode endpoints
  app.get('/api/system-mode', (req, res) => {
    res.json({
      success: true,
      systemMode,
      timestamp: new Date().toISOString(),
    });
  });

  app.post('/api/system-mode', validate(systemModeSchema, 'body'), (req, res) => {
    const { mode } = req.body;
    systemMode = mode;
    res.json({ success: true, systemMode });
  });

  // Dashboard metrics
  app.get('/api/dashboard-metrics', async (req, res) => {
    try {
      // Aggregate metrics from database with retry for transient failures
      const metricsData = await withRetry(async () => {
        const [{ value: totalCalls }] = await db.select({ value: count() }).from(callLogs);
        const [{ value: activeCalls }] = await db.select({ value: count() }).from(callLogs).where(eq(callLogs.status, 'active'));
        const [{ value: completedCalls }] = await db.select({ value: count() }).from(callLogs).where(eq(callLogs.status, 'completed'));
        const [{ value: failedCalls }] = await db.select({ value: count() }).from(callLogs).where(eq(callLogs.status, 'failed'));

        // Get latest metrics summary
        const latestMetrics = await db
          .select()
          .from(metricsTable)
          .orderBy(desc(metricsTable.date))
          .limit(1);

        const metrics = latestMetrics[0] || {
          callsToday: 0,
          conversions: 0,
          newLeads: 0,
          failedCalls: 0,
        };

        return {
          calls: {
            total: totalCalls,
            active: activeCalls,
            completed: completedCalls,
            failed: failedCalls,
          },
          metrics,
        };
      }, 3, 1000, 'dashboard-metrics');

      res.json({
        success: true,
        data: metricsData,
        mode: systemMode,
      });
    } catch (error) {
      handleDatabaseError(error, res, 'dashboard-metrics');
    }
  });

  // Live activity
  app.get('/api/live-activity', async (req, res) => {
    try {
      // Get recent calls (last 24 hours)
      const oneDayAgo = new Date();
      oneDayAgo.setDate(oneDayAgo.getDate() - 1);

      const recentCalls = await db
        .select({
          id: callLogs.id,
          callId: callLogs.callId,
          timestamp: callLogs.timestamp,
          botName: callLogs.botName,
          clientName: callLogs.clientName,
          status: callLogs.status,
          sentiment: callLogs.sentiment,
          duration: callLogs.duration,
        })
        .from(callLogs)
        .where(sql`${callLogs.timestamp} >= ${oneDayAgo}`)
        .orderBy(desc(callLogs.timestamp))
        .limit(20);

      // Get active users count
      const [{ value: activeUsersCount }] = await db
        .select({ value: count() })
        .from(users)
        .where(eq(users.isActive, true));

      res.json({
        success: true,
        data: {
          recentActivity: recentCalls,
          activeUsers: activeUsersCount,
          lastUpdate: new Date().toISOString(),
        },
        mode: systemMode,
      });
    } catch (error) {
      logger.error('Error fetching live activity:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch live activity',
      });
    }
  });

  // System health
  app.get('/api/system-health', (req, res) => {
    res.json({
      success: true,
      message: 'System health status operational',
    });
  });

  // Automation performance
  app.get('/api/automation-performance', async (req, res) => {
    try {
      // Get automation performance metrics from database
      const latestMetrics = await db
        .select()
        .from(metricsTable)
        .orderBy(desc(metricsTable.date))
        .limit(7); // Last 7 days

      const performanceData = latestMetrics.map(m => ({
        date: m.date,
        callsToday: m.callsToday,
        conversions: m.conversions,
        newLeads: m.newLeads,
        failedCalls: m.failedCalls,
        successRate: m.callsToday > 0
          ? Math.round(((m.callsToday - m.failedCalls) / m.callsToday) * 100)
          : 0,
      }));

      res.json({
        success: true,
        data: {
          performanceTrend: performanceData,
          summary: {
            avgSuccessRate: performanceData.length > 0
              ? Math.round(performanceData.reduce((sum, d) => sum + d.successRate, 0) / performanceData.length)
              : 0,
            totalLeads: performanceData.reduce((sum, d) => sum + (d.newLeads || 0), 0),
            totalConversions: performanceData.reduce((sum, d) => sum + (d.conversions || 0), 0),
          },
        },
        mode: systemMode,
      });
    } catch (error) {
      logger.error('Error fetching automation performance:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch automation performance',
      });
    }
  });

  // Knowledge stats
  app.get('/api/knowledge/stats', async (req, res) => {
    try {
      const stats = await withRetry(async () => {
        const [{ value: totalDocuments }] = await db
          .select({ value: count() })
          .from(knowledgeItems)
          .where(eq(knowledgeItems.isActive, true));

        const [latestDoc] = await db
          .select({ updatedAt: knowledgeItems.updatedAt })
          .from(knowledgeItems)
          .orderBy(desc(knowledgeItems.updatedAt))
          .limit(1);

        return {
          totalDocuments,
          lastUpdated: latestDoc?.updatedAt?.toISOString() || new Date().toISOString(),
        };
      }, 3, 1000, 'knowledge-stats');

      res.json({
        success: true,
        data: stats,
      });
    } catch (error) {
      handleDatabaseError(error, res, 'knowledge-stats');
    }
  });

  // Knowledge documents
  app.get('/api/knowledge/documents', async (req, res) => {
    try {
      const documents = await db
        .select()
        .from(knowledgeItems)
        .where(eq(knowledgeItems.isActive, true))
        .orderBy(desc(knowledgeItems.createdAt))
        .limit(100);

      res.json({
        success: true,
        data: documents,
      });
    } catch (error) {
      logger.error('Error fetching knowledge documents:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch knowledge documents',
      });
    }
  });

  // Voice endpoints (simplified)
  app.get('/api/voice/personas', (req, res) => {
    res.json({ success: true, data: [] });
  });

  app.post('/api/voice/generate', (req, res) => {
    res.json({ success: false, error: 'Voice generation not configured' });
  });

  app.post('/api/voice/test', (req, res) => {
    res.json({ success: false, message: 'Voice service not configured' });
  });

  // Calls endpoints
  app.get('/api/calls/active', async (req, res) => {
    try {
      const activeCalls = await db
        .select()
        .from(callLogs)
        .where(eq(callLogs.status, 'active'))
        .orderBy(desc(callLogs.createdAt))
        .limit(50);

      res.json({
        success: true,
        data: activeCalls
      });
    } catch (error) {
      logger.error('Error fetching active calls:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch active calls',
      });
    }
  });

  app.get('/api/calls/metrics', async (req, res) => {
    try {
      const [{ value: totalCalls }] = await db
        .select({ value: count() })
        .from(callLogs);

      const [{ value: completedCalls }] = await db
        .select({ value: count() })
        .from(callLogs)
        .where(eq(callLogs.status, 'completed'));

      // Calculate average duration (assuming duration is stored as "Xm Ys" format)
      const durations = await db
        .select({ duration: callLogs.duration })
        .from(callLogs)
        .where(eq(callLogs.status, 'completed'));

      let avgDuration = '0m 0s';
      if (durations.length > 0) {
        // Simple average calculation - in production you'd want more sophisticated parsing
        avgDuration = '0m 0s'; // Placeholder - actual calculation would parse the duration strings
      }

      res.json({
        success: true,
        data: {
          totalCalls,
          completedCalls,
          avgDuration,
        },
      });
    } catch (error) {
      logger.error('Error fetching call metrics:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch call metrics',
      });
    }
  });

  // Audit endpoints
  app.get('/api/audit/log', async (req, res) => {
    try {
      // Audit logs would come from call_logs table
      const auditEntries = await db
        .select({
          id: callLogs.id,
          callId: callLogs.callId,
          timestamp: callLogs.timestamp,
          botName: callLogs.botName,
          clientName: callLogs.clientName,
          phoneNumber: callLogs.phoneNumber,
          intent: callLogs.intent,
          status: callLogs.status,
        })
        .from(callLogs)
        .orderBy(desc(callLogs.timestamp))
        .limit(100);

      res.json({
        success: true,
        data: auditEntries,
      });
    } catch (error) {
      logger.error('Error fetching audit log:', error);
      res.status(500).json({
        success: false,
        error: 'Failed to fetch audit log',
      });
    }
  });

  app.get('/api/audit/health', (req, res) => {
    res.status(200).send('OK');
  });

  // Memory activity
  app.get('/api/memory/activity', (req, res) => {
    res.json({ success: true, data: [] });
  });

  // System log event endpoint (for CommandCenter logging)
  app.post('/api/system/log-event', validate(systemEventSchema, 'body'), (req, res) => {
    const { module, trigger } = req.body;
    logger.info(`System event logged - Module: ${module}, Trigger: ${trigger}`);
    res.json({
      success: true,
      message: 'Event logged successfully',
      timestamp: new Date().toISOString(),
    });
  });

  // Content creation endpoint
  app.post('/api/content/create', (req, res) => {
    logger.info('Content creation triggered');
    res.json({
      success: true,
      message: 'Content creation process initiated',
      timestamp: new Date().toISOString(),
      data: {
        contentId: `content_${Date.now()}`,
        status: 'processing',
      },
    });
  });

  // Pipeline endpoints (simplified)
  app.post('/api/pipeline/start', (req, res) => {
    res.json({
      success: true,
      message: 'Pipeline started (demo mode)',
      total_records: 0,
      active_calls: 0,
      activeCalls: [],
    });
  });

  app.post('/api/stop-pipeline-calls', (req, res) => {
    res.json({
      success: true,
      message: 'Pipeline stopped (demo mode)',
      stopped_calls: 0,
    });
  });

  logger.info('✅ Command Center routes registered successfully');
}
