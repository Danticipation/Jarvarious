import { Router, Request, Response } from 'express';
import { cmsService } from './cmsService.js';

const router = Router();

// ============================================================================
// Content Page Endpoints
// ============================================================================

/**
 * POST /api/cms/pages
 * Create content page
 */
router.post('/pages', async (req: Request, res: Response) => {
  try {
    const {
      title,
      slug,
      content,
      excerpt,
      featuredImage,
      template,
      status,
      author,
      category,
      tags,
      seo,
      customFields,
      parent,
    } = req.body;

    if (!title || !slug || !template || !author) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: title, slug, template, author',
      });
    }

    const page = await cmsService.createPage({
      title,
      slug,
      content: content || [],
      excerpt,
      featuredImage,
      template,
      status: status || 'draft',
      author,
      category,
      tags,
      seo,
      customFields,
      parent,
    });

    res.status(201).json({ success: true, page });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/cms/pages
 * List content pages
 */
router.get('/pages', async (req: Request, res: Response) => {
  try {
    const { status, category, author, search, limit } = req.query;

    const pages = await cmsService.listPages({
      status: status as any,
      category: category as string,
      author: author as string,
      search: search as string,
      limit: limit ? parseInt(limit as string) : undefined,
    });

    res.json({ success: true, count: pages.length, pages });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/cms/pages/:pageId
 * Get content page
 */
router.get('/pages/:pageId', async (req: Request, res: Response) => {
  try {
    const { pageId } = req.params;

    const page = await cmsService.getPage(pageId);
    if (!page) {
      return res.status(404).json({ success: false, error: 'Page not found' });
    }

    res.json({ success: true, page });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/cms/pages/slug/:slug
 * Get content page by slug
 */
router.get('/pages/slug/:slug', async (req: Request, res: Response) => {
  try {
    const { slug } = req.params;

    const page = await cmsService.getPageBySlug(slug);
    if (!page) {
      return res.status(404).json({ success: false, error: 'Page not found' });
    }

    res.json({ success: true, page });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PATCH /api/cms/pages/:pageId
 * Update content page
 */
router.patch('/pages/:pageId', async (req: Request, res: Response) => {
  try {
    const { pageId } = req.params;
    const { author, changeDescription, ...updates } = req.body;

    if (!author) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: author',
      });
    }

    const page = await cmsService.updatePage(pageId, {
      ...updates,
      author,
      changeDescription,
    });

    res.json({ success: true, page });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/cms/pages/:pageId
 * Delete content page
 */
router.delete('/pages/:pageId', async (req: Request, res: Response) => {
  try {
    const { pageId } = req.params;

    await cmsService.deletePage(pageId);
    res.json({ success: true, message: 'Page deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/cms/pages/:pageId/publish
 * Publish content page
 */
router.post('/pages/:pageId/publish', async (req: Request, res: Response) => {
  try {
    const { pageId } = req.params;

    const page = await cmsService.publishPage(pageId);
    res.json({ success: true, page });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/cms/pages/:pageId/unpublish
 * Unpublish content page
 */
router.post('/pages/:pageId/unpublish', async (req: Request, res: Response) => {
  try {
    const { pageId } = req.params;

    const page = await cmsService.unpublishPage(pageId);
    res.json({ success: true, page });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Media Management Endpoints
// ============================================================================

/**
 * POST /api/cms/media
 * Upload media asset
 */
router.post('/media', async (req: Request, res: Response) => {
  try {
    const {
      filename,
      originalName,
      mimeType,
      size,
      url,
      thumbnailUrl,
      width,
      height,
      alt,
      caption,
      folder,
      tags,
      uploadedBy,
    } = req.body;

    if (!filename || !originalName || !mimeType || !size || !url || !uploadedBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields',
      });
    }

    const media = await cmsService.uploadMedia({
      filename,
      originalName,
      mimeType,
      size,
      url,
      thumbnailUrl,
      width,
      height,
      alt,
      caption,
      folder,
      tags,
      uploadedBy,
    });

    res.status(201).json({ success: true, media });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/cms/media
 * List media assets
 */
router.get('/media', async (req: Request, res: Response) => {
  try {
    const { folder, mimeType, tags, search, limit } = req.query;

    const media = await cmsService.listMedia({
      folder: folder as string,
      mimeType: mimeType as string,
      tags: tags ? (tags as string).split(',') : undefined,
      search: search as string,
      limit: limit ? parseInt(limit as string) : undefined,
    });

    res.json({ success: true, count: media.length, media });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/cms/media/:mediaId
 * Delete media asset
 */
router.delete('/media/:mediaId', async (req: Request, res: Response) => {
  try {
    const { mediaId } = req.params;

    await cmsService.deleteMedia(mediaId);
    res.json({ success: true, message: 'Media deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Category Management Endpoints
// ============================================================================

/**
 * POST /api/cms/categories
 * Create category
 */
router.post('/categories', async (req: Request, res: Response) => {
  try {
    const { name, slug, description, parent, icon, color } = req.body;

    if (!name || !slug) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, slug',
      });
    }

    const category = await cmsService.createCategory({
      name,
      slug,
      description,
      parent,
      icon,
      color,
    });

    res.status(201).json({ success: true, category });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/cms/categories
 * List categories
 */
router.get('/categories', async (req: Request, res: Response) => {
  try {
    const { parent } = req.query;

    const categories = await cmsService.listCategories(parent as string);
    res.json({ success: true, count: categories.length, categories });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PATCH /api/cms/categories/:categoryId
 * Update category
 */
router.patch('/categories/:categoryId', async (req: Request, res: Response) => {
  try {
    const { categoryId } = req.params;
    const { name, description, icon, color } = req.body;

    const category = await cmsService.updateCategory(categoryId, {
      name,
      description,
      icon,
      color,
    });

    res.json({ success: true, category });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/cms/categories/:categoryId
 * Delete category
 */
router.delete('/categories/:categoryId', async (req: Request, res: Response) => {
  try {
    const { categoryId } = req.params;

    await cmsService.deleteCategory(categoryId);
    res.json({ success: true, message: 'Category deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Menu Management Endpoints
// ============================================================================

/**
 * POST /api/cms/menus
 * Create menu
 */
router.post('/menus', async (req: Request, res: Response) => {
  try {
    const { name, location, items } = req.body;

    if (!name || !location || !items) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, location, items',
      });
    }

    const menu = await cmsService.createMenu({
      name,
      location,
      items,
    });

    res.status(201).json({ success: true, menu });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/cms/menus/:location
 * Get menu by location
 */
router.get('/menus/:location', async (req: Request, res: Response) => {
  try {
    const { location } = req.params;

    const menu = await cmsService.getMenu(location as any);
    if (!menu) {
      return res.status(404).json({ success: false, error: 'Menu not found' });
    }

    res.json({ success: true, menu });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PATCH /api/cms/menus/:menuId
 * Update menu
 */
router.patch('/menus/:menuId', async (req: Request, res: Response) => {
  try {
    const { menuId } = req.params;
    const { name, items, isActive } = req.body;

    const menu = await cmsService.updateMenu(menuId, {
      name,
      items,
      isActive,
    });

    res.json({ success: true, menu });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Content Revision Endpoints
// ============================================================================

/**
 * GET /api/cms/pages/:pageId/revisions
 * List page revisions
 */
router.get('/pages/:pageId/revisions', async (req: Request, res: Response) => {
  try {
    const { pageId } = req.params;
    const { limit } = req.query;

    const revisions = await cmsService.listRevisions(pageId, limit ? parseInt(limit as string) : undefined);

    res.json({ success: true, count: revisions.length, revisions });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/cms/pages/:pageId/revisions/:version/restore
 * Restore page revision
 */
router.post('/pages/:pageId/revisions/:version/restore', async (req: Request, res: Response) => {
  try {
    const { pageId, version } = req.params;
    const { author } = req.body;

    if (!author) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: author',
      });
    }

    const page = await cmsService.restoreRevision(pageId, parseInt(version), author);
    res.json({ success: true, page });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Content Type Endpoints
// ============================================================================

/**
 * POST /api/cms/content-types
 * Create content type
 */
router.post('/content-types', async (req: Request, res: Response) => {
  try {
    const { name, slug, icon, fields, templates } = req.body;

    if (!name || !slug || !fields) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, slug, fields',
      });
    }

    const contentType = await cmsService.createContentType({
      name,
      slug,
      icon,
      fields,
      templates,
    });

    res.status(201).json({ success: true, contentType });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/cms/content-types
 * List content types
 */
router.get('/content-types', async (req: Request, res: Response) => {
  try {
    const contentTypes = await cmsService.listContentTypes();
    res.json({ success: true, count: contentTypes.length, contentTypes });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Publish Scheduling Endpoints
// ============================================================================

/**
 * POST /api/cms/pages/:pageId/schedule
 * Schedule publish/unpublish
 */
router.post('/pages/:pageId/schedule', async (req: Request, res: Response) => {
  try {
    const { pageId } = req.params;
    const { scheduledAt, action, createdBy } = req.body;

    if (!scheduledAt || !action || !createdBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: scheduledAt, action, createdBy',
      });
    }

    const schedule = await cmsService.schedulePublish({
      pageId,
      scheduledAt,
      action,
      createdBy,
    });

    res.status(201).json({ success: true, schedule });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/cms/schedules
 * List scheduled publishes
 */
router.get('/schedules', async (req: Request, res: Response) => {
  try {
    const { pageId } = req.query;

    const schedules = await cmsService.listScheduledPublishes(pageId as string);
    res.json({ success: true, count: schedules.length, schedules });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/cms/schedules/:scheduleId
 * Cancel scheduled publish
 */
router.delete('/schedules/:scheduleId', async (req: Request, res: Response) => {
  try {
    const { scheduleId } = req.params;

    await cmsService.cancelScheduledPublish(scheduleId);
    res.json({ success: true, message: 'Schedule cancelled' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Health Check Endpoint
// ============================================================================

/**
 * GET /api/cms/health
 * Health check endpoint
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    module: 'cms',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      pages: 'available',
      media: 'available',
      categories: 'available',
      menus: 'available',
      revisions: 'available',
      contentTypes: 'available',
      scheduling: 'available',
    },
  });
});

export default router;
