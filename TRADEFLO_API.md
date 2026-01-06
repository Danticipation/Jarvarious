# TradeFlo API Documentation

> AI-Native Field Service Management Platform - Complete API Reference

## Table of Contents
- [Overview](#overview)
- [Authentication](#authentication)
- [Core APIs](#core-apis)
- [Workflow APIs](#workflow-apis)
- [Data Models](#data-models)
- [Error Handling](#error-handling)
- [Rate Limiting](#rate-limiting)

## Overview

TradeFlo is a production-ready field service management platform with full ServiceTitan feature parity plus AI differentiation. All APIs follow RESTful principles with JWT authentication and multi-tenant isolation.

**Base URL:** `/api/tradeflo`
**Version:** 2.0.0
**Authentication:** JWT Bearer tokens

### Quick Start

```bash
# Register new company + owner account
POST /api/tradeflo/auth/register
{
  "email": "owner@company.com",
  "password": "SecurePass123!",
  "firstName": "John",
  "lastName": "Doe",
  "companyName": "Acme Roofing",
  "businessType": "roofing"
}

# Login
POST /api/tradeflo/auth/login
{
  "email": "owner@company.com",
  "password": "SecurePass123!"
}

# Use access token in all subsequent requests
Authorization: Bearer <access_token>
```

## Authentication

### POST /api/tradeflo/auth/register
Register new company and owner account (14-day trial).

**Request:**
```json
{
  "email": "owner@example.com",
  "password": "SecurePass123!",
  "firstName": "John",
  "lastName": "Doe",
  "phone": "555-123-4567",
  "companyName": "Acme Roofing",
  "businessType": "roofing"
}
```

**Response (201):**
```json
{
  "accessToken": "eyJhbGc...",
  "refreshToken": "eyJhbGc...",
  "expiresIn": 86400,
  "user": {
    "id": "uuid",
    "email": "owner@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": "owner",
    "companyId": "uuid"
  },
  "company": {
    "id": "uuid",
    "name": "Acme Roofing",
    "subscriptionTier": "trial",
    "trialEndsAt": "2026-01-20T00:00:00Z"
  }
}
```

### POST /api/tradeflo/auth/login
Authenticate user with email/password (+ optional MFA).

**Request:**
```json
{
  "email": "owner@example.com",
  "password": "SecurePass123!",
  "mfaCode": "123456"
}
```

**Response (200):**
```json
{
  "accessToken": "eyJhbGc...",
  "refreshToken": "eyJhbGc...",
  "expiresIn": 86400,
  "user": { /* user object */ }
}
```

**Errors:**
- `401`: Invalid credentials or MFA code
- `403`: Account inactive

### POST /api/tradeflo/auth/refresh
Refresh access token using refresh token.

**Request:**
```json
{
  "refreshToken": "eyJhbGc..."
}
```

**Response (200):**
```json
{
  "accessToken": "eyJhbGc...",
  "refreshToken": "eyJhbGc...",
  "expiresIn": 86400,
  "user": { /* user object */ }
}
```

### GET /api/tradeflo/auth/me
Get current authenticated user info.

**Response (200):**
```json
{
  "user": {
    "id": "uuid",
    "email": "owner@example.com",
    "firstName": "John",
    "lastName": "Doe",
    "role": "owner",
    "permissions": ["*"],
    "mfaEnabled": false
  },
  "company": {
    "id": "uuid",
    "name": "Acme Roofing",
    "businessType": "roofing",
    "subscriptionTier": "professional"
  }
}
```

## Core APIs

### Companies API
Manage company settings and configuration.

#### GET /api/tradeflo/companies
Get current user's company.

**Response (200):**
```json
{
  "id": "uuid",
  "name": "Acme Roofing",
  "businessType": "roofing",
  "email": "info@acmeroofing.com",
  "phone": "555-123-4567",
  "timezone": "America/New_York",
  "subscriptionTier": "professional",
  "subscriptionStatus": "active",
  "settings": {
    "features": { /* feature flags */ },
    "notifications": { /* notification prefs */ },
    "branding": { /* colors */ },
    "scheduling": { /* working hours */ },
    "payments": { /* payment methods */ },
    "invoicing": { /* invoice settings */ }
  }
}
```

#### PATCH /api/tradeflo/companies/:id
Update company information (owner/admin only).

**Request:**
```json
{
  "name": "Acme Roofing & Construction",
  "phone": "555-123-4568",
  "website": "https://acmeroofing.com"
}
```

#### PUT /api/tradeflo/companies/:id/settings
Update company settings (deep merge).

**Request:**
```json
{
  "branding": {
    "primaryColor": "#FF6B35"
  },
  "scheduling": {
    "defaultJobDuration": 120
  }
}
```

### Users API
Manage team members and technicians.

#### GET /api/tradeflo/users
List users with filtering.

**Query Parameters:**
- `role`: Filter by role (owner, admin, dispatcher, technician, sales, accountant)
- `status`: Filter by status (active, inactive, suspended)
- `isTechnician`: Filter technicians only
- `query`: Search by name or email
- `limit`: Results per page (default: 50, max: 100)
- `offset`: Pagination offset (default: 0)

**Response (200):**
```json
{
  "users": [
    {
      "id": "uuid",
      "email": "tech@example.com",
      "firstName": "Mike",
      "lastName": "Smith",
      "role": "technician",
      "isTechnician": true,
      "hourlyRate": 45.00,
      "certifications": ["EPA 608", "OSHA 10"],
      "skills": ["roof-installation", "roof-repair"]
    }
  ],
  "pagination": {
    "total": 10,
    "limit": 50,
    "offset": 0,
    "hasMore": false
  }
}
```

#### POST /api/tradeflo/users
Create new user (admin/owner only).

**Request:**
```json
{
  "email": "tech@example.com",
  "password": "SecurePass123!",
  "firstName": "Mike",
  "lastName": "Smith",
  "phone": "555-234-5678",
  "role": "technician",
  "isTechnician": true,
  "hourlyRate": 45.00,
  "certifications": ["EPA 608"],
  "skills": ["roof-installation"]
}
```

#### POST /api/tradeflo/users/:id/mfa/enable
Enable MFA for user (returns QR code for authenticator app).

**Response (200):**
```json
{
  "secret": "JBSWY3DPEHPK3PXP",
  "qrCode": "otpauth://totp/TradeFlo:user@example.com?secret=...",
  "backupCodes": ["12345678", "23456789", ...]
}
```

### Customers API
Manage customers and properties.

#### GET /api/tradeflo/customers
List customers with search.

**Query Parameters:**
- `query`: Search name, email, phone, business name
- `customerType`: residential or commercial
- `customerStatus`: active, inactive, blocked
- `limit`, `offset`: Pagination

**Response (200):**
```json
{
  "customers": [
    {
      "id": "uuid",
      "firstName": "Jane",
      "lastName": "Doe",
      "email": "jane@example.com",
      "phone": "555-345-6789",
      "customerType": "residential",
      "totalJobs": 3,
      "totalRevenue": 4500.00,
      "lastJobDate": "2026-01-05T10:00:00Z"
    }
  ],
  "pagination": { /* ... */ }
}
```

#### POST /api/tradeflo/customers
Create customer with primary property.

**Request:**
```json
{
  "firstName": "Jane",
  "lastName": "Doe",
  "email": "jane@example.com",
  "phone": "555-345-6789",
  "customerType": "residential",
  "preferredContactMethod": "email",
  "property": {
    "address": "123 Main St",
    "city": "Springfield",
    "state": "IL",
    "zipCode": "62701",
    "propertyType": "single_family",
    "yearBuilt": 1995,
    "squareFootage": 2400
  }
}
```

#### GET /api/tradeflo/customers/:customerId/properties
List all properties for customer.

#### POST /api/tradeflo/customers/:customerId/properties
Add additional property for customer.

## Workflow APIs

### Pricebook API
Service catalog with Good/Better/Best pricing.

#### GET /api/tradeflo/pricebook
List pricebook items.

**Query Parameters:**
- `query`: Search name, description, SKU
- `category`: Filter by category
- `itemType`: service, material, labor, equipment, fee
- `isActive`: true/false
- `limit`, `offset`: Pagination

**Response (200):**
```json
{
  "items": [
    {
      "id": "uuid",
      "name": "Roof Installation - Asphalt Shingles",
      "category": "Roofing",
      "itemType": "service",
      "unit": "square",
      "priceGood": 250.00,
      "priceBetter": 300.00,
      "priceBest": 375.00,
      "cost": 180.00,
      "laborMinutes": 480,
      "taxable": true,
      "isActive": true
    }
  ],
  "pagination": { /* ... */ }
}
```

#### POST /api/tradeflo/pricebook
Create pricebook item (admin/owner only).

**Request:**
```json
{
  "name": "Roof Installation - Asphalt Shingles",
  "description": "Standard 3-tab asphalt shingle installation",
  "category": "Roofing",
  "itemType": "service",
  "unit": "square",
  "priceGood": 250.00,
  "priceBetter": 300.00,
  "priceBest": 375.00,
  "cost": 180.00,
  "laborMinutes": 480,
  "sku": "ROOF-ASPH-3TAB",
  "taxable": true
}
```

#### POST /api/tradeflo/pricebook/bulk-import
Import up to 500 items at once.

**Request:**
```json
{
  "items": [ /* array of pricebook items */ ],
  "replaceExisting": false
}
```

### Estimates API
Create and manage estimates with approval workflow.

#### GET /api/tradeflo/estimates
List estimates.

**Query Parameters:**
- `customerId`: Filter by customer
- `status`: draft, sent, viewed, approved, rejected, expired
- `minTotal`, `maxTotal`: Filter by amount
- `startDate`, `endDate`: Filter by date range

**Response (200):**
```json
{
  "estimates": [
    {
      "id": "uuid",
      "estimateNumber": "EST-1001",
      "title": "Roof Replacement - 123 Main St",
      "customerId": "uuid",
      "customerName": "Jane Doe",
      "status": "approved",
      "subtotal": 3500.00,
      "taxAmount": 280.00,
      "totalAmount": 3780.00,
      "validUntil": "2026-02-05T00:00:00Z",
      "createdAt": "2026-01-05T10:00:00Z",
      "approvedAt": "2026-01-06T14:30:00Z"
    }
  ],
  "pagination": { /* ... */ }
}
```

#### POST /api/tradeflo/estimates
Create estimate with line items.

**Request:**
```json
{
  "customerId": "uuid",
  "propertyId": "uuid",
  "title": "Roof Replacement - 123 Main St",
  "description": "Complete roof replacement with architectural shingles",
  "validUntil": "2026-02-05T00:00:00Z",
  "lineItems": [
    {
      "pricebookItemId": "uuid",
      "description": "Roof Installation - Architectural Shingles",
      "quantity": 20,
      "unitPrice": 300.00,
      "pricingTier": "better"
    }
  ],
  "discountAmount": 0,
  "discountPercentage": 0,
  "taxRate": 8.0
}
```

**Response (201):**
```json
{
  "id": "uuid",
  "estimateNumber": "EST-1001",
  "status": "draft",
  "subtotal": 6000.00,
  "taxAmount": 480.00,
  "totalAmount": 6480.00,
  "lineItems": [ /* line items */ ]
}
```

#### POST /api/tradeflo/estimates/:id/approve
Approve estimate (optionally convert to job).

**Request:**
```json
{
  "approvalNotes": "Approved by customer via phone",
  "convertToJob": true,
  "scheduledDate": "2026-01-15T08:00:00Z"
}
```

#### POST /api/tradeflo/estimates/:id/send
Mark as sent (triggers email in production).

### Jobs API
Complete job lifecycle management.

#### GET /api/tradeflo/jobs
List jobs with filtering.

**Query Parameters:**
- `customerId`: Filter by customer
- `technicianId`: Filter by assigned technician
- `status`: scheduled, dispatched, in_progress, on_hold, completed, cancelled, invoiced
- `jobType`: installation, repair, maintenance, inspection, emergency, consultation
- `priority`: low, normal, high, urgent
- `startDate`, `endDate`: Filter by scheduled dates

**Response (200):**
```json
{
  "jobs": [
    {
      "id": "uuid",
      "jobNumber": "JOB-1001",
      "title": "Roof Replacement - 123 Main St",
      "customerId": "uuid",
      "customerName": "Jane Doe",
      "status": "scheduled",
      "jobType": "installation",
      "priority": "normal",
      "scheduledStart": "2026-01-15T08:00:00Z",
      "scheduledEnd": "2026-01-15T17:00:00Z"
    }
  ],
  "pagination": { /* ... */ }
}
```

#### POST /api/tradeflo/jobs
Create job with technician assignment.

**Request:**
```json
{
  "customerId": "uuid",
  "propertyId": "uuid",
  "estimateId": "uuid",
  "title": "Roof Replacement - 123 Main St",
  "description": "Complete roof replacement",
  "jobType": "installation",
  "priority": "normal",
  "scheduledStart": "2026-01-15T08:00:00Z",
  "scheduledEnd": "2026-01-15T17:00:00Z",
  "technicianIds": ["uuid1", "uuid2"],
  "specialInstructions": "Customer has dogs - call before arrival"
}
```

#### POST /api/tradeflo/jobs/from-estimate
Convert approved estimate to job.

**Request:**
```json
{
  "estimateId": "uuid",
  "scheduledStart": "2026-01-15T08:00:00Z",
  "scheduledEnd": "2026-01-15T17:00:00Z",
  "technicianIds": ["uuid1"],
  "specialInstructions": "Call customer 30 min before arrival"
}
```

#### POST /api/tradeflo/jobs/:id/status
Update job status (workflow transition).

**Request:**
```json
{
  "status": "in_progress",
  "notes": "Arrived on site, starting work"
}
```

**Status Transitions:**
- `scheduled` → `dispatched` → `in_progress` → `completed` → `invoiced`
- Auto-tracks: `actualStart`, `actualEnd`, `completedBy`

#### POST /api/tradeflo/jobs/:id/photos
Add photo to job.

**Request:**
```json
{
  "photoUrl": "https://storage.example.com/photos/abc123.jpg",
  "caption": "Before photo - north side",
  "category": "before"
}
```

### Invoicing API
Invoice generation and payment tracking.

#### GET /api/tradeflo/invoices
List invoices.

**Query Parameters:**
- `customerId`: Filter by customer
- `jobId`: Filter by job
- `status`: draft, sent, viewed, partial, paid, overdue, cancelled
- `startDate`, `endDate`: Filter by date range

**Response (200):**
```json
{
  "invoices": [
    {
      "id": "uuid",
      "invoiceNumber": "INV-1001",
      "title": "Roof Replacement - 123 Main St",
      "customerId": "uuid",
      "customerName": "Jane Doe",
      "status": "partial",
      "totalAmount": 6480.00,
      "amountPaid": 3000.00,
      "amountDue": 3480.00,
      "dueDate": "2026-02-15T00:00:00Z"
    }
  ],
  "pagination": { /* ... */ }
}
```

#### POST /api/tradeflo/invoices
Create invoice with line items.

**Request:**
```json
{
  "customerId": "uuid",
  "jobId": "uuid",
  "title": "Roof Replacement - 123 Main St",
  "dueDate": "2026-02-15T00:00:00Z",
  "lineItems": [
    {
      "description": "Roof Installation - Architectural Shingles (20 squares)",
      "quantity": 1,
      "unitPrice": 6000.00,
      "taxable": true
    }
  ],
  "discountAmount": 0,
  "taxRate": 8.0,
  "terms": "Net 30",
  "notes": "Thank you for your business!"
}
```

#### POST /api/tradeflo/invoices/:id/payments
Record payment.

**Request:**
```json
{
  "amount": 3000.00,
  "paymentMethod": "card",
  "paymentDate": "2026-01-10T14:30:00Z",
  "referenceNumber": "ch_abc123",
  "stripePaymentId": "ch_abc123",
  "notes": "Deposit payment via credit card"
}
```

**Payment Methods:** `cash`, `check`, `card`, `ach`, `other`

**Auto-updates invoice:**
- `amountPaid` += payment amount
- `amountDue` -= payment amount
- `status` → `paid` when `amountDue` <= 0
- `status` → `partial` when `amountPaid` > 0 but `amountDue` > 0

#### POST /api/tradeflo/invoices/:id/sync-quickbooks
Sync invoice to QuickBooks Online (admin/owner/accountant only).

**Response (200):**
```json
{
  "message": "Invoice synced to QuickBooks",
  "quickbooksId": "QB-12345"
}
```

## Data Models

### Company Settings
```typescript
{
  features: {
    schedulingEnabled: boolean;
    invoicingEnabled: boolean;
    inventoryEnabled: boolean;
    aiEnabled: boolean;
    mobileAppEnabled: boolean;
    customerPortalEnabled: boolean;
  };
  notifications: {
    emailNotifications: boolean;
    smsNotifications: boolean;
    pushNotifications: boolean;
  };
  branding: {
    primaryColor: string;    // hex color
    secondaryColor: string;
    accentColor: string;
  };
  scheduling: {
    defaultJobDuration: number;  // minutes
    workingHours: {
      start: string;  // HH:MM
      end: string;
    };
    workingDays: number[];  // 0-6 (Sun-Sat)
  };
  payments: {
    acceptCash: boolean;
    acceptCheck: boolean;
    acceptCard: boolean;
    acceptACH: boolean;
    depositRequired: boolean;
    depositPercentage: number;
  };
  invoicing: {
    invoicePrefix: string;
    invoiceNumberStart: number;
    paymentTerms: number;  // days
    lateFeePercentage: number;
  };
}
```

## Error Handling

All errors follow consistent format:

```json
{
  "error": "Descriptive error message"
}
```

**HTTP Status Codes:**
- `200` OK - Request successful
- `201` Created - Resource created
- `204` No Content - Delete successful
- `400` Bad Request - Validation error
- `401` Unauthorized - Authentication required or invalid
- `403` Forbidden - Insufficient permissions
- `404` Not Found - Resource not found
- `409` Conflict - Duplicate resource (e.g., email exists)
- `500` Internal Server Error - Server error

**Common Error Scenarios:**

```json
// Validation Error (400)
{
  "error": "Validation error: email must be a valid email address"
}

// Authentication Required (401)
{
  "error": "Authentication required"
}

// Invalid Credentials (401)
{
  "error": "Invalid email or password"
}

// Insufficient Permissions (403)
{
  "error": "Insufficient permissions"
}

// Tenant Isolation (403)
{
  "error": "Access denied to this company"
}

// Resource Not Found (404)
{
  "error": "Customer not found"
}

// Duplicate Resource (409)
{
  "error": "Email already registered"
}
```

## Rate Limiting

**Standard Endpoints:** 100 requests/minute per IP
**Auth Endpoints:** 5 requests/minute per IP
**Webhook Endpoints:** 1000 requests/minute per IP

Rate limit headers:
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1704567890
```

## Testing

### Demo Credentials
```
Email: owner@eliteroofing.com
Password: Demo123!
Company: Elite Roofing & Construction
```

### Seed Data
Run `npm run db:seed:tradeflo` to populate database with:
- 1 demo company
- 4 users (owner, dispatcher, 2 technicians)
- 3 customers with properties
- 4 pricebook items (Good/Better/Best pricing)
- 1 approved estimate
- 2 jobs (1 completed, 1 scheduled)
- 1 paid invoice
- 1 payment

## Support

- **Documentation:** `/docs`
- **API Status:** `GET /api/tradeflo/health`
- **Issues:** [GitHub Issues](https://github.com/company/tradeflo/issues)
