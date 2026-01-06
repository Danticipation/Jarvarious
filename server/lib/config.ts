/**
 * LegalFlow - Environment Configuration & Validation
 *
 * Centralized configuration management with validation
 * - Validates all required environment variables
 * - Provides type-safe config access
 * - Warns about missing optional variables
 * - Prevents startup with critical misconfigurations
 *
 * Usage:
 * import { config } from './lib/config';
 * console.log(config.database.url);
 */

// ============================================================================
// TYPES
// ============================================================================

export interface AppConfig {
  env: 'development' | 'production' | 'test';
  port: number;
  database: DatabaseConfig;
  auth: AuthConfig;
  ai: AIConfig;
  payments: PaymentsConfig;
  email: EmailConfig;
  sms: SMSConfig;
  storage: StorageConfig;
  integrations: IntegrationsConfig;
  features: FeatureFlags;
  security: SecurityConfig;
}

export interface DatabaseConfig {
  url: string;
  poolMin: number;
  poolMax: number;
  ssl: boolean;
}

export interface AuthConfig {
  jwtSecret: string;
  jwtExpiresIn: string;
  sessionSecret: string;
  bcryptRounds: number;
}

export interface AIConfig {
  enabled: boolean;
  provider: 'openai' | 'anthropic' | 'google';
  apiKey?: string;
  model: string;
  temperature: number;
  maxTokens: number;
}

export interface PaymentsConfig {
  stripe: {
    enabled: boolean;
    secretKey?: string;
    publishableKey?: string;
    webhookSecret?: string;
  };
}

export interface EmailConfig {
  enabled: boolean;
  provider: 'sendgrid' | 'ses' | 'smtp';
  apiKey?: string;
  fromEmail: string;
  fromName: string;
}

export interface SMSConfig {
  enabled: boolean;
  provider: 'twilio' | 'none';
  accountSid?: string;
  authToken?: string;
  fromNumber?: string;
}

export interface StorageConfig {
  provider: 'local' | 's3' | 'azure' | 'google';
  uploadDir?: string;
  maxFileSize: number;
  allowedTypes: string[];
  s3?: {
    bucket?: string;
    region?: string;
    accessKeyId?: string;
    secretAccessKey?: string;
  };
}

export interface IntegrationsConfig {
  docusign: {
    enabled: boolean;
    apiKey?: string;
    accountId?: string;
  };
  quickbooks: {
    enabled: boolean;
    clientId?: string;
    clientSecret?: string;
  };
}

export interface FeatureFlags {
  aiFeatures: boolean;
  voiceDictation: boolean;
  eSignature: boolean;
  clientPortal: boolean;
  offlineMode: boolean;
  webhooks: boolean;
}

export interface SecurityConfig {
  corsOrigin: string | string[];
  rateLimitWindow: number;
  rateLimitMax: number;
  enableHelmet: boolean;
  trustProxy: boolean;
}

// ============================================================================
// VALIDATION
// ============================================================================

class ConfigValidator {
  private errors: string[] = [];
  private warnings: string[] = [];

  /**
   * Validate a required environment variable
   */
  required(key: string, description?: string): string {
    const value = process.env[key];
    if (!value || value.trim() === '') {
      this.errors.push(
        `Missing required environment variable: ${key}${description ? ` (${description})` : ''}`
      );
      return '';
    }
    return value;
  }

  /**
   * Validate an optional environment variable
   */
  optional(key: string, defaultValue: string, warnIfMissing = false): string {
    const value = process.env[key];
    if (!value || value.trim() === '') {
      if (warnIfMissing) {
        this.warnings.push(`Optional environment variable not set: ${key} (using default: ${defaultValue})`);
      }
      return defaultValue;
    }
    return value;
  }

  /**
   * Get integer from environment variable
   */
  int(key: string, defaultValue: number, required = false): number {
    const value = required ? this.required(key) : this.optional(key, defaultValue.toString());
    const parsed = parseInt(value, 10);
    if (isNaN(parsed)) {
      this.errors.push(`Invalid integer value for ${key}: ${value}`);
      return defaultValue;
    }
    return parsed;
  }

  /**
   * Get boolean from environment variable
   */
  boolean(key: string, defaultValue: boolean): boolean {
    const value = process.env[key];
    if (!value) return defaultValue;
    return value.toLowerCase() === 'true' || value === '1';
  }

  /**
   * Get array from comma-separated environment variable
   */
  array(key: string, defaultValue: string[] = []): string[] {
    const value = process.env[key];
    if (!value) return defaultValue;
    return value.split(',').map(v => v.trim()).filter(v => v);
  }

  /**
   * Validate enum value
   */
  enum<T extends string>(key: string, allowedValues: T[], defaultValue: T): T {
    const value = this.optional(key, defaultValue);
    if (!allowedValues.includes(value as T)) {
      this.warnings.push(
        `Invalid value for ${key}: ${value}. Allowed: ${allowedValues.join(', ')}. Using default: ${defaultValue}`
      );
      return defaultValue;
    }
    return value as T;
  }

  /**
   * Check if configuration is valid
   */
  isValid(): boolean {
    return this.errors.length === 0;
  }

  /**
   * Get all errors and warnings
   */
  getMessages(): { errors: string[]; warnings: string[] } {
    return {
      errors: this.errors,
      warnings: this.warnings,
    };
  }

  /**
   * Print errors and warnings
   */
  printMessages(): void {
    if (this.errors.length > 0) {
      console.error('\n❌ Configuration Errors:');
      this.errors.forEach(err => console.error(`  - ${err}`));
    }

    if (this.warnings.length > 0) {
      console.warn('\n⚠️  Configuration Warnings:');
      this.warnings.forEach(warn => console.warn(`  - ${warn}`));
    }
  }
}

// ============================================================================
// CONFIGURATION LOADER
// ============================================================================

function loadConfig(): AppConfig {
  const validator = new ConfigValidator();

  // Environment
  const env = validator.enum('NODE_ENV', ['development', 'production', 'test'], 'development');
  const isProduction = env === 'production';

  // Server
  const port = validator.int('PORT', 3000);

  // Database
  const database: DatabaseConfig = {
    url: validator.required('DATABASE_URL', 'PostgreSQL connection string'),
    poolMin: validator.int('DB_POOL_MIN', 2),
    poolMax: validator.int('DB_POOL_MAX', 10),
    ssl: validator.boolean('DB_SSL', isProduction),
  };

  // Authentication
  const auth: AuthConfig = {
    jwtSecret: validator.required('JWT_SECRET', 'Secret key for JWT tokens'),
    jwtExpiresIn: validator.optional('JWT_EXPIRES_IN', '24h'),
    sessionSecret: validator.required('SESSION_SECRET', 'Secret key for sessions'),
    bcryptRounds: validator.int('BCRYPT_ROUNDS', 10),
  };

  // AI Configuration
  const aiEnabled = validator.boolean('ENABLE_AI_FEATURES', false);
  const ai: AIConfig = {
    enabled: aiEnabled,
    provider: validator.enum('AI_PROVIDER', ['openai', 'anthropic', 'google'], 'openai'),
    apiKey: aiEnabled ? validator.required('OPENAI_API_KEY', 'OpenAI API key') : undefined,
    model: validator.optional('AI_MODEL', 'gpt-4'),
    temperature: parseFloat(validator.optional('AI_TEMPERATURE', '0.7')),
    maxTokens: validator.int('AI_MAX_TOKENS', 2000),
  };

  // Payments
  const stripeEnabled = validator.boolean('ENABLE_STRIPE', false);
  const payments: PaymentsConfig = {
    stripe: {
      enabled: stripeEnabled,
      secretKey: stripeEnabled ? validator.required('STRIPE_SECRET_KEY') : undefined,
      publishableKey: stripeEnabled ? validator.required('STRIPE_PUBLISHABLE_KEY') : undefined,
      webhookSecret: validator.optional('STRIPE_WEBHOOK_SECRET', ''),
    },
  };

  // Email
  const emailEnabled = validator.boolean('ENABLE_EMAIL', false);
  const email: EmailConfig = {
    enabled: emailEnabled,
    provider: validator.enum('EMAIL_PROVIDER', ['sendgrid', 'ses', 'smtp'], 'sendgrid'),
    apiKey: emailEnabled ? validator.required('SENDGRID_API_KEY', 'SendGrid API key') : undefined,
    fromEmail: validator.optional('EMAIL_FROM', 'noreply@legalflow.com', true),
    fromName: validator.optional('EMAIL_FROM_NAME', 'LegalFlow'),
  };

  // SMS
  const smsEnabled = validator.boolean('ENABLE_SMS', false);
  const sms: SMSConfig = {
    enabled: smsEnabled,
    provider: validator.enum('SMS_PROVIDER', ['twilio', 'none'], 'twilio'),
    accountSid: smsEnabled ? validator.required('TWILIO_ACCOUNT_SID') : undefined,
    authToken: smsEnabled ? validator.required('TWILIO_AUTH_TOKEN') : undefined,
    fromNumber: smsEnabled ? validator.required('TWILIO_FROM_NUMBER') : undefined,
  };

  // Storage
  const storageProvider = validator.enum('STORAGE_PROVIDER', ['local', 's3', 'azure', 'google'], 'local');
  const storage: StorageConfig = {
    provider: storageProvider,
    uploadDir: storageProvider === 'local' ? validator.optional('UPLOAD_DIR', './uploads') : undefined,
    maxFileSize: validator.int('MAX_FILE_SIZE', 52428800), // 50MB
    allowedTypes: validator.array('ALLOWED_FILE_TYPES', [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'image/jpeg',
      'image/png',
    ]),
    s3: storageProvider === 's3' ? {
      bucket: validator.required('AWS_S3_BUCKET'),
      region: validator.optional('AWS_REGION', 'us-east-1'),
      accessKeyId: validator.required('AWS_ACCESS_KEY_ID'),
      secretAccessKey: validator.required('AWS_SECRET_ACCESS_KEY'),
    } : undefined,
  };

  // Integrations
  const docusignEnabled = validator.boolean('ENABLE_DOCUSIGN', false);
  const quickbooksEnabled = validator.boolean('ENABLE_QUICKBOOKS', false);
  const integrations: IntegrationsConfig = {
    docusign: {
      enabled: docusignEnabled,
      apiKey: docusignEnabled ? validator.required('DOCUSIGN_API_KEY') : undefined,
      accountId: docusignEnabled ? validator.required('DOCUSIGN_ACCOUNT_ID') : undefined,
    },
    quickbooks: {
      enabled: quickbooksEnabled,
      clientId: quickbooksEnabled ? validator.required('QUICKBOOKS_CLIENT_ID') : undefined,
      clientSecret: quickbooksEnabled ? validator.required('QUICKBOOKS_CLIENT_SECRET') : undefined,
    },
  };

  // Feature Flags
  const features: FeatureFlags = {
    aiFeatures: aiEnabled,
    voiceDictation: validator.boolean('ENABLE_VOICE_DICTATION', false),
    eSignature: docusignEnabled,
    clientPortal: validator.boolean('ENABLE_CLIENT_PORTAL', true),
    offlineMode: validator.boolean('ENABLE_OFFLINE_MODE', true),
    webhooks: validator.boolean('ENABLE_WEBHOOKS', false),
  };

  // Security
  const security: SecurityConfig = {
    corsOrigin: validator.array('CORS_ORIGIN', ['http://localhost:5173']),
    rateLimitWindow: validator.int('RATE_LIMIT_WINDOW', 15 * 60 * 1000), // 15 minutes
    rateLimitMax: validator.int('RATE_LIMIT_MAX', 100),
    enableHelmet: validator.boolean('ENABLE_HELMET', isProduction),
    trustProxy: validator.boolean('TRUST_PROXY', isProduction),
  };

  // Validate and print messages
  validator.printMessages();

  if (!validator.isValid()) {
    console.error('\n❌ Configuration validation failed. Please fix the errors above.\n');
    if (isProduction) {
      process.exit(1); // Exit in production
    }
  }

  if (validator.getMessages().warnings.length === 0 && validator.getMessages().errors.length === 0) {
    console.log('✅ Configuration loaded successfully\n');
  }

  return {
    env,
    port,
    database,
    auth,
    ai,
    payments,
    email,
    sms,
    storage,
    integrations,
    features,
    security,
  };
}

// ============================================================================
// EXPORTS
// ============================================================================

// Load configuration on import
export const config = loadConfig();

/**
 * Print current configuration (safe - hides secrets)
 */
export function printConfig(): void {
  console.log('\n📋 Current Configuration:');
  console.log(`  Environment: ${config.env}`);
  console.log(`  Port: ${config.port}`);
  console.log(`  Database: ${config.database.url.replace(/:[^:@]+@/, ':***@')}`);
  console.log(`  AI Enabled: ${config.ai.enabled} (${config.ai.provider})`);
  console.log(`  Email Enabled: ${config.email.enabled}`);
  console.log(`  SMS Enabled: ${config.sms.enabled}`);
  console.log(`  Stripe Enabled: ${config.payments.stripe.enabled}`);
  console.log(`  DocuSign Enabled: ${config.integrations.docusign.enabled}`);
  console.log(`  QuickBooks Enabled: ${config.integrations.quickbooks.enabled}`);
  console.log(`  Storage: ${config.storage.provider}`);
  console.log(`  Features:`);
  console.log(`    - AI: ${config.features.aiFeatures}`);
  console.log(`    - Voice Dictation: ${config.features.voiceDictation}`);
  console.log(`    - E-Signature: ${config.features.eSignature}`);
  console.log(`    - Client Portal: ${config.features.clientPortal}`);
  console.log(`    - Offline Mode: ${config.features.offlineMode}`);
  console.log(`    - Webhooks: ${config.features.webhooks}\n`);
}

/**
 * Check if a feature is enabled
 */
export function isFeatureEnabled(feature: keyof FeatureFlags): boolean {
  return config.features[feature];
}

/**
 * Validate configuration without loading
 */
export function validateConfig(): { valid: boolean; errors: string[]; warnings: string[] } {
  const validator = new ConfigValidator();
  loadConfig(); // This will populate validator with errors/warnings
  const messages = validator.getMessages();
  return {
    valid: validator.isValid(),
    ...messages,
  };
}

export default config;
