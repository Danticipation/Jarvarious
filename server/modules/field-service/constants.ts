// TradeFlow Module - Constants and Enums
// Configuration constants for HVAC, plumbing, electrical, and field service operations

// ============================================================================
// JOB CONSTANTS
// ============================================================================

export const JobStatus = {
  UNSCHEDULED: 'unscheduled',
  SCHEDULED: 'scheduled',
  DISPATCHED: 'dispatched',
  EN_ROUTE: 'en_route',
  ON_SITE: 'on_site',
  IN_PROGRESS: 'in_progress',
  ON_HOLD: 'on_hold',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
  REQUIRES_FOLLOWUP: 'requires_followup',
} as const;

export type JobStatusType = (typeof JobStatus)[keyof typeof JobStatus];

export const JobType = {
  SERVICE_CALL: 'service_call',
  MAINTENANCE: 'maintenance',
  INSTALLATION: 'installation',
  REPAIR: 'repair',
  INSPECTION: 'inspection',
  ESTIMATE_ONLY: 'estimate_only',
  WARRANTY: 'warranty',
  CALLBACK: 'callback',
  EMERGENCY: 'emergency',
} as const;

export type JobTypeType = (typeof JobType)[keyof typeof JobType];

export const JobPriority = {
  EMERGENCY: 'emergency',
  HIGH: 'high',
  MEDIUM: 'medium',
  LOW: 'low',
  SCHEDULED: 'scheduled',
} as const;

export type JobPriorityType = (typeof JobPriority)[keyof typeof JobPriority];

export const Trade = {
  HVAC: 'hvac',
  PLUMBING: 'plumbing',
  ELECTRICAL: 'electrical',
  ROOFING: 'roofing',
  GENERAL: 'general',
  APPLIANCE: 'appliance',
} as const;

export type TradeType = (typeof Trade)[keyof typeof Trade];

// ============================================================================
// TECHNICIAN CONSTANTS
// ============================================================================

export const TechnicianStatus = {
  AVAILABLE: 'available',
  ON_JOB: 'on_job',
  EN_ROUTE: 'en_route',
  BREAK: 'break',
  OFF_DUTY: 'off_duty',
  VACATION: 'vacation',
  SICK: 'sick',
  TERMINATED: 'terminated',
} as const;

export type TechnicianStatusType = (typeof TechnicianStatus)[keyof typeof TechnicianStatus];

export const SkillLevel = {
  APPRENTICE: 'apprentice',
  JOURNEYMAN: 'journeyman',
  SENIOR: 'senior',
  MASTER: 'master',
} as const;

export type SkillLevelType = (typeof SkillLevel)[keyof typeof SkillLevel];

export const EmploymentType = {
  EMPLOYEE: 'employee',
  CONTRACTOR: 'contractor',
  SUBCONTRACTOR: 'subcontractor',
} as const;

export type EmploymentTypeType = (typeof EmploymentType)[keyof typeof EmploymentType];

// ============================================================================
// ESTIMATE CONSTANTS
// ============================================================================

export const EstimateStatus = {
  DRAFT: 'draft',
  SENT: 'sent',
  VIEWED: 'viewed',
  APPROVED: 'approved',
  DECLINED: 'declined',
  EXPIRED: 'expired',
  CONVERTED: 'converted',
} as const;

export type EstimateStatusType = (typeof EstimateStatus)[keyof typeof EstimateStatus];

export const EstimateType = {
  STANDARD: 'standard',
  GOOD_BETTER_BEST: 'good_better_best',
  MULTI_OPTION: 'multi_option',
} as const;

export type EstimateTypeType = (typeof EstimateType)[keyof typeof EstimateType];

// ============================================================================
// PAYMENT CONSTANTS
// ============================================================================

export const PaymentStatus = {
  PENDING: 'pending',
  PROCESSING: 'processing',
  COMPLETED: 'completed',
  FAILED: 'failed',
  REFUNDED: 'refunded',
  VOIDED: 'voided',
} as const;

export type PaymentStatusType = (typeof PaymentStatus)[keyof typeof PaymentStatus];

export const PaymentMethod = {
  CASH: 'cash',
  CHECK: 'check',
  CREDIT_CARD: 'credit_card',
  DEBIT_CARD: 'debit_card',
  ACH: 'ach',
  FINANCING: 'financing',
  INVOICE: 'invoice',
} as const;

export type PaymentMethodType = (typeof PaymentMethod)[keyof typeof PaymentMethod];

// ============================================================================
// INVENTORY CONSTANTS
// ============================================================================

export const TransactionType = {
  PURCHASE: 'purchase',
  RETURN_TO_VENDOR: 'return_to_vendor',
  TRANSFER_IN: 'transfer_in',
  TRANSFER_OUT: 'transfer_out',
  USED_ON_JOB: 'used_on_job',
  ADJUSTMENT_UP: 'adjustment_up',
  ADJUSTMENT_DOWN: 'adjustment_down',
  DAMAGED: 'damaged',
  EXPIRED: 'expired',
  COUNT: 'count',
} as const;

export type TransactionTypeType = (typeof TransactionType)[keyof typeof TransactionType];

export const LocationType = {
  WAREHOUSE: 'warehouse',
  TRUCK: 'truck',
  TECHNICIAN: 'technician',
} as const;

export type LocationTypeType = (typeof LocationType)[keyof typeof LocationType];

// ============================================================================
// SERVICE AGREEMENT CONSTANTS
// ============================================================================

export const ServiceAgreementStatus = {
  DRAFT: 'draft',
  PENDING: 'pending',
  ACTIVE: 'active',
  EXPIRED: 'expired',
  CANCELLED: 'cancelled',
  SUSPENDED: 'suspended',
} as const;

export type ServiceAgreementStatusType = (typeof ServiceAgreementStatus)[keyof typeof ServiceAgreementStatus];

export const PlanType = {
  MAINTENANCE: 'maintenance',
  PROTECTION: 'protection',
  PREMIUM: 'premium',
  CUSTOM: 'custom',
} as const;

export type PlanTypeType = (typeof PlanType)[keyof typeof PlanType];

// ============================================================================
// CUSTOMER CONSTANTS
// ============================================================================

export const CustomerType = {
  RESIDENTIAL: 'residential',
  COMMERCIAL: 'commercial',
  PROPERTY_MANAGER: 'property_manager',
} as const;

export type CustomerTypeType = (typeof CustomerType)[keyof typeof CustomerType];

export const CustomerTier = {
  STANDARD: 'standard',
  PREFERRED: 'preferred',
  VIP: 'vip',
} as const;

export type CustomerTierType = (typeof CustomerTier)[keyof typeof CustomerTier];

export const Source = {
  REFERRAL: 'referral',
  GOOGLE: 'google',
  FACEBOOK: 'facebook',
  YELP: 'yelp',
  HOME_ADVISOR: 'home_advisor',
  ANGI: 'angi',
  THUMBTACK: 'thumbtack',
  WEBSITE: 'website',
  PHONE: 'phone',
  WALK_IN: 'walk_in',
  OTHER: 'other',
} as const;

export type SourceType = (typeof Source)[keyof typeof Source];

// ============================================================================
// COMMUNICATION CONSTANTS
// ============================================================================

export const CommunicationType = {
  CALL_INBOUND: 'call_inbound',
  CALL_OUTBOUND: 'call_outbound',
  SMS_INBOUND: 'sms_inbound',
  SMS_OUTBOUND: 'sms_outbound',
  EMAIL_INBOUND: 'email_inbound',
  EMAIL_OUTBOUND: 'email_outbound',
  VOICEMAIL: 'voicemail',
} as const;

export type CommunicationTypeType = (typeof CommunicationType)[keyof typeof CommunicationType];

export const CallDisposition = {
  ANSWERED: 'answered',
  NO_ANSWER: 'no_answer',
  BUSY: 'busy',
  VOICEMAIL: 'voicemail',
  FAILED: 'failed',
} as const;

export type CallDispositionType = (typeof CallDisposition)[keyof typeof CallDisposition];

export const Sentiment = {
  POSITIVE: 'positive',
  NEUTRAL: 'neutral',
  NEGATIVE: 'negative',
} as const;

export type SentimentType = (typeof Sentiment)[keyof typeof Sentiment];

// ============================================================================
// EQUIPMENT CONSTANTS
// ============================================================================

export const EquipmentType = {
  AC_UNIT: 'ac_unit',
  FURNACE: 'furnace',
  HEAT_PUMP: 'heat_pump',
  WATER_HEATER: 'water_heater',
  TANKLESS_WATER_HEATER: 'tankless_water_heater',
  BOILER: 'boiler',
  AIR_HANDLER: 'air_handler',
  THERMOSTAT: 'thermostat',
  DUCTWORK: 'ductwork',
  MINI_SPLIT: 'mini_split',
  PACKAGE_UNIT: 'package_unit',
  OTHER: 'other',
} as const;

export type EquipmentTypeType = (typeof EquipmentType)[keyof typeof EquipmentType];

export const EquipmentCondition = {
  EXCELLENT: 'excellent',
  GOOD: 'good',
  FAIR: 'fair',
  POOR: 'poor',
  NEEDS_REPLACEMENT: 'needs_replacement',
} as const;

export type EquipmentConditionType = (typeof EquipmentCondition)[keyof typeof EquipmentCondition];

// ============================================================================
// DEFAULTS
// ============================================================================

export const DEFAULTS = {
  CACHE_TTL: 5 * 60 * 1000, // 5 minutes
  ESTIMATED_DURATION_MINUTES: 60,
  SERVICE_RADIUS_MILES: 30,
  TAX_RATE_PERCENT: 8.6, // Phoenix, AZ default
  GPS_UPDATE_INTERVAL_SECONDS: 30,
  DEFAULT_START_TIME: '08:00',
  DEFAULT_END_TIME: '17:00',
  MAINTENANCE_INTERVAL_MONTHS: 12,
  AUTO_RENEW_SERVICE_AGREEMENTS: true,
} as const;

// ============================================================================
// STATUS TRANSITION RULES
// ============================================================================

export const VALID_JOB_STATUS_TRANSITIONS: Record<JobStatusType, JobStatusType[]> = {
  [JobStatus.UNSCHEDULED]: [JobStatus.SCHEDULED, JobStatus.CANCELLED],
  [JobStatus.SCHEDULED]: [JobStatus.DISPATCHED, JobStatus.UNSCHEDULED, JobStatus.CANCELLED],
  [JobStatus.DISPATCHED]: [JobStatus.EN_ROUTE, JobStatus.SCHEDULED, JobStatus.CANCELLED],
  [JobStatus.EN_ROUTE]: [JobStatus.ON_SITE, JobStatus.DISPATCHED, JobStatus.CANCELLED],
  [JobStatus.ON_SITE]: [JobStatus.IN_PROGRESS, JobStatus.ON_HOLD, JobStatus.CANCELLED],
  [JobStatus.IN_PROGRESS]: [JobStatus.COMPLETED, JobStatus.ON_HOLD, JobStatus.REQUIRES_FOLLOWUP],
  [JobStatus.ON_HOLD]: [JobStatus.IN_PROGRESS, JobStatus.CANCELLED],
  [JobStatus.COMPLETED]: [JobStatus.REQUIRES_FOLLOWUP],
  [JobStatus.CANCELLED]: [JobStatus.UNSCHEDULED],
  [JobStatus.REQUIRES_FOLLOWUP]: [JobStatus.SCHEDULED, JobStatus.COMPLETED],
};

// ============================================================================
// VALIDATION RULES
// ============================================================================

export const VALIDATION = {
  MIN_ESTIMATE_VALIDITY_DAYS: 7,
  MAX_ESTIMATE_VALIDITY_DAYS: 90,
  MIN_JOB_DURATION_MINUTES: 15,
  MAX_JOB_DURATION_MINUTES: 480, // 8 hours
  MAX_FOLLOW_UP_ATTEMPTS: 5,
  GPS_ACCURACY_THRESHOLD_METERS: 50,
  PAYMENT_AMOUNT_MIN: 0.01,
  PAYMENT_AMOUNT_MAX: 100000,
} as const;

// ============================================================================
// ERROR MESSAGES
// ============================================================================

export const ERROR_MESSAGES = {
  PAYMENT_AMOUNT_INVALID: 'Invalid payment amount',
  CUSTOMER_NOT_FOUND: 'Customer not found',
  PAYMENT_FAILED: 'Payment processing failed',
  REFUND_AMOUNT_EXCEEDS: 'Refund amount exceeds original payment',
  JOB_NOT_FOUND: 'Job not found',
  TECHNICIAN_NOT_FOUND: 'Technician not found',
  ESTIMATE_NOT_FOUND: 'Estimate not found',
  INVENTORY_NOT_FOUND: 'Inventory item not found',
  INSUFFICIENT_INVENTORY: 'Insufficient inventory',
  INVALID_STATUS_TRANSITION: 'Invalid status transition',
  UNAUTHORIZED: 'Unauthorized access',
  VALIDATION_FAILED: 'Validation failed',
} as const;

// ============================================================================
// SUCCESS MESSAGES
// ============================================================================

export const SUCCESS_MESSAGES = {
  PAYMENT_PROCESSED: 'Payment processed successfully',
  PAYMENT_REFUNDED: 'Payment refunded successfully',
  PAYMENT_VOIDED: 'Payment voided successfully',
  JOB_CREATED: 'Job created successfully',
  JOB_UPDATED: 'Job updated successfully',
  ESTIMATE_SENT: 'Estimate sent successfully',
  ESTIMATE_APPROVED: 'Estimate approved successfully',
  TECHNICIAN_ASSIGNED: 'Technician assigned successfully',
  INVENTORY_UPDATED: 'Inventory updated successfully',
} as const;
