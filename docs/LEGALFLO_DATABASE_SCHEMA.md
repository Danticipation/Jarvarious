# LegalFlow Database Schema v2.0

**Enterprise Legal Practice Management System**

This document provides comprehensive documentation for the LegalFlow v2.0 database schema implemented using Drizzle ORM and PostgreSQL.

## Table of Contents

- [Overview](#overview)
- [Schema Architecture](#schema-architecture)
- [Tables Reference](#tables-reference)
- [Relationships](#relationships)
- [AI-Enhanced Fields](#ai-enhanced-fields)
- [Security & Compliance](#security--compliance)
- [Migration Guide](#migration-guide)

---

## Overview

The LegalFlow database schema is a comprehensive, enterprise-level system designed for modern legal practice management. It includes 22 core tables covering all aspects of legal operations from client intake to billing, document management, and compliance.

### Key Features

- **Complete Legal Operations**: Client/matter management, time tracking, billing, trust accounting
- **AI-Enhanced**: AI fields throughout for insights, predictions, and automation
- **IOLTA Compliant**: Full trust accounting with reconciliation
- **Document Management**: Version control, e-signature integration, AI extraction
- **Deadline Management**: Court rules engine for automatic deadline calculation
- **Portal Access**: Client portal with secure authentication
- **Conflict Checking**: Automated conflict detection system
- **Audit Trail**: Complete tracking of created/updated timestamps and users

### Technology Stack

- **Database**: PostgreSQL
- **ORM**: Drizzle ORM v0.44.2
- **Schema Location**: `server/db/schema/legal.ts`
- **Total Tables**: 22
- **Primary Key**: UUID (randomly generated)
- **Validation**: Zod schemas for all insert/select operations

---

## Schema Architecture

### Design Principles

1. **UUID Primary Keys**: All tables use UUID for better distribution and security
2. **Soft Relationships**: Foreign keys with cascading deletes where appropriate
3. **JSONB for Flexibility**: Complex/dynamic data stored in JSONB columns
4. **Timestamp Tracking**: All tables have `createdAt` and `updatedAt`
5. **Encrypted Sensitive Data**: SSN, EIN stored encrypted
6. **Decimal Precision**: Financial fields use `decimal(12, 2)` for accuracy

### Table Categories

1. **Core Entities**: Clients, Matters, Contacts
2. **Time & Billing**: Time Entries, Expenses, Invoices, Payments, Billing Rates
3. **Trust Accounting**: Trust Accounts, Trust Transactions
4. **Document Management**: Documents, Document Templates
5. **Scheduling**: Calendar Events, Tasks
6. **Communication**: Communications, Notes
7. **Compliance**: Conflict Checks, Court Rules
8. **Configuration**: Practice Areas, Activity Codes, Users

---

## Tables Reference

### 1. legal_clients

**Purpose**: Central repository for all client information (individuals and businesses)

**Key Fields**:
- `clientNumber` (varchar 50, unique): Auto-generated client identifier
- `clientType`: 'individual' | 'business' | 'government'
- `status`: 'active' | 'inactive' | 'prospective' | 'former'
- `firstName`, `lastName`, `companyName`: Identity fields
- `email`, `phone`, `address*`: Contact information
- `defaultBillingRate`: Default hourly rate
- `paymentTerms`: Net payment days (default 30)

**AI Fields**:
- `aiClientProfile`: AI-generated client insights
- `aiCommunicationPreferences`: Preferred communication methods
- `aiRiskScore`: Risk assessment (0-100)

**Portal Fields**:
- `portalEnabled`: Client portal access flag
- `portalEmail`, `portalPasswordHash`: Portal credentials
- `portalLastLogin`: Last portal access timestamp

**Compliance**:
- `conflictCheckCompleted`: Conflict check status
- `conflictCheckDate`: When conflict check was performed
- `ssn`, `ein`: Encrypted sensitive identifiers

**Relations**: Has many matters, invoices, payments, documents, calendar events, tasks, notes, communications, trust transactions

---

### 2. legal_matters

**Purpose**: Case/matter management with full billing configuration

**Key Fields**:
- `matterNumber` (varchar 50, unique): Auto-generated matter identifier
- `clientId` (foreign key): Links to client
- `name`, `description`: Matter identification
- `practiceArea`: Practice area classification
- `status`: 'prospective' | 'active' | 'pending' | 'closed' | 'archived'
- `openDate`, `closeDate`: Matter lifecycle dates
- `statuteOfLimitations`: Critical deadline tracking

**Attorney Assignment**:
- `responsibleAttorneyId`: Primary attorney
- `originatingAttorneyId`: Attorney who originated the matter
- `billingAttorneyId`: Attorney responsible for billing

**Billing Configuration**:
- `billingType`: 'hourly' | 'flat_fee' | 'contingency' | 'retainer' | 'hybrid'
- `billingRate`: Standard hourly rate
- `flatFeeAmount`: Fixed fee amount
- `contingencyPercent`: Percentage for contingency matters
- `retainerAmount`: Retainer deposit
- `budgetAmount`: Matter budget

**Court Information**:
- `jurisdiction`, `court`, `caseNumber`, `judge`: Court details
- `opposingParty`, `opposingCounsel*`: Opposition information

**AI Fields**:
- `aiMatterSummary`: AI-generated summary
- `aiNextSteps`: Recommended next actions
- `aiRiskAssessment`: Risk analysis
- `aiOutcomePrediction`: Predicted case outcome
- `aiRecommendedActions`: AI suggestions

**Financial Tracking**:
- `totalBilled`, `totalPaid`, `totalOutstanding`, `totalWriteOff`: Running totals

**Relations**: Belongs to client; has many time entries, expenses, documents, calendar events, tasks, communications, notes, invoices, payments

---

### 3. legal_contacts

**Purpose**: Related parties (opposing counsel, witnesses, experts, etc.)

**Key Fields**:
- `clientId`, `matterId`: Optional links to client/matter
- `contactType`: 'opposing_counsel' | 'witness' | 'expert' | 'judge' | 'court_clerk' | 'insurance_adjuster' | 'other'
- `firstName`, `lastName`, `companyName`: Identity
- `email`, `phone`, `address*`: Contact details

**Use Cases**:
- Opposing counsel directory
- Expert witness database
- Court personnel contact list
- Insurance adjuster tracking

---

### 4. legal_time_entries

**Purpose**: Billable and non-billable time tracking

**Key Fields**:
- `matterId` (foreign key, required): Associated matter
- `userId` (required): Attorney/staff member
- `date`: Date of work performed
- `hours`: Decimal hours (e.g., 1.5 for 1 hour 30 minutes)
- `minutes`: Alternative integer minutes field
- `description`: Work performed description

**Activity Coding**:
- `activityCode`: UTBMS/LEDES activity code
- `taskCode`: UTBMS/LEDES task code

**AI Features**:
- `aiGeneratedDescription`: AI-enhanced description
- `aiSuggestedCode`: AI-recommended activity code
- `aiConfidenceScore`: AI confidence level
- `voiceTranscript`: Voice-to-text entry

**Billing**:
- `billable`: Billable flag (default true)
- `billingStatus`: 'unbilled' | 'billed' | 'paid' | 'written_off' | 'no_charge'
- `rate`: Billing rate applied
- `amount`: Calculated billable amount
- `invoiceId`: Associated invoice (when billed)

**Timer**:
- `timerStarted`, `timerEnded`: For active timer functionality

---

### 5. legal_expenses

**Purpose**: Matter-related expenses and disbursements

**Key Fields**:
- `matterId` (foreign key, required): Associated matter
- `userId` (required): Person who incurred expense
- `date`: Expense date
- `category`: Expense category (filing fees, travel, copies, etc.)
- `vendor`: Vendor name
- `description`: Expense description

**Amounts**:
- `amount`: Base expense amount
- `quantity`: Number of units
- `unitPrice`: Price per unit
- `markup`: Markup percentage
- `totalAmount`: Final amount to bill

**Billing**:
- `billable`: Billable flag
- `billingStatus`: 'unbilled' | 'billed' | 'paid' | 'written_off'
- `invoiceId`: Associated invoice

**Receipt Management**:
- `receiptUrl`: Cloud storage URL
- `receiptFileName`: Original filename

**AI Features**:
- `aiCategorySuggestion`: AI category recommendation
- `aiExtractedData`: OCR data from receipt

---

### 6. legal_invoices

**Purpose**: Client billing and invoice management

**Key Fields**:
- `invoiceNumber` (varchar 50, unique): Invoice identifier
- `clientId` (foreign key, required): Bill-to client
- `matterId` (foreign key, optional): Associated matter
- `invoiceDate`, `dueDate`: Invoice lifecycle dates

**Status**:
- `status`: 'draft' | 'pending_approval' | 'approved' | 'sent' | 'viewed' | 'paid' | 'partial' | 'overdue' | 'void'

**Amounts**:
- `subtotalFees`: Total time entry fees
- `subtotalExpenses`: Total expenses
- `subtotal`: Fees + expenses
- `taxRate`, `taxAmount`: Tax calculation
- `discount`: Discount amount
- `totalAmount`: Final invoice total
- `amountPaid`: Payments received
- `balance`: Outstanding balance

**Trust Accounting**:
- `trustApplied`: Amount paid from trust

**Delivery**:
- `sentAt`: When invoice was sent
- `sentTo`: Email addresses (JSONB array)
- `viewedAt`: When client viewed invoice

**Payment**:
- `paymentLink`: Online payment URL
- `paymentMethod`: Primary payment method
- `lastPaymentDate`: Most recent payment

**AI Features**:
- `aiPaymentPrediction`: Predicted payment date/probability
- `aiCollectionSuggestions`: AI collection recommendations

**Document**:
- `pdfUrl`: Generated PDF location
- `notes`: Client-visible notes
- `internalNotes`: Staff-only notes

---

### 7. legal_payments

**Purpose**: Payment tracking and reconciliation

**Key Fields**:
- `clientId` (foreign key, required): Client making payment
- `invoiceId` (foreign key, optional): Associated invoice
- `matterId` (foreign key, optional): Associated matter
- `amount`: Payment amount
- `paymentDate`: Payment received date

**Payment Method**:
- `paymentMethod`: 'check' | 'credit_card' | 'ach' | 'wire' | 'cash' | 'trust_transfer' | 'other'
- `referenceNumber`: Check number, transaction ID, etc.

**Processing**:
- `processorTransactionId`: Gateway transaction ID
- `processorFee`: Processing fee charged

**Deposit**:
- `depositAccount`: Bank account for deposit
- `depositDate`: Date deposited
- `memo`: Payment memo/notes

---

### 8. legal_trust_accounts

**Purpose**: IOLTA and trust account management

**Key Fields**:
- `accountName`: Trust account name
- `accountNumber`: Bank account number
- `bankName`: Financial institution
- `routingNumber`: Bank routing number
- `accountType`: 'IOLTA' | 'trust' | 'escrow'

**Status**:
- `isActive`: Active account flag

**Balance Tracking**:
- `currentBalance`: Current calculated balance
- `lastReconciledDate`: Last reconciliation date
- `lastReconciledBalance`: Balance at last reconciliation

**Compliance**: Supports three-way reconciliation (bank, client ledger, account balance)

---

### 9. legal_trust_transactions

**Purpose**: Trust account transaction ledger (IOLTA compliant)

**Key Fields**:
- `trustAccountId` (foreign key, required): Trust account
- `clientId` (foreign key, required): Client for transaction
- `matterId` (foreign key, optional): Associated matter
- `transactionType`: 'deposit' | 'withdrawal' | 'transfer_in' | 'transfer_out' | 'fee_payment' | 'refund'
- `amount`: Transaction amount
- `transactionDate`: Transaction date

**Balance Tracking**:
- `runningBalance`: Trust account running balance
- `clientBalance`: Individual client's balance

**Reference**:
- `referenceNumber`: Transaction reference
- `checkNumber`: Check number (for check transactions)
- `payee`: Payee name
- `invoiceId`: Related invoice (when paying from trust)

**Reconciliation**:
- `isReconciled`: Reconciliation status
- `reconciledDate`: Date reconciled

**Documentation**:
- `description`: Transaction description
- `memo`: Additional notes

---

### 10. legal_documents

**Purpose**: Document management with AI extraction and e-signature

**Key Fields**:
- `clientId`, `matterId`: Optional associations
- `name`, `description`: Document identification
- `documentType`, `category`: Classification

**File Details**:
- `fileName`: Original filename
- `fileType`: File extension
- `fileSize`: Size in bytes
- `mimeType`: MIME type

**Storage**:
- `storageProvider`: 'local' | 'google_drive' | 's3' | 'azure'
- `storagePath`: File path
- `storageUrl`: Public/signed URL

**Versioning**:
- `version`: Version number (default 1)
- `parentDocumentId`: Link to previous version

**AI Features**:
- `aiSummary`: AI-generated document summary
- `aiExtractedText`: Full text extraction
- `aiKeyTerms`: Important terms/entities (JSONB)
- `aiClassification`: AI-based classification
- `aiEmbedding`: Vector embedding for semantic search

**E-Signature**:
- `signatureStatus`: 'none' | 'pending' | 'partial' | 'completed' | 'declined' | 'expired'
- `signatureEnvelopeId`: DocuSign/HelloSign envelope ID

**Metadata**:
- `tags`: Document tags (JSONB array)
- `customFields`: Extensible custom data

---

### 11. legal_document_templates

**Purpose**: Reusable document templates with merge fields

**Key Fields**:
- `name`, `description`: Template identification
- `category`: Template category
- `practiceArea`: Associated practice area

**Content**:
- `content`: HTML/Markdown template with {{merge_fields}}
- `mergeFields`: Available merge field list (JSONB array)
- `outputFormat`: 'docx' | 'pdf' | 'html'

**AI Enhancement**:
- `aiEnhanced`: AI-powered template flag
- `aiPromptTemplate`: AI prompt for content generation

**Status**:
- `isActive`: Active template flag
- `isSystemTemplate`: System vs. user template

**Use Cases**:
- Engagement letters
- Pleadings and motions
- Contracts and agreements
- Client letters

---

### 12. legal_calendar_events

**Purpose**: Court dates, deadlines, meetings, and tasks

**Key Fields**:
- `matterId`, `clientId`: Optional associations
- `title`, `description`: Event details
- `eventType`: 'court_date' | 'deadline' | 'meeting' | 'deposition' | 'hearing' | 'trial' | 'reminder' | 'task' | 'other'

**Date/Time**:
- `startDate`, `endDate`: Event time range
- `allDay`: All-day event flag
- `timezone`: Timezone (default: America/New_York)

**Location**:
- `location`: Physical location
- `virtualMeetingUrl`: Zoom/Teams link

**Recurrence**:
- `isRecurring`: Recurring event flag
- `recurrenceRule`: iCal RRULE format
- `recurrenceEndDate`: Recurrence end date

**Deadline Specific**:
- `isDeadline`: Deadline flag
- `deadlineType`: 'court_rule' | 'statute_of_limitations' | 'filing' | 'discovery' | 'response' | 'custom'
- `jurisdictionRule`: Court rule reference
- `calculatedFrom`: What triggered the deadline
- `courtDaysOnly`: Count only court days

**Priority & Status**:
- `priority`: 'low' | 'normal' | 'high' | 'critical'
- `status`: 'scheduled' | 'completed' | 'cancelled' | 'rescheduled'
- `completedAt`: Completion timestamp

**Reminders**:
- `reminders`: Array of reminder configurations (JSONB)

**Attendees**:
- `attendees`: Array of attendee objects (JSONB)

**External Sync**:
- `externalCalendarId`, `externalEventId`: Google/Outlook sync

**AI Features**:
- `aiExtractedFromDocument`: Document that generated event
- `aiConfidenceScore`: Extraction confidence

---

### 13. legal_tasks

**Purpose**: Task and workflow management

**Key Fields**:
- `matterId`, `clientId`: Optional associations
- `parentTaskId`: For subtasks
- `title`, `description`: Task details

**Assignment**:
- `assignedTo`: User assigned to task
- `assignedBy`: User who assigned task

**Dates**:
- `dueDate`: Task due date
- `startDate`: Planned start date
- `completedAt`: Completion timestamp

**Status & Priority**:
- `status`: 'pending' | 'in_progress' | 'completed' | 'cancelled' | 'deferred'
- `priority`: 'low' | 'normal' | 'high' | 'critical'

**Time Tracking**:
- `estimatedMinutes`: Estimated time
- `actualMinutes`: Actual time spent

**AI Features**:
- `aiGenerated`: AI-generated task flag
- `aiSuggestedDueDate`: AI-recommended due date
- `aiDependencies`: Task dependencies (JSONB)

**Metadata**:
- `tags`: Task tags (JSONB array)

---

### 14. legal_communications

**Purpose**: Communication history and tracking

**Key Fields**:
- `clientId`, `matterId`, `contactId`: Associations
- `type`: 'email_in' | 'email_out' | 'call_in' | 'call_out' | 'sms_in' | 'sms_out' | 'meeting' | 'letter' | 'fax' | 'portal_message'
- `direction`: 'inbound' | 'outbound'

**Content**:
- `subject`: Email subject / call topic
- `body`: Email body / message content

**Participants**:
- `from`: Sender
- `to`, `cc`, `bcc`: Recipients (JSONB arrays)

**Timing**:
- `communicationDate`: When communication occurred
- `duration`: Call duration in seconds

**Call Recording**:
- `recordingUrl`: Call recording location
- `transcription`: Call transcription text

**AI Features**:
- `aiSummary`: AI-generated summary
- `aiSentiment`: Sentiment analysis
- `aiActionItems`: Extracted action items (JSONB)
- `aiKeyTopics`: Key discussion topics (JSONB)

**Attachments**:
- `attachments`: Attachment metadata (JSONB)

**External**:
- `externalMessageId`: Email message ID
- `threadId`: Email thread ID

**Billing**:
- `isBillable`: Billable communication flag
- `timeEntryId`: Linked time entry

---

### 15. legal_notes

**Purpose**: Internal notes and research

**Key Fields**:
- `clientId`, `matterId`: Optional associations
- `title`: Note title
- `content`: Note body (rich text/markdown)
- `noteType`: 'general' | 'research' | 'strategy' | 'client_communication' | 'internal' | 'privileged'

**AI Features**:
- `aiGenerated`: AI-generated note flag
- `voiceTranscript`: Voice-to-text note
- `aiSummary`: AI summary of long note

**Privacy**:
- `isPrivate`: Private to creator
- `isPrivileged`: Attorney-client privileged

**Metadata**:
- `tags`: Note tags (JSONB array)

---

### 16. legal_conflict_checks

**Purpose**: Conflict of interest detection

**Key Fields**:
- `checkType`: 'new_client' | 'new_matter' | 'periodic' | 'manual'
- `clientId`, `matterId`: Associations

**Search**:
- `searchTerms`: Search terms used (JSONB array)

**Results**:
- `status`: 'clear' | 'potential_conflict' | 'conflict_found' | 'waived' | 'pending_review'
- `matches`: Conflict matches found (JSONB)

**Resolution**:
- `resolvedAt`: Resolution timestamp
- `resolvedBy`: User who resolved
- `resolution`: Resolution notes
- `waiverObtained`: Waiver flag
- `waiverDocumentId`: Waiver document link

**AI Features**:
- `aiAnalysis`: AI conflict analysis (JSONB)
- `aiRiskScore`: AI risk assessment

**Compliance**: Ensures ethical requirements are met

---

### 17. legal_court_rules

**Purpose**: Deadline calculation engine

**Key Fields**:
- `jurisdiction`: State/federal jurisdiction
- `court`: Specific court
- `practiceArea`: Practice area applicability

**Rule Details**:
- `ruleName`: Rule name/description
- `ruleNumber`: Rule citation
- `triggerEvent`: Event that starts clock

**Calculation**:
- `daysToAdd`: Number of days
- `dayType`: 'calendar' | 'court' | 'business'
- `direction`: 'before' | 'after'

**Adjustments**:
- `adjustForWeekends`: Skip weekends
- `adjustForHolidays`: Skip holidays

**Lifecycle**:
- `isActive`: Active rule flag
- `effectiveDate`, `expirationDate`: Rule validity period

**Source**:
- `source`: Rule source
- `sourceUrl`: Link to official rule

**Use Cases**:
- Automatic deadline calculation
- Compliance with court rules
- Multi-jurisdiction support

---

### 18. legal_practice_areas

**Purpose**: Practice area configuration

**Key Fields**:
- `name`: Practice area name (unique)
- `description`: Practice area description
- `parentId`: For hierarchical practice areas

**Defaults**:
- `defaultBillingType`: Standard billing type
- `defaultRate`: Default hourly rate
- `defaultWorkflowId`: Standard workflow

**AI**:
- `aiPromptContext`: AI context for practice area

**Status**:
- `isActive`: Active practice area

**Examples**:
- Family Law
- Personal Injury
- Corporate Law
- Real Estate
- Criminal Defense

---

### 19. legal_billing_rates

**Purpose**: Flexible billing rate management

**Key Fields**:
- `rateType`: 'standard' | 'client_specific' | 'matter_specific' | 'activity_specific'

**References**:
- `userId`: Attorney/staff rate
- `clientId`: Client-specific rate
- `matterId`: Matter-specific rate
- `activityCode`: Activity-specific rate

**Rate**:
- `rate`: Hourly rate amount

**Effective Dates**:
- `effectiveFrom`, `effectiveTo`: Rate validity period

**Rate Hierarchy**:
1. Matter-specific rate (highest priority)
2. Client-specific rate
3. Activity-specific rate
4. User standard rate (lowest priority)

---

### 20. legal_users

**Purpose**: Legal team member directory

**Key Fields**:
- `email`: Email address (unique)
- `firstName`, `lastName`, `title`: Identity

**Role**:
- `role`: 'partner' | 'associate' | 'of_counsel' | 'paralegal' | 'legal_assistant' | 'admin' | 'billing'
- `barNumber`, `barState`: Bar admission

**Billing**:
- `defaultBillingRate`: Standard hourly rate
- `targetBillableHours`: Annual billable hours target

**Contact**:
- `phone`, `mobilePhone`: Contact numbers

**Status**:
- `isActive`: Active user flag

**Settings**:
- `settings`: User preferences (JSONB)

---

### 21. legal_activity_codes

**Purpose**: UTBMS/LEDES activity code library

**Key Fields**:
- `code`: Activity code (unique)
- `name`: Activity name
- `description`: Activity description

**Classification**:
- `codeType`: 'activity' | 'task' | 'expense'
- `category`: Activity category

**Standard**:
- `standard`: 'UTBMS' | 'LEDES' | 'ABA' | 'custom'

**Settings**:
- `isBillable`: Billable flag
- `isActive`: Active code flag

**Examples**:
- L100: Legal Research
- L200: Case Assessment
- L300: Discovery
- L400: Document Preparation
- L500: Court Appearances

---

## Relationships

### Entity Relationship Diagram

```
legalClients (1) ──< (many) legalMatters
    │                       │
    │                       ├──< legalTimeEntries
    │                       ├──< legalExpenses
    │                       ├──< legalDocuments
    │                       ├──< legalCalendarEvents
    │                       ├──< legalTasks
    │                       ├──< legalCommunications
    │                       ├──< legalNotes
    │                       ├──< legalContacts
    │                       ├──< legalInvoices
    │                       ├──< legalPayments
    │                       └──< legalTrustTransactions
    │
    ├──< legalInvoices
    ├──< legalPayments
    ├──< legalTrustTransactions
    ├──< legalDocuments
    ├──< legalCalendarEvents
    ├──< legalTasks
    ├──< legalCommunications
    ├──< legalNotes
    ├──< legalContacts
    └──< legalConflictChecks

legalTrustAccounts (1) ──< (many) legalTrustTransactions

legalInvoices (1) ──< (many) legalPayments
              (1) ──< (many) legalTrustTransactions
```

### Drizzle Relations

All relations are defined in `server/db/schema/legal.ts` using Drizzle's `relations()` function:

- **legalClients**: One-to-many with matters, invoices, payments, documents, calendar events, tasks, communications, notes, contacts, trust transactions, conflict checks
- **legalMatters**: Many-to-one with client; one-to-many with time entries, expenses, documents, calendar events, tasks, communications, notes, contacts, invoices, payments, trust transactions
- **legalInvoices**: Many-to-one with client and matter; one-to-many with payments and trust transactions
- **legalTrustAccounts**: One-to-many with trust transactions
- **All other tables**: Many-to-one relationships with their parent entities

---

## AI-Enhanced Fields

LegalFlow v2.0 includes extensive AI integration throughout the schema:

### Client Intelligence
- **aiClientProfile**: Behavioral insights, preferences, communication patterns
- **aiCommunicationPreferences**: Preferred contact methods and timing
- **aiRiskScore**: Risk assessment based on payment history, case complexity

### Matter Intelligence
- **aiMatterSummary**: Auto-generated case summary from documents and communications
- **aiNextSteps**: Recommended actions based on case status and deadlines
- **aiRiskAssessment**: Case risk factors and mitigation strategies
- **aiOutcomePrediction**: Predicted case outcomes with confidence scores
- **aiRecommendedActions**: Prioritized action items

### Time Entry Enhancement
- **aiGeneratedDescription**: Enhanced descriptions from brief notes or voice
- **aiSuggestedCode**: Automatic UTBMS/LEDES code suggestion
- **voiceTranscript**: Voice-to-text time entry
- **aiConfidenceScore**: Quality score for AI-generated content

### Expense Management
- **aiCategorySuggestion**: Automatic expense categorization
- **aiExtractedData**: OCR data from receipt images (vendor, amount, date, tax)

### Document Intelligence
- **aiSummary**: Document executive summary
- **aiExtractedText**: Full text extraction for search
- **aiKeyTerms**: Named entity recognition (parties, dates, amounts)
- **aiClassification**: Document type classification
- **aiEmbedding**: Vector embeddings for semantic search

### Calendar & Deadline Intelligence
- **aiExtractedFromDocument**: Auto-create events from contracts, court orders
- **aiConfidenceScore**: Confidence in extracted deadline

### Communication Intelligence
- **aiSummary**: Call/email summary
- **aiSentiment**: Sentiment analysis (positive, neutral, negative)
- **aiActionItems**: Extracted tasks and follow-ups
- **aiKeyTopics**: Main discussion topics

### Financial Intelligence
- **aiPaymentPrediction**: Payment date and probability predictions
- **aiCollectionSuggestions**: Collection strategy recommendations

### Conflict Intelligence
- **aiAnalysis**: Automated conflict analysis
- **aiRiskScore**: Conflict risk assessment

### Task Intelligence
- **aiGenerated**: AI-suggested tasks from matter activity
- **aiSuggestedDueDate**: Intelligent deadline calculation
- **aiDependencies**: Task dependency graph

---

## Security & Compliance

### Data Encryption

**Encrypted Fields**:
- `legalClients.ssn`: Social Security Numbers (encrypted at rest)
- `legalClients.ein`: Employer Identification Numbers (encrypted at rest)
- `legalClients.portalPasswordHash`: Bcrypt/Argon2 hashed passwords

**Implementation**: Use application-level encryption before database storage

### Privileged Information

**Attorney-Client Privilege**:
- `legalNotes.isPrivileged`: Mark privileged communications
- `legalCommunications.type`: Track privileged communications
- Audit trail for access to privileged information

### IOLTA Compliance

**Trust Accounting Requirements**:
- Separate client ledgers (`clientBalance` in transactions)
- Three-way reconciliation support
- Audit trail with `createdBy`, `createdAt`
- Running balance calculations
- Reconciliation tracking with `isReconciled`, `reconciledDate`

**Compliance Features**:
- Per-client trust balance tracking
- Transaction-level reconciliation
- Historical balance snapshots
- Bank reconciliation support

### Audit Trail

**Standard Fields** (all tables):
- `createdAt`: Record creation timestamp
- `updatedAt`: Last modification timestamp
- `createdBy`: User who created record (where applicable)

**Change Tracking**: Consider implementing trigger-based audit tables for critical entities

### Access Control

**Portal Access**:
- `legalClients.portalEnabled`: Enable/disable client portal
- `legalClients.portalPasswordHash`: Secure password storage
- `legalClients.portalLastLogin`: Last access tracking

**Privacy Flags**:
- `legalNotes.isPrivate`: Restrict note visibility
- `legalNotes.isPrivileged`: Mark privileged notes

---

## Migration Guide

### Initial Setup

1. **Configure Database**:
   ```bash
   # Set DATABASE_URL in .env
   DATABASE_URL=postgresql://user:password@localhost:5432/legalflow
   ```

2. **Generate Migration**:
   ```bash
   npx drizzle-kit generate:pg
   ```

3. **Run Migration**:
   ```bash
   npx drizzle-kit migrate:pg
   ```

### Schema Updates

When modifying the schema:

1. Update `server/db/schema/legal.ts`
2. Generate new migration:
   ```bash
   npx drizzle-kit generate:pg
   ```
3. Review generated SQL in `migrations/` directory
4. Apply migration:
   ```bash
   npx drizzle-kit migrate:pg
   ```

### Data Migration from V1

If migrating from a previous version:

1. **Export Data**: Export existing client, matter, time entry data
2. **Map Fields**: Map old schema fields to new schema
3. **Transform Data**: Convert data types, calculate running balances
4. **Import Data**: Use batch insert with proper error handling
5. **Verify**: Run data integrity checks
6. **Update Sequences**: Reset any sequence numbers for client/matter numbers

### Seeding Data

For development/testing:

1. **Activity Codes**: Seed UTBMS/LEDES codes
2. **Court Rules**: Seed common jurisdiction rules
3. **Practice Areas**: Seed standard practice areas
4. **Test Users**: Create test attorneys and staff
5. **Sample Clients**: Create sample client data

---

## Database Indexes

### Recommended Indexes

```sql
-- Client lookup
CREATE INDEX idx_clients_client_number ON legal_clients(client_number);
CREATE INDEX idx_clients_email ON legal_clients(email);
CREATE INDEX idx_clients_company_name ON legal_clients(company_name);
CREATE INDEX idx_clients_status ON legal_clients(status);

-- Matter lookup
CREATE INDEX idx_matters_matter_number ON legal_matters(matter_number);
CREATE INDEX idx_matters_client_id ON legal_matters(client_id);
CREATE INDEX idx_matters_status ON legal_matters(status);
CREATE INDEX idx_matters_practice_area ON legal_matters(practice_area);

-- Time entries
CREATE INDEX idx_time_entries_matter_id ON legal_time_entries(matter_id);
CREATE INDEX idx_time_entries_user_id ON legal_time_entries(user_id);
CREATE INDEX idx_time_entries_date ON legal_time_entries(date);
CREATE INDEX idx_time_entries_billing_status ON legal_time_entries(billing_status);

-- Invoices
CREATE INDEX idx_invoices_invoice_number ON legal_invoices(invoice_number);
CREATE INDEX idx_invoices_client_id ON legal_invoices(client_id);
CREATE INDEX idx_invoices_status ON legal_invoices(status);
CREATE INDEX idx_invoices_due_date ON legal_invoices(due_date);

-- Trust transactions
CREATE INDEX idx_trust_trans_account_id ON legal_trust_transactions(trust_account_id);
CREATE INDEX idx_trust_trans_client_id ON legal_trust_transactions(client_id);
CREATE INDEX idx_trust_trans_date ON legal_trust_transactions(transaction_date);
CREATE INDEX idx_trust_trans_reconciled ON legal_trust_transactions(is_reconciled);

-- Calendar events
CREATE INDEX idx_calendar_events_matter_id ON legal_calendar_events(matter_id);
CREATE INDEX idx_calendar_events_start_date ON legal_calendar_events(start_date);
CREATE INDEX idx_calendar_events_event_type ON legal_calendar_events(event_type);

-- Documents
CREATE INDEX idx_documents_client_id ON legal_documents(client_id);
CREATE INDEX idx_documents_matter_id ON legal_documents(matter_id);
CREATE INDEX idx_documents_document_type ON legal_documents(document_type);

-- Full-text search (PostgreSQL)
CREATE INDEX idx_clients_search ON legal_clients
  USING gin(to_tsvector('english', coalesce(first_name, '') || ' ' || coalesce(last_name, '') || ' ' || coalesce(company_name, '')));

CREATE INDEX idx_matters_search ON legal_matters
  USING gin(to_tsvector('english', coalesce(name, '') || ' ' || coalesce(description, '')));
```

---

## Query Examples

### Common Queries

#### Get Client with Active Matters
```typescript
const clientWithMatters = await db.query.legalClients.findFirst({
  where: eq(legalClients.id, clientId),
  with: {
    matters: {
      where: eq(legalMatters.status, 'active'),
    },
  },
});
```

#### Get Matter with All Time Entries
```typescript
const matterDetails = await db.query.legalMatters.findFirst({
  where: eq(legalMatters.id, matterId),
  with: {
    client: true,
    timeEntries: {
      orderBy: desc(legalTimeEntries.date),
    },
    expenses: true,
  },
});
```

#### Get Unbilled Time for Matter
```typescript
const unbilledTime = await db
  .select()
  .from(legalTimeEntries)
  .where(
    and(
      eq(legalTimeEntries.matterId, matterId),
      eq(legalTimeEntries.billingStatus, 'unbilled'),
      eq(legalTimeEntries.billable, true)
    )
  );
```

#### Calculate Client Trust Balance
```typescript
const trustBalance = await db
  .select({
    balance: sql<number>`SUM(CASE
      WHEN transaction_type IN ('deposit', 'transfer_in') THEN amount
      WHEN transaction_type IN ('withdrawal', 'transfer_out', 'fee_payment', 'refund') THEN -amount
      ELSE 0
    END)`,
  })
  .from(legalTrustTransactions)
  .where(eq(legalTrustTransactions.clientId, clientId));
```

#### Get Upcoming Deadlines
```typescript
const upcomingDeadlines = await db
  .select()
  .from(legalCalendarEvents)
  .where(
    and(
      eq(legalCalendarEvents.isDeadline, true),
      gte(legalCalendarEvents.startDate, new Date()),
      lte(legalCalendarEvents.startDate, addDays(new Date(), 30))
    )
  )
  .orderBy(legalCalendarEvents.startDate);
```

---

## Maintenance

### Regular Tasks

1. **Reconcile Trust Accounts**: Monthly three-way reconciliation
2. **Archive Closed Matters**: Move matters closed > 7 years to archive
3. **Purge Old Documents**: Archive/delete old documents per retention policy
4. **Update Court Rules**: Review and update jurisdiction rules annually
5. **Backup Database**: Daily automated backups with point-in-time recovery
6. **Vacuum Database**: Weekly VACUUM ANALYZE for PostgreSQL
7. **Monitor Performance**: Track slow queries and add indexes as needed

### Performance Tuning

1. **Connection Pooling**: Use pg pool (configured in server/db.ts)
2. **Query Optimization**: Use EXPLAIN ANALYZE for slow queries
3. **Index Maintenance**: Rebuild indexes quarterly
4. **Statistics Update**: Run ANALYZE weekly
5. **Partitioning**: Consider partitioning large tables (time_entries, communications) by date

---

## Support

For questions or issues related to the LegalFlow database schema:

1. **Documentation**: Review this guide and code comments
2. **Developer Guide**: See `docs/LEGALFLO_DEVELOPER_GUIDE.md`
3. **Schema File**: `server/db/schema/legal.ts` (1,287 lines, heavily commented)
4. **Type Definitions**: Auto-generated from schema via Drizzle and Zod

---

**Document Version**: 2.0.0
**Schema Version**: 2.0.0
**Last Updated**: 2026-01-03
**Author**: YoBot Command Center - LegalFlow Team
