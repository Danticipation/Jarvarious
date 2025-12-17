import { Router } from 'express';
import { registerRealScrapingRoutes } from './realScrapingRoutes.js';
import phantombusterRouter from './phantombuster.js';
import scrapingService from './scrapingService.js';

const router = Router();

/**
 * Lead Scraper Module Routes
 *
 * This module handles lead generation from multiple sources:
 * - Apollo.io (B2B contact database)
 * - Apify (Google Maps business scraper)
 * - PhantomBuster (LinkedIn automation)
 *
 * Features:
 * - Multi-source lead scraping
 * - Deduplication
 * - Airtable storage
 * - Lead enrichment
 * - Slack notifications
 */

// =====================================================
// Apollo.io Integration
// =====================================================
// POST /api/lead-scraper/scraping/apollo - Scrape leads from Apollo.io
// Filters: jobTitles, seniorityLevel, industry, location, companySize, etc.

// =====================================================
// Apify Integration (Google Maps)
// =====================================================
// POST /api/lead-scraper/scraping/apify - Scrape local businesses from Google Maps
// Filters: searchTerms, location, maxListings, minReviews, etc.

// =====================================================
// PhantomBuster Integration (LinkedIn)
// =====================================================
// POST /api/lead-scraper/scraping/phantombuster - Scrape LinkedIn profiles
// Filters: keywords, location, dailyLimit, connectionDegree, etc.

// =====================================================
// Universal Endpoints
// =====================================================
// POST /api/lead-scraper/launch-scrape - Launch any scraper (Apollo, Apify, or PhantomBuster)
// GET /api/lead-scraper/scraped-leads - Get all stored leads from Airtable
// POST /api/lead-scraper/set-mode - Set scraping mode (test/live)
// GET /api/lead-scraper/get-mode - Get current scraping mode

// Register real scraping routes (Apollo, Apify, PhantomBuster)
// These routes are mounted at /api/lead-scraper
const tempApp: any = {
  post: (path: string, handler: any) => {
    // Remove /api prefix from paths since we're already under /api/lead-scraper
    const cleanPath = path.replace('/api/', '/');
    router.post(cleanPath, handler);
  },
  get: (path: string, handler: any) => {
    const cleanPath = path.replace('/api/', '/');
    router.get(cleanPath, handler);
  }
};

registerRealScrapingRoutes(tempApp);

// =====================================================
// PhantomBuster Specific Routes
// =====================================================
router.use('/phantombuster', phantombusterRouter);
// GET /api/lead-scraper/phantombuster/agents - Get all PhantomBuster agents
// POST /api/lead-scraper/phantombuster/agents/:agentId/launch - Launch a specific agent
// GET /api/lead-scraper/phantombuster/agents/:agentId/output - Get agent output
// GET /api/lead-scraper/phantombuster/test - Test PhantomBuster connection

// =====================================================
// Scraping Service Endpoints
// =====================================================

// Process and store scraped leads
router.post('/process-leads', async (req, res) => {
  try {
    const { platform, leads } = req.body;

    if (!platform || !leads || !Array.isArray(leads)) {
      return res.status(400).json({
        success: false,
        error: 'platform and leads array are required'
      });
    }

    const result = await scrapingService.processScrapeResults(platform, leads);
    res.json(result);
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Scrape Apollo leads (direct service call)
router.post('/service/apollo', async (req, res) => {
  try {
    const { count = 10, filters = {} } = req.body;

    const leads = await scrapingService.scrapeApolloLeads(count, filters);
    const result = await scrapingService.processScrapeResults('apollo', leads);

    res.json({
      success: true,
      leads,
      count: leads.length,
      stored: result.success,
      savedCount: result.savedCount,
      scrapeSessionId: result.scrapeSessionId
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Scrape Apify leads (direct service call)
router.post('/service/apify', async (req, res) => {
  try {
    const { count = 10, filters = {} } = req.body;

    const leads = await scrapingService.scrapeApifyLeads(count, filters);
    const result = await scrapingService.processScrapeResults('apify', leads);

    res.json({
      success: true,
      leads,
      count: leads.length,
      stored: result.success,
      savedCount: result.savedCount,
      scrapeSessionId: result.scrapeSessionId
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// Scrape PhantomBuster leads (direct service call)
router.post('/service/phantombuster', async (req, res) => {
  try {
    const { count = 10, filters = {} } = req.body;

    const leads = await scrapingService.scrapePhantomBusterLeads(count, filters);
    const result = await scrapingService.processScrapeResults('phantombuster', leads);

    res.json({
      success: true,
      leads,
      count: leads.length,
      stored: result.success,
      savedCount: result.savedCount,
      scrapeSessionId: result.scrapeSessionId
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// =====================================================
// Health Check
// =====================================================

router.get('/health', (req, res) => {
  res.json({
    status: 'operational',
    module: 'lead-scraper',
    timestamp: new Date().toISOString(),
    capabilities: {
      apollo: !!process.env.APOLLO_API_KEY,
      apify: !!process.env.APIFY_API_KEY,
      phantombuster: !!process.env.PHANTOMBUSTER_API_KEY,
      airtableStorage: !!process.env.AIRTABLE_API_KEY,
      slackNotifications: !!process.env.SLACK_WEBHOOK_URL
    },
    endpoints: {
      apollo: '/api/lead-scraper/scraping/apollo',
      apify: '/api/lead-scraper/scraping/apify',
      phantombuster: '/api/lead-scraper/scraping/phantombuster',
      launch: '/api/lead-scraper/launch-scrape',
      storedLeads: '/api/lead-scraper/scraped-leads',
      phantombusterAgents: '/api/lead-scraper/phantombuster/agents'
    },
    features: [
      'Multi-source lead scraping (Apollo, Apify, PhantomBuster)',
      'Automatic Airtable storage',
      'Deduplication via Airtable',
      'Slack notifications',
      'Test/Live mode toggle',
      'Real-time lead processing'
    ]
  });
});

export default router;
