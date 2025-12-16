// Field Service Module - Constants
// Enums, validation rules, defaults, and status transition state machines

// ============================================================================
// STATUS ENUMS
// ============================================================================

export const JobStatus = {
  UNSCHEDULED: 'unscheduled',
  SCHEDULED: 'scheduled',
  DISPATCHED: 'dispatched',
  EN_ROUTE: 'en_route',
  ON_SITE: 'on_site',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
  INVOICED: 'invoiced',
  PAID: 'paid',
  CANCELLED: 'cancelled',
} as const;

export type JobStatusType = typeof JobStatus[keyof typeof JobStatus];

export const EstimateStatus = {
  DRAFT: 'draft',
  SENT: 'sent',
  VIEWED: 'viewed',
  APPROVED: 'approved',
  DECLINED: 'declined',
  CONVERTED: 'converted',
  EXPIRED: 'expired',
} as const;

export type EstimateStatusType = typeof EstimateStatus[keyof typeof EstimateStatus];

export const TechnicianStatus = {
  AVAILABLE: 'available',
  EN_ROUTE: 'en_route',
  ON_JOB: 'on_job',
  ON_BREAK: 'on_break',
  RETURNING: 'returning',
  OFF_DUTY: 'off_duty',
  UNAVAILABLE: 'unavailable',
} as const;

export type TechnicianStatusType = typeof TechnicianStatus[keyof typeof TechnicianStatus];

export const PaymentStatus = {
  PENDING: 'pending',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
  FAILED: 'failed',
  REFUNDED: 'refunded',
  PARTIALLY_REFUNDED: 'partially_refunded',
} as const;

export type PaymentStatusType = typeof PaymentStatus[keyof typeof PaymentStatus];

// ============================================================================
// TYPE ENUMS
// ============================================================================

export const JobType = {
  SERVICE_CALL: 'service_call',
  MAINTENANCE: 'maintenance',
  INSTALLATION: 'installation',
  REPAIR: 'repair',
  INSPECTION: 'inspection',
  ESTIMATE: 'estimate',
  EMERGENCY: 'emergency',
  WARRANTY: 'warranty',
  CALLBACK: 'callback',
} as const;

export type JobTypeType = typeof JobType[keyof typeof JobType];

export const Priority = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  EMERGENCY: 'emergency',
} as const;

export type PriorityType = typeof Priority[keyof typeof Priority];

export const Trade = {
  HVAC: 'hvac',
  PLUMBING: 'plumbing',
  ELECTRICAL: 'electrical',
  ROOFING: 'roofing',
  GENERAL: 'general',
} as const;

export type TradeType = typeof Trade[keyof typeof Trade];

export const CustomerType = {
  RESIDENTIAL: 'residential',
  COMMERCIAL: 'commercial',
} as const;

export type CustomerTypeType = typeof CustomerType[keyof typeof CustomerType];

export const CustomerTier = {
  STANDARD: 'standard',
  GOLD: 'gold',
  PLATINUM: 'platinum',
  VIP: 'vip',
} as const;

export type CustomerTierType = typeof CustomerTier[keyof typeof CustomerTier];

export const SkillLevel = {
  APPRENTICE: 'apprentice',
  JOURNEYMAN: 'journeyman',
  SENIOR: 'senior',
  MASTER: 'master',
} as const;

export type SkillLevelType = typeof SkillLevel[keyof typeof SkillLevel];

export const EstimateType = {
  STANDARD: 'standard',
  GOOD_BETTER_BEST: 'good_better_best',
  TIME_AND_MATERIAL: 'time_and_material',
  FLAT_RATE: 'flat_rate',
} as const;

export type EstimateTypeType = typeof EstimateType[keyof typeof EstimateType];

export const PaymentMethod = {
  CASH: 'cash',
  CHECK: 'check',
  CREDIT_CARD: 'credit_card',
  ACH: 'ach',
  FINANCING: 'financing',
} as const;

export type PaymentMethodType = typeof PaymentMethod[keyof typeof PaymentMethod];

export const ItemType = {
  PART: 'part',
  LABOR: 'labor',
  EQUIPMENT: 'equipment',
  SERVICE: 'service',
  FEE: 'fee',
  DISCOUNT: 'discount',
  TAX: 'tax',
} as const;

export type ItemTypeType = typeof ItemType[keyof typeof ItemType];

export const LocationType = {
  PRIMARY: 'primary',
  SECONDARY: 'secondary',
  BILLING: 'billing',
  SERVICE: 'service',
} as const;

export type LocationTypeType = typeof LocationType[keyof typeof LocationType];

export const PropertyType = {
  SINGLE_FAMILY: 'single_family',
  MULTI_FAMILY: 'multi_family',
  CONDO: 'condo',
  APARTMENT: 'apartment',
  COMMERCIAL: 'commercial',
  INDUSTRIAL: 'industrial',
} as const;

export type PropertyTypeType = typeof PropertyType[keyof typeof PropertyType];

export const EquipmentCondition = {
  EXCELLENT: 'excellent',
  GOOD: 'good',
  FAIR: 'fair',
  POOR: 'poor',
  FAILED: 'failed',
} as const;

export type EquipmentConditionType = typeof EquipmentCondition[keyof typeof EquipmentCondition];

export const CommunicationType = {
  CALL: 'call',
  SMS: 'sms',
  EMAIL: 'email',
  VOICEMAIL: 'voicemail',
} as const;

export type CommunicationTypeType = typeof CommunicationType[keyof typeof CommunicationType];

export const CampaignType = {
  SEASONAL: 'seasonal',
  PROMOTIONAL: 'promotional',
  MAINTENANCE_REMINDER: 'maintenance_reminder',
  REVIEW_REQUEST: 'review_request',
  REFERRAL: 'referral',
} as const;

export type CampaignTypeType = typeof CampaignType[keyof typeof CampaignType];

export const InventoryTransactionType = {
  RESTOCK: 'restock',
  USAGE: 'usage',
  TRANSFER: 'transfer',
  ADJUSTMENT: 'adjustment',
  RETURN: 'return',
} as const;

export type InventoryTransactionTypeType = typeof InventoryTransactionType[keyof typeof InventoryTransactionType];

export const ServiceAgreementStatus = {
  ACTIVE: 'active',
  EXPIRED: 'expired',
  CANCELLED: 'cancelled',
  SUSPENDED: 'suspended',
} as const;

export type ServiceAgreementStatusType = typeof ServiceAgreementStatus[keyof typeof ServiceAgreementStatus];

// ============================================================================
// STATUS TRANSITION FINITE STATE MACHINES
// ============================================================================

/**
 * Valid job status transitions
 * Ensures status changes follow proper workflow
 */
export const VALID_JOB_STATUS_TRANSITIONS: Record<JobStatusType, JobStatusType[]> = {
  [JobStatus.UNSCHEDULED]: [
    JobStatus.SCHEDULED,
    JobStatus.CANCELLED,
  ],
  [JobStatus.SCHEDULED]: [
    JobStatus.DISPATCHED,
    JobStatus.UNSCHEDULED,
    JobStatus.CANCELLED,
  ],
  [JobStatus.DISPATCHED]: [
    JobStatus.EN_ROUTE,
    JobStatus.CANCELLED,
  ],
  [JobStatus.EN_ROUTE]: [
    JobStatus.ON_SITE,
    JobStatus.CANCELLED,
  ],
  [JobStatus.ON_SITE]: [
    JobStatus.IN_PROGRESS,
    JobStatus.CANCELLED,
  ],
  [JobStatus.IN_PROGRESS]: [
    JobStatus.COMPLETED,
    JobStatus.CANCELLED,
  ],
  [JobStatus.COMPLETED]: [
    JobStatus.INVOICED,
  ],
  [JobStatus.INVOICED]: [
    JobStatus.PAID,
  ],
  [JobStatus.PAID]: [],
  [JobStatus.CANCELLED]: [],
};

/**
 * Valid estimate status transitions
 */
export const VALID_ESTIMATE_STATUS_TRANSITIONS: Record<EstimateStatusType, EstimateStatusType[]> = {
  [EstimateStatus.DRAFT]: [
    EstimateStatus.SENT,
  ],
  [EstimateStatus.SENT]: [
    EstimateStatus.VIEWED,
    EstimateStatus.EXPIRED,
  ],
  [EstimateStatus.VIEWED]: [
    EstimateStatus.APPROVED,
    EstimateStatus.DECLINED,
    EstimateStatus.EXPIRED,
  ],
  [EstimateStatus.APPROVED]: [
    EstimateStatus.CONVERTED,
  ],
  [EstimateStatus.DECLINED]: [],
  [EstimateStatus.CONVERTED]: [],
  [EstimateStatus.EXPIRED]: [],
};

// ============================================================================
// VALIDATION RULES
// ============================================================================

export const VALIDATION = {
  // Customer
  CUSTOMER_NAME_MIN_LENGTH: 2,
  CUSTOMER_NAME_MAX_LENGTH: 100,
  CUSTOMER_EMAIL_REGEX: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  CUSTOMER_PHONE_REGEX: /^\+?1?\d{10,14}$/,

  // Job
  JOB_NUMBER_PREFIX: 'JOB',
  JOB_DESCRIPTION_MAX_LENGTH: 2000,
  JOB_DURATION_MIN_MINUTES: 15,
  JOB_DURATION_MAX_MINUTES: 480,

  // Estimate
  ESTIMATE_NUMBER_PREFIX: 'EST',
  ESTIMATE_VALID_DAYS_DEFAULT: 30,
  ESTIMATE_LINE_ITEM_MAX: 100,

  // Payment
  PAYMENT_AMOUNT_MIN: 0.01,
  PAYMENT_AMOUNT_MAX: 999999.99,

  // GPS
  LATITUDE_MIN: -90,
  LATITUDE_MAX: 90,
  LONGITUDE_MIN: -180,
  LONGITUDE_MAX: 180,

  // Inventory
  STOCK_QUANTITY_MIN: 0,
  REORDER_LEVEL_MIN: 0,

  // Service Agreement
  SERVICE_AGREEMENT_MIN_MONTHS: 1,
  SERVICE_AGREEMENT_MAX_MONTHS: 60,
} as const;

// ============================================================================
// DEFAULT VALUES
// ============================================================================

export const DEFAULTS = {
  // System
  CACHE_TTL: 5 * 60 * 1000, // 5 minutes
  PAGE_SIZE: 50,
  MAX_PAGE_SIZE: 200,

  // Tax
  TAX_RATE_PERCENT: 8.6, // Phoenix, AZ default (can be overridden per location)
  TAX_RATE_DECIMAL: 0.086,

  // GPS
  GPS_UPDATE_INTERVAL_SECONDS: 30,
  GPS_ACCURACY_THRESHOLD_METERS: 50,

  // Scheduling
  DEFAULT_JOB_DURATION_MINUTES: 60,
  DEFAULT_BUFFER_MINUTES: 15,
  WORKDAY_START_TIME: '08:00',
  WORKDAY_END_TIME: '17:00',
  EMERGENCY_RESPONSE_TIME_MINUTES: 60,

  // Estimates
  ESTIMATE_VALID_DAYS: 30,
  ESTIMATE_DEPOSIT_PERCENT: 25,

  // Payments
  STRIPE_PROCESSING_FEE_PERCENT: 2.9,
  STRIPE_PROCESSING_FEE_FIXED: 0.30,

  // Inventory
  LOW_STOCK_THRESHOLD_MULTIPLIER: 1.5, // Multiplier of reorder level
  TRUCK_STOCK_RESTOCK_DAYS: 7,

  // Service Agreements
  SERVICE_AGREEMENT_REMINDER_DAYS: 30, // Remind 30 days before expiration

  // Communication
  SMS_CHARACTER_LIMIT: 160,
  REVIEW_REQUEST_DELAY_HOURS: 24,

  // AI
  AI_CONFIDENCE_THRESHOLD: 0.7,
  AI_MAX_RECOMMENDATIONS: 5,

  // Performance Metrics
  TARGET_CALLBACK_RATE_PERCENT: 5,
  TARGET_COMPLETION_TIME_PERCENT: 90, // 90% of jobs completed on time
  TARGET_CUSTOMER_RATING: 4.5,
} as const;

// ============================================================================
// TIME CONSTANTS
// ============================================================================

export const TIME = {
  MINUTES_PER_HOUR: 60,
  HOURS_PER_DAY: 24,
  DAYS_PER_WEEK: 7,
  MILLISECONDS_PER_SECOND: 1000,
  SECONDS_PER_MINUTE: 60,
  MINUTES_PER_DAY: 1440,
} as const;

// ============================================================================
// ERROR MESSAGES
// ============================================================================

export const ERROR_MESSAGES = {
  // Generic
  REQUIRED_FIELD: 'This field is required',
  INVALID_FORMAT: 'Invalid format',
  NOT_FOUND: 'Record not found',
  UNAUTHORIZED: 'Unauthorized access',
  VALIDATION_FAILED: 'Validation failed',

  // Customer
  CUSTOMER_EMAIL_EXISTS: 'Customer with this email already exists',
  CUSTOMER_NOT_FOUND: 'Customer not found',
  CUSTOMER_HAS_JOBS: 'Cannot delete customer with existing jobs',

  // Job
  JOB_NOT_FOUND: 'Job not found',
  INVALID_STATUS_TRANSITION: 'Invalid status transition',
  JOB_ALREADY_ASSIGNED: 'Job is already assigned to another technician',
  TECHNICIAN_UNAVAILABLE: 'Technician is not available',

  // Estimate
  ESTIMATE_NOT_FOUND: 'Estimate not found',
  ESTIMATE_ALREADY_CONVERTED: 'Estimate has already been converted to a job',
  ESTIMATE_EXPIRED: 'Estimate has expired',
  ESTIMATE_NOT_APPROVED: 'Only approved estimates can be converted to jobs',

  // Payment
  PAYMENT_FAILED: 'Payment processing failed',
  PAYMENT_AMOUNT_INVALID: 'Payment amount is invalid',
  REFUND_AMOUNT_EXCEEDS: 'Refund amount exceeds original payment',

  // Inventory
  INSUFFICIENT_STOCK: 'Insufficient stock available',
  INVALID_QUANTITY: 'Invalid quantity',

  // Service Agreement
  SERVICE_AGREEMENT_NOT_ACTIVE: 'Service agreement is not active',
  SERVICE_AGREEMENT_EXPIRED: 'Service agreement has expired',

  // GPS
  INVALID_COORDINATES: 'Invalid GPS coordinates',
  LOCATION_UPDATE_FAILED: 'Failed to update location',

  // General
  AIRTABLE_ERROR: 'Airtable operation failed',
  NETWORK_ERROR: 'Network error occurred',
  UNKNOWN_ERROR: 'An unknown error occurred',
} as const;

// ============================================================================
// SUCCESS MESSAGES
// ============================================================================

export const SUCCESS_MESSAGES = {
  CUSTOMER_CREATED: 'Customer created successfully',
  JOB_CREATED: 'Job created successfully',
  JOB_ASSIGNED: 'Job assigned to technician',
  JOB_COMPLETED: 'Job completed successfully',
  ESTIMATE_SENT: 'Estimate sent to customer',
  ESTIMATE_CONVERTED: 'Estimate converted to job',
  PAYMENT_PROCESSED: 'Payment processed successfully',
  INVENTORY_UPDATED: 'Inventory updated successfully',
} as const;

// ============================================================================
// FEATURE FLAGS
// ============================================================================

export const FEATURES = {
  AI_RECOMMENDATIONS: true,
  GPS_TRACKING: true,
  MOBILE_APP: true,
  VOICE_INTEGRATION: true,
  REAL_TIME_DISPATCH: true,
  SERVICE_AGREEMENTS: true,
  INVENTORY_MANAGEMENT: true,
  MARKETING_CAMPAIGNS: true,
  REVIEW_REQUESTS: true,
} as const;
