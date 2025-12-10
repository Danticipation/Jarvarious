import Airtable from 'airtable';

// Initialize Airtable
const base = new Airtable({
  apiKey: process.env.AIRTABLE_API_KEY
}).base(process.env.COMMAND_CENTER_BASE_ID!);

// ============================================================================
// Type Definitions
// ============================================================================

export interface Language {
  id: string;
  code: string; // ISO 639-1 (e.g., 'en', 'es', 'fr')
  name: string; // English name (e.g., 'English', 'Spanish')
  nativeName: string; // Native name (e.g., 'English', 'Español')
  direction: 'ltr' | 'rtl';
  isActive: boolean;
  isDefault: boolean;
  completeness: number; // 0-100%
  createdAt: string;
  updatedAt: string;
}

export interface Locale {
  id: string;
  code: string; // e.g., 'en-US', 'es-ES', 'fr-FR'
  languageCode: string;
  countryCode: string; // ISO 3166-1 alpha-2
  name: string;
  nativeName: string;
  dateFormat: string;
  timeFormat: string;
  numberFormat: NumberFormat;
  currency: CurrencyFormat;
  firstDayOfWeek: number; // 0 = Sunday, 1 = Monday, etc.
  timezone: string;
  isActive: boolean;
  createdAt: string;
}

export interface NumberFormat {
  decimalSeparator: string;
  thousandsSeparator: string;
  decimalPlaces: number;
}

export interface CurrencyFormat {
  code: string; // ISO 4217 (e.g., 'USD', 'EUR')
  symbol: string;
  position: 'before' | 'after';
  spaceBetween: boolean;
}

export interface Translation {
  id: string;
  key: string; // e.g., 'common.welcome', 'errors.not_found'
  namespace: string; // e.g., 'common', 'errors', 'dashboard'
  languageCode: string;
  value: string;
  pluralForms?: PluralForms;
  context?: string; // Additional context for translators
  lastModifiedBy?: string;
  lastModifiedAt: string;
  createdAt: string;
}

export interface PluralForms {
  zero?: string;
  one?: string;
  two?: string;
  few?: string;
  many?: string;
  other: string;
}

export interface TranslationKey {
  id: string;
  key: string;
  namespace: string;
  defaultValue: string;
  description?: string;
  context?: string;
  tags: string[];
  isPluralizable: boolean;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface TranslationStats {
  languageCode: string;
  totalKeys: number;
  translatedKeys: number;
  untranslatedKeys: number;
  completeness: number; // percentage
  lastUpdated: string;
}

export interface TranslationExport {
  id: string;
  languageCode: string;
  namespace?: string;
  format: 'json' | 'csv' | 'po' | 'xliff';
  requestedBy: string;
  requestedAt: string;
  status: 'pending' | 'completed' | 'failed';
  downloadUrl?: string;
  completedAt?: string;
  error?: string;
}

export interface TranslationImport {
  id: string;
  languageCode: string;
  namespace: string;
  format: 'json' | 'csv' | 'po' | 'xliff';
  fileUrl: string;
  importedBy: string;
  importedAt: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  keysImported: number;
  keysUpdated: number;
  keysFailed: number;
  errors: string[];
  completedAt?: string;
}

export interface LocalizationSettings {
  id: string;
  userId: string;
  languageCode: string;
  localeCode: string;
  timezone: string;
  dateFormat: string;
  timeFormat: string;
  numberFormat: string;
  currency: string;
  updatedAt: string;
}

// ============================================================================
// i18n Service
// ============================================================================

class I18nService {
  private base = base;
  private translationCache: Map<string, Map<string, Translation>> = new Map();

  // ==========================================================================
  // Language Management
  // ==========================================================================

  async createLanguage(params: {
    code: string;
    name: string;
    nativeName: string;
    direction: 'ltr' | 'rtl';
    isDefault?: boolean;
  }): Promise<Language> {
    const now = new Date().toISOString();

    const record = await this.base('Languages').create({
      code: params.code,
      name: params.name,
      nativeName: params.nativeName,
      direction: params.direction,
      isActive: true,
      isDefault: params.isDefault || false,
      completeness: 0,
      createdAt: now,
      updatedAt: now
    });

    return this.formatLanguageRecord(record);
  }

  async listLanguages(activeOnly: boolean = true): Promise<Language[]> {
    const filterFormula = activeOnly ? '{isActive} = TRUE()' : undefined;

    const records = await this.base('Languages')
      .select({
        filterByFormula,
        sort: [{ field: 'name', direction: 'asc' }]
      })
      .all();

    return records.map(record => this.formatLanguageRecord(record));
  }

  async getLanguage(code: string): Promise<Language | null> {
    const records = await this.base('Languages')
      .select({
        filterByFormula: `{code} = '${code}'`,
        maxRecords: 1
      })
      .all();

    return records.length > 0 ? this.formatLanguageRecord(records[0]) : null;
  }

  async updateLanguage(
    code: string,
    params: {
      name?: string;
      nativeName?: string;
      isActive?: boolean;
      isDefault?: boolean;
    }
  ): Promise<Language> {
    const language = await this.getLanguage(code);
    if (!language) throw new Error('Language not found');

    const updateData: any = {
      updatedAt: new Date().toISOString()
    };

    if (params.name) updateData.name = params.name;
    if (params.nativeName) updateData.nativeName = params.nativeName;
    if (params.isActive !== undefined) updateData.isActive = params.isActive;
    if (params.isDefault !== undefined) updateData.isDefault = params.isDefault;

    const record = await this.base('Languages').update(language.id, updateData);
    return this.formatLanguageRecord(record);
  }

  // ==========================================================================
  // Locale Management
  // ==========================================================================

  async createLocale(params: {
    code: string;
    languageCode: string;
    countryCode: string;
    name: string;
    nativeName: string;
    dateFormat: string;
    timeFormat: string;
    numberFormat: NumberFormat;
    currency: CurrencyFormat;
    firstDayOfWeek: number;
    timezone: string;
  }): Promise<Locale> {
    const record = await this.base('Locales').create({
      code: params.code,
      languageCode: params.languageCode,
      countryCode: params.countryCode,
      name: params.name,
      nativeName: params.nativeName,
      dateFormat: params.dateFormat,
      timeFormat: params.timeFormat,
      numberFormat: JSON.stringify(params.numberFormat),
      currency: JSON.stringify(params.currency),
      firstDayOfWeek: params.firstDayOfWeek,
      timezone: params.timezone,
      isActive: true,
      createdAt: new Date().toISOString()
    });

    return this.formatLocaleRecord(record);
  }

  async listLocales(languageCode?: string): Promise<Locale[]> {
    const filterFormula = languageCode ? `{languageCode} = '${languageCode}'` : undefined;

    const records = await this.base('Locales')
      .select({
        filterByFormula,
        sort: [{ field: 'name', direction: 'asc' }]
      })
      .all();

    return records.map(record => this.formatLocaleRecord(record));
  }

  // ==========================================================================
  // Translation Key Management
  // ==========================================================================

  async createTranslationKey(params: {
    key: string;
    namespace: string;
    defaultValue: string;
    description?: string;
    context?: string;
    tags?: string[];
    isPluralizable?: boolean;
    createdBy: string;
  }): Promise<TranslationKey> {
    const now = new Date().toISOString();

    const record = await this.base('TranslationKeys').create({
      key: params.key,
      namespace: params.namespace,
      defaultValue: params.defaultValue,
      description: params.description,
      context: params.context,
      tags: params.tags || [],
      isPluralizable: params.isPluralizable || false,
      createdBy: params.createdBy,
      createdAt: now,
      updatedAt: now
    });

    return this.formatTranslationKeyRecord(record);
  }

  async listTranslationKeys(params?: {
    namespace?: string;
    tags?: string[];
    limit?: number;
  }): Promise<TranslationKey[]> {
    const filters: string[] = [];
    if (params?.namespace) filters.push(`{namespace} = '${params.namespace}'`);

    const filterFormula = filters.length > 0 ? `AND(${filters.join(', ')})` : undefined;

    const records = await this.base('TranslationKeys')
      .select({
        filterByFormula,
        maxRecords: params?.limit || 1000,
        sort: [{ field: 'key', direction: 'asc' }]
      })
      .all();

    return records.map(record => this.formatTranslationKeyRecord(record));
  }

  // ==========================================================================
  // Translation Management
  // ==========================================================================

  async createTranslation(params: {
    key: string;
    namespace: string;
    languageCode: string;
    value: string;
    pluralForms?: PluralForms;
    context?: string;
    modifiedBy: string;
  }): Promise<Translation> {
    const now = new Date().toISOString();

    const record = await this.base('Translations').create({
      key: params.key,
      namespace: params.namespace,
      languageCode: params.languageCode,
      value: params.value,
      pluralForms: params.pluralForms ? JSON.stringify(params.pluralForms) : undefined,
      context: params.context,
      lastModifiedBy: params.modifiedBy,
      lastModifiedAt: now,
      createdAt: now
    });

    // Clear cache for this language
    this.translationCache.delete(params.languageCode);

    return this.formatTranslationRecord(record);
  }

  async updateTranslation(
    translationId: string,
    params: {
      value: string;
      pluralForms?: PluralForms;
      modifiedBy: string;
    }
  ): Promise<Translation> {
    const record = await this.base('Translations').update(translationId, {
      value: params.value,
      pluralForms: params.pluralForms ? JSON.stringify(params.pluralForms) : undefined,
      lastModifiedBy: params.modifiedBy,
      lastModifiedAt: new Date().toISOString()
    });

    // Clear cache
    this.translationCache.delete(record.fields.languageCode);

    return this.formatTranslationRecord(record);
  }

  async getTranslations(params: {
    languageCode: string;
    namespace?: string;
    keys?: string[];
  }): Promise<Translation[]> {
    // Check cache first
    const cacheKey = `${params.languageCode}:${params.namespace || 'all'}`;
    const cached = this.translationCache.get(cacheKey);
    if (cached && !params.keys) {
      return Array.from(cached.values());
    }

    const filters: string[] = [`{languageCode} = '${params.languageCode}'`];
    if (params.namespace) filters.push(`{namespace} = '${params.namespace}'`);

    const filterFormula = `AND(${filters.join(', ')})`;

    const records = await this.base('Translations')
      .select({
        filterByFormula
      })
      .all();

    const translations = records.map(record => this.formatTranslationRecord(record));

    // Cache translations
    const translationMap = new Map<string, Translation>();
    translations.forEach(t => translationMap.set(t.key, t));
    this.translationCache.set(cacheKey, translationMap);

    // Filter by specific keys if requested
    if (params.keys) {
      return translations.filter(t => params.keys!.includes(t.key));
    }

    return translations;
  }

  async translate(
    key: string,
    languageCode: string,
    params?: {
      namespace?: string;
      count?: number;
      variables?: Record<string, any>;
    }
  ): Promise<string> {
    const namespace = params?.namespace || 'common';
    const cacheKey = `${languageCode}:${namespace}`;

    // Load translations from cache or database
    let translationMap = this.translationCache.get(cacheKey);
    if (!translationMap) {
      const translations = await this.getTranslations({ languageCode, namespace });
      translationMap = new Map(translations.map(t => [t.key, t]));
      this.translationCache.set(cacheKey, translationMap);
    }

    const translation = translationMap.get(key);
    if (!translation) {
      return key; // Return key if translation not found
    }

    let value = translation.value;

    // Handle pluralization
    if (params?.count !== undefined && translation.pluralForms) {
      value = this.getPluralForm(translation.pluralForms, params.count, languageCode);
    }

    // Handle variable substitution
    if (params?.variables) {
      value = this.substituteVariables(value, params.variables);
    }

    return value;
  }

  private getPluralForm(pluralForms: PluralForms, count: number, languageCode: string): string {
    // Simplified plural rules - in production, use a proper library like plurals-cldr
    if (count === 0 && pluralForms.zero) return pluralForms.zero;
    if (count === 1 && pluralForms.one) return pluralForms.one;
    if (count === 2 && pluralForms.two) return pluralForms.two;
    return pluralForms.other;
  }

  private substituteVariables(value: string, variables: Record<string, any>): string {
    return value.replace(/\{\{(\w+)\}\}/g, (match, key) => {
      return variables[key] !== undefined ? String(variables[key]) : match;
    });
  }

  // ==========================================================================
  // Translation Statistics
  // ==========================================================================

  async getTranslationStats(languageCode: string): Promise<TranslationStats> {
    // Get all translation keys
    const allKeys = await this.listTranslationKeys();
    const totalKeys = allKeys.length;

    // Get translations for this language
    const translations = await this.getTranslations({ languageCode });
    const translatedKeys = translations.length;

    const untranslatedKeys = totalKeys - translatedKeys;
    const completeness = totalKeys > 0 ? Math.round((translatedKeys / totalKeys) * 100) : 0;

    return {
      languageCode,
      totalKeys,
      translatedKeys,
      untranslatedKeys,
      completeness,
      lastUpdated: new Date().toISOString()
    };
  }

  async updateLanguageCompleteness(languageCode: string): Promise<void> {
    const stats = await this.getTranslationStats(languageCode);
    const language = await this.getLanguage(languageCode);

    if (language) {
      await this.base('Languages').update(language.id, {
        completeness: stats.completeness,
        updatedAt: new Date().toISOString()
      });
    }
  }

  // ==========================================================================
  // Translation Import/Export
  // ==========================================================================

  async exportTranslations(params: {
    languageCode: string;
    namespace?: string;
    format: 'json' | 'csv' | 'po' | 'xliff';
    requestedBy: string;
  }): Promise<TranslationExport> {
    const record = await this.base('TranslationExports').create({
      languageCode: params.languageCode,
      namespace: params.namespace,
      format: params.format,
      requestedBy: params.requestedBy,
      requestedAt: new Date().toISOString(),
      status: 'pending'
    });

    // Simulate async processing
    this.processTranslationExport(record.id, params);

    return this.formatTranslationExportRecord(record);
  }

  private async processTranslationExport(
    exportId: string,
    params: {
      languageCode: string;
      namespace?: string;
      format: string;
    }
  ): Promise<void> {
    try {
      // Simulate processing time
      await new Promise(resolve => setTimeout(resolve, 1000));

      const downloadUrl = `https://exports.yobot.com/i18n/${exportId}.${params.format}`;

      await this.base('TranslationExports').update(exportId, {
        status: 'completed',
        downloadUrl,
        completedAt: new Date().toISOString()
      });
    } catch (error: any) {
      await this.base('TranslationExports').update(exportId, {
        status: 'failed',
        error: error.message
      });
    }
  }

  async importTranslations(params: {
    languageCode: string;
    namespace: string;
    format: 'json' | 'csv' | 'po' | 'xliff';
    fileUrl: string;
    importedBy: string;
  }): Promise<TranslationImport> {
    const record = await this.base('TranslationImports').create({
      languageCode: params.languageCode,
      namespace: params.namespace,
      format: params.format,
      fileUrl: params.fileUrl,
      importedBy: params.importedBy,
      importedAt: new Date().toISOString(),
      status: 'pending',
      keysImported: 0,
      keysUpdated: 0,
      keysFailed: 0,
      errors: []
    });

    // Simulate async processing
    this.processTranslationImport(record.id);

    return this.formatTranslationImportRecord(record);
  }

  private async processTranslationImport(importId: string): Promise<void> {
    try {
      await this.base('TranslationImports').update(importId, {
        status: 'processing'
      });

      // Simulate processing
      await new Promise(resolve => setTimeout(resolve, 2000));

      const keysImported = Math.floor(Math.random() * 100) + 50;
      const keysUpdated = Math.floor(Math.random() * 20);

      await this.base('TranslationImports').update(importId, {
        status: 'completed',
        keysImported,
        keysUpdated,
        keysFailed: 0,
        completedAt: new Date().toISOString()
      });
    } catch (error: any) {
      await this.base('TranslationImports').update(importId, {
        status: 'failed',
        errors: [error.message]
      });
    }
  }

  async listTranslationExports(languageCode?: string): Promise<TranslationExport[]> {
    const filterFormula = languageCode ? `{languageCode} = '${languageCode}'` : undefined;

    const records = await this.base('TranslationExports')
      .select({
        filterByFormula,
        sort: [{ field: 'requestedAt', direction: 'desc' }]
      })
      .all();

    return records.map(record => this.formatTranslationExportRecord(record));
  }

  async listTranslationImports(languageCode?: string): Promise<TranslationImport[]> {
    const filterFormula = languageCode ? `{languageCode} = '${languageCode}'` : undefined;

    const records = await this.base('TranslationImports')
      .select({
        filterByFormula,
        sort: [{ field: 'importedAt', direction: 'desc' }]
      })
      .all();

    return records.map(record => this.formatTranslationImportRecord(record));
  }

  // ==========================================================================
  // User Localization Settings
  // ==========================================================================

  async setUserLocalizationSettings(params: {
    userId: string;
    languageCode: string;
    localeCode: string;
    timezone: string;
    dateFormat: string;
    timeFormat: string;
    numberFormat: string;
    currency: string;
  }): Promise<LocalizationSettings> {
    // Check if settings already exist
    const existing = await this.base('LocalizationSettings')
      .select({
        filterByFormula: `{userId} = '${params.userId}'`,
        maxRecords: 1
      })
      .all();

    const settingsData = {
      userId: params.userId,
      languageCode: params.languageCode,
      localeCode: params.localeCode,
      timezone: params.timezone,
      dateFormat: params.dateFormat,
      timeFormat: params.timeFormat,
      numberFormat: params.numberFormat,
      currency: params.currency,
      updatedAt: new Date().toISOString()
    };

    let record;
    if (existing.length > 0) {
      record = await this.base('LocalizationSettings').update(existing[0].id, settingsData);
    } else {
      record = await this.base('LocalizationSettings').create(settingsData);
    }

    return this.formatLocalizationSettingsRecord(record);
  }

  async getUserLocalizationSettings(userId: string): Promise<LocalizationSettings | null> {
    const records = await this.base('LocalizationSettings')
      .select({
        filterByFormula: `{userId} = '${userId}'`,
        maxRecords: 1
      })
      .all();

    return records.length > 0 ? this.formatLocalizationSettingsRecord(records[0]) : null;
  }

  // ==========================================================================
  // Helper Methods
  // ==========================================================================

  clearCache(languageCode?: string): void {
    if (languageCode) {
      // Clear cache for specific language
      for (const key of this.translationCache.keys()) {
        if (key.startsWith(`${languageCode}:`)) {
          this.translationCache.delete(key);
        }
      }
    } else {
      // Clear all cache
      this.translationCache.clear();
    }
  }

  private formatLanguageRecord(record: any): Language {
    return {
      id: record.id,
      code: record.fields.code,
      name: record.fields.name,
      nativeName: record.fields.nativeName,
      direction: record.fields.direction,
      isActive: record.fields.isActive,
      isDefault: record.fields.isDefault,
      completeness: record.fields.completeness || 0,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt
    };
  }

  private formatLocaleRecord(record: any): Locale {
    return {
      id: record.id,
      code: record.fields.code,
      languageCode: record.fields.languageCode,
      countryCode: record.fields.countryCode,
      name: record.fields.name,
      nativeName: record.fields.nativeName,
      dateFormat: record.fields.dateFormat,
      timeFormat: record.fields.timeFormat,
      numberFormat: JSON.parse(record.fields.numberFormat || '{}'),
      currency: JSON.parse(record.fields.currency || '{}'),
      firstDayOfWeek: record.fields.firstDayOfWeek,
      timezone: record.fields.timezone,
      isActive: record.fields.isActive,
      createdAt: record.fields.createdAt
    };
  }

  private formatTranslationKeyRecord(record: any): TranslationKey {
    return {
      id: record.id,
      key: record.fields.key,
      namespace: record.fields.namespace,
      defaultValue: record.fields.defaultValue,
      description: record.fields.description,
      context: record.fields.context,
      tags: record.fields.tags || [],
      isPluralizable: record.fields.isPluralizable,
      createdBy: record.fields.createdBy,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt
    };
  }

  private formatTranslationRecord(record: any): Translation {
    return {
      id: record.id,
      key: record.fields.key,
      namespace: record.fields.namespace,
      languageCode: record.fields.languageCode,
      value: record.fields.value,
      pluralForms: record.fields.pluralForms ? JSON.parse(record.fields.pluralForms) : undefined,
      context: record.fields.context,
      lastModifiedBy: record.fields.lastModifiedBy,
      lastModifiedAt: record.fields.lastModifiedAt,
      createdAt: record.fields.createdAt
    };
  }

  private formatTranslationExportRecord(record: any): TranslationExport {
    return {
      id: record.id,
      languageCode: record.fields.languageCode,
      namespace: record.fields.namespace,
      format: record.fields.format,
      requestedBy: record.fields.requestedBy,
      requestedAt: record.fields.requestedAt,
      status: record.fields.status,
      downloadUrl: record.fields.downloadUrl,
      completedAt: record.fields.completedAt,
      error: record.fields.error
    };
  }

  private formatTranslationImportRecord(record: any): TranslationImport {
    return {
      id: record.id,
      languageCode: record.fields.languageCode,
      namespace: record.fields.namespace,
      format: record.fields.format,
      fileUrl: record.fields.fileUrl,
      importedBy: record.fields.importedBy,
      importedAt: record.fields.importedAt,
      status: record.fields.status,
      keysImported: record.fields.keysImported || 0,
      keysUpdated: record.fields.keysUpdated || 0,
      keysFailed: record.fields.keysFailed || 0,
      errors: record.fields.errors || [],
      completedAt: record.fields.completedAt
    };
  }

  private formatLocalizationSettingsRecord(record: any): LocalizationSettings {
    return {
      id: record.id,
      userId: record.fields.userId,
      languageCode: record.fields.languageCode,
      localeCode: record.fields.localeCode,
      timezone: record.fields.timezone,
      dateFormat: record.fields.dateFormat,
      timeFormat: record.fields.timeFormat,
      numberFormat: record.fields.numberFormat,
      currency: record.fields.currency,
      updatedAt: record.fields.updatedAt
    };
  }
}

export const i18nService = new I18nService();
