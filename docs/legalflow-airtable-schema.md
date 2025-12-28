# LegalFlow Airtable Schema

**Version:** 1.0.0
**Last Updated:** Phase 4 - Airtable Integration
**Base ID:** `LEGAL_BASE_ID` (from environment)

---

## Overview

This document defines the Airtable schema for LegalFlow's legal practice management system. All tables use emoji prefixes for visual organization in Airtable.

---

## Tables

### 1. ⚖️ LegalFlo Clients

**Purpose:** Client contact information and metadata

| Field Name | Type | Required | Description |
|------------|------|----------|-------------|
| Client Name | Single Line Text | Yes | Full legal name |
| Email | Email | No | Primary email address |
| Phone | Phone | No | Primary phone number |
| Status | Single Select | Yes | Active, Inactive, Archived |
| Portal Access | Checkbox | No | Client portal login enabled |
| Trust Balance | Currency | No | Current trust account balance |
| Total Billed | Currency | No | Lifetime billing total |
| Total Paid | Currency | No | Lifetime payment total |
| Matter Count | Number | No | Count of associated matters |
| Last Contact | Date | No | Last communication date |
| Notes | Long Text | No | Internal notes |
| Created | Created Time | Auto | Record creation timestamp |
| Modified | Last Modified Time | Auto | Last update timestamp |

**Relationships:**
- Linked to Matters (one-to-many)
- Linked to Invoices (one-to-many)
- Linked to Trust Transactions (one-to-many)
- Linked to Communications (one-to-many)

---

### 2. 📂 Legal Matters

**Purpose:** Case/matter tracking

| Field Name | Type | Required | Description |
|------------|------|----------|-------------|
| Matter Number | Single Line Text | Yes | Unique identifier (YYYY-NNNN) |
| Title | Single Line Text | Yes | Matter description |
| Client | Link to Records | Yes | Link to Clients table |
| Status | Single Select | Yes | Active, Pending, Closed, Archived |
| Practice Area | Single Select | Yes | Litigation, Transactional, etc. |
| Billing Type | Single Select | Yes | Hourly, Flat Fee, Contingency, Pro Bono |
| Hourly Rate | Currency | No | Default hourly rate |
| Responsible Attorney | Link to Records | Yes | Link to Attorneys table |
| Open Date | Date | Yes | Matter opening date |
| Close Date | Date | No | Matter closing date |
| Risk Score | Single Select | No | Low, Medium, High, Critical |
| Total Billed | Currency | No | Total billed amount |
| Total Unbilled | Currency | No | Unbilled time value |
| Description | Long Text | No | Matter details |
| Created | Created Time | Auto | Record creation timestamp |
| Modified | Last Modified Time | Auto | Last update timestamp |

**Relationships:**
- Linked from Clients (many-to-one)
- Linked to Documents (one-to-many)
- Linked to Deadlines (one-to-many)
- Linked to Time Entries (one-to-many)
- Linked to Communications (one-to-many)

---

### 3. 📄 Legal Documents

**Purpose:** Document management and AI analysis

| Field Name | Type | Required | Description |
|------------|------|----------|-------------|
| Title | Single Line Text | Yes | Document name |
| Matter | Link to Records | Yes | Link to Matters table |
| Type | Single Select | Yes | Contract, Pleading, Correspondence, etc. |
| File URL | URL | No | Document storage URL |
| Upload Date | Date | Yes | Upload timestamp |
| Analyzed | Checkbox | No | AI analysis complete |
| AI Summary | Long Text | No | AI-generated summary |
| Key Dates | Multiple Select | No | Extracted deadline types |
| Status | Single Select | Yes | Draft, Final, Signed, Filed |
| File Size | Number | No | Size in bytes |
| Created | Created Time | Auto | Record creation timestamp |
| Modified | Last Modified Time | Auto | Last update timestamp |

**Relationships:**
- Linked from Matters (many-to-one)

---

### 4. ⏰ Court Deadlines

**Purpose:** Deadline tracking and alerts

| Field Name | Type | Required | Description |
|------------|------|----------|-------------|
| Title | Single Line Text | Yes | Deadline description |
| Matter | Link to Records | Yes | Link to Matters table |
| Due Date | Date | Yes | Deadline date |
| Due Time | Single Line Text | No | Deadline time (HH:MM) |
| Priority | Single Select | Yes | Low, Medium, High, Critical |
| Status | Single Select | Yes | Pending, Completed, Missed |
| Assigned To | Link to Records | No | Link to Attorneys table |
| Days Until | Formula | Auto | Formula: DATETIME_DIFF(DueDate, TODAY(), 'days') |
| Alert Sent | Checkbox | No | Alert notification sent |
| Completion Date | Date | No | Date completed |
| Notes | Long Text | No | Additional details |
| Created | Created Time | Auto | Record creation timestamp |
| Modified | Last Modified Time | Auto | Last update timestamp |

**Relationships:**
- Linked from Matters (many-to-one)
- Linked from Attorneys (many-to-one)

---

### 5. ⏱️ Time Entries

**Purpose:** Time tracking and billing

| Field Name | Type | Required | Description |
|------------|------|----------|-------------|
| Matter | Link to Records | Yes | Link to Matters table |
| Attorney | Link to Records | Yes | Link to Attorneys table |
| Date | Date | Yes | Work date |
| Hours | Number | Yes | Hours worked (decimal) |
| Rate | Currency | Yes | Hourly rate |
| Amount | Formula | Auto | Formula: Hours * Rate |
| Description | Long Text | Yes | Work description |
| Billable | Checkbox | Yes | Billable to client |
| Billed | Checkbox | No | Included in invoice |
| Invoice | Link to Records | No | Link to Invoices table |
| Created | Created Time | Auto | Record creation timestamp |
| Modified | Last Modified Time | Auto | Last update timestamp |

**Relationships:**
- Linked from Matters (many-to-one)
- Linked from Attorneys (many-to-one)
- Linked to Invoices (many-to-one)

---

### 6. 🧾 Legal Invoices

**Purpose:** Invoice generation and payment tracking

| Field Name | Type | Required | Description |
|------------|------|----------|-------------|
| Invoice Number | Single Line Text | Yes | Unique identifier (INV-YYYY-NNNN) |
| Client | Link to Records | Yes | Link to Clients table |
| Matter | Link to Records | No | Link to Matters table (optional) |
| Invoice Date | Date | Yes | Invoice issue date |
| Due Date | Date | Yes | Payment due date |
| Subtotal | Currency | Yes | Pre-tax amount |
| Tax | Currency | No | Tax amount |
| Total | Formula | Auto | Formula: Subtotal + Tax |
| Amount Paid | Currency | No | Total payments received |
| Balance | Formula | Auto | Formula: Total - AmountPaid |
| Status | Single Select | Yes | Draft, Sent, Paid, Overdue, Void |
| Time Entries | Link to Records | No | Link to Time Entries table |
| Notes | Long Text | No | Invoice notes |
| Created | Created Time | Auto | Record creation timestamp |
| Modified | Last Modified Time | Auto | Last update timestamp |

**Relationships:**
- Linked from Clients (many-to-one)
- Linked from Matters (many-to-one, optional)
- Linked to Time Entries (one-to-many)

---

### 7. 🏦 Trust Transactions

**Purpose:** IOLTA/Trust accounting

| Field Name | Type | Required | Description |
|------------|------|----------|-------------|
| Client | Link to Records | Yes | Link to Clients table |
| Transaction Date | Date | Yes | Transaction date |
| Type | Single Select | Yes | Deposit, Withdrawal, Transfer |
| Amount | Currency | Yes | Transaction amount |
| Running Balance | Currency | No | Balance after transaction |
| Description | Long Text | Yes | Transaction details |
| Check Number | Single Line Text | No | Check/reference number |
| Reconciled | Checkbox | No | Bank reconciliation status |
| Reconciliation Date | Date | No | Date reconciled |
| Created | Created Time | Auto | Record creation timestamp |
| Modified | Last Modified Time | Auto | Last update timestamp |

**Relationships:**
- Linked from Clients (many-to-one)

---

### 8. 📞 Communications Log

**Purpose:** Client/matter communication tracking

| Field Name | Type | Required | Description |
|------------|------|----------|-------------|
| Matter | Link to Records | Yes | Link to Matters table |
| Client | Link to Records | Yes | Link to Clients table |
| Type | Single Select | Yes | Email, Phone, Meeting, Letter |
| Subject | Single Line Text | Yes | Communication subject |
| Date | Date | Yes | Communication date |
| Duration | Number | No | Duration in minutes |
| Attorney | Link to Records | Yes | Link to Attorneys table |
| Summary | Long Text | Yes | Communication summary |
| Follow Up Required | Checkbox | No | Needs follow-up |
| Follow Up Date | Date | No | Scheduled follow-up |
| Transcribed | Checkbox | No | Transcription available |
| Transcript | Long Text | No | Call transcript |
| Created | Created Time | Auto | Record creation timestamp |
| Modified | Last Modified Time | Auto | Last update timestamp |

**Relationships:**
- Linked from Matters (many-to-one)
- Linked from Clients (many-to-one)
- Linked from Attorneys (many-to-one)

---

### 9. 👨‍⚖️ Attorneys

**Purpose:** Attorney/user management

| Field Name | Type | Required | Description |
|------------|------|----------|-------------|
| Name | Single Line Text | Yes | Full name |
| Email | Email | Yes | Email address (login) |
| Phone | Phone | No | Phone number |
| Role | Single Select | Yes | Attorney, Paralegal, Admin, Support |
| Permissions | Multiple Select | No | Access permissions |
| Active | Checkbox | Yes | Active user |
| Hourly Rate | Currency | No | Default billing rate |
| Bar Number | Single Line Text | No | Bar association number |
| Jurisdiction | Single Line Text | No | Licensed jurisdictions |
| Created | Created Time | Auto | Record creation timestamp |
| Modified | Last Modified Time | Auto | Last update timestamp |

**Relationships:**
- Linked to Matters (one-to-many)
- Linked to Deadlines (one-to-many)
- Linked to Time Entries (one-to-many)
- Linked to Communications (one-to-many)

---

### 10. 📋 Audit Logs

**Purpose:** System activity tracking

| Field Name | Type | Required | Description |
|------------|------|----------|-------------|
| User | Link to Records | Yes | Link to Attorneys table |
| Action | Single Select | Yes | Create, Read, Update, Delete |
| Entity Type | Single Select | Yes | Matter, Client, Document, etc. |
| Entity ID | Single Line Text | Yes | Record ID affected |
| Timestamp | Created Time | Auto | Action timestamp |
| Before | Long Text | No | State before change (JSON) |
| After | Long Text | No | State after change (JSON) |
| IP Address | Single Line Text | No | User IP address |
| User Agent | Single Line Text | No | Browser/client info |

**Relationships:**
- Linked from Attorneys (many-to-one)

---

## Field Type Mappings

### Airtable → TypeScript Conversion

| Airtable Type | TypeScript Type | Notes |
|---------------|----------------|--------|
| Single Line Text | `string` | Plain text |
| Long Text | `string` | Multiline text, markdown |
| Email | `string` | Email validation |
| Phone | `string` | Phone formatting |
| URL | `string` | URL validation |
| Number | `number` | Numeric values |
| Currency | `number` | Stored as cents, display as dollars |
| Date | `string` | ISO 8601 format (YYYY-MM-DD) |
| Checkbox | `boolean` | True/false |
| Single Select | `string` | One option from list |
| Multiple Select | `string[]` | Array of options |
| Link to Records | `string[]` | Array of record IDs |
| Formula | varies | Read-only computed value |
| Created Time | `string` | ISO 8601 timestamp |
| Last Modified Time | `string` | ISO 8601 timestamp |

---

## Filter Formulas

### Common Airtable Formulas

**Active clients:**
```
{Status} = 'Active'
```

**Matters for specific client:**
```
FIND('rec123abc', ARRAYJOIN({Client}))
```

**Upcoming deadlines (next 7 days):**
```
AND(
  IS_AFTER({Due Date}, TODAY()),
  IS_BEFORE({Due Date}, DATEADD(TODAY(), 7, 'days'))
)
```

**Unbilled time entries:**
```
AND({Billable} = TRUE(), {Billed} = FALSE())
```

**Overdue invoices:**
```
AND(
  {Status} = 'Sent',
  IS_BEFORE({Due Date}, TODAY()),
  {Balance} > 0
)
```

---

## API Response Format

All Airtable responses are normalized to:

```typescript
interface AirtableResponse<T> {
  records: Array<{
    id: string;              // Airtable record ID (rec...)
    fields: T;               // Typed field data
    createdTime?: string;    // ISO 8601 timestamp
  }>;
  offset?: string;           // Pagination cursor
}
```

---

## Environment Variables

```bash
AIRTABLE_API_KEY=keyXXXXXXXXXXXXXX
LEGAL_BASE_ID=appXXXXXXXXXXXXXX
```

---

## Best Practices

1. **Always use filterByFormula** for efficient queries
2. **Paginate large result sets** using offset
3. **Cache frequently accessed data** (5-minute stale time)
4. **Validate before write** using TypeScript types
5. **Handle rate limits** (5 requests/second)
6. **Use batch operations** for bulk updates
7. **Normalize linked records** to arrays of IDs
8. **Transform currency fields** (cents ↔ dollars)
9. **Format dates consistently** (ISO 8601)
10. **Log all write operations** to Audit Logs

---

**Maintained by:** LegalFlow Development Team
**Questions?** Refer to `docs/legalflow-audit.md` and `server/modules/legal/legalAirtable.ts`
