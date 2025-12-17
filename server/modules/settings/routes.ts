import { Router, Request, Response } from "express";
import { settingsService } from "./settingsService.js";

const router = Router();

// ============================================================================
// System Settings Endpoints
// ============================================================================

/**
 * POST /api/settings/system
 * Create system setting
 */
router.post('/system', async (req: Request, res: Response) => {
  try {
    const settingData = req.body;

    if (!settingData.key || !settingData.type || !settingData.category) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: key, type, category'
      });
    }

    const setting = await settingsService.createSystemSetting(settingData);
    res.status(201).json({ success: true, setting });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/settings/system/:key
 * Get system setting by key
 */
router.get('/system/:key', async (req: Request, res: Response) => {
  try {
    const { key } = req.params;

    const setting = await settingsService.getSystemSetting(key);
    if (!setting) {
      return res.status(404).json({ success: false, error: 'Setting not found' });
    }

    res.json({ success: true, setting });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/settings/system
 * List system settings
 */
router.get('/system', async (req: Request, res: Response) => {
  try {
    const { category, isPublic } = req.query;

    const settings = await settingsService.listSystemSettings({
      category: category as any,
      isPublic: isPublic === 'true' ? true : isPublic === 'false' ? false : undefined
    });

    res.json({ success: true, count: settings.length, settings });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PUT /api/settings/system/:key
 * Update system setting
 */
router.put('/system/:key', async (req: Request, res: Response) => {
  try {
    const { key } = req.params;
    const { value, updatedBy } = req.body;

    if (value === undefined) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: value'
      });
    }

    const setting = await settingsService.updateSystemSetting(key, value, updatedBy);
    res.json({ success: true, setting });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/settings/system/:key
 * Delete system setting
 */
router.delete('/system/:key', async (req: Request, res: Response) => {
  try {
    const { key } = req.params;

    await settingsService.deleteSystemSetting(key);
    res.json({ success: true, message: 'Setting deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// User Preferences Endpoints
// ============================================================================

/**
 * PUT /api/settings/preferences/:userId/:key
 * Set user preference
 */
router.put('/preferences/:userId/:key', async (req: Request, res: Response) => {
  try {
    const { userId, key } = req.params;
    const { value, category, metadata } = req.body;

    if (value === undefined) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: value'
      });
    }

    const preference = await settingsService.setUserPreference({
      userId,
      key,
      value,
      category,
      metadata
    });

    res.json({ success: true, preference });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/settings/preferences/:userId/:key
 * Get user preference
 */
router.get('/preferences/:userId/:key', async (req: Request, res: Response) => {
  try {
    const { userId, key } = req.params;

    const preference = await settingsService.getUserPreference(userId, key);
    if (!preference) {
      return res.status(404).json({ success: false, error: 'Preference not found' });
    }

    res.json({ success: true, preference });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/settings/preferences/:userId
 * List user preferences
 */
router.get('/preferences/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { category } = req.query;

    const preferences = await settingsService.listUserPreferences(userId, category as any);
    res.json({ success: true, count: preferences.length, preferences });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/settings/preferences/:userId/:key
 * Delete user preference
 */
router.delete('/preferences/:userId/:key', async (req: Request, res: Response) => {
  try {
    const { userId, key } = req.params;

    await settingsService.deleteUserPreference(userId, key);
    res.json({ success: true, message: 'Preference deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Feature Flags Endpoints
// ============================================================================

/**
 * POST /api/settings/feature-flags
 * Create feature flag
 */
router.post('/feature-flags', async (req: Request, res: Response) => {
  try {
    const flagData = req.body;

    if (!flagData.key || flagData.enabled === undefined || !flagData.createdBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: key, enabled, createdBy'
      });
    }

    const flag = await settingsService.createFeatureFlag(flagData);
    res.status(201).json({ success: true, flag });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/settings/feature-flags/:key
 * Get feature flag by key
 */
router.get('/feature-flags/:key', async (req: Request, res: Response) => {
  try {
    const { key } = req.params;

    const flag = await settingsService.getFeatureFlag(key);
    if (!flag) {
      return res.status(404).json({ success: false, error: 'Feature flag not found' });
    }

    res.json({ success: true, flag });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/settings/feature-flags/:key/enabled
 * Check if feature is enabled for user
 */
router.get('/feature-flags/:key/enabled', async (req: Request, res: Response) => {
  try {
    const { key } = req.params;
    const { userId } = req.query;

    const enabled = await settingsService.isFeatureEnabled(key, userId as string);
    res.json({ success: true, enabled });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/settings/feature-flags
 * List all feature flags
 */
router.get('/feature-flags', async (req: Request, res: Response) => {
  try {
    const flags = await settingsService.listFeatureFlags();
    res.json({ success: true, count: flags.length, flags });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PATCH /api/settings/feature-flags/:key
 * Update feature flag
 */
router.patch('/feature-flags/:key', async (req: Request, res: Response) => {
  try {
    const { key } = req.params;
    const updates = req.body;

    const flag = await settingsService.updateFeatureFlag(key, updates);
    res.json({ success: true, flag });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/settings/feature-flags/:key
 * Delete feature flag
 */
router.delete('/feature-flags/:key', async (req: Request, res: Response) => {
  try {
    const { key } = req.params;

    await settingsService.deleteFeatureFlag(key);
    res.json({ success: true, message: 'Feature flag deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Configuration History Endpoints
// ============================================================================

/**
 * GET /api/settings/history/:entityType/:entityId
 * Get configuration history
 */
router.get('/history/:entityType/:entityId', async (req: Request, res: Response) => {
  try {
    const { entityType, entityId } = req.params;
    const { limit } = req.query;

    const history = await settingsService.getConfigurationHistory(
      entityType,
      entityId,
      limit ? parseInt(limit as string) : 50
    );

    res.json({ success: true, count: history.length, history });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Utility Endpoints
// ============================================================================

/**
 * POST /api/settings/clear-cache
 * Clear settings cache
 */
router.post('/clear-cache', async (req: Request, res: Response) => {
  try {
    await settingsService.clearCache();
    res.json({ success: true, message: 'Cache cleared successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/settings/health
 * Health check endpoint
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    module: 'settings',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      systemSettings: 'available',
      userPreferences: 'available',
      featureFlags: 'available',
      configurationHistory: 'available'
    }
  });
});

export default router;
