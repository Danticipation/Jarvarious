/**
 * LegalBot Module - TypeScript Type Definitions
 * YoBot Command Center - Legal Practice Management
 *
 * VERIFIED: Field names use emoji prefixes matching YoBot conventions
 */

// ============================================================================
// ENUMS
// ============================================================================

export enum ClientType {
  INDIVIDUAL = 'Individual',
  BUSINESS = 'Business',
  GOVERNMENT = 'Government',
}

export enum BillingType {
  HOURLY = 'Hourly',
  FLAT_FEE = 'Flat Fee',
  CONTINGENCY = 'Contingency',
  RETAINER = 'Retainer',
}

export enum ConflictStatus {
  NOT_CHECKED = 'Not Checked',
  CLEAR = 'Clear',
  CONFLICT_FOUND = 'Conflict Found',
}

export enum MatterStatus {
  INTAKE = 'Intake',
  ACTIVE = 'Active',
  ON_HOLD = 'On Hold',
  CLOSED_WON = 'Closed - Won',
  CLOSED_LOST = 'Closed - Lost',
  CLOSED_SETTLED = 'Closed - Settled',
}

export enum PracticeArea {
  FAMILY = 'Family',
  CRIMINAL = 'Criminal',
  CIVIL = 'Civil',
  CORPORATE = 'Corporate',
  REAL_ESTATE = 'Real Estate',
  IP = 'IP',
  IMMIGRATION = 'Immigration',
  BANKRUPTCY = 'Bankruptcy',
  EMPLOYMENT = 'Employment',
  PERSONAL_INJURY = 'Personal Injury',
  ESTATE_PLANNING = 'Estate Planning',
  TAX = 'Tax',
  OTHER = 'Other',
}

export enum AttorneyRole {
  PARTNER = 'Partner',
  ASSOCIATE = 'Associate',
  OF_COUNSEL = 'Of Counsel',
  PARALEGAL = 'Paralegal',
}

export enum DocumentType {
  PLEADING = 'Pleading',
  MOTION = 'Motion',
  BRIEF = 'Brief',
  CONTRACT = 'Contract',
  CORRESPONDENCE = 'Correspondence',
  EVIDENCE = 'Evidence',
  DISCOVERY = 'Discovery',
  COURT_ORDER = 'Court Order',
  SETTLEMENT = 'Settlement',
  OTHER = 'Other',
}

export enum DeadlinePriority {
  CRITICAL = 'Critical',
  HIGH = 'High',
  MEDIUM = 'Medium',
  LOW = 'Low',
}

export enum DeadlineStatus {
  PENDING = 'Pending',
  COMPLETED = 'Completed',
  MISSED = 'Missed',
  EXTENDED = 'Extended',
}

export enum DeadlineType {
  FILING = 'Filing',
  HEARING = 'Hearing',
  DISCOVERY = 'Discovery',
  STATUTE = 'Statute',
  CLIENT = 'Client',
  INTERNAL = 'Internal',
}

export enum TaskCode {
  RESEARCH = 'Research',
  DRAFTING = 'Drafting',
  COURT = 'Court',
  MEETING = 'Meeting',
  CALL = 'Call',
  REVIEW = 'Review',
  TRAVEL = 'Travel',
  ADMIN = 'Admin',
}

export enum InvoiceStatus {
  DRAFT = 'Draft',
  SENT = 'Sent',
  PAID = 'Paid',
  PARTIAL = 'Partial',
  OVERDUE = 'Overdue',
  VOID = 'Void',
}

export enum PaymentMethod {
  CHECK = 'Check',
  ACH = 'ACH',
  CREDIT_CARD = 'Credit Card',
  WIRE = 'Wire',
  CASH = 'Cash',
  TRUST = 'Trust',
}

export enum AccountType {
  OPERATING = 'Operating',
  TRUST = 'Trust',
}

export enum TrustTransactionType {
  DEPOSIT = 'Deposit',
  WITHDRAWAL = 'Withdrawal',
  TRANSFER = 'Transfer',
  INTEREST = 'Interest',
  FEE = 'Fee',
}

export enum CommunicationType {
  CALL = 'Call',
  EMAIL = 'Email',
  SMS = 'SMS',
  MEETING = 'Meeting',
  LETTER = 'Letter',
}

export enum CommunicationDirection {
  INBOUND = 'Inbound',
  OUTBOUND = 'Outbound',
}

export enum Sentiment {
  POSITIVE = 'Positive',
  NEUTRAL = 'Neutral',
  NEGATIVE = 'Negative',
}

export enum ConflictResult {
  CLEAR = 'Clear',
  POTENTIAL = 'Potential Conflict',
  FOUND = 'Conflict Found',
}

export enum IntakeStatus {
  NEW = 'New',
  REVIEWED = 'Reviewed',
  CONVERTED = 'Converted',
  REJECTED = 'Rejected',
}

// ============================================================================
// AIRTABLE FIELD INTERFACES (With Emoji Prefixes)
// ============================================================================

export interface LegalClientFields {
  '🆔 Client ID'?: number;
  '👤 Client Name': string;
  '📧 Email': string;
  '📞 Phone'?: string;
  '🏢 Company'?: string;
  '📍 Address'?: string;
  '🏷️ Client Type'?: ClientType;
  '💳 Billing Type'?: BillingType;
  '💰 Default Rate'?: number;
  '⚠️ Conflict Status'?: ConflictStatus;
  '📅 Intake Date'?: string;
  '📝 Notes'?: string;
  '🔗 Matters'?: string[];
  '⏱️ Created Time'?: string;
  '🔄 Last Modified'?: string;
}

export interface LegalMatterFields {
  '🆔 Matter ID'?: number;
  '📋 Matter Name': string;
  '🔗 Client': string[];
  '👨‍⚖️ Lead Attorney'?: string[];
  '📁 Practice Area'?: PracticeArea;
  '📊 Status'?: MatterStatus;
  '💳 Billing Type'?: BillingType;
  '💰 Estimated Value'?: number;
  '⚖️ Court'?: string;
  '📋 Case Number'?: string;
  '👥 Opposing Party'?: string;
  '👨‍💼 Opposing Counsel'?: string;
  '📅 Open Date'?: string;
  '📅 Close Date'?: string;
  '⏰ Statute of Limitations'?: string;
  '📝 Description'?: string;
  '⏱️ Created Time'?: string;
}

export interface LegalAttorneyFields {
  '🆔 Attorney ID'?: number;
  '👤 Full Name': string;
  '📧 Email': string;
  '📞 Phone'?: string;
  '🏛️ Bar Number'?: string;
  '🌍 Bar State'?: string;
  '📁 Practice Areas'?: PracticeArea[];
  '💰 Hourly Rate'?: number;
  '👔 Role'?: AttorneyRole;
  '✅ Active'?: boolean;
  '⏱️ Created Time'?: string;
}

export interface LegalDocumentFields {
  '🆔 Document ID'?: number;
  '📋 Document Name': string;
  '🔗 Matter': string[];
  '📁 Document Type'?: DocumentType;
  '📎 File'?: Array<{ url: string; filename: string }>;
  '📊 Version'?: number;
  '🔒 Privileged'?: boolean;
  '🏷️ Tags'?: string[];
  '👤 Uploaded By'?: string[];
  '📅 Upload Date'?: string;
  '🤖 AI Summary'?: string;
  '⏱️ Created Time'?: string;
}

export interface LegalDeadlineFields {
  '🆔 Deadline ID'?: number;
  '📋 Deadline Name': string;
  '🔗 Matter': string[];
  '📅 Due Date': string;
  '⏰ Due Time'?: string;
  '🚨 Priority'?: DeadlinePriority;
  '📊 Status'?: DeadlineStatus;
  '📁 Deadline Type'?: DeadlineType;
  '🔔 Reminder Days'?: number;
  '👤 Assigned To'?: string[];
  '📝 Notes'?: string;
  '✅ Completed'?: boolean;
  '📅 Completed Date'?: string;
  '⏱️ Created Time'?: string;
}

export interface LegalTimeEntryFields {
  '🆔 Entry ID'?: number;
  '🔗 Matter': string[];
  '👤 Attorney': string[];
  '📅 Date': string;
  '⏱️ Hours': number;
  '💰 Rate'?: number;
  '💵 Amount'?: number;
  '📋 Description': string;
  '🏷️ Task Code'?: TaskCode;
  '💳 Billable'?: boolean;
  '🧾 Invoice'?: string[];
  '⏱️ Created Time'?: string;
}

export interface LegalInvoiceFields {
  '🆔 Invoice ID'?: number;
  '📋 Invoice Number': string;
  '🔗 Client': string[];
  '🔗 Matter'?: string[];
  '📅 Invoice Date': string;
  '📅 Due Date'?: string;
  '💰 Subtotal'?: number;
  '💸 Tax'?: number;
  '💵 Total'?: number;
  '💳 Amount Paid'?: number;
  '📊 Status'?: InvoiceStatus;
  '🔗 Time Entries'?: string[];
  '📝 Notes'?: string;
  '⏱️ Created Time'?: string;
}

export interface LegalPaymentFields {
  '🆔 Payment ID'?: number;
  '🔗 Invoice'?: string[];
  '🔗 Client': string[];
  '📅 Payment Date': string;
  '💵 Amount': number;
  '💳 Payment Method'?: PaymentMethod;
  '🏦 Account Type'?: AccountType;
  '📋 Reference'?: string;
  '📝 Notes'?: string;
  '⏱️ Created Time'?: string;
}

export interface LegalTrustTransactionFields {
  '🆔 Transaction ID'?: number;
  '🔗 Client': string[];
  '🔗 Matter'?: string[];
  '📅 Date': string;
  '📊 Type': TrustTransactionType;
  '💵 Amount': number;
  '💰 Balance After'?: number;
  '📋 Description': string;
  '📎 Documentation'?: Array<{ url: string; filename: string }>;
  '👤 Authorized By'?: string[];
  '⏱️ Created Time'?: string;
}

export interface LegalCommunicationFields {
  '🆔 Comm ID'?: number;
  '🔗 Client'?: string[];
  '🔗 Matter'?: string[];
  '📊 Type': CommunicationType;
  '📁 Direction': CommunicationDirection;
  '📅 Date': string;
  '⏱️ Duration'?: number;
  '📋 Subject'?: string;
  '📝 Summary'?: string;
  '🎙️ Transcript'?: string;
  '😊 Sentiment'?: Sentiment;
  '👤 Staff'?: string[];
  '⏱️ Created Time'?: string;
}

export interface LegalConflictCheckFields {
  '🆔 Check ID'?: number;
  '🔗 Client': string[];
  '📅 Check Date'?: string;
  '👤 Checked By'?: string[];
  '📊 Result'?: ConflictResult;
  '🔍 Search Terms'?: string;
  '📋 Matches Found'?: string;
  '🎯 Match Score'?: number;
  '📝 Resolution'?: string;
  '✅ Waiver Obtained'?: boolean;
  '📎 Waiver Document'?: Array<{ url: string; filename: string }>;
  '⏱️ Created Time'?: string;
}

export interface LegalIntakeFormFields {
  '🆔 Form ID'?: number;
  '📋 Form Name': string;
  '📁 Practice Area'?: PracticeArea;
  '📊 Status'?: 'Active' | 'Inactive' | 'Draft';
  '🔧 Form Schema'?: string;
  '📝 Instructions'?: string;
  '⏱️ Created Time'?: string;
}

export interface LegalIntakeResponseFields {
  '🆔 Response ID'?: number;
  '🔗 Form': string[];
  '📅 Submission Date'?: string;
  '📊 Status'?: IntakeStatus;
  '📋 Response Data'?: string;
  '🤖 AI Extracted'?: string;
  '🔗 Created Client'?: string[];
  '📝 Notes'?: string;
  '⏱️ Created Time'?: string;
}

export interface LegalResearchSessionFields {
  '🆔 Session ID'?: number;
  '🔗 Matter'?: string[];
  '👤 Attorney'?: string[];
  '📅 Date'?: string;
  '🔍 Query': string;
  '🤖 AI Response'?: string;
  '📚 Sources'?: string;
  '🏷️ Topics'?: string[];
  '⏱️ Duration'?: number;
  '💾 Saved'?: boolean;
  '⏱️ Created Time'?: string;
}

export interface LegalCourtRuleFields {
  '🆔 Rule ID'?: number;
  '🌍 Jurisdiction': string;
  '⚖️ Court'?: string;
  '📁 Rule Type'?: 'Filing' | 'Service' | 'Response' | 'Discovery' | 'Appeal';
  '📋 Rule Name': string;
  '📊 Days'?: number;
  '📁 Day Type'?: 'Calendar' | 'Business' | 'Court';
  '🔄 Count From'?: 'Filing Date' | 'Service Date' | 'Event Date';
  '📝 Description'?: string;
  '✅ Active'?: boolean;
  '⏱️ Created Time'?: string;
}

// ============================================================================
// AIRTABLE RECORD WRAPPER
// ============================================================================

export interface AirtableRecord<T> {
  id: string;
  fields: T;
  createdTime?: string;
}

// ============================================================================
// API REQUEST/RESPONSE TYPES
// ============================================================================

export interface CreateClientRequest {
  name: string;
  email: string;
  phone?: string;
  company?: string;
  address?: string;
  clientType?: ClientType;
  billingType?: BillingType;
  defaultRate?: number;
  notes?: string;
}

export interface UpdateClientRequest {
  name?: string;
  email?: string;
  phone?: string;
  company?: string;
  address?: string;
  clientType?: ClientType;
  billingType?: BillingType;
  defaultRate?: number;
  conflictStatus?: ConflictStatus;
  notes?: string;
}

export interface CreateMatterRequest {
  name: string;
  clientId: string;
  leadAttorneyId?: string;
  practiceArea?: PracticeArea;
  billingType?: BillingType;
  estimatedValue?: number;
  court?: string;
  caseNumber?: string;
  opposingParty?: string;
  opposingCounsel?: string;
  statuteOfLimitations?: string;
  description?: string;
}

export interface CreateTimeEntryRequest {
  matterId: string;
  attorneyId: string;
  date: string;
  hours: number;
  description: string;
  taskCode?: TaskCode;
  billable?: boolean;
  rate?: number;
}

export interface CreateDeadlineRequest {
  name: string;
  matterId: string;
  dueDate: string;
  dueTime?: string;
  priority?: DeadlinePriority;
  deadlineType?: DeadlineType;
  reminderDays?: number;
  assignedToId?: string;
  notes?: string;
}

export interface CreateInvoiceRequest {
  clientId: string;
  matterId?: string;
  invoiceDate: string;
  dueDate?: string;
  timeEntryIds?: string[];
  notes?: string;
}

export interface CreateTrustTransactionRequest {
  clientId: string;
  matterId?: string;
  date: string;
  type: TrustTransactionType;
  amount: number;
  description: string;
  authorizedById?: string;
}

export interface LegalSearchParams {
  query?: string;
  status?: string;
  practiceArea?: PracticeArea;
  clientId?: string;
  matterId?: string;
  attorneyId?: string;
  fromDate?: string;
  toDate?: string;
  limit?: number;
  offset?: string;
}

export interface PaginatedResponse<T> {
  records: T[];
  offset?: string;
  hasMore: boolean;
  totalCount?: number;
}

// ============================================================================
// SERVICE RESPONSE TYPES
// ============================================================================

export interface ServiceResponse<T> {
  success: boolean;
  data?: T;
  error?: string;
}

export interface ClientStats {
  totalMatters: number;
  activeMatters: number;
  totalBilled: number;
  totalPaid: number;
  trustBalance: number;
}

export interface MatterStats {
  totalTimeEntries: number;
  totalHours: number;
  totalBilled: number;
  unbilledHours: number;
  unbilledAmount: number;
  upcomingDeadlines: number;
}

export interface FirmDashboardStats {
  totalClients: number;
  activeMatters: number;
  pendingDeadlines: number;
  unbilledTime: number;
  unbilledAmount: number;
  trustBalance: number;
  monthlyRevenue: number;
  outstandingAR: number;
}
