# LegalFlow API Reference v2.0

**Complete REST API Documentation**

Enterprise legal practice management with 150+ endpoints covering all aspects of legal operations.

## Table of Contents

- [Overview](#overview)
- [Authentication](#authentication)
- [Base URL](#base-url)
- [Response Format](#response-format)
- [Error Handling](#error-handling)
- [Rate Limiting](#rate-limiting)
- [Endpoints](#endpoints)
  - [Clients](#clients-api)
  - [Matters](#matters-api)
  - [Time Entries](#time-entries-api)
  - [Billing & Invoices](#billing--invoices-api)
  - [Trust Accounting](#trust-accounting-api)
  - [Documents](#documents-api)
  - [Calendar & Events](#calendar--events-api)
  - [Communications](#communications-api)
  - [Tasks](#tasks-api)
  - [AI Operations](#ai-operations-api)
  - [Conflict Checks](#conflict-checks-api)
  - [Reports & Analytics](#reports--analytics-api)

---

## Overview

The LegalFlow API is a comprehensive RESTful API for managing all aspects of legal practice operations. It provides enterprise-level features including:

- Complete client and matter lifecycle management
- IOLTA-compliant trust accounting
- AI-powered document analysis and insights
- Multi-channel communication tracking
- Automated conflict checking
- Advanced reporting and analytics

**Version**: 2.0.0
**Protocol**: HTTPS
**Format**: JSON
**Authentication**: JWT Bearer Token

---

## Authentication

All API endpoints (except authentication endpoints) require a valid JWT bearer token.

### Obtaining a Token

```http
POST /api/legal/auth/login
Content-Type: application/json

{
  "email": "user@firm.com",
  "password": "password123"
}
```

**Response**:
```json
{
  "success": true,
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "refreshToken": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expiresIn": 3600
}
```

### Using the Token

Include the token in the Authorization header:

```http
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

---

## Base URL

```
Production: https://api.legalflow.com/api/legal
Staging: https://staging.legalflow.com/api/legal
Development: http://localhost:3000/api/legal
```

---

## Response Format

### Success Response

All successful responses follow this format:

```json
{
  "success": true,
  "data": { ... },
  "message": "Operation completed successfully"
}
```

### Paginated Response

```json
{
  "success": true,
  "data": [...],
  "pagination": {
    "total": 150,
    "page": 1,
    "limit": 20,
    "pages": 8
  }
}
```

---

## Error Handling

### Error Response Format

```json
{
  "success": false,
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request parameters",
    "details": [
      {
        "field": "email",
        "message": "Invalid email format"
      }
    ]
  }
}
```

### HTTP Status Codes

- `200 OK` - Request successful
- `201 Created` - Resource created successfully
- `204 No Content` - Successful deletion
- `400 Bad Request` - Invalid request parameters
- `401 Unauthorized` - Missing or invalid authentication
- `403 Forbidden` - Insufficient permissions
- `404 Not Found` - Resource not found
- `409 Conflict` - Resource conflict (duplicate)
- `422 Unprocessable Entity` - Validation error
- `429 Too Many Requests` - Rate limit exceeded
- `500 Internal Server Error` - Server error

---

## Rate Limiting

API requests are rate-limited to ensure fair usage:

- **Standard**: 1000 requests/hour
- **Premium**: 5000 requests/hour
- **Enterprise**: Unlimited

Rate limit headers are included in all responses:

```http
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 999
X-RateLimit-Reset: 1609459200
```

---

## Endpoints

## Clients API

### List Clients

```http
GET /clients
```

**Query Parameters**:
- `query` (string) - Search query for client name/email/number
- `status` (string) - Filter by status: `active`, `inactive`, `prospective`, `former`
- `clientType` (string) - Filter by type: `individual`, `business`, `government`
- `limit` (number) - Results per page (default: 20, max: 100)
- `offset` (number) - Offset for pagination (default: 0)
- `sortBy` (string) - Sort field: `name`, `created`, `updated`
- `sortOrder` (string) - Sort order: `asc`, `desc`

**Response**:
```json
{
  "success": true,
  "data": [
    {
      "id": "550e8400-e29b-41d4-a716-446655440000",
      "clientNumber": "CL-2024-001",
      "clientType": "individual",
      "status": "active",
      "firstName": "John",
      "lastName": "Doe",
      "email": "john.doe@email.com",
      "phone": "(555) 123-4567",
      "createdAt": "2024-01-15T10:30:00Z"
    }
  ],
  "pagination": {
    "total": 150,
    "limit": 20,
    "offset": 0
  }
}
```

### Get Client by ID

```http
GET /clients/:id
```

**Response**:
```json
{
  "success": true,
  "data": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "clientNumber": "CL-2024-001",
    "clientType": "individual",
    "status": "active",
    "firstName": "John",
    "lastName": "Doe",
    "email": "john.doe@email.com",
    "phone": "(555) 123-4567",
    "address1": "123 Main St",
    "city": "New York",
    "state": "NY",
    "zipCode": "10001",
    "defaultBillingRate": 350.00,
    "paymentTerms": 30,
    "portalEnabled": true,
    "conflictCheckCompleted": true,
    "conflictCheckDate": "2024-01-15T09:00:00Z",
    "aiRiskScore": 15.5,
    "createdAt": "2024-01-15T10:30:00Z",
    "updatedAt": "2024-03-20T14:15:00Z"
  }
}
```

### Create Client

```http
POST /clients
Content-Type: application/json

{
  "clientType": "individual",
  "firstName": "Jane",
  "lastName": "Smith",
  "email": "jane.smith@email.com",
  "phone": "(555) 987-6543",
  "address1": "456 Oak Ave",
  "city": "Los Angeles",
  "state": "CA",
  "zipCode": "90001",
  "defaultBillingRate": 400.00,
  "autoGenerateClientNumber": true
}
```

**Response**: Returns created client with generated `clientNumber`

### Update Client

```http
PUT /clients/:id
Content-Type: application/json

{
  "phone": "(555) 999-8888",
  "email": "jane.smith.new@email.com",
  "status": "active"
}
```

### Delete Client

```http
DELETE /clients/:id?hard=false
```

**Query Parameters**:
- `hard` (boolean) - Permanently delete vs soft delete (default: false)

**Response**: `204 No Content`

### Get Client Matters

```http
GET /clients/:id/matters
```

Returns all matters associated with the client.

### Get Client Billing History

```http
GET /clients/:id/billing
```

Returns complete billing history including invoices and payments.

### Get Client Documents

```http
GET /clients/:id/documents
```

Returns all documents associated with the client.

### Get Client Communications

```http
GET /clients/:id/communications
```

Returns all communications with the client.

### Get Client Statistics

```http
GET /clients/:id/stats
```

**Response**:
```json
{
  "success": true,
  "data": {
    "totalMatters": 5,
    "activeMatters": 3,
    "totalBilled": 45000.00,
    "totalPaid": 40000.00,
    "totalOutstanding": 5000.00,
    "trustBalance": 10000.00,
    "lastActivity": "2024-03-20T14:15:00Z"
  }
}
```

### Run Conflict Check

```http
POST /clients/:id/conflict-check
```

Performs automated conflict check for the client.

### Enable Portal Access

```http
POST /clients/:id/portal/enable
Content-Type: application/json

{
  "email": "client@email.com",
  "password": "securePassword123",
  "sendInvitation": true
}
```

### Get AI Client Profile

```http
GET /clients/:id/ai/profile
```

Returns AI-generated client profile with insights.

### Get AI Risk Score

```http
GET /clients/:id/ai/risk-score
```

Returns AI-calculated risk score (0-100).

---

## Matters API

### List Matters

```http
GET /matters
```

**Query Parameters**:
- `query` (string) - Search query
- `clientId` (UUID) - Filter by client
- `status` (string) - Filter by status
- `practiceArea` (string) - Filter by practice area
- `responsibleAttorneyId` (UUID) - Filter by attorney
- `openDateFrom` (date) - Filter by open date range
- `openDateTo` (date) - Filter by open date range
- `limit` (number) - Results per page
- `offset` (number) - Pagination offset
- `sortBy` (string) - Sort field
- `sortOrder` (string) - Sort order

### Create Matter

```http
POST /matters
Content-Type: application/json

{
  "clientId": "550e8400-e29b-41d4-a716-446655440000",
  "name": "Smith v. ABC Corporation",
  "description": "Employment discrimination case",
  "practiceArea": "Employment Law",
  "matterType": "Litigation",
  "status": "active",
  "openDate": "2024-01-15",
  "billingType": "hourly",
  "billingRate": 400.00,
  "responsibleAttorneyId": "660e8400-e29b-41d4-a716-446655440000",
  "autoGenerateMatterNumber": true
}
```

### Update Matter

```http
PUT /matters/:id
```

### Close Matter

```http
POST /matters/:id/close
Content-Type: application/json

{
  "closeDate": "2024-03-20",
  "closingNotes": "Case settled favorably",
  "outcome": "settled"
}
```

### Reopen Matter

```http
POST /matters/:id/reopen
Content-Type: application/json

{
  "notes": "New developments require reopening"
}
```

### Get Matter Financials

```http
GET /matters/:id/financials
```

**Response**:
```json
{
  "success": true,
  "data": {
    "totalBilled": 25000.00,
    "totalPaid": 20000.00,
    "totalOutstanding": 5000.00,
    "unbilledTime": 3500.00,
    "unbilledExpenses": 500.00,
    "budgetAmount": 50000.00,
    "budgetUsed": 28000.00,
    "budgetRemaining": 22000.00,
    "profitability": {
      "revenue": 25000.00,
      "costs": 8000.00,
      "profit": 17000.00,
      "margin": 68.0
    }
  }
}
```

### Get AI Matter Summary

```http
GET /matters/:id/ai/summary
```

Returns AI-generated summary of matter status and developments.

### Get AI Outcome Prediction

```http
GET /matters/:id/ai/outcome-prediction
```

Returns AI prediction of likely case outcome.

### Get AI Next Steps

```http
GET /matters/:id/ai/next-steps
```

Returns AI-recommended next actions.

---

## Time Entries API

### Create Time Entry

```http
POST /time-entries
Content-Type: application/json

{
  "matterId": "550e8400-e29b-41d4-a716-446655440000",
  "userId": "660e8400-e29b-41d4-a716-446655440000",
  "date": "2024-03-20",
  "hours": 2.5,
  "description": "Research case law on employment discrimination",
  "activityCode": "L100",
  "billable": true,
  "rate": 400.00
}
```

### Start Timer

```http
POST /timers/start
Content-Type: application/json

{
  "matterId": "550e8400-e29b-41d4-a716-446655440000",
  "userId": "660e8400-e29b-41d4-a716-446655440000",
  "description": "Client consultation"
}
```

### Stop Timer

```http
POST /timers/:id/stop
```

### Get Active Timers

```http
GET /timers/active?userId={userId}
```

### Voice to Time Entry

```http
POST /time-entries/voice
Content-Type: application/json

{
  "matterId": "550e8400-e29b-41d4-a716-446655440000",
  "userId": "660e8400-e29b-41d4-a716-446655440000",
  "audioTranscript": "Spent two and a half hours researching employment law precedents",
  "generateDescription": true
}
```

### AI Suggest Activity Code

```http
GET /time-entries/ai/suggest-code?description=Research%20case%20law
```

### Get Unbilled Time

```http
GET /time-entries/unbilled/:matterId
```

### Get Productivity Metrics

```http
GET /productivity/:userId?fromDate=2024-01-01&toDate=2024-03-31
```

---

## Billing & Invoices API

### Create Invoice

```http
POST /invoices
Content-Type: application/json

{
  "clientId": "550e8400-e29b-41d4-a716-446655440000",
  "matterId": "660e8400-e29b-41d4-a716-446655440000",
  "invoiceDate": "2024-03-20",
  "dueDate": "2024-04-19",
  "includeTimeEntries": true,
  "includeExpenses": true,
  "timeEntryIds": ["...", "..."],
  "expenseIds": ["...", "..."],
  "taxRate": 8.5,
  "discount": 0
}
```

### Approve Invoice

```http
POST /invoices/:id/approve
```

### Send Invoice

```http
POST /invoices/:id/send
Content-Type: application/json

{
  "recipients": ["client@email.com", "billing@client.com"],
  "subject": "Invoice #INV-2024-001",
  "message": "Please find attached your invoice."
}
```

### Generate PDF

```http
GET /invoices/:id/pdf
```

Returns invoice PDF download URL.

### Record Payment

```http
POST /payments
Content-Type: application/json

{
  "clientId": "550e8400-e29b-41d4-a716-446655440000",
  "invoiceId": "770e8400-e29b-41d4-a716-446655440000",
  "amount": 5000.00,
  "paymentDate": "2024-03-20",
  "paymentMethod": "credit_card",
  "referenceNumber": "TXN-12345"
}
```

### Apply Trust Funds

```http
POST /invoices/:id/apply-trust
Content-Type: application/json

{
  "amount": 2000.00
}
```

### Process Online Payment

```http
POST /payments/online
Content-Type: application/json

{
  "invoiceId": "770e8400-e29b-41d4-a716-446655440000",
  "paymentMethodId": "pm_1234567890"
}
```

### Get Aging Report

```http
GET /reports/aging?asOfDate=2024-03-20
```

### Get Realization Rate

```http
GET /reports/realization?fromDate=2024-01-01&toDate=2024-03-31
```

---

## Trust Accounting API

### Get Trust Accounts

```http
GET /trust-accounts
```

### Create Trust Account

```http
POST /trust-accounts
Content-Type: application/json

{
  "accountName": "IOLTA Trust Account",
  "accountNumber": "123456789",
  "bankName": "First National Bank",
  "routingNumber": "987654321",
  "accountType": "IOLTA"
}
```

### Deposit to Trust

```http
POST /trust-accounts/:id/deposit
Content-Type: application/json

{
  "clientId": "550e8400-e29b-41d4-a716-446655440000",
  "amount": 10000.00,
  "transactionDate": "2024-03-20",
  "description": "Retainer deposit",
  "referenceNumber": "CHK-12345"
}
```

### Withdraw from Trust

```http
POST /trust-accounts/:id/withdraw
Content-Type: application/json

{
  "clientId": "550e8400-e29b-41d4-a716-446655440000",
  "amount": 2000.00,
  "transactionDate": "2024-03-20",
  "description": "Fee payment for Invoice INV-2024-001",
  "payee": "Law Firm Name",
  "invoiceId": "770e8400-e29b-41d4-a716-446655440000"
}
```

### Get Client Trust Balance

```http
GET /clients/:id/trust-balance
```

### Get Client Trust Ledger

```http
GET /clients/:id/trust-ledger
```

### Reconcile Trust Account

```http
POST /trust-accounts/:id/reconcile
Content-Type: application/json

{
  "bankBalance": 125000.00,
  "statementDate": "2024-03-31"
}
```

### Three-Way Reconciliation

```http
GET /trust-accounts/:id/three-way
```

Returns three-way reconciliation report (bank balance, client ledger, account balance).

### Get IOLTA Compliance Status

```http
GET /trust-accounts/:id/compliance
```

---

## Documents API

### Upload Document

```http
POST /documents/upload
Content-Type: multipart/form-data

file: [binary]
clientId: "550e8400-e29b-41d4-a716-446655440000"
matterId: "660e8400-e29b-41d4-a716-446655440000"
name: "Employment Contract"
documentType: "contract"
category: "agreements"
extractText: true
generateSummary: true
```

### Search Documents

```http
GET /documents?query=employment&matterId={id}&limit=20
```

### Download Document

```http
GET /documents/:id/download
```

### Create Document Version

```http
POST /documents/:id/version
Content-Type: multipart/form-data

file: [binary]
```

### Send for E-Signature

```http
POST /documents/:id/signature
Content-Type: application/json

{
  "signers": [
    {
      "name": "John Doe",
      "email": "john@email.com",
      "role": "Client"
    }
  ],
  "message": "Please sign this agreement"
}
```

### Check Signature Status

```http
GET /documents/:id/signature-status
```

### AI Extract Key Terms

```http
POST /documents/:id/ai/extract-key-terms
```

### AI Classify Document

```http
POST /documents/:id/ai/classify
```

### Semantic Search

```http
GET /documents/search/semantic?q=force%20majeure%20clauses&limit=10
```

### Create Template

```http
POST /templates
Content-Type: application/json

{
  "name": "Employment Agreement Template",
  "category": "agreements",
  "practiceArea": "Employment Law",
  "content": "{{client_name}} hereby agrees...",
  "mergeFields": ["client_name", "start_date", "salary"],
  "outputFormat": "docx"
}
```

### Generate from Template

```http
POST /templates/:id/generate
Content-Type: application/json

{
  "matterId": "660e8400-e29b-41d4-a716-446655440000",
  "mergeData": {
    "client_name": "John Doe",
    "start_date": "2024-04-01",
    "salary": "$75,000"
  },
  "outputFormat": "pdf"
}
```

---

## Calendar & Events API

### Create Event

```http
POST /events
Content-Type: application/json

{
  "matterId": "660e8400-e29b-41d4-a716-446655440000",
  "title": "Deposition - John Doe",
  "eventType": "deposition",
  "startDate": "2024-04-15T10:00:00Z",
  "endDate": "2024-04-15T12:00:00Z",
  "location": "Law Offices, Conference Room A",
  "isDeadline": false,
  "priority": "high",
  "attendees": [
    {"email": "attorney@firm.com", "name": "Attorney Name"}
  ]
}
```

### Create Recurring Events

```http
POST /events/recurring
Content-Type: application/json

{
  "title": "Weekly Team Meeting",
  "eventType": "meeting",
  "startDate": "2024-04-01T14:00:00Z",
  "endDate": "2024-04-01T15:00:00Z",
  "recurrenceRule": "FREQ=WEEKLY;BYDAY=MO",
  "recurrenceEndDate": "2024-12-31"
}
```

### Calculate Deadline

```http
POST /deadlines/calculate
Content-Type: application/json

{
  "matterId": "660e8400-e29b-41d4-a716-446655440000",
  "jurisdiction": "New York",
  "triggerEvent": "complaint_served",
  "triggerDate": "2024-03-15",
  "ruleNumber": "CPLR 3012"
}
```

Returns calculated deadline based on court rules.

### Get Upcoming Deadlines

```http
GET /deadlines/upcoming?daysAhead=30&priority=high
```

### Check Calendar Conflicts

```http
POST /events/conflicts
Content-Type: application/json

{
  "userId": "660e8400-e29b-41d4-a716-446655440000",
  "startDate": "2024-04-15T10:00:00Z",
  "endDate": "2024-04-15T12:00:00Z"
}
```

### Extract Deadlines from Document

```http
POST /documents/:id/extract-deadlines
Content-Type: application/json

{
  "documentText": "Defendant must respond within 21 days..."
}
```

### Create Court Rule

```http
POST /court-rules
Content-Type: application/json

{
  "jurisdiction": "New York",
  "court": "Supreme Court",
  "ruleName": "Answer to Complaint",
  "ruleNumber": "CPLR 3012(a)",
  "triggerEvent": "complaint_served",
  "daysToAdd": 20,
  "dayType": "calendar",
  "direction": "after"
}
```

---

## Communications API

### Log Email

```http
POST /communications/email
Content-Type: application/json

{
  "matterId": "660e8400-e29b-41d4-a716-446655440000",
  "direction": "outbound",
  "from": "attorney@firm.com",
  "to": ["client@email.com"],
  "subject": "Case Update",
  "body": "Dear Client, I wanted to update you...",
  "communicatedAt": "2024-03-20T14:30:00Z"
}
```

### Log Phone Call

```http
POST /communications/call
Content-Type: application/json

{
  "matterId": "660e8400-e29b-41d4-a716-446655440000",
  "direction": "inbound",
  "from": "client@email.com",
  "subject": "Case status inquiry",
  "duration": 900,
  "communicatedAt": "2024-03-20T10:00:00Z"
}
```

### Search Communications

```http
GET /communications?matterId={id}&type=email&fromDate=2024-01-01
```

### Get Communication Thread

```http
GET /communications/thread/:threadId
```

### Generate AI Summary

```http
POST /communications/:id/ai/summary
```

### Extract Action Items

```http
POST /communications/:id/ai/action-items
```

### Analyze Sentiment

```http
POST /communications/:id/ai/sentiment
```

### Sync Emails

```http
POST /communications/sync-emails
Content-Type: application/json

{
  "provider": "gmail",
  "fromDate": "2024-03-01",
  "toDate": "2024-03-20"
}
```

---

## Tasks API

### Create Task

```http
POST /tasks
Content-Type: application/json

{
  "matterId": "660e8400-e29b-41d4-a716-446655440000",
  "title": "Review discovery documents",
  "description": "Review 50 pages of discovery",
  "assignedTo": "660e8400-e29b-41d4-a716-446655440000",
  "dueDate": "2024-03-25T17:00:00Z",
  "priority": "high",
  "estimatedMinutes": 120
}
```

### Create Subtask

```http
POST /tasks/:id/subtask
Content-Type: application/json

{
  "title": "Organize documents by category",
  "estimatedMinutes": 30
}
```

### Assign Task

```http
POST /tasks/:id/assign
Content-Type: application/json

{
  "userId": "770e8400-e29b-41d4-a716-446655440000"
}
```

### Complete Task

```http
POST /tasks/:id/complete
Content-Type: application/json

{
  "actualMinutes": 135
}
```

### Get Kanban Board

```http
GET /tasks/kanban?matterId={id}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "pending": [...],
    "in_progress": [...],
    "completed": [...]
  }
}
```

### Generate AI Tasks

```http
POST /matters/:id/tasks/generate
```

Generates AI-recommended tasks for the matter.

---

## AI Operations API

### Summarize Document

```http
POST /ai/document/summarize
Content-Type: application/json

{
  "documentId": "880e8400-e29b-41d4-a716-446655440000",
  "summaryType": "executive",
  "maxLength": 500
}
```

### Review Contract

```http
POST /ai/contract/review
Content-Type: application/json

{
  "documentId": "880e8400-e29b-41d4-a716-446655440000",
  "reviewType": "comprehensive",
  "focusAreas": ["termination", "liability", "indemnification"]
}
```

### Conduct Legal Research

```http
POST /ai/research
Content-Type: application/json

{
  "query": "employment discrimination hostile work environment",
  "jurisdiction": "New York",
  "practiceArea": "Employment Law",
  "depth": "comprehensive"
}
```

### Generate Document

```http
POST /ai/document/generate
Content-Type: application/json

{
  "matterId": "660e8400-e29b-41d4-a716-446655440000",
  "documentType": "demand_letter",
  "context": "Employment discrimination case",
  "tone": "professional"
}
```

### Generate Motion

```http
POST /ai/motion/generate
Content-Type: application/json

{
  "matterId": "660e8400-e29b-41d4-a716-446655440000",
  "motionType": "motion_to_dismiss",
  "grounds": ["lack_of_jurisdiction", "failure_to_state_claim"]
}
```

### Estimate Settlement

```http
POST /ai/matter/settlement
Content-Type: application/json

{
  "matterId": "660e8400-e29b-41d4-a716-446655440000",
  "factors": {
    "damages": 100000,
    "liability": "strong",
    "jurisdiction": "plaintiff_friendly"
  }
}
```

---

## Conflict Checks API

### Perform Conflict Check

```http
POST /conflicts/check
Content-Type: application/json

{
  "checkType": "new_client",
  "clientId": "550e8400-e29b-41d4-a716-446655440000",
  "searchTerms": ["John Doe", "ABC Corporation", "Smith Matter"]
}
```

### Update Conflict Status

```http
PUT /conflicts/:id/status
Content-Type: application/json

{
  "status": "waived",
  "resolution": "Client provided written waiver"
}
```

### Record Waiver

```http
POST /conflicts/:id/waiver
Content-Type: application/json

{
  "clientId": "550e8400-e29b-41d4-a716-446655440000",
  "waiverDocumentId": "990e8400-e29b-41d4-a716-446655440000",
  "waiverDate": "2024-03-20"
}
```

### Generate Waiver Document

```http
GET /conflicts/:id/waiver/generate?clientId={id}
```

### Deep AI Analysis

```http
POST /conflicts/:id/ai/deep-analysis
```

Performs comprehensive AI analysis of potential conflicts.

---

## Reports & Analytics API

### Generate Aging Report

```http
GET /reports/aging?asOfDate=2024-03-31
```

### Generate Productivity Report

```http
GET /reports/productivity?fromDate=2024-01-01&toDate=2024-03-31
```

### Generate Profitability Report

```http
GET /reports/profitability?fromDate=2024-01-01&toDate=2024-03-31
```

### Generate Client Report

```http
GET /reports/client/:clientId?fromDate=2024-01-01&toDate=2024-03-31
```

### Generate Trust Account Report

```http
GET /reports/trust-account/:accountId?fromDate=2024-01-01&toDate=2024-03-31
```

### Build Custom Report

```http
POST /reports/custom
Content-Type: application/json

{
  "name": "Matter Profitability by Practice Area",
  "dataSource": "matters",
  "filters": {
    "status": "closed",
    "closeDate": {"from": "2024-01-01", "to": "2024-03-31"}
  },
  "groupBy": "practiceArea",
  "metrics": ["totalBilled", "totalPaid", "profitMargin"],
  "sortBy": "profitMargin",
  "sortOrder": "desc"
}
```

### Export Report

```http
POST /reports/export
Content-Type: application/json

{
  "reportData": {...},
  "format": "pdf",
  "options": {
    "includeCharts": true,
    "pageSize": "letter",
    "orientation": "portrait"
  }
}
```

### Schedule Report

```http
POST /reports/schedule
Content-Type: application/json

{
  "reportType": "aging",
  "schedule": "monthly",
  "dayOfMonth": 1,
  "time": "09:00",
  "recipients": ["billing@firm.com"],
  "format": "pdf"
}
```

---

## Webhooks

LegalFlow supports webhooks for real-time event notifications.

### Webhook Events

- `client.created`
- `client.updated`
- `matter.created`
- `matter.closed`
- `invoice.created`
- `invoice.sent`
- `invoice.paid`
- `payment.received`
- `document.uploaded`
- `document.signed`
- `deadline.approaching`
- `task.created`
- `task.completed`
- `conflict.detected`

### Webhook Payload

```json
{
  "event": "invoice.paid",
  "timestamp": "2024-03-20T14:30:00Z",
  "data": {
    "invoiceId": "770e8400-e29b-41d4-a716-446655440000",
    "invoiceNumber": "INV-2024-001",
    "amount": 5000.00,
    "paymentDate": "2024-03-20"
  }
}
```

---

## SDK Examples

### JavaScript/TypeScript

```typescript
import { LegalFlowClient } from '@legalflow/sdk';

const client = new LegalFlowClient({
  apiKey: 'your-api-key',
  environment: 'production'
});

// Create a client
const newClient = await client.clients.create({
  clientType: 'individual',
  firstName: 'John',
  lastName: 'Doe',
  email: 'john@email.com'
});

// Create a matter
const matter = await client.matters.create({
  clientId: newClient.id,
  name: 'Smith v. ABC Corp',
  practiceArea: 'Employment Law',
  billingType: 'hourly'
});

// Create time entry
await client.timeEntries.create({
  matterId: matter.id,
  hours: 2.5,
  description: 'Client consultation',
  rate: 400.00
});
```

### Python

```python
from legalflow import LegalFlowClient

client = LegalFlowClient(api_key='your-api-key')

# Create a client
new_client = client.clients.create(
    client_type='individual',
    first_name='John',
    last_name='Doe',
    email='john@email.com'
)

# Create matter
matter = client.matters.create(
    client_id=new_client['id'],
    name='Smith v. ABC Corp',
    practice_area='Employment Law',
    billing_type='hourly'
)
```

---

## Support

**Documentation**: https://docs.legalflow.com
**API Status**: https://status.legalflow.com
**Support Email**: api-support@legalflow.com
**Developer Portal**: https://developers.legalflow.com

---

**Version**: 2.0.0
**Last Updated**: 2026-01-04
**License**: Proprietary
