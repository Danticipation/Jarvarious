import { Router, Request, Response } from "express";
import { i18nService } from "./i18nService.js";

const router = Router();

// ============================================================================
// Language Management Endpoints
// ============================================================================

/**
 * POST /api/i18n/languages
 * Create language
 */
router.post('/languages', async (req: Request, res: Response) => {
  try {
    const { code, name, nativeName, direction, isDefault } = req.body;

    if (!code || !name || !nativeName || !direction) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: code, name, nativeName, direction'
      });
    }

    const language = await i18nService.createLanguage({
      code,
      name,
      nativeName,
      direction,
      isDefault
    });

    res.status(201).json({ success: true, language });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/i18n/languages
 * List languages
 */
router.get('/languages', async (req: Request, res: Response) => {
  try {
    const { activeOnly } = req.query;

    const languages = await i18nService.listLanguages(activeOnly !== 'false');
    res.json({ success: true, count: languages.length, languages });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/i18n/languages/:code
 * Get language
 */
router.get('/languages/:code', async (req: Request, res: Response) => {
  try {
    const { code } = req.params;

    const language = await i18nService.getLanguage(code);
    if (!language) {
      return res.status(404).json({ success: false, error: 'Language not found' });
    }

    res.json({ success: true, language });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PATCH /api/i18n/languages/:code
 * Update language
 */
router.patch('/languages/:code', async (req: Request, res: Response) => {
  try {
    const { code } = req.params;
    const { name, nativeName, isActive, isDefault } = req.body;

    const language = await i18nService.updateLanguage(code, {
      name,
      nativeName,
      isActive,
      isDefault
    });

    res.json({ success: true, language });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Locale Management Endpoints
// ============================================================================

/**
 * POST /api/i18n/locales
 * Create locale
 */
router.post('/locales', async (req: Request, res: Response) => {
  try {
    const {
      code,
      languageCode,
      countryCode,
      name,
      nativeName,
      dateFormat,
      timeFormat,
      numberFormat,
      currency,
      firstDayOfWeek,
      timezone
    } = req.body;

    if (!code || !languageCode || !countryCode || !name || !nativeName) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields'
      });
    }

    const locale = await i18nService.createLocale({
      code,
      languageCode,
      countryCode,
      name,
      nativeName,
      dateFormat,
      timeFormat,
      numberFormat,
      currency,
      firstDayOfWeek,
      timezone
    });

    res.status(201).json({ success: true, locale });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/i18n/locales
 * List locales
 */
router.get('/locales', async (req: Request, res: Response) => {
  try {
    const { languageCode } = req.query;

    const locales = await i18nService.listLocales(languageCode as string);
    res.json({ success: true, count: locales.length, locales });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Translation Key Management Endpoints
// ============================================================================

/**
 * POST /api/i18n/translation-keys
 * Create translation key
 */
router.post('/translation-keys', async (req: Request, res: Response) => {
  try {
    const {
      key,
      namespace,
      defaultValue,
      description,
      context,
      tags,
      isPluralizable,
      createdBy
    } = req.body;

    if (!key || !namespace || !defaultValue || !createdBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: key, namespace, defaultValue, createdBy'
      });
    }

    const translationKey = await i18nService.createTranslationKey({
      key,
      namespace,
      defaultValue,
      description,
      context,
      tags,
      isPluralizable,
      createdBy
    });

    res.status(201).json({ success: true, translationKey });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/i18n/translation-keys
 * List translation keys
 */
router.get('/translation-keys', async (req: Request, res: Response) => {
  try {
    const { namespace, tags, limit } = req.query;

    const keys = await i18nService.listTranslationKeys({
      namespace: namespace as string,
      tags: tags ? (tags as string).split(',') : undefined,
      limit: limit ? parseInt(limit as string) : undefined
    });

    res.json({ success: true, count: keys.length, keys });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Translation Management Endpoints
// ============================================================================

/**
 * POST /api/i18n/translations
 * Create translation
 */
router.post('/translations', async (req: Request, res: Response) => {
  try {
    const { key, namespace, languageCode, value, pluralForms, context, modifiedBy } = req.body;

    if (!key || !namespace || !languageCode || !value || !modifiedBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: key, namespace, languageCode, value, modifiedBy'
      });
    }

    const translation = await i18nService.createTranslation({
      key,
      namespace,
      languageCode,
      value,
      pluralForms,
      context,
      modifiedBy
    });

    res.status(201).json({ success: true, translation });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PATCH /api/i18n/translations/:translationId
 * Update translation
 */
router.patch('/translations/:translationId', async (req: Request, res: Response) => {
  try {
    const { translationId } = req.params;
    const { value, pluralForms, modifiedBy } = req.body;

    if (!value || !modifiedBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: value, modifiedBy'
      });
    }

    const translation = await i18nService.updateTranslation(translationId, {
      value,
      pluralForms,
      modifiedBy
    });

    res.json({ success: true, translation });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/i18n/translations
 * Get translations
 */
router.get('/translations', async (req: Request, res: Response) => {
  try {
    const { languageCode, namespace, keys } = req.query;

    if (!languageCode) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: languageCode'
      });
    }

    const translations = await i18nService.getTranslations({
      languageCode: languageCode as string,
      namespace: namespace as string,
      keys: keys ? (keys as string).split(',') : undefined
    });

    res.json({ success: true, count: translations.length, translations });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/i18n/translate
 * Translate a key
 */
router.post('/translate', async (req: Request, res: Response) => {
  try {
    const { key, languageCode, namespace, count, variables } = req.body;

    if (!key || !languageCode) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: key, languageCode'
      });
    }

    const translation = await i18nService.translate(key, languageCode, {
      namespace,
      count,
      variables
    });

    res.json({ success: true, translation });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Translation Statistics Endpoints
// ============================================================================

/**
 * GET /api/i18n/languages/:code/stats
 * Get translation statistics for language
 */
router.get('/languages/:code/stats', async (req: Request, res: Response) => {
  try {
    const { code } = req.params;

    const stats = await i18nService.getTranslationStats(code);
    res.json({ success: true, stats });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/i18n/languages/:code/update-completeness
 * Update language completeness
 */
router.post('/languages/:code/update-completeness', async (req: Request, res: Response) => {
  try {
    const { code } = req.params;

    await i18nService.updateLanguageCompleteness(code);
    res.json({ success: true, message: 'Completeness updated' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Translation Import/Export Endpoints
// ============================================================================

/**
 * POST /api/i18n/export
 * Export translations
 */
router.post('/export', async (req: Request, res: Response) => {
  try {
    const { languageCode, namespace, format, requestedBy } = req.body;

    if (!languageCode || !format || !requestedBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: languageCode, format, requestedBy'
      });
    }

    const exportJob = await i18nService.exportTranslations({
      languageCode,
      namespace,
      format,
      requestedBy
    });

    res.status(201).json({ success: true, export: exportJob });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/i18n/exports
 * List translation exports
 */
router.get('/exports', async (req: Request, res: Response) => {
  try {
    const { languageCode } = req.query;

    const exports = await i18nService.listTranslationExports(languageCode as string);
    res.json({ success: true, count: exports.length, exports });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/i18n/import
 * Import translations
 */
router.post('/import', async (req: Request, res: Response) => {
  try {
    const { languageCode, namespace, format, fileUrl, importedBy } = req.body;

    if (!languageCode || !namespace || !format || !fileUrl || !importedBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: languageCode, namespace, format, fileUrl, importedBy'
      });
    }

    const importJob = await i18nService.importTranslations({
      languageCode,
      namespace,
      format,
      fileUrl,
      importedBy
    });

    res.status(201).json({ success: true, import: importJob });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/i18n/imports
 * List translation imports
 */
router.get('/imports', async (req: Request, res: Response) => {
  try {
    const { languageCode } = req.query;

    const imports = await i18nService.listTranslationImports(languageCode as string);
    res.json({ success: true, count: imports.length, imports });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// User Localization Settings Endpoints
// ============================================================================

/**
 * POST /api/i18n/users/:userId/settings
 * Set user localization settings
 */
router.post('/users/:userId/settings', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const {
      languageCode,
      localeCode,
      timezone,
      dateFormat,
      timeFormat,
      numberFormat,
      currency
    } = req.body;

    if (!languageCode || !localeCode || !timezone) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: languageCode, localeCode, timezone'
      });
    }

    const settings = await i18nService.setUserLocalizationSettings({
      userId,
      languageCode,
      localeCode,
      timezone,
      dateFormat,
      timeFormat,
      numberFormat,
      currency
    });

    res.json({ success: true, settings });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/i18n/users/:userId/settings
 * Get user localization settings
 */
router.get('/users/:userId/settings', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    const settings = await i18nService.getUserLocalizationSettings(userId);
    if (!settings) {
      return res.status(404).json({ success: false, error: 'Settings not found' });
    }

    res.json({ success: true, settings });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Cache Management Endpoint
// ============================================================================

/**
 * POST /api/i18n/clear-cache
 * Clear translation cache
 */
router.post('/clear-cache', async (req: Request, res: Response) => {
  try {
    const { languageCode } = req.body;

    i18nService.clearCache(languageCode);
    res.json({ success: true, message: 'Cache cleared' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Health Check Endpoint
// ============================================================================

/**
 * GET /api/i18n/health
 * Health check endpoint
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    module: 'i18n',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      languages: 'available',
      locales: 'available',
      translations: 'available',
      translationKeys: 'available',
      import: 'available',
      export: 'available',
      userSettings: 'available',
      cache: 'available'
    }
  });
});

export default router;
