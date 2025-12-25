# INVENTORY MANAGEMENT MODULE
## Product Requirements Document

**Module:** Inventory Management
**Version:** 1.0
**Priority:** P0 (MVP Critical)

---

## OVERVIEW

The Inventory Management module is the foundation of LotFlow, enabling dealers to track vehicles from acquisition through sale. It includes VIN decoding, pricing tools, reconditioning workflows, photo management, and marketplace syndication.

### Business Objectives

1. **Reduce inventory turn time by 32 days** (industry benchmark for DMS adoption)
2. **Automate 80% of data entry** through VIN decoding and AI
3. **Enable real-time pricing adjustments** based on market data
4. **Eliminate photo quality issues** with AI-powered analysis
5. **Simplify multi-marketplace syndication** to 1-click process

### Success Metrics

| Metric | Target | Measurement |
|--------|--------|-------------|
| Average time to add vehicle | < 3 minutes | Time from VIN entry to "Available" status |
| VIN decode accuracy | 95%+ | Correct make/model/trim match |
| Photo upload success rate | 99%+ | Photos successfully stored and displayed |
| Marketplace syndication success | 98%+ | Vehicles successfully posted to all selected marketplaces |
| Pricing recommendation adoption | 40%+ | % of dealers using AI pricing vs manual |
| Days in inventory (average) | < 45 days | Industry benchmark: 60-75 days |

---

## USER PERSONAS

### Primary Persona: Inventory Manager (Sarah, 35)
- **Role:** Manages 50-100 vehicle inventory for independent dealership
- **Goals:** Quickly add vehicles, price competitively, turn inventory fast
- **Pain Points:** Manual data entry, pricing uncertainty, photo quality, aging inventory
- **Tech Savvy:** Medium (uses smartphone, basic software)
- **Daily Tasks:** Add 2-5 vehicles, update pricing, manage reconditioning, syndicate to marketplaces

### Secondary Persona: General Manager (Mike, 48)
- **Role:** Oversees dealership operations, reviews inventory performance
- **Goals:** Maximize profit margins, minimize aged inventory, track costs
- **Pain Points:** Lack of real-time visibility, manual reporting, overspending on recon
- **Tech Savvy:** Low (relies on reports, not hands-on user)
- **Daily Tasks:** Review inventory reports, approve pricing changes, monitor profitability

### Tertiary Persona: Salesperson (Tom, 28)
- **Role:** Sells vehicles, shows inventory to customers
- **Goals:** Quickly find vehicles matching customer needs, know vehicle details
- **Pain Points:** Outdated inventory info, missing photos, hard to search
- **Tech Savvy:** High (mobile-first, expects instant access)
- **Daily Tasks:** Search inventory, show photos to customers, check availability

---

## FUNCTIONAL REQUIREMENTS

### FR-001: VIN Decoding & Auto-Population

**User Story:**
> As an Inventory Manager, I want to enter a VIN and have vehicle details automatically populated, so I can add inventory in under 3 minutes.

**Acceptance Criteria:**
- ✓ User enters 17-character VIN
- ✓ System validates VIN format (checksum algorithm)
- ✓ System calls VIN decoding API (NHTSA free tier, DataOne paid tier)
- ✓ Auto-populates: year, make, model, trim, body style, engine, transmission, drivetrain, doors, cylinders
- ✓ Displays MSRP if available
- ✓ Shows confidence score (e.g., "95% match")
- ✓ Allows manual override if decode incorrect
- ✓ Error handling: invalid VIN, API timeout, no match found
- ✓ Fallback to manual entry if decode fails

**Business Rules:**
- Use NHTSA API for initial decode (free)
- If NHTSA returns incomplete data (missing trim), call DataOne (paid)
- Cache decoded VIN data for 90 days (avoid redundant API calls)
- Log all decode failures for continuous improvement

**API Endpoint:**
- `POST /v1/vehicles/{id}/decode-vin`

**Database Tables:**
- `lf_vehicles` (store decoded data)
- `lf_vehicle_valuations` (cache valuation data)

---

### FR-002: Photo Management

**User Story:**
> As an Inventory Manager, I want to upload multiple photos via mobile or desktop, so I can quickly showcase vehicles online.

**Acceptance Criteria:**
- ✓ Drag-and-drop upload (desktop)
- ✓ Camera capture (mobile)
- ✓ Batch upload (up to 50 photos)
- ✓ Auto-categorize by photo type (Exterior, Interior, Dashboard, Engine)
- ✓ Set primary photo
- ✓ Reorder photos (drag-and-drop)
- ✓ Delete photos
- ✓ Display loading progress
- ✓ Compress images (WebP format, 1920px max width)
- ✓ Generate thumbnails automatically
- ✓ Store in S3, deliver via CloudFront CDN
- ✓ AI quality scoring (0-100)
- ✓ AI damage detection (flag potential issues)

**Business Rules:**
- Max file size: 10MB per photo
- Supported formats: JPG, PNG, HEIC
- Auto-convert to WebP for web display
- Minimum 1 photo required before vehicle can be "AVAILABLE"
- Primary photo must be exterior front angle
- AI quality score < 50 triggers warning: "Consider retaking this photo"

**AI Features:**
- Computer vision analyzes each photo
- Quality score based on: lighting, focus, framing, clutter
- Damage detection: dents, scratches, rust
- Background removal option (generate clean white background)

**API Endpoints:**
- `POST /v1/vehicles/{id}/photos` (upload)
- `GET /v1/vehicles/{id}/photos` (list)
- `PATCH /v1/vehicles/{id}/photos/{photo_id}` (reorder, set primary)
- `DELETE /v1/vehicles/{id}/photos/{photo_id}` (delete)

**Database Tables:**
- `lf_vehicle_photos`

---

### FR-003: Pricing Tools

**User Story:**
> As an Inventory Manager, I want AI-powered pricing recommendations based on market data, so I can price vehicles competitively without guesswork.

**Acceptance Criteria:**
- ✓ Display market values from multiple sources (KBB, Black Book, NADA)
- ✓ Show comparable listings (same make/model/year/mileage within 50 miles)
- ✓ AI suggests asking price based on:
  - Market data
  - Days in inventory
  - Local demand (using marketplace search data)
  - Dealer's historical gross profit targets
- ✓ Display confidence level (e.g., "85% confidence this price will sell in <30 days")
- ✓ Show price vs. market positioning ("10% below market average")
- ✓ Track price history (all changes logged)
- ✓ Automatic aging alerts (e.g., "Vehicle 60+ days old, suggest $500 reduction")
- ✓ Bulk pricing adjustments (select multiple vehicles, apply % change)

**Business Rules:**
- Minimum price = cost_total * 1.05 (5% minimum margin)
- Price changes > 10% require manager approval
- Aging thresholds:
  - 30 days: Suggest 3% reduction
  - 60 days: Suggest 5% reduction
  - 90 days: Suggest 10% reduction OR wholesale alert
- Refresh market data every 7 days

**AI Model:**
- **Input Features:** VIN, mileage, condition, days_in_inventory, local_zip, competitor_prices, search_volume
- **Output:** Recommended price, expected days_to_sell, gross_profit_forecast
- **Training Data:** Historical sales, market comps, seasonal trends
- **Model Type:** Gradient boosted trees (XGBoost or LightGBM)

**API Endpoints:**
- `POST /v1/vehicles/{id}/get-valuation` (fetch market data)
- `POST /v1/vehicles/{id}/ai-pricing` (get AI recommendation)
- `POST /v1/vehicles/bulk-pricing` (update multiple vehicles)

**Database Tables:**
- `lf_vehicle_valuations`
- `lf_vehicle_pricing_history`

---

### FR-004: Reconditioning Workflow

**User Story:**
> As an Inventory Manager, I want to track reconditioning items with photos and costs, so I don't overspend on vehicles that won't profit.

**Acceptance Criteria:**
- ✓ Create reconditioning checklist per vehicle
- ✓ Line items with: description, type (Mechanical, Body, Detailing), priority, estimated cost
- ✓ Assign items to technicians
- ✓ Track status (Pending, In Progress, Completed)
- ✓ Upload photos per item (before/after)
- ✓ Record actual costs
- ✓ Display total recon costs vs. estimated
- ✓ Alert if recon costs exceed threshold (e.g., >$2,500 on vehicle with $3,000 expected gross)
- ✓ Mark vehicle "Ready for Sale" when all items completed
- ✓ Mobile-friendly for technicians to update status

**Business Rules:**
- Recon cost alert threshold:
  - If (cost_acquisition + cost_recon_estimated) > (expected_sale_price * 0.9), trigger "Marginal Profit Alert"
  - Suggest wholesaling if projected gross < $500
- Recon statuses flow: NOT_STARTED → IN_PROGRESS → COMPLETED
- Auto-change vehicle status to "AVAILABLE" when recon_status = "COMPLETED"

**API Endpoints:**
- `POST /v1/vehicles/{id}/reconditioning-items` (add item)
- `GET /v1/vehicles/{id}/reconditioning-items` (list items)
- `PATCH /v1/vehicles/{id}/reconditioning-items/{item_id}` (update status, actual cost)
- `DELETE /v1/vehicles/{id}/reconditioning-items/{item_id}` (remove item)

**Database Tables:**
- `lf_reconditioning_items`
- `lf_vehicle_costs`

---

### FR-005: Marketplace Syndication

**User Story:**
> As an Inventory Manager, I want to syndicate vehicles to AutoTrader, CarGurus, Cars.com, and Facebook with one click, so I maximize exposure without manual posting.

**Acceptance Criteria:**
- ✓ Configure marketplace accounts once (API keys/credentials)
- ✓ Select marketplaces per vehicle (checkboxes)
- ✓ One-click "Syndicate Now" button
- ✓ Auto-format vehicle description per marketplace requirements
- ✓ Push all photos
- ✓ Map pricing (asking vs internet price per marketplace)
- ✓ Display syndication status (Success, Failed, Pending)
- ✓ Re-syndicate on price/photo changes (optional auto-sync)
- ✓ Remove from marketplaces when sold
- ✓ Error handling: API failures, missing required fields

**Business Rules:**
- Vehicle must have:
  - Status = "AVAILABLE"
  - At least 1 photo
  - Price > 0
  - Description (auto-generated if blank)
- Auto-generate description using AI if none provided:
  - Format: "{Year} {Make} {Model} {Trim} with {mileage} miles. {Features}. {Call to action}."
- Auto-sync changes:
  - Price change → update all marketplaces within 1 hour
  - Photo added → update all marketplaces within 1 hour
  - Status = "SOLD" → remove from all marketplaces within 15 minutes

**Marketplace-Specific Requirements:**
- **AutoTrader:** Requires dealer affiliation ID, supports video
- **CarGurus:** Has "Great Deal" badge algorithm (show dealer how close to badge)
- **Cars.com:** Allows dealer-specific promotional text
- **Facebook Marketplace:** Requires Facebook Business Page, automotive catalog

**API Endpoints:**
- `POST /v1/vehicles/{id}/syndicate` (syndicate to selected marketplaces)
- `GET /v1/vehicles/{id}/syndication-status` (check status)
- `DELETE /v1/vehicles/{id}/syndication` (remove from marketplaces)

**Database Tables:**
- `lf_vehicles` (syndicated_to JSONB field)

---

### FR-006: Inventory Search & Filtering

**User Story:**
> As a Salesperson, I want to quickly search inventory by make, model, price, features, so I can find vehicles matching customer needs in under 30 seconds.

**Acceptance Criteria:**
- ✓ Full-text search (VIN, stock number, make, model, trim)
- ✓ Filter by:
  - Status (Available, Pending, Sold)
  - Make/Model (dropdown with autocomplete)
  - Year range
  - Price range
  - Mileage range
  - Body style
  - Color (exterior/interior)
  - Features (checkbox list)
  - Days in inventory
  - Location
- ✓ Sort by: Price, Mileage, Days in Inventory, Created Date
- ✓ Grid view (photos) or List view (detailed)
- ✓ Save searches
- ✓ Display total count (e.g., "23 vehicles match filters")
- ✓ Real-time updates (if vehicle sold, auto-remove from results)

**Performance Requirements:**
- Search results < 200ms
- Support 10,000+ vehicles per dealership

**API Endpoints:**
- `GET /v1/vehicles?search={query}&filters={...}`

**Database Optimization:**
- PostgreSQL full-text search indexes on: VIN, stock_number, make, model, trim
- Composite indexes on: (dealership_id, status, created_at)
- Partial indexes on: status = 'AVAILABLE'

---

### FR-007: Inventory Reporting

**User Story:**
> As a General Manager, I want daily inventory reports showing aging, turn rate, and profitability, so I can make data-driven decisions.

**Acceptance Criteria:**
- ✓ Dashboard widgets:
  - Total inventory count
  - Total inventory value
  - Average days in inventory
  - Aging buckets (0-30, 31-60, 61-90, 90+ days)
  - Vehicles requiring price reduction
  - Reconditioning pending count
- ✓ Detailed reports:
  - Aging report (sortable by days, value, make)
  - Turn rate by make/model
  - Profitability forecast (expected gross per vehicle)
  - Cost breakdown (acquisition, recon, pack)
- ✓ Export to CSV/Excel
- ✓ Schedule email delivery (daily, weekly)
- ✓ Drill-down to vehicle details from reports

**Business Intelligence:**
- Calculate inventory turn rate: (vehicles_sold_30_days / avg_inventory) * 12
- Industry benchmark: 8-12x annually
- Flag makes/models with turn < 6x (slow movers)
- AI insight: "Toyota Camrys turn 40% faster than Ford Fusions - recommend stocking more Camrys"

**API Endpoints:**
- `GET /v1/vehicles/stats`
- `GET /v1/reports/inventory-aging`
- `GET /v1/reports/turn-rate`

---

## NON-FUNCTIONAL REQUIREMENTS

### NFR-001: Performance
- Vehicle list page load < 500ms (100 vehicles)
- Photo upload < 3 seconds per photo
- VIN decode < 2 seconds
- Search results < 200ms

### NFR-002: Scalability
- Support 10,000 vehicles per dealership
- Support 100 concurrent users per dealership
- Handle 10,000 API requests/minute (across all dealerships)

### NFR-003: Security
- All vehicle photos stored in private S3 bucket
- CloudFront signed URLs (expire after 1 hour)
- VIN data encrypted at rest
- Audit log all pricing changes
- Role-based access: only inventory managers can add/delete vehicles

### NFR-004: Mobile Responsiveness
- All inventory screens mobile-optimized
- Photo upload via camera
- Touch-friendly filters and sorting
- Offline capability: view cached inventory when no connection

### NFR-005: Accessibility
- WCAG 2.1 AA compliant
- Keyboard navigation for all features
- Screen reader compatible
- Color contrast ratios meet standards

---

## WIREFRAMES

### Screen: Add Vehicle

```
┌─────────────────────────────────────────────────┐
│ Add Vehicle                            [Cancel] │
├─────────────────────────────────────────────────┤
│                                                 │
│ VIN *                                           │
│ [___________________] [Decode VIN]              │
│                                                 │
│ Stock Number *        Year *    Make *          │
│ [_______]             [____]    [_______]       │
│                                                 │
│ Model *               Trim      Mileage *       │
│ [_______]             [______]  [______]        │
│                                                 │
│ Asking Price *        Internet Price            │
│ [$_______]            [$_______]                │
│                                                 │
│ Acquisition Cost *    Acquisition Date *        │
│ [$_______]            [MM/DD/YYYY]              │
│                                                 │
│ Acquisition Source *                            │
│ ( ) Auction  ( ) Trade  ( ) Purchase  ( ) Other│
│                                                 │
│ Location                                        │
│ [Lot A-12 ▼]                                    │
│                                                 │
│ Photos                                          │
│ [Drag & Drop or Click to Upload]                │
│ ┌───┐ ┌───┐ ┌───┐                               │
│ │   │ │   │ │   │                               │
│ └───┘ └───┘ └───┘                               │
│                                                 │
│               [Save Vehicle]                     │
└─────────────────────────────────────────────────┘
```

### Screen: Vehicle Detail

```
┌─────────────────────────────────────────────────┐
│ 2023 Toyota Camry SE              [Edit] [Delete]│
│ Stock: A12345  |  VIN: 1HGCM...  |  15,234 miles│
├─────────────────────────────────────────────────┤
│ [Photo Gallery]                    │ Status      │
│ ┌─────────────────────┐            │ AVAILABLE   │
│ │                     │            │             │
│ │    Main Photo       │            │ Pricing     │
│ │                     │            │ Asking:     │
│ └─────────────────────┘            │ $28,995     │
│ [<] [>] 1/12                       │ Internet:   │
│                                    │ $27,995     │
│                                    │             │
│ Details                            │ Days in Inv │
│ • Exterior: Silver                 │ 23 days     │
│ • Interior: Black Leather          │             │
│ • Engine: 2.5L 4-Cyl               │ AI Insights │
│ • Transmission: Automatic          │ ✓ Price comp│
│ • Features: Sunroof, Nav           │ ✓ High deman│
│                                    │ ⚠ Consider  │
│ Costs                              │   $500 redu │
│ Acquisition:    $22,000            │             │
│ Reconditioning: $1,200             │ [AI Pricing]│
│ Total:          $23,200            │             │
│ Expected Gross: $4,795             │ [Syndicate] │
│                                    │             │
│ [Tabs: Overview | Recon | History | Documents]   │
└─────────────────────────────────────────────────┘
```

---

## DEPENDENCIES

### Third-Party Services
- **VIN Decoding:** NHTSA API (free), DataOne API (paid backup)
- **Valuations:** FastBook API (aggregates KBB, Black Book, NADA)
- **Marketplace APIs:** AutoTrader, CarGurus, Cars.com, Facebook Marketplace
- **Storage:** AWS S3 (photos, documents)
- **CDN:** CloudFront (photo delivery)
- **Computer Vision:** Custom model OR Inspektlabs API

### Internal Dependencies
- Authentication service (JWT tokens)
- File upload service (S3 pre-signed URLs)
- AI/ML service (pricing recommendations)

---

## RELEASE PLAN

### Phase 1: MVP (Weeks 1-8)
- ✓ Add vehicle (manual entry)
- ✓ VIN decoding (NHTSA only)
- ✓ Photo upload (basic, no AI)
- ✓ Manual pricing
- ✓ Search and filter
- ✓ Edit/delete vehicle
- ✓ Basic reporting (count, value)

### Phase 2: Enhanced Features (Weeks 9-16)
- ✓ AI pricing recommendations
- ✓ Computer vision photo analysis
- ✓ Reconditioning workflow
- ✓ Marketplace syndication (AutoTrader, CarGurus)
- ✓ Advanced reporting (aging, turn rate)
- ✓ Bulk operations

### Phase 3: Optimization (Weeks 17-20)
- ✓ Mobile app (iOS/Android)
- ✓ Offline mode
- ✓ AI insights dashboard
- ✓ Additional marketplaces (Cars.com, Facebook)
- ✓ Performance optimization (10K+ vehicles)

---

## TESTING REQUIREMENTS

### Unit Tests
- VIN validation logic
- Price calculation functions
- Photo compression/resize

### Integration Tests
- VIN decode API (mock responses)
- Marketplace syndication APIs
- S3 upload/retrieval

### End-to-End Tests
- Add vehicle flow (VIN to Available status)
- Photo upload and display
- Syndication workflow
- Search and filter accuracy

### Performance Tests
- 10,000 vehicles load time
- Concurrent photo uploads (50 photos)
- Search response time with filters

### User Acceptance Tests
- Beta dealers: 5 independent, 2 BHPH, 1 franchise
- Success criteria: Average time to add vehicle < 5 minutes
- Success criteria: 80% of dealers adopt AI pricing within 30 days

---

## ACCEPTANCE CRITERIA

**Module is considered COMPLETE when:**
- ✓ Dealer can add vehicle from VIN in < 3 minutes
- ✓ AI pricing recommendations available for 95%+ of vehicles
- ✓ Photos upload successfully 99%+ of the time
- ✓ Marketplace syndication succeeds 98%+ of the time
- ✓ Search results return in < 200ms
- ✓ Mobile app works offline for viewing inventory
- ✓ All automated tests passing (95%+ code coverage)
- ✓ Beta dealers rate feature 4.5+/5.0

---

**Document Owner:** Product Team
**Last Updated:** December 24, 2025
**Next Review:** January 24, 2026

---

*This PRD is part of the comprehensive LotFlow Implementation Blueprint. For technical specifications, see Database Schema and API Specifications documents.*
