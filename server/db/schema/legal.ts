/**
 * LegalFlow Database Schema
 * PostgreSQL with Drizzle ORM
 *
 * Complete enterprise-level legal practice management schema
 * 22 core tables for comprehensive legal operations
 *
 * @author YoBot Command Center - LegalFlow Module
 * @version 2.0.0
 */

import { pgTable, serial, text, varchar, integer, decimal, boolean, timestamp, date, jsonb, uuid } from 'drizzle-orm/pg-core';
import { relations } from 'drizzle-orm';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';
import { z } from 'zod';

// ============================================================================
// CLIENTS
// ============================================================================

export const legalClients = pgTable('legal_clients', {
  id: uuid('id').defaultRandom().primaryKey(),

  // Basic Information
  clientNumber: varchar('client_number', { length: 50 }).notNull().unique(),
  clientType: varchar('client_type', { length: 20 }).notNull(), // 'individual' | 'business' | 'government'
  status: varchar('status', { length: 20 }).notNull().default('active'), // 'active' | 'inactive' | 'prospective' | 'former'

  // Individual Fields
  firstName: varchar('first_name', { length: 100 }),
  middleName: varchar('middle_name', { length: 100 }),
  lastName: varchar('last_name', { length: 100 }),
  preferredName: varchar('preferred_name', { length: 100 }),
  dateOfBirth: date('date_of_birth'),
  ssn: varchar('ssn_encrypted', { length: 255 }), // Encrypted

  // Business Fields
  companyName: varchar('company_name', { length: 255 }),
  businessType: varchar('business_type', { length: 100 }),
  ein: varchar('ein_encrypted', { length: 255 }), // Encrypted

  // Contact Information
  email: varchar('email', { length: 255 }),
  phone: varchar('phone', { length: 50 }),
  mobilePhone: varchar('mobile_phone', { length: 50 }),
  fax: varchar('fax', { length: 50 }),
  website: varchar('website', { length: 255 }),

  // Address
  address1: varchar('address1', { length: 255 }),
  address2: varchar('address2', { length: 255 }),
  city: varchar('city', { length: 100 }),
  state: varchar('state', { length: 50 }),
  zipCode: varchar('zip_code', { length: 20 }),
  country: varchar('country', { length: 100 }).default('USA'),

  // Billing
  billingAddress1: varchar('billing_address1', { length: 255 }),
  billingAddress2: varchar('billing_address2', { length: 255 }),
  billingCity: varchar('billing_city', { length: 100 }),
  billingState: varchar('billing_state', { length: 50 }),
  billingZipCode: varchar('billing_zip_code', { length: 20 }),
  billingCountry: varchar('billing_country', { length: 100 }),
  defaultBillingRate: decimal('default_billing_rate', { precision: 10, scale: 2 }),
  paymentTerms: integer('payment_terms').default(30), // Days

  // Source & Referral
  referralSource: varchar('referral_source', { length: 255 }),
  referredBy: uuid('referred_by'), // Reference to another client
  howHeard: varchar('how_heard', { length: 255 }),

  // AI-Enhanced Fields
  aiClientProfile: jsonb('ai_client_profile'), // AI-generated insights
  aiCommunicationPreferences: jsonb('ai_communication_preferences'),
  aiRiskScore: decimal('ai_risk_score', { precision: 5, scale: 2 }),

  // Portal Access
  portalEnabled: boolean('portal_enabled').default(false),
  portalEmail: varchar('portal_email', { length: 255 }),
  portalPasswordHash: varchar('portal_password_hash', { length: 255 }),
  portalLastLogin: timestamp('portal_last_login'),

  // Metadata
  notes: text('notes'),
  tags: jsonb('tags').$type<string[]>(),
  customFields: jsonb('custom_fields'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  createdBy: uuid('created_by'),

  // Conflict Checking
  conflictCheckCompleted: boolean('conflict_check_completed').default(false),
  conflictCheckDate: timestamp('conflict_check_date'),
  conflictCheckNotes: text('conflict_check_notes'),
});

// ============================================================================
// MATTERS
// ============================================================================

export const legalMatters = pgTable('legal_matters', {
  id: uuid('id').defaultRandom().primaryKey(),

  // Core Fields
  matterNumber: varchar('matter_number', { length: 50 }).notNull().unique(),
  clientId: uuid('client_id').notNull().references(() => legalClients.id),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),

  // Classification
  practiceArea: varchar('practice_area', { length: 100 }).notNull(),
  matterType: varchar('matter_type', { length: 100 }),
  status: varchar('status', { length: 50 }).notNull().default('active'),
  // 'prospective' | 'active' | 'pending' | 'closed' | 'archived'

  // Dates
  openDate: date('open_date').notNull(),
  closeDate: date('close_date'),
  statuteOfLimitations: date('statute_of_limitations'),

  // Responsible Attorneys
  responsibleAttorneyId: uuid('responsible_attorney_id'),
  originatingAttorneyId: uuid('originating_attorney_id'),
  billingAttorneyId: uuid('billing_attorney_id'),

  // Billing Configuration
  billingType: varchar('billing_type', { length: 50 }).notNull(),
  // 'hourly' | 'flat_fee' | 'contingency' | 'retainer' | 'hybrid'
  billingRate: decimal('billing_rate', { precision: 10, scale: 2 }),
  flatFeeAmount: decimal('flat_fee_amount', { precision: 12, scale: 2 }),
  contingencyPercent: decimal('contingency_percent', { precision: 5, scale: 2 }),
  retainerAmount: decimal('retainer_amount', { precision: 12, scale: 2 }),
  budgetAmount: decimal('budget_amount', { precision: 12, scale: 2 }),

  // Court Information
  jurisdiction: varchar('jurisdiction', { length: 100 }),
  court: varchar('court', { length: 255 }),
  caseNumber: varchar('case_number', { length: 100 }),
  judge: varchar('judge', { length: 255 }),

  // Opposing Parties
  opposingParty: varchar('opposing_party', { length: 255 }),
  opposingCounsel: varchar('opposing_counsel', { length: 255 }),
  opposingCounselFirm: varchar('opposing_counsel_firm', { length: 255 }),
  opposingCounselPhone: varchar('opposing_counsel_phone', { length: 50 }),
  opposingCounselEmail: varchar('opposing_counsel_email', { length: 255 }),

  // AI-Enhanced Fields
  aiMatterSummary: text('ai_matter_summary'),
  aiNextSteps: jsonb('ai_next_steps'),
  aiRiskAssessment: jsonb('ai_risk_assessment'),
  aiOutcomePrediction: jsonb('ai_outcome_prediction'),
  aiRecommendedActions: jsonb('ai_recommended_actions'),

  // Financial Tracking
  totalBilled: decimal('total_billed', { precision: 12, scale: 2 }).default('0'),
  totalPaid: decimal('total_paid', { precision: 12, scale: 2 }).default('0'),
  totalOutstanding: decimal('total_outstanding', { precision: 12, scale: 2 }).default('0'),
  totalWriteOff: decimal('total_write_off', { precision: 12, scale: 2 }).default('0'),

  // Metadata
  notes: text('notes'),
  tags: jsonb('tags').$type<string[]>(),
  customFields: jsonb('custom_fields'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  createdBy: uuid('created_by'),
});

// ============================================================================
// CONTACTS (Related Parties)
// ============================================================================

export const legalContacts = pgTable('legal_contacts', {
  id: uuid('id').defaultRandom().primaryKey(),

  // Relationship
  clientId: uuid('client_id').references(() => legalClients.id),
  matterId: uuid('matter_id').references(() => legalMatters.id),

  // Contact Type
  contactType: varchar('contact_type', { length: 50 }).notNull(),
  // 'opposing_counsel' | 'witness' | 'expert' | 'judge' | 'court_clerk' | 'insurance_adjuster' | 'other'

  // Basic Information
  firstName: varchar('first_name', { length: 100 }),
  lastName: varchar('last_name', { length: 100 }),
  companyName: varchar('company_name', { length: 255 }),
  title: varchar('title', { length: 100 }),

  // Contact Details
  email: varchar('email', { length: 255 }),
  phone: varchar('phone', { length: 50 }),
  mobilePhone: varchar('mobile_phone', { length: 50 }),
  fax: varchar('fax', { length: 50 }),

  // Address
  address1: varchar('address1', { length: 255 }),
  address2: varchar('address2', { length: 255 }),
  city: varchar('city', { length: 100 }),
  state: varchar('state', { length: 50 }),
  zipCode: varchar('zip_code', { length: 20 }),
  country: varchar('country', { length: 100 }),

  // Metadata
  notes: text('notes'),
  customFields: jsonb('custom_fields'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ============================================================================
// TIME ENTRIES
// ============================================================================

export const legalTimeEntries = pgTable('legal_time_entries', {
  id: uuid('id').defaultRandom().primaryKey(),

  // References
  matterId: uuid('matter_id').notNull().references(() => legalMatters.id),
  userId: uuid('user_id').notNull(),

  // Time Details
  date: date('date').notNull(),
  hours: decimal('hours', { precision: 6, scale: 2 }).notNull(),
  minutes: integer('minutes'), // Alternative to decimal hours

  // Activity
  activityCode: varchar('activity_code', { length: 50 }), // UTBMS/LEDES codes
  taskCode: varchar('task_code', { length: 50 }),
  description: text('description').notNull(),

  // AI-Enhanced
  aiGeneratedDescription: text('ai_generated_description'),
  aiSuggestedCode: varchar('ai_suggested_code', { length: 50 }),
  aiConfidenceScore: decimal('ai_confidence_score', { precision: 5, scale: 2 }),
  voiceTranscript: text('voice_transcript'), // If entered via voice

  // Billing
  billable: boolean('billable').default(true),
  billingStatus: varchar('billing_status', { length: 50 }).default('unbilled'),
  // 'unbilled' | 'billed' | 'paid' | 'written_off' | 'no_charge'
  rate: decimal('rate', { precision: 10, scale: 2 }),
  amount: decimal('amount', { precision: 12, scale: 2 }),
  invoiceId: uuid('invoice_id'),

  // Timer
  timerStarted: timestamp('timer_started'),
  timerEnded: timestamp('timer_ended'),

  // Metadata
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ============================================================================
// EXPENSES
// ============================================================================

export const legalExpenses = pgTable('legal_expenses', {
  id: uuid('id').defaultRandom().primaryKey(),

  // References
  matterId: uuid('matter_id').notNull().references(() => legalMatters.id),
  userId: uuid('user_id').notNull(),

  // Expense Details
  date: date('date').notNull(),
  category: varchar('category', { length: 100 }).notNull(),
  vendor: varchar('vendor', { length: 255 }),
  description: text('description').notNull(),

  // Amounts
  amount: decimal('amount', { precision: 12, scale: 2 }).notNull(),
  quantity: decimal('quantity', { precision: 10, scale: 2 }).default('1'),
  unitPrice: decimal('unit_price', { precision: 12, scale: 2 }),
  markup: decimal('markup', { precision: 5, scale: 2 }).default('0'),
  totalAmount: decimal('total_amount', { precision: 12, scale: 2 }).notNull(),

  // Billing
  billable: boolean('billable').default(true),
  billingStatus: varchar('billing_status', { length: 50 }).default('unbilled'),
  invoiceId: uuid('invoice_id'),

  // Receipt
  receiptUrl: varchar('receipt_url', { length: 500 }),
  receiptFileName: varchar('receipt_file_name', { length: 255 }),

  // AI-Enhanced
  aiCategorySuggestion: varchar('ai_category_suggestion', { length: 100 }),
  aiExtractedData: jsonb('ai_extracted_data'), // OCR from receipt

  // Metadata
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ============================================================================
// INVOICES
// ============================================================================

export const legalInvoices = pgTable('legal_invoices', {
  id: uuid('id').defaultRandom().primaryKey(),

  // Invoice Details
  invoiceNumber: varchar('invoice_number', { length: 50 }).notNull().unique(),
  clientId: uuid('client_id').notNull().references(() => legalClients.id),
  matterId: uuid('matter_id').references(() => legalMatters.id),

  // Dates
  invoiceDate: date('invoice_date').notNull(),
  dueDate: date('due_date').notNull(),

  // Status
  status: varchar('status', { length: 50 }).default('draft'),
  // 'draft' | 'pending_approval' | 'approved' | 'sent' | 'viewed' | 'paid' | 'partial' | 'overdue' | 'void'

  // Amounts
  subtotalFees: decimal('subtotal_fees', { precision: 12, scale: 2 }).default('0'),
  subtotalExpenses: decimal('subtotal_expenses', { precision: 12, scale: 2 }).default('0'),
  subtotal: decimal('subtotal', { precision: 12, scale: 2 }).default('0'),
  taxRate: decimal('tax_rate', { precision: 5, scale: 2 }).default('0'),
  taxAmount: decimal('tax_amount', { precision: 12, scale: 2 }).default('0'),
  discount: decimal('discount', { precision: 12, scale: 2 }).default('0'),
  totalAmount: decimal('total_amount', { precision: 12, scale: 2 }).notNull(),
  amountPaid: decimal('amount_paid', { precision: 12, scale: 2 }).default('0'),
  balance: decimal('balance', { precision: 12, scale: 2 }).notNull(),

  // Trust
  trustApplied: decimal('trust_applied', { precision: 12, scale: 2 }).default('0'),

  // Delivery
  sentAt: timestamp('sent_at'),
  sentTo: jsonb('sent_to').$type<string[]>(),
  viewedAt: timestamp('viewed_at'),

  // Payment
  paymentLink: varchar('payment_link', { length: 500 }),
  paymentMethod: varchar('payment_method', { length: 50 }),
  lastPaymentDate: date('last_payment_date'),

  // AI-Enhanced
  aiPaymentPrediction: jsonb('ai_payment_prediction'),
  aiCollectionSuggestions: jsonb('ai_collection_suggestions'),

  // Notes
  notes: text('notes'),
  internalNotes: text('internal_notes'),

  // PDF
  pdfUrl: varchar('pdf_url', { length: 500 }),

  // Metadata
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  createdBy: uuid('created_by'),
});

// ============================================================================
// PAYMENTS
// ============================================================================

export const legalPayments = pgTable('legal_payments', {
  id: uuid('id').defaultRandom().primaryKey(),

  // Payment Details
  clientId: uuid('client_id').notNull().references(() => legalClients.id),
  invoiceId: uuid('invoice_id').references(() => legalInvoices.id),
  matterId: uuid('matter_id').references(() => legalMatters.id),

  // Amount
  amount: decimal('amount', { precision: 12, scale: 2 }).notNull(),
  paymentDate: date('payment_date').notNull(),

  // Method
  paymentMethod: varchar('payment_method', { length: 50 }).notNull(),
  // 'check' | 'credit_card' | 'ach' | 'wire' | 'cash' | 'trust_transfer' | 'other'
  referenceNumber: varchar('reference_number', { length: 100 }),

  // Processing
  processorTransactionId: varchar('processor_transaction_id', { length: 255 }),
  processorFee: decimal('processor_fee', { precision: 10, scale: 2 }),

  // Deposit
  depositAccount: varchar('deposit_account', { length: 100 }),
  depositDate: date('deposit_date'),

  // Notes
  memo: text('memo'),

  // Metadata
  createdAt: timestamp('created_at').defaultNow().notNull(),
  createdBy: uuid('created_by'),
});

// ============================================================================
// TRUST ACCOUNTS (IOLTA Compliance)
// ============================================================================

export const legalTrustAccounts = pgTable('legal_trust_accounts', {
  id: uuid('id').defaultRandom().primaryKey(),

  // Account Details
  accountName: varchar('account_name', { length: 255 }).notNull(),
  accountNumber: varchar('account_number', { length: 100 }).notNull(),
  bankName: varchar('bank_name', { length: 255 }).notNull(),
  routingNumber: varchar('routing_number', { length: 50 }),
  accountType: varchar('account_type', { length: 50 }).notNull(), // 'IOLTA' | 'trust' | 'escrow'

  // Status
  isActive: boolean('is_active').default(true),

  // Balance
  currentBalance: decimal('current_balance', { precision: 14, scale: 2 }).default('0'),
  lastReconciledDate: date('last_reconciled_date'),
  lastReconciledBalance: decimal('last_reconciled_balance', { precision: 14, scale: 2 }),

  // Metadata
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ============================================================================
// TRUST TRANSACTIONS
// ============================================================================

export const legalTrustTransactions = pgTable('legal_trust_transactions', {
  id: uuid('id').defaultRandom().primaryKey(),

  // References
  trustAccountId: uuid('trust_account_id').notNull().references(() => legalTrustAccounts.id),
  clientId: uuid('client_id').notNull().references(() => legalClients.id),
  matterId: uuid('matter_id').references(() => legalMatters.id),

  // Transaction Details
  transactionType: varchar('transaction_type', { length: 50 }).notNull(),
  // 'deposit' | 'withdrawal' | 'transfer_in' | 'transfer_out' | 'fee_payment' | 'refund'
  amount: decimal('amount', { precision: 12, scale: 2 }).notNull(),
  transactionDate: date('transaction_date').notNull(),

  // Running Balance
  runningBalance: decimal('running_balance', { precision: 14, scale: 2 }),
  clientBalance: decimal('client_balance', { precision: 14, scale: 2 }),

  // Reference
  referenceNumber: varchar('reference_number', { length: 100 }),
  checkNumber: varchar('check_number', { length: 50 }),
  payee: varchar('payee', { length: 255 }),

  // Related Invoice
  invoiceId: uuid('invoice_id').references(() => legalInvoices.id),

  // Reconciliation
  isReconciled: boolean('is_reconciled').default(false),
  reconciledDate: date('reconciled_date'),

  // Notes
  description: text('description'),
  memo: text('memo'),

  // Metadata
  createdAt: timestamp('created_at').defaultNow().notNull(),
  createdBy: uuid('created_by'),
});

// ============================================================================
// DOCUMENTS
// ============================================================================

export const legalDocuments = pgTable('legal_documents', {
  id: uuid('id').defaultRandom().primaryKey(),

  // References
  clientId: uuid('client_id').references(() => legalClients.id),
  matterId: uuid('matter_id').references(() => legalMatters.id),

  // Document Info
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  documentType: varchar('document_type', { length: 100 }),
  category: varchar('category', { length: 100 }),

  // File Details
  fileName: varchar('file_name', { length: 255 }).notNull(),
  fileType: varchar('file_type', { length: 50 }),
  fileSize: integer('file_size'),
  mimeType: varchar('mime_type', { length: 100 }),

  // Storage
  storageProvider: varchar('storage_provider', { length: 50 }).default('local'),
  // 'local' | 'google_drive' | 's3' | 'azure'
  storagePath: varchar('storage_path', { length: 500 }),
  storageUrl: varchar('storage_url', { length: 500 }),

  // Versioning
  version: integer('version').default(1),
  parentDocumentId: uuid('parent_document_id'),

  // AI-Enhanced
  aiSummary: text('ai_summary'),
  aiExtractedText: text('ai_extracted_text'),
  aiKeyTerms: jsonb('ai_key_terms'),
  aiClassification: jsonb('ai_classification'),
  aiEmbedding: jsonb('ai_embedding'), // Vector embedding for search

  // E-Signature
  signatureStatus: varchar('signature_status', { length: 50 }),
  // 'none' | 'pending' | 'partial' | 'completed' | 'declined' | 'expired'
  signatureEnvelopeId: varchar('signature_envelope_id', { length: 255 }),

  // Metadata
  tags: jsonb('tags').$type<string[]>(),
  customFields: jsonb('custom_fields'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  createdBy: uuid('created_by'),
});

// ============================================================================
// DOCUMENT TEMPLATES
// ============================================================================

export const legalDocumentTemplates = pgTable('legal_document_templates', {
  id: uuid('id').defaultRandom().primaryKey(),

  // Template Info
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),
  category: varchar('category', { length: 100 }),
  practiceArea: varchar('practice_area', { length: 100 }),

  // Template Content
  content: text('content').notNull(), // HTML/Markdown with merge fields
  mergeFields: jsonb('merge_fields').$type<string[]>(),

  // Output
  outputFormat: varchar('output_format', { length: 50 }).default('docx'),
  // 'docx' | 'pdf' | 'html'

  // AI-Enhanced
  aiEnhanced: boolean('ai_enhanced').default(false),
  aiPromptTemplate: text('ai_prompt_template'),

  // Status
  isActive: boolean('is_active').default(true),
  isSystemTemplate: boolean('is_system_template').default(false),

  // Metadata
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  createdBy: uuid('created_by'),
});

// ============================================================================
// CALENDAR EVENTS
// ============================================================================

export const legalCalendarEvents = pgTable('legal_calendar_events', {
  id: uuid('id').defaultRandom().primaryKey(),

  // References
  matterId: uuid('matter_id').references(() => legalMatters.id),
  clientId: uuid('client_id').references(() => legalClients.id),

  // Event Details
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description'),
  eventType: varchar('event_type', { length: 50 }).notNull(),
  // 'court_date' | 'deadline' | 'meeting' | 'deposition' | 'hearing' | 'trial' | 'reminder' | 'task' | 'other'

  // Date/Time
  startDate: timestamp('start_date').notNull(),
  endDate: timestamp('end_date'),
  allDay: boolean('all_day').default(false),
  timezone: varchar('timezone', { length: 50 }).default('America/New_York'),

  // Location
  location: varchar('location', { length: 255 }),
  virtualMeetingUrl: varchar('virtual_meeting_url', { length: 500 }),

  // Recurrence
  isRecurring: boolean('is_recurring').default(false),
  recurrenceRule: varchar('recurrence_rule', { length: 255 }), // iCal RRULE
  recurrenceEndDate: date('recurrence_end_date'),

  // Deadline Specific
  isDeadline: boolean('is_deadline').default(false),
  deadlineType: varchar('deadline_type', { length: 50 }),
  // 'court_rule' | 'statute_of_limitations' | 'filing' | 'discovery' | 'response' | 'custom'
  jurisdictionRule: varchar('jurisdiction_rule', { length: 255 }),
  calculatedFrom: varchar('calculated_from', { length: 255 }),
  courtDaysOnly: boolean('court_days_only').default(false),

  // Priority
  priority: varchar('priority', { length: 20 }).default('normal'),
  // 'low' | 'normal' | 'high' | 'critical'

  // Status
  status: varchar('status', { length: 50 }).default('scheduled'),
  // 'scheduled' | 'completed' | 'cancelled' | 'rescheduled'
  completedAt: timestamp('completed_at'),

  // Reminders
  reminders: jsonb('reminders').$type<{ type: string; minutes: number }[]>(),

  // Attendees
  attendees: jsonb('attendees').$type<{ userId?: string; email?: string; name?: string; status?: string }[]>(),

  // External Sync
  externalCalendarId: varchar('external_calendar_id', { length: 255 }),
  externalEventId: varchar('external_event_id', { length: 255 }),

  // AI-Enhanced
  aiExtractedFromDocument: uuid('ai_extracted_from_document'),
  aiConfidenceScore: decimal('ai_confidence_score', { precision: 5, scale: 2 }),

  // Metadata
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  createdBy: uuid('created_by'),
});

// ============================================================================
// TASKS
// ============================================================================

export const legalTasks = pgTable('legal_tasks', {
  id: uuid('id').defaultRandom().primaryKey(),

  // References
  matterId: uuid('matter_id').references(() => legalMatters.id),
  clientId: uuid('client_id').references(() => legalClients.id),
  parentTaskId: uuid('parent_task_id'),

  // Task Details
  title: varchar('title', { length: 255 }).notNull(),
  description: text('description'),

  // Assignment
  assignedTo: uuid('assigned_to'),
  assignedBy: uuid('assigned_by'),

  // Dates
  dueDate: timestamp('due_date'),
  startDate: timestamp('start_date'),
  completedAt: timestamp('completed_at'),

  // Status & Priority
  status: varchar('status', { length: 50 }).default('pending'),
  // 'pending' | 'in_progress' | 'completed' | 'cancelled' | 'deferred'
  priority: varchar('priority', { length: 20 }).default('normal'),

  // Estimated Time
  estimatedMinutes: integer('estimated_minutes'),
  actualMinutes: integer('actual_minutes'),

  // AI-Enhanced
  aiGenerated: boolean('ai_generated').default(false),
  aiSuggestedDueDate: timestamp('ai_suggested_due_date'),
  aiDependencies: jsonb('ai_dependencies'),

  // Metadata
  tags: jsonb('tags').$type<string[]>(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ============================================================================
// COMMUNICATIONS
// ============================================================================

export const legalCommunications = pgTable('legal_communications', {
  id: uuid('id').defaultRandom().primaryKey(),

  // References
  clientId: uuid('client_id').references(() => legalClients.id),
  matterId: uuid('matter_id').references(() => legalMatters.id),
  contactId: uuid('contact_id').references(() => legalContacts.id),

  // Communication Type
  type: varchar('type', { length: 50 }).notNull(),
  // 'email_in' | 'email_out' | 'call_in' | 'call_out' | 'sms_in' | 'sms_out' | 'meeting' | 'letter' | 'fax' | 'portal_message'
  direction: varchar('direction', { length: 10 }).notNull(), // 'inbound' | 'outbound'

  // Content
  subject: varchar('subject', { length: 255 }),
  body: text('body'),

  // Participants
  from: varchar('from', { length: 255 }),
  to: jsonb('to').$type<string[]>(),
  cc: jsonb('cc').$type<string[]>(),
  bcc: jsonb('bcc').$type<string[]>(),

  // Date/Time
  communicationDate: timestamp('communication_date').notNull(),
  duration: integer('duration'), // For calls, in seconds

  // Call Recording
  recordingUrl: varchar('recording_url', { length: 500 }),
  transcription: text('transcription'),

  // AI-Enhanced
  aiSummary: text('ai_summary'),
  aiSentiment: varchar('ai_sentiment', { length: 50 }),
  aiActionItems: jsonb('ai_action_items'),
  aiKeyTopics: jsonb('ai_key_topics'),

  // Attachments
  attachments: jsonb('attachments'),

  // External References
  externalMessageId: varchar('external_message_id', { length: 255 }),
  threadId: varchar('thread_id', { length: 255 }),

  // Billing
  isBillable: boolean('is_billable').default(true),
  timeEntryId: uuid('time_entry_id'),

  // Metadata
  createdAt: timestamp('created_at').defaultNow().notNull(),
  createdBy: uuid('created_by'),
});

// ============================================================================
// NOTES
// ============================================================================

export const legalNotes = pgTable('legal_notes', {
  id: uuid('id').defaultRandom().primaryKey(),

  // References
  clientId: uuid('client_id').references(() => legalClients.id),
  matterId: uuid('matter_id').references(() => legalMatters.id),

  // Note Content
  title: varchar('title', { length: 255 }),
  content: text('content').notNull(),
  noteType: varchar('note_type', { length: 50 }).default('general'),
  // 'general' | 'research' | 'strategy' | 'client_communication' | 'internal' | 'privileged'

  // AI-Enhanced
  aiGenerated: boolean('ai_generated').default(false),
  voiceTranscript: text('voice_transcript'),
  aiSummary: text('ai_summary'),

  // Privacy
  isPrivate: boolean('is_private').default(false),
  isPrivileged: boolean('is_privileged').default(false),

  // Metadata
  tags: jsonb('tags').$type<string[]>(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
  createdBy: uuid('created_by'),
});

// ============================================================================
// CONFLICT CHECKS
// ============================================================================

export const legalConflictChecks = pgTable('legal_conflict_checks', {
  id: uuid('id').defaultRandom().primaryKey(),

  // Check Details
  checkType: varchar('check_type', { length: 50 }).notNull(),
  // 'new_client' | 'new_matter' | 'periodic' | 'manual'

  // References
  clientId: uuid('client_id').references(() => legalClients.id),
  matterId: uuid('matter_id').references(() => legalMatters.id),

  // Search Terms
  searchTerms: jsonb('search_terms').$type<string[]>(),

  // Results
  status: varchar('status', { length: 50 }).notNull(),
  // 'clear' | 'potential_conflict' | 'conflict_found' | 'waived' | 'pending_review'

  // Matches Found
  matches: jsonb('matches'),

  // Resolution
  resolvedAt: timestamp('resolved_at'),
  resolvedBy: uuid('resolved_by'),
  resolution: text('resolution'),
  waiverObtained: boolean('waiver_obtained').default(false),
  waiverDocumentId: uuid('waiver_document_id'),

  // AI-Enhanced
  aiAnalysis: jsonb('ai_analysis'),
  aiRiskScore: decimal('ai_risk_score', { precision: 5, scale: 2 }),

  // Metadata
  performedAt: timestamp('performed_at').defaultNow().notNull(),
  performedBy: uuid('performed_by'),
});

// ============================================================================
// COURT RULES (For Deadline Calculation)
// ============================================================================

export const legalCourtRules = pgTable('legal_court_rules', {
  id: uuid('id').defaultRandom().primaryKey(),

  // Jurisdiction
  jurisdiction: varchar('jurisdiction', { length: 100 }).notNull(),
  court: varchar('court', { length: 255 }),
  practiceArea: varchar('practice_area', { length: 100 }),

  // Rule Details
  ruleName: varchar('rule_name', { length: 255 }).notNull(),
  ruleNumber: varchar('rule_number', { length: 100 }),
  triggerEvent: varchar('trigger_event', { length: 255 }).notNull(),

  // Calculation
  daysToAdd: integer('days_to_add').notNull(),
  dayType: varchar('day_type', { length: 20 }).notNull(), // 'calendar' | 'court' | 'business'
  direction: varchar('direction', { length: 10 }).notNull(), // 'before' | 'after'

  // Additional Rules
  adjustForWeekends: boolean('adjust_for_weekends').default(true),
  adjustForHolidays: boolean('adjust_for_holidays').default(true),

  // Status
  isActive: boolean('is_active').default(true),
  effectiveDate: date('effective_date'),
  expirationDate: date('expiration_date'),

  // Source
  source: varchar('source', { length: 255 }),
  sourceUrl: varchar('source_url', { length: 500 }),

  // Metadata
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ============================================================================
// PRACTICE AREAS
// ============================================================================

export const legalPracticeAreas = pgTable('legal_practice_areas', {
  id: uuid('id').defaultRandom().primaryKey(),

  name: varchar('name', { length: 100 }).notNull().unique(),
  description: text('description'),
  parentId: uuid('parent_id'),

  // Default Settings
  defaultBillingType: varchar('default_billing_type', { length: 50 }),
  defaultRate: decimal('default_rate', { precision: 10, scale: 2 }),

  // Workflow
  defaultWorkflowId: uuid('default_workflow_id'),

  // AI
  aiPromptContext: text('ai_prompt_context'),

  // Status
  isActive: boolean('is_active').default(true),

  // Metadata
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ============================================================================
// BILLING RATES
// ============================================================================

export const legalBillingRates = pgTable('legal_billing_rates', {
  id: uuid('id').defaultRandom().primaryKey(),

  // Rate Type
  rateType: varchar('rate_type', { length: 50 }).notNull(),
  // 'standard' | 'client_specific' | 'matter_specific' | 'activity_specific'

  // References
  userId: uuid('user_id'),
  clientId: uuid('client_id').references(() => legalClients.id),
  matterId: uuid('matter_id').references(() => legalMatters.id),
  activityCode: varchar('activity_code', { length: 50 }),

  // Rate
  rate: decimal('rate', { precision: 10, scale: 2 }).notNull(),

  // Effective Dates
  effectiveFrom: date('effective_from').notNull(),
  effectiveTo: date('effective_to'),

  // Metadata
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ============================================================================
// USERS (Legal Team Members)
// ============================================================================

export const legalUsers = pgTable('legal_users', {
  id: uuid('id').defaultRandom().primaryKey(),

  // Basic Info
  email: varchar('email', { length: 255 }).notNull().unique(),
  firstName: varchar('first_name', { length: 100 }).notNull(),
  lastName: varchar('last_name', { length: 100 }).notNull(),
  title: varchar('title', { length: 100 }),

  // Role
  role: varchar('role', { length: 50 }).notNull(),
  // 'partner' | 'associate' | 'of_counsel' | 'paralegal' | 'legal_assistant' | 'admin' | 'billing'
  barNumber: varchar('bar_number', { length: 50 }),
  barState: varchar('bar_state', { length: 50 }),

  // Billing
  defaultBillingRate: decimal('default_billing_rate', { precision: 10, scale: 2 }),
  targetBillableHours: integer('target_billable_hours'),

  // Contact
  phone: varchar('phone', { length: 50 }),
  mobilePhone: varchar('mobile_phone', { length: 50 }),

  // Status
  isActive: boolean('is_active').default(true),

  // Settings
  settings: jsonb('settings'),

  // Metadata
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ============================================================================
// ACTIVITY CODES (UTBMS/LEDES)
// ============================================================================

export const legalActivityCodes = pgTable('legal_activity_codes', {
  id: uuid('id').defaultRandom().primaryKey(),

  // Code Details
  code: varchar('code', { length: 50 }).notNull().unique(),
  name: varchar('name', { length: 255 }).notNull(),
  description: text('description'),

  // Classification
  codeType: varchar('code_type', { length: 50 }).notNull(),
  // 'activity' | 'task' | 'expense'
  category: varchar('category', { length: 100 }),

  // Standard
  standard: varchar('standard', { length: 50 }).default('UTBMS'),
  // 'UTBMS' | 'LEDES' | 'ABA' | 'custom'

  // Settings
  isBillable: boolean('is_billable').default(true),
  isActive: boolean('is_active').default(true),

  // Metadata
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ============================================================================
// RELATIONS
// ============================================================================

export const legalClientsRelations = relations(legalClients, ({ many }) => ({
  matters: many(legalMatters),
  contacts: many(legalContacts),
  documents: many(legalDocuments),
  invoices: many(legalInvoices),
  payments: many(legalPayments),
  trustTransactions: many(legalTrustTransactions),
  communications: many(legalCommunications),
  notes: many(legalNotes),
  calendarEvents: many(legalCalendarEvents),
  tasks: many(legalTasks),
  conflictChecks: many(legalConflictChecks),
}));

export const legalMattersRelations = relations(legalMatters, ({ one, many }) => ({
  client: one(legalClients, {
    fields: [legalMatters.clientId],
    references: [legalClients.id],
  }),
  timeEntries: many(legalTimeEntries),
  expenses: many(legalExpenses),
  documents: many(legalDocuments),
  calendarEvents: many(legalCalendarEvents),
  tasks: many(legalTasks),
  communications: many(legalCommunications),
  notes: many(legalNotes),
  contacts: many(legalContacts),
  invoices: many(legalInvoices),
  payments: many(legalPayments),
  trustTransactions: many(legalTrustTransactions),
}));

export const legalContactsRelations = relations(legalContacts, ({ one }) => ({
  client: one(legalClients, {
    fields: [legalContacts.clientId],
    references: [legalClients.id],
  }),
  matter: one(legalMatters, {
    fields: [legalContacts.matterId],
    references: [legalMatters.id],
  }),
}));

export const legalTimeEntriesRelations = relations(legalTimeEntries, ({ one }) => ({
  matter: one(legalMatters, {
    fields: [legalTimeEntries.matterId],
    references: [legalMatters.id],
  }),
}));

export const legalExpensesRelations = relations(legalExpenses, ({ one }) => ({
  matter: one(legalMatters, {
    fields: [legalExpenses.matterId],
    references: [legalMatters.id],
  }),
}));

export const legalInvoicesRelations = relations(legalInvoices, ({ one, many }) => ({
  client: one(legalClients, {
    fields: [legalInvoices.clientId],
    references: [legalClients.id],
  }),
  matter: one(legalMatters, {
    fields: [legalInvoices.matterId],
    references: [legalMatters.id],
  }),
  payments: many(legalPayments),
  trustTransactions: many(legalTrustTransactions),
}));

export const legalPaymentsRelations = relations(legalPayments, ({ one }) => ({
  client: one(legalClients, {
    fields: [legalPayments.clientId],
    references: [legalClients.id],
  }),
  invoice: one(legalInvoices, {
    fields: [legalPayments.invoiceId],
    references: [legalInvoices.id],
  }),
  matter: one(legalMatters, {
    fields: [legalPayments.matterId],
    references: [legalMatters.id],
  }),
}));

export const legalTrustTransactionsRelations = relations(legalTrustTransactions, ({ one }) => ({
  trustAccount: one(legalTrustAccounts, {
    fields: [legalTrustTransactions.trustAccountId],
    references: [legalTrustAccounts.id],
  }),
  client: one(legalClients, {
    fields: [legalTrustTransactions.clientId],
    references: [legalClients.id],
  }),
  matter: one(legalMatters, {
    fields: [legalTrustTransactions.matterId],
    references: [legalMatters.id],
  }),
  invoice: one(legalInvoices, {
    fields: [legalTrustTransactions.invoiceId],
    references: [legalInvoices.id],
  }),
}));

export const legalDocumentsRelations = relations(legalDocuments, ({ one }) => ({
  client: one(legalClients, {
    fields: [legalDocuments.clientId],
    references: [legalClients.id],
  }),
  matter: one(legalMatters, {
    fields: [legalDocuments.matterId],
    references: [legalMatters.id],
  }),
}));

export const legalCalendarEventsRelations = relations(legalCalendarEvents, ({ one }) => ({
  matter: one(legalMatters, {
    fields: [legalCalendarEvents.matterId],
    references: [legalMatters.id],
  }),
  client: one(legalClients, {
    fields: [legalCalendarEvents.clientId],
    references: [legalClients.id],
  }),
}));

export const legalTasksRelations = relations(legalTasks, ({ one }) => ({
  matter: one(legalMatters, {
    fields: [legalTasks.matterId],
    references: [legalMatters.id],
  }),
  client: one(legalClients, {
    fields: [legalTasks.clientId],
    references: [legalClients.id],
  }),
}));

export const legalCommunicationsRelations = relations(legalCommunications, ({ one }) => ({
  client: one(legalClients, {
    fields: [legalCommunications.clientId],
    references: [legalClients.id],
  }),
  matter: one(legalMatters, {
    fields: [legalCommunications.matterId],
    references: [legalMatters.id],
  }),
  contact: one(legalContacts, {
    fields: [legalCommunications.contactId],
    references: [legalContacts.id],
  }),
}));

export const legalNotesRelations = relations(legalNotes, ({ one }) => ({
  client: one(legalClients, {
    fields: [legalNotes.clientId],
    references: [legalClients.id],
  }),
  matter: one(legalMatters, {
    fields: [legalNotes.matterId],
    references: [legalMatters.id],
  }),
}));

export const legalConflictChecksRelations = relations(legalConflictChecks, ({ one }) => ({
  client: one(legalClients, {
    fields: [legalConflictChecks.clientId],
    references: [legalClients.id],
  }),
  matter: one(legalMatters, {
    fields: [legalConflictChecks.matterId],
    references: [legalMatters.id],
  }),
}));

export const legalBillingRatesRelations = relations(legalBillingRates, ({ one }) => ({
  client: one(legalClients, {
    fields: [legalBillingRates.clientId],
    references: [legalClients.id],
  }),
  matter: one(legalMatters, {
    fields: [legalBillingRates.matterId],
    references: [legalMatters.id],
  }),
}));

// ============================================================================
// ZIDDSCHEMAS FOR VALIDATION
// ============================================================================

export const insertLegalClientSchema = createInsertSchema(legalClients);
export const selectLegalClientSchema = createSelectSchema(legalClients);

export const insertLegalMatterSchema = createInsertSchema(legalMatters);
export const selectLegalMatterSchema = createSelectSchema(legalMatters);

export const insertLegalContactSchema = createInsertSchema(legalContacts);
export const selectLegalContactSchema = createSelectSchema(legalContacts);

export const insertLegalTimeEntrySchema = createInsertSchema(legalTimeEntries);
export const selectLegalTimeEntrySchema = createSelectSchema(legalTimeEntries);

export const insertLegalExpenseSchema = createInsertSchema(legalExpenses);
export const selectLegalExpenseSchema = createSelectSchema(legalExpenses);

export const insertLegalInvoiceSchema = createInsertSchema(legalInvoices);
export const selectLegalInvoiceSchema = createSelectSchema(legalInvoices);

export const insertLegalPaymentSchema = createInsertSchema(legalPayments);
export const selectLegalPaymentSchema = createSelectSchema(legalPayments);

export const insertLegalTrustAccountSchema = createInsertSchema(legalTrustAccounts);
export const selectLegalTrustAccountSchema = createSelectSchema(legalTrustAccounts);

export const insertLegalTrustTransactionSchema = createInsertSchema(legalTrustTransactions);
export const selectLegalTrustTransactionSchema = createSelectSchema(legalTrustTransactions);

export const insertLegalDocumentSchema = createInsertSchema(legalDocuments);
export const selectLegalDocumentSchema = createSelectSchema(legalDocuments);

export const insertLegalDocumentTemplateSchema = createInsertSchema(legalDocumentTemplates);
export const selectLegalDocumentTemplateSchema = createSelectSchema(legalDocumentTemplates);

export const insertLegalCalendarEventSchema = createInsertSchema(legalCalendarEvents);
export const selectLegalCalendarEventSchema = createSelectSchema(legalCalendarEvents);

export const insertLegalTaskSchema = createInsertSchema(legalTasks);
export const selectLegalTaskSchema = createSelectSchema(legalTasks);

export const insertLegalCommunicationSchema = createInsertSchema(legalCommunications);
export const selectLegalCommunicationSchema = createSelectSchema(legalCommunications);

export const insertLegalNoteSchema = createInsertSchema(legalNotes);
export const selectLegalNoteSchema = createSelectSchema(legalNotes);

export const insertLegalConflictCheckSchema = createInsertSchema(legalConflictChecks);
export const selectLegalConflictCheckSchema = createSelectSchema(legalConflictChecks);

export const insertLegalCourtRuleSchema = createInsertSchema(legalCourtRules);
export const selectLegalCourtRuleSchema = createSelectSchema(legalCourtRules);

export const insertLegalPracticeAreaSchema = createInsertSchema(legalPracticeAreas);
export const selectLegalPracticeAreaSchema = createSelectSchema(legalPracticeAreas);

export const insertLegalBillingRateSchema = createInsertSchema(legalBillingRates);
export const selectLegalBillingRateSchema = createSelectSchema(legalBillingRates);

export const insertLegalUserSchema = createInsertSchema(legalUsers);
export const selectLegalUserSchema = createSelectSchema(legalUsers);

export const insertLegalActivityCodeSchema = createInsertSchema(legalActivityCodes);
export const selectLegalActivityCodeSchema = createSelectSchema(legalActivityCodes);

// ============================================================================
// TYPE EXPORTS
// ============================================================================

export type LegalClient = typeof legalClients.$inferSelect;
export type InsertLegalClient = z.infer<typeof insertLegalClientSchema>;

export type LegalMatter = typeof legalMatters.$inferSelect;
export type InsertLegalMatter = z.infer<typeof insertLegalMatterSchema>;

export type LegalContact = typeof legalContacts.$inferSelect;
export type InsertLegalContact = z.infer<typeof insertLegalContactSchema>;

export type LegalTimeEntry = typeof legalTimeEntries.$inferSelect;
export type InsertLegalTimeEntry = z.infer<typeof insertLegalTimeEntrySchema>;

export type LegalExpense = typeof legalExpenses.$inferSelect;
export type InsertLegalExpense = z.infer<typeof insertLegalExpenseSchema>;

export type LegalInvoice = typeof legalInvoices.$inferSelect;
export type InsertLegalInvoice = z.infer<typeof insertLegalInvoiceSchema>;

export type LegalPayment = typeof legalPayments.$inferSelect;
export type InsertLegalPayment = z.infer<typeof insertLegalPaymentSchema>;

export type LegalTrustAccount = typeof legalTrustAccounts.$inferSelect;
export type InsertLegalTrustAccount = z.infer<typeof insertLegalTrustAccountSchema>;

export type LegalTrustTransaction = typeof legalTrustTransactions.$inferSelect;
export type InsertLegalTrustTransaction = z.infer<typeof insertLegalTrustTransactionSchema>;

export type LegalDocument = typeof legalDocuments.$inferSelect;
export type InsertLegalDocument = z.infer<typeof insertLegalDocumentSchema>;

export type LegalDocumentTemplate = typeof legalDocumentTemplates.$inferSelect;
export type InsertLegalDocumentTemplate = z.infer<typeof insertLegalDocumentTemplateSchema>;

export type LegalCalendarEvent = typeof legalCalendarEvents.$inferSelect;
export type InsertLegalCalendarEvent = z.infer<typeof insertLegalCalendarEventSchema>;

export type LegalTask = typeof legalTasks.$inferSelect;
export type InsertLegalTask = z.infer<typeof insertLegalTaskSchema>;

export type LegalCommunication = typeof legalCommunications.$inferSelect;
export type InsertLegalCommunication = z.infer<typeof insertLegalCommunicationSchema>;

export type LegalNote = typeof legalNotes.$inferSelect;
export type InsertLegalNote = z.infer<typeof insertLegalNoteSchema>;

export type LegalConflictCheck = typeof legalConflictChecks.$inferSelect;
export type InsertLegalConflictCheck = z.infer<typeof insertLegalConflictCheckSchema>;

export type LegalCourtRule = typeof legalCourtRules.$inferSelect;
export type InsertLegalCourtRule = z.infer<typeof insertLegalCourtRuleSchema>;

export type LegalPracticeArea = typeof legalPracticeAreas.$inferSelect;
export type InsertLegalPracticeArea = z.infer<typeof insertLegalPracticeAreaSchema>;

export type LegalBillingRate = typeof legalBillingRates.$inferSelect;
export type InsertLegalBillingRate = z.infer<typeof insertLegalBillingRateSchema>;

export type LegalUser = typeof legalUsers.$inferSelect;
export type InsertLegalUser = z.infer<typeof insertLegalUserSchema>;

export type LegalActivityCode = typeof legalActivityCodes.$inferSelect;
export type InsertLegalActivityCode = z.infer<typeof insertLegalActivityCodeSchema>;
