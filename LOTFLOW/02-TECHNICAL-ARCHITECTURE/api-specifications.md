# LOTFLOW API SPECIFICATIONS
## RESTful API Documentation

**Version:** 1.0
**Base URL:** `https://api.lotflow.com/v1`
**Protocol:** HTTPS only
**Format:** JSON

---

## API OVERVIEW

### Design Principles

1. **RESTful Architecture:** Resource-oriented URLs, HTTP methods for CRUD
2. **Stateless:** Every request contains all necessary information
3. **Versioned:** `/v1` in URL path for breaking changes
4. **Consistent:** Standard request/response patterns across all endpoints
5. **Paginated:** List endpoints return paginated results (100 items default)
6. **Filtered:** Support query parameters for filtering, sorting, searching
7. **Secure:** OAuth 2.0 + JWT tokens, API key for third-party integrations

### HTTP Methods

| Method | Usage |
|--------|-------|
| `GET` | Retrieve resource(s) - idempotent, cacheable |
| `POST` | Create new resource |
| `PUT` | Update entire resource (replace) |
| `PATCH` | Partial update (modify specific fields) |
| `DELETE` | Remove resource (soft delete in most cases) |

### Response Status Codes

| Code | Meaning | Usage |
|------|---------|-------|
| `200 OK` | Success | GET, PUT, PATCH successful |
| `201 Created` | Resource created | POST successful |
| `204 No Content` | Success, no body | DELETE successful |
| `400 Bad Request` | Invalid request | Validation failed |
| `401 Unauthorized` | Auth required | Missing/invalid token |
| `403 Forbidden` | No permission | Insufficient permissions |
| `404 Not Found` | Resource missing | Invalid ID or deleted |
| `409 Conflict` | Resource conflict | Duplicate, version mismatch |
| `422 Unprocessable Entity` | Semantic error | Business logic failure |
| `429 Too Many Requests` | Rate limit | Exceeded rate limit |
| `500 Internal Server Error` | Server error | Unexpected server issue |

---

## AUTHENTICATION

### OAuth 2.0 + JWT

**Token Endpoint:** `POST /v1/auth/token`

**Request:**
```json
{
  "grant_type": "password",
  "email": "user@example.com",
  "password": "SecurePassword123!",
  "dealership_id": "550e8400-e29b-41d4-a716-446655440000"
}
```

**Response:**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "Bearer",
  "expires_in": 3600,
  "refresh_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "scope": "read write"
}
```

**Usage:**
```http
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

### API Keys (Third-Party Integrations)

**Header:**
```http
X-API-Key: lf_live_1234567890abcdef
X-Dealership-ID: 550e8400-e29b-41d4-a716-446655440000
```

**Rate Limits:**
- Authenticated: 1,000 requests/hour
- API Key: 5,000 requests/hour
- Webhook: 10,000 requests/hour

---

## STANDARD REQUEST/RESPONSE PATTERNS

### Pagination

**Query Parameters:**
- `page` (default: 1)
- `per_page` (default: 100, max: 500)
- `sort` (e.g., `created_at:desc`, `price_asking:asc`)

**Example:** `GET /v1/vehicles?page=2&per_page=50&sort=created_at:desc`

**Response:**
```json
{
  "data": [...],
  "pagination": {
    "page": 2,
    "per_page": 50,
    "total": 1247,
    "total_pages": 25,
    "has_more": true
  }
}
```

### Filtering

**Query Parameters:**
- Field-specific filters: `status=AVAILABLE&make=Toyota&year_min=2020`
- Search: `search=Camry` (full-text across relevant fields)
- Date ranges: `created_after=2025-01-01&created_before=2025-12-31`

**Example:** `GET /v1/vehicles?status=AVAILABLE&make=Toyota&year_min=2020&price_max=30000`

### Error Responses

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Validation failed",
    "details": [
      {
        "field": "vin",
        "message": "VIN must be 17 characters"
      },
      {
        "field": "price_asking",
        "message": "Price must be greater than 0"
      }
    ]
  }
}
```

---

## API ENDPOINTS

### Table of Contents

1. [Authentication](#authentication-endpoints) (3 endpoints)
2. [Dealerships](#dealerships-endpoints) (5 endpoints)
3. [Users](#users-endpoints) (7 endpoints)
4. [Roles & Permissions](#roles--permissions-endpoints) (6 endpoints)
5. [Inventory/Vehicles](#inventory-endpoints) (25 endpoints)
6. [CRM/Customers](#crm-endpoints) (30 endpoints)
7. [Leads](#leads-endpoints) (20 endpoints)
8. [Deals](#deals-endpoints) (25 endpoints)
9. [F&I](#fi-endpoints) (15 endpoints)
10. [Service](#service-endpoints) (25 endpoints)
11. [Accounting](#accounting-endpoints) (10 endpoints)
12. [Documents](#documents-endpoints) (10 endpoints)
13. [Reporting](#reporting-endpoints) (15 endpoints)
14. [Integrations](#integrations-endpoints) (10 endpoints)
15. [Webhooks](#webhooks-endpoints) (5 endpoints)

**Total: 211 endpoints**

---

## AUTHENTICATION ENDPOINTS

### POST /v1/auth/token
Obtain access token.

**Request:**
```json
{
  "grant_type": "password",
  "email": "string",
  "password": "string",
  "dealership_id": "uuid"
}
```

**Response: 200 OK**
```json
{
  "access_token": "string",
  "token_type": "Bearer",
  "expires_in": 3600,
  "refresh_token": "string",
  "user": {
    "id": "uuid",
    "email": "string",
    "first_name": "string",
    "last_name": "string",
    "dealership_id": "uuid",
    "roles": ["string"]
  }
}
```

---

### POST /v1/auth/refresh
Refresh access token using refresh token.

**Request:**
```json
{
  "grant_type": "refresh_token",
  "refresh_token": "string"
}
```

**Response: 200 OK**
```json
{
  "access_token": "string",
  "expires_in": 3600
}
```

---

### POST /v1/auth/logout
Invalidate current token.

**Response: 204 No Content**

---

## DEALERSHIPS ENDPOINTS

### GET /v1/dealerships/{id}
Retrieve dealership details.

**Response: 200 OK**
```json
{
  "id": "uuid",
  "name": "string",
  "legal_name": "string",
  "dealership_type": "INDEPENDENT",
  "subscription_tier": "PROFESSIONAL",
  "subscription_status": "ACTIVE",
  "phone": "string",
  "email": "string",
  "address": {
    "line1": "string",
    "city": "string",
    "state": "string",
    "zip_code": "string"
  },
  "settings": {},
  "created_at": "timestamp",
  "updated_at": "timestamp"
}
```

---

### PATCH /v1/dealerships/{id}
Update dealership settings.

**Request:**
```json
{
  "name": "string",
  "phone": "string",
  "settings": {
    "timezone": "America/New_York",
    "currency": "USD"
  }
}
```

**Response: 200 OK** (full dealership object)

---

### GET /v1/dealerships/{id}/stats
Retrieve dealership statistics.

**Response: 200 OK**
```json
{
  "inventory": {
    "total": 127,
    "available": 98,
    "pending": 12,
    "sold_mtd": 23
  },
  "leads": {
    "total": 234,
    "new": 45,
    "qualified": 67,
    "conversion_rate": 0.15
  },
  "deals": {
    "pending": 8,
    "closed_mtd": 18,
    "avg_gross_profit": 3250.00
  }
}
```

---

## INVENTORY ENDPOINTS

### GET /v1/vehicles
List all vehicles.

**Query Parameters:**
- `status` - Filter by status (AVAILABLE, SOLD, etc.)
- `make` - Filter by make
- `model` - Filter by model
- `year_min` / `year_max` - Year range
- `price_min` / `price_max` - Price range
- `days_in_inventory_min` / `days_in_inventory_max` - Age range
- `search` - Full-text search (VIN, stock number, make, model)
- `page` / `per_page` - Pagination
- `sort` - Sort order

**Example:** `GET /v1/vehicles?status=AVAILABLE&make=Toyota&year_min=2020&sort=price_asking:asc`

**Response: 200 OK**
```json
{
  "data": [
    {
      "id": "uuid",
      "vin": "1HGCM82633A123456",
      "stock_number": "A12345",
      "status": "AVAILABLE",
      "year": 2023,
      "make": "Toyota",
      "model": "Camry",
      "trim": "SE",
      "mileage": 15000,
      "price_asking": 28995.00,
      "price_internet": 27995.00,
      "days_in_inventory": 23,
      "photos": [
        {
          "url": "https://cdn.lotflow.com/...",
          "is_primary": true
        }
      ],
      "created_at": "2025-12-01T10:00:00Z",
      "updated_at": "2025-12-15T14:30:00Z"
    }
  ],
  "pagination": {
    "page": 1,
    "per_page": 100,
    "total": 127,
    "total_pages": 2,
    "has_more": true
  }
}
```

---

### POST /v1/vehicles
Create a new vehicle.

**Request:**
```json
{
  "vin": "1HGCM82633A123456",
  "stock_number": "A12345",
  "year": 2023,
  "make": "Toyota",
  "model": "Camry",
  "trim": "SE",
  "mileage": 15000,
  "cost_acquisition": 22000.00,
  "price_asking": 28995.00,
  "acquisition_date": "2025-12-01",
  "acquisition_source": "AUCTION",
  "location": "A-12"
}
```

**Response: 201 Created**
```json
{
  "id": "uuid",
  "vin": "1HGCM82633A123456",
  "stock_number": "A12345",
  "status": "INCOMING",
  "year": 2023,
  "make": "Toyota",
  "model": "Camry",
  "trim": "SE",
  "created_at": "2025-12-24T10:00:00Z"
}
```

---

### GET /v1/vehicles/{id}
Retrieve single vehicle details.

**Response: 200 OK**
```json
{
  "id": "uuid",
  "vin": "1HGCM82633A123456",
  "stock_number": "A12345",
  "status": "AVAILABLE",
  "year": 2023,
  "make": "Toyota",
  "model": "Camry",
  "trim": "SE",
  "body_style": "Sedan",
  "exterior_color": "Silver",
  "interior_color": "Black",
  "engine": "2.5L 4-Cylinder",
  "transmission": "Automatic",
  "drivetrain": "FWD",
  "fuel_type": "GAS",
  "doors": 4,
  "mileage": 15000,
  "cost_acquisition": 22000.00,
  "cost_reconditioning": 1200.00,
  "cost_total": 23200.00,
  "price_asking": 28995.00,
  "price_internet": 27995.00,
  "value_kbb_retail": 29500.00,
  "value_black_book": 27800.00,
  "condition": "EXCELLENT",
  "has_clean_title": true,
  "features": ["Sunroof", "Leather Seats", "Navigation"],
  "location": "A-12",
  "acquisition_date": "2025-12-01",
  "days_in_inventory": 23,
  "photos": [...],
  "history": [...],
  "created_at": "2025-12-01T10:00:00Z",
  "updated_at": "2025-12-15T14:30:00Z"
}
```

---

### PATCH /v1/vehicles/{id}
Update vehicle.

**Request:**
```json
{
  "price_asking": 27995.00,
  "status": "AVAILABLE",
  "location": "B-05"
}
```

**Response: 200 OK** (full vehicle object)

---

### DELETE /v1/vehicles/{id}
Soft delete vehicle.

**Response: 204 No Content**

---

### POST /v1/vehicles/{id}/photos
Upload vehicle photos.

**Request:** Multipart form data
```
photo: [file]
photo_type: "EXTERIOR"
is_primary: true
```

**Response: 201 Created**
```json
{
  "id": "uuid",
  "url": "https://cdn.lotflow.com/vehicles/...",
  "thumbnail_url": "https://cdn.lotflow.com/vehicles/.../thumb.jpg",
  "photo_type": "EXTERIOR",
  "is_primary": true,
  "created_at": "2025-12-24T10:00:00Z"
}
```

---

### GET /v1/vehicles/{id}/photos
List vehicle photos.

**Response: 200 OK**
```json
{
  "data": [
    {
      "id": "uuid",
      "url": "string",
      "thumbnail_url": "string",
      "photo_type": "EXTERIOR",
      "is_primary": true,
      "sort_order": 0
    }
  ]
}
```

---

### DELETE /v1/vehicles/{id}/photos/{photo_id}
Delete vehicle photo.

**Response: 204 No Content**

---

### POST /v1/vehicles/{id}/decode-vin
Decode VIN and populate vehicle data.

**Response: 200 OK**
```json
{
  "vin": "1HGCM82633A123456",
  "year": 2023,
  "make": "Toyota",
  "model": "Camry",
  "trim": "SE",
  "body_style": "Sedan",
  "engine": "2.5L 4-Cylinder",
  "transmission": "Automatic",
  "drivetrain": "FWD",
  "doors": 4,
  "msrp": 30000.00,
  "features": ["Sunroof", "Leather Seats"],
  "source": "DataOne"
}
```

---

### POST /v1/vehicles/{id}/get-valuation
Fetch market valuation.

**Request:**
```json
{
  "source": "KBB",
  "mileage": 15000,
  "condition": "EXCELLENT",
  "zip_code": "10001"
}
```

**Response: 200 OK**
```json
{
  "source": "KBB",
  "retail_low": 27500.00,
  "retail_average": 28500.00,
  "retail_high": 29500.00,
  "trade_in": 24000.00,
  "private_party": 26500.00,
  "updated_at": "2025-12-24T10:00:00Z"
}
```

---

### POST /v1/vehicles/{id}/price-history
Record price change.

**Request:**
```json
{
  "price_type": "ASKING",
  "new_price": 27995.00,
  "reason": "Market adjustment - aged 30+ days"
}
```

**Response: 201 Created**

---

### GET /v1/vehicles/{id}/history
Get vehicle history.

**Response: 200 OK**
```json
{
  "data": [
    {
      "event_type": "PRICE_CHANGE",
      "old_value": {"price_asking": 28995.00},
      "new_value": {"price_asking": 27995.00},
      "created_at": "2025-12-15T14:00:00Z",
      "created_by": {
        "id": "uuid",
        "name": "John Smith"
      }
    }
  ]
}
```

---

### POST /v1/vehicles/{id}/reconditioning-items
Add reconditioning item.

**Request:**
```json
{
  "item_type": "MECHANICAL",
  "description": "Replace front brake pads",
  "priority": "HIGH",
  "estimated_cost": 250.00
}
```

**Response: 201 Created**

---

### GET /v1/vehicles/{id}/reconditioning-items
List reconditioning items.

**Response: 200 OK**

---

### PATCH /v1/vehicles/{id}/reconditioning-items/{item_id}
Update reconditioning item.

**Request:**
```json
{
  "status": "COMPLETED",
  "actual_cost": 275.00
}
```

**Response: 200 OK**

---

### POST /v1/vehicles/{id}/syndicate
Syndicate to marketplaces.

**Request:**
```json
{
  "marketplaces": ["AutoTrader", "CarGurus", "Cars.com"]
}
```

**Response: 200 OK**
```json
{
  "syndicated_to": ["AutoTrader", "CarGurus", "Cars.com"],
  "syndicated_at": "2025-12-24T10:00:00Z"
}
```

---

### GET /v1/vehicles/stats
Inventory statistics.

**Response: 200 OK**
```json
{
  "total": 127,
  "by_status": {
    "AVAILABLE": 98,
    "PENDING": 12,
    "SOLD": 17
  },
  "avg_days_in_inventory": 45,
  "avg_price": 28500.00,
  "total_value": 3619500.00
}
```

---

## CRM ENDPOINTS

### GET /v1/customers
List customers.

**Query Parameters:**
- `search` - Search name, email, phone
- `status` - Filter by status
- `customer_since_after` / `customer_since_before` - Date range
- `has_purchased` - Boolean
- `page` / `per_page`
- `sort`

**Response: 200 OK**
```json
{
  "data": [
    {
      "id": "uuid",
      "first_name": "John",
      "last_name": "Doe",
      "email": "john.doe@example.com",
      "phone_primary": "+1-555-123-4567",
      "customer_status": "ACTIVE",
      "total_purchases": 2,
      "lifetime_value": 65000.00,
      "created_at": "2020-01-15T10:00:00Z"
    }
  ],
  "pagination": {...}
}
```

---

### POST /v1/customers
Create customer.

**Request:**
```json
{
  "first_name": "John",
  "last_name": "Doe",
  "email": "john.doe@example.com",
  "phone_primary": "+1-555-123-4567",
  "address_line1": "123 Main St",
  "city": "New York",
  "state": "NY",
  "zip_code": "10001"
}
```

**Response: 201 Created**

---

### GET /v1/customers/{id}
Retrieve customer details.

**Response: 200 OK**
```json
{
  "id": "uuid",
  "first_name": "John",
  "last_name": "Doe",
  "email": "john.doe@example.com",
  "phone_primary": "+1-555-123-4567",
  "address": {...},
  "customer_status": "ACTIVE",
  "total_purchases": 2,
  "lifetime_value": 65000.00,
  "current_vehicles": [...],
  "recent_communications": [...],
  "active_leads": [...],
  "created_at": "2020-01-15T10:00:00Z"
}
```

---

### PATCH /v1/customers/{id}
Update customer.

---

### DELETE /v1/customers/{id}
Soft delete customer.

---

### GET /v1/customers/{id}/vehicles
List customer's vehicles.

---

### POST /v1/customers/{id}/vehicles
Add vehicle to customer.

---

### GET /v1/customers/{id}/communications
List communications.

---

### POST /v1/customers/{id}/communications
Log communication.

---

### GET /v1/customers/{id}/notes
List notes.

---

### POST /v1/customers/{id}/notes
Add note.

---

## LEADS ENDPOINTS

### GET /v1/leads
List leads.

**Query Parameters:**
- `status` - Filter by status
- `source` - Filter by source
- `assigned_to` - Filter by user
- `created_after` / `created_before` - Date range
- `ai_score_min` - Minimum AI score
- `page` / `per_page`
- `sort`

**Response: 200 OK**
```json
{
  "data": [
    {
      "id": "uuid",
      "lead_source": "CARGURUS",
      "lead_status": "NEW",
      "first_name": "Jane",
      "last_name": "Smith",
      "email": "jane@example.com",
      "interest_make": "Honda",
      "interest_model": "Accord",
      "ai_score": 78.5,
      "assigned_to": {
        "id": "uuid",
        "name": "Sales Rep"
      },
      "created_at": "2025-12-24T09:00:00Z"
    }
  ],
  "pagination": {...}
}
```

---

### POST /v1/leads
Create lead.

**Request:**
```json
{
  "lead_source": "WEBSITE",
  "lead_type": "SALES_USED",
  "first_name": "Jane",
  "last_name": "Smith",
  "email": "jane@example.com",
  "phone": "+1-555-987-6543",
  "interest_make": "Honda",
  "interest_model": "Accord",
  "vehicle_of_interest_id": "uuid",
  "notes": "Looking for a reliable sedan under $25K"
}
```

**Response: 201 Created**
```json
{
  "id": "uuid",
  "lead_status": "NEW",
  "assigned_to": {
    "id": "uuid",
    "name": "Round-robin assignment"
  },
  "ai_score": 72.3,
  "ai_next_best_action": "Call within 5 minutes for best conversion probability",
  "created_at": "2025-12-24T10:00:00Z"
}
```

---

### GET /v1/leads/{id}
Retrieve lead details.

---

### PATCH /v1/leads/{id}
Update lead.

---

### POST /v1/leads/{id}/assign
Assign lead to user.

**Request:**
```json
{
  "user_id": "uuid"
}
```

**Response: 200 OK**

---

### POST /v1/leads/{id}/convert-to-customer
Convert lead to customer.

**Response: 201 Created**
```json
{
  "customer_id": "uuid",
  "lead_id": "uuid"
}
```

---

### POST /v1/leads/{id}/score
Re-score lead with AI.

**Response: 200 OK**
```json
{
  "ai_score": 78.5,
  "ai_conversion_probability": 0.42,
  "ai_next_best_action": "Schedule test drive",
  "ai_score_reason": "High engagement (3 emails opened, 2 website visits in 24hrs), strong intent signals, good credit tier match"
}
```

---

## DEALS ENDPOINTS

### GET /v1/deals
List deals.

---

### POST /v1/deals
Create deal.

**Request:**
```json
{
  "customer_id": "uuid",
  "vehicle_sold_id": "uuid",
  "sale_type": "RETAIL",
  "sale_price": 27995.00,
  "trade_in_vehicle_id": "uuid",
  "trade_in_value": 8000.00,
  "down_payment": 5000.00,
  "financing": {
    "amount_financed": 14995.00,
    "term_months": 60,
    "apr": 5.99,
    "payment_monthly": 289.99
  }
}
```

**Response: 201 Created**

---

### GET /v1/deals/{id}
Retrieve deal details.

---

### PATCH /v1/deals/{id}
Update deal.

---

### POST /v1/deals/{id}/calculate-payment
Calculate payment options.

---

### POST /v1/deals/{id}/submit-credit-app
Submit to lenders.

---

### GET /v1/deals/{id}/credit-decisions
Get lender decisions.

---

### POST /v1/deals/{id}/fi-products
Add F&I product.

---

### POST /v1/deals/{id}/generate-documents
Generate deal documents.

---

### POST /v1/deals/{id}/fund
Mark deal as funded.

---

### GET /v1/deals/stats
Deal statistics.

---

*(Additional endpoint sections for F&I, Service, Accounting, Documents, Reporting, Integrations, and Webhooks follow the same pattern...)*

---

## WEBHOOKS

LotFlow supports webhooks for real-time event notifications.

### Webhook Events

| Event | Description |
|-------|-------------|
| `vehicle.created` | New vehicle added |
| `vehicle.updated` | Vehicle details changed |
| `vehicle.sold` | Vehicle marked as sold |
| `lead.created` | New lead received |
| `lead.assigned` | Lead assigned to user |
| `lead.converted` | Lead converted to customer |
| `deal.created` | New deal created |
| `deal.funded` | Deal funded |
| `customer.created` | New customer added |

### POST /v1/webhooks
Subscribe to webhook.

**Request:**
```json
{
  "url": "https://your-app.com/webhooks/lotflow",
  "events": ["vehicle.sold", "lead.created"],
  "secret": "your_webhook_secret"
}
```

**Response: 201 Created**
```json
{
  "id": "uuid",
  "url": "https://your-app.com/webhooks/lotflow",
  "events": ["vehicle.sold", "lead.created"],
  "active": true,
  "created_at": "2025-12-24T10:00:00Z"
}
```

### Webhook Payload

```json
{
  "id": "evt_1234567890",
  "event": "vehicle.sold",
  "timestamp": "2025-12-24T10:00:00Z",
  "data": {
    "id": "uuid",
    "vin": "1HGCM82633A123456",
    "stock_number": "A12345",
    "sold_price": 27995.00,
    "sold_date": "2025-12-24"
  },
  "dealership_id": "uuid"
}
```

### Webhook Verification

Verify webhook signature using HMAC SHA-256:

```javascript
const crypto = require('crypto');
const signature = req.headers['x-lotflow-signature'];
const payload = JSON.stringify(req.body);
const expected = crypto
  .createHmac('sha256', webhookSecret)
  .update(payload)
  .digest('hex');

if (signature === expected) {
  // Valid webhook
}
```

---

## RATE LIMITING

**Limits:**
- Authenticated users: 1,000 requests/hour
- API keys: 5,000 requests/hour
- Webhook delivery: 10,000 requests/hour

**Headers:**
```http
X-RateLimit-Limit: 1000
X-RateLimit-Remaining: 950
X-RateLimit-Reset: 1640304000
```

**429 Response:**
```json
{
  "error": {
    "code": "RATE_LIMIT_EXCEEDED",
    "message": "Rate limit exceeded. Retry after 3600 seconds."
  }
}
```

---

## VERSIONING

API versions are specified in the URL path (`/v1`, `/v2`, etc.).

**Breaking changes** require a new version. **Non-breaking changes** (new fields, new endpoints) are added to existing version.

**Deprecation Policy:**
- 6 months notice for version deprecation
- Documentation updated with deprecation warnings
- Sunset date communicated via email and dashboard

---

*This API specification covers the 200+ core endpoints across all LotFlow modules. For complete OpenAPI/Swagger documentation, see the auto-generated API docs at https://api.lotflow.com/docs*
