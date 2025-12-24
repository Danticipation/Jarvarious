import { Router, Request, Response } from 'express';
import { tagsService } from './tagsService.js';

const router = Router();

// ============================================================================
// Tag Management Endpoints
// ============================================================================

/**
 * POST /api/tags
 * Create a new tag
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const { name, description, color, category, parentId, createdBy } = req.body;

    if (!name || !createdBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, createdBy',
      });
    }

    const tag = await tagsService.createTag({
      name,
      description,
      color,
      category,
      parentId,
      createdBy,
    });

    res.status(201).json({ success: true, tag });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/tags
 * List all tags with optional filters
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const { category, parentId, search } = req.query;

    const tags = await tagsService.listTags({
      category: category as string,
      parentId: parentId as string,
      search: search as string,
    });

    res.json({ success: true, count: tags.length, tags });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/tags/:tagId
 * Get tag by ID
 */
router.get('/:tagId', async (req: Request, res: Response) => {
  try {
    const { tagId } = req.params;

    const tag = await tagsService.getTag(tagId);
    if (!tag) {
      return res.status(404).json({ success: false, error: 'Tag not found' });
    }

    res.json({ success: true, tag });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/tags/:tagId/hierarchy
 * Get tag hierarchy (with children)
 */
router.get('/:tagId/hierarchy', async (req: Request, res: Response) => {
  try {
    const { tagId } = req.params;

    const hierarchy = await tagsService.getTagHierarchy(tagId);
    res.json({ success: true, hierarchy });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PATCH /api/tags/:tagId
 * Update tag
 */
router.patch('/:tagId', async (req: Request, res: Response) => {
  try {
    const { tagId } = req.params;
    const { name, description, color, category, parentId } = req.body;

    const tag = await tagsService.updateTag(tagId, {
      name,
      description,
      color,
      category,
      parentId,
    });

    res.json({ success: true, tag });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/tags/:tagId
 * Delete tag
 */
router.delete('/:tagId', async (req: Request, res: Response) => {
  try {
    const { tagId } = req.params;

    await tagsService.deleteTag(tagId);
    res.json({ success: true, message: 'Tag deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Tag Category Endpoints
// ============================================================================

/**
 * POST /api/tags/categories
 * Create a new tag category
 */
router.post('/categories', async (req: Request, res: Response) => {
  try {
    const { name, description, color, icon, isSystem } = req.body;

    if (!name) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: name',
      });
    }

    const category = await tagsService.createCategory({
      name,
      description,
      color,
      icon,
      isSystem,
    });

    res.status(201).json({ success: true, category });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/tags/categories
 * List all tag categories
 */
router.get('/categories', async (req: Request, res: Response) => {
  try {
    const categories = await tagsService.listCategories();
    res.json({ success: true, count: categories.length, categories });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/tags/categories/:categoryId
 * Delete tag category
 */
router.delete('/categories/:categoryId', async (req: Request, res: Response) => {
  try {
    const { categoryId } = req.params;

    await tagsService.deleteCategory(categoryId);
    res.json({ success: true, message: 'Category deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Tag Assignment Endpoints
// ============================================================================

/**
 * POST /api/tags/assign
 * Assign tag to entity
 */
router.post('/assign', async (req: Request, res: Response) => {
  try {
    const { tagId, entityType, entityId, module, assignedBy } = req.body;

    if (!tagId || !entityType || !entityId || !module || !assignedBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: tagId, entityType, entityId, module, assignedBy',
      });
    }

    const assignment = await tagsService.assignTag({
      tagId,
      entityType,
      entityId,
      module,
      assignedBy,
    });

    res.status(201).json({ success: true, assignment });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/tags/assign/bulk
 * Bulk assign tags to entity
 */
router.post('/assign/bulk', async (req: Request, res: Response) => {
  try {
    const { entityType, entityId, module, tagIds, assignedBy } = req.body;

    if (!entityType || !entityId || !module || !tagIds || !Array.isArray(tagIds) || !assignedBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: entityType, entityId, module, tagIds (array), assignedBy',
      });
    }

    const assignments = await tagsService.bulkAssignTags({
      entityType,
      entityId,
      module,
      tagIds,
      assignedBy,
    });

    res.status(201).json({ success: true, count: assignments.length, assignments });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/tags/assign
 * Remove tag from entity
 */
router.delete('/assign', async (req: Request, res: Response) => {
  try {
    const { tagId, entityId } = req.body;

    if (!tagId || !entityId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: tagId, entityId',
      });
    }

    await tagsService.removeTag({ tagId, entityId });
    res.json({ success: true, message: 'Tag removed successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/tags/entity/:entityId
 * Get all tags for an entity
 */
router.get('/entity/:entityId', async (req: Request, res: Response) => {
  try {
    const { entityId } = req.params;

    const assignments = await tagsService.getEntityTags(entityId);
    res.json({ success: true, count: assignments.length, tags: assignments });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/tags/:tagId/assignments
 * Get all assignments for a tag
 */
router.get('/:tagId/assignments', async (req: Request, res: Response) => {
  try {
    const { tagId } = req.params;

    const assignments = await tagsService.getTagAssignments(tagId);
    res.json({ success: true, count: assignments.length, assignments });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Tag Suggestions Endpoints
// ============================================================================

/**
 * GET /api/tags/suggestions/:entityType/:entityId
 * Get suggested tags for entity
 */
router.get('/suggestions/:entityType/:entityId', async (req: Request, res: Response) => {
  try {
    const { entityType, entityId } = req.params;
    const { limit } = req.query;

    const suggestions = await tagsService.getSuggestedTags({
      entityType: entityType as any,
      entityId,
      limit: limit ? parseInt(limit as string) : undefined,
    });

    res.json({ success: true, suggestions });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Tag Analytics Endpoints
// ============================================================================

/**
 * GET /api/tags/analytics
 * Get tag analytics
 */
router.get('/analytics', async (req: Request, res: Response) => {
  try {
    const { period, startDate, endDate } = req.query;

    if (!period) {
      return res.status(400).json({
        success: false,
        error: 'Missing required parameter: period (day, week, month, year)',
      });
    }

    const analytics = await tagsService.getAnalytics({
      period: period as any,
      startDate: startDate as string,
      endDate: endDate as string,
    });

    res.json({ success: true, analytics });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Tag Operations Endpoints
// ============================================================================

/**
 * POST /api/tags/merge
 * Merge multiple tags into one
 */
router.post('/merge', async (req: Request, res: Response) => {
  try {
    const { sourceTagIds, targetTagId, mergedBy } = req.body;

    if (!sourceTagIds || !Array.isArray(sourceTagIds) || !targetTagId || !mergedBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: sourceTagIds (array), targetTagId, mergedBy',
      });
    }

    const merge = await tagsService.mergeTags({
      sourceTagIds,
      targetTagId,
      mergedBy,
    });

    res.json({ success: true, merge });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Utility Endpoints
// ============================================================================

/**
 * POST /api/tags/clear-cache
 * Clear tags cache
 */
router.post('/clear-cache', async (req: Request, res: Response) => {
  try {
    await tagsService.clearCache();
    res.json({ success: true, message: 'Cache cleared successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/tags/health
 * Health check endpoint
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    module: 'tags',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      tagManagement: 'available',
      categories: 'available',
      assignments: 'available',
      suggestions: 'available',
      analytics: 'available',
      operations: 'available',
    },
  });
});

export default router;
