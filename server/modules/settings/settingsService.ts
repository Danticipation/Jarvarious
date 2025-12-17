import Airtable from "airtable";

// ============================================================================
// TypeScript Interfaces
// ============================================================================

export interface SystemSetting {
  id: string;
  key: string;
  value: any;
  type: SettingType;
  category: SettingCategory;
  isPublic: boolean;
  isEditable: boolean;
  description?: string;
  validationRules?: ValidationRule[];
  metadata?: Record<string, any>;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export type SettingType =
  | 'string'
  | 'number'
  | 'boolean'
  | 'json'
  | 'array'
  | 'secret';

export type SettingCategory =
  | 'system'
  | 'security'
  | 'api'
  | 'email'
  | 'storage'
  | 'billing'
  | 'features'
  | 'ui'
  | 'custom';

export interface ValidationRule {
  type: 'required' | 'min' | 'max' | 'pattern' | 'enum';
  value: any;
  message?: string;
}

export interface UserPreference {
  id: string;
  userId: string;
  key: string;
  value: any;
  category: PreferenceCategory;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export type PreferenceCategory =
  | 'general'
  | 'notifications'
  | 'appearance'
  | 'privacy'
  | 'accessibility'
  | 'integrations'
  | 'custom';

export interface FeatureFlag {
  id: string;
  key: string;
  enabled: boolean;
  description?: string;
  rolloutPercentage?: number; // 0-100
  userWhitelist?: string[];
  userBlacklist?: string[];
  startDate?: string;
  endDate?: string;
  metadata?: Record<string, any>;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface APIConfiguration {
  id: string;
  service: string;
  endpoint: string;
  apiKey?: string;
  apiSecret?: string;
  config: Record<string, any>;
  enabled: boolean;
  rateLimit?: RateLimit;
  timeout?: number; // milliseconds
  retryPolicy?: RetryPolicy;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface RateLimit {
  maxRequests: number;
  windowMs: number;
}

export interface RetryPolicy {
  maxRetries: number;
  retryDelay: number;
  backoffMultiplier?: number;
}

export interface NotificationPreference {
  id: string;
  userId: string;
  channel: NotificationChannel;
  enabled: boolean;
  eventTypes: string[];
  quietHours?: QuietHours;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export type NotificationChannel =
  | 'email'
  | 'sms'
  | 'push'
  | 'slack'
  | 'teams'
  | 'in_app';

export interface QuietHours {
  enabled: boolean;
  startTime: string; // HH:mm
  endTime: string; // HH:mm
  timezone: string;
  daysOfWeek: number[]; // 0-6 (Sunday-Saturday)
}

export interface ThemeSettings {
  id: string;
  userId?: string; // null for system default
  name: string;
  primaryColor: string;
  secondaryColor: string;
  backgroundColor: string;
  textColor: string;
  mode: 'light' | 'dark' | 'auto';
  font?: string;
  customCSS?: string;
  isDefault: boolean;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface ConfigurationHistory {
  id: string;
  entityType: 'system_setting' | 'user_preference' | 'feature_flag' | 'api_config';
  entityId: string;
  key: string;
  oldValue: any;
  newValue: any;
  changedBy: string;
  changeReason?: string;
  timestamp: string;
}

// ============================================================================
// Service Implementation
// ============================================================================

class SettingsService {
  private base: Airtable.Base;
  private settingsCache: Map<string, { data: SystemSetting[]; timestamp: number }> = new Map();
  private preferencesCache: Map<string, { data: UserPreference[]; timestamp: number }> = new Map();
  private featureFlagsCache: Map<string, { data: FeatureFlag[]; timestamp: number }> = new Map();
  private CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  constructor() {
    if (!process.env.AIRTABLE_API_KEY || !process.env.AIRTABLE_BASE_ID) {
      throw new Error("Airtable credentials not configured");
    }
    this.base = new Airtable({ apiKey: process.env.AIRTABLE_API_KEY }).base(
      process.env.AIRTABLE_BASE_ID
    );
  }

  // ============================================================================
  // System Settings
  // ============================================================================

  async createSystemSetting(data: {
    key: string;
    value: any;
    type: SettingType;
    category: SettingCategory;
    isPublic?: boolean;
    isEditable?: boolean;
    description?: string;
    validationRules?: ValidationRule[];
    metadata?: Record<string, any>;
    updatedBy?: string;
  }): Promise<SystemSetting> {
    const now = new Date().toISOString();
    const record = await this.base("SystemSettings").create({
      key: data.key,
      value: JSON.stringify(data.value),
      type: data.type,
      category: data.category,
      isPublic: data.isPublic ?? false,
      isEditable: data.isEditable ?? true,
      description: data.description,
      validationRules: JSON.stringify(data.validationRules || []),
      metadata: JSON.stringify(data.metadata || {}),
      updatedBy: data.updatedBy,
      createdAt: now,
      updatedAt: now
    });

    this.invalidateCache('settings');
    return this.mapRecordToSystemSetting(record);
  }

  async getSystemSetting(key: string): Promise<SystemSetting | null> {
    const records = await this.base("SystemSettings")
      .select({
        filterByFormula: `{key} = '${key}'`,
        maxRecords: 1
      })
      .all();

    return records.length > 0 ? this.mapRecordToSystemSetting(records[0]) : null;
  }

  async listSystemSettings(filters?: {
    category?: SettingCategory;
    isPublic?: boolean;
  }): Promise<SystemSetting[]> {
    const cacheKey = `settings-${JSON.stringify(filters)}`;
    const cached = this.settingsCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    const filterFormulas: string[] = [];
    if (filters?.category) filterFormulas.push(`{category} = '${filters.category}'`);
    if (filters?.isPublic !== undefined) {
      filterFormulas.push(`{isPublic} = ${filters.isPublic ? 'TRUE()' : 'FALSE()'}`);
    }

    const records = await this.base("SystemSettings")
      .select({
        filterByFormula: filterFormulas.length > 0 ? `AND(${filterFormulas.join(', ')})` : '',
        sort: [{ field: "key", direction: "asc" }]
      })
      .all();

    const settings = records.map(r => this.mapRecordToSystemSetting(r));
    this.settingsCache.set(cacheKey, { data: settings, timestamp: Date.now() });
    return settings;
  }

  async updateSystemSetting(
    key: string,
    value: any,
    updatedBy?: string
  ): Promise<SystemSetting> {
    const setting = await this.getSystemSetting(key);
    if (!setting) throw new Error('Setting not found');
    if (!setting.isEditable) throw new Error('Setting is not editable');

    // Log change history
    await this.logConfigurationChange({
      entityType: 'system_setting',
      entityId: setting.id,
      key,
      oldValue: setting.value,
      newValue: value,
      changedBy: updatedBy || 'system'
    });

    const record = await this.base("SystemSettings").update(setting.id, {
      value: JSON.stringify(value),
      updatedBy,
      updatedAt: new Date().toISOString()
    });

    this.invalidateCache('settings');
    return this.mapRecordToSystemSetting(record);
  }

  async deleteSystemSetting(key: string): Promise<void> {
    const setting = await this.getSystemSetting(key);
    if (!setting) throw new Error('Setting not found');

    await this.base("SystemSettings").destroy(setting.id);
    this.invalidateCache('settings');
  }

  // ============================================================================
  // User Preferences
  // ============================================================================

  async setUserPreference(data: {
    userId: string;
    key: string;
    value: any;
    category?: PreferenceCategory;
    metadata?: Record<string, any>;
  }): Promise<UserPreference> {
    // Check if preference exists
    const existing = await this.getUserPreference(data.userId, data.key);

    if (existing) {
      // Update existing
      const record = await this.base("UserPreferences").update(existing.id, {
        value: JSON.stringify(data.value),
        category: data.category || existing.category,
        metadata: JSON.stringify(data.metadata || existing.metadata),
        updatedAt: new Date().toISOString()
      });
      this.invalidateCache('preferences');
      return this.mapRecordToUserPreference(record);
    } else {
      // Create new
      const now = new Date().toISOString();
      const record = await this.base("UserPreferences").create({
        userId: data.userId,
        key: data.key,
        value: JSON.stringify(data.value),
        category: data.category || 'general',
        metadata: JSON.stringify(data.metadata || {}),
        createdAt: now,
        updatedAt: now
      });
      this.invalidateCache('preferences');
      return this.mapRecordToUserPreference(record);
    }
  }

  async getUserPreference(userId: string, key: string): Promise<UserPreference | null> {
    const records = await this.base("UserPreferences")
      .select({
        filterByFormula: `AND({userId} = '${userId}', {key} = '${key}')`,
        maxRecords: 1
      })
      .all();

    return records.length > 0 ? this.mapRecordToUserPreference(records[0]) : null;
  }

  async listUserPreferences(userId: string, category?: PreferenceCategory): Promise<UserPreference[]> {
    const cacheKey = `preferences-${userId}-${category}`;
    const cached = this.preferencesCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    const filterFormulas = [`{userId} = '${userId}'`];
    if (category) filterFormulas.push(`{category} = '${category}'`);

    const records = await this.base("UserPreferences")
      .select({
        filterByFormula: `AND(${filterFormulas.join(', ')})`,
        sort: [{ field: "key", direction: "asc" }]
      })
      .all();

    const preferences = records.map(r => this.mapRecordToUserPreference(r));
    this.preferencesCache.set(cacheKey, { data: preferences, timestamp: Date.now() });
    return preferences;
  }

  async deleteUserPreference(userId: string, key: string): Promise<void> {
    const preference = await this.getUserPreference(userId, key);
    if (!preference) throw new Error('Preference not found');

    await this.base("UserPreferences").destroy(preference.id);
    this.invalidateCache('preferences');
  }

  // ============================================================================
  // Feature Flags
  // ============================================================================

  async createFeatureFlag(data: {
    key: string;
    enabled: boolean;
    description?: string;
    rolloutPercentage?: number;
    userWhitelist?: string[];
    userBlacklist?: string[];
    startDate?: string;
    endDate?: string;
    metadata?: Record<string, any>;
    createdBy: string;
  }): Promise<FeatureFlag> {
    const now = new Date().toISOString();
    const record = await this.base("FeatureFlags").create({
      key: data.key,
      enabled: data.enabled,
      description: data.description,
      rolloutPercentage: data.rolloutPercentage,
      userWhitelist: JSON.stringify(data.userWhitelist || []),
      userBlacklist: JSON.stringify(data.userBlacklist || []),
      startDate: data.startDate,
      endDate: data.endDate,
      metadata: JSON.stringify(data.metadata || {}),
      createdBy: data.createdBy,
      createdAt: now,
      updatedAt: now
    });

    this.invalidateCache('featureFlags');
    return this.mapRecordToFeatureFlag(record);
  }

  async getFeatureFlag(key: string): Promise<FeatureFlag | null> {
    const records = await this.base("FeatureFlags")
      .select({
        filterByFormula: `{key} = '${key}'`,
        maxRecords: 1
      })
      .all();

    return records.length > 0 ? this.mapRecordToFeatureFlag(records[0]) : null;
  }

  async isFeatureEnabled(key: string, userId?: string): Promise<boolean> {
    const flag = await this.getFeatureFlag(key);
    if (!flag) return false;

    // Check if flag is globally disabled
    if (!flag.enabled) return false;

    // Check date range
    const now = new Date();
    if (flag.startDate && new Date(flag.startDate) > now) return false;
    if (flag.endDate && new Date(flag.endDate) < now) return false;

    // Check user-specific rules
    if (userId) {
      if (flag.userBlacklist?.includes(userId)) return false;
      if (flag.userWhitelist?.includes(userId)) return true;

      // Check rollout percentage
      if (flag.rolloutPercentage !== undefined && flag.rolloutPercentage < 100) {
        const hash = this.hashUserId(userId);
        return hash < flag.rolloutPercentage;
      }
    }

    return true;
  }

  async listFeatureFlags(): Promise<FeatureFlag[]> {
    const cacheKey = 'featureFlags-all';
    const cached = this.featureFlagsCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    const records = await this.base("FeatureFlags")
      .select({
        sort: [{ field: "key", direction: "asc" }]
      })
      .all();

    const flags = records.map(r => this.mapRecordToFeatureFlag(r));
    this.featureFlagsCache.set(cacheKey, { data: flags, timestamp: Date.now() });
    return flags;
  }

  async updateFeatureFlag(key: string, updates: Partial<FeatureFlag>): Promise<FeatureFlag> {
    const flag = await this.getFeatureFlag(key);
    if (!flag) throw new Error('Feature flag not found');

    const updateData: any = {
      updatedAt: new Date().toISOString()
    };

    if (updates.enabled !== undefined) updateData.enabled = updates.enabled;
    if (updates.description !== undefined) updateData.description = updates.description;
    if (updates.rolloutPercentage !== undefined) updateData.rolloutPercentage = updates.rolloutPercentage;
    if (updates.userWhitelist !== undefined) updateData.userWhitelist = JSON.stringify(updates.userWhitelist);
    if (updates.userBlacklist !== undefined) updateData.userBlacklist = JSON.stringify(updates.userBlacklist);
    if (updates.startDate !== undefined) updateData.startDate = updates.startDate;
    if (updates.endDate !== undefined) updateData.endDate = updates.endDate;
    if (updates.metadata !== undefined) updateData.metadata = JSON.stringify(updates.metadata);

    const record = await this.base("FeatureFlags").update(flag.id, updateData);
    this.invalidateCache('featureFlags');
    return this.mapRecordToFeatureFlag(record);
  }

  async deleteFeatureFlag(key: string): Promise<void> {
    const flag = await this.getFeatureFlag(key);
    if (!flag) throw new Error('Feature flag not found');

    await this.base("FeatureFlags").destroy(flag.id);
    this.invalidateCache('featureFlags');
  }

  // ============================================================================
  // Configuration History
  // ============================================================================

  private async logConfigurationChange(data: {
    entityType: 'system_setting' | 'user_preference' | 'feature_flag' | 'api_config';
    entityId: string;
    key: string;
    oldValue: any;
    newValue: any;
    changedBy: string;
    changeReason?: string;
  }): Promise<ConfigurationHistory> {
    const record = await this.base("ConfigurationHistory").create({
      entityType: data.entityType,
      entityId: data.entityId,
      key: data.key,
      oldValue: JSON.stringify(data.oldValue),
      newValue: JSON.stringify(data.newValue),
      changedBy: data.changedBy,
      changeReason: data.changeReason,
      timestamp: new Date().toISOString()
    });

    return this.mapRecordToConfigurationHistory(record);
  }

  async getConfigurationHistory(
    entityType: string,
    entityId: string,
    limit = 50
  ): Promise<ConfigurationHistory[]> {
    const records = await this.base("ConfigurationHistory")
      .select({
        filterByFormula: `AND({entityType} = '${entityType}', {entityId} = '${entityId}')`,
        sort: [{ field: "timestamp", direction: "desc" }],
        maxRecords: limit
      })
      .all();

    return records.map(r => this.mapRecordToConfigurationHistory(r));
  }

  // ============================================================================
  // Utilities
  // ============================================================================

  async clearCache(): Promise<void> {
    this.settingsCache.clear();
    this.preferencesCache.clear();
    this.featureFlagsCache.clear();
  }

  private invalidateCache(type: 'settings' | 'preferences' | 'featureFlags' | 'all'): void {
    if (type === 'settings' || type === 'all') {
      this.settingsCache.clear();
    }
    if (type === 'preferences' || type === 'all') {
      this.preferencesCache.clear();
    }
    if (type === 'featureFlags' || type === 'all') {
      this.featureFlagsCache.clear();
    }
  }

  private hashUserId(userId: string): number {
    let hash = 0;
    for (let i = 0; i < userId.length; i++) {
      hash = ((hash << 5) - hash) + userId.charCodeAt(i);
      hash = hash & hash;
    }
    return Math.abs(hash % 100);
  }

  private mapRecordToSystemSetting(record: any): SystemSetting {
    return {
      id: record.id,
      key: record.fields.key,
      value: record.fields.value ? JSON.parse(record.fields.value) : null,
      type: record.fields.type,
      category: record.fields.category,
      isPublic: record.fields.isPublic ?? false,
      isEditable: record.fields.isEditable ?? true,
      description: record.fields.description,
      validationRules: record.fields.validationRules ? JSON.parse(record.fields.validationRules) : [],
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {},
      updatedBy: record.fields.updatedBy,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt
    };
  }

  private mapRecordToUserPreference(record: any): UserPreference {
    return {
      id: record.id,
      userId: record.fields.userId,
      key: record.fields.key,
      value: record.fields.value ? JSON.parse(record.fields.value) : null,
      category: record.fields.category,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {},
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt
    };
  }

  private mapRecordToFeatureFlag(record: any): FeatureFlag {
    return {
      id: record.id,
      key: record.fields.key,
      enabled: record.fields.enabled ?? false,
      description: record.fields.description,
      rolloutPercentage: record.fields.rolloutPercentage,
      userWhitelist: record.fields.userWhitelist ? JSON.parse(record.fields.userWhitelist) : [],
      userBlacklist: record.fields.userBlacklist ? JSON.parse(record.fields.userBlacklist) : [],
      startDate: record.fields.startDate,
      endDate: record.fields.endDate,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {},
      createdBy: record.fields.createdBy,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt
    };
  }

  private mapRecordToConfigurationHistory(record: any): ConfigurationHistory {
    return {
      id: record.id,
      entityType: record.fields.entityType,
      entityId: record.fields.entityId,
      key: record.fields.key,
      oldValue: record.fields.oldValue ? JSON.parse(record.fields.oldValue) : null,
      newValue: record.fields.newValue ? JSON.parse(record.fields.newValue) : null,
      changedBy: record.fields.changedBy,
      changeReason: record.fields.changeReason,
      timestamp: record.fields.timestamp
    };
  }
}

export const settingsService = new SettingsService();
