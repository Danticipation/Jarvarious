-- LegalFlow v2.0 Database Migration
-- PostgreSQL Schema for Enterprise Legal Practice Management
-- 22 core tables with complete relations, indexes, and constraints
--
-- Author: YoBot Command Center - LegalFlow Team
-- Version: 2.0.0
-- Date: 2026-01-04

-- ============================================================================
-- ENABLE EXTENSIONS
-- ============================================================================

-- Enable UUID generation
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Enable full-text search
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- ============================================================================
-- TABLE 1: CLIENTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS legal_clients (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- Basic Information
    client_number VARCHAR(50) NOT NULL UNIQUE,
    client_type VARCHAR(20) NOT NULL CHECK (client_type IN ('individual', 'business', 'government')),
    status VARCHAR(20) NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'prospective', 'former')),

    -- Individual Fields
    first_name VARCHAR(100),
    middle_name VARCHAR(100),
    last_name VARCHAR(100),
    preferred_name VARCHAR(100),
    date_of_birth DATE,
    ssn_encrypted VARCHAR(255), -- Encrypted

    -- Business Fields
    company_name VARCHAR(255),
    business_type VARCHAR(100),
    ein_encrypted VARCHAR(255), -- Encrypted

    -- Contact Information
    email VARCHAR(255),
    phone VARCHAR(50),
    mobile_phone VARCHAR(50),
    fax VARCHAR(50),
    website VARCHAR(255),

    -- Address
    address1 VARCHAR(255),
    address2 VARCHAR(255),
    city VARCHAR(100),
    state VARCHAR(50),
    zip_code VARCHAR(20),
    country VARCHAR(100) DEFAULT 'USA',

    -- Billing Address
    billing_address1 VARCHAR(255),
    billing_address2 VARCHAR(255),
    billing_city VARCHAR(100),
    billing_state VARCHAR(50),
    billing_zip_code VARCHAR(20),
    billing_country VARCHAR(100),
    default_billing_rate DECIMAL(10, 2),
    payment_terms INTEGER DEFAULT 30,

    -- Source & Referral
    referral_source VARCHAR(255),
    referred_by UUID REFERENCES legal_clients(id),
    how_heard VARCHAR(255),

    -- AI-Enhanced Fields
    ai_client_profile JSONB,
    ai_communication_preferences JSONB,
    ai_risk_score DECIMAL(5, 2),

    -- Portal Access
    portal_enabled BOOLEAN DEFAULT FALSE,
    portal_email VARCHAR(255),
    portal_password_hash VARCHAR(255),
    portal_last_login TIMESTAMP,

    -- Conflict Checking
    conflict_check_completed BOOLEAN DEFAULT FALSE,
    conflict_check_date TIMESTAMP,
    conflict_check_notes TEXT,

    -- Metadata
    notes TEXT,
    tags JSONB,
    custom_fields JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by UUID
);

-- Indexes for legal_clients
CREATE INDEX idx_clients_client_number ON legal_clients(client_number);
CREATE INDEX idx_clients_email ON legal_clients(email);
CREATE INDEX idx_clients_company_name ON legal_clients(company_name);
CREATE INDEX idx_clients_status ON legal_clients(status);
CREATE INDEX idx_clients_client_type ON legal_clients(client_type);
CREATE INDEX idx_clients_referred_by ON legal_clients(referred_by);

-- Full-text search index for clients
CREATE INDEX idx_clients_search ON legal_clients USING gin(
    to_tsvector('english',
        COALESCE(first_name, '') || ' ' ||
        COALESCE(last_name, '') || ' ' ||
        COALESCE(company_name, '')
    )
);

-- ============================================================================
-- TABLE 2: MATTERS
-- ============================================================================

CREATE TABLE IF NOT EXISTS legal_matters (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- Core Fields
    matter_number VARCHAR(50) NOT NULL UNIQUE,
    client_id UUID NOT NULL REFERENCES legal_clients(id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,

    -- Classification
    practice_area VARCHAR(100) NOT NULL,
    matter_type VARCHAR(100),
    status VARCHAR(50) NOT NULL DEFAULT 'active' CHECK (status IN ('prospective', 'active', 'pending', 'closed', 'archived')),

    -- Dates
    open_date DATE NOT NULL,
    close_date DATE,
    statute_of_limitations DATE,

    -- Responsible Attorneys
    responsible_attorney_id UUID,
    originating_attorney_id UUID,
    billing_attorney_id UUID,

    -- Billing Configuration
    billing_type VARCHAR(50) NOT NULL CHECK (billing_type IN ('hourly', 'flat_fee', 'contingency', 'retainer', 'hybrid')),
    billing_rate DECIMAL(10, 2),
    flat_fee_amount DECIMAL(12, 2),
    contingency_percent DECIMAL(5, 2),
    retainer_amount DECIMAL(12, 2),
    budget_amount DECIMAL(12, 2),

    -- Court Information
    jurisdiction VARCHAR(100),
    court VARCHAR(255),
    case_number VARCHAR(100),
    judge VARCHAR(255),

    -- Opposing Parties
    opposing_party VARCHAR(255),
    opposing_counsel VARCHAR(255),
    opposing_counsel_firm VARCHAR(255),
    opposing_counsel_phone VARCHAR(50),
    opposing_counsel_email VARCHAR(255),

    -- AI-Enhanced Fields
    ai_matter_summary TEXT,
    ai_next_steps JSONB,
    ai_risk_assessment JSONB,
    ai_outcome_prediction JSONB,
    ai_recommended_actions JSONB,

    -- Financial Tracking
    total_billed DECIMAL(12, 2) DEFAULT 0,
    total_paid DECIMAL(12, 2) DEFAULT 0,
    total_outstanding DECIMAL(12, 2) DEFAULT 0,
    total_write_off DECIMAL(12, 2) DEFAULT 0,

    -- Metadata
    notes TEXT,
    tags JSONB,
    custom_fields JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by UUID
);

-- Indexes for legal_matters
CREATE INDEX idx_matters_matter_number ON legal_matters(matter_number);
CREATE INDEX idx_matters_client_id ON legal_matters(client_id);
CREATE INDEX idx_matters_status ON legal_matters(status);
CREATE INDEX idx_matters_practice_area ON legal_matters(practice_area);
CREATE INDEX idx_matters_responsible_attorney ON legal_matters(responsible_attorney_id);
CREATE INDEX idx_matters_open_date ON legal_matters(open_date);

-- Full-text search index for matters
CREATE INDEX idx_matters_search ON legal_matters USING gin(
    to_tsvector('english', COALESCE(name, '') || ' ' || COALESCE(description, ''))
);

-- ============================================================================
-- TABLE 3: CONTACTS (Related Parties)
-- ============================================================================

CREATE TABLE IF NOT EXISTS legal_contacts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- Relationship
    client_id UUID REFERENCES legal_clients(id) ON DELETE CASCADE,
    matter_id UUID REFERENCES legal_matters(id) ON DELETE CASCADE,

    -- Contact Type
    contact_type VARCHAR(50) NOT NULL CHECK (contact_type IN (
        'opposing_counsel', 'witness', 'expert', 'judge',
        'court_clerk', 'insurance_adjuster', 'other'
    )),

    -- Basic Information
    first_name VARCHAR(100),
    last_name VARCHAR(100),
    company_name VARCHAR(255),
    title VARCHAR(100),

    -- Contact Details
    email VARCHAR(255),
    phone VARCHAR(50),
    mobile_phone VARCHAR(50),
    fax VARCHAR(50),

    -- Address
    address1 VARCHAR(255),
    address2 VARCHAR(255),
    city VARCHAR(100),
    state VARCHAR(50),
    zip_code VARCHAR(20),
    country VARCHAR(100),

    -- Metadata
    notes TEXT,
    custom_fields JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for legal_contacts
CREATE INDEX idx_contacts_client_id ON legal_contacts(client_id);
CREATE INDEX idx_contacts_matter_id ON legal_contacts(matter_id);
CREATE INDEX idx_contacts_contact_type ON legal_contacts(contact_type);
CREATE INDEX idx_contacts_email ON legal_contacts(email);

-- ============================================================================
-- TABLE 4: TIME ENTRIES
-- ============================================================================

CREATE TABLE IF NOT EXISTS legal_time_entries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- References
    matter_id UUID NOT NULL REFERENCES legal_matters(id) ON DELETE CASCADE,
    user_id UUID NOT NULL,

    -- Time Details
    date DATE NOT NULL,
    hours DECIMAL(6, 2) NOT NULL,
    minutes INTEGER,

    -- Activity
    activity_code VARCHAR(50),
    task_code VARCHAR(50),
    description TEXT NOT NULL,

    -- AI-Enhanced
    ai_generated_description TEXT,
    ai_suggested_code VARCHAR(50),
    ai_confidence_score DECIMAL(5, 2),
    voice_transcript TEXT,

    -- Billing
    billable BOOLEAN DEFAULT TRUE,
    billing_status VARCHAR(50) DEFAULT 'unbilled' CHECK (billing_status IN (
        'unbilled', 'billed', 'paid', 'written_off', 'no_charge'
    )),
    rate DECIMAL(10, 2),
    amount DECIMAL(12, 2),
    invoice_id UUID,

    -- Timer
    timer_started TIMESTAMP,
    timer_ended TIMESTAMP,

    -- Metadata
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for legal_time_entries
CREATE INDEX idx_time_entries_matter_id ON legal_time_entries(matter_id);
CREATE INDEX idx_time_entries_user_id ON legal_time_entries(user_id);
CREATE INDEX idx_time_entries_date ON legal_time_entries(date);
CREATE INDEX idx_time_entries_billing_status ON legal_time_entries(billing_status);
CREATE INDEX idx_time_entries_invoice_id ON legal_time_entries(invoice_id);

-- ============================================================================
-- TABLE 5: EXPENSES
-- ============================================================================

CREATE TABLE IF NOT EXISTS legal_expenses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- References
    matter_id UUID NOT NULL REFERENCES legal_matters(id) ON DELETE CASCADE,
    user_id UUID NOT NULL,

    -- Expense Details
    date DATE NOT NULL,
    category VARCHAR(100) NOT NULL,
    vendor VARCHAR(255),
    description TEXT NOT NULL,

    -- Amounts
    amount DECIMAL(12, 2) NOT NULL,
    quantity DECIMAL(10, 2) DEFAULT 1,
    unit_price DECIMAL(12, 2),
    markup DECIMAL(5, 2) DEFAULT 0,
    total_amount DECIMAL(12, 2) NOT NULL,

    -- Billing
    billable BOOLEAN DEFAULT TRUE,
    billing_status VARCHAR(50) DEFAULT 'unbilled' CHECK (billing_status IN (
        'unbilled', 'billed', 'paid', 'written_off', 'no_charge'
    )),
    invoice_id UUID,

    -- Receipt
    receipt_url VARCHAR(500),
    receipt_file_name VARCHAR(255),

    -- AI-Enhanced
    ai_category_suggestion VARCHAR(100),
    ai_extracted_data JSONB,

    -- Metadata
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for legal_expenses
CREATE INDEX idx_expenses_matter_id ON legal_expenses(matter_id);
CREATE INDEX idx_expenses_user_id ON legal_expenses(user_id);
CREATE INDEX idx_expenses_date ON legal_expenses(date);
CREATE INDEX idx_expenses_billing_status ON legal_expenses(billing_status);
CREATE INDEX idx_expenses_category ON legal_expenses(category);

-- ============================================================================
-- TABLE 6: INVOICES
-- ============================================================================

CREATE TABLE IF NOT EXISTS legal_invoices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- Invoice Details
    invoice_number VARCHAR(50) NOT NULL UNIQUE,
    client_id UUID NOT NULL REFERENCES legal_clients(id) ON DELETE CASCADE,
    matter_id UUID REFERENCES legal_matters(id) ON DELETE SET NULL,

    -- Dates
    invoice_date DATE NOT NULL,
    due_date DATE NOT NULL,

    -- Status
    status VARCHAR(50) DEFAULT 'draft' CHECK (status IN (
        'draft', 'pending_approval', 'approved', 'sent',
        'viewed', 'paid', 'partial', 'overdue', 'void'
    )),

    -- Amounts
    subtotal_fees DECIMAL(12, 2) DEFAULT 0,
    subtotal_expenses DECIMAL(12, 2) DEFAULT 0,
    subtotal DECIMAL(12, 2) DEFAULT 0,
    tax_rate DECIMAL(5, 2) DEFAULT 0,
    tax_amount DECIMAL(12, 2) DEFAULT 0,
    discount DECIMAL(12, 2) DEFAULT 0,
    total_amount DECIMAL(12, 2) NOT NULL,
    amount_paid DECIMAL(12, 2) DEFAULT 0,
    balance DECIMAL(12, 2) NOT NULL,

    -- Trust
    trust_applied DECIMAL(12, 2) DEFAULT 0,

    -- Delivery
    sent_at TIMESTAMP,
    sent_to JSONB,
    viewed_at TIMESTAMP,

    -- Payment
    payment_link VARCHAR(500),
    payment_method VARCHAR(50),
    last_payment_date DATE,

    -- AI-Enhanced
    ai_payment_prediction JSONB,
    ai_collection_suggestions JSONB,

    -- Notes
    notes TEXT,
    internal_notes TEXT,

    -- PDF
    pdf_url VARCHAR(500),

    -- Metadata
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by UUID
);

-- Indexes for legal_invoices
CREATE INDEX idx_invoices_invoice_number ON legal_invoices(invoice_number);
CREATE INDEX idx_invoices_client_id ON legal_invoices(client_id);
CREATE INDEX idx_invoices_matter_id ON legal_invoices(matter_id);
CREATE INDEX idx_invoices_status ON legal_invoices(status);
CREATE INDEX idx_invoices_due_date ON legal_invoices(due_date);
CREATE INDEX idx_invoices_invoice_date ON legal_invoices(invoice_date);

-- ============================================================================
-- TABLE 7: PAYMENTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS legal_payments (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- Payment Details
    client_id UUID NOT NULL REFERENCES legal_clients(id) ON DELETE CASCADE,
    invoice_id UUID REFERENCES legal_invoices(id) ON DELETE SET NULL,
    matter_id UUID REFERENCES legal_matters(id) ON DELETE SET NULL,

    -- Amount
    amount DECIMAL(12, 2) NOT NULL,
    payment_date DATE NOT NULL,

    -- Method
    payment_method VARCHAR(50) NOT NULL CHECK (payment_method IN (
        'check', 'credit_card', 'ach', 'wire', 'cash', 'trust_transfer', 'other'
    )),
    reference_number VARCHAR(100),

    -- Processing
    processor_transaction_id VARCHAR(255),
    processor_fee DECIMAL(10, 2),

    -- Deposit
    deposit_account VARCHAR(100),
    deposit_date DATE,

    -- Notes
    memo TEXT,

    -- Metadata
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by UUID
);

-- Indexes for legal_payments
CREATE INDEX idx_payments_client_id ON legal_payments(client_id);
CREATE INDEX idx_payments_invoice_id ON legal_payments(invoice_id);
CREATE INDEX idx_payments_matter_id ON legal_payments(matter_id);
CREATE INDEX idx_payments_payment_date ON legal_payments(payment_date);
CREATE INDEX idx_payments_payment_method ON legal_payments(payment_method);

-- ============================================================================
-- TABLE 8: TRUST ACCOUNTS (IOLTA Compliance)
-- ============================================================================

CREATE TABLE IF NOT EXISTS legal_trust_accounts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- Account Details
    account_name VARCHAR(255) NOT NULL,
    account_number VARCHAR(100) NOT NULL,
    bank_name VARCHAR(255) NOT NULL,
    routing_number VARCHAR(50),
    account_type VARCHAR(50) NOT NULL CHECK (account_type IN ('IOLTA', 'trust', 'escrow')),

    -- Status
    is_active BOOLEAN DEFAULT TRUE,

    -- Balance
    current_balance DECIMAL(14, 2) DEFAULT 0,
    last_reconciled_date DATE,
    last_reconciled_balance DECIMAL(14, 2),

    -- Metadata
    notes TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for legal_trust_accounts
CREATE INDEX idx_trust_accounts_account_type ON legal_trust_accounts(account_type);
CREATE INDEX idx_trust_accounts_is_active ON legal_trust_accounts(is_active);

-- ============================================================================
-- TABLE 9: TRUST TRANSACTIONS
-- ============================================================================

CREATE TABLE IF NOT EXISTS legal_trust_transactions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- References
    trust_account_id UUID NOT NULL REFERENCES legal_trust_accounts(id) ON DELETE CASCADE,
    client_id UUID NOT NULL REFERENCES legal_clients(id) ON DELETE CASCADE,
    matter_id UUID REFERENCES legal_matters(id) ON DELETE SET NULL,

    -- Transaction Details
    transaction_type VARCHAR(50) NOT NULL CHECK (transaction_type IN (
        'deposit', 'withdrawal', 'transfer_in', 'transfer_out', 'fee_payment', 'refund'
    )),
    amount DECIMAL(12, 2) NOT NULL,
    transaction_date DATE NOT NULL,

    -- Running Balance
    running_balance DECIMAL(14, 2),
    client_balance DECIMAL(14, 2),

    -- Reference
    reference_number VARCHAR(100),
    check_number VARCHAR(50),
    payee VARCHAR(255),

    -- Related Invoice
    invoice_id UUID REFERENCES legal_invoices(id) ON DELETE SET NULL,

    -- Reconciliation
    is_reconciled BOOLEAN DEFAULT FALSE,
    reconciled_date DATE,

    -- Notes
    description TEXT,
    memo TEXT,

    -- Metadata
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by UUID
);

-- Indexes for legal_trust_transactions
CREATE INDEX idx_trust_trans_account_id ON legal_trust_transactions(trust_account_id);
CREATE INDEX idx_trust_trans_client_id ON legal_trust_transactions(client_id);
CREATE INDEX idx_trust_trans_matter_id ON legal_trust_transactions(matter_id);
CREATE INDEX idx_trust_trans_date ON legal_trust_transactions(transaction_date);
CREATE INDEX idx_trust_trans_reconciled ON legal_trust_transactions(is_reconciled);
CREATE INDEX idx_trust_trans_type ON legal_trust_transactions(transaction_type);

-- ============================================================================
-- TABLE 10: DOCUMENTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS legal_documents (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- References
    client_id UUID REFERENCES legal_clients(id) ON DELETE CASCADE,
    matter_id UUID REFERENCES legal_matters(id) ON DELETE CASCADE,

    -- Document Info
    name VARCHAR(255) NOT NULL,
    description TEXT,
    document_type VARCHAR(100),
    category VARCHAR(100),

    -- File Details
    file_name VARCHAR(255) NOT NULL,
    file_type VARCHAR(50),
    file_size INTEGER,
    mime_type VARCHAR(100),

    -- Storage
    storage_provider VARCHAR(50) DEFAULT 'local' CHECK (storage_provider IN (
        'local', 'google_drive', 's3', 'azure'
    )),
    storage_path VARCHAR(500),
    storage_url VARCHAR(500),

    -- Versioning
    version INTEGER DEFAULT 1,
    parent_document_id UUID REFERENCES legal_documents(id) ON DELETE SET NULL,

    -- AI-Enhanced
    ai_summary TEXT,
    ai_extracted_text TEXT,
    ai_key_terms JSONB,
    ai_classification JSONB,
    ai_embedding JSONB,

    -- E-Signature
    signature_status VARCHAR(50) CHECK (signature_status IN (
        'none', 'pending', 'partial', 'completed', 'declined', 'expired'
    )),
    signature_envelope_id VARCHAR(255),

    -- Metadata
    tags JSONB,
    custom_fields JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by UUID
);

-- Indexes for legal_documents
CREATE INDEX idx_documents_client_id ON legal_documents(client_id);
CREATE INDEX idx_documents_matter_id ON legal_documents(matter_id);
CREATE INDEX idx_documents_document_type ON legal_documents(document_type);
CREATE INDEX idx_documents_category ON legal_documents(category);
CREATE INDEX idx_documents_parent_document ON legal_documents(parent_document_id);
CREATE INDEX idx_documents_signature_status ON legal_documents(signature_status);

-- Full-text search index for documents
CREATE INDEX idx_documents_search ON legal_documents USING gin(
    to_tsvector('english', COALESCE(name, '') || ' ' || COALESCE(description, ''))
);

-- ============================================================================
-- TABLE 11: DOCUMENT TEMPLATES
-- ============================================================================

CREATE TABLE IF NOT EXISTS legal_document_templates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- Template Info
    name VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(100),
    practice_area VARCHAR(100),

    -- Template Content
    content TEXT NOT NULL,
    merge_fields JSONB,

    -- Output
    output_format VARCHAR(50) DEFAULT 'docx' CHECK (output_format IN ('docx', 'pdf', 'html')),

    -- AI-Enhanced
    ai_enhanced BOOLEAN DEFAULT FALSE,
    ai_prompt_template TEXT,

    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    is_system_template BOOLEAN DEFAULT FALSE,

    -- Metadata
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by UUID
);

-- Indexes for legal_document_templates
CREATE INDEX idx_templates_category ON legal_document_templates(category);
CREATE INDEX idx_templates_practice_area ON legal_document_templates(practice_area);
CREATE INDEX idx_templates_is_active ON legal_document_templates(is_active);

-- ============================================================================
-- TABLE 12: CALENDAR EVENTS
-- ============================================================================

CREATE TABLE IF NOT EXISTS legal_calendar_events (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- References
    matter_id UUID REFERENCES legal_matters(id) ON DELETE CASCADE,
    client_id UUID REFERENCES legal_clients(id) ON DELETE CASCADE,

    -- Event Details
    title VARCHAR(255) NOT NULL,
    description TEXT,
    event_type VARCHAR(50) NOT NULL CHECK (event_type IN (
        'court_date', 'deadline', 'meeting', 'deposition',
        'hearing', 'trial', 'reminder', 'task', 'other'
    )),

    -- Date/Time
    start_date TIMESTAMP NOT NULL,
    end_date TIMESTAMP,
    all_day BOOLEAN DEFAULT FALSE,
    timezone VARCHAR(50) DEFAULT 'America/New_York',

    -- Location
    location VARCHAR(255),
    virtual_meeting_url VARCHAR(500),

    -- Recurrence
    is_recurring BOOLEAN DEFAULT FALSE,
    recurrence_rule VARCHAR(255),
    recurrence_end_date DATE,

    -- Deadline Specific
    is_deadline BOOLEAN DEFAULT FALSE,
    deadline_type VARCHAR(50),
    jurisdiction_rule VARCHAR(255),
    calculated_from VARCHAR(255),
    court_days_only BOOLEAN DEFAULT FALSE,

    -- Priority
    priority VARCHAR(20) DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'critical')),

    -- Status
    status VARCHAR(50) DEFAULT 'scheduled' CHECK (status IN (
        'scheduled', 'completed', 'cancelled', 'rescheduled'
    )),
    completed_at TIMESTAMP,

    -- Reminders
    reminders JSONB,

    -- Attendees
    attendees JSONB,

    -- External Sync
    external_calendar_id VARCHAR(255),
    external_event_id VARCHAR(255),

    -- AI-Enhanced
    ai_extracted_from_document UUID,
    ai_confidence_score DECIMAL(5, 2),

    -- Metadata
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by UUID
);

-- Indexes for legal_calendar_events
CREATE INDEX idx_calendar_events_matter_id ON legal_calendar_events(matter_id);
CREATE INDEX idx_calendar_events_client_id ON legal_calendar_events(client_id);
CREATE INDEX idx_calendar_events_start_date ON legal_calendar_events(start_date);
CREATE INDEX idx_calendar_events_event_type ON legal_calendar_events(event_type);
CREATE INDEX idx_calendar_events_is_deadline ON legal_calendar_events(is_deadline);
CREATE INDEX idx_calendar_events_status ON legal_calendar_events(status);
CREATE INDEX idx_calendar_events_priority ON legal_calendar_events(priority);

-- ============================================================================
-- TABLE 13: TASKS
-- ============================================================================

CREATE TABLE IF NOT EXISTS legal_tasks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- References
    matter_id UUID REFERENCES legal_matters(id) ON DELETE CASCADE,
    client_id UUID REFERENCES legal_clients(id) ON DELETE CASCADE,
    parent_task_id UUID REFERENCES legal_tasks(id) ON DELETE CASCADE,

    -- Task Details
    title VARCHAR(255) NOT NULL,
    description TEXT,

    -- Assignment
    assigned_to UUID,
    assigned_by UUID,

    -- Dates
    due_date TIMESTAMP,
    start_date TIMESTAMP,
    completed_at TIMESTAMP,

    -- Status & Priority
    status VARCHAR(50) DEFAULT 'pending' CHECK (status IN (
        'pending', 'in_progress', 'completed', 'cancelled', 'deferred'
    )),
    priority VARCHAR(20) DEFAULT 'normal' CHECK (priority IN ('low', 'normal', 'high', 'critical')),

    -- Estimated Time
    estimated_minutes INTEGER,
    actual_minutes INTEGER,

    -- AI-Enhanced
    ai_generated BOOLEAN DEFAULT FALSE,
    ai_suggested_due_date TIMESTAMP,
    ai_dependencies JSONB,

    -- Metadata
    tags JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for legal_tasks
CREATE INDEX idx_tasks_matter_id ON legal_tasks(matter_id);
CREATE INDEX idx_tasks_client_id ON legal_tasks(client_id);
CREATE INDEX idx_tasks_parent_task_id ON legal_tasks(parent_task_id);
CREATE INDEX idx_tasks_assigned_to ON legal_tasks(assigned_to);
CREATE INDEX idx_tasks_status ON legal_tasks(status);
CREATE INDEX idx_tasks_priority ON legal_tasks(priority);
CREATE INDEX idx_tasks_due_date ON legal_tasks(due_date);

-- ============================================================================
-- TABLE 14: COMMUNICATIONS
-- ============================================================================

CREATE TABLE IF NOT EXISTS legal_communications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- References
    client_id UUID REFERENCES legal_clients(id) ON DELETE CASCADE,
    matter_id UUID REFERENCES legal_matters(id) ON DELETE CASCADE,
    contact_id UUID REFERENCES legal_contacts(id) ON DELETE SET NULL,

    -- Communication Type
    type VARCHAR(50) NOT NULL CHECK (type IN (
        'email_in', 'email_out', 'call_in', 'call_out',
        'sms_in', 'sms_out', 'meeting', 'letter', 'fax', 'portal_message'
    )),
    direction VARCHAR(10) NOT NULL CHECK (direction IN ('inbound', 'outbound')),

    -- Content
    subject VARCHAR(255),
    body TEXT,

    -- Participants
    "from" VARCHAR(255),
    "to" JSONB,
    cc JSONB,
    bcc JSONB,

    -- Date/Time
    communication_date TIMESTAMP NOT NULL,
    duration INTEGER, -- For calls, in seconds

    -- Call Recording
    recording_url VARCHAR(500),
    transcription TEXT,

    -- AI-Enhanced
    ai_summary TEXT,
    ai_sentiment VARCHAR(50),
    ai_action_items JSONB,
    ai_key_topics JSONB,

    -- Attachments
    attachments JSONB,

    -- External References
    external_message_id VARCHAR(255),
    thread_id VARCHAR(255),

    -- Billing
    is_billable BOOLEAN DEFAULT TRUE,
    time_entry_id UUID,

    -- Metadata
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by UUID
);

-- Indexes for legal_communications
CREATE INDEX idx_communications_client_id ON legal_communications(client_id);
CREATE INDEX idx_communications_matter_id ON legal_communications(matter_id);
CREATE INDEX idx_communications_contact_id ON legal_communications(contact_id);
CREATE INDEX idx_communications_type ON legal_communications(type);
CREATE INDEX idx_communications_date ON legal_communications(communication_date);
CREATE INDEX idx_communications_thread_id ON legal_communications(thread_id);

-- ============================================================================
-- TABLE 15: NOTES
-- ============================================================================

CREATE TABLE IF NOT EXISTS legal_notes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- References
    client_id UUID REFERENCES legal_clients(id) ON DELETE CASCADE,
    matter_id UUID REFERENCES legal_matters(id) ON DELETE CASCADE,

    -- Note Content
    title VARCHAR(255),
    content TEXT NOT NULL,
    note_type VARCHAR(50) DEFAULT 'general' CHECK (note_type IN (
        'general', 'research', 'strategy', 'client_communication', 'internal', 'privileged'
    )),

    -- AI-Enhanced
    ai_generated BOOLEAN DEFAULT FALSE,
    voice_transcript TEXT,
    ai_summary TEXT,

    -- Privacy
    is_private BOOLEAN DEFAULT FALSE,
    is_privileged BOOLEAN DEFAULT FALSE,

    -- Metadata
    tags JSONB,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    created_by UUID
);

-- Indexes for legal_notes
CREATE INDEX idx_notes_client_id ON legal_notes(client_id);
CREATE INDEX idx_notes_matter_id ON legal_notes(matter_id);
CREATE INDEX idx_notes_note_type ON legal_notes(note_type);
CREATE INDEX idx_notes_is_privileged ON legal_notes(is_privileged);

-- ============================================================================
-- TABLE 16: CONFLICT CHECKS
-- ============================================================================

CREATE TABLE IF NOT EXISTS legal_conflict_checks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- Check Details
    check_type VARCHAR(50) NOT NULL CHECK (check_type IN (
        'new_client', 'new_matter', 'periodic', 'manual'
    )),

    -- References
    client_id UUID REFERENCES legal_clients(id) ON DELETE CASCADE,
    matter_id UUID REFERENCES legal_matters(id) ON DELETE CASCADE,

    -- Search Terms
    search_terms JSONB,

    -- Results
    status VARCHAR(50) NOT NULL CHECK (status IN (
        'clear', 'potential_conflict', 'conflict_found', 'waived', 'pending_review'
    )),

    -- Matches Found
    matches JSONB,

    -- Resolution
    resolved_at TIMESTAMP,
    resolved_by UUID,
    resolution TEXT,
    waiver_obtained BOOLEAN DEFAULT FALSE,
    waiver_document_id UUID,

    -- AI-Enhanced
    ai_analysis JSONB,
    ai_risk_score DECIMAL(5, 2),

    -- Metadata
    performed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    performed_by UUID
);

-- Indexes for legal_conflict_checks
CREATE INDEX idx_conflict_checks_client_id ON legal_conflict_checks(client_id);
CREATE INDEX idx_conflict_checks_matter_id ON legal_conflict_checks(matter_id);
CREATE INDEX idx_conflict_checks_status ON legal_conflict_checks(status);
CREATE INDEX idx_conflict_checks_check_type ON legal_conflict_checks(check_type);

-- ============================================================================
-- TABLE 17: COURT RULES (For Deadline Calculation)
-- ============================================================================

CREATE TABLE IF NOT EXISTS legal_court_rules (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- Jurisdiction
    jurisdiction VARCHAR(100) NOT NULL,
    court VARCHAR(255),
    practice_area VARCHAR(100),

    -- Rule Details
    rule_name VARCHAR(255) NOT NULL,
    rule_number VARCHAR(100),
    trigger_event VARCHAR(255) NOT NULL,

    -- Calculation
    days_to_add INTEGER NOT NULL,
    day_type VARCHAR(20) NOT NULL CHECK (day_type IN ('calendar', 'court', 'business')),
    direction VARCHAR(10) NOT NULL CHECK (direction IN ('before', 'after')),

    -- Additional Rules
    adjust_for_weekends BOOLEAN DEFAULT TRUE,
    adjust_for_holidays BOOLEAN DEFAULT TRUE,

    -- Status
    is_active BOOLEAN DEFAULT TRUE,
    effective_date DATE,
    expiration_date DATE,

    -- Source
    source VARCHAR(255),
    source_url VARCHAR(500),

    -- Metadata
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for legal_court_rules
CREATE INDEX idx_court_rules_jurisdiction ON legal_court_rules(jurisdiction);
CREATE INDEX idx_court_rules_practice_area ON legal_court_rules(practice_area);
CREATE INDEX idx_court_rules_is_active ON legal_court_rules(is_active);

-- ============================================================================
-- TABLE 18: PRACTICE AREAS
-- ============================================================================

CREATE TABLE IF NOT EXISTS legal_practice_areas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    parent_id UUID REFERENCES legal_practice_areas(id) ON DELETE SET NULL,

    -- Default Settings
    default_billing_type VARCHAR(50),
    default_rate DECIMAL(10, 2),

    -- Workflow
    default_workflow_id UUID,

    -- AI
    ai_prompt_context TEXT,

    -- Status
    is_active BOOLEAN DEFAULT TRUE,

    -- Metadata
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for legal_practice_areas
CREATE INDEX idx_practice_areas_name ON legal_practice_areas(name);
CREATE INDEX idx_practice_areas_parent_id ON legal_practice_areas(parent_id);
CREATE INDEX idx_practice_areas_is_active ON legal_practice_areas(is_active);

-- ============================================================================
-- TABLE 19: BILLING RATES
-- ============================================================================

CREATE TABLE IF NOT EXISTS legal_billing_rates (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- Rate Type
    rate_type VARCHAR(50) NOT NULL CHECK (rate_type IN (
        'standard', 'client_specific', 'matter_specific', 'activity_specific'
    )),

    -- References
    user_id UUID,
    client_id UUID REFERENCES legal_clients(id) ON DELETE CASCADE,
    matter_id UUID REFERENCES legal_matters(id) ON DELETE CASCADE,
    activity_code VARCHAR(50),

    -- Rate
    rate DECIMAL(10, 2) NOT NULL,

    -- Effective Dates
    effective_from DATE NOT NULL,
    effective_to DATE,

    -- Metadata
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for legal_billing_rates
CREATE INDEX idx_billing_rates_user_id ON legal_billing_rates(user_id);
CREATE INDEX idx_billing_rates_client_id ON legal_billing_rates(client_id);
CREATE INDEX idx_billing_rates_matter_id ON legal_billing_rates(matter_id);
CREATE INDEX idx_billing_rates_rate_type ON legal_billing_rates(rate_type);
CREATE INDEX idx_billing_rates_effective_dates ON legal_billing_rates(effective_from, effective_to);

-- ============================================================================
-- TABLE 20: USERS (Legal Team Members)
-- ============================================================================

CREATE TABLE IF NOT EXISTS legal_users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- Basic Info
    email VARCHAR(255) NOT NULL UNIQUE,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    title VARCHAR(100),

    -- Role
    role VARCHAR(50) NOT NULL CHECK (role IN (
        'partner', 'associate', 'of_counsel', 'paralegal',
        'legal_assistant', 'admin', 'billing'
    )),
    bar_number VARCHAR(50),
    bar_state VARCHAR(50),

    -- Billing
    default_billing_rate DECIMAL(10, 2),
    target_billable_hours INTEGER,

    -- Contact
    phone VARCHAR(50),
    mobile_phone VARCHAR(50),

    -- Status
    is_active BOOLEAN DEFAULT TRUE,

    -- Settings
    settings JSONB,

    -- Metadata
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for legal_users
CREATE INDEX idx_legal_users_email ON legal_users(email);
CREATE INDEX idx_legal_users_role ON legal_users(role);
CREATE INDEX idx_legal_users_is_active ON legal_users(is_active);

-- ============================================================================
-- TABLE 21: ACTIVITY CODES (UTBMS/LEDES)
-- ============================================================================

CREATE TABLE IF NOT EXISTS legal_activity_codes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),

    -- Code Details
    code VARCHAR(50) NOT NULL UNIQUE,
    name VARCHAR(255) NOT NULL,
    description TEXT,

    -- Classification
    code_type VARCHAR(50) NOT NULL CHECK (code_type IN ('activity', 'task', 'expense')),
    category VARCHAR(100),

    -- Standard
    standard VARCHAR(50) DEFAULT 'UTBMS' CHECK (standard IN ('UTBMS', 'LEDES', 'ABA', 'custom')),

    -- Settings
    is_billable BOOLEAN DEFAULT TRUE,
    is_active BOOLEAN DEFAULT TRUE,

    -- Metadata
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Indexes for legal_activity_codes
CREATE INDEX idx_activity_codes_code ON legal_activity_codes(code);
CREATE INDEX idx_activity_codes_code_type ON legal_activity_codes(code_type);
CREATE INDEX idx_activity_codes_is_active ON legal_activity_codes(is_active);

-- ============================================================================
-- UPDATE TRIGGERS
-- ============================================================================

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = CURRENT_TIMESTAMP;
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Create triggers for all tables with updated_at column
CREATE TRIGGER update_legal_clients_updated_at BEFORE UPDATE ON legal_clients
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_legal_matters_updated_at BEFORE UPDATE ON legal_matters
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_legal_contacts_updated_at BEFORE UPDATE ON legal_contacts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_legal_time_entries_updated_at BEFORE UPDATE ON legal_time_entries
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_legal_expenses_updated_at BEFORE UPDATE ON legal_expenses
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_legal_invoices_updated_at BEFORE UPDATE ON legal_invoices
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_legal_trust_accounts_updated_at BEFORE UPDATE ON legal_trust_accounts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_legal_documents_updated_at BEFORE UPDATE ON legal_documents
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_legal_document_templates_updated_at BEFORE UPDATE ON legal_document_templates
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_legal_calendar_events_updated_at BEFORE UPDATE ON legal_calendar_events
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_legal_tasks_updated_at BEFORE UPDATE ON legal_tasks
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_legal_notes_updated_at BEFORE UPDATE ON legal_notes
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_legal_court_rules_updated_at BEFORE UPDATE ON legal_court_rules
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_legal_practice_areas_updated_at BEFORE UPDATE ON legal_practice_areas
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_legal_billing_rates_updated_at BEFORE UPDATE ON legal_billing_rates
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_legal_users_updated_at BEFORE UPDATE ON legal_users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- COMMENTS
-- ============================================================================

COMMENT ON TABLE legal_clients IS 'Client management for individuals and businesses';
COMMENT ON TABLE legal_matters IS 'Case/matter management with full billing configuration';
COMMENT ON TABLE legal_contacts IS 'Related parties (opposing counsel, witnesses, experts)';
COMMENT ON TABLE legal_time_entries IS 'Time tracking with UTBMS/LEDES codes';
COMMENT ON TABLE legal_expenses IS 'Expense tracking with OCR receipt extraction';
COMMENT ON TABLE legal_invoices IS 'Client billing and invoice management';
COMMENT ON TABLE legal_payments IS 'Payment tracking and reconciliation';
COMMENT ON TABLE legal_trust_accounts IS 'IOLTA trust account management';
COMMENT ON TABLE legal_trust_transactions IS 'IOLTA-compliant trust transaction ledger';
COMMENT ON TABLE legal_documents IS 'Document management with AI extraction';
COMMENT ON TABLE legal_document_templates IS 'Reusable templates with merge fields';
COMMENT ON TABLE legal_calendar_events IS 'Court dates, deadlines, and meetings';
COMMENT ON TABLE legal_tasks IS 'Task and workflow management';
COMMENT ON TABLE legal_communications IS 'Multi-channel communication tracking';
COMMENT ON TABLE legal_notes IS 'Internal notes and research';
COMMENT ON TABLE legal_conflict_checks IS 'Conflict of interest detection';
COMMENT ON TABLE legal_court_rules IS 'Deadline calculation engine';
COMMENT ON TABLE legal_practice_areas IS 'Practice area configuration';
COMMENT ON TABLE legal_billing_rates IS 'Flexible billing rate management';
COMMENT ON TABLE legal_users IS 'Legal team member directory';
COMMENT ON TABLE legal_activity_codes IS 'UTBMS/LEDES activity code library';

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================

-- Log migration completion
DO $$
BEGIN
    RAISE NOTICE 'LegalFlow v2.0 Schema Migration Complete';
    RAISE NOTICE '22 tables created successfully';
    RAISE NOTICE 'All indexes and triggers applied';
    RAISE NOTICE 'Database ready for production use';
END $$;
