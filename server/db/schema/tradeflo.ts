/**
 * TradeFlo Database Schema
 *
 * Complete AI-native field service management platform schema
 * Supports: Roofing, Plumbing, HVAC, Electrical, General Contracting
 *
 * Features:
 * - Multi-tenant with company isolation
 * - AI agent integration
 * - Real-time dispatch optimization
 * - QuickBooks/Stripe sync
 * - Mobile-first design
 */

import {
  pgTable,
  text,
  serial,
  uuid,
  varchar,
  integer,
  boolean,
  timestamp,
  date,
  time,
  decimal,
  jsonb,
  pgEnum,
  index,
  unique
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

// ============================================================================
// ENUMS
// ============================================================================

export const tradeTypeEnum = pgEnum('trade_type', [
  'roofing',
  'plumbing',
  'hvac',
  'electrical',
  'general_contracting',
  'home_building',
  'landscaping',
  'painting',
  'flooring',
  'other'
]);

export const subscriptionTierEnum = pgEnum('subscription_tier', [
  'trial',
  'starter',
  'professional',
  'business',
  'enterprise'
]);

export const subscriptionStatusEnum = pgEnum('subscription_status', [
  'trialing',
  'active',
  'past_due',
  'canceled',
  'unpaid'
]);

export const userRoleEnum = pgEnum('user_role', [
  'owner',
  'admin',
  'office_manager',
  'dispatcher',
  'technician',
  'sales',
  'marketing',
  'accountant'
]);

export const userStatusEnum = pgEnum('user_status', [
  'active',
  'inactive',
  'suspended'
]);

export const customerTypeEnum = pgEnum('customer_type', [
  'residential',
  'commercial'
]);

export const customerStatusEnum = pgEnum('customer_status', [
  'active',
  'inactive',
  'blacklisted'
]);

export const leadSourceEnum = pgEnum('lead_source', [
  'google_lsa',
  'google_ads',
  'thumbtack',
  'angi',
  'yelp',
  'facebook',
  'instagram',
  'referral',
  'website',
  'phone',
  'walk_in',
  'repeat_customer',
  'other'
]);

export const contactMethodEnum = pgEnum('contact_method', [
  'phone',
  'email',
  'sms',
  'any'
]);

export const propertyTypeEnum = pgEnum('property_type', [
  'single_family',
  'multi_family',
  'townhouse',
  'condo',
  'apartment',
  'commercial',
  'industrial',
  'other'
]);

export const pricebookItemTypeEnum = pgEnum('pricebook_item_type', [
  'service',
  'material',
  'equipment',
  'labor',
  'package'
]);

export const estimateStatusEnum = pgEnum('estimate_status', [
  'draft',
  'sent',
  'viewed',
  'approved',
  'declined',
  'expired'
]);

export const measurementSourceEnum = pgEnum('measurement_source', [
  'manual',
  'eagleview',
  'roofsnap',
  'ai_photo',
  'other'
]);

export const jobTypeEnum = pgEnum('job_type', [
  'service_call',
  'repair',
  'installation',
  'replacement',
  'maintenance',
  'inspection',
  'emergency',
  'warranty',
  'recall'
]);

export const priorityEnum = pgEnum('priority', [
  'low',
  'normal',
  'high',
  'emergency'
]);

export const jobStatusEnum = pgEnum('job_status', [
  'pending',
  'scheduled',
  'dispatched',
  'en_route',
  'in_progress',
  'on_hold',
  'completed',
  'canceled',
  'requires_follow_up'
]);

export const taskTypeEnum = pgEnum('task_type', [
  'checklist',
  'work_item',
  'inspection_point',
  'safety_check'
]);

export const taskStatusEnum = pgEnum('task_status', [
  'pending',
  'in_progress',
  'completed',
  'skipped',
  'failed'
]);

export const timeEntryTypeEnum = pgEnum('time_entry_type', [
  'travel',
  'labor',
  'break',
  'lunch'
]);

export const invoiceStatusEnum = pgEnum('invoice_status', [
  'draft',
  'sent',
  'viewed',
  'partial',
  'paid',
  'overdue',
  'void',
  'written_off'
]);

export const paymentMethodEnum = pgEnum('payment_method', [
  'credit_card',
  'debit_card',
  'ach',
  'check',
  'cash',
  'financing',
  'other'
]);

export const paymentStatusEnum = pgEnum('payment_status', [
  'pending',
  'processing',
  'completed',
  'failed',
  'refunded',
  'disputed'
]);

export const slotTypeEnum = pgEnum('slot_type', [
  'available',
  'booked',
  'blocked',
  'time_off'
]);

export const vehicleStatusEnum = pgEnum('vehicle_status', [
  'active',
  'maintenance',
  'retired'
]);

export const equipmentStatusEnum = pgEnum('equipment_status', [
  'available',
  'in_use',
  'maintenance',
  'retired',
  'lost'
]);

export const communicationTypeEnum = pgEnum('communication_type', [
  'call',
  'sms',
  'email',
  'voicemail',
  'video_call'
]);

export const communicationDirectionEnum = pgEnum('communication_direction', [
  'inbound',
  'outbound'
]);

export const callStatusEnum = pgEnum('call_status', [
  'completed',
  'missed',
  'voicemail',
  'busy',
  'no_answer',
  'failed'
]);

export const sentimentEnum = pgEnum('sentiment', [
  'positive',
  'neutral',
  'negative',
  'very_negative'
]);

export const communicationStatusEnum = pgEnum('communication_status', [
  'pending',
  'processing',
  'completed',
  'failed'
]);

export const billingFrequencyEnum = pgEnum('billing_frequency', [
  'monthly',
  'quarterly',
  'annual'
]);

export const agreementStatusEnum = pgEnum('agreement_status', [
  'pending',
  'active',
  'expired',
  'canceled'
]);

export const aiAgentTypeEnum = pgEnum('ai_agent_type', [
  'receptionist',
  'dispatcher',
  'estimator',
  'coach',
  'copilot',
  'customer_support'
]);

export const channelEnum = pgEnum('channel', [
  'phone',
  'sms',
  'chat',
  'email',
  'video'
]);

export const conversationOutcomeEnum = pgEnum('conversation_outcome', [
  'job_booked',
  'estimate_scheduled',
  'info_provided',
  'escalated',
  'abandoned',
  'spam'
]);

export const knowledgeBaseTypeEnum = pgEnum('knowledge_base_type', [
  'company_info',
  'services',
  'pricing',
  'faq',
  'procedures',
  'safety',
  'troubleshooting'
]);

export const triggerTypeEnum = pgEnum('trigger_type', [
  'event',
  'schedule',
  'manual',
  'webhook'
]);

export const reviewPlatformEnum = pgEnum('review_platform', [
  'google',
  'yelp',
  'facebook',
  'thumbtack',
  'angi',
  'bbb',
  'internal'
]);

export const reviewStatusEnum = pgEnum('review_status', [
  'pending',
  'published',
  'responded',
  'flagged',
  'hidden'
]);

export const leadStatusEnum = pgEnum('lead_status', [
  'new',
  'contacted',
  'qualified',
  'estimate_scheduled',
  'estimate_sent',
  'won',
  'lost',
  'dead'
]);

export const urgencyEnum = pgEnum('urgency', [
  'low',
  'normal',
  'high',
  'emergency'
]);

export const campaignTypeEnum = pgEnum('campaign_type', [
  'google_lsa',
  'google_ads',
  'facebook',
  'instagram',
  'email',
  'sms',
  'direct_mail',
  'radio',
  'tv',
  'referral'
]);

export const campaignStatusEnum = pgEnum('campaign_status', [
  'draft',
  'scheduled',
  'active',
  'paused',
  'completed'
]);

export const reportTypeEnum = pgEnum('report_type', [
  'revenue',
  'jobs',
  'technicians',
  'customers',
  'marketing',
  'inventory',
  'aging',
  'profitability',
  'custom'
]);

export const periodTypeEnum = pgEnum('period_type', [
  'daily',
  'weekly',
  'monthly',
  'quarterly',
  'yearly',
  'custom'
]);

export const integrationTypeEnum = pgEnum('integration_type', [
  'quickbooks',
  'xero',
  'stripe',
  'google_calendar',
  'outlook_calendar',
  'google_lsa',
  'thumbtack',
  'angi',
  'eagleview',
  'roofsnap',
  'wisetack',
  'greensky',
  'zapier',
  'make'
]);

export const integrationStatusEnum = pgEnum('integration_status', [
  'active',
  'inactive',
  'error',
  'pending_auth'
]);

export const jobSourceEnum = pgEnum('job_source', [
  'internal',
  'estimate',
  'service_agreement',
  'recall',
  'warranty',
  'referral'
]);

// ============================================================================
// COMPANY & USERS
// ============================================================================

export const companies = pgTable('tf_companies', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: varchar('name', { length: 255 }).notNull(),
  slug: varchar('slug', { length: 100 }).unique().notNull(),
  businessType: tradeTypeEnum('business_type').notNull(),

  // Contact Info
  phone: varchar('phone', { length: 20 }),
  email: varchar('email', { length: 255 }),
  website: varchar('website', { length: 255 }),

  // Address
  addressLine1: varchar('address_line1', { length: 255 }),
  addressLine2: varchar('address_line2', { length: 255 }),
  city: varchar('city', { length: 100 }),
  state: varchar('state', { length: 50 }),
  zipCode: varchar('zip_code', { length: 20 }),
  country: varchar('country', { length: 100 }).default('US'),
  timezone: varchar('timezone', { length: 50 }).default('America/New_York'),

  // Licensing & Insurance
  licenseNumber: varchar('license_number', { length: 100 }),
  licenseState: varchar('license_state', { length: 50 }),
  licenseExpiry: date('license_expiry'),
  insuranceProvider: varchar('insurance_provider', { length: 255 }),
  insurancePolicyNumber: varchar('insurance_policy_number', { length: 100 }),
  insuranceExpiry: date('insurance_expiry'),
  bondAmount: decimal('bond_amount', { precision: 12, scale: 2 }),

  // Branding
  logoUrl: varchar('logo_url', { length: 500 }),
  primaryColor: varchar('primary_color', { length: 7 }).default('#1e40af'),
  secondaryColor: varchar('secondary_color', { length: 7 }).default('#3b82f6'),

  // Settings (stored as JSONB for flexibility)
  settings: jsonb('settings').$type<{
    businessHours?: {
      monday?: { open: string; close: string; enabled: boolean };
      tuesday?: { open: string; close: string; enabled: boolean };
      wednesday?: { open: string; close: string; enabled: boolean };
      thursday?: { open: string; close: string; enabled: boolean };
      friday?: { open: string; close: string; enabled: boolean };
      saturday?: { open: string; close: string; enabled: boolean };
      sunday?: { open: string; close: string; enabled: boolean };
    };
    emergencyHours?: boolean;
    autoDispatch?: boolean;
    requireSignature?: boolean;
    allowOnlineBooking?: boolean;
    defaultLaborRate?: number;
    defaultTaxRate?: number;
    invoiceTerms?: string;
    estimateValidityDays?: number;
  }>().default({}),

  aiSettings: jsonb('ai_settings').$type<{
    receptionistEnabled?: boolean;
    dispatcherEnabled?: boolean;
    estimatorEnabled?: boolean;
    coachEnabled?: boolean;
    copilotEnabled?: boolean;
    voiceAgentNumber?: string;
    autoRespond?: boolean;
    escalationRules?: any[];
  }>().default({}),

  // Subscription
  subscriptionTier: subscriptionTierEnum('subscription_tier').default('starter'),
  subscriptionStatus: subscriptionStatusEnum('subscription_status').default('trialing'),
  trialEndsAt: timestamp('trial_ends_at'),
  stripeCustomerId: varchar('stripe_customer_id', { length: 255 }),
  stripeSubscriptionId: varchar('stripe_subscription_id', { length: 255 }),

  // Metadata
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  deletedAt: timestamp('deleted_at'),
}, (table) => ({
  slugIdx: index('tf_companies_slug_idx').on(table.slug),
  subscriptionStatusIdx: index('tf_companies_subscription_status_idx').on(table.subscriptionStatus),
}));

export const tfUsers = pgTable('tf_users', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'cascade' }).notNull(),

  // Identity
  email: varchar('email', { length: 255 }).notNull(),
  phone: varchar('phone', { length: 20 }),
  firstName: varchar('first_name', { length: 100 }).notNull(),
  lastName: varchar('last_name', { length: 100 }).notNull(),
  avatarUrl: varchar('avatar_url', { length: 500 }),

  // Authentication
  passwordHash: varchar('password_hash', { length: 255 }),
  mfaEnabled: boolean('mfa_enabled').default(false),
  mfaSecret: varchar('mfa_secret', { length: 255 }),
  lastLoginAt: timestamp('last_login_at'),

  // Role & Permissions
  role: userRoleEnum('role').notNull(),
  permissions: jsonb('permissions').$type<string[]>().default([]),

  // Technician-specific fields
  isTechnician: boolean('is_technician').default(false),
  technicianProfile: jsonb('technician_profile').$type<{
    employeeNumber?: string;
    hireDate?: string;
    vehicleId?: string;
    serviceArea?: string[];
    maxJobsPerDay?: number;
    travelRadius?: number;
  }>(),
  skills: jsonb('skills').$type<string[]>().default([]),
  certifications: jsonb('certifications').$type<Array<{
    name: string;
    issuer: string;
    number: string;
    issuedDate: string;
    expiryDate?: string;
  }>>().default([]),
  hourlyRate: decimal('hourly_rate', { precision: 10, scale: 2 }),
  commissionRate: decimal('commission_rate', { precision: 5, scale: 2 }),

  // Work Schedule (default weekly schedule)
  workSchedule: jsonb('work_schedule').$type<{
    monday?: { start: string; end: string; enabled: boolean };
    tuesday?: { start: string; end: string; enabled: boolean };
    wednesday?: { start: string; end: string; enabled: boolean };
    thursday?: { start: string; end: string; enabled: boolean };
    friday?: { start: string; end: string; enabled: boolean };
    saturday?: { start: string; end: string; enabled: boolean };
    sunday?: { start: string; end: string; enabled: boolean };
  }>(),

  // Status
  status: userStatusEnum('status').default('active'),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  deletedAt: timestamp('deleted_at'),
}, (table) => ({
  companyIdx: index('tf_users_company_idx').on(table.companyId),
  emailIdx: index('tf_users_email_idx').on(table.email),
  roleIdx: index('tf_users_role_idx').on(table.role),
  isTechnicianIdx: index('tf_users_is_technician_idx').on(table.isTechnician),
  uniqueEmail: unique('tf_users_email_company_unique').on(table.email, table.companyId),
}));

// ============================================================================
// CUSTOMERS & PROPERTIES
// ============================================================================

export const customers = pgTable('tf_customers', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'cascade' }).notNull(),

  // Type
  type: customerTypeEnum('type').default('residential'),

  // Contact Info
  firstName: varchar('first_name', { length: 100 }),
  lastName: varchar('last_name', { length: 100 }),
  companyName: varchar('company_name', { length: 255 }),
  email: varchar('email', { length: 255 }),
  phone: varchar('phone', { length: 20 }),
  alternatePhone: varchar('alternate_phone', { length: 20 }),

  // Primary Address
  addressLine1: varchar('address_line1', { length: 255 }),
  addressLine2: varchar('address_line2', { length: 255 }),
  city: varchar('city', { length: 100 }),
  state: varchar('state', { length: 50 }),
  zipCode: varchar('zip_code', { length: 20 }),
  latitude: decimal('latitude', { precision: 10, scale: 7 }),
  longitude: decimal('longitude', { precision: 10, scale: 7 }),

  // Source & Marketing
  source: leadSourceEnum('source'),
  sourceDetails: varchar('source_details', { length: 255 }),
  referredById: uuid('referred_by_id').references(() => customers.id),
  campaignId: varchar('campaign_id', { length: 100 }),

  // Customer Value Metrics
  lifetimeValue: decimal('lifetime_value', { precision: 12, scale: 2 }).default('0'),
  totalJobs: integer('total_jobs').default(0),
  averageJobValue: decimal('average_job_value', { precision: 10, scale: 2 }),
  lastJobDate: date('last_job_date'),

  // AI-Generated Insights
  aiScore: integer('ai_score'), // 0-100 customer quality score
  aiInsights: jsonb('ai_insights').$type<{
    preferredScheduling?: string;
    pricePreference?: 'budget' | 'value' | 'premium';
    communicationStyle?: string;
    likelyToRefer?: boolean;
    riskFactors?: string[];
    opportunities?: string[];
  }>(),

  preferredContactMethod: contactMethodEnum('preferred_contact_method').default('phone'),
  preferredTimeSlots: jsonb('preferred_time_slots').$type<Array<{
    day: string;
    timeRange: string;
  }>>().default([]),

  // Tags & Notes
  tags: jsonb('tags').$type<string[]>().default([]),
  internalNotes: text('internal_notes'),

  // Status
  status: customerStatusEnum('status').default('active'),
  doNotContact: boolean('do_not_contact').default(false),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  deletedAt: timestamp('deleted_at'),
}, (table) => ({
  companyIdx: index('tf_customers_company_idx').on(table.companyId),
  emailIdx: index('tf_customers_email_idx').on(table.email),
  phoneIdx: index('tf_customers_phone_idx').on(table.phone),
  statusIdx: index('tf_customers_status_idx').on(table.status),
  sourceIdx: index('tf_customers_source_idx').on(table.source),
}));

export const customerProperties = pgTable('tf_customer_properties', {
  id: uuid('id').defaultRandom().primaryKey(),
  customerId: uuid('customer_id').references(() => customers.id, { onDelete: 'cascade' }).notNull(),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'cascade' }).notNull(),

  // Property Info
  name: varchar('name', { length: 255 }),
  type: propertyTypeEnum('type').default('single_family'),

  // Address
  addressLine1: varchar('address_line1', { length: 255 }).notNull(),
  addressLine2: varchar('address_line2', { length: 255 }),
  city: varchar('city', { length: 100 }).notNull(),
  state: varchar('state', { length: 50 }).notNull(),
  zipCode: varchar('zip_code', { length: 20 }).notNull(),
  latitude: decimal('latitude', { precision: 10, scale: 7 }),
  longitude: decimal('longitude', { precision: 10, scale: 7 }),

  // Property Details
  yearBuilt: integer('year_built'),
  squareFeet: integer('square_feet'),
  bedrooms: integer('bedrooms'),
  bathrooms: decimal('bathrooms', { precision: 3, scale: 1 }),
  stories: integer('stories'),
  garageSpaces: integer('garage_spaces'),
  lotSize: decimal('lot_size', { precision: 10, scale: 2 }),

  // Trade-Specific Details (flexible JSONB for different trade types)
  tradeDetails: jsonb('trade_details').$type<{
    // Roofing
    roofType?: string;
    roofAge?: number;
    roofSquares?: number;
    roofPitch?: string;
    roofCondition?: string;
    // HVAC
    hvacType?: string;
    hvacAge?: number;
    hvacBrand?: string;
    hvacModel?: string;
    // Plumbing
    waterHeaterType?: string;
    waterHeaterAge?: number;
    plumbingType?: string;
    // Electrical
    electricalPanel?: string;
    amperage?: number;
    wiringType?: string;
  }>(),

  // Equipment List
  equipmentList: jsonb('equipment_list').$type<Array<{
    type: string;
    brand?: string;
    model?: string;
    serialNumber?: string;
    installDate?: string;
    lastService?: string;
    warrantyExpiry?: string;
  }>>().default([]),

  // Service History Summary
  serviceHistory: jsonb('service_history').$type<Array<{
    date: string;
    jobId: string;
    description: string;
    technician?: string;
  }>>().default([]),

  // Access Info
  accessNotes: text('access_notes'),
  gateCode: varchar('gate_code', { length: 50 }),
  lockboxCode: varchar('lockbox_code', { length: 50 }),
  parkingInstructions: text('parking_instructions'),

  // Media
  photos: jsonb('photos').$type<Array<{
    url: string;
    caption?: string;
    takenAt: string;
    category?: string;
  }>>().default([]),

  documents: jsonb('documents').$type<Array<{
    url: string;
    name: string;
    type: string;
    uploadedAt: string;
  }>>().default([]),

  // Active Service Agreements
  activeAgreements: jsonb('active_agreements').$type<Array<{
    agreementId: string;
    name: string;
    startDate: string;
    endDate: string;
  }>>().default([]),

  isPrimary: boolean('is_primary').default(false),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  customerIdx: index('tf_customer_properties_customer_idx').on(table.customerId),
  companyIdx: index('tf_customer_properties_company_idx').on(table.companyId),
  isPrimaryIdx: index('tf_customer_properties_is_primary_idx').on(table.isPrimary),
}));

// ============================================================================
// PRICEBOOKS & PRICING
// ============================================================================

export const pricebooks = pgTable('tf_pricebooks', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'cascade' }).notNull(),

  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  tradeType: tradeTypeEnum('trade_type').notNull(),

  isDefault: boolean('is_default').default(false),
  isActive: boolean('is_active').default(true),

  // Pricing Strategy
  laborRate: decimal('labor_rate', { precision: 10, scale: 2 }).notNull(),
  markupPercentage: decimal('markup_percentage', { precision: 5, scale: 2 }).default('0'),
  taxRate: decimal('tax_rate', { precision: 5, scale: 2 }).default('0'),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  companyIdx: index('tf_pricebooks_company_idx').on(table.companyId),
  isDefaultIdx: index('tf_pricebooks_is_default_idx').on(table.isDefault),
}));

export const pricebookItems = pgTable('tf_pricebook_items', {
  id: uuid('id').defaultRandom().primaryKey(),
  pricebookId: uuid('pricebook_id').references(() => pricebooks.id, { onDelete: 'cascade' }).notNull(),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'cascade' }).notNull(),

  // Item Info
  code: varchar('code', { length: 50 }).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  category: varchar('category', { length: 100 }),
  subcategory: varchar('subcategory', { length: 100 }),

  // Type
  type: pricebookItemTypeEnum('type').notNull(),

  // Pricing - Good/Better/Best
  priceGood: decimal('price_good', { precision: 12, scale: 2 }),
  priceBetter: decimal('price_better', { precision: 12, scale: 2 }),
  priceBest: decimal('price_best', { precision: 12, scale: 2 }),

  // Cost & Margins
  cost: decimal('cost', { precision: 10, scale: 2 }),
  laborMinutes: integer('labor_minutes'),

  // For Materials
  unit: varchar('unit', { length: 50 }),
  vendorId: uuid('vendor_id'),

  // AI Enhancement
  aiDescription: text('ai_description'),
  aiSalesScript: text('ai_sales_script'),

  isActive: boolean('is_active').default(true),
  sortOrder: integer('sort_order').default(0),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  pricebookIdx: index('tf_pricebook_items_pricebook_idx').on(table.pricebookId),
  companyIdx: index('tf_pricebook_items_company_idx').on(table.companyId),
  categoryIdx: index('tf_pricebook_items_category_idx').on(table.category),
}));

// ============================================================================
// ESTIMATES
// ============================================================================

export const estimates = pgTable('tf_estimates', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'cascade' }).notNull(),
  customerId: uuid('customer_id').references(() => customers.id, { onDelete: 'cascade' }).notNull(),
  propertyId: uuid('property_id').references(() => customerProperties.id),

  // Estimate Info
  estimateNumber: varchar('estimate_number', { length: 50 }).notNull(),
  name: varchar('name', { length: 255 }),
  description: text('description'),

  // Job Details
  tradeType: tradeTypeEnum('trade_type').notNull(),
  jobType: varchar('job_type', { length: 100 }),

  // Pricing Options (Good/Better/Best stored as JSONB)
  options: jsonb('options').$type<Array<{
    id: string;
    tier: 'good' | 'better' | 'best';
    name: string;
    description?: string;
    lineItems: Array<{
      itemId?: string;
      name: string;
      description?: string;
      quantity: number;
      unitPrice: number;
      total: number;
      type: string;
    }>;
    subtotal: number;
    tax: number;
    discount: number;
    total: number;
  }>>().notNull(),

  selectedOptionId: varchar('selected_option_id', { length: 50 }),

  // Totals (for selected option)
  subtotal: decimal('subtotal', { precision: 12, scale: 2 }),
  taxAmount: decimal('tax_amount', { precision: 10, scale: 2 }),
  discountAmount: decimal('discount_amount', { precision: 10, scale: 2 }),
  total: decimal('total', { precision: 12, scale: 2 }),

  // AI Generation
  aiGenerated: boolean('ai_generated').default(false),
  aiConfidence: decimal('ai_confidence', { precision: 5, scale: 2 }),
  aiNotes: text('ai_notes'),

  // Measurements (for roofing, siding, etc.)
  measurements: jsonb('measurements').$type<{
    source?: string;
    totalSquareFeet?: number;
    roofSquares?: number;
    pitch?: string;
    layers?: number;
    measurements?: any[];
  }>(),
  measurementSource: measurementSourceEnum('measurement_source'),

  // Photos & Documents
  photos: jsonb('photos').$type<Array<{
    url: string;
    caption?: string;
    takenAt: string;
  }>>().default([]),

  documents: jsonb('documents').$type<Array<{
    url: string;
    name: string;
    type: string;
  }>>().default([]),

  // Financing
  financingOffered: boolean('financing_offered').default(false),
  financingOptions: jsonb('financing_options').$type<Array<{
    provider: string;
    termMonths: number;
    apr: number;
    monthlyPayment: number;
  }>>().default([]),

  // Approval
  status: estimateStatusEnum('status').default('draft'),
  sentAt: timestamp('sent_at'),
  viewedAt: timestamp('viewed_at'),
  approvedAt: timestamp('approved_at'),
  approvedBy: varchar('approved_by', { length: 255 }),
  signatureUrl: varchar('signature_url', { length: 500 }),

  // Validity
  validUntil: date('valid_until'),

  // Assignment
  createdById: uuid('created_by_id').references(() => tfUsers.id),
  assignedToId: uuid('assigned_to_id').references(() => tfUsers.id),

  // Convert to Job
  convertedToJobId: uuid('converted_to_job_id'),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  companyIdx: index('tf_estimates_company_idx').on(table.companyId),
  customerIdx: index('tf_estimates_customer_idx').on(table.customerId),
  statusIdx: index('tf_estimates_status_idx').on(table.status),
  estimateNumberIdx: index('tf_estimates_estimate_number_idx').on(table.estimateNumber),
}));

// ============================================================================
// JOBS & WORK ORDERS
// ============================================================================

export const jobs = pgTable('tf_jobs', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'cascade' }).notNull(),
  customerId: uuid('customer_id').references(() => customers.id, { onDelete: 'cascade' }).notNull(),
  propertyId: uuid('property_id').references(() => customerProperties.id),
  estimateId: uuid('estimate_id').references(() => estimates.id),

  // Job Info
  jobNumber: varchar('job_number', { length: 50 }).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),

  // Type & Priority
  tradeType: tradeTypeEnum('trade_type').notNull(),
  jobType: jobTypeEnum('job_type').notNull(),
  priority: priorityEnum('priority').default('normal'),

  // Status & Workflow
  status: jobStatusEnum('status').default('pending'),
  workflowStage: varchar('workflow_stage', { length: 100 }),

  // Scheduling
  requestedDate: date('requested_date'),
  requestedTimeSlot: varchar('requested_time_slot', { length: 50 }),
  scheduledStartDate: timestamp('scheduled_start_date'),
  scheduledEndDate: timestamp('scheduled_end_date'),
  estimatedDuration: integer('estimated_duration'),

  // Actual Times
  actualStartDate: timestamp('actual_start_date'),
  actualEndDate: timestamp('actual_end_date'),

  // Assignment
  assignedTechnicianIds: jsonb('assigned_technician_ids').$type<string[]>().default([]),
  primaryTechnicianId: uuid('primary_technician_id').references(() => tfUsers.id),

  // Dispatch
  dispatchedAt: timestamp('dispatched_at'),
  dispatchNotes: text('dispatch_notes'),

  // AI-Optimized
  aiScheduled: boolean('ai_scheduled').default(false),
  aiDispatchScore: integer('ai_dispatch_score'),
  aiRecommendations: jsonb('ai_recommendations').$type<Array<{
    type: string;
    suggestion: string;
    confidence: number;
  }>>(),

  // Location
  serviceAddress: jsonb('service_address').$type<{
    line1: string;
    line2?: string;
    city: string;
    state: string;
    zipCode: string;
  }>(),
  latitude: decimal('latitude', { precision: 10, scale: 7 }),
  longitude: decimal('longitude', { precision: 10, scale: 7 }),

  // Financials
  estimatedRevenue: decimal('estimated_revenue', { precision: 12, scale: 2 }),
  actualRevenue: decimal('actual_revenue', { precision: 12, scale: 2 }),
  laborCost: decimal('labor_cost', { precision: 10, scale: 2 }),
  materialCost: decimal('material_cost', { precision: 10, scale: 2 }),
  totalCost: decimal('total_cost', { precision: 10, scale: 2 }),
  profit: decimal('profit', { precision: 10, scale: 2 }),
  profitMargin: decimal('profit_margin', { precision: 5, scale: 2 }),

  // Parts & Materials Used
  partsUsed: jsonb('parts_used').$type<Array<{
    itemId: string;
    name: string;
    quantity: number;
    cost: number;
  }>>().default([]),

  // Customer Communication
  customerNotes: text('customer_notes'),
  arrivalInstructions: text('arrival_instructions'),

  // Completion
  completionNotes: text('completion_notes'),
  customerSignature: varchar('customer_signature', { length: 500 }),
  completedById: uuid('completed_by_id').references(() => tfUsers.id),

  // Photos & Documents
  beforePhotos: jsonb('before_photos').$type<Array<{
    url: string;
    caption?: string;
  }>>().default([]),
  afterPhotos: jsonb('after_photos').$type<Array<{
    url: string;
    caption?: string;
  }>>().default([]),

  // Source
  source: jobSourceEnum('source').default('internal'),
  sourceId: uuid('source_id'),

  // Warranty
  warrantyEndDate: date('warranty_end_date'),
  warrantyTerms: text('warranty_terms'),

  // Related
  parentJobId: uuid('parent_job_id').references(() => jobs.id),
  isRecall: boolean('is_recall').default(false),
  recallReason: text('recall_reason'),

  // Ratings
  customerRating: integer('customer_rating'),
  customerFeedback: text('customer_feedback'),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  companyIdx: index('tf_jobs_company_idx').on(table.companyId),
  customerIdx: index('tf_jobs_customer_idx').on(table.customerId),
  statusIdx: index('tf_jobs_status_idx').on(table.status),
  scheduledIdx: index('tf_jobs_scheduled_idx').on(table.scheduledStartDate),
  technicianIdx: index('tf_jobs_technician_idx').on(table.primaryTechnicianId),
  jobNumberIdx: index('tf_jobs_job_number_idx').on(table.jobNumber),
}));

export const jobTasks = pgTable('tf_job_tasks', {
  id: uuid('id').defaultRandom().primaryKey(),
  jobId: uuid('job_id').references(() => jobs.id, { onDelete: 'cascade' }).notNull(),

  // Task Info
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  type: taskTypeEnum('type').notNull(),

  // From Pricebook
  pricebookItemId: uuid('pricebook_item_id').references(() => pricebookItems.id),

  // Pricing
  quantity: decimal('quantity', { precision: 10, scale: 2 }).default('1'),
  unitPrice: decimal('unit_price', { precision: 10, scale: 2 }),
  totalPrice: decimal('total_price', { precision: 10, scale: 2 }),

  // Status
  status: taskStatusEnum('status').default('pending'),
  completedAt: timestamp('completed_at'),
  completedById: uuid('completed_by_id').references(() => tfUsers.id),

  // Notes
  technicianNotes: text('technician_notes'),

  // Sort
  sortOrder: integer('sort_order').default(0),

  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  jobIdx: index('tf_job_tasks_job_idx').on(table.jobId),
}));

export const jobTimeEntries = pgTable('tf_job_time_entries', {
  id: uuid('id').defaultRandom().primaryKey(),
  jobId: uuid('job_id').references(() => jobs.id, { onDelete: 'cascade' }).notNull(),
  userId: uuid('user_id').references(() => tfUsers.id, { onDelete: 'cascade' }).notNull(),

  // Type
  type: timeEntryTypeEnum('type').notNull(),

  // Time
  startTime: timestamp('start_time').notNull(),
  endTime: timestamp('end_time'),
  durationMinutes: integer('duration_minutes'),

  // Billing
  billable: boolean('billable').default(true),
  hourlyRate: decimal('hourly_rate', { precision: 10, scale: 2 }),
  totalAmount: decimal('total_amount', { precision: 10, scale: 2 }),

  // Notes
  notes: text('notes'),

  // GPS
  startLatitude: decimal('start_latitude', { precision: 10, scale: 7 }),
  startLongitude: decimal('start_longitude', { precision: 10, scale: 7 }),
  endLatitude: decimal('end_latitude', { precision: 10, scale: 7 }),
  endLongitude: decimal('end_longitude', { precision: 10, scale: 7 }),

  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  jobIdx: index('tf_job_time_entries_job_idx').on(table.jobId),
  userIdx: index('tf_job_time_entries_user_idx').on(table.userId),
}));

// ============================================================================
// INVOICING & PAYMENTS
// ============================================================================

export const invoices = pgTable('tf_invoices', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'cascade' }).notNull(),
  customerId: uuid('customer_id').references(() => customers.id, { onDelete: 'cascade' }).notNull(),
  jobId: uuid('job_id').references(() => jobs.id),

  // Invoice Info
  invoiceNumber: varchar('invoice_number', { length: 50 }).notNull(),

  // Dates
  invoiceDate: date('invoice_date').notNull(),
  dueDate: date('due_date').notNull(),

  // Line Items
  lineItems: jsonb('line_items').$type<Array<{
    name: string;
    description?: string;
    quantity: number;
    unitPrice: number;
    total: number;
    taxable?: boolean;
  }>>().notNull(),

  // Amounts
  subtotal: decimal('subtotal', { precision: 12, scale: 2 }).notNull(),
  taxAmount: decimal('tax_amount', { precision: 10, scale: 2 }).default('0'),
  discountAmount: decimal('discount_amount', { precision: 10, scale: 2 }).default('0'),
  total: decimal('total', { precision: 12, scale: 2 }).notNull(),
  amountPaid: decimal('amount_paid', { precision: 12, scale: 2 }).default('0'),
  amountDue: decimal('amount_due', { precision: 12, scale: 2 }).notNull(),

  // Status
  status: invoiceStatusEnum('status').default('draft'),

  // Sending
  sentAt: timestamp('sent_at'),
  sentMethod: varchar('sent_method', { length: 50 }),
  viewedAt: timestamp('viewed_at'),

  // Payment
  paymentTerms: varchar('payment_terms', { length: 100 }).default('due_on_receipt'),
  paymentInstructions: text('payment_instructions'),

  // Customer Communication
  customerNotes: text('customer_notes'),
  internalNotes: text('internal_notes'),

  // Financing
  financingUsed: boolean('financing_used').default(false),
  financingProvider: varchar('financing_provider', { length: 100 }),
  financingApplicationId: varchar('financing_application_id', { length: 100 }),

  // Integration
  quickbooksInvoiceId: varchar('quickbooks_invoice_id', { length: 100 }),
  xeroInvoiceId: varchar('xero_invoice_id', { length: 100 }),
  syncedAt: timestamp('synced_at'),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  companyIdx: index('tf_invoices_company_idx').on(table.companyId),
  customerIdx: index('tf_invoices_customer_idx').on(table.customerId),
  statusIdx: index('tf_invoices_status_idx').on(table.status),
  dueDateIdx: index('tf_invoices_due_date_idx').on(table.dueDate),
  invoiceNumberIdx: index('tf_invoices_invoice_number_idx').on(table.invoiceNumber),
}));

export const payments = pgTable('tf_payments', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'cascade' }).notNull(),
  customerId: uuid('customer_id').references(() => customers.id, { onDelete: 'cascade' }).notNull(),
  invoiceId: uuid('invoice_id').references(() => invoices.id),

  // Payment Info
  amount: decimal('amount', { precision: 12, scale: 2 }).notNull(),
  method: paymentMethodEnum('method').notNull(),

  // Status
  status: paymentStatusEnum('status').default('pending'),

  // Stripe
  stripePaymentIntentId: varchar('stripe_payment_intent_id', { length: 255 }),
  stripeChargeId: varchar('stripe_charge_id', { length: 255 }),

  // Check Details
  checkNumber: varchar('check_number', { length: 50 }),
  checkDate: date('check_date'),

  // Processing
  processedAt: timestamp('processed_at'),
  failureReason: text('failure_reason'),

  // Fees
  processingFee: decimal('processing_fee', { precision: 10, scale: 2 }),
  netAmount: decimal('net_amount', { precision: 12, scale: 2 }),

  // Refund
  refundedAmount: decimal('refunded_amount', { precision: 12, scale: 2 }),
  refundedAt: timestamp('refunded_at'),
  refundReason: text('refund_reason'),

  // Notes
  notes: text('notes'),

  // Integration
  quickbooksPaymentId: varchar('quickbooks_payment_id', { length: 100 }),

  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  companyIdx: index('tf_payments_company_idx').on(table.companyId),
  customerIdx: index('tf_payments_customer_idx').on(table.customerId),
  invoiceIdx: index('tf_payments_invoice_idx').on(table.invoiceId),
  statusIdx: index('tf_payments_status_idx').on(table.status),
}));

// ============================================================================
// SCHEDULING & DISPATCH
// ============================================================================

export const scheduleSlots = pgTable('tf_schedule_slots', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'cascade' }).notNull(),
  userId: uuid('user_id').references(() => tfUsers.id, { onDelete: 'cascade' }).notNull(),

  // Time Slot
  date: date('date').notNull(),
  startTime: time('start_time').notNull(),
  endTime: time('end_time').notNull(),

  // Type
  type: slotTypeEnum('type').notNull(),

  // If Booked
  jobId: uuid('job_id').references(() => jobs.id),

  // If Blocked/Time Off
  reason: varchar('reason', { length: 255 }),

  // Recurrence
  isRecurring: boolean('is_recurring').default(false),
  recurrenceRule: varchar('recurrence_rule', { length: 255 }),
  recurrenceParentId: uuid('recurrence_parent_id').references(() => scheduleSlots.id),

  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  companyIdx: index('tf_schedule_slots_company_idx').on(table.companyId),
  userIdx: index('tf_schedule_slots_user_idx').on(table.userId),
  dateIdx: index('tf_schedule_slots_date_idx').on(table.date),
}));

export const dispatchBoard = pgTable('tf_dispatch_board', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'cascade' }).notNull(),

  date: date('date').notNull(),

  // Optimization
  optimizedAt: timestamp('optimized_at'),
  optimizationScore: integer('optimization_score'),
  aiRecommendations: jsonb('ai_recommendations').$type<Array<{
    type: string;
    suggestion: string;
    impact: string;
  }>>(),

  // Stats
  totalJobs: integer('total_jobs'),
  completedJobs: integer('completed_jobs'),
  totalRevenue: decimal('total_revenue', { precision: 12, scale: 2 }),
  totalDriveTime: integer('total_drive_time'),
  totalLaborTime: integer('total_labor_time'),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  companyIdx: index('tf_dispatch_board_company_idx').on(table.companyId),
  dateIdx: index('tf_dispatch_board_date_idx').on(table.date),
}));

// ============================================================================
// INVENTORY & EQUIPMENT
// ============================================================================

export const inventory = pgTable('tf_inventory', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'cascade' }).notNull(),

  // Item Info
  sku: varchar('sku', { length: 100 }).notNull(),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  category: varchar('category', { length: 100 }),

  // Pricing
  cost: decimal('cost', { precision: 10, scale: 2 }),
  price: decimal('price', { precision: 10, scale: 2 }),

  // Quantity
  quantityOnHand: integer('quantity_on_hand').default(0),
  quantityReserved: integer('quantity_reserved').default(0),
  quantityAvailable: integer('quantity_available').default(0),
  reorderPoint: integer('reorder_point'),
  reorderQuantity: integer('reorder_quantity'),

  // Location
  warehouseLocation: varchar('warehouse_location', { length: 100 }),

  // Vendor
  vendorId: uuid('vendor_id'),

  // Tracking
  trackBySerialNumber: boolean('track_by_serial_number').default(false),
  trackByLot: boolean('track_by_lot').default(false),

  isActive: boolean('is_active').default(true),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  companyIdx: index('tf_inventory_company_idx').on(table.companyId),
  skuIdx: index('tf_inventory_sku_idx').on(table.sku),
  categoryIdx: index('tf_inventory_category_idx').on(table.category),
}));

export const technicianInventory = pgTable('tf_technician_inventory', {
  id: uuid('id').defaultRandom().primaryKey(),
  technicianId: uuid('technician_id').references(() => tfUsers.id, { onDelete: 'cascade' }).notNull(),
  inventoryId: uuid('inventory_id').references(() => inventory.id, { onDelete: 'cascade' }).notNull(),

  quantity: integer('quantity').default(0),
  vehicleId: uuid('vehicle_id'),

  lastReplenishedAt: timestamp('last_replenished_at'),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  technicianIdx: index('tf_technician_inventory_technician_idx').on(table.technicianId),
  inventoryIdx: index('tf_technician_inventory_inventory_idx').on(table.inventoryId),
}));

export const vehicles = pgTable('tf_vehicles', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'cascade' }).notNull(),

  // Vehicle Info
  name: varchar('name', { length: 100 }).notNull(),
  make: varchar('make', { length: 100 }),
  model: varchar('model', { length: 100 }),
  year: integer('year'),
  vin: varchar('vin', { length: 17 }),
  licensePlate: varchar('license_plate', { length: 20 }),
  color: varchar('color', { length: 50 }),

  // Assignment
  assignedToId: uuid('assigned_to_id').references(() => tfUsers.id),

  // Tracking
  gpsDeviceId: varchar('gps_device_id', { length: 100 }),
  currentLatitude: decimal('current_latitude', { precision: 10, scale: 7 }),
  currentLongitude: decimal('current_longitude', { precision: 10, scale: 7 }),
  lastLocationUpdate: timestamp('last_location_update'),

  // Maintenance
  lastOilChange: date('last_oil_change'),
  nextOilChangeMiles: integer('next_oil_change_miles'),
  currentMileage: integer('current_mileage'),

  // Insurance & Registration
  insuranceExpiry: date('insurance_expiry'),
  registrationExpiry: date('registration_expiry'),

  status: vehicleStatusEnum('status').default('active'),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  companyIdx: index('tf_vehicles_company_idx').on(table.companyId),
  assignedToIdx: index('tf_vehicles_assigned_to_idx').on(table.assignedToId),
}));

export const equipment = pgTable('tf_equipment', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'cascade' }).notNull(),

  // Equipment Info
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  category: varchar('category', { length: 100 }),
  manufacturer: varchar('manufacturer', { length: 255 }),
  model: varchar('model', { length: 255 }),
  serialNumber: varchar('serial_number', { length: 100 }),

  // Assignment
  assignedToId: uuid('assigned_to_id').references(() => tfUsers.id),
  vehicleId: uuid('vehicle_id').references(() => vehicles.id),

  // Value & Depreciation
  purchaseDate: date('purchase_date'),
  purchasePrice: decimal('purchase_price', { precision: 10, scale: 2 }),
  currentValue: decimal('current_value', { precision: 10, scale: 2 }),

  // Maintenance
  lastMaintenanceDate: date('last_maintenance_date'),
  nextMaintenanceDate: date('next_maintenance_date'),
  maintenanceNotes: text('maintenance_notes'),

  // Warranty
  warrantyExpiry: date('warranty_expiry'),

  // Calibration
  lastCalibrationDate: date('last_calibration_date'),
  nextCalibrationDate: date('next_calibration_date'),

  status: equipmentStatusEnum('status').default('available'),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  companyIdx: index('tf_equipment_company_idx').on(table.companyId),
  assignedToIdx: index('tf_equipment_assigned_to_idx').on(table.assignedToId),
}));

// ============================================================================
// COMMUNICATIONS
// ============================================================================

export const communications = pgTable('tf_communications', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'cascade' }).notNull(),
  customerId: uuid('customer_id').references(() => customers.id),
  jobId: uuid('job_id').references(() => jobs.id),

  // Type
  type: communicationTypeEnum('type').notNull(),
  direction: communicationDirectionEnum('direction').notNull(),

  // Content
  subject: varchar('subject', { length: 255 }),
  body: text('body'),

  // Phone/SMS Specific
  fromNumber: varchar('from_number', { length: 20 }),
  toNumber: varchar('to_number', { length: 20 }),

  // Email Specific
  fromEmail: varchar('from_email', { length: 255 }),
  toEmail: varchar('to_email', { length: 255 }),
  ccEmails: jsonb('cc_emails').$type<string[]>().default([]),

  // Call Specific
  callDuration: integer('call_duration'),
  callRecordingUrl: varchar('call_recording_url', { length: 500 }),
  callStatus: callStatusEnum('call_status'),

  // AI Analysis
  aiTranscript: text('ai_transcript'),
  aiSummary: text('ai_summary'),
  aiSentiment: sentimentEnum('ai_sentiment'),
  aiSentimentScore: decimal('ai_sentiment_score', { precision: 5, scale: 2 }),
  aiKeywords: jsonb('ai_keywords').$type<string[]>().default([]),
  aiActionItems: jsonb('ai_action_items').$type<Array<{
    action: string;
    priority: string;
    dueDate?: string;
  }>>().default([]),
  aiIntentClassification: varchar('ai_intent_classification', { length: 100 }),

  // Handled By
  handledByAI: boolean('handled_by_ai').default(false),
  handledByUserId: uuid('handled_by_user_id').references(() => tfUsers.id),

  // Status
  status: communicationStatusEnum('status').default('completed'),

  // Twilio/SendGrid IDs
  twilioSid: varchar('twilio_sid', { length: 100 }),
  sendgridMessageId: varchar('sendgrid_message_id', { length: 100 }),

  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  companyIdx: index('tf_communications_company_idx').on(table.companyId),
  customerIdx: index('tf_communications_customer_idx').on(table.customerId),
  typeIdx: index('tf_communications_type_idx').on(table.type),
  createdIdx: index('tf_communications_created_idx').on(table.createdAt),
}));

// ============================================================================
// AI AGENTS & AUTOMATION
// ============================================================================

export const aiAgents = pgTable('tf_ai_agents', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'cascade' }).notNull(),

  // Agent Info
  name: varchar('name', { length: 100 }).notNull(),
  type: aiAgentTypeEnum('type').notNull(),
  description: text('description'),

  // Voice Configuration
  voiceId: varchar('voice_id', { length: 100 }),
  personality: jsonb('personality').$type<{
    tone?: string;
    style?: string;
    greeting?: string;
  }>(),
  systemPrompt: text('system_prompt'),

  // Knowledge
  knowledgeBaseIds: jsonb('knowledge_base_ids').$type<string[]>().default([]),

  // Capabilities
  canScheduleJobs: boolean('can_schedule_jobs').default(false),
  canCreateEstimates: boolean('can_create_estimates').default(false),
  canProcessPayments: boolean('can_process_payments').default(false),
  canDispatch: boolean('can_dispatch').default(false),
  canEscalate: boolean('can_escalate').default(true),

  // Settings
  workingHours: jsonb('working_hours').$type<{
    enabled?: boolean;
    schedule?: Record<string, { start: string; end: string; enabled: boolean }>;
  }>(),
  escalationRules: jsonb('escalation_rules').$type<Array<{
    condition: string;
    action: string;
    target?: string;
  }>>().default([]),

  // Performance
  totalInteractions: integer('total_interactions').default(0),
  successfulInteractions: integer('successful_interactions').default(0),
  averageRating: decimal('average_rating', { precision: 3, scale: 2 }),

  isActive: boolean('is_active').default(true),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  companyIdx: index('tf_ai_agents_company_idx').on(table.companyId),
  typeIdx: index('tf_ai_agents_type_idx').on(table.type),
}));

export const aiConversations = pgTable('tf_ai_conversations', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'cascade' }).notNull(),
  agentId: uuid('agent_id').references(() => aiAgents.id, { onDelete: 'cascade' }).notNull(),
  customerId: uuid('customer_id').references(() => customers.id),

  // Conversation
  channel: channelEnum('channel').notNull(),
  startedAt: timestamp('started_at').notNull(),
  endedAt: timestamp('ended_at'),
  durationSeconds: integer('duration_seconds'),

  // Messages
  messages: jsonb('messages').$type<Array<{
    role: 'user' | 'assistant' | 'system';
    content: string;
    timestamp: string;
  }>>().default([]),

  // Outcome
  outcome: conversationOutcomeEnum('outcome'),
  outcomeDetails: jsonb('outcome_details'),

  // Related Records
  jobId: uuid('job_id').references(() => jobs.id),
  estimateId: uuid('estimate_id').references(() => estimates.id),

  // Analysis
  sentiment: sentimentEnum('sentiment'),
  summary: text('summary'),
  keyTopics: jsonb('key_topics').$type<string[]>().default([]),

  // Quality
  wasEscalated: boolean('was_escalated').default(false),
  escalatedToId: uuid('escalated_to_id').references(() => tfUsers.id),
  customerRating: integer('customer_rating'),

  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  companyIdx: index('tf_ai_conversations_company_idx').on(table.companyId),
  agentIdx: index('tf_ai_conversations_agent_idx').on(table.agentId),
  customerIdx: index('tf_ai_conversations_customer_idx').on(table.customerId),
}));

export const knowledgeBases = pgTable('tf_knowledge_bases', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'cascade' }).notNull(),

  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  type: knowledgeBaseTypeEnum('type').notNull(),

  // Content
  content: text('content'),

  // Embeddings
  embeddingModel: varchar('embedding_model', { length: 100 }),
  lastEmbeddedAt: timestamp('last_embedded_at'),

  isActive: boolean('is_active').default(true),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  companyIdx: index('tf_knowledge_bases_company_idx').on(table.companyId),
  typeIdx: index('tf_knowledge_bases_type_idx').on(table.type),
}));

export const automationWorkflows = pgTable('tf_automation_workflows', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'cascade' }).notNull(),

  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),

  // Trigger
  triggerType: triggerTypeEnum('trigger_type').notNull(),
  triggerConfig: jsonb('trigger_config').notNull(),

  // Actions
  actions: jsonb('actions').$type<Array<{
    type: string;
    config: any;
    order: number;
  }>>().notNull(),

  // Conditions
  conditions: jsonb('conditions').$type<Array<{
    field: string;
    operator: string;
    value: any;
  }>>().default([]),

  // Status
  isActive: boolean('is_active').default(true),

  // Stats
  totalRuns: integer('total_runs').default(0),
  successfulRuns: integer('successful_runs').default(0),
  lastRunAt: timestamp('last_run_at'),
  lastRunStatus: varchar('last_run_status', { length: 50 }),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  companyIdx: index('tf_automation_workflows_company_idx').on(table.companyId),
}));

// ============================================================================
// SERVICE AGREEMENTS & MEMBERSHIPS
// ============================================================================

export const serviceAgreementTemplates = pgTable('tf_service_agreement_templates', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'cascade' }).notNull(),

  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  tradeType: tradeTypeEnum('trade_type'),

  // Pricing
  monthlyPrice: decimal('monthly_price', { precision: 10, scale: 2 }),
  annualPrice: decimal('annual_price', { precision: 10, scale: 2 }),

  // Included Services
  includedServices: jsonb('included_services').$type<Array<{
    name: string;
    description?: string;
    frequency?: string;
  }>>().default([]),

  // Discounts
  laborDiscountPercent: decimal('labor_discount_percent', { precision: 5, scale: 2 }),
  partsDiscountPercent: decimal('parts_discount_percent', { precision: 5, scale: 2 }),
  priorityScheduling: boolean('priority_scheduling').default(false),
  emergencyServiceIncluded: boolean('emergency_service_included').default(false),

  // Terms
  termMonths: integer('term_months').default(12),
  autoRenew: boolean('auto_renew').default(true),
  cancellationTerms: text('cancellation_terms'),

  isActive: boolean('is_active').default(true),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  companyIdx: index('tf_service_agreement_templates_company_idx').on(table.companyId),
}));

export const customerServiceAgreements = pgTable('tf_customer_service_agreements', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'cascade' }).notNull(),
  customerId: uuid('customer_id').references(() => customers.id, { onDelete: 'cascade' }).notNull(),
  propertyId: uuid('property_id').references(() => customerProperties.id),
  templateId: uuid('template_id').references(() => serviceAgreementTemplates.id),

  // Agreement Details
  agreementNumber: varchar('agreement_number', { length: 50 }).notNull(),
  name: varchar('name', { length: 255 }),

  // Dates
  startDate: date('start_date').notNull(),
  endDate: date('end_date').notNull(),

  // Pricing
  price: decimal('price', { precision: 10, scale: 2 }).notNull(),
  billingFrequency: billingFrequencyEnum('billing_frequency').default('monthly'),

  // Status
  status: agreementStatusEnum('status').default('active'),

  // Renewal
  autoRenew: boolean('auto_renew').default(true),
  renewalDate: date('renewal_date'),
  renewalReminderSent: boolean('renewal_reminder_sent').default(false),

  // Visits
  visitsIncluded: integer('visits_included'),
  visitsUsed: integer('visits_used').default(0),
  visitsRemaining: integer('visits_remaining'),

  // Billing
  stripeSubscriptionId: varchar('stripe_subscription_id', { length: 255 }),
  lastBillingDate: date('last_billing_date'),
  nextBillingDate: date('next_billing_date'),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  companyIdx: index('tf_customer_service_agreements_company_idx').on(table.companyId),
  customerIdx: index('tf_customer_service_agreements_customer_idx').on(table.customerId),
  statusIdx: index('tf_customer_service_agreements_status_idx').on(table.status),
}));

// ============================================================================
// MARKETING & LEADS
// ============================================================================

export const leads = pgTable('tf_leads', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'cascade' }).notNull(),

  // Contact Info
  firstName: varchar('first_name', { length: 100 }),
  lastName: varchar('last_name', { length: 100 }),
  email: varchar('email', { length: 255 }),
  phone: varchar('phone', { length: 20 }),

  // Address
  addressLine1: varchar('address_line1', { length: 255 }),
  city: varchar('city', { length: 100 }),
  state: varchar('state', { length: 50 }),
  zipCode: varchar('zip_code', { length: 20 }),

  // Lead Info
  source: leadSourceEnum('source').notNull(),
  sourceDetails: varchar('source_details', { length: 255 }),
  campaignId: varchar('campaign_id', { length: 100 }),

  // Job Info
  tradeType: tradeTypeEnum('trade_type'),
  jobType: varchar('job_type', { length: 100 }),
  description: text('description'),
  urgency: urgencyEnum('urgency').default('normal'),

  // AI Scoring
  aiScore: integer('ai_score'),
  aiScoreBreakdown: jsonb('ai_score_breakdown').$type<{
    valueScore?: number;
    urgencyScore?: number;
    fitScore?: number;
    conversionProbability?: number;
  }>(),
  aiRecommendedAction: varchar('ai_recommended_action', { length: 255 }),

  // Status
  status: leadStatusEnum('status').default('new'),
  statusReason: varchar('status_reason', { length: 255 }),

  // Assignment
  assignedToId: uuid('assigned_to_id').references(() => tfUsers.id),

  // Conversion
  convertedToCustomerId: uuid('converted_to_customer_id').references(() => customers.id),
  convertedToJobId: uuid('converted_to_job_id').references(() => jobs.id),
  convertedAt: timestamp('converted_at'),

  // Communication
  lastContactedAt: timestamp('last_contacted_at'),
  nextFollowUpAt: timestamp('next_follow_up_at'),
  contactAttempts: integer('contact_attempts').default(0),

  // Value
  estimatedValue: decimal('estimated_value', { precision: 10, scale: 2 }),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  companyIdx: index('tf_leads_company_idx').on(table.companyId),
  statusIdx: index('tf_leads_status_idx').on(table.status),
  sourceIdx: index('tf_leads_source_idx').on(table.source),
  aiScoreIdx: index('tf_leads_ai_score_idx').on(table.aiScore),
}));

export const marketingCampaigns = pgTable('tf_marketing_campaigns', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'cascade' }).notNull(),

  name: varchar('name', { length: 255 }).notNull(),
  type: campaignTypeEnum('type').notNull(),

  // Dates
  startDate: date('start_date'),
  endDate: date('end_date'),

  // Budget
  budget: decimal('budget', { precision: 10, scale: 2 }),
  spent: decimal('spent', { precision: 10, scale: 2 }).default('0'),

  // Performance
  impressions: integer('impressions').default(0),
  clicks: integer('clicks').default(0),
  leads: integer('leads').default(0),
  customers: integer('customers').default(0),
  revenue: decimal('revenue', { precision: 12, scale: 2 }).default('0'),

  // Calculated
  costPerLead: decimal('cost_per_lead', { precision: 10, scale: 2 }),
  costPerCustomer: decimal('cost_per_customer', { precision: 10, scale: 2 }),
  roi: decimal('roi', { precision: 10, scale: 2 }),

  status: campaignStatusEnum('status').default('draft'),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  companyIdx: index('tf_marketing_campaigns_company_idx').on(table.companyId),
}));

// ============================================================================
// REVIEWS & REPUTATION
// ============================================================================

export const reviews = pgTable('tf_reviews', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'cascade' }).notNull(),
  customerId: uuid('customer_id').references(() => customers.id),
  jobId: uuid('job_id').references(() => jobs.id),

  // Source
  platform: reviewPlatformEnum('platform').notNull(),
  externalId: varchar('external_id', { length: 255 }),

  // Review Content
  rating: integer('rating').notNull(),
  title: varchar('title', { length: 255 }),
  content: text('content'),

  // Reviewer
  reviewerName: varchar('reviewer_name', { length: 255 }),
  reviewerPhotoUrl: varchar('reviewer_photo_url', { length: 500 }),

  // Response
  responseContent: text('response_content'),
  responseAt: timestamp('response_at'),
  aiGeneratedResponse: boolean('ai_generated_response').default(false),

  // Status
  status: reviewStatusEnum('status').default('pending'),

  // AI Analysis
  aiSentiment: sentimentEnum('ai_sentiment'),
  aiKeyThemes: jsonb('ai_key_themes').$type<string[]>().default([]),

  reviewedAt: timestamp('reviewed_at'),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  companyIdx: index('tf_reviews_company_idx').on(table.companyId),
  platformIdx: index('tf_reviews_platform_idx').on(table.platform),
  ratingIdx: index('tf_reviews_rating_idx').on(table.rating),
}));

// ============================================================================
// REPORTING & ANALYTICS
// ============================================================================

export const reportSnapshots = pgTable('tf_report_snapshots', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'cascade' }).notNull(),

  // Report Info
  type: reportTypeEnum('type').notNull(),
  periodType: periodTypeEnum('period_type').notNull(),
  periodStart: date('period_start').notNull(),
  periodEnd: date('period_end').notNull(),

  // Data
  data: jsonb('data').notNull(),

  // AI Insights
  aiInsights: jsonb('ai_insights').$type<Array<{
    type: string;
    insight: string;
    confidence: number;
  }>>().default([]),
  aiRecommendations: jsonb('ai_recommendations').$type<Array<{
    category: string;
    recommendation: string;
    expectedImpact: string;
  }>>().default([]),

  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  companyIdx: index('tf_report_snapshots_company_idx').on(table.companyId),
  typeIdx: index('tf_report_snapshots_type_idx').on(table.type),
}));

// ============================================================================
// INTEGRATIONS & VENDORS
// ============================================================================

export const integrations = pgTable('tf_integrations', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'cascade' }).notNull(),

  type: integrationTypeEnum('type').notNull(),

  // OAuth Tokens
  accessToken: text('access_token'),
  refreshToken: text('refresh_token'),
  tokenExpiresAt: timestamp('token_expires_at'),

  // Config
  config: jsonb('config').default({}),

  // Status
  status: integrationStatusEnum('status').default('active'),
  lastSyncAt: timestamp('last_sync_at'),
  lastSyncStatus: varchar('last_sync_status', { length: 50 }),
  lastSyncError: text('last_sync_error'),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  companyIdx: index('tf_integrations_company_idx').on(table.companyId),
  typeIdx: index('tf_integrations_type_idx').on(table.type),
  uniqueCompanyType: unique('tf_integrations_company_type_unique').on(table.companyId, table.type),
}));

export const vendors = pgTable('tf_vendors', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id').references(() => companies.id, { onDelete: 'cascade' }).notNull(),

  name: varchar('name', { length: 255 }).notNull(),
  contactName: varchar('contact_name', { length: 255 }),
  email: varchar('email', { length: 255 }),
  phone: varchar('phone', { length: 20 }),

  // Address
  addressLine1: varchar('address_line1', { length: 255 }),
  city: varchar('city', { length: 100 }),
  state: varchar('state', { length: 50 }),
  zipCode: varchar('zip_code', { length: 20 }),

  // Account
  accountNumber: varchar('account_number', { length: 100 }),
  paymentTerms: varchar('payment_terms', { length: 100 }),

  // Integration
  supplierIntegration: varchar('supplier_integration', { length: 100 }),

  isActive: boolean('is_active').default(true),

  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  companyIdx: index('tf_vendors_company_idx').on(table.companyId),
}));

// ============================================================================
// TYPESCRIPT TYPES & ZOD VALIDATION SCHEMAS
// ============================================================================

// Company Types
export type Company = typeof companies.$inferSelect;
export type InsertCompany = typeof companies.$inferInsert;
export const insertCompanySchema = createInsertSchema(companies);
export const selectCompanySchema = createSelectSchema(companies);

// User Types
export type TFUser = typeof tfUsers.$inferSelect;
export type InsertTFUser = typeof tfUsers.$inferInsert;
export const insertTFUserSchema = createInsertSchema(tfUsers);
export const selectTFUserSchema = createSelectSchema(tfUsers);

// Customer Types
export type Customer = typeof customers.$inferSelect;
export type InsertCustomer = typeof customers.$inferInsert;
export const insertCustomerSchema = createInsertSchema(customers);
export const selectCustomerSchema = createSelectSchema(customers);

// Customer Property Types
export type CustomerProperty = typeof customerProperties.$inferSelect;
export type InsertCustomerProperty = typeof customerProperties.$inferInsert;
export const insertCustomerPropertySchema = createInsertSchema(customerProperties);
export const selectCustomerPropertySchema = createSelectSchema(customerProperties);

// Pricebook Types
export type Pricebook = typeof pricebooks.$inferSelect;
export type InsertPricebook = typeof pricebooks.$inferInsert;
export const insertPricebookSchema = createInsertSchema(pricebooks);
export const selectPricebookSchema = createSelectSchema(pricebooks);

// Pricebook Item Types
export type PricebookItem = typeof pricebookItems.$inferSelect;
export type InsertPricebookItem = typeof pricebookItems.$inferInsert;
export const insertPricebookItemSchema = createInsertSchema(pricebookItems);
export const selectPricebookItemSchema = createSelectSchema(pricebookItems);

// Estimate Types
export type Estimate = typeof estimates.$inferSelect;
export type InsertEstimate = typeof estimates.$inferInsert;
export const insertEstimateSchema = createInsertSchema(estimates);
export const selectEstimateSchema = createSelectSchema(estimates);

// Job Types
export type Job = typeof jobs.$inferSelect;
export type InsertJob = typeof jobs.$inferInsert;
export const insertJobSchema = createInsertSchema(jobs);
export const selectJobSchema = createSelectSchema(jobs);

// Job Task Types
export type JobTask = typeof jobTasks.$inferSelect;
export type InsertJobTask = typeof jobTasks.$inferInsert;
export const insertJobTaskSchema = createInsertSchema(jobTasks);
export const selectJobTaskSchema = createSelectSchema(jobTasks);

// Job Time Entry Types
export type JobTimeEntry = typeof jobTimeEntries.$inferSelect;
export type InsertJobTimeEntry = typeof jobTimeEntries.$inferInsert;
export const insertJobTimeEntrySchema = createInsertSchema(jobTimeEntries);
export const selectJobTimeEntrySchema = createSelectSchema(jobTimeEntries);

// Invoice Types
export type Invoice = typeof invoices.$inferSelect;
export type InsertInvoice = typeof invoices.$inferInsert;
export const insertInvoiceSchema = createInsertSchema(invoices);
export const selectInvoiceSchema = createSelectSchema(invoices);

// Payment Types
export type Payment = typeof payments.$inferSelect;
export type InsertPayment = typeof payments.$inferInsert;
export const insertPaymentSchema = createInsertSchema(payments);
export const selectPaymentSchema = createSelectSchema(payments);

// Schedule Slot Types
export type ScheduleSlot = typeof scheduleSlots.$inferSelect;
export type InsertScheduleSlot = typeof scheduleSlots.$inferInsert;
export const insertScheduleSlotSchema = createInsertSchema(scheduleSlots);
export const selectScheduleSlotSchema = createSelectSchema(scheduleSlots);

// Dispatch Board Types
export type DispatchBoard = typeof dispatchBoard.$inferSelect;
export type InsertDispatchBoard = typeof dispatchBoard.$inferInsert;
export const insertDispatchBoardSchema = createInsertSchema(dispatchBoard);
export const selectDispatchBoardSchema = createSelectSchema(dispatchBoard);

// Inventory Types
export type Inventory = typeof inventory.$inferSelect;
export type InsertInventory = typeof inventory.$inferInsert;
export const insertInventorySchema = createInsertSchema(inventory);
export const selectInventorySchema = createSelectSchema(inventory);

// Technician Inventory Types
export type TechnicianInventory = typeof technicianInventory.$inferSelect;
export type InsertTechnicianInventory = typeof technicianInventory.$inferInsert;
export const insertTechnicianInventorySchema = createInsertSchema(technicianInventory);
export const selectTechnicianInventorySchema = createSelectSchema(technicianInventory);

// Vehicle Types
export type Vehicle = typeof vehicles.$inferSelect;
export type InsertVehicle = typeof vehicles.$inferInsert;
export const insertVehicleSchema = createInsertSchema(vehicles);
export const selectVehicleSchema = createSelectSchema(vehicles);

// Equipment Types
export type Equipment = typeof equipment.$inferSelect;
export type InsertEquipment = typeof equipment.$inferInsert;
export const insertEquipmentSchema = createInsertSchema(equipment);
export const selectEquipmentSchema = createSelectSchema(equipment);

// Communication Types
export type Communication = typeof communications.$inferSelect;
export type InsertCommunication = typeof communications.$inferInsert;
export const insertCommunicationSchema = createInsertSchema(communications);
export const selectCommunicationSchema = createSelectSchema(communications);

// AI Agent Types
export type AIAgent = typeof aiAgents.$inferSelect;
export type InsertAIAgent = typeof aiAgents.$inferInsert;
export const insertAIAgentSchema = createInsertSchema(aiAgents);
export const selectAIAgentSchema = createSelectSchema(aiAgents);

// AI Conversation Types
export type AIConversation = typeof aiConversations.$inferSelect;
export type InsertAIConversation = typeof aiConversations.$inferInsert;
export const insertAIConversationSchema = createInsertSchema(aiConversations);
export const selectAIConversationSchema = createSelectSchema(aiConversations);

// Knowledge Base Types
export type KnowledgeBase = typeof knowledgeBases.$inferSelect;
export type InsertKnowledgeBase = typeof knowledgeBases.$inferInsert;
export const insertKnowledgeBaseSchema = createInsertSchema(knowledgeBases);
export const selectKnowledgeBaseSchema = createSelectSchema(knowledgeBases);

// Automation Workflow Types
export type AutomationWorkflow = typeof automationWorkflows.$inferSelect;
export type InsertAutomationWorkflow = typeof automationWorkflows.$inferInsert;
export const insertAutomationWorkflowSchema = createInsertSchema(automationWorkflows);
export const selectAutomationWorkflowSchema = createSelectSchema(automationWorkflows);

// Service Agreement Template Types
export type ServiceAgreementTemplate = typeof serviceAgreementTemplates.$inferSelect;
export type InsertServiceAgreementTemplate = typeof serviceAgreementTemplates.$inferInsert;
export const insertServiceAgreementTemplateSchema = createInsertSchema(serviceAgreementTemplates);
export const selectServiceAgreementTemplateSchema = createSelectSchema(serviceAgreementTemplates);

// Customer Service Agreement Types
export type CustomerServiceAgreement = typeof customerServiceAgreements.$inferSelect;
export type InsertCustomerServiceAgreement = typeof customerServiceAgreements.$inferInsert;
export const insertCustomerServiceAgreementSchema = createInsertSchema(customerServiceAgreements);
export const selectCustomerServiceAgreementSchema = createSelectSchema(customerServiceAgreements);

// Lead Types
export type Lead = typeof leads.$inferSelect;
export type InsertLead = typeof leads.$inferInsert;
export const insertLeadSchema = createInsertSchema(leads);
export const selectLeadSchema = createSelectSchema(leads);

// Marketing Campaign Types
export type MarketingCampaign = typeof marketingCampaigns.$inferSelect;
export type InsertMarketingCampaign = typeof marketingCampaigns.$inferInsert;
export const insertMarketingCampaignSchema = createInsertSchema(marketingCampaigns);
export const selectMarketingCampaignSchema = createSelectSchema(marketingCampaigns);

// Review Types
export type Review = typeof reviews.$inferSelect;
export type InsertReview = typeof reviews.$inferInsert;
export const insertReviewSchema = createInsertSchema(reviews);
export const selectReviewSchema = createSelectSchema(reviews);

// Report Snapshot Types
export type ReportSnapshot = typeof reportSnapshots.$inferSelect;
export type InsertReportSnapshot = typeof reportSnapshots.$inferInsert;
export const insertReportSnapshotSchema = createInsertSchema(reportSnapshots);
export const selectReportSnapshotSchema = createSelectSchema(reportSnapshots);

// Integration Types
export type Integration = typeof integrations.$inferSelect;
export type InsertIntegration = typeof integrations.$inferInsert;
export const insertIntegrationSchema = createInsertSchema(integrations);
export const selectIntegrationSchema = createSelectSchema(integrations);

// Vendor Types
export type Vendor = typeof vendors.$inferSelect;
export type InsertVendor = typeof vendors.$inferInsert;
export const insertVendorSchema = createInsertSchema(vendors);
export const selectVendorSchema = createSelectSchema(vendors);

// ============================================================================
// COMPLETE SCHEMA EXPORT
// This is a comprehensive field service management database schema with:
// - 40+ tables covering all business operations
// - Full AI integration for estimates, dispatch, communications
// - Multi-tenant architecture with company isolation
// - QuickBooks/Stripe/Twilio integration support
// - Mobile-first design with offline capabilities
// - Comprehensive indexing for performance
// ============================================================================
