import { Router, Request, Response } from "express";
import { searchService } from "./searchService.js";

const router = Router();

// ============================================================================
// Search Execution Endpoints
// ============================================================================

/**
 * POST /api/search
 * Execute a search query
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const { userId, query, filters, sort, page, pageSize, facets } = req.body;

    if (!userId || !query) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: userId, query'
      });
    }

    const result = await searchService.search({
      userId,
      query,
      filters,
      sort,
      page,
      pageSize,
      facets
    });

    res.json({ success: true, result });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Search Index Management Endpoints
// ============================================================================

/**
 * POST /api/search/indexes
 * Create a new search index
 */
router.post('/indexes', async (req: Request, res: Response) => {
  try {
    const { module, type, config } = req.body;

    if (!module || !type || !config) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: module, type, config'
      });
    }

    const index = await searchService.createIndex({ module, type, config });
    res.status(201).json({ success: true, index });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/search/indexes
 * List all search indexes
 */
router.get('/indexes', async (req: Request, res: Response) => {
  try {
    const { module, status } = req.query;

    const indexes = await searchService.listIndexes({
      module: module as string,
      status: status as string
    });

    res.json({ success: true, count: indexes.length, indexes });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/search/indexes/:module/reindex
 * Reindex a specific module
 */
router.post('/indexes/:module/reindex', async (req: Request, res: Response) => {
  try {
    const { module } = req.params;

    const result = await searchService.reindexModule(module);
    res.json({ success: true, ...result });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Saved Searches Endpoints
// ============================================================================

/**
 * POST /api/search/saved
 * Create a saved search
 */
router.post('/saved', async (req: Request, res: Response) => {
  try {
    const {
      userId,
      name,
      description,
      query,
      filters,
      sort,
      isPublic,
      alertEnabled,
      alertFrequency
    } = req.body;

    if (!userId || !name || !query) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: userId, name, query'
      });
    }

    const savedSearch = await searchService.createSavedSearch({
      userId,
      name,
      description,
      query,
      filters,
      sort,
      isPublic,
      alertEnabled,
      alertFrequency
    });

    res.status(201).json({ success: true, savedSearch });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/search/saved/:userId
 * Get saved searches for a user
 */
router.get('/saved/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    const savedSearches = await searchService.listSavedSearches(userId);
    res.json({ success: true, count: savedSearches.length, savedSearches });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/search/saved/:searchId/execute
 * Execute a saved search
 */
router.post('/saved/:searchId/execute', async (req: Request, res: Response) => {
  try {
    const { searchId } = req.params;
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: userId'
      });
    }

    const result = await searchService.executeSavedSearch(searchId, userId);
    res.json({ success: true, result });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/search/saved/:searchId
 * Delete a saved search
 */
router.delete('/saved/:searchId', async (req: Request, res: Response) => {
  try {
    const { searchId } = req.params;

    await searchService.deleteSavedSearch(searchId);
    res.json({ success: true, message: 'Saved search deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Search Suggestions Endpoints
// ============================================================================

/**
 * GET /api/search/suggestions
 * Get search suggestions (autocomplete, corrections, related)
 */
router.get('/suggestions', async (req: Request, res: Response) => {
  try {
    const { query, type, limit } = req.query;

    if (!query) {
      return res.status(400).json({
        success: false,
        error: 'Missing required parameter: query'
      });
    }

    const suggestions = await searchService.getSuggestions({
      query: query as string,
      type: type as any,
      limit: limit ? parseInt(limit as string) : undefined
    });

    res.json({ success: true, suggestions });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Search Analytics Endpoints
// ============================================================================

/**
 * GET /api/search/analytics
 * Get search analytics
 */
router.get('/analytics', async (req: Request, res: Response) => {
  try {
    const { period, startDate, endDate } = req.query;

    if (!period) {
      return res.status(400).json({
        success: false,
        error: 'Missing required parameter: period (hour, day, week, month)'
      });
    }

    const analytics = await searchService.getAnalytics({
      period: period as any,
      startDate: startDate as string,
      endDate: endDate as string
    });

    res.json({ success: true, analytics });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Search History Endpoints
// ============================================================================

/**
 * GET /api/search/history/:userId
 * Get search history for a user
 */
router.get('/history/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { limit } = req.query;

    const history = await searchService.getSearchHistory(
      userId,
      limit ? parseInt(limit as string) : 50
    );

    res.json({ success: true, count: history.length, history });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/search/history/:userId
 * Clear search history for a user
 */
router.delete('/history/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    await searchService.clearSearchHistory(userId);
    res.json({ success: true, message: 'Search history cleared successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Utility Endpoints
// ============================================================================

/**
 * POST /api/search/clear-cache
 * Clear search cache
 */
router.post('/clear-cache', async (req: Request, res: Response) => {
  try {
    await searchService.clearCache();
    res.json({ success: true, message: 'Cache cleared successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/search/health
 * Health check endpoint
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    module: 'search',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      searchExecution: 'available',
      indexing: 'available',
      savedSearches: 'available',
      suggestions: 'available',
      analytics: 'available',
      history: 'available'
    }
  });
});

export default router;
