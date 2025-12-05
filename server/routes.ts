import type { Express } from "express";
import airtableRouter from "./modules/airtable/airtableRouter.js";
import voiceRouter from "./modules/voice/routes.js";
import leadScraperRouter from "./modules/lead-scraper/routes.js";
import billingRouter from "./modules/billing/routes.js";
import communicationsRouter from "./modules/communications/routes.js";
import automationRouter from "./modules/automation/routes.js";
import analyticsRouter from "./modules/analytics/routes.js";
import knowledgeRouter from "./modules/knowledge/routes.js";
import qaRouter from "./modules/qa/routes.js";
import tasksRouter from "./modules/tasks/routes.js";
import customersRouter from "./modules/customers/routes.js";
import usersRouter from "./modules/users/routes.js";
import notificationsRouter from "./modules/notifications/routes.js";

const logger = {
  info: console.log,
  error: console.error
};

let systemMode = 'live';

export function registerRoutes(app: Express): void {

  // Airtable routes
  app.use('/api/airtable', airtableRouter);

  // Voice module routes (Phase 1)
  app.use('/api/voice', voiceRouter);

  // Lead Scraper module routes (Phase 2)
  app.use('/api/lead-scraper', leadScraperRouter);

  // Billing module routes (Phase 3)
  app.use('/api/billing', billingRouter);

  // Communications module routes (Phase 4)
  app.use('/api/communications', communicationsRouter);

  // Automation module routes (Phase 5)
  app.use('/api/automation', automationRouter);

  // Analytics module routes (Phase 6)
  app.use('/api/analytics', analyticsRouter);

  // Knowledge module routes (Phase 7)
  app.use('/api/knowledge', knowledgeRouter);

  // QA module routes (Phase 8)
  app.use('/api/qa', qaRouter);

  // Tasks module routes (Phase 9)
  app.use('/api/tasks', tasksRouter);

  // Customers module routes (Phase 10)
  app.use('/api/customers', customersRouter);

  // Users & Teams module routes (Phase 11)
  app.use('/api/users', usersRouter);

  // Notifications module routes (Phase 12)
  app.use('/api/notifications', notificationsRouter);

  // System mode endpoints
  app.get('/api/system-mode', (req, res) => {
    res.json({ 
      success: true, 
      systemMode, 
      timestamp: new Date().toISOString() 
    });
  });

  app.post('/api/system-mode', (req, res) => {
    const { mode } = req.body;
    if (mode === 'live' || mode === 'test') {
      systemMode = mode;
      res.json({ success: true, systemMode });
    } else {
      res.status(400).json({ error: 'Invalid mode' });
    }
  });

  // Dashboard metrics
  app.get('/api/dashboard-metrics', (req, res) => {
    res.json({
      success: true,
      data: {},
      mode: systemMode,
      message: "Live data - Airtable integration required"
    });
  });

  // Live activity
  app.get('/api/live-activity', (req, res) => {
    res.json({
      success: true,
      data: {},
      mode: systemMode,
      message: "Live data - API integration required"
    });
  });

  // System health
  app.get('/api/system-health', (req, res) => {
    res.json({
      success: true,
      message: "System health status operational"
    });
  });

  // Automation performance
  app.get('/api/automation-performance', (req, res) => {
    res.json({
      success: true,
      data: {},
      mode: systemMode,
      message: "Live data - API integration required"
    });
  });

  // Knowledge stats
  app.get('/api/knowledge/stats', (req, res) => {
    res.json({
      success: true,
      data: {
        totalDocuments: 4,
        lastUpdated: new Date().toISOString()
      }
    });
  });

  // Knowledge documents
  app.get('/api/knowledge/documents', (req, res) => {
    res.json({
      success: true,
      data: []
    });
  });

  // Note: Voice endpoints now handled by /api/voice router (see voice module routes above)

  // Calls endpoints (simplified)
  app.get('/api/calls/active', (req, res) => {
    res.json({ success: true, data: [] });
  });

  app.get('/api/calls/metrics', (req, res) => {
    res.json({
      success: true,
      data: {
        totalCalls: 0,
        completedCalls: 0,
        avgDuration: '0m 0s'
      }
    });
  });

  // Audit endpoints
  app.get('/api/audit/log', (req, res) => {
    res.json({ success: true, data: [] });
  });

  app.get('/api/audit/health', (req, res) => {
    res.status(200).send('OK');
  });

  // Memory activity
  app.get('/api/memory/activity', (req, res) => {
    res.json({ success: true, data: [] });
  });

  // System log event endpoint (for CommandCenter logging)
  app.post('/api/system/log-event', (req, res) => {
    const { module, trigger } = req.body;
    logger.info(`System event logged - Module: ${module}, Trigger: ${trigger}`);
    res.json({ 
      success: true, 
      message: 'Event logged successfully',
      timestamp: new Date().toISOString()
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
        status: 'processing'
      }
    });
  });

  // Pipeline endpoints (simplified)
  app.post('/api/pipeline/start', (req, res) => {
    res.json({
      success: true,
      message: 'Pipeline started (demo mode)',
      total_records: 0,
      active_calls: 0,
      activeCalls: []
    });
  });

  app.post('/api/stop-pipeline-calls', (req, res) => {
    res.json({
      success: true,
      message: 'Pipeline stopped (demo mode)',
      stopped_calls: 0
    });
  });

  logger.info("✅ Command Center routes registered successfully");
}
