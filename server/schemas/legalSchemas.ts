/**
 * LegalFlow Validation Schemas
 * Zod schemas for request validation
 */

import { z } from 'zod';

// ============================================================================
// CLIENT SCHEMAS
// ============================================================================

export const createClientSchema = z.object({
  clientType: z.enum(['individual', 'business']),

  // Individual fields
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  middleName: z.string().max(100).optional(),
  dateOfBirth: z.string().optional(), // ISO date string
  ssnLast4: z.string().length(4).optional(),

  // Business fields
  companyName: z.string().min(1).max(255).optional(),
  companyEin: z.string().max(20).optional(),

  // Contact information
  email: z.string().email().optional(),
  phone: z.string().max(50).optional(),
  mobile: z.string().max(50).optional(),
  fax: z.string().max(50).optional(),

  // Address
  addressLine1: z.string().max(255).optional(),
  addressLine2: z.string().max(255).optional(),
  city: z.string().max(100).optional(),
  state: z.string().max(50).optional(),
  zipCode: z.string().max(20).optional(),
  country: z.string().max(100).optional(),

  // Portal
  portalEnabled: z.boolean().optional(),

  // Billing
  billingAddressSameAsPrimary: z.boolean().optional(),

  // Preferences
  preferredContactMethod: z.enum(['email', 'phone', 'sms']).optional(),
  language: z.string().max(10).optional(),

  // Relationship
  primaryAttorneyId: z.string().uuid().optional(),
  referringSource: z.string().max(255).optional(),

  // Notes
  tags: z.array(z.string()).optional(),
  internalNotes: z.string().optional(),
}).refine((data) => {
  // Require either individual or business information
  if (data.clientType === 'individual') {
    return data.firstName && data.lastName;
  }
  return data.companyName;
}, {
  message: 'Individual clients require firstName and lastName; business clients require companyName',
});

export const updateClientSchema = createClientSchema.partial();

// ============================================================================
// MATTER SCHEMAS
// ============================================================================

export const createMatterSchema = z.object({
  matterName: z.string().min(1).max(255),
  matterDescription: z.string().optional(),

  // Client(s)
  clientIds: z.array(z.string().uuid()).min(1), // At least one client required

  // Status
  status: z.enum(['pending', 'active', 'on_hold', 'closed', 'archived']).optional(),

  // Practice area
  practiceArea: z.string().max(100).optional(),
  matterType: z.string().max(100).optional(),

  // Dates
  openedDate: z.string().optional(), // ISO date
  statuteOfLimitationsDate: z.string().optional(),

  // Billing
  billingType: z.enum(['hourly', 'flat_fee', 'contingency', 'pro_bono']),
  hourlyRate: z.number().positive().optional(),
  flatFeeAmount: z.number().positive().optional(),
  contingencyPercentage: z.number().min(0).max(100).optional(),
  retainerAmount: z.number().positive().optional(),

  // Assignment
  responsibleAttorneyId: z.string().uuid(),
  originatingAttorneyId: z.string().uuid().optional(),

  // Court information
  courtName: z.string().max(255).optional(),
  courtCaseNumber: z.string().max(100).optional(),
  judgeName: z.string().max(255).optional(),
  jurisdiction: z.string().max(100).optional(),

  // Risk
  conflictWaiverObtained: z.boolean().optional(),
  riskLevel: z.enum(['low', 'medium', 'high', 'critical']).optional(),
  riskNotes: z.string().optional(),

  // Financial
  estimatedValue: z.number().optional(),
  settlementAuthority: z.number().optional(),

  // Notes
  tags: z.array(z.string()).optional(),
  internalNotes: z.string().optional(),
});

export const updateMatterSchema = createMatterSchema.partial();

// ============================================================================
// TIME ENTRY SCHEMAS
// ============================================================================

export const createTimeEntrySchema = z.object({
  matterId: z.string().uuid(),

  // Time
  entryDate: z.string(), // ISO date
  durationMinutes: z.number().int().positive(),

  // Billing
  hourlyRate: z.number().positive(),
  isBillable: z.boolean().optional(),

  // Description
  description: z.string().min(1),
  taskCode: z.string().max(50).optional(), // UTBMS/LEDES
  activityType: z.string().max(100).optional(),
});

export const updateTimeEntrySchema = createTimeEntrySchema.partial();

// ============================================================================
// INVOICE SCHEMAS
// ============================================================================

export const createInvoiceSchema = z.object({
  matterId: z.string().uuid(),
  clientId: z.string().uuid(),

  // Dates
  invoiceDate: z.string(), // ISO date
  dueDate: z.string(),

  // Line items
  timeEntryIds: z.array(z.string().uuid()).optional(),
  lineItems: z.array(z.object({
    description: z.string(),
    quantity: z.number().positive(),
    rate: z.number().positive(),
    amount: z.number().positive(),
    lineItemType: z.enum(['time', 'expense', 'flat_fee', 'adjustment']).optional(),
  })).optional(),

  // Amounts
  taxRate: z.number().min(0).max(100).optional(),

  // Terms
  paymentTerms: z.string().optional(),
  lateFeePage: z.number().min(0).max(100).optional(),

  // Notes
  notes: z.string().optional(),
  internalNotes: z.string().optional(),
});

export const updateInvoiceSchema = createInvoiceSchema.partial();

// ============================================================================
// TRUST TRANSACTION SCHEMAS
// ============================================================================

export const createTrustTransactionSchema = z.object({
  trustAccountId: z.string().uuid(),
  clientId: z.string().uuid(),
  matterId: z.string().uuid().optional(),

  transactionDate: z.string(), // ISO date
  transactionType: z.enum(['deposit', 'withdrawal', 'transfer_to_operating', 'transfer_from_operating', 'interest', 'adjustment']),
  amount: z.number().positive(),

  description: z.string().min(1),
  referenceNumber: z.string().max(100).optional(),

  invoiceId: z.string().uuid().optional(),
  paymentId: z.string().uuid().optional(),
});

// ============================================================================
// DOCUMENT SCHEMAS
// ============================================================================

export const uploadDocumentSchema = z.object({
  matterId: z.string().uuid().optional(),
  clientId: z.string().uuid().optional(),

  documentType: z.string().max(100).optional(),
  documentCategory: z.string().max(100).optional(),
  status: z.enum(['draft', 'final', 'signed', 'filed', 'archived']).optional(),

  tags: z.array(z.string()).optional(),
  notes: z.string().optional(),
  isConfidential: z.boolean().optional(),
});

// ============================================================================
// CALENDAR EVENT SCHEMAS
// ============================================================================

export const createEventSchema = z.object({
  matterId: z.string().uuid().optional(),

  title: z.string().min(1).max(255),
  description: z.string().optional(),
  eventType: z.enum(['court_date', 'deposition', 'client_meeting', 'internal_meeting', 'deadline', 'conference_call', 'hearing', 'trial', 'other']),

  startDatetime: z.string(), // ISO datetime
  endDatetime: z.string(),
  isAllDay: z.boolean().optional(),
  timezone: z.string().max(50).optional(),

  location: z.string().max(255).optional(),
  courtName: z.string().max(255).optional(),
  courtroom: z.string().max(100).optional(),

  attendeeUserIds: z.array(z.string().uuid()).optional(),
  reminderMinutes: z.array(z.number()).optional(),

  isRecurring: z.boolean().optional(),
  recurrenceRule: z.string().optional(), // iCal RRULE format
});

export const updateEventSchema = createEventSchema.partial();

// ============================================================================
// DEADLINE SCHEMAS
// ============================================================================

export const createDeadlineSchema = z.object({
  matterId: z.string().uuid(),

  deadlineDate: z.string(), // ISO date
  deadlineTime: z.string().optional(), // HH:MM
  title: z.string().min(1).max(255),
  description: z.string().optional(),

  deadlineType: z.enum([
    'court_filing',
    'statute_of_limitations',
    'discovery',
    'hearing',
    'trial',
    'appeal',
    'response_due',
    'internal',
    'client_deadline',
    'other',
  ]),
  priority: z.enum(['low', 'medium', 'high', 'critical']).optional(),

  assignedToUserId: z.string().uuid().optional(),

  // Rules-based calculation
  triggeringEvent: z.string().max(255).optional(),
  triggeringDate: z.string().optional(),
  calculationRule: z.string().optional(),
  jurisdiction: z.string().max(100).optional(),
  courtRuleCitation: z.string().max(255).optional(),

  reminderDaysBefore: z.array(z.number()).optional(),
});

export const updateDeadlineSchema = createDeadlineSchema.partial();

// ============================================================================
// REPORT SCHEMAS
// ============================================================================

export const generateReportSchema = z.object({
  reportType: z.enum(['financial', 'productivity', 'ar_aging', 'time_summary', 'matter_profitability', 'custom']),
  startDate: z.string(), // ISO date
  endDate: z.string(),

  // Filters
  matterIds: z.array(z.string().uuid()).optional(),
  clientIds: z.array(z.string().uuid()).optional(),
  userIds: z.array(z.string().uuid()).optional(),
  practiceAreas: z.array(z.string()).optional(),

  // Format
  format: z.enum(['json', 'pdf', 'excel', 'csv']).optional(),
});

// ============================================================================
// AUTH SCHEMAS
// ============================================================================

export const registerSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(100),
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  firmName: z.string().min(1).max(255),
  subdomain: z.string().min(3).max(100).regex(/^[a-z0-9-]+$/),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const forgotPasswordSchema = z.object({
  email: z.string().email(),
});

export const resetPasswordSchema = z.object({
  token: z.string(),
  newPassword: z.string().min(8).max(100),
});

// ============================================================================
// EXPORTS
// ============================================================================

export type CreateClientInput = z.infer<typeof createClientSchema>;
export type UpdateClientInput = z.infer<typeof updateClientSchema>;
export type CreateMatterInput = z.infer<typeof createMatterSchema>;
export type UpdateMatterInput = z.infer<typeof updateMatterSchema>;
export type CreateTimeEntryInput = z.infer<typeof createTimeEntrySchema>;
export type CreateInvoiceInput = z.infer<typeof createInvoiceSchema>;
export type CreateTrustTransactionInput = z.infer<typeof createTrustTransactionSchema>;
