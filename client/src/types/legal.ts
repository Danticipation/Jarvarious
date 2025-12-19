/**
 * LegalBot.ai - TypeScript Type Definitions
 * Core types for legal practice management
 */

// ============================================================================
// CORE DOMAIN TYPES
// ============================================================================

export type MatterStatus = 'active' | 'pending' | 'closed' | 'archived';
export type ClientType = 'individual' | 'business';
export type PracticeArea =
  | 'litigation'
  | 'corporate'
  | 'real-estate'
  | 'family-law'
  | 'criminal'
  | 'immigration'
  | 'intellectual-property'
  | 'employment'
  | 'bankruptcy'
  | 'tax'
  | 'estate-planning'
  | 'other';

export type BillingType = 'hourly' | 'flat-fee' | 'contingency' | 'retainer';
export type InvoiceStatus = 'draft' | 'sent' | 'viewed' | 'paid' | 'overdue' | 'cancelled';
export type PaymentMethod = 'check' | 'wire' | 'credit-card' | 'ach' | 'cash';

export type DeadlineType =
  | 'court-filing'
  | 'statute-of-limitations'
  | 'discovery'
  | 'hearing'
  | 'trial'
  | 'appeal'
  | 'response-due'
  | 'internal'
  | 'client-deadline';

export type DocumentType =
  | 'pleading'
  | 'motion'
  | 'brief'
  | 'contract'
  | 'correspondence'
  | 'evidence'
  | 'filing'
  | 'memo'
  | 'other';

export type EventType =
  | 'court-date'
  | 'deposition'
  | 'client-meeting'
  | 'internal-meeting'
  | 'deadline'
  | 'conference-call'
  | 'other';

// ============================================================================
// CLIENT
// ============================================================================

export interface Client {
  clientId: string;
  firstName: string;
  lastName?: string;
  businessName?: string;
  clientType: ClientType;
  email?: string;
  phone?: string;
  address?: Address;
  createdAt: string;
  updatedAt: string;
  portalAccess: boolean;
  trustBalance: number;
  activeMattersCount: number;
  lastContact?: string;
  conflictStatus: 'clear' | 'potential' | 'conflict';
  notes?: string;
}

export interface Address {
  street1: string;
  street2?: string;
  city: string;
  state: string;
  zip: string;
  country?: string;
}

// ============================================================================
// MATTER
// ============================================================================

export interface Matter {
  matterId: string;
  matterNumber: string;
  clientId: string;
  clientName: string;
  title: string;
  description?: string;
  practiceArea: PracticeArea;
  status: MatterStatus;
  openDate: string;
  closeDate?: string;
  responsibleAttorney: string;
  originatingAttorney?: string;
  billingType: BillingType;
  billingRate?: number;
  flatFeeAmount?: number;
  contingencyPercentage?: number;
  relatedParties?: RelatedParty[];
  courtInfo?: CourtInfo;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface RelatedParty {
  partyId: string;
  name: string;
  role: string; // e.g., "plaintiff", "defendant", "witness", "expert"
  contactInfo?: string;
}

export interface CourtInfo {
  courtName: string;
  caseNumber?: string;
  judge?: string;
  jurisdiction?: string;
}

// ============================================================================
// DOCUMENT
// ============================================================================

export interface Document {
  documentId: string;
  matterId: string;
  matterNumber: string;
  fileName: string;
  fileType: string;
  fileSize: number;
  documentType: DocumentType;
  description?: string;
  uploadedBy: string;
  uploadedAt: string;
  version: number;
  versions?: DocumentVersion[];
  url: string;
  thumbnailUrl?: string;
  aiAnalysis?: AIDocumentAnalysis;
  tags?: string[];
  isTemplate: boolean;
}

export interface DocumentVersion {
  versionId: string;
  version: number;
  uploadedBy: string;
  uploadedAt: string;
  url: string;
  changeDescription?: string;
}

export interface AIDocumentAnalysis {
  summary: string;
  documentType: string;
  keyTerms: string[];
  parties: string[];
  dates: string[];
  risks: Risk[];
  clauses: Clause[];
  confidence: number; // 0-100
}

export interface Risk {
  riskId: string;
  description: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  confidence: number;
  recommendation?: string;
}

export interface Clause {
  clauseId: string;
  type: string;
  text: string;
  startPosition: number;
  endPosition: number;
  importance: 'low' | 'medium' | 'high';
}

// ============================================================================
// TIME & BILLING
// ============================================================================

export interface TimeEntry {
  entryId: string;
  matterId: string;
  matterNumber: string;
  attorney: string;
  date: string;
  hours: number;
  description: string;
  billable: boolean;
  billingRate: number;
  amount: number;
  invoiceId?: string;
  invoiced: boolean;
  createdAt: string;
}

export interface Invoice {
  invoiceId: string;
  invoiceNumber: string;
  clientId: string;
  clientName: string;
  matterId?: string;
  matterNumber?: string;
  status: InvoiceStatus;
  issueDate: string;
  dueDate: string;
  paidDate?: string;
  lineItems: InvoiceLineItem[];
  subtotal: number;
  tax?: number;
  total: number;
  amountPaid: number;
  balance: number;
  notes?: string;
}

export interface InvoiceLineItem {
  lineItemId: string;
  description: string;
  date?: string;
  hours?: number;
  rate?: number;
  amount: number;
  timeEntryId?: string;
}

export interface Payment {
  paymentId: string;
  invoiceId: string;
  amount: number;
  paymentDate: string;
  paymentMethod: PaymentMethod;
  referenceNumber?: string;
  notes?: string;
}

// ============================================================================
// TRUST ACCOUNTING
// ============================================================================

export interface TrustAccount {
  accountId: string;
  accountName: string;
  bankName: string;
  accountNumber: string;
  routingNumber: string;
  currentBalance: number;
  lastReconciled?: string;
  complianceStatus: 'compliant' | 'warning' | 'non-compliant';
}

export interface TrustTransaction {
  transactionId: string;
  accountId: string;
  clientId: string;
  clientName: string;
  matterId?: string;
  type: 'deposit' | 'withdrawal' | 'transfer' | 'interest';
  amount: number;
  balance: number;
  date: string;
  description: string;
  referenceNumber?: string;
  createdBy: string;
  createdAt: string;
}

export interface ClientLedger {
  clientId: string;
  clientName: string;
  balance: number;
  transactions: TrustTransaction[];
  lastActivity?: string;
}

// ============================================================================
// DEADLINES
// ============================================================================

export interface Deadline {
  deadlineId: string;
  matterId: string;
  matterNumber: string;
  title: string;
  description?: string;
  deadlineType: DeadlineType;
  dueDate: string;
  dueTime?: string;
  completedDate?: string;
  completed: boolean;
  responsibleAttorney: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  daysRemaining?: number;
  autoCalculated: boolean;
  courtRule?: string;
  reminders?: Reminder[];
}

export interface Reminder {
  reminderId: string;
  reminderDate: string;
  method: 'email' | 'sms' | 'portal' | 'push';
  sent: boolean;
  sentAt?: string;
}

// ============================================================================
// CALENDAR
// ============================================================================

export interface CalendarEvent {
  eventId: string;
  title: string;
  description?: string;
  eventType: EventType;
  startDate: string;
  startTime: string;
  endDate?: string;
  endTime?: string;
  allDay: boolean;
  matterId?: string;
  matterNumber?: string;
  clientId?: string;
  location?: string;
  attendees?: string[];
  reminderMinutes?: number;
  createdBy: string;
  createdAt: string;
}

// ============================================================================
// COMMUNICATIONS
// ============================================================================

export interface Communication {
  communicationId: string;
  matterId?: string;
  clientId?: string;
  type: 'call' | 'email' | 'sms' | 'meeting' | 'voicemail';
  direction: 'inbound' | 'outbound';
  date: string;
  duration?: number; // minutes
  participants: string[];
  subject?: string;
  summary?: string;
  aiTranscript?: string;
  recordingUrl?: string;
  createdBy: string;
  createdAt: string;
}

// ============================================================================
// ANALYTICS & REPORTS
// ============================================================================

export interface DashboardMetrics {
  overview: {
    totalClients: number;
    activeMatters: number;
    totalRevenue: number;
    outstandingAR: number;
    upcomingDeadlines: number;
    overdueDeadlines: number;
  };
  billing: {
    unbilledHours: number;
    unbilledAmount: number;
    monthlyRevenue: number;
    averageRealizationRate: number;
  };
  trust: {
    totalBalance: number;
    clientAccounts: number;
    recentTransactions: number;
    complianceStatus: 'compliant' | 'warning' | 'non-compliant';
  };
}

export interface MatterProfitability {
  matterId: string;
  matterNumber: string;
  clientName: string;
  totalBilled: number;
  totalPaid: number;
  totalCosts: number;
  profit: number;
  profitMargin: number;
  hoursWorked: number;
  effectiveRate: number;
}

// ============================================================================
// USER & SETTINGS
// ============================================================================

export interface LegalUser {
  userId: string;
  email: string;
  firstName: string;
  lastName: string;
  role: 'attorney' | 'paralegal' | 'admin' | 'staff';
  barNumber?: string;
  jurisdiction?: string;
  defaultBillingRate?: number;
  isActive: boolean;
  createdAt: string;
}

export interface FirmSettings {
  firmName: string;
  address: Address;
  phone: string;
  email: string;
  website?: string;
  logo?: string;
  taxId?: string;
  barAssociation?: string;
  defaultBillingTerms: number; // days
  defaultTimezone: string;
  fiscalYearStart: string;
}

// ============================================================================
// API RESPONSE TYPES
// ============================================================================

export interface ServiceResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  timestamp?: string;
}

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

// ============================================================================
// UI COMPONENT TYPES
// ============================================================================

export interface NavItem {
  id: string;
  label: string;
  icon: string;
  path: string;
  badge?: number;
  children?: NavItem[];
}

export interface BreadcrumbItem {
  label: string;
  path?: string;
}

export interface TableColumn<T> {
  key: keyof T | string;
  label: string;
  sortable?: boolean;
  render?: (value: any, row: T) => React.ReactNode;
  width?: string;
}

export interface FilterOption {
  label: string;
  value: string;
}

export interface ChartDataPoint {
  label: string;
  value: number;
  color?: string;
}

// ============================================================================
// FORM TYPES
// ============================================================================

export interface CreateMatterRequest {
  clientId: string;
  title: string;
  description?: string;
  practiceArea: PracticeArea;
  billingType: BillingType;
  billingRate?: number;
  flatFeeAmount?: number;
  contingencyPercentage?: number;
  responsibleAttorney: string;
}

export interface CreateTimeEntryRequest {
  matterId: string;
  date: string;
  hours: number;
  description: string;
  billable: boolean;
}

export interface CreateDeadlineRequest {
  matterId: string;
  title: string;
  description?: string;
  deadlineType: DeadlineType;
  dueDate: string;
  dueTime?: string;
  responsibleAttorney: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
}

// ============================================================================
// CONFLICT CHECKING
// ============================================================================

export interface ConflictCheckResult {
  hasConflict: boolean;
  potentialConflicts: PotentialConflict[];
  similarity: number; // 0-100
  checkedAt: string;
}

export interface PotentialConflict {
  conflictId: string;
  conflictType: 'party-conflict' | 'adverse-interest' | 'prior-representation';
  matterId: string;
  matterNumber: string;
  clientName: string;
  description: string;
  similarity: number;
  waiverStatus?: 'none' | 'pending' | 'granted';
}
