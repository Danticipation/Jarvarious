# LOTFLOW THIRD-PARTY INTEGRATIONS
## Integration Specifications & Requirements

**Version:** 1.0
**Total Integrations:** 30+

---

## INTEGRATION STRATEGY

### Principles
1. **Best-of-Breed:** Integrate with market leaders in each category
2. **Redundancy:** Multiple options per critical function (e.g., 2 VIN decoders)
3. **Zero Fees:** No integration fees charged to dealers (competitive advantage)
4. **White-Glove Setup:** LotFlow team handles API key configuration
5. **Failover:** Graceful degradation if third-party API fails

### Implementation Phases

**Phase 1 (MVP - Weeks 1-20):**
- VIN decoding, valuation, credit, payment processing, e-signature, marketplaces (2-3), accounting

**Phase 2 (Enhanced - Weeks 21-30):**
- AI services, computer vision, additional marketplaces, DMV integration, communication platforms

**Phase 3 (Full Platform - Weeks 31-36):**
- Service/parts integrations, advanced analytics, blockchain (future)

---

## CATEGORY 1: VEHICLE DATA & VALUATION

### 1.1 VIN Decoding

#### NHTSA vPIC API (Primary - FREE)
**Purpose:** Basic VIN decoding for make, model, year, body style
**Cost:** Free (US Government API)
**Rate Limit:** 1,000-2,000 requests/minute
**Accuracy:** 85-90% (missing optional equipment, trim details)

**API Endpoint:**
```
GET https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVin/{VIN}?format=json
```

**Response Fields:**
- Make, Model, Year, Trim (basic)
- Body Style, Doors
- Engine, Transmission (limited)
- GVWR, Manufacturer

**Implementation:**
- Use as first-tier decoder (free, fast)
- Cache results for 90 days
- Fallback to DataOne if incomplete

**SLA:** N/A (government API, no guarantee)

---

#### DataOne Software (Secondary - PAID)
**Purpose:** Detailed VIN decoding with optional equipment, exact trim, MSRP
**Cost:** ~$0.10-0.25 per decode (volume discount available)
**Rate Limit:** Unlimited (pay per use)
**Accuracy:** 95-98% (OEM build data)

**API Endpoint:**
```
POST https://api.dataone.com/v1/vin/decode
Headers:
  X-API-Key: {your_api_key}
Body:
{
  "vin": "1HGCM82633A123456",
  "include_options": true,
  "include_msrp": true
}
```

**Response Fields:**
- Complete vehicle details (make, model, trim, year)
- As-built MSRP
- Factory-installed options
- Standard equipment
- Warranty information

**Implementation:**
- Trigger only if NHTSA returns incomplete data
- Cache results for 90 days
- Budget: 100 decodes/day = $750/month (conservative)

**SLA:** 99.5% uptime, <2 second response

---

### 1.2 Vehicle Valuation

#### FastBook API (Primary - Aggregator)
**Purpose:** Multi-source valuation (KBB, Black Book, NADA, Galves) via single API
**Cost:** $299-599/month (unlimited lookups)
**Coverage:** Retail, trade, wholesale, private party values

**API Endpoint:**
```
POST https://api.fastbook.com/v1/valuation
Headers:
  Authorization: Bearer {token}
Body:
{
  "vin": "1HGCM82633A123456",
  "mileage": 35000,
  "condition": "EXCELLENT",
  "zip_code": "10001"
}
```

**Response:**
```json
{
  "kbb": {
    "retail_low": 27500,
    "retail_average": 28500,
    "retail_high": 29500,
    "trade_in": 24000
  },
  "black_book": {
    "wholesale": 23800,
    "retail": 28200
  },
  "nada": {
    "clean_retail": 28800,
    "average_trade": 24500
  }
}
```

**Implementation:**
- Primary valuation source
- Refresh every 7 days per vehicle
- Display all sources side-by-side to dealer

**SLA:** 99.9% uptime, <3 second response

---

#### Black Book API (Secondary - Direct)
**Purpose:** Wholesale/auction values (dealer-preferred over KBB retail)
**Cost:** $500-1,000/month (subscription)
**Accuracy:** Industry standard for wholesale

**Use Case:** Wholesale pricing, trade-in valuations

**Implementation:**
- Direct API as backup if FastBook unavailable
- Wholesale pricing for aged inventory recommendations

---

### 1.3 Vehicle History

#### CARFAX API (Primary)
**Purpose:** Vehicle history reports (accidents, service, ownership)
**Cost:** $10-15 per report (volume pricing, negotiated)
**Consumer Trust:** Highest brand recognition

**API Endpoint:**
```
GET https://api.carfax.com/v1/reports/{VIN}
Headers:
  X-API-Key: {key}
```

**Business Process:**
- Dealer purchases report, displays on website
- Listings with CARFAX convert 318% more leads
- Budget: 20 reports/day = $6,000/month (offset by increased conversions)

**Implementation:**
- One-click purchase from vehicle detail page
- Display badge on listings
- Store report URL in database

**SLA:** 99.5% uptime

---

#### AutoCheck API (Secondary)
**Purpose:** Alternative vehicle history (lower cost)
**Cost:** $5-8 per report
**Differentiation:** Vehicle condition scores (easier consumer interpretation)

**Use Case:** Budget-conscious dealers, backup to CARFAX

---

## CATEGORY 2: CREDIT & FINANCING

### 2.1 Credit Bureaus

#### 700Credit (Primary - Aggregator)
**Purpose:** Single API for all 3 bureaus (Experian, Equifax, TransUnion)
**Cost:** $2-4 per credit pull (tri-merge), $0.50-1.00 (single bureau soft pull)
**Features:** Credit reports, OFAC screening, ID verification

**API Endpoint:**
```
POST https://api.700credit.com/v1/credit-check
Headers:
  Authorization: Bearer {token}
Body:
{
  "applicant": {
    "first_name": "John",
    "last_name": "Doe",
    "ssn": "123-45-6789",
    "dob": "1985-05-15",
    "address": {...}
  },
  "pull_type": "TRI_MERGE",
  "include_ofac": true
}
```

**Response:**
```json
{
  "credit_score": 720,
  "fico_score": 715,
  "credit_tier": "GOOD",
  "reports": {
    "experian": {...},
    "equifax": {...},
    "transunion": {...}
  },
  "ofac_result": "CLEAR",
  "response_time_ms": 2800
}
```

**Implementation:**
- Integrate into credit application workflow
- Auto-trigger OFAC screening (compliance)
- Soft pulls for pre-qualification (no credit impact)
- Hard pulls for final approval

**SLA:** 99.5% uptime, <5 second response (tri-merge)

**Compliance:**
- FCRA, GLBA compliant
- Consent workflows built-in
- Audit logging

---

### 2.2 Lender Networks

#### RouteOne (Primary)
**Purpose:** Submit credit apps to 700+ lenders, receive decisions
**Cost:** Free to dealers (lenders pay), $0 monthly
**Coverage:** 200+ DSP/LOS integrations

**API Endpoint:**
```
POST https://api.routeone.com/v1/credit-app/submit
Headers:
  X-Dealer-ID: {dealer_id}
  X-API-Key: {key}
Body:
{
  "applicant": {...},
  "vehicle": {...},
  "deal_structure": {
    "amount_financed": 24995,
    "term_months": 60,
    "down_payment": 3000
  },
  "lenders": ["ALLY", "CAPITAL_ONE", "TOYOTA_FINANCIAL"]
}
```

**Response:**
```json
{
  "submission_id": "uuid",
  "decisions": [
    {
      "lender": "CAPITAL_ONE",
      "status": "APPROVED",
      "apr": 5.99,
      "term": 60,
      "monthly_payment": 483.32,
      "stipulations": ["Proof of income", "Insurance"]
    },
    {
      "lender": "ALLY",
      "status": "CONDITIONAL",
      "apr": 7.49,
      "notes": "Requires co-signer"
    }
  ]
}
```

**Implementation:**
- Integrate into F&I workflow
- Display decisions side-by-side
- Track stipulations
- Auto-notify sales reps of approvals

**SLA:** Near real-time (2-10 minutes for decisions)

---

#### DealerTrack (Secondary)
**Purpose:** Alternative lender network (broader coverage in some regions)
**Cost:** Free to dealers
**Use Case:** Backup if RouteOne down, regional lender access

---

## CATEGORY 3: MARKETPLACE SYNDICATION

### 3.1 AutoTrader API
**Cost:** Included with dealer AutoTrader subscription (~$500-1,500/month)
**Listings:** Unlimited

**API Endpoint:**
```
POST https://api.autotrader.com/v1/listings
Headers:
  X-Dealer-ID: {dealer_id}
  Authorization: Bearer {token}
Body:
{
  "vin": "1HGCM82633A123456",
  "price": 27995,
  "mileage": 35000,
  "photos": ["url1", "url2", ...],
  "description": "...",
  "features": [...]
}
```

**Implementation:**
- One-click syndication from vehicle detail page
- Auto-sync price changes within 1 hour
- Remove when sold

**SLA:** 99% uptime, listings live within 1 hour

---

### 3.2 CarGurus API
**Cost:** Included with dealer subscription (~$300-1,000/month)
**Features:** "Great Deal" badge algorithm

**Implementation:**
- Show dealer how close to badge (e.g., "Reduce price $300 for 'Great Deal' badge")
- Analytics integration (leads from CarGurus tracked)

---

### 3.3 Cars.com API
**Cost:** Subscription-based
**Implementation:** Same as AutoTrader

---

### 3.4 Facebook Marketplace API
**Cost:** Free (requires Facebook Business Page)
**Setup:** Create Automotive Inventory Catalog

**API Endpoint:**
```
POST https://graph.facebook.com/v19.0/{catalog_id}/vehicles
Headers:
  Authorization: Bearer {page_access_token}
Body:
{
  "vin": "1HGCM82633A123456",
  "title": "2023 Toyota Camry SE",
  "price": 27995,
  "images": [...],
  "url": "https://dealer.com/vehicles/123"
}
```

**Implementation:**
- Highest traffic (800M monthly users)
- Auto-update hourly
- Track leads from Facebook

---

## CATEGORY 4: COMMUNICATION PLATFORMS

### 4.1 SMS & Voice (Telnyx - Primary)
**Purpose:** SMS, voice calls, 2-way texting
**Cost:** $0.004/SMS outbound, $0.0055/min voice (30-70% cheaper than Twilio)
**Features:** Private global network (lower latency, better voice quality)

**API Endpoint (SMS):**
```
POST https://api.telnyx.com/v2/messages
Headers:
  Authorization: Bearer {token}
Body:
{
  "from": "+15551234567",
  "to": "+15559876543",
  "text": "Your Toyota Camry is ready for pickup!"
}
```

**Implementation:**
- Service reminders (automated)
- Appointment confirmations
- Deal status updates
- 2-way texting (reps reply from dashboard)

**SLA:** 99.99% uptime, free 24/7 support

**TCPA Compliance:**
- Auto opt-in confirmation messages
- Opt-out instructions in every message
- Consent tracking in database

---

### 4.2 Email (Postmark - Primary)
**Purpose:** Transactional emails (confirmations, notifications)
**Cost:** $10/month for 10,000 emails
**Deliverability:** 22.3% better inbox placement than SendGrid

**Use Cases:**
- Appointment confirmations
- Service reminders
- Deal documents
- Password resets

**API Endpoint:**
```
POST https://api.postmarkapp.com/email
Headers:
  X-Postmark-Server-Token: {token}
Body:
{
  "From": "noreply@lotflow.com",
  "To": "customer@example.com",
  "Subject": "Your test drive is confirmed",
  "TextBody": "...",
  "HtmlBody": "..."
}
```

**Implementation:**
- Template-based emails
- Track opens/clicks
- Bounce handling

**SLA:** 99.99% uptime

---

## CATEGORY 5: PAYMENTS

### 5.1 Stripe (Primary)
**Purpose:** ACH, credit card payments (down payments, service)
**Cost:**
- ACH: 0.8% per transaction, $5 cap (BEST for large down payments)
- Credit cards: 2.9% + $0.30

**API Endpoint:**
```
POST https://api.stripe.com/v1/payment_intents
Headers:
  Authorization: Bearer {secret_key}
Body:
{
  "amount": 500000,  # $5,000 in cents
  "currency": "usd",
  "payment_method_types": ["ach_debit", "card"],
  "customer": "cus_123",
  "metadata": {
    "deal_id": "uuid",
    "payment_type": "DOWN_PAYMENT"
  }
}
```

**Implementation:**
- Embedded payment form (Stripe Elements - PCI compliant)
- ACH for down payments (max $5 fee vs $145 at 2.9%)
- Webhook for payment confirmations
- Automatic deal status update on payment

**PCI Compliance:** Stripe handles, LotFlow never stores card data

**SLA:** 99.99% uptime

---

## CATEGORY 6: DOCUMENTS & E-SIGNATURE

### 6.1 DocuSign (Primary)
**Purpose:** E-signature for deal documents
**Cost:** $40-60 per user/month (5 user minimum)
**Industry Standard:** Highest dealer adoption

**API Endpoint:**
```
POST https://api.docusign.com/v2.1/accounts/{accountId}/envelopes
Headers:
  Authorization: Bearer {access_token}
Body:
{
  "emailSubject": "Please sign your purchase agreement",
  "documents": [
    {
      "documentBase64": "{pdf_base64}",
      "name": "Purchase Agreement",
      "fileExtension": "pdf",
      "documentId": "1"
    }
  ],
  "recipients": {
    "signers": [
      {
        "email": "customer@example.com",
        "name": "John Doe",
        "routingOrder": "1"
      }
    ]
  }
}
```

**Implementation:**
- Generate PDF from deal data
- Send to customer via email/SMS
- Webhook on signature completion
- Store signed document in S3

**SLA:** 99.9% uptime

---

## CATEGORY 7: ACCOUNTING

### 7.1 QuickBooks Online API (Primary)
**Purpose:** Post deals, sync transactions
**Cost:** Free API access (dealer needs QB subscription)

**API Endpoint:**
```
POST https://quickbooks.api.intuit.com/v3/company/{realmId}/invoice
Headers:
  Authorization: Bearer {access_token}
Body:
{
  "Line": [
    {
      "Amount": 27995.00,
      "DetailType": "SalesItemLineDetail",
      "SalesItemLineDetail": {
        "ItemRef": {"value": "1", "name": "Vehicle Sale"}
      }
    }
  ],
  "CustomerRef": {"value": "123"}
}
```

**Implementation:**
- OAuth 2.0 authentication
- Post deals when funded
- Sync daily (batch transactions)
- Map LotFlow accounts to QB chart of accounts

**SLA:** 99.5% uptime

---

## CATEGORY 8: DMV & TITLE

### 8.1 Vitu (Primary)
**Purpose:** Electronic vehicle registration, title processing
**Cost:** Per-transaction fee (~$5-15)
**Coverage:** 50 states

**Use Case:**
- Dealers submit registration electronically to DMV
- Print temporary tags in-dealership
- Title processing automation

**Implementation:**
- Integration via API
- Auto-populate from deal data
- Track registration status
- Notify customer when complete

---

## CATEGORY 9: SERVICE/PARTS (Add-On Module)

### 9.1 NAPA ProLink API
**Purpose:** Parts ordering
**Implementation:** Search parts, view pricing, place orders from within service module

### 9.2 Tireweb Connections
**Purpose:** Multi-distributor tire ordering
**Cost:** Free API (dealers pay for tires)

---

## INTEGRATION MONITORING

### Health Checks
- Automated daily health checks for all APIs
- Alert if API down >5 minutes
- Fallback to secondary provider automatically

### Performance Tracking
- API response time monitoring (CloudWatch)
- Track error rates per integration
- Cost tracking (budget alerts)

### Dashboard
- Real-time integration status (green/yellow/red)
- Usage statistics (calls/day per integration)
- Cost per month per integration

---

## IMPLEMENTATION PRIORITIES

### Phase 1 (MVP - Weeks 1-20)
1. ✓ NHTSA VIN decode
2. ✓ FastBook valuation
3. ✓ 700Credit
4. ✓ RouteOne
5. ✓ Stripe payments
6. ✓ DocuSign
7. ✓ QuickBooks
8. ✓ AutoTrader
9. ✓ CarGurus
10. ✓ Telnyx SMS
11. ✓ Postmark email

### Phase 2 (Weeks 21-30)
12. ✓ DataOne (enhanced VIN)
13. ✓ CARFAX
14. ✓ Cars.com
15. ✓ Facebook Marketplace
16. ✓ Vitu DMV
17. ✓ Black Book (direct)

### Phase 3 (Weeks 31-36)
18. ✓ NAPA ProLink
19. ✓ Tireweb
20. ✓ AutoCheck (backup)

---

## TOTAL INTEGRATION COSTS (Monthly)

**Estimated Monthly Costs for 100 Dealerships:**

| Category | Service | Cost |
|----------|---------|------|
| VIN Decode | NHTSA + DataOne | $750 (100 paid decodes/day) |
| Valuation | FastBook | $599 (unlimited) |
| Credit | 700Credit | $2,000 (500 credit pulls @ $4) |
| Lenders | RouteOne + DealerTrack | $0 (free) |
| Marketplaces | APIs included | $0 (dealer subscriptions) |
| SMS/Voice | Telnyx | $1,200 (30K SMS @ $0.004) |
| Email | Postmark | $100 (100K emails) |
| Payments | Stripe | $0 (transaction fees paid by dealer) |
| E-Signature | DocuSign | $2,400 (50 users @ $48) |
| Accounting | QuickBooks API | $0 (free) |
| DMV | Vitu | $3,000 (600 transactions @ $5) |
| **TOTAL** | | **~$10,050/month** |

**Per Dealership Cost:** ~$100/month in third-party API fees (absorbed into pricing)

---

**Document Owner:** Integration Team
**Last Updated:** December 24, 2025
**Next Review:** Monthly (as new integrations added)
