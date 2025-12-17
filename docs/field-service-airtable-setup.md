# Field Service Module - Airtable Setup Guide

## Overview

This guide provides step-by-step instructions for creating the 18 Airtable tables required for the YoBot Field Service module.

**Recommended Approach:** Create these tables in your existing `COMMAND_CENTER_BASE` or create a dedicated Field Service base.

---

## Environment Variables

After creating the Airtable base, add to `.env`:

```bash
# Field Service Configuration
FIELD_SERVICE_BASE_ID=appXXXXXXXXXXXXXX    # Your Airtable base ID
GOOGLE_MAPS_API_KEY=AIzaXXXXXXXXXXXXXX     # Google Maps API key
STRIPE_SECRET_KEY=sk_test_XXXXXXXX          # Stripe secret key (if not already set)
OPENAI_API_KEY=sk-XXXXXXXXXXXXXXXX          # OpenAI API key (if not already set)
```

---

## Table 1: FS_Customers

**Purpose:** Core customer records for field service

### Fields

| Field Name | Type | Options/Config |
|------------|------|----------------|
| Customer ID | Autonumber | Primary Key |
| Customer Number | Formula | `"CUST-" & RIGHT("000000" & {Customer ID}, 6)` |
| Customer Type | Single Select | residential, commercial, property_manager |
| First Name | Single Line Text | Required |
| Last Name | Single Line Text | Required |
| Business Name | Single Line Text | Optional |
| Primary Phone | Phone Number | |
| Secondary Phone | Phone Number | Optional |
| Email | Email | |
| Source | Single Select | referral, google, facebook, yelp, home_advisor, angi, thumbtack, website, phone, walk_in, other |
| Source Campaign | Link to another record | → FS_Marketing_Campaigns |
| Referred By Customer | Link to another record | → FS_Customers (self-link) |
| Lifetime Value | Currency | Rollup from FS_Jobs |
| Total Jobs | Count | Rollup from FS_Jobs |
| Average Job Value | Currency | Formula: `{Lifetime Value} / {Total Jobs}` |
| Last Service Date | Date | |
| Customer Since | Created Time | |
| Tier | Single Select | standard, preferred, vip |
| Do Not Service | Checkbox | |
| Tax Exempt | Checkbox | |
| Tax Exempt ID | Single Line Text | |
| Notes | Long Text | |
| Tags | Multiple Select | Create as needed |
| Created At | Created Time | |
| Updated At | Last Modified Time | |

---

## Table 2: FS_Service_Locations

**Purpose:** Service addresses separate from billing addresses

### Fields

| Field Name | Type | Options/Config |
|------------|------|----------------|
| Location ID | Autonumber | Primary Key |
| Customer | Link to another record | → FS_Customers (Required) |
| Location Type | Single Select | primary, secondary, rental, commercial |
| Address Line 1 | Single Line Text | Required |
| Address Line 2 | Single Line Text | |
| City | Single Line Text | Required |
| State | Single Line Text | Required |
| ZIP Code | Single Line Text | Required |
| Country | Single Line Text | Default: "USA" |
| Latitude | Number | Format: Decimal (6 places) |
| Longitude | Number | Format: Decimal (6 places) |
| Geocoded Address | Single Line Text | Auto-populated by backend |
| Property Type | Single Select | single_family, multi_family, condo, townhouse, apartment, commercial, industrial |
| Square Footage | Number | Integer |
| Year Built | Number | Integer |
| Bedrooms | Number | Integer |
| Bathrooms | Number | Decimal (1 place) |
| Stories | Number | Integer |
| Gate Code | Single Line Text | |
| Parking Instructions | Long Text | |
| Access Notes | Long Text | |
| Dogs On Property | Checkbox | |
| Tax Zone | Single Line Text | |
| Is Active | Checkbox | Default: Checked |
| Created At | Created Time | |

---

## Table 3: FS_Equipment

**Purpose:** Track customer-owned equipment (HVAC, water heaters, etc.)

### Fields

| Field Name | Type | Options/Config |
|------------|------|----------------|
| Equipment ID | Autonumber | Primary Key |
| Customer | Link to another record | → FS_Customers (Required) |
| Location | Link to another record | → FS_Service_Locations |
| Equipment Type | Single Select | ac_unit, furnace, heat_pump, water_heater, tankless_water_heater, boiler, air_handler, thermostat, ductwork, mini_split, package_unit, other |
| Trade | Single Select | hvac, plumbing, electrical, appliance |
| Manufacturer | Single Line Text | |
| Model Number | Single Line Text | |
| Serial Number | Single Line Text | |
| Install Date | Date | |
| Warranty Expiration | Date | |
| Warranty Type | Single Select | manufacturer, extended, labor_only, parts_only, full |
| Age Years | Formula | `IF({Install Date}, DATETIME_DIFF(TODAY(), {Install Date}, 'years'), 0)` |
| Condition | Single Select | excellent, good, fair, poor, needs_replacement |
| Last Service Date | Date | |
| Next Maintenance Due | Date | |
| Maintenance Interval Months | Number | Default: 12 |
| Location In Property | Single Line Text | e.g., "Attic", "Garage", "Basement" |
| Tonnage | Number | For HVAC |
| BTU Rating | Number | |
| SEER Rating | Number | For AC |
| Fuel Type | Single Select | electric, gas, propane, oil |
| QR Code | Single Line Text | Auto-generated |
| Photo | Attachment | Multiple files allowed |
| Notes | Long Text | |
| Is Active | Checkbox | Default: Checked |
| Created At | Created Time | |

---

## Table 4: FS_Technicians

**Purpose:** Field technician profiles with GPS tracking

### Fields

| Field Name | Type | Options/Config |
|------------|------|----------------|
| Technician ID | Autonumber | Primary Key |
| Tech Number | Formula | `"TECH-" & RIGHT("0000" & {Technician ID}, 4)` |
| First Name | Single Line Text | Required |
| Last Name | Single Line Text | Required |
| Email | Email | Required |
| Phone | Phone Number | Required |
| Employment Type | Single Select | employee, contractor, subcontractor |
| Hire Date | Date | |
| Trades | Multiple Select | hvac, plumbing, electrical, roofing, general, appliance |
| Certifications | Long Text | JSON array |
| Skill Level | Single Select | apprentice, journeyman, senior, master |
| Status | Single Select | available, on_job, en_route, break, off_duty, vacation, sick, terminated |
| Current Latitude | Number | Format: Decimal (6 places) |
| Current Longitude | Number | Format: Decimal (6 places) |
| Location Updated At | Date | Include time |
| Current Job | Link to another record | → FS_Jobs |
| Default Start Time | Single Line Text | e.g., "08:00" |
| Default End Time | Single Line Text | e.g., "17:00" |
| Hourly Rate | Currency | |
| Overtime Rate | Currency | |
| Commission Percent | Percent | |
| Vehicle Type | Single Line Text | |
| Vehicle ID | Single Line Text | |
| License Plate | Single Line Text | |
| Service Radius Miles | Number | Default: 30 |
| Avg Rating | Number | Format: Decimal (1 place), Rollup |
| Total Jobs Completed | Count | Rollup from FS_Jobs |
| Total Revenue | Currency | Rollup from FS_Jobs |
| Avg Ticket Size | Currency | Formula |
| Callback Rate Percent | Percent | Calculated |
| Conversion Rate Percent | Percent | Calculated |
| Profile Photo | Attachment | Single file |
| Is Active | Checkbox | Default: Checked |
| Created At | Created Time | |

---

## Table 5: FS_Jobs

**Purpose:** Field service work orders

### Fields

| Field Name | Type | Options/Config |
|------------|------|----------------|
| Job ID | Autonumber | Primary Key |
| Job Number | Formula | `"JOB-" & DATETIME_FORMAT({Created At}, "YYYYMMDD") & "-" & RIGHT("0000" & {Job ID}, 4)` |
| Customer | Link to another record | → FS_Customers (Required) |
| Location | Link to another record | → FS_Service_Locations (Required) |
| Technician | Link to another record | → FS_Technicians |
| Job Type | Single Select | service_call, maintenance, installation, repair, inspection, estimate_only, warranty, callback, emergency |
| Trade | Single Select | hvac, plumbing, electrical, roofing, general, appliance |
| Priority | Single Select | emergency, high, medium, low, scheduled |
| Status | Single Select | unscheduled, scheduled, dispatched, en_route, on_site, in_progress, on_hold, completed, cancelled, requires_followup |
| Customer Reported Issue | Long Text | |
| Scheduled Date | Date | |
| Scheduled Start Time | Single Line Text | |
| Scheduled End Time | Single Line Text | |
| Arrival Window Start | Single Line Text | |
| Arrival Window End | Single Line Text | |
| Estimated Duration Minutes | Number | Default: 60 |
| Dispatched At | Date | Include time |
| En Route At | Date | Include time |
| Arrived At | Date | Include time |
| Started At | Date | Include time |
| Completed At | Date | Include time |
| Actual Duration Minutes | Number | Calculated |
| Work Performed | Long Text | |
| Diagnosis | Long Text | |
| Technician Notes | Long Text | |
| Parts Total | Currency | Rollup from FS_Job_Line_Items |
| Labor Total | Currency | Rollup from FS_Job_Line_Items |
| Subtotal | Currency | Formula: `{Parts Total} + {Labor Total}` |
| Discount Amount | Currency | |
| Discount Percent | Percent | |
| Tax Rate | Percent | Default: 8.6 (Phoenix) |
| Tax Amount | Currency | Formula |
| Total | Currency | Formula |
| Payment Status | Single Select | pending, partial, paid, refunded, void |
| Amount Paid | Currency | |
| Balance Due | Currency | Formula |
| Customer Signature | Attachment | Single file |
| Signed By Name | Single Line Text | |
| Signed At | Date | Include time |
| Before Photos | Attachment | Multiple files |
| After Photos | Attachment | Multiple files |
| Equipment Photos | Attachment | Multiple files |
| Customer Feedback Rating | Rating | Max: 5 |
| Customer Feedback Text | Long Text | |
| Is Callback | Checkbox | |
| Original Job | Link to another record | → FS_Jobs (self-link for callbacks) |
| Callback Reason | Single Line Text | |
| AI Recommendations | Long Text | JSON |
| AI Upsell Suggestions | Long Text | JSON |
| Source | Single Select | phone, website, referral, service_agreement, marketing, repeat |
| Campaign | Link to another record | → FS_Marketing_Campaigns |
| Estimate | Link to another record | → FS_Estimates |
| Service Agreement | Link to another record | → FS_Service_Agreements |
| Invoice Number | Single Line Text | |
| Created By | Single Line Text | |
| Created At | Created Time | |
| Updated At | Last Modified Time | |

---

## Table 6: FS_Job_Line_Items

**Purpose:** Parts, labor, and services on jobs

### Fields

| Field Name | Type | Options/Config |
|------------|------|----------------|
| Line Item ID | Autonumber | Primary Key |
| Job | Link to another record | → FS_Jobs (Required) |
| Pricebook Item | Link to another record | → FS_Pricebook |
| Item Type | Single Select | part, labor, service, fee, discount, warranty |
| Name | Single Line Text | Required |
| Description | Long Text | |
| SKU | Single Line Text | |
| Quantity | Number | Required, Default: 1 |
| Unit Price | Currency | Required |
| Extended Price | Currency | Formula: `{Quantity} * {Unit Price}` |
| Cost | Currency | |
| Margin | Percent | Formula |
| Is Taxable | Checkbox | Default: Checked |
| Tax Amount | Currency | Calculated |
| Warranty | Single Line Text | |
| Warranty Months | Number | |
| Labor Hours | Number | |
| Added By Tech | Link to another record | → FS_Technicians |
| Inventory Item | Link to another record | → FS_Inventory |
| Sort Order | Number | |
| Created At | Created Time | |

---

## Table 7: FS_Estimates

**Purpose:** Customer quotes (standard and good-better-best)

### Fields

| Field Name | Type | Options/Config |
|------------|------|----------------|
| Estimate ID | Autonumber | Primary Key |
| Estimate Number | Formula | `"EST-" & DATETIME_FORMAT({Created At}, "YYYYMMDD") & "-" & RIGHT("0000" & {Estimate ID}, 4)` |
| Customer | Link to another record | → FS_Customers (Required) |
| Location | Link to another record | → FS_Service_Locations |
| Job | Link to another record | → FS_Jobs |
| Technician | Link to another record | → FS_Technicians |
| Estimate Type | Single Select | standard, good_better_best, multi_option |
| Status | Single Select | draft, sent, viewed, approved, declined, expired, converted |
| Title | Single Line Text | |
| Description | Long Text | |
| Options JSON | Long Text | For good-better-best options |
| Selected Option | Single Line Text | |
| Subtotal | Currency | |
| Discount Amount | Currency | |
| Tax Amount | Currency | |
| Total | Currency | |
| Valid Until | Date | |
| Deposit Required | Checkbox | |
| Deposit Amount | Currency | |
| Deposit Paid | Checkbox | |
| Financing Available | Checkbox | |
| Financing Terms JSON | Long Text | |
| Customer Signature | Attachment | Single file |
| Signed By Name | Single Line Text | |
| Signed At | Date | Include time |
| PDF URL | URL | |
| Sent At | Date | Include time |
| Viewed At | Date | Include time |
| Approved At | Date | Include time |
| Declined At | Date | Include time |
| Decline Reason | Long Text | |
| Follow Up Date | Date | |
| Follow Up Count | Number | Default: 0 |
| AI Generated | Checkbox | |
| AI Prompt Used | Long Text | |
| Converted To Job | Link to another record | → FS_Jobs |
| Notes | Long Text | |
| Created By | Single Line Text | |
| Created At | Created Time | |
| Updated At | Last Modified Time | |

---

## Table 8: FS_Estimate_Line_Items

**Purpose:** Line items for estimates

### Fields

| Field Name | Type | Options/Config |
|------------|------|----------------|
| Line Item ID | Autonumber | Primary Key |
| Estimate | Link to another record | → FS_Estimates (Required) |
| Option Name | Single Line Text | e.g., "Good", "Better", "Best" |
| Pricebook Item | Link to another record | → FS_Pricebook |
| Item Type | Single Select | part, labor, service, equipment |
| Name | Single Line Text | Required |
| Description | Long Text | |
| Quantity | Number | Default: 1 |
| Unit Price | Currency | |
| Extended Price | Currency | Formula: `{Quantity} * {Unit Price}` |
| Is Taxable | Checkbox | Default: Checked |
| Sort Order | Number | |
| Created At | Created Time | |

---

## Table 9: FS_Pricebook

**Purpose:** Flat-rate pricing database

### Fields

| Field Name | Type | Options/Config |
|------------|------|----------------|
| Pricebook ID | Autonumber | Primary Key |
| SKU | Single Line Text | Required, Unique |
| Name | Single Line Text | Required |
| Description | Long Text | |
| Category | Single Select | parts, labor, services, equipment, fees |
| Subcategory | Single Line Text | |
| Trade | Single Select | hvac, plumbing, electrical, general, appliance |
| Item Type | Single Select | part, labor, flat_rate_service, equipment, diagnostic, permit, disposal |
| Cost | Currency | |
| Price | Currency | Required |
| Member Price | Currency | For service agreement customers |
| Markup Percent | Percent | Formula |
| Margin Percent | Percent | Formula |
| Is Taxable | Checkbox | Default: Checked |
| Labor Hours | Number | |
| Warranty Description | Single Line Text | |
| Warranty Months | Number | |
| Manufacturer | Single Line Text | |
| Vendor | Single Line Text | |
| Track Inventory | Checkbox | |
| Reorder Point | Number | |
| Is Active | Checkbox | Default: Checked |
| Created At | Created Time | |
| Updated At | Last Modified Time | |

---

## Table 10: FS_Inventory

**Purpose:** Parts inventory tracking (warehouse and truck stock)

### Fields

| Field Name | Type | Options/Config |
|------------|------|----------------|
| Inventory ID | Autonumber | Primary Key |
| Pricebook Item | Link to another record | → FS_Pricebook (Required) |
| Location Type | Single Select | warehouse, truck, technician |
| Warehouse Name | Single Line Text | |
| Bin Location | Single Line Text | |
| Technician | Link to another record | → FS_Technicians |
| Vehicle ID | Single Line Text | |
| Quantity On Hand | Number | Required |
| Quantity Reserved | Number | Default: 0 |
| Quantity Available | Number | Formula: `{Quantity On Hand} - {Quantity Reserved}` |
| Reorder Point | Number | |
| Reorder Quantity | Number | |
| Unit Cost | Currency | |
| Average Cost | Currency | |
| Last Cost | Currency | |
| Last Count Date | Date | |
| Last Count Quantity | Number | |
| Vendor | Single Line Text | |
| Vendor Part Number | Single Line Text | |
| Notes | Long Text | |
| Is Active | Checkbox | Default: Checked |
| Created At | Created Time | |
| Updated At | Last Modified Time | |

---

## Table 11: FS_Inventory_Transactions

**Purpose:** Inventory movement history

### Fields

| Field Name | Type | Options/Config |
|------------|------|----------------|
| Transaction ID | Autonumber | Primary Key |
| Inventory Item | Link to another record | → FS_Inventory (Required) |
| Transaction Type | Single Select | purchase, return_to_vendor, transfer_in, transfer_out, used_on_job, adjustment_up, adjustment_down, damaged, expired, count |
| Quantity | Number | Required (can be negative) |
| Unit Cost | Currency | |
| Total Cost | Currency | Formula |
| Running Balance | Number | |
| Reference Type | Single Select | job, purchase_order, transfer, count, adjustment |
| Job | Link to another record | → FS_Jobs |
| Purchase Order Number | Single Line Text | |
| Transfer From | Single Line Text | |
| Transfer To | Single Line Text | |
| Notes | Long Text | |
| Performed By | Single Line Text | |
| Transaction Date | Date | Include time |
| Created At | Created Time | |

---

## Table 12: FS_Service_Agreements

**Purpose:** Maintenance contracts and memberships

### Fields

| Field Name | Type | Options/Config |
|------------|------|----------------|
| Agreement ID | Autonumber | Primary Key |
| Agreement Number | Formula | `"SA-" & YEAR({Created At}) & "-" & RIGHT("00000" & {Agreement ID}, 5)` |
| Customer | Link to another record | → FS_Customers (Required) |
| Location | Link to another record | → FS_Service_Locations |
| Plan Name | Single Line Text | Required |
| Plan Type | Single Select | maintenance, protection, premium, custom |
| Trade | Single Select | hvac, plumbing, electrical, multi_trade |
| Status | Single Select | draft, pending, active, expired, cancelled, suspended |
| Start Date | Date | Required |
| End Date | Date | Required |
| Auto Renew | Checkbox | Default: Checked |
| Annual Price | Currency | Required |
| Monthly Price | Currency | Formula: `{Annual Price} / 12` |
| Billing Frequency | Single Select | annual, semi_annual, quarterly, monthly |
| Benefits JSON | Long Text | Array of included benefits |
| Labor Discount Percent | Percent | |
| Parts Discount Percent | Percent | |
| Priority Service | Checkbox | |
| Waived Diagnostic | Checkbox | |
| Included Visits | Number | |
| Visits Used | Number | Default: 0 |
| Visits Remaining | Number | Formula: `{Included Visits} - {Visits Used}` |
| Covered Equipment | Link to another record | → FS_Equipment (multiple) |
| Terms Document | Attachment | Single file |
| Customer Signature | Attachment | Single file |
| Signed At | Date | Include time |
| Stripe Subscription ID | Single Line Text | |
| Payment Status | Single Select | pending, active, past_due, cancelled |
| Next Billing Date | Date | |
| Cancellation Date | Date | |
| Cancellation Reason | Long Text | |
| Notes | Long Text | |
| Created By | Single Line Text | |
| Created At | Created Time | |
| Updated At | Last Modified Time | |

---

## Table 13: FS_Payments

**Purpose:** Payment records with Stripe integration

### Fields

| Field Name | Type | Options/Config |
|------------|------|----------------|
| Payment ID | Autonumber | Primary Key |
| Payment Number | Formula | `"PAY-" & DATETIME_FORMAT({Created At}, "YYYYMMDD") & "-" & RIGHT("0000" & {Payment ID}, 4)` |
| Customer | Link to another record | → FS_Customers (Required) |
| Job | Link to another record | → FS_Jobs |
| Estimate | Link to another record | → FS_Estimates |
| Invoice Number | Single Line Text | |
| Service Agreement | Link to another record | → FS_Service_Agreements |
| Amount | Currency | Required |
| Payment Method | Single Select | cash, check, credit_card, debit_card, ach, financing, invoice |
| Status | Single Select | pending, processing, completed, failed, refunded, voided |
| Payment Date | Date | |
| Processed Date | Date | Include time |
| Card Last 4 | Single Line Text | |
| Card Brand | Single Line Text | |
| Check Number | Single Line Text | |
| Check Bank Name | Single Line Text | |
| Financing Provider | Single Line Text | |
| Financing Loan ID | Single Line Text | |
| Stripe Payment Intent ID | Single Line Text | |
| Stripe Charge ID | Single Line Text | |
| Processor Response Code | Single Line Text | |
| Processor Response Message | Long Text | |
| Refund Amount | Currency | |
| Refund Date | Date | |
| Refund Reason | Long Text | |
| Refund Transaction ID | Single Line Text | |
| Collected By Tech | Link to another record | → FS_Technicians |
| Notes | Long Text | |
| Receipt Sent | Checkbox | |
| Receipt Sent At | Date | Include time |
| Created At | Created Time | |

---

## Table 14: FS_Schedule_Events

**Purpose:** Dispatch calendar entries

### Fields

| Field Name | Type | Options/Config |
|------------|------|----------------|
| Event ID | Autonumber | Primary Key |
| Technician | Link to another record | → FS_Technicians (Required) |
| Event Type | Single Select | job, break, meeting, training, time_off, travel, personal |
| Job | Link to another record | → FS_Jobs |
| Title | Single Line Text | Required |
| Description | Long Text | |
| Date | Date | Required |
| Start Time | Single Line Text | Required, e.g., "09:00" |
| End Time | Single Line Text | Required, e.g., "10:00" |
| All Day | Checkbox | |
| Travel Time Minutes | Number | |
| Location | Single Line Text | |
| Latitude | Number | Format: Decimal (6 places) |
| Longitude | Number | Format: Decimal (6 places) |
| Color | Single Line Text | Hex code, e.g., "#3B82F6" |
| Recurrence Rule | Single Line Text | RRULE format |
| Recurring Event ID | Link to another record | → FS_Schedule_Events (self-link for parent) |
| Is Cancelled | Checkbox | |
| Cancelled At | Date | Include time |
| Cancelled Reason | Single Line Text | |
| Created By | Single Line Text | |
| Created At | Created Time | |
| Updated At | Last Modified Time | |

---

## Table 15: FS_GPS_Locations

**Purpose:** Technician GPS tracking history

### Fields

| Field Name | Type | Options/Config |
|------------|------|----------------|
| Location ID | Autonumber | Primary Key |
| Technician | Link to another record | → FS_Technicians (Required) |
| Latitude | Number | Format: Decimal (6 places), Required |
| Longitude | Number | Format: Decimal (6 places), Required |
| Accuracy Meters | Number | |
| Altitude Meters | Number | |
| Heading | Number | 0-360 degrees |
| Speed MPH | Number | |
| Address | Single Line Text | Reverse geocoded |
| Job | Link to another record | → FS_Jobs |
| Status | Single Select | available, en_route, on_site, returning |
| Battery Level Percent | Number | |
| Recorded At | Date | Include time, Required |
| Created At | Created Time | |

---

## Table 16: FS_Communications

**Purpose:** Call, SMS, and email logs

### Fields

| Field Name | Type | Options/Config |
|------------|------|----------------|
| Communication ID | Autonumber | Primary Key |
| Customer | Link to another record | → FS_Customers |
| Job | Link to another record | → FS_Jobs |
| Technician | Link to another record | → FS_Technicians |
| Type | Single Select | call_inbound, call_outbound, sms_inbound, sms_outbound, email_inbound, email_outbound, voicemail |
| Direction | Single Select | inbound, outbound |
| From Number | Single Line Text | |
| To Number | Single Line Text | |
| From Email | Email | |
| To Email | Email | |
| Subject | Single Line Text | |
| Content | Long Text | |
| Duration Seconds | Number | For calls |
| Recording URL | URL | |
| Call Disposition | Single Select | answered, no_answer, busy, voicemail, failed |
| AI Handled | Checkbox | |
| AI Generated | Checkbox | |
| AI Transcript | Long Text | |
| AI Summary | Long Text | |
| AI Sentiment | Single Select | positive, neutral, negative |
| Twilio SID | Single Line Text | |
| SendGrid ID | Single Line Text | |
| Status | Single Select | pending, sent, delivered, failed, read |
| Sent At | Date | Include time |
| Delivered At | Date | Include time |
| Read At | Date | Include time |
| Created At | Created Time | |

---

## Table 17: FS_Marketing_Campaigns

**Purpose:** Marketing source tracking and ROI

### Fields

| Field Name | Type | Options/Config |
|------------|------|----------------|
| Campaign ID | Autonumber | Primary Key |
| Name | Single Line Text | Required |
| Channel | Single Select | google_ads, facebook, instagram, yelp, home_advisor, angi, thumbtack, direct_mail, email, radio, tv, referral_program, other |
| Status | Single Select | draft, active, paused, completed |
| Start Date | Date | |
| End Date | Date | |
| Budget | Currency | |
| Spent | Currency | |
| Leads Generated | Count | Rollup from FS_Customers |
| Calls Generated | Count | Rollup from FS_Communications |
| Bookings Generated | Count | Rollup from FS_Jobs |
| Jobs Completed | Count | Rollup from FS_Jobs |
| Revenue Generated | Currency | Rollup from FS_Jobs |
| Cost Per Lead | Currency | Formula: `{Spent} / {Leads Generated}` |
| Cost Per Job | Currency | Formula: `{Spent} / {Jobs Completed}` |
| ROI Percent | Percent | Formula |
| Tracking Code | Single Line Text | |
| Landing Page URL | URL | |
| Notes | Long Text | |
| Created At | Created Time | |
| Updated At | Last Modified Time | |

---

## Table 18: FS_Review_Requests

**Purpose:** Review generation and tracking

### Fields

| Field Name | Type | Options/Config |
|------------|------|----------------|
| Request ID | Autonumber | Primary Key |
| Customer | Link to another record | → FS_Customers (Required) |
| Job | Link to another record | → FS_Jobs (Required) |
| Technician | Link to another record | → FS_Technicians |
| Platform | Single Select | google, yelp, facebook, bbb, thumbtack, angi, home_advisor |
| Status | Single Select | pending, sent, clicked, reviewed, declined |
| Sent At | Date | Include time |
| Clicked At | Date | Include time |
| Review Rating | Number | 1-5 |
| Review Text | Long Text | |
| Review Date | Date | |
| Review URL | URL | |
| Short Link | URL | |
| Reminder Count | Number | Default: 0 |
| Last Reminder At | Date | Include time |
| Created At | Created Time | |

---

## Post-Setup Steps

After creating all 18 tables:

1. **Set up linked record relationships** as specified above
2. **Configure rollup fields** to aggregate data (e.g., Total Jobs on Customers)
3. **Set default values** where specified
4. **Test record creation** in each table to verify relationships work
5. **Copy your Base ID** from the Airtable URL (e.g., `app123456789abcde`)
6. **Add Base ID to `.env`** as `FIELD_SERVICE_BASE_ID`

---

## Quick Import Method (Optional)

If you have CSV files or API access, you can programmatically create tables using the Airtable API. However, manual creation via the Airtable UI is recommended for proper field type configuration.

---

## Support

If you encounter issues during setup, verify:
- All linked record fields point to the correct tables
- Formula fields use proper Airtable formula syntax
- Rollup fields are configured with the correct aggregation function
- Default values are set where specified

---

**Last Updated:** December 2024
**YoBot Version:** Phase 53 - Field Service Module
