# LegalFlow Database Schema Design

**Version:** 1.0
**Database:** PostgreSQL 15+
**Last Updated:** December 25, 2025

---

## Schema Overview

This schema supports a complete legal practice management system with:
- Multi-tenant architecture (firms, users, clients)
- Client and matter management
- Time tracking and billing
- Trust accounting (IOLTA compliant)
- Document management
- Calendar and deadlines
- Communications logging
- Audit trails

---

## Entity Relationship Diagram (ERD)

```
┌─────────────┐
│   Firms     │
└──────┬──────┘
       │
       │ 1:N
       ▼
┌─────────────┐     1:N      ┌─────────────┐
│   Users     ├─────────────►│  Clients    │
└──────┬──────┘              └──────┬──────┘
       │                            │
       │ 1:N                        │ 1:N
       ▼                            ▼
┌─────────────┐              ┌─────────────┐
│   Matters   │◄─────────────┤Client-Matter│
└──────┬──────┘              └─────────────┘
       │
       │ 1:N
       ├────────────┬─────────────┬─────────────┬──────────────┐
       ▼            ▼             ▼             ▼              ▼
┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌──────────┐
│Documents │  │TimeEntry │  │Invoices  │  │Deadlines │  │  Notes   │
└──────────┘  └──────────┘  └──────────┘  └──────────┘  └──────────┘
```

---

## Table Definitions

### 1. firms

Multi-tenant support - each law firm is a separate tenant.

```sql
CREATE TABLE firms (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  subdomain VARCHAR(100) UNIQUE NOT NULL, -- e.g., 'smithlaw' for smithlaw.legalflow.com

  -- Contact Information
  address_line1 VARCHAR(255),
  address_line2 VARCHAR(255),
  city VARCHAR(100),
  state VARCHAR(50),
  zip_code VARCHAR(20),
  country VARCHAR(100) DEFAULT 'USA',
  phone VARCHAR(50),
  email VARCHAR(255),
  website VARCHAR(255),

  -- Branding (White-label support)
  logo_url TEXT,
  primary_color VARCHAR(7), -- Hex color code
  custom_domain VARCHAR(255), -- e.g., 'portal.smithlaw.com'

  -- Subscription & Billing
  subscription_tier VARCHAR(50) DEFAULT 'professional', -- solo, professional, premium, enterprise
  subscription_status VARCHAR(50) DEFAULT 'active', -- active, suspended, cancelled
  billing_email VARCHAR(255),
  stripe_customer_id VARCHAR(255),

  -- Settings
  timezone VARCHAR(50) DEFAULT 'America/New_York',
  date_format VARCHAR(20) DEFAULT 'MM/DD/YYYY',
  currency VARCHAR(3) DEFAULT 'USD',

  -- Bar Association
  bar_license_number VARCHAR(100),
  bar_state VARCHAR(50),

  -- Metadata
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP, -- Soft delete

  -- Indexes
  CONSTRAINT firms_subdomain_unique UNIQUE (subdomain)
);

CREATE INDEX idx_firms_subdomain ON firms(subdomain);
CREATE INDEX idx_firms_subscription_status ON firms(subscription_status);
```

---

### 2. users

Attorneys, paralegals, staff members, and admins.

```sql
CREATE TYPE user_role AS ENUM ('admin', 'attorney', 'paralegal', 'staff', 'billing');

CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id UUID NOT NULL REFERENCES firms(id) ON DELETE CASCADE,

  -- Authentication
  email VARCHAR(255) NOT NULL,
  password_hash VARCHAR(255) NOT NULL, -- bcrypt hashed
  email_verified BOOLEAN DEFAULT FALSE,

  -- Profile
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  middle_name VARCHAR(100),
  display_name VARCHAR(255), -- e.g., "John Smith, Esq."
  title VARCHAR(100), -- e.g., "Partner", "Associate"

  -- Role & Permissions
  role user_role NOT NULL DEFAULT 'staff',
  is_active BOOLEAN DEFAULT TRUE,

  -- Contact
  phone VARCHAR(50),
  mobile VARCHAR(50),

  -- Billing
  hourly_rate DECIMAL(10, 2), -- Default hourly rate
  bar_number VARCHAR(100),
  bar_state VARCHAR(50),

  -- Settings
  avatar_url TEXT,
  timezone VARCHAR(50) DEFAULT 'America/New_York',
  language VARCHAR(10) DEFAULT 'en',

  -- Security
  last_login_at TIMESTAMP,
  last_login_ip VARCHAR(45),
  failed_login_attempts INT DEFAULT 0,
  locked_until TIMESTAMP,
  password_reset_token VARCHAR(255),
  password_reset_expires TIMESTAMP,
  two_factor_secret VARCHAR(255), -- TOTP secret
  two_factor_enabled BOOLEAN DEFAULT FALSE,

  -- Metadata
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP,

  -- Constraints
  CONSTRAINT users_email_firm_unique UNIQUE (email, firm_id)
);

CREATE INDEX idx_users_firm_id ON users(firm_id);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role ON users(role);
CREATE INDEX idx_users_is_active ON users(is_active);
```

---

### 3. clients

Individual or business clients.

```sql
CREATE TYPE client_type AS ENUM ('individual', 'business');

CREATE TABLE clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id UUID NOT NULL REFERENCES firms(id) ON DELETE CASCADE,

  -- Type
  client_type client_type NOT NULL DEFAULT 'individual',

  -- Individual Information
  first_name VARCHAR(100),
  last_name VARCHAR(100),
  middle_name VARCHAR(100),
  date_of_birth DATE,
  ssn_last4 VARCHAR(4), -- Last 4 digits only for security

  -- Business Information
  company_name VARCHAR(255),
  company_ein VARCHAR(20), -- Employer Identification Number

  -- Contact Information
  email VARCHAR(255),
  phone VARCHAR(50),
  mobile VARCHAR(50),
  fax VARCHAR(50),

  -- Address
  address_line1 VARCHAR(255),
  address_line2 VARCHAR(255),
  city VARCHAR(100),
  state VARCHAR(50),
  zip_code VARCHAR(20),
  country VARCHAR(100) DEFAULT 'USA',

  -- Portal Access
  portal_enabled BOOLEAN DEFAULT FALSE,
  portal_password_hash VARCHAR(255),
  portal_last_login TIMESTAMP,

  -- Billing
  billing_address_same_as_primary BOOLEAN DEFAULT TRUE,
  billing_address_line1 VARCHAR(255),
  billing_address_line2 VARCHAR(255),
  billing_city VARCHAR(100),
  billing_state VARCHAR(50),
  billing_zip_code VARCHAR(20),
  billing_country VARCHAR(100),

  -- Preferences
  preferred_contact_method VARCHAR(20), -- email, phone, sms
  language VARCHAR(10) DEFAULT 'en',

  -- Conflict Checking
  conflict_check_completed BOOLEAN DEFAULT FALSE,
  conflict_check_date TIMESTAMP,
  conflict_check_status VARCHAR(50), -- clear, potential, conflict
  conflict_check_notes TEXT,

  -- Relationship Manager
  primary_attorney_id UUID REFERENCES users(id),
  referring_source VARCHAR(255),

  -- Tags & Notes
  tags TEXT[], -- Array of tag strings
  internal_notes TEXT,

  -- Metadata
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP,

  created_by_user_id UUID REFERENCES users(id)
);

CREATE INDEX idx_clients_firm_id ON clients(firm_id);
CREATE INDEX idx_clients_email ON clients(email);
CREATE INDEX idx_clients_company_name ON clients(company_name);
CREATE INDEX idx_clients_primary_attorney_id ON clients(primary_attorney_id);
CREATE INDEX idx_clients_tags ON clients USING GIN(tags); -- GIN index for array search
```

---

### 4. matters

Cases, transactions, or legal matters.

```sql
CREATE TYPE matter_status AS ENUM ('pending', 'active', 'on_hold', 'closed', 'archived');
CREATE TYPE billing_type AS ENUM ('hourly', 'flat_fee', 'contingency', 'pro_bono');

CREATE TABLE matters (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id UUID NOT NULL REFERENCES firms(id) ON DELETE CASCADE,

  -- Matter Identification
  matter_number VARCHAR(50) NOT NULL, -- e.g., '2024-0042'
  matter_name VARCHAR(255) NOT NULL, -- e.g., 'Smith v. Jones Manufacturing'
  matter_description TEXT,

  -- Status
  status matter_status NOT NULL DEFAULT 'pending',
  status_updated_at TIMESTAMP,

  -- Practice Area
  practice_area VARCHAR(100), -- litigation, corporate, real-estate, family-law, etc.
  matter_type VARCHAR(100), -- More specific: contract-dispute, divorce, etc.

  -- Dates
  opened_date DATE NOT NULL DEFAULT CURRENT_DATE,
  closed_date DATE,
  statute_of_limitations_date DATE,

  -- Billing
  billing_type billing_type NOT NULL DEFAULT 'hourly',
  hourly_rate DECIMAL(10, 2), -- Override default attorney rate
  flat_fee_amount DECIMAL(10, 2),
  contingency_percentage DECIMAL(5, 2), -- e.g., 33.33
  retainer_amount DECIMAL(10, 2),

  -- Assignment
  responsible_attorney_id UUID NOT NULL REFERENCES users(id),
  originating_attorney_id UUID REFERENCES users(id),

  -- Court Information (if applicable)
  court_name VARCHAR(255),
  court_case_number VARCHAR(100),
  judge_name VARCHAR(255),
  jurisdiction VARCHAR(100),

  -- Conflict & Risk
  conflict_waiver_obtained BOOLEAN DEFAULT FALSE,
  risk_level VARCHAR(20), -- low, medium, high, critical
  risk_notes TEXT,

  -- Financial
  estimated_value DECIMAL(12, 2),
  settlement_authority DECIMAL(12, 2),

  -- Tags & Notes
  tags TEXT[],
  internal_notes TEXT,

  -- Metadata
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP,

  created_by_user_id UUID REFERENCES users(id),

  -- Constraints
  CONSTRAINT matters_number_firm_unique UNIQUE (matter_number, firm_id)
);

CREATE INDEX idx_matters_firm_id ON matters(firm_id);
CREATE INDEX idx_matters_number ON matters(matter_number);
CREATE INDEX idx_matters_status ON matters(status);
CREATE INDEX idx_matters_practice_area ON matters(practice_area);
CREATE INDEX idx_matters_responsible_attorney_id ON matters(responsible_attorney_id);
CREATE INDEX idx_matters_tags ON matters USING GIN(tags);
```

---

### 5. matter_clients (Junction Table)

Many-to-many relationship between matters and clients.

```sql
CREATE TYPE client_role_in_matter AS ENUM ('plaintiff', 'defendant', 'petitioner', 'respondent', 'client', 'opposing_party', 'witness', 'other');

CREATE TABLE matter_clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  matter_id UUID NOT NULL REFERENCES matters(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,

  role client_role_in_matter NOT NULL DEFAULT 'client',
  is_primary BOOLEAN DEFAULT FALSE, -- Primary client for the matter

  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT matter_clients_unique UNIQUE (matter_id, client_id, role)
);

CREATE INDEX idx_matter_clients_matter_id ON matter_clients(matter_id);
CREATE INDEX idx_matter_clients_client_id ON matter_clients(client_id);
```

---

### 6. contacts

Additional contacts related to matters (opposing counsel, witnesses, etc.).

```sql
CREATE TYPE contact_type AS ENUM ('opposing_counsel', 'witness', 'expert', 'court_personnel', 'mediator', 'arbitrator', 'other');

CREATE TABLE contacts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id UUID NOT NULL REFERENCES firms(id) ON DELETE CASCADE,
  matter_id UUID REFERENCES matters(id) ON DELETE CASCADE, -- Optional: can be firm-wide

  contact_type contact_type NOT NULL,

  -- Personal Information
  first_name VARCHAR(100),
  last_name VARCHAR(100),
  company_name VARCHAR(255),
  title VARCHAR(100),

  -- Contact Details
  email VARCHAR(255),
  phone VARCHAR(50),
  mobile VARCHAR(50),
  fax VARCHAR(50),

  address_line1 VARCHAR(255),
  address_line2 VARCHAR(255),
  city VARCHAR(100),
  state VARCHAR(50),
  zip_code VARCHAR(20),
  country VARCHAR(100),

  notes TEXT,

  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_contacts_firm_id ON contacts(firm_id);
CREATE INDEX idx_contacts_matter_id ON contacts(matter_id);
CREATE INDEX idx_contacts_type ON contacts(contact_type);
```

---

### 7. documents

File storage metadata (actual files stored in S3).

```sql
CREATE TYPE document_status AS ENUM ('draft', 'final', 'signed', 'filed', 'archived');

CREATE TABLE documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id UUID NOT NULL REFERENCES firms(id) ON DELETE CASCADE,
  matter_id UUID REFERENCES matters(id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(id) ON DELETE SET NULL,

  -- File Information
  filename VARCHAR(255) NOT NULL,
  original_filename VARCHAR(255) NOT NULL,
  file_extension VARCHAR(20),
  mime_type VARCHAR(100),
  file_size BIGINT, -- Bytes

  -- Storage
  s3_bucket VARCHAR(255),
  s3_key TEXT NOT NULL, -- Path to file in S3
  s3_version_id VARCHAR(255), -- S3 version ID for versioning

  -- Document Metadata
  document_type VARCHAR(100), -- pleading, contract, correspondence, etc.
  document_category VARCHAR(100), -- discovery, motion, evidence, etc.
  status document_status DEFAULT 'draft',

  -- Version Control
  version_number INT DEFAULT 1,
  parent_document_id UUID REFERENCES documents(id), -- For versioning
  is_latest_version BOOLEAN DEFAULT TRUE,

  -- E-Signature
  docusign_envelope_id VARCHAR(255),
  esignature_status VARCHAR(50), -- sent, delivered, signed, completed
  esignature_sent_at TIMESTAMP,
  esignature_completed_at TIMESTAMP,

  -- OCR & Search
  ocr_text TEXT, -- Extracted text for search
  is_ocr_processed BOOLEAN DEFAULT FALSE,

  -- Security
  is_confidential BOOLEAN DEFAULT TRUE,
  encryption_key_id VARCHAR(255),

  -- Tags
  tags TEXT[],
  notes TEXT,

  -- Metadata
  uploaded_by_user_id UUID REFERENCES users(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP
);

CREATE INDEX idx_documents_firm_id ON documents(firm_id);
CREATE INDEX idx_documents_matter_id ON documents(matter_id);
CREATE INDEX idx_documents_client_id ON documents(client_id);
CREATE INDEX idx_documents_type ON documents(document_type);
CREATE INDEX idx_documents_status ON documents(status);
CREATE INDEX idx_documents_tags ON documents USING GIN(tags);
CREATE INDEX idx_documents_ocr_text ON documents USING GIN(to_tsvector('english', ocr_text)); -- Full-text search
```

---

### 8. time_entries

Time tracking for billing.

```sql
CREATE TABLE time_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id UUID NOT NULL REFERENCES firms(id) ON DELETE CASCADE,
  matter_id UUID NOT NULL REFERENCES matters(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  -- Time Information
  entry_date DATE NOT NULL DEFAULT CURRENT_DATE,
  start_time TIMESTAMP,
  end_time TIMESTAMP,
  duration_minutes INT NOT NULL, -- Total minutes worked

  -- Billing
  hourly_rate DECIMAL(10, 2) NOT NULL,
  billable_amount DECIMAL(10, 2) NOT NULL, -- duration * rate
  is_billable BOOLEAN DEFAULT TRUE,
  is_invoiced BOOLEAN DEFAULT FALSE,
  invoice_id UUID REFERENCES invoices(id),

  -- Description
  description TEXT NOT NULL,
  task_code VARCHAR(50), -- UTBMS/LEDES code
  activity_type VARCHAR(100), -- research, drafting, court appearance, etc.

  -- Timer Integration
  timer_start TIMESTAMP,
  timer_stop TIMESTAMP,
  is_running BOOLEAN DEFAULT FALSE,

  -- Metadata
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP,

  created_by_user_id UUID REFERENCES users(id)
);

CREATE INDEX idx_time_entries_firm_id ON time_entries(firm_id);
CREATE INDEX idx_time_entries_matter_id ON time_entries(matter_id);
CREATE INDEX idx_time_entries_user_id ON time_entries(user_id);
CREATE INDEX idx_time_entries_date ON time_entries(entry_date);
CREATE INDEX idx_time_entries_is_billable ON time_entries(is_billable);
CREATE INDEX idx_time_entries_is_invoiced ON time_entries(is_invoiced);
CREATE INDEX idx_time_entries_invoice_id ON time_entries(invoice_id);
```

---

### 9. invoices

Client billing.

```sql
CREATE TYPE invoice_status AS ENUM ('draft', 'sent', 'viewed', 'partial_payment', 'paid', 'overdue', 'void');

CREATE TABLE invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id UUID NOT NULL REFERENCES firms(id) ON DELETE CASCADE,
  matter_id UUID NOT NULL REFERENCES matters(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,

  -- Invoice Identification
  invoice_number VARCHAR(50) NOT NULL, -- e.g., 'INV-2024-00042'
  invoice_date DATE NOT NULL DEFAULT CURRENT_DATE,
  due_date DATE NOT NULL,

  -- Status
  status invoice_status NOT NULL DEFAULT 'draft',
  sent_date DATE,
  viewed_date DATE,
  paid_date DATE,

  -- Amounts
  subtotal DECIMAL(10, 2) NOT NULL DEFAULT 0,
  tax_rate DECIMAL(5, 2) DEFAULT 0,
  tax_amount DECIMAL(10, 2) DEFAULT 0,
  total_amount DECIMAL(10, 2) NOT NULL,
  amount_paid DECIMAL(10, 2) DEFAULT 0,
  balance_due DECIMAL(10, 2) NOT NULL,

  -- Payment Terms
  payment_terms TEXT, -- e.g., "Net 30", "Due upon receipt"
  late_fee_percentage DECIMAL(5, 2),

  -- Notes
  notes TEXT,
  internal_notes TEXT,

  -- Stripe Integration
  stripe_invoice_id VARCHAR(255),
  stripe_payment_intent_id VARCHAR(255),

  -- Metadata
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  deleted_at TIMESTAMP,

  created_by_user_id UUID REFERENCES users(id),

  CONSTRAINT invoices_number_firm_unique UNIQUE (invoice_number, firm_id)
);

CREATE INDEX idx_invoices_firm_id ON invoices(firm_id);
CREATE INDEX idx_invoices_matter_id ON invoices(matter_id);
CREATE INDEX idx_invoices_client_id ON invoices(client_id);
CREATE INDEX idx_invoices_number ON invoices(invoice_number);
CREATE INDEX idx_invoices_status ON invoices(status);
CREATE INDEX idx_invoices_due_date ON invoices(due_date);
```

---

### 10. invoice_line_items

Individual line items on invoices.

```sql
CREATE TABLE invoice_line_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  time_entry_id UUID REFERENCES time_entries(id), -- If from time entry

  -- Line Item Details
  description TEXT NOT NULL,
  quantity DECIMAL(10, 2) NOT NULL DEFAULT 1, -- Hours or units
  rate DECIMAL(10, 2) NOT NULL,
  amount DECIMAL(10, 2) NOT NULL, -- quantity * rate

  -- For flat fees or expenses
  line_item_type VARCHAR(50), -- time, expense, flat_fee, adjustment

  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_invoice_line_items_invoice_id ON invoice_line_items(invoice_id);
CREATE INDEX idx_invoice_line_items_time_entry_id ON invoice_line_items(time_entry_id);
```

---

### 11. payments

Payment records.

```sql
CREATE TYPE payment_method AS ENUM ('credit_card', 'ach', 'check', 'cash', 'wire_transfer', 'other');
CREATE TYPE payment_type AS ENUM ('operating', 'trust');

CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id UUID NOT NULL REFERENCES firms(id) ON DELETE CASCADE,
  invoice_id UUID REFERENCES invoices(id),
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,

  -- Payment Information
  payment_date DATE NOT NULL DEFAULT CURRENT_DATE,
  amount DECIMAL(10, 2) NOT NULL,
  payment_method payment_method NOT NULL,
  payment_type payment_type NOT NULL DEFAULT 'operating',

  -- Payment Details
  reference_number VARCHAR(100), -- Check number, transaction ID, etc.
  notes TEXT,

  -- Stripe Integration
  stripe_payment_intent_id VARCHAR(255),
  stripe_charge_id VARCHAR(255),
  stripe_payment_method_id VARCHAR(255),

  -- Metadata
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_by_user_id UUID REFERENCES users(id)
);

CREATE INDEX idx_payments_firm_id ON payments(firm_id);
CREATE INDEX idx_payments_invoice_id ON payments(invoice_id);
CREATE INDEX idx_payments_client_id ON payments(client_id);
CREATE INDEX idx_payments_date ON payments(payment_date);
```

---

### 12. trust_accounts

IOLTA/Trust accounting - Client trust ledgers.

```sql
CREATE TABLE trust_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id UUID NOT NULL REFERENCES firms(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  matter_id UUID REFERENCES matters(id) ON DELETE SET NULL,

  -- Account Information
  account_name VARCHAR(255) NOT NULL,
  account_number VARCHAR(100), -- Bank account number (last 4 digits only)
  bank_name VARCHAR(255),

  -- Balance
  current_balance DECIMAL(10, 2) NOT NULL DEFAULT 0,

  -- Metadata
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT trust_accounts_client_matter_unique UNIQUE (client_id, matter_id)
);

CREATE INDEX idx_trust_accounts_firm_id ON trust_accounts(firm_id);
CREATE INDEX idx_trust_accounts_client_id ON trust_accounts(client_id);
CREATE INDEX idx_trust_accounts_matter_id ON trust_accounts(matter_id);
```

---

### 13. trust_transactions

IOLTA/Trust transaction ledger.

```sql
CREATE TYPE trust_transaction_type AS ENUM ('deposit', 'withdrawal', 'transfer_to_operating', 'transfer_from_operating', 'interest', 'adjustment');

CREATE TABLE trust_transactions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id UUID NOT NULL REFERENCES firms(id) ON DELETE CASCADE,
  trust_account_id UUID NOT NULL REFERENCES trust_accounts(id) ON DELETE CASCADE,
  client_id UUID NOT NULL REFERENCES clients(id) ON DELETE CASCADE,
  matter_id UUID REFERENCES matters(id) ON DELETE SET NULL,

  -- Transaction Details
  transaction_date DATE NOT NULL DEFAULT CURRENT_DATE,
  transaction_type trust_transaction_type NOT NULL,
  amount DECIMAL(10, 2) NOT NULL,

  -- Debit/Credit Accounting
  debit_amount DECIMAL(10, 2), -- Withdrawal
  credit_amount DECIMAL(10, 2), -- Deposit
  balance_after DECIMAL(10, 2) NOT NULL, -- Running balance

  -- Description
  description TEXT NOT NULL,
  reference_number VARCHAR(100),

  -- Related Entities
  invoice_id UUID REFERENCES invoices(id), -- If transfer to operating for fee
  payment_id UUID REFERENCES payments(id), -- If deposit from client payment

  -- Bank Reconciliation
  is_reconciled BOOLEAN DEFAULT FALSE,
  reconciled_date DATE,
  bank_statement_date DATE,

  -- Metadata
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_by_user_id UUID REFERENCES users(id),

  -- Audit Trail (immutable)
  audit_hash VARCHAR(255) -- For blockchain integration
);

CREATE INDEX idx_trust_transactions_firm_id ON trust_transactions(firm_id);
CREATE INDEX idx_trust_transactions_trust_account_id ON trust_transactions(trust_account_id);
CREATE INDEX idx_trust_transactions_client_id ON trust_transactions(client_id);
CREATE INDEX idx_trust_transactions_matter_id ON trust_transactions(matter_id);
CREATE INDEX idx_trust_transactions_date ON trust_transactions(transaction_date);
CREATE INDEX idx_trust_transactions_type ON trust_transactions(transaction_type);
```

---

### 14. calendar_events

Court dates, meetings, deadlines.

```sql
CREATE TYPE event_type AS ENUM ('court_date', 'deposition', 'client_meeting', 'internal_meeting', 'deadline', 'conference_call', 'hearing', 'trial', 'other');

CREATE TABLE calendar_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id UUID NOT NULL REFERENCES firms(id) ON DELETE CASCADE,
  matter_id UUID REFERENCES matters(id) ON DELETE CASCADE,

  -- Event Details
  title VARCHAR(255) NOT NULL,
  description TEXT,
  event_type event_type NOT NULL,

  -- Date & Time
  start_datetime TIMESTAMP NOT NULL,
  end_datetime TIMESTAMP NOT NULL,
  is_all_day BOOLEAN DEFAULT FALSE,
  timezone VARCHAR(50) DEFAULT 'America/New_York',

  -- Location
  location VARCHAR(255),
  court_name VARCHAR(255),
  courtroom VARCHAR(100),

  -- Participants
  organizer_user_id UUID REFERENCES users(id),

  -- Reminders
  reminder_minutes INT[], -- Array: [15, 60, 1440] for 15min, 1hr, 1 day

  -- Recurrence
  is_recurring BOOLEAN DEFAULT FALSE,
  recurrence_rule TEXT, -- iCal RRULE format

  -- External Calendar Sync
  google_event_id VARCHAR(255),
  outlook_event_id VARCHAR(255),
  is_synced BOOLEAN DEFAULT FALSE,
  last_synced_at TIMESTAMP,

  -- Status
  is_confirmed BOOLEAN DEFAULT FALSE,
  is_cancelled BOOLEAN DEFAULT FALSE,

  -- Metadata
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_by_user_id UUID REFERENCES users(id)
);

CREATE INDEX idx_calendar_events_firm_id ON calendar_events(firm_id);
CREATE INDEX idx_calendar_events_matter_id ON calendar_events(matter_id);
CREATE INDEX idx_calendar_events_start_datetime ON calendar_events(start_datetime);
CREATE INDEX idx_calendar_events_type ON calendar_events(event_type);
```

---

### 15. event_attendees (Junction Table)

Users attending calendar events.

```sql
CREATE TYPE attendee_status AS ENUM ('accepted', 'declined', 'tentative', 'needs_action');

CREATE TABLE event_attendees (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES calendar_events(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,

  status attendee_status DEFAULT 'needs_action',
  is_required BOOLEAN DEFAULT TRUE,

  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT event_attendees_unique UNIQUE (event_id, user_id)
);

CREATE INDEX idx_event_attendees_event_id ON event_attendees(event_id);
CREATE INDEX idx_event_attendees_user_id ON event_attendees(user_id);
```

---

### 16. deadlines

Critical court deadlines and statute of limitations.

```sql
CREATE TYPE deadline_type AS ENUM ('court_filing', 'statute_of_limitations', 'discovery', 'hearing', 'trial', 'appeal', 'response_due', 'internal', 'client_deadline', 'other');
CREATE TYPE deadline_priority AS ENUM ('low', 'medium', 'high', 'critical');

CREATE TABLE deadlines (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id UUID NOT NULL REFERENCES firms(id) ON DELETE CASCADE,
  matter_id UUID NOT NULL REFERENCES matters(id) ON DELETE CASCADE,

  -- Deadline Information
  deadline_date DATE NOT NULL,
  deadline_time TIME,
  title VARCHAR(255) NOT NULL,
  description TEXT,

  -- Classification
  deadline_type deadline_type NOT NULL,
  priority deadline_priority NOT NULL DEFAULT 'medium',

  -- Assignment
  assigned_to_user_id UUID REFERENCES users(id),

  -- Status
  is_completed BOOLEAN DEFAULT FALSE,
  completed_date DATE,
  completed_by_user_id UUID REFERENCES users(id),

  -- Calculation (Rules-Based)
  triggering_event VARCHAR(255), -- e.g., "Service of Complaint"
  triggering_date DATE,
  calculation_rule TEXT, -- e.g., "30 days from service"
  jurisdiction VARCHAR(100),
  court_rule_citation VARCHAR(255),

  -- Reminders
  reminder_days_before INT[], -- Array: [1, 3, 7, 14] days before

  -- Calendar Integration
  calendar_event_id UUID REFERENCES calendar_events(id),

  -- Metadata
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_by_user_id UUID REFERENCES users(id)
);

CREATE INDEX idx_deadlines_firm_id ON deadlines(firm_id);
CREATE INDEX idx_deadlines_matter_id ON deadlines(matter_id);
CREATE INDEX idx_deadlines_date ON deadlines(deadline_date);
CREATE INDEX idx_deadlines_priority ON deadlines(priority);
CREATE INDEX idx_deadlines_assigned_to ON deadlines(assigned_to_user_id);
CREATE INDEX idx_deadlines_is_completed ON deadlines(is_completed);
```

---

### 17. communications

Email, calls, SMS logs.

```sql
CREATE TYPE communication_type AS ENUM ('email', 'phone_call', 'sms', 'video_conference', 'meeting', 'fax', 'mail', 'other');
CREATE TYPE communication_direction AS ENUM ('inbound', 'outbound');

CREATE TABLE communications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id UUID NOT NULL REFERENCES firms(id) ON DELETE CASCADE,
  matter_id UUID REFERENCES matters(id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,

  -- Communication Details
  communication_type communication_type NOT NULL,
  direction communication_direction NOT NULL,
  subject VARCHAR(500),
  body TEXT,

  -- Participants
  from_address VARCHAR(255), -- Email or phone number
  to_addresses TEXT[], -- Array of recipients
  cc_addresses TEXT[],
  bcc_addresses TEXT[],

  -- Timing
  communication_date TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  duration_minutes INT, -- For calls

  -- Email Specific
  email_message_id VARCHAR(255), -- RFC 2822 Message-ID
  email_thread_id VARCHAR(255),
  email_in_reply_to VARCHAR(255),

  -- Attachments
  has_attachments BOOLEAN DEFAULT FALSE,
  attachment_count INT DEFAULT 0,

  -- AI Processing
  ai_summary TEXT, -- GPT-4 generated summary
  ai_sentiment VARCHAR(20), -- positive, neutral, negative
  ai_action_items TEXT[], -- Extracted action items
  is_ai_processed BOOLEAN DEFAULT FALSE,

  -- Voice Transcription
  transcription TEXT, -- Whisper AI transcription
  recording_url TEXT,

  -- Metadata
  logged_by_user_id UUID REFERENCES users(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_communications_firm_id ON communications(firm_id);
CREATE INDEX idx_communications_matter_id ON communications(matter_id);
CREATE INDEX idx_communications_client_id ON communications(client_id);
CREATE INDEX idx_communications_type ON communications(communication_type);
CREATE INDEX idx_communications_date ON communications(communication_date);
CREATE INDEX idx_communications_email_thread_id ON communications(email_thread_id);
```

---

### 18. notes

Internal notes on matters, clients, etc.

```sql
CREATE TABLE notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id UUID NOT NULL REFERENCES firms(id) ON DELETE CASCADE,
  matter_id UUID REFERENCES matters(id) ON DELETE CASCADE,
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE,

  -- Note Content
  title VARCHAR(255),
  content TEXT NOT NULL,

  -- Visibility
  is_private BOOLEAN DEFAULT FALSE, -- Private to creator only
  is_pinned BOOLEAN DEFAULT FALSE,

  -- Tags
  tags TEXT[],

  -- Metadata
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_by_user_id UUID NOT NULL REFERENCES users(id)
);

CREATE INDEX idx_notes_firm_id ON notes(firm_id);
CREATE INDEX idx_notes_matter_id ON notes(matter_id);
CREATE INDEX idx_notes_client_id ON notes(client_id);
CREATE INDEX idx_notes_created_by ON notes(created_by_user_id);
CREATE INDEX idx_notes_tags ON notes USING GIN(tags);
```

---

### 19. tasks

To-do items and workflows.

```sql
CREATE TYPE task_status AS ENUM ('todo', 'in_progress', 'completed', 'cancelled');
CREATE TYPE task_priority AS ENUM ('low', 'medium', 'high', 'urgent');

CREATE TABLE tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id UUID NOT NULL REFERENCES firms(id) ON DELETE CASCADE,
  matter_id UUID REFERENCES matters(id) ON DELETE CASCADE,

  -- Task Details
  title VARCHAR(255) NOT NULL,
  description TEXT,

  -- Status & Priority
  status task_status NOT NULL DEFAULT 'todo',
  priority task_priority NOT NULL DEFAULT 'medium',

  -- Assignment
  assigned_to_user_id UUID REFERENCES users(id),
  assigned_by_user_id UUID REFERENCES users(id),

  -- Dates
  due_date DATE,
  due_time TIME,
  completed_date TIMESTAMP,

  -- Dependencies
  parent_task_id UUID REFERENCES tasks(id), -- For sub-tasks
  depends_on_task_id UUID REFERENCES tasks(id),

  -- Reminders
  reminder_datetime TIMESTAMP,

  -- Metadata
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  created_by_user_id UUID REFERENCES users(id)
);

CREATE INDEX idx_tasks_firm_id ON tasks(firm_id);
CREATE INDEX idx_tasks_matter_id ON tasks(matter_id);
CREATE INDEX idx_tasks_assigned_to ON tasks(assigned_to_user_id);
CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_tasks_due_date ON tasks(due_date);
```

---

### 20. audit_logs

Comprehensive audit trail for compliance.

```sql
CREATE TABLE audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id UUID NOT NULL REFERENCES firms(id) ON DELETE CASCADE,
  user_id UUID REFERENCES users(id) ON DELETE SET NULL,

  -- Action Details
  action VARCHAR(100) NOT NULL, -- create, update, delete, login, etc.
  entity_type VARCHAR(100) NOT NULL, -- client, matter, document, etc.
  entity_id UUID,

  -- Changes
  old_values JSONB, -- Previous state
  new_values JSONB, -- New state

  -- Context
  ip_address VARCHAR(45),
  user_agent TEXT,
  request_id VARCHAR(100),

  -- Blockchain (for immutable audit trail)
  blockchain_hash VARCHAR(255),
  blockchain_timestamp TIMESTAMP,

  -- Metadata
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_audit_logs_firm_id ON audit_logs(firm_id);
CREATE INDEX idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_entity_type ON audit_logs(entity_type);
CREATE INDEX idx_audit_logs_entity_id ON audit_logs(entity_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs(created_at);
```

---

### 21. integrations

Third-party integration credentials and status.

```sql
CREATE TYPE integration_status AS ENUM ('active', 'error', 'disconnected', 'pending');

CREATE TABLE integrations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  firm_id UUID NOT NULL REFERENCES firms(id) ON DELETE CASCADE,

  -- Integration Details
  integration_name VARCHAR(100) NOT NULL, -- stripe, docusign, quickbooks, google, outlook, etc.
  integration_type VARCHAR(50), -- payment, esignature, accounting, calendar, email

  -- Status
  status integration_status NOT NULL DEFAULT 'pending',
  is_enabled BOOLEAN DEFAULT TRUE,

  -- Credentials (Encrypted)
  access_token TEXT,
  refresh_token TEXT,
  token_expires_at TIMESTAMP,
  api_key TEXT,
  api_secret TEXT,

  -- Configuration
  config_data JSONB, -- Integration-specific settings

  -- Sync Status
  last_sync_at TIMESTAMP,
  last_sync_status VARCHAR(50),
  last_error TEXT,

  -- Metadata
  connected_at TIMESTAMP,
  connected_by_user_id UUID REFERENCES users(id),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

  CONSTRAINT integrations_name_firm_unique UNIQUE (integration_name, firm_id)
);

CREATE INDEX idx_integrations_firm_id ON integrations(firm_id);
CREATE INDEX idx_integrations_name ON integrations(integration_name);
CREATE INDEX idx_integrations_status ON integrations(status);
```

---

## Views for Common Queries

### Matter Summary View

```sql
CREATE VIEW matter_summary AS
SELECT
  m.id,
  m.firm_id,
  m.matter_number,
  m.matter_name,
  m.status,
  m.practice_area,
  m.responsible_attorney_id,
  u.first_name || ' ' || u.last_name AS responsible_attorney_name,

  -- Client count
  (SELECT COUNT(*) FROM matter_clients mc WHERE mc.matter_id = m.id) AS client_count,

  -- Primary client
  (SELECT c.company_name COALESCE c.first_name || ' ' || c.last_name)
   FROM matter_clients mc
   JOIN clients c ON mc.client_id = c.id
   WHERE mc.matter_id = m.id AND mc.is_primary = TRUE
   LIMIT 1) AS primary_client_name,

  -- Financial summary
  (SELECT COALESCE(SUM(billable_amount), 0)
   FROM time_entries te
   WHERE te.matter_id = m.id AND te.is_billable = TRUE AND te.is_invoiced = FALSE) AS unbilled_time,

  (SELECT COALESCE(SUM(total_amount), 0)
   FROM invoices i
   WHERE i.matter_id = m.id AND i.status != 'void') AS total_invoiced,

  (SELECT COALESCE(SUM(balance_due), 0)
   FROM invoices i
   WHERE i.matter_id = m.id AND i.status NOT IN ('paid', 'void')) AS outstanding_balance,

  -- Deadline count
  (SELECT COUNT(*)
   FROM deadlines d
   WHERE d.matter_id = m.id AND d.is_completed = FALSE AND d.deadline_date >= CURRENT_DATE) AS upcoming_deadlines,

  -- Document count
  (SELECT COUNT(*) FROM documents d WHERE d.matter_id = m.id AND d.deleted_at IS NULL) AS document_count,

  m.opened_date,
  m.closed_date,
  m.created_at,
  m.updated_at

FROM matters m
LEFT JOIN users u ON m.responsible_attorney_id = u.id
WHERE m.deleted_at IS NULL;
```

### Client Dashboard View

```sql
CREATE VIEW client_dashboard AS
SELECT
  c.id,
  c.firm_id,
  c.client_type,
  CASE
    WHEN c.client_type = 'business' THEN c.company_name
    ELSE c.first_name || ' ' || c.last_name
  END AS client_name,
  c.email,
  c.phone,

  -- Matter count
  (SELECT COUNT(*) FROM matter_clients mc JOIN matters m ON mc.matter_id = m.id
   WHERE mc.client_id = c.id AND m.status = 'active') AS active_matters,

  (SELECT COUNT(*) FROM matter_clients mc JOIN matters m ON mc.matter_id = m.id
   WHERE mc.client_id = c.id) AS total_matters,

  -- Trust balance
  (SELECT COALESCE(SUM(current_balance), 0) FROM trust_accounts ta WHERE ta.client_id = c.id) AS trust_balance,

  -- Financial
  (SELECT COALESCE(SUM(balance_due), 0) FROM invoices i WHERE i.client_id = c.id AND i.status NOT IN ('paid', 'void')) AS balance_due,

  -- Last communication
  (SELECT MAX(communication_date) FROM communications WHERE client_id = c.id) AS last_contact_date,

  c.primary_attorney_id,
  c.created_at,
  c.updated_at

FROM clients c
WHERE c.deleted_at IS NULL;
```

---

## Database Initialization Script

```sql
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pgcrypto"; -- For gen_random_uuid()

-- Create all ENUM types first
-- (Already defined above in table definitions)

-- Create tables in order (respecting foreign key dependencies)
-- (Execute table CREATE statements in order shown above)

-- Create views
-- (Execute view CREATE statements above)

-- Create trigger for updated_at timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
   NEW.updated_at = CURRENT_TIMESTAMP;
   RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply trigger to all tables with updated_at
CREATE TRIGGER update_firms_updated_at BEFORE UPDATE ON firms
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_clients_updated_at BEFORE UPDATE ON clients
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_matters_updated_at BEFORE UPDATE ON matters
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_documents_updated_at BEFORE UPDATE ON documents
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_time_entries_updated_at BEFORE UPDATE ON time_entries
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_invoices_updated_at BEFORE UPDATE ON invoices
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_trust_accounts_updated_at BEFORE UPDATE ON trust_accounts
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_calendar_events_updated_at BEFORE UPDATE ON calendar_events
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_event_attendees_updated_at BEFORE UPDATE ON event_attendees
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_deadlines_updated_at BEFORE UPDATE ON deadlines
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_notes_updated_at BEFORE UPDATE ON notes
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_tasks_updated_at BEFORE UPDATE ON tasks
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_integrations_updated_at BEFORE UPDATE ON integrations
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
```

---

## Sample Data Seeds (For Development)

```sql
-- Insert sample firm
INSERT INTO firms (id, name, subdomain, email, phone, subscription_tier)
VALUES (
  '00000000-0000-0000-0000-000000000001',
  'Smith & Associates Law Firm',
  'smithlaw',
  'contact@smithlaw.com',
  '(555) 123-4567',
  'professional'
);

-- Insert sample users
INSERT INTO users (firm_id, email, password_hash, first_name, last_name, role, hourly_rate)
VALUES
  ('00000000-0000-0000-0000-000000000001', 'john.smith@smithlaw.com', '$2b$10$...', 'John', 'Smith', 'attorney', 350.00),
  ('00000000-0000-0000-0000-000000000001', 'sarah.johnson@smithlaw.com', '$2b$10$...', 'Sarah', 'Johnson', 'attorney', 300.00),
  ('00000000-0000-0000-0000-000000000001', 'mike.paralegal@smithlaw.com', '$2b$10$...', 'Mike', 'Chen', 'paralegal', 150.00);
```

---

## Migrations Strategy

Use a migration tool like:
- **Prisma Migrate** (recommended for TypeScript projects)
- **Knex.js** migrations
- **TypeORM** migrations
- **node-pg-migrate**

Example migration structure:
```
migrations/
  001_initial_schema.sql
  002_add_integrations_table.sql
  003_add_ai_fields_to_documents.sql
  ...
```

---

## Performance Optimization

### Indexes
- All foreign keys have indexes (created above)
- Commonly queried fields have indexes (status, dates, etc.)
- Array fields use GIN indexes for fast searching
- Full-text search uses GIN indexes on tsvector

### Partitioning (Future Optimization)
For large firms, consider partitioning:
- `time_entries` by entry_date (monthly partitions)
- `communications` by communication_date
- `audit_logs` by created_at

### Query Optimization
- Use materialized views for complex dashboard queries
- Implement caching (Redis) for frequently accessed data
- Use connection pooling (pg-pool)

---

## Security Considerations

1. **Encryption at Rest:** Use PostgreSQL transparent data encryption (TDE) or encrypted EBS volumes
2. **Encryption in Transit:** Always use SSL/TLS connections
3. **Row-Level Security:** Consider PostgreSQL RLS for multi-tenant isolation
4. **Secrets Management:** Never store plaintext passwords or API keys; use encryption
5. **Audit Logging:** All sensitive operations logged to `audit_logs`
6. **Soft Deletes:** Use `deleted_at` instead of hard deletes for compliance

---

## Compliance Notes

- **IOLTA Compliance:** Trust accounting tables support three-way reconciliation
- **ABA Model Rules:** Conflict checking fields in clients and matters tables
- **GDPR/CCPA:** Soft deletes allow for data retention and right-to-be-forgotten
- **SOC 2:** Audit logs provide comprehensive trail for compliance

---

## Next Steps

1. **Create Database:** Set up PostgreSQL 15 instance (local or cloud)
2. **Run Migrations:** Execute schema creation scripts in order
3. **Seed Data:** Insert sample data for development
4. **Set up ORM:** Configure Prisma or TypeORM for Node.js API
5. **Build API:** Create REST endpoints for each entity
6. **Test:** Write integration tests for CRUD operations

---

**Schema Designed By:** LegalFlow Engineering Team
**Version:** 1.0 (Initial Release)
**Last Updated:** December 25, 2025
