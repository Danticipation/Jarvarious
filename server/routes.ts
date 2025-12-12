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
import systemAdminRouter from "./modules/system-admin/routes.js";
import calendarRouter from "./modules/calendar/routes.js";
import integrationsRouter from "./modules/integrations/routes.js";
import reportingRouter from "./modules/reporting/routes.js";
import workflowsRouter from "./modules/workflows/routes.js";
import settingsRouter from "./modules/settings/routes.js";
import aiRouter from "./modules/ai/routes.js";
import filesRouter from "./modules/files/routes.js";
import searchRouter from "./modules/search/routes.js";
import tagsRouter from "./modules/tags/routes.js";
import templatesRouter from "./modules/templates/routes.js";
import webhooksRouter from "./modules/webhooks/routes.js";
import auditRouter from "./modules/audit/routes.js";
import gatewayRouter from "./modules/gateway/routes.js";
import monitoringRouter from "./modules/monitoring/routes.js";
import jobsRouter from "./modules/jobs/routes.js";
import cacheRouter from "./modules/cache/routes.js";
import exportRouter from "./modules/export/routes.js";
import tenancyRouter from "./modules/tenancy/routes.js";
import securityRouter from "./modules/security/routes.js";
import i18nRouter from "./modules/i18n/routes.js";
import { registerCommandCenterRoutes } from "./modules/command-center/commandCenterRoutes.js";
import collaborationRouter from "./modules/collaboration/routes.js";
import cmsRouter from "./modules/cms/routes.js";
import emailRouter from "./modules/email-campaigns/routes.js";
import socialMediaRouter from "./modules/social-media/routes.js";
import formsRouter from "./modules/forms/routes.js";
import paymentsRouter from "./modules/payments/routes.js";
import documentsRouter from "./modules/documents/routes.js";
import projectsRouter from "./modules/projects/routes.js";
import inventoryRouter from "./modules/inventory/routes.js";
import marketingRouter from "./modules/marketing/routes.js";
import supportRouter from "./modules/support/routes.js";
import hrRouter from "./modules/hr/routes.js";
import assetsRouter from "./modules/assets/routes.js";
import appointmentsRouter from "./modules/appointments/routes.js";
import complianceRouter from "./modules/compliance/routes.js";
import biRouter from "./modules/bi/routes.js";
import eventsRouter from "./modules/events/routes.js";
import supplyChainRouter from "./modules/supply-chain/routes.js";
import { registerRealSalesOrderRoutes } from "./modules/sales/realSalesOrderRoutes.js";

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

  // System Admin module routes (Phase 13)
  app.use('/api/system-admin', systemAdminRouter);

  // Calendar & Scheduling module routes (Phase 14)
  app.use('/api/calendar', calendarRouter);

  // Integrations module routes (Phase 15)
  app.use('/api/integrations', integrationsRouter);

  // Reporting & Dashboards module routes (Phase 16)
  app.use('/api/reporting', reportingRouter);
  // Files & Documents module routes (Phase 17)
  app.use('/api/files', filesRouter);
  // Workflows & Processes module routes (Phase 18)
  app.use('/api/workflows', workflowsRouter);
  // Settings & Configuration module routes (Phase 19)
  app.use('/api/settings', settingsRouter);
  // AI & Machine Learning module routes (Phase 20)
  app.use('/api/ai', aiRouter);
  // Search & Indexing module routes (Phase 21)
  app.use('/api/search', searchRouter);
  // Tags & Categories module routes (Phase 22)
  app.use('/api/tags', tagsRouter);

  // Templates module routes (Phase 23)
  app.use('/api/templates', templatesRouter);
  // System mode endpoints (legacy - kept for backward compatibility)
  // Webhooks & Events module routes (Phase 24)
  app.use('/api/webhooks', webhooksRouter);
  app.get('/api/system-mode', (req, res) => {
  // Audit & Compliance module routes (Phase 25)
  app.use('/api/audit', auditRouter);
    res.json({
  // API Gateway & Rate Limiting module routes (Phase 26)
  app.use('/api/gateway', gatewayRouter);
      success: true,
  // Monitoring & Observability module routes (Phase 27)
  app.use('/api/monitoring', monitoringRouter);
      systemMode,
  // Background Jobs & Task Queue module routes (Phase 28)
  app.use('/api/jobs', jobsRouter);
      timestamp: new Date().toISOString()
  // Caching & Session Management module routes (Phase 29)
  app.use('/api/cache', cacheRouter);
n  // Export & Import module routes (Phase 30)
n  // Multi-Tenancy & Organization Management module routes (Phase 31)
  app.use('/api/tenancy', tenancyRouter);
n  // Security & Access Control module routes (Phase 32)
  app.use('/api/security', securityRouter);
n  // Localization & Internationalization module routes (Phase 33)
n  // Real-time Collaboration & Presence module routes (Phase 34)
  app.use('/api/collaboration', collaborationRouter);
n  // Content Management System module routes (Phase 35)
  app.use('/api/cms', cmsRouter);
n  // Email Campaigns & Marketing Automation module routes (Phase 36)
  app.use('/api/email', emailRouter);
  app.use('/api/i18n', i18nRouter);
n  // Social Media Management module routes (Phase 37)
n  // Forms & Surveys module routes (Phase 38)
n  // Payment Processing module routes (Phase 39)
n  // Document Management module routes (Phase 41)
  app.use('/api/documents', documentsRouter);
  app.use('/api/payments', paymentsRouter);
  app.use('/api/forms', formsRouter);
  app.use('/api/social', socialMediaRouter);
n  // Project Management module routes (Phase 42)
n  // Inventory Management module routes (Phase 43)
n  // Marketing Campaigns module routes (Phase 44)
n  // Customer Support & Ticketing module routes (Phase 45)
n  // HR Management module routes (Phase 46)
n  // Asset Management module routes (Phase 47)
  app.use('/api/assets', assetsRouter);
  // Appointment/Booking System module routes (Phase 48)
  app.use('/api/appointments', appointmentsRouter);
  // Compliance & Regulatory Management module routes (Phase 49)
  app.use('/api/compliance', complianceRouter);
  // Business Intelligence & Data Warehouse module routes (Phase 50)
n  // Event Management module routes (Phase 51)
  app.use('/api/events', eventsRouter);
  // Supply Chain Management module routes (Phase 52)
  app.use('/api/supply-chain', supplyChainRouter);
  app.use('/api/bi', biRouter);
  app.use('/api/hr', hrRouter);
  app.use('/api/support', supportRouter);
  app.use('/api/marketing', marketingRouter);
  app.use('/api/inventory', inventoryRouter);
  app.use('/api/projects', projectsRouter);
  app.use('/api/export', exportRouter);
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

  // Legacy endpoints - now handled by /api/system-admin router (Phase 13)
  // Redirects maintained for backward compatibility
  app.get('/api/dashboard-metrics', (req, res) => {
    res.redirect(307, '/api/system-admin/dashboard-metrics');
  });

  app.get('/api/live-activity', (req, res) => {
    res.redirect(307, '/api/system-admin/live-activity');
  });

  app.get('/api/system-health', (req, res) => {
    res.redirect(307, '/api/system-admin/system-health');
  });

  app.get('/api/automation-performance', (req, res) => {
    res.redirect(307, '/api/system-admin/automation-performance');
  });

  app.get('/api/audit/log', (req, res) => {
    res.redirect(307, '/api/system-admin/audit/log');
  });

  app.post('/api/audit/log', (req, res) => {
    res.redirect(307, '/api/system-admin/audit/log');
  });

  app.get('/api/audit/health', (req, res) => {
    res.redirect(307, '/api/system-admin/audit/health');
  });

  app.get('/api/memory/activity', (req, res) => {
    res.redirect(307, '/api/system-admin/memory/activity');
  });

  app.post('/api/system/log-event', (req, res) => {
    res.redirect(307, '/api/system-admin/system/log-event');
  });

  // Function-based route registrations (legacy modules)
  registerCommandCenterRoutes(app);
  registerRealSalesOrderRoutes(app);

  logger.info("✅ Command Center routes registered successfully");
}
