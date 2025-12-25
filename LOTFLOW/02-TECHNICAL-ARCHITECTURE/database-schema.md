# LOTFLOW DATABASE SCHEMA
## PostgreSQL Database Design

**Version:** 1.0
**Database:** PostgreSQL 15+
**ORM:** Drizzle ORM
**Migration Tool:** Drizzle Kit

---

## OVERVIEW

LotFlow uses a multi-tenant PostgreSQL database architecture with the following design principles:

### Design Principles

1. **Multi-Tenancy:** All tables include `dealership_id` for tenant isolation
2. **Soft Deletes:** Critical tables use `deleted_at` timestamp instead of hard deletes
3. **Audit Trail:** All tables include `created_at`, `updated_at`, `created_by`, `updated_by`
4. **Optimistic Locking:** Version columns (`version`) prevent concurrent update conflicts
5. **JSONB Fields:** Flexible metadata storage without schema changes
6. **Referential Integrity:** Foreign keys with appropriate CASCADE/RESTRICT rules
7. **Indexing Strategy:** Composite indexes on frequent query patterns

### Naming Conventions

- **Tables:** `lf_` prefix (e.g., `lf_vehicles`, `lf_customers`)
- **Primary Keys:** `id` (UUID v4)
- **Foreign Keys:** `{table_singular}_id` (e.g., `dealership_id`, `customer_id`)
- **Timestamps:** `created_at`, `updated_at`, `deleted_at`
- **Boolean Flags:** `is_` or `has_` prefix (e.g., `is_active`, `has_accidents`)
- **Enum Types:** Uppercase snake_case (e.g., `LEAD_SOURCE`, `DEAL_STATUS`)

---

## TABLE OF CONTENTS

1. [Core Module](#core-module) (5 tables)
2. [Inventory Module](#inventory-module) (8 tables)
3. [CRM Module](#crm-module) (9 tables)
4. [Deals Module](#deals-module) (11 tables)
5. [F&I Module](#fi-module) (6 tables)
6. [Service Module](#service-module) (9 tables)
7. [Accounting Module](#accounting-module) (6 tables)
8. [Documents Module](#documents-module) (5 tables)
9. [System Module](#system-module) (6 tables)
10. [Indexes & Performance](#indexes--performance)
11. [Entity Relationship Diagram](#entity-relationship-diagram)

**Total Tables:** 65

---

## CORE MODULE

### lf_dealerships

Multi-tenant dealership accounts.

```sql
CREATE TABLE lf_dealerships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  legal_name VARCHAR(255) NOT NULL,
  tax_id VARCHAR(50), -- EIN/Tax ID
  dealer_license VARCHAR(100),
  dealership_type VARCHAR(50) NOT NULL, -- FRANCHISE, INDEPENDENT, BHPH

  -- Address
  address_line1 VARCHAR(255),
  address_line2 VARCHAR(255),
  city VARCHAR(100),
  state VARCHAR(2),
  zip_code VARCHAR(10),
  country VARCHAR(2) DEFAULT 'US',

  -- Contact
  phone VARCHAR(20),
  email VARCHAR(255),
  website VARCHAR(255),

  -- Subscription
  subscription_tier VARCHAR(50) NOT NULL, -- STARTER, PROFESSIONAL, BUSINESS, ENTERPRISE
  subscription_status VARCHAR(50) NOT NULL, -- TRIAL, ACTIVE, SUSPENDED, CANCELLED
  trial_ends_at TIMESTAMP,
  subscription_started_at TIMESTAMP,
  mrr DECIMAL(10,2), -- Monthly Recurring Revenue

  -- Settings
  timezone VARCHAR(50) DEFAULT 'America/New_York',
  currency VARCHAR(3) DEFAULT 'USD',
  settings JSONB, -- Dealership-specific configuration

  -- Audit
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMP,

  CONSTRAINT dealership_type_check CHECK (dealership_type IN ('FRANCHISE', 'INDEPENDENT', 'BHPH', 'POWERSPORTS')),
  CONSTRAINT subscription_tier_check CHECK (subscription_tier IN ('STARTER', 'PROFESSIONAL', 'BUSINESS', 'ENTERPRISE', 'CUSTOM')),
  CONSTRAINT subscription_status_check CHECK (subscription_status IN ('TRIAL', 'ACTIVE', 'SUSPENDED', 'CANCELLED', 'PAST_DUE'))
);

CREATE INDEX idx_dealerships_subscription ON lf_dealerships(subscription_status, subscription_tier);
CREATE INDEX idx_dealerships_deleted ON lf_dealerships(deleted_at) WHERE deleted_at IS NULL;
```

---

### lf_users

User accounts with role-based access control.

```sql
CREATE TABLE lf_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dealership_id UUID NOT NULL REFERENCES lf_dealerships(id) ON DELETE CASCADE,

  -- Identity
  email VARCHAR(255) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  phone VARCHAR(20),
  avatar_url VARCHAR(500),

  -- Employment
  employee_id VARCHAR(50), -- Dealership-assigned employee number
  title VARCHAR(100), -- Sales Manager, F&I Manager, etc.
  department VARCHAR(50), -- SALES, SERVICE, FINANCE, ADMIN
  hire_date DATE,

  -- Status
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  is_email_verified BOOLEAN NOT NULL DEFAULT FALSE,
  email_verified_at TIMESTAMP,
  last_login_at TIMESTAMP,
  last_login_ip INET,

  -- MFA
  mfa_enabled BOOLEAN NOT NULL DEFAULT FALSE,
  mfa_secret VARCHAR(255),

  -- Preferences
  preferences JSONB, -- UI preferences, notification settings

  -- Audit
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMP,

  CONSTRAINT department_check CHECK (department IN ('SALES', 'SERVICE', 'FINANCE', 'PARTS', 'ADMIN', 'MANAGEMENT'))
);

CREATE INDEX idx_users_dealership ON lf_users(dealership_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_email ON lf_users(email) WHERE deleted_at IS NULL;
CREATE INDEX idx_users_active ON lf_users(dealership_id, is_active) WHERE deleted_at IS NULL;
```

---

### lf_roles

Role definitions for RBAC.

```sql
CREATE TABLE lf_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dealership_id UUID REFERENCES lf_dealerships(id) ON DELETE CASCADE, -- NULL for system roles

  name VARCHAR(100) NOT NULL,
  description TEXT,
  is_system_role BOOLEAN NOT NULL DEFAULT FALSE, -- Cannot be modified if true

  -- Audit
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),

  UNIQUE(dealership_id, name)
);

-- Seed system roles
INSERT INTO lf_roles (id, name, description, is_system_role) VALUES
  ('00000000-0000-0000-0000-000000000001', 'SUPER_ADMIN', 'Full system access', TRUE),
  ('00000000-0000-0000-0000-000000000002', 'DEALERSHIP_OWNER', 'Full dealership access', TRUE),
  ('00000000-0000-0000-0000-000000000003', 'GENERAL_MANAGER', 'Management and reporting access', TRUE),
  ('00000000-0000-0000-0000-000000000004', 'SALES_MANAGER', 'Sales team management', TRUE),
  ('00000000-0000-0000-0000-000000000005', 'SALESPERSON', 'Sales and customer access', TRUE),
  ('00000000-0000-0000-0000-000000000006', 'FI_MANAGER', 'F&I access', TRUE),
  ('00000000-0000-0000-0000-000000000007', 'SERVICE_MANAGER', 'Service department management', TRUE),
  ('00000000-0000-0000-0000-000000000008', 'SERVICE_ADVISOR', 'Service customer access', TRUE),
  ('00000000-0000-0000-0000-000000000009', 'TECHNICIAN', 'Repair order access', TRUE),
  ('00000000-0000-0000-0000-00000000000A', 'ACCOUNTANT', 'Accounting and reporting access', TRUE);

CREATE INDEX idx_roles_dealership ON lf_roles(dealership_id);
```

---

### lf_permissions

Granular permissions.

```sql
CREATE TABLE lf_permissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  resource VARCHAR(100) NOT NULL, -- inventory, customers, deals, reports
  action VARCHAR(50) NOT NULL, -- create, read, update, delete, export
  description TEXT,

  -- Audit
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),

  UNIQUE(resource, action)
);

-- Seed permissions (examples)
INSERT INTO lf_permissions (resource, action, description) VALUES
  ('inventory', 'create', 'Add vehicles to inventory'),
  ('inventory', 'read', 'View inventory'),
  ('inventory', 'update', 'Edit vehicle details'),
  ('inventory', 'delete', 'Remove vehicles from inventory'),
  ('inventory', 'export', 'Export inventory data'),
  ('customers', 'create', 'Add new customers'),
  ('customers', 'read', 'View customer information'),
  ('customers', 'update', 'Edit customer details'),
  ('customers', 'delete', 'Delete customers'),
  ('deals', 'create', 'Create new deals'),
  ('deals', 'read', 'View deals'),
  ('deals', 'update', 'Edit deals'),
  ('deals', 'approve', 'Approve deals'),
  ('deals', 'export', 'Export deal data'),
  ('reports', 'view_all', 'View all dealership reports'),
  ('reports', 'view_own', 'View own performance reports'),
  ('settings', 'manage', 'Manage dealership settings');

CREATE INDEX idx_permissions_resource ON lf_permissions(resource);
```

---

### lf_role_permissions

Many-to-many relationship between roles and permissions.

```sql
CREATE TABLE lf_role_permissions (
  role_id UUID NOT NULL REFERENCES lf_roles(id) ON DELETE CASCADE,
  permission_id UUID NOT NULL REFERENCES lf_permissions(id) ON DELETE CASCADE,

  created_at TIMESTAMP NOT NULL DEFAULT NOW(),

  PRIMARY KEY (role_id, permission_id)
);

CREATE INDEX idx_role_permissions_role ON lf_role_permissions(role_id);
CREATE INDEX idx_role_permissions_permission ON lf_role_permissions(permission_id);
```

---

### lf_user_roles

Many-to-many relationship between users and roles.

```sql
CREATE TABLE lf_user_roles (
  user_id UUID NOT NULL REFERENCES lf_users(id) ON DELETE CASCADE,
  role_id UUID NOT NULL REFERENCES lf_roles(id) ON DELETE CASCADE,

  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES lf_users(id),

  PRIMARY KEY (user_id, role_id)
);

CREATE INDEX idx_user_roles_user ON lf_user_roles(user_id);
CREATE INDEX idx_user_roles_role ON lf_user_roles(role_id);
```

---

## INVENTORY MODULE

### lf_vehicles

Core vehicle inventory table.

```sql
CREATE TABLE lf_vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dealership_id UUID NOT NULL REFERENCES lf_dealerships(id) ON DELETE CASCADE,

  -- Identification
  vin VARCHAR(17) NOT NULL UNIQUE,
  stock_number VARCHAR(50) NOT NULL,
  status VARCHAR(50) NOT NULL, -- INCOMING, RECONDITIONING, AVAILABLE, SOLD, WHOLESALE

  -- Basic Info
  year INTEGER NOT NULL,
  make VARCHAR(100) NOT NULL,
  model VARCHAR(100) NOT NULL,
  trim VARCHAR(100),
  body_style VARCHAR(50),
  exterior_color VARCHAR(50),
  interior_color VARCHAR(50),

  -- Specs
  engine VARCHAR(100),
  transmission VARCHAR(50),
  drivetrain VARCHAR(50), -- FWD, RWD, AWD, 4WD
  fuel_type VARCHAR(50), -- GAS, DIESEL, HYBRID, ELECTRIC
  doors INTEGER,
  cylinders INTEGER,
  mileage INTEGER NOT NULL,

  -- Pricing
  cost_acquisition DECIMAL(10,2), -- What we paid
  cost_reconditioning DECIMAL(10,2) DEFAULT 0, -- Recon costs
  cost_pack DECIMAL(10,2) DEFAULT 0, -- Pack amount
  cost_other DECIMAL(10,2) DEFAULT 0, -- Other costs (transport, etc.)
  cost_total DECIMAL(10,2) GENERATED ALWAYS AS (cost_acquisition + cost_reconditioning + cost_pack + cost_other) STORED,

  price_msrp DECIMAL(10,2), -- Original MSRP
  price_asking DECIMAL(10,2) NOT NULL, -- Current asking price
  price_internet DECIMAL(10,2), -- Online price (may differ from asking)
  price_wholesale DECIMAL(10,2), -- Wholesale value
  price_history JSONB, -- Array of price changes

  -- Valuation (from third-party sources)
  value_kbb_retail DECIMAL(10,2),
  value_kbb_trade DECIMAL(10,2),
  value_black_book DECIMAL(10,2),
  value_nada DECIMAL(10,2),
  value_updated_at TIMESTAMP,

  -- Condition
  condition VARCHAR(50), -- NEW, CERTIFIED, EXCELLENT, GOOD, FAIR
  has_accidents BOOLEAN DEFAULT FALSE,
  accident_count INTEGER DEFAULT 0,
  has_clean_title BOOLEAN DEFAULT TRUE,
  title_status VARCHAR(50), -- CLEAN, SALVAGE, REBUILT, LEMON

  -- Vehicle History
  carfax_report_url VARCHAR(500),
  autocheck_report_url VARCHAR(500),
  history_report_date TIMESTAMP,
  previous_owners INTEGER,

  -- Features (JSONB array)
  features JSONB, -- ["Sunroof", "Leather Seats", "Navigation"]

  -- Inventory Management
  location VARCHAR(100), -- Lot position (A-12, Service Lane, etc.)
  acquisition_date DATE NOT NULL,
  acquisition_source VARCHAR(50), -- AUCTION, TRADE, PURCHASE, LEASE_RETURN
  sold_date DATE,
  days_in_inventory INTEGER GENERATED ALWAYS AS (
    CASE
      WHEN sold_date IS NOT NULL THEN sold_date - acquisition_date
      ELSE CURRENT_DATE - acquisition_date
    END
  ) STORED,

  -- Reconditioning
  recon_status VARCHAR(50), -- NOT_STARTED, IN_PROGRESS, COMPLETED
  recon_started_at TIMESTAMP,
  recon_completed_at TIMESTAMP,

  -- Syndication
  syndicated_to JSONB, -- ["AutoTrader", "CarGurus", "Cars.com"]
  last_syndicated_at TIMESTAMP,

  -- Notes
  internal_notes TEXT,
  description_short TEXT,
  description_long TEXT,

  -- Metadata
  metadata JSONB, -- Flexible field for custom data

  -- Audit
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES lf_users(id),
  updated_by UUID REFERENCES lf_users(id),
  deleted_at TIMESTAMP,
  version INTEGER NOT NULL DEFAULT 1,

  CONSTRAINT status_check CHECK (status IN ('INCOMING', 'RECONDITIONING', 'AVAILABLE', 'PENDING', 'SOLD', 'WHOLESALE', 'UNAVAILABLE')),
  CONSTRAINT condition_check CHECK (condition IN ('NEW', 'CERTIFIED', 'EXCELLENT', 'GOOD', 'FAIR', 'POOR')),
  CONSTRAINT title_status_check CHECK (title_status IN ('CLEAN', 'SALVAGE', 'REBUILT', 'LEMON', 'FLOOD', 'HAIL')),
  CONSTRAINT recon_status_check CHECK (recon_status IN ('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED', 'NOT_REQUIRED'))
);

CREATE UNIQUE INDEX idx_vehicles_stock_number ON lf_vehicles(dealership_id, stock_number) WHERE deleted_at IS NULL;
CREATE INDEX idx_vehicles_vin ON lf_vehicles(vin) WHERE deleted_at IS NULL;
CREATE INDEX idx_vehicles_status ON lf_vehicles(dealership_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_vehicles_make_model ON lf_vehicles(dealership_id, make, model) WHERE deleted_at IS NULL;
CREATE INDEX idx_vehicles_days_in_inventory ON lf_vehicles(dealership_id, days_in_inventory) WHERE deleted_at IS NULL AND status = 'AVAILABLE';
CREATE INDEX idx_vehicles_price ON lf_vehicles(dealership_id, price_asking) WHERE deleted_at IS NULL AND status = 'AVAILABLE';
```

---

### lf_vehicle_photos

Photos for vehicles.

```sql
CREATE TABLE lf_vehicle_photos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dealership_id UUID NOT NULL REFERENCES lf_dealerships(id) ON DELETE CASCADE,
  vehicle_id UUID NOT NULL REFERENCES lf_vehicles(id) ON DELETE CASCADE,

  url VARCHAR(500) NOT NULL, -- S3/CloudFront URL
  thumbnail_url VARCHAR(500),
  photo_type VARCHAR(50) NOT NULL, -- EXTERIOR, INTERIOR, DASHBOARD, ENGINE, DAMAGE
  is_primary BOOLEAN DEFAULT FALSE,
  sort_order INTEGER DEFAULT 0,

  -- Metadata
  width INTEGER,
  height INTEGER,
  file_size INTEGER, -- bytes
  format VARCHAR(10), -- jpg, png, webp

  -- AI Analysis (computer vision)
  ai_tags JSONB, -- ["front_view", "clean", "no_damage"]
  ai_quality_score DECIMAL(3,2), -- 0.00-1.00
  ai_damage_detected BOOLEAN DEFAULT FALSE,
  ai_analysis JSONB,

  -- Audit
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES lf_users(id),
  deleted_at TIMESTAMP,

  CONSTRAINT photo_type_check CHECK (photo_type IN ('EXTERIOR', 'INTERIOR', 'DASHBOARD', 'ENGINE', 'DAMAGE', 'OTHER'))
);

CREATE INDEX idx_vehicle_photos_vehicle ON lf_vehicle_photos(vehicle_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_vehicle_photos_primary ON lf_vehicle_photos(vehicle_id, is_primary) WHERE deleted_at IS NULL AND is_primary = TRUE;
CREATE INDEX idx_vehicle_photos_sort ON lf_vehicle_photos(vehicle_id, sort_order) WHERE deleted_at IS NULL;
```

---

### lf_vehicle_history

Audit trail for vehicle changes.

```sql
CREATE TABLE lf_vehicle_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dealership_id UUID NOT NULL REFERENCES lf_dealerships(id) ON DELETE CASCADE,
  vehicle_id UUID NOT NULL REFERENCES lf_vehicles(id) ON DELETE CASCADE,

  event_type VARCHAR(50) NOT NULL, -- STATUS_CHANGE, PRICE_CHANGE, LOCATION_CHANGE, SOLD, WHOLESALE
  old_value JSONB,
  new_value JSONB,
  notes TEXT,

  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES lf_users(id),

  CONSTRAINT event_type_check CHECK (event_type IN (
    'CREATED', 'STATUS_CHANGE', 'PRICE_CHANGE', 'LOCATION_CHANGE',
    'SOLD', 'WHOLESALE', 'RECON_STARTED', 'RECON_COMPLETED',
    'SYNDICATED', 'UPDATED'
  ))
);

CREATE INDEX idx_vehicle_history_vehicle ON lf_vehicle_history(vehicle_id, created_at DESC);
CREATE INDEX idx_vehicle_history_event_type ON lf_vehicle_history(dealership_id, event_type, created_at DESC);
```

---

### lf_vehicle_costs

Detailed cost breakdown for vehicles.

```sql
CREATE TABLE lf_vehicle_costs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dealership_id UUID NOT NULL REFERENCES lf_dealerships(id) ON DELETE CASCADE,
  vehicle_id UUID NOT NULL REFERENCES lf_vehicles(id) ON DELETE CASCADE,

  cost_type VARCHAR(50) NOT NULL, -- ACQUISITION, RECONDITIONING, TRANSPORT, PACK, FEE
  category VARCHAR(100), -- e.g., "Paint Repair", "Tire Replacement", "Auction Fee"
  amount DECIMAL(10,2) NOT NULL,
  vendor VARCHAR(255),
  invoice_number VARCHAR(100),
  invoice_date DATE,
  paid BOOLEAN DEFAULT FALSE,
  paid_date DATE,

  notes TEXT,

  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES lf_users(id),
  deleted_at TIMESTAMP,

  CONSTRAINT cost_type_check CHECK (cost_type IN ('ACQUISITION', 'RECONDITIONING', 'TRANSPORT', 'PACK', 'FEE', 'OTHER'))
);

CREATE INDEX idx_vehicle_costs_vehicle ON lf_vehicle_costs(vehicle_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_vehicle_costs_type ON lf_vehicle_costs(dealership_id, cost_type) WHERE deleted_at IS NULL;
CREATE INDEX idx_vehicle_costs_unpaid ON lf_vehicle_costs(dealership_id, paid) WHERE deleted_at IS NULL AND paid = FALSE;
```

---

### lf_vehicle_pricing_history

Track price changes over time for analytics.

```sql
CREATE TABLE lf_vehicle_pricing_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dealership_id UUID NOT NULL REFERENCES lf_dealerships(id) ON DELETE CASCADE,
  vehicle_id UUID NOT NULL REFERENCES lf_vehicles(id) ON DELETE CASCADE,

  price_type VARCHAR(50) NOT NULL, -- ASKING, INTERNET, WHOLESALE
  old_price DECIMAL(10,2),
  new_price DECIMAL(10,2) NOT NULL,
  change_amount DECIMAL(10,2) GENERATED ALWAYS AS (new_price - COALESCE(old_price, new_price)) STORED,
  change_percent DECIMAL(5,2) GENERATED ALWAYS AS (
    CASE
      WHEN old_price IS NOT NULL AND old_price > 0
      THEN ((new_price - old_price) / old_price) * 100
      ELSE 0
    END
  ) STORED,

  reason VARCHAR(255), -- "Market adjustment", "Aging inventory"

  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES lf_users(id),

  CONSTRAINT price_type_check CHECK (price_type IN ('ASKING', 'INTERNET', 'WHOLESALE'))
);

CREATE INDEX idx_vehicle_pricing_history_vehicle ON lf_vehicle_pricing_history(vehicle_id, created_at DESC);
CREATE INDEX idx_vehicle_pricing_history_type ON lf_vehicle_pricing_history(dealership_id, price_type, created_at DESC);
```

---

### lf_reconditioning_items

Line items for reconditioning work.

```sql
CREATE TABLE lf_reconditioning_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dealership_id UUID NOT NULL REFERENCES lf_dealerships(id) ON DELETE CASCADE,
  vehicle_id UUID NOT NULL REFERENCES lf_vehicles(id) ON DELETE CASCADE,

  item_type VARCHAR(50) NOT NULL, -- MECHANICAL, BODY, DETAILING, INSPECTION
  description VARCHAR(255) NOT NULL,
  status VARCHAR(50) NOT NULL, -- PENDING, IN_PROGRESS, COMPLETED, CANCELLED
  priority VARCHAR(50), -- HIGH, MEDIUM, LOW

  estimated_cost DECIMAL(10,2),
  actual_cost DECIMAL(10,2),

  assigned_to UUID REFERENCES lf_users(id), -- Technician
  started_at TIMESTAMP,
  completed_at TIMESTAMP,

  notes TEXT,
  photos JSONB, -- Array of photo URLs

  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES lf_users(id),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_by UUID REFERENCES lf_users(id),
  deleted_at TIMESTAMP,

  CONSTRAINT item_type_check CHECK (item_type IN ('MECHANICAL', 'BODY', 'DETAILING', 'INSPECTION', 'OTHER')),
  CONSTRAINT status_check CHECK (status IN ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED')),
  CONSTRAINT priority_check CHECK (priority IN ('HIGH', 'MEDIUM', 'LOW'))
);

CREATE INDEX idx_reconditioning_items_vehicle ON lf_reconditioning_items(vehicle_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_reconditioning_items_status ON lf_reconditioning_items(dealership_id, status) WHERE deleted_at IS NULL;
CREATE INDEX idx_reconditioning_items_assigned ON lf_reconditioning_items(assigned_to, status) WHERE deleted_at IS NULL;
```

---

### lf_vehicle_valuations

Cache third-party valuation data.

```sql
CREATE TABLE lf_vehicle_valuations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dealership_id UUID NOT NULL REFERENCES lf_dealerships(id) ON DELETE CASCADE,
  vehicle_id UUID NOT NULL REFERENCES lf_vehicles(id) ON DELETE CASCADE,

  source VARCHAR(50) NOT NULL, -- KBB, BLACK_BOOK, NADA, CARFAX
  valuation_type VARCHAR(50) NOT NULL, -- RETAIL, TRADE, WHOLESALE, PRIVATE_PARTY

  value_low DECIMAL(10,2),
  value_average DECIMAL(10,2),
  value_high DECIMAL(10,2),

  mileage_at_valuation INTEGER,
  condition_at_valuation VARCHAR(50),

  raw_data JSONB, -- Full API response

  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  expires_at TIMESTAMP, -- Cache expiration

  CONSTRAINT source_check CHECK (source IN ('KBB', 'BLACK_BOOK', 'NADA', 'GALVES', 'MMR', 'VAUTO')),
  CONSTRAINT valuation_type_check CHECK (valuation_type IN ('RETAIL', 'TRADE', 'WHOLESALE', 'PRIVATE_PARTY', 'AUCTION'))
);

CREATE INDEX idx_vehicle_valuations_vehicle ON lf_vehicle_valuations(vehicle_id, created_at DESC);
CREATE INDEX idx_vehicle_valuations_source ON lf_vehicle_valuations(vehicle_id, source, valuation_type) WHERE expires_at > NOW();
```

---

### lf_vehicle_inspections

Multi-point inspection records.

```sql
CREATE TABLE lf_vehicle_inspections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dealership_id UUID NOT NULL REFERENCES lf_dealerships(id) ON DELETE CASCADE,
  vehicle_id UUID NOT NULL REFERENCES lf_vehicles(id) ON DELETE CASCADE,

  inspection_type VARCHAR(50) NOT NULL, -- ACQUISITION, PRE_DELIVERY, SERVICE, TRADE_APPRAISAL
  inspector_id UUID REFERENCES lf_users(id),
  inspection_date DATE NOT NULL,

  mileage_at_inspection INTEGER,
  overall_condition VARCHAR(50), -- EXCELLENT, GOOD, FAIR, POOR

  -- Inspection Points (JSONB)
  -- { "tires": { "status": "GOOD", "notes": "80% tread" }, "brakes": {...}, etc. }
  inspection_points JSONB NOT NULL,

  -- Photos
  photos JSONB, -- Array of photo URLs

  -- AI Analysis (if computer vision used)
  ai_damage_detected BOOLEAN DEFAULT FALSE,
  ai_damage_details JSONB,

  notes TEXT,

  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES lf_users(id),

  CONSTRAINT inspection_type_check CHECK (inspection_type IN ('ACQUISITION', 'PRE_DELIVERY', 'SERVICE', 'TRADE_APPRAISAL', 'SAFETY')),
  CONSTRAINT overall_condition_check CHECK (overall_condition IN ('EXCELLENT', 'GOOD', 'FAIR', 'POOR'))
);

CREATE INDEX idx_vehicle_inspections_vehicle ON lf_vehicle_inspections(vehicle_id, inspection_date DESC);
CREATE INDEX idx_vehicle_inspections_type ON lf_vehicle_inspections(dealership_id, inspection_type, inspection_date DESC);
```

---

## CRM MODULE

### lf_customers

Customer records.

```sql
CREATE TABLE lf_customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dealership_id UUID NOT NULL REFERENCES lf_dealerships(id) ON DELETE CASCADE,

  -- Personal Info
  customer_type VARCHAR(50) NOT NULL, -- INDIVIDUAL, BUSINESS
  first_name VARCHAR(100),
  last_name VARCHAR(100),
  middle_name VARCHAR(100),
  business_name VARCHAR(255),

  -- Contact
  email VARCHAR(255),
  phone_primary VARCHAR(20),
  phone_secondary VARCHAR(20),
  preferred_contact_method VARCHAR(50), -- EMAIL, PHONE, SMS

  -- Address
  address_line1 VARCHAR(255),
  address_line2 VARCHAR(255),
  city VARCHAR(100),
  state VARCHAR(2),
  zip_code VARCHAR(10),
  country VARCHAR(2) DEFAULT 'US',

  -- Demographics
  date_of_birth DATE,
  drivers_license VARCHAR(50),
  drivers_license_state VARCHAR(2),
  drivers_license_expiry DATE,
  ssn_last4 VARCHAR(4), -- Only store last 4 for security

  -- Credit
  credit_score INTEGER,
  credit_tier VARCHAR(50), -- EXCELLENT, GOOD, FAIR, POOR, UNKNOWN
  credit_updated_at TIMESTAMP,

  -- Customer Status
  customer_status VARCHAR(50) DEFAULT 'ACTIVE', -- ACTIVE, INACTIVE, DO_NOT_CONTACT
  customer_since DATE,
  last_purchase_date DATE,
  total_purchases INTEGER DEFAULT 0,
  lifetime_value DECIMAL(10,2) DEFAULT 0,

  -- Communication Preferences
  opt_in_email BOOLEAN DEFAULT TRUE,
  opt_in_sms BOOLEAN DEFAULT FALSE,
  opt_in_phone BOOLEAN DEFAULT TRUE,

  -- Vehicle Ownership
  current_vehicles JSONB, -- Array of vehicles owned
  trade_in_interest BOOLEAN DEFAULT FALSE,

  -- Notes
  notes TEXT,

  -- Metadata
  metadata JSONB,

  -- Audit
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES lf_users(id),
  updated_by UUID REFERENCES lf_users(id),
  deleted_at TIMESTAMP,
  version INTEGER NOT NULL DEFAULT 1,

  CONSTRAINT customer_type_check CHECK (customer_type IN ('INDIVIDUAL', 'BUSINESS')),
  CONSTRAINT customer_status_check CHECK (customer_status IN ('ACTIVE', 'INACTIVE', 'DO_NOT_CONTACT', 'SOLD')),
  CONSTRAINT preferred_contact_check CHECK (preferred_contact_method IN ('EMAIL', 'PHONE', 'SMS', 'NO_PREFERENCE'))
);

CREATE INDEX idx_customers_dealership ON lf_customers(dealership_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_customers_email ON lf_customers(dealership_id, email) WHERE deleted_at IS NULL AND email IS NOT NULL;
CREATE INDEX idx_customers_phone ON lf_customers(dealership_id, phone_primary) WHERE deleted_at IS NULL;
CREATE INDEX idx_customers_name ON lf_customers(dealership_id, last_name, first_name) WHERE deleted_at IS NULL;
CREATE INDEX idx_customers_status ON lf_customers(dealership_id, customer_status) WHERE deleted_at IS NULL;
```

---

### lf_customer_vehicles

Vehicles owned by customers (different from inventory).

```sql
CREATE TABLE lf_customer_vehicles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dealership_id UUID NOT NULL REFERENCES lf_dealerships(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES lf_customers(id) ON DELETE CASCADE,

  -- Vehicle Info
  vin VARCHAR(17),
  year INTEGER,
  make VARCHAR(100),
  model VARCHAR(100),
  trim VARCHAR(100),
  mileage INTEGER,

  -- Ownership
  ownership_type VARCHAR(50), -- OWNS, LEASES, FINANCED
  purchase_date DATE,
  purchase_price DECIMAL(10,2),
  purchased_from_us BOOLEAN DEFAULT FALSE,
  deal_id UUID REFERENCES lf_deals(id), -- If purchased from us

  -- Current Status
  is_current_vehicle BOOLEAN DEFAULT TRUE,
  sold_date DATE,
  trade_in_date DATE,
  trade_in_value DECIMAL(10,2),

  -- Service History (with us)
  last_service_date DATE,
  total_service_visits INTEGER DEFAULT 0,

  notes TEXT,

  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMP,

  CONSTRAINT ownership_type_check CHECK (ownership_type IN ('OWNS', 'LEASES', 'FINANCED', 'UNKNOWN'))
);

CREATE INDEX idx_customer_vehicles_customer ON lf_customer_vehicles(customer_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_customer_vehicles_vin ON lf_customer_vehicles(vin) WHERE deleted_at IS NULL;
CREATE INDEX idx_customer_vehicles_current ON lf_customer_vehicles(customer_id, is_current_vehicle) WHERE deleted_at IS NULL AND is_current_vehicle = TRUE;
```

---

### lf_leads

Sales leads.

```sql
CREATE TABLE lf_leads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dealership_id UUID NOT NULL REFERENCES lf_dealerships(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES lf_customers(id),

  -- Lead Info
  lead_source VARCHAR(50) NOT NULL, -- WEBSITE, PHONE, WALK_IN, AUTOTRADER, CARGURUS, REFERRAL
  lead_type VARCHAR(50) NOT NULL, -- SALES_NEW, SALES_USED, SERVICE, PARTS, TRADE_IN
  lead_status VARCHAR(50) NOT NULL, -- NEW, CONTACTED, QUALIFIED, APPOINTMENT_SET, SHOWED, LOST, SOLD

  -- Contact Info (before customer record created)
  first_name VARCHAR(100),
  last_name VARCHAR(100),
  email VARCHAR(255),
  phone VARCHAR(20),

  -- Vehicle Interest
  interest_make VARCHAR(100),
  interest_model VARCHAR(100),
  interest_year INTEGER,
  interest_max_price DECIMAL(10,2),
  interest_max_payment DECIMAL(10,2),
  vehicle_of_interest_id UUID REFERENCES lf_vehicles(id),

  -- Trade-In Info
  has_trade BOOLEAN DEFAULT FALSE,
  trade_year INTEGER,
  trade_make VARCHAR(100),
  trade_model VARCHAR(100),
  trade_mileage INTEGER,
  trade_vin VARCHAR(17),
  trade_est_value DECIMAL(10,2),

  -- Assignment
  assigned_to UUID REFERENCES lf_users(id),
  assigned_at TIMESTAMP,

  -- AI Scoring
  ai_score DECIMAL(5,2), -- 0-100 lead quality score
  ai_score_reason TEXT,
  ai_conversion_probability DECIMAL(5,2), -- 0-1 probability
  ai_next_best_action TEXT,
  ai_scored_at TIMESTAMP,

  -- Timeline
  first_contact_at TIMESTAMP,
  last_contact_at TIMESTAMP,
  appointment_at TIMESTAMP,
  showed_at TIMESTAMP,
  lost_at TIMESTAMP,
  lost_reason VARCHAR(255),
  sold_at TIMESTAMP,

  -- Metrics
  contact_attempts INTEGER DEFAULT 0,
  response_time_minutes INTEGER, -- Time from creation to first contact

  -- Notes
  notes TEXT,

  -- Metadata
  metadata JSONB,
  source_url VARCHAR(500), -- Referrer URL if web lead
  utm_source VARCHAR(100),
  utm_medium VARCHAR(100),
  utm_campaign VARCHAR(100),

  -- Audit
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES lf_users(id),
  updated_by UUID REFERENCES lf_users(id),
  deleted_at TIMESTAMP,

  CONSTRAINT lead_source_check CHECK (lead_source IN (
    'WEBSITE', 'PHONE', 'WALK_IN', 'AUTOTRADER', 'CARGURUS', 'CARS_COM',
    'FACEBOOK', 'GOOGLE', 'REFERRAL', 'EMAIL', 'CHAT', 'OTHER'
  )),
  CONSTRAINT lead_type_check CHECK (lead_type IN ('SALES_NEW', 'SALES_USED', 'SERVICE', 'PARTS', 'TRADE_IN', 'FINANCE')),
  CONSTRAINT lead_status_check CHECK (lead_status IN (
    'NEW', 'CONTACTED', 'QUALIFIED', 'APPOINTMENT_SET', 'SHOWED',
    'TEST_DROVE', 'NEGOTIATING', 'LOST', 'SOLD'
  ))
);

CREATE INDEX idx_leads_dealership ON lf_leads(dealership_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_leads_status ON lf_leads(dealership_id, lead_status) WHERE deleted_at IS NULL;
CREATE INDEX idx_leads_assigned ON lf_leads(assigned_to, lead_status) WHERE deleted_at IS NULL;
CREATE INDEX idx_leads_source ON lf_leads(dealership_id, lead_source, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_leads_vehicle ON lf_leads(vehicle_of_interest_id) WHERE deleted_at IS NULL;
CREATE INDEX idx_leads_ai_score ON lf_leads(dealership_id, ai_score DESC) WHERE deleted_at IS NULL AND ai_score IS NOT NULL;
CREATE INDEX idx_leads_created ON lf_leads(dealership_id, created_at DESC) WHERE deleted_at IS NULL;
```

---

### lf_lead_sources

Track performance by lead source.

```sql
CREATE TABLE lf_lead_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dealership_id UUID NOT NULL REFERENCES lf_dealerships(id) ON DELETE CASCADE,

  name VARCHAR(100) NOT NULL,
  source_type VARCHAR(50) NOT NULL, -- MARKETPLACE, WEBSITE, REFERRAL, ADVERTISING
  cost_per_lead DECIMAL(10,2),
  monthly_cost DECIMAL(10,2),

  is_active BOOLEAN DEFAULT TRUE,

  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMP,

  UNIQUE(dealership_id, name)
);

CREATE INDEX idx_lead_sources_dealership ON lf_lead_sources(dealership_id) WHERE deleted_at IS NULL AND is_active = TRUE;
```

---

### lf_communications

Communication log (calls, emails, SMS).

```sql
CREATE TABLE lf_communications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dealership_id UUID NOT NULL REFERENCES lf_dealerships(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES lf_customers(id),
  lead_id UUID REFERENCES lf_leads(id),

  -- Communication Details
  communication_type VARCHAR(50) NOT NULL, -- CALL, EMAIL, SMS, CHAT, IN_PERSON
  direction VARCHAR(50) NOT NULL, -- INBOUND, OUTBOUND

  -- Contact Info
  from_address VARCHAR(255), -- Email or phone
  to_address VARCHAR(255),

  -- Content
  subject VARCHAR(500),
  body TEXT,

  -- Call Specific
  call_duration_seconds INTEGER,
  call_recording_url VARCHAR(500),
  call_transcript TEXT,
  call_sentiment VARCHAR(50), -- POSITIVE, NEUTRAL, NEGATIVE

  -- AI Analysis
  ai_summary TEXT,
  ai_action_items JSONB, -- Array of action items
  ai_keywords JSONB, -- Keywords extracted
  ai_intent VARCHAR(100), -- BUY, SELL, SERVICE, INQUIRY

  -- Status
  status VARCHAR(50) DEFAULT 'SENT', -- SENT, DELIVERED, READ, FAILED

  -- Metadata
  metadata JSONB,

  -- Audit
  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES lf_users(id),

  CONSTRAINT communication_type_check CHECK (communication_type IN ('CALL', 'EMAIL', 'SMS', 'CHAT', 'IN_PERSON', 'VIDEO')),
  CONSTRAINT direction_check CHECK (direction IN ('INBOUND', 'OUTBOUND')),
  CONSTRAINT status_check CHECK (status IN ('SENT', 'DELIVERED', 'READ', 'FAILED', 'BOUNCED'))
);

CREATE INDEX idx_communications_customer ON lf_communications(customer_id, created_at DESC);
CREATE INDEX idx_communications_lead ON lf_communications(lead_id, created_at DESC);
CREATE INDEX idx_communications_type ON lf_communications(dealership_id, communication_type, created_at DESC);
CREATE INDEX idx_communications_created ON lf_communications(dealership_id, created_at DESC);
```

---

### lf_tasks

Follow-up tasks.

```sql
CREATE TABLE lf_tasks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dealership_id UUID NOT NULL REFERENCES lf_dealerships(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES lf_customers(id),
  lead_id UUID REFERENCES lf_leads(id),
  deal_id UUID REFERENCES lf_deals(id),

  -- Task Details
  task_type VARCHAR(50) NOT NULL, -- FOLLOW_UP, APPOINTMENT, CALL, EMAIL, DEMO
  title VARCHAR(255) NOT NULL,
  description TEXT,
  priority VARCHAR(50), -- HIGH, MEDIUM, LOW
  status VARCHAR(50) NOT NULL, -- PENDING, IN_PROGRESS, COMPLETED, CANCELLED

  -- Assignment
  assigned_to UUID NOT NULL REFERENCES lf_users(id),
  assigned_by UUID REFERENCES lf_users(id),

  -- Timing
  due_date TIMESTAMP,
  completed_at TIMESTAMP,

  -- Reminders
  reminder_at TIMESTAMP,
  reminder_sent BOOLEAN DEFAULT FALSE,

  -- Outcome
  outcome TEXT,

  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  deleted_at TIMESTAMP,

  CONSTRAINT task_type_check CHECK (task_type IN ('FOLLOW_UP', 'APPOINTMENT', 'CALL', 'EMAIL', 'DEMO', 'TEST_DRIVE', 'OTHER')),
  CONSTRAINT priority_check CHECK (priority IN ('HIGH', 'MEDIUM', 'LOW')),
  CONSTRAINT status_check CHECK (status IN ('PENDING', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED'))
);

CREATE INDEX idx_tasks_assigned ON lf_tasks(assigned_to, status, due_date) WHERE deleted_at IS NULL;
CREATE INDEX idx_tasks_customer ON lf_tasks(customer_id, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_tasks_lead ON lf_tasks(lead_id, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_tasks_overdue ON lf_tasks(dealership_id, due_date) WHERE deleted_at IS NULL AND status = 'PENDING' AND due_date < NOW();
```

---

### lf_appointments

Customer appointments.

```sql
CREATE TABLE lf_appointments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dealership_id UUID NOT NULL REFERENCES lf_dealerships(id) ON DELETE CASCADE,
  customer_id UUID REFERENCES lf_customers(id),
  lead_id UUID REFERENCES lf_leads(id),

  -- Appointment Details
  appointment_type VARCHAR(50) NOT NULL, -- TEST_DRIVE, DELIVERY, SERVICE, APPRAISAL, FINANCE
  status VARCHAR(50) NOT NULL, -- SCHEDULED, CONFIRMED, SHOWED, NO_SHOW, CANCELLED

  -- Scheduling
  scheduled_at TIMESTAMP NOT NULL,
  duration_minutes INTEGER DEFAULT 60,

  -- Assignment
  assigned_to UUID REFERENCES lf_users(id),

  -- Vehicle (if applicable)
  vehicle_id UUID REFERENCES lf_vehicles(id),

  -- Confirmation
  confirmed_at TIMESTAMP,
  confirmed_method VARCHAR(50), -- EMAIL, SMS, PHONE

  -- Reminders
  reminder_sent_24h BOOLEAN DEFAULT FALSE,
  reminder_sent_1h BOOLEAN DEFAULT FALSE,

  -- Outcome
  showed BOOLEAN,
  showed_at TIMESTAMP,
  no_show_reason VARCHAR(255),
  outcome_notes TEXT,

  notes TEXT,

  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMP NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES lf_users(id),
  updated_by UUID REFERENCES lf_users(id),
  deleted_at TIMESTAMP,

  CONSTRAINT appointment_type_check CHECK (appointment_type IN (
    'TEST_DRIVE', 'DELIVERY', 'SERVICE', 'APPRAISAL', 'FINANCE', 'CONSULTATION', 'OTHER'
  )),
  CONSTRAINT status_check CHECK (status IN ('SCHEDULED', 'CONFIRMED', 'SHOWED', 'NO_SHOW', 'CANCELLED', 'RESCHEDULED'))
);

CREATE INDEX idx_appointments_dealership ON lf_appointments(dealership_id, scheduled_at) WHERE deleted_at IS NULL;
CREATE INDEX idx_appointments_customer ON lf_appointments(customer_id, scheduled_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_appointments_assigned ON lf_appointments(assigned_to, scheduled_at) WHERE deleted_at IS NULL AND status IN ('SCHEDULED', 'CONFIRMED');
CREATE INDEX idx_appointments_vehicle ON lf_appointments(vehicle_id, scheduled_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_appointments_today ON lf_appointments(dealership_id, scheduled_at) WHERE deleted_at IS NULL AND DATE(scheduled_at) = CURRENT_DATE;
```

---

### lf_customer_notes

Notes attached to customers.

```sql
CREATE TABLE lf_customer_notes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dealership_id UUID NOT NULL REFERENCES lf_dealerships(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES lf_customers(id) ON DELETE CASCADE,

  note TEXT NOT NULL,
  is_alert BOOLEAN DEFAULT FALSE, -- Show as alert when customer record opened

  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  created_by UUID NOT NULL REFERENCES lf_users(id),
  deleted_at TIMESTAMP
);

CREATE INDEX idx_customer_notes_customer ON lf_customer_notes(customer_id, created_at DESC) WHERE deleted_at IS NULL;
CREATE INDEX idx_customer_notes_alerts ON lf_customer_notes(customer_id, is_alert) WHERE deleted_at IS NULL AND is_alert = TRUE;
```

---

### lf_customer_tags

Tags for segmentation.

```sql
CREATE TABLE lf_customer_tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  dealership_id UUID NOT NULL REFERENCES lf_dealerships(id) ON DELETE CASCADE,
  customer_id UUID NOT NULL REFERENCES lf_customers(id) ON DELETE CASCADE,

  tag VARCHAR(100) NOT NULL,

  created_at TIMESTAMP NOT NULL DEFAULT NOW(),
  created_by UUID REFERENCES lf_users(id),

  UNIQUE(customer_id, tag)
);

CREATE INDEX idx_customer_tags_customer ON lf_customer_tags(customer_id);
CREATE INDEX idx_customer_tags_tag ON lf_customer_tags(dealership_id, tag);
```

---

## DEALS MODULE

*(Continuing in next message due to length...)*

---

*This is the first part of the comprehensive database schema. The complete schema includes 65 tables across 9 modules. Would you like me to continue with the remaining modules (Deals, F&I, Service, Accounting, Documents, System)?*