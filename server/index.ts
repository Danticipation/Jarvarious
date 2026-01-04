import 'dotenv/config'; // Loads .env in dev – Render injects vars
import express from 'express';
import http from 'http';

import { setupVite, serveStatic, log } from './vite';

// Core routers
import airtableRouter from './modules/airtable/airtableRouter';
import { registerAirtableRoutes } from './modules/airtable/airtableRoutes';
import actionsRouter from './modules/actionsRouter';

// Module routers (alphabetical)
import aiRoutes from './modules/ai/routes';
import analyticsRoutes from './modules/analytics/routes';
import appointmentsRoutes from './modules/appointments/routes';
import assetsRoutes from './modules/assets/routes';
import auditRoutes from './modules/audit/routes';
import automationRoutes from './modules/automation/routes';
import biRoutes from './modules/bi/routes';
import billingRoutes from './modules/billing/routes';
import cacheRoutes from './modules/cache/routes';
import calendarRoutes from './modules/calendar/routes';
import cmsRoutes from './modules/cms/routes';
import collaborationRoutes from './modules/collaboration/routes';
import { registerCommandCenterRoutes } from './modules/command-center/commandCenterRoutes';
import { registerPipelineDashboardRoutes } from './modules/command-center/pipelineDashboardRoutes';
import communicationsRoutes from './modules/communications/routes';
import complianceRoutes from './modules/compliance/routes';
import customersRoutes from './modules/customers/routes';
import documentsRoutes from './modules/documents/routes';
import emailCampaignsRoutes from './modules/email-campaigns/routes';
import eventsRoutes from './modules/events/routes';
import exportRoutes from './modules/export/routes';
import feedbackRoutes from './modules/feedback/routes';
import fieldServiceRoutes from './modules/field-service/routes';
import filesRoutes from './modules/files/routes';
import formsRoutes from './modules/forms/routes';
import gatewayRoutes from './modules/gateway/routes';
import hrRoutes from './modules/hr/routes';
import i18nRoutes from './modules/i18n/routes';
import integrationsRoutes from './modules/integrations/routes';
import inventoryRoutes from './modules/inventory/routes';
import jobsRoutes from './modules/jobs/routes';
import knowledgeRoutes from './modules/knowledge/routes';
import leadScraperRoutes from './modules/lead-scraper/routes';
import { registerRealScrapingRoutes } from './modules/lead-scraper/realScrapingRoutes';
import { registerScraperRoutes } from './modules/lead-scraper/scraper/scraperRoutes';
// LegalFlow v2.0 - PostgreSQL/Drizzle comprehensive API (150+ endpoints)
import legalRoutes from './routes/legal/index';
import marketingRoutes from './modules/marketing/routes';
import monitoringRoutes from './modules/monitoring/routes';
import notificationsRoutes from './modules/notifications/routes';
import paymentsRoutes from './modules/payments/routes';
import projectsRoutes from './modules/projects/routes';
import qaRoutes from './modules/qa/routes';
import reportingRoutes from './modules/reporting/routes';
import { registerRealSalesOrderRoutes } from './modules/sales/realSalesOrderRoutes';
import searchRoutes from './modules/search/routes';
import securityRoutes from './modules/security/routes';
import settingsRoutes from './modules/settings/routes';
import socialMediaRoutes from './modules/social-media/routes';
import supplyChainRoutes from './modules/supply-chain/routes';
import supportRoutes from './modules/support/routes';
import systemAdminRoutes from './modules/system-admin/routes';
import tagsRoutes from './modules/tags/routes';
import tasksRoutes from './modules/tasks/routes';
import templatesRoutes from './modules/templates/routes';
import tenancyRoutes from './modules/tenancy/routes';
import usersRoutes from './modules/users/routes';
import voiceRoutes from './modules/voice/routes';
import { setupCentralizedWebhookRouter } from './modules/webhooks/centralizedWebhookRouter';
import webhooksRoutes from './modules/webhooks/routes';
import workflowsRoutes from './modules/workflows/routes';

const NODE_ENV = process.env.NODE_ENV ?? 'development';
const PORT = Number(process.env.PORT ?? 3000);

const app = express();
app.use(express.json());

// -----------------------
// Mount API Routers
// -----------------------
// Core
app.use('/api/airtable', airtableRouter);
registerAirtableRoutes(app);
app.use('/api/actions', actionsRouter);

// Modules (alphabetical)
app.use('/api/ai', aiRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/appointments', appointmentsRoutes);
app.use('/api/assets', assetsRoutes);
app.use('/api/audit', auditRoutes);
app.use('/api/automation', automationRoutes);
app.use('/api/bi', biRoutes);
app.use('/api/billing', billingRoutes);
app.use('/api/cache', cacheRoutes);
app.use('/api/calendar', calendarRoutes);
app.use('/api/cms', cmsRoutes);
app.use('/api/collaboration', collaborationRoutes);
registerCommandCenterRoutes(app);
registerPipelineDashboardRoutes(app);
app.use('/api/communications', communicationsRoutes);
app.use('/api/compliance', complianceRoutes);
app.use('/api/customers', customersRoutes);
app.use('/api/documents', documentsRoutes);
app.use('/api/email-campaigns', emailCampaignsRoutes);
app.use('/api/events', eventsRoutes);
app.use('/api/export', exportRoutes);
app.use('/api/feedback', feedbackRoutes);
app.use('/api/field-service', fieldServiceRoutes);
app.use('/api/files', filesRoutes);
app.use('/api/forms', formsRoutes);
app.use('/api/gateway', gatewayRoutes);
app.use('/api/hr', hrRoutes);
app.use('/api/i18n', i18nRoutes);
app.use('/api/integrations', integrationsRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api/jobs', jobsRoutes);
app.use('/api/knowledge', knowledgeRoutes);
app.use('/api/lead-scraper', leadScraperRoutes);
registerRealScrapingRoutes(app);
registerScraperRoutes(app);
app.use('/api/legal', legalRoutes);
app.use('/api/marketing', marketingRoutes);
app.use('/api/monitoring', monitoringRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/payments', paymentsRoutes);
app.use('/api/projects', projectsRoutes);
app.use('/api/qa', qaRoutes);
app.use('/api/reporting', reportingRoutes);
registerRealSalesOrderRoutes(app);
app.use('/api/search', searchRoutes);
app.use('/api/security', securityRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/social-media', socialMediaRoutes);
app.use('/api/supply-chain', supplyChainRoutes);
app.use('/api/support', supportRoutes);
app.use('/api/system-admin', systemAdminRoutes);
app.use('/api/tags', tagsRoutes);
app.use('/api/tasks', tasksRoutes);
app.use('/api/templates', templatesRoutes);
app.use('/api/tenancy', tenancyRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/voice', voiceRoutes);
setupCentralizedWebhookRouter(app);
app.use('/api/webhooks-v2', webhooksRoutes);
app.use('/api/workflows', workflowsRoutes);

const server = http.createServer(app);

async function startServer() {
  try {
    if (NODE_ENV === 'development') {
      await setupVite(app, server);
      log('⚡ Vite middleware active (DEV)');
    } else {
      serveStatic(app);
      log('📦 Serving bundled files (PROD)');
    }

    server.listen(PORT, () => {
      log(`🚀 YoBot® Command Center listening on http://localhost:${PORT}`);
    });
  } catch (err) {
    log(`❌ Startup error: ${(err as Error).message}`, 'startup');
    process.exit(1);
  }
}

startServer();
