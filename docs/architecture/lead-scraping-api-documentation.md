# Lead Scraping API Documentation

## Overview

The Lead Scraping module provides a unified interface for scraping leads from multiple sources including Apollo.io (B2B contacts), Apify (Google Maps businesses), and PhantomBuster (LinkedIn profiles). All endpoints are registered under `/api/lead-scraper`.

### Architecture

```
┌──────────────────────────────────────────────────────┐
│           Lead Scraping Module Architecture           │
└──────────────────────────────────────────────────────┘

┌─────────────────┐
│  Client Request │
└────────┬────────┘
         │
         v
┌─────────────────────────────────────────┐
│  /api/lead-scraper/*                    │
│  (server/modules/lead-scraper/routes.ts)│
└─────────────────┬───────────────────────┘
                  │
         ┌────────┴──────┬──────────────┬────────────────┐
         │               │              │                │
         v               v              v                v
┌────────────────┐ ┌──────────┐ ┌────────────┐ ┌──────────────────┐
│ Apollo.io      │ │  Apify   │ │PhantomBuster│ │ Service          │
│ Scraper        │ │ Scraper  │ │  Scraper   │ │ Endpoints        │
└───────┬────────┘ └─────┬────┘ └──────┬─────┘ └────────┬─────────┘
        │                │              │                │
        v                v              v                v
┌─────────────────────────────────────────────────────────┐
│            scrapingService.ts (Service Layer)            │
│  - scrapeApolloLeads()                                  │
│  - scrapeApifyLeads()                                   │
│  - scrapePhantomBusterLeads()                          │
│  - processScrapeResults()                              │
└─────────────────────┬───────────────────────────────────┘
                      │
                      v
┌─────────────────────────────────────────────────────────┐
│       airtableLeadsService.ts (Storage Layer)           │
│  - bulkCreateScrapedLeads()                            │
│  - calculateLeadQuality()                              │
│  - getScrapedLeads()                                   │
└─────────────────────┬───────────────────────────────────┘
                      │
                      v
┌─────────────────────────────────────────────────────────┐
│         Airtable: Scraped Leads (Universal)             │
│  - Stores all leads from all sources                    │
│  - Deduplication handled by Airtable                    │
│  - Lead quality scoring (0-100)                         │
└─────────────────────────────────────────────────────────┘
```

---

## Module Features

- **Multi-source lead scraping**: Apollo.io, Apify, PhantomBuster
- **Automatic Airtable storage**: All leads stored in Scraped Leads (Universal) table
- **Lead quality scoring**: 0-100 score based on data completeness
- **Deduplication**: Handled by Airtable's unique constraints
- **Slack notifications**: Real-time alerts for successful scrapes
- **Test/Live mode toggle**: Separate modes for testing and production
- **Batch processing**: Handle multiple leads efficiently with rate limiting

---

## Environment Variables

```bash
# Phase 2: Lead Scraping Configuration

# Airtable Base IDs
LEAD_ENGINE_BASE_ID=appXXXXXXXXXXXXXX    # YoBot Lead Engine base
COMMAND_CENTER_BASE_ID=appXXXXXXXXXXXXXX  # Command Center base
AIRTABLE_API_KEY=keyXXXXXXXXXXXXXX       # Airtable API key

# API Keys for Scraping Services
APOLLO_API_KEY=                            # Apollo.io API key
APIFY_API_KEY=                             # Apify API key
PHANTOMBUSTER_API_KEY=                     # PhantomBuster API key

# Notifications
SLACK_WEBHOOK_URL=                         # Slack webhook for notifications

# Optional
HUBSPOT_WEBHOOK_URL=                       # HubSpot CRM sync (optional)
```

---

## API Endpoints

### Core Scraping Endpoints

#### 1. Scrape Apollo.io Leads

**Endpoint:** `POST /api/lead-scraper/scraping/apollo`

**Description:** Scrape B2B contacts from Apollo.io's contact database.

**Request Body:**
```typescript
{
  count?: number;          // Number of leads to scrape (default: 10, max: 25)
  filters?: {
    industry?: string;     // e.g., "technology", "finance", "healthcare"
    location?: string;     // e.g., "United States", "San Francisco, CA"
    jobTitles?: string[];  // e.g., ["CEO", "Director", "VP"]
    companySize?: string;  // e.g., "1-10", "11-50", "51-200"
    seniorityLevel?: string; // e.g., "executive", "director", "manager"
  };
}
```

**Response:**
```typescript
{
  success: boolean;
  leads: Array<{
    fullName: string;
    email: string;
    phone?: string;
    company: string;
    title: string;
    location: string;
    linkedin?: string;
    industry?: string;
    source: "apollo";
  }>;
  count: number;
  stored: boolean;
  savedCount: number;
  scrapeSessionId: string;
}
```

**Example:**
```bash
curl -X POST http://localhost:3001/api/lead-scraper/scraping/apollo \
  -H "Content-Type: application/json" \
  -d '{
    "count": 15,
    "filters": {
      "industry": "technology",
      "location": "San Francisco, CA",
      "jobTitles": ["CEO", "CTO", "Founder"]
    }
  }'
```

---

#### 2. Scrape Apify Leads (Google Maps)

**Endpoint:** `POST /api/lead-scraper/scraping/apify`

**Description:** Scrape local businesses from Google Maps using Apify.

**Request Body:**
```typescript
{
  count?: number;          // Number of leads to scrape (default: 10, max: 20)
  filters?: {
    searchTerms?: string;  // e.g., "restaurants", "law firms", "dentists"
    location?: string;     // e.g., "New York", "Los Angeles"
    minReviews?: number;   // Minimum number of reviews
    minRating?: number;    // Minimum rating (1-5)
  };
}
```

**Response:**
```typescript
{
  success: boolean;
  leads: Array<{
    fullName: string;      // Business owner (or "Business Owner")
    email?: string;
    phone: string;
    company: string;       // Business name
    title: string;         // "Business Owner"
    location: string;      // Full address
    website?: string;
    industry: string;
    source: "apify";
  }>;
  count: number;
  stored: boolean;
  savedCount: number;
  scrapeSessionId: string;
}
```

**Example:**
```bash
curl -X POST http://localhost:3001/api/lead-scraper/scraping/apify \
  -H "Content-Type: application/json" \
  -d '{
    "count": 20,
    "filters": {
      "searchTerms": "coffee shops",
      "location": "Seattle, WA",
      "minReviews": 50
    }
  }'
```

---

#### 3. Scrape PhantomBuster Leads (LinkedIn)

**Endpoint:** `POST /api/lead-scraper/scraping/phantombuster`

**Description:** Scrape LinkedIn profiles using PhantomBuster automation.

**Request Body:**
```typescript
{
  count?: number;          // Number of leads to scrape (default: 10, max: 50)
  filters?: {
    searchKeywords?: string;    // e.g., "CEO OR Director OR Manager"
    location?: string;          // e.g., "United States", "New York"
    connectionLevel?: string;   // e.g., "1st", "2nd", "3rd"
    companySize?: string;       // e.g., "11-50", "51-200"
    industry?: string;          // e.g., "technology", "finance"
  };
}
```

**Response:**
```typescript
{
  success: boolean;
  leads: Array<{
    fullName: string;
    email?: string;        // Estimated email
    phone?: string;
    company: string;
    title: string;
    location: string;
    linkedin: string;      // LinkedIn profile URL
    industry?: string;
    source: "phantombuster";
  }>;
  count: number;
  stored: boolean;
  savedCount: number;
  scrapeSessionId: string;
}
```

**Example:**
```bash
curl -X POST http://localhost:3001/api/lead-scraper/scraping/phantombuster \
  -H "Content-Type: application/json" \
  -d '{
    "count": 30,
    "filters": {
      "searchKeywords": "CEO OR Founder",
      "location": "San Francisco Bay Area",
      "connectionLevel": "2nd",
      "industry": "technology"
    }
  }'
```

---

### Universal Endpoints

#### 4. Launch Universal Scraper

**Endpoint:** `POST /api/lead-scraper/launch-scrape`

**Description:** Universal endpoint to launch any scraper (Apollo, Apify, or PhantomBuster).

**Request Body:**
```typescript
{
  tool: "apollo" | "apify" | "phantombuster";
  count?: number;
  filters?: {
    // Tool-specific filters (see individual endpoints above)
  };
}
```

**Response:**
```typescript
{
  success: boolean;
  message: string;
  leads: Array<ScrapedLead>;
  count: number;
  scrapeSessionId: string;
}
```

**Example:**
```bash
curl -X POST http://localhost:3001/api/lead-scraper/launch-scrape \
  -H "Content-Type: application/json" \
  -d '{
    "tool": "apollo",
    "count": 10,
    "filters": {
      "industry": "technology"
    }
  }'
```

---

#### 5. Get Stored Leads

**Endpoint:** `GET /api/lead-scraper/scraped-leads`

**Description:** Retrieve all stored leads from Airtable.

**Query Parameters:**
```typescript
{
  platform?: "apollo" | "apify" | "phantombuster";  // Filter by platform
  limit?: number;                                   // Max records (default: 100)
}
```

**Response:**
```typescript
{
  success: boolean;
  leads: Array<{
    id: string;              // Airtable record ID
    fields: {
      "👤 Full Name": string;
      "📧 Email": string;
      "📞 Phone": string;
      "🏢 Company": string;
      "💼 Job Title": string;
      "📍 Location": string;
      "📊 Lead Source": string;
      "🔧 Platform": string;
      "⭐ Lead Quality Score": string;
      "📅 Date Added": string;
      "✅ Status": string;
    };
  }>;
  count: number;
}
```

**Example:**
```bash
# Get all leads
curl http://localhost:3001/api/lead-scraper/scraped-leads

# Get Apollo leads only
curl "http://localhost:3001/api/lead-scraper/scraped-leads?platform=apollo&limit=50"
```

---

#### 6. Set Scraping Mode

**Endpoint:** `POST /api/lead-scraper/set-mode`

**Description:** Toggle between test and live scraping modes.

**Request Body:**
```typescript
{
  mode: "test" | "live";
}
```

**Response:**
```typescript
{
  success: boolean;
  mode: "test" | "live";
  message: string;
}
```

**Example:**
```bash
curl -X POST http://localhost:3001/api/lead-scraper/set-mode \
  -H "Content-Type: application/json" \
  -d '{"mode": "test"}'
```

---

#### 7. Get Current Mode

**Endpoint:** `GET /api/lead-scraper/get-mode`

**Description:** Get current scraping mode (test or live).

**Response:**
```typescript
{
  success: boolean;
  mode: "test" | "live";
}
```

**Example:**
```bash
curl http://localhost:3001/api/lead-scraper/get-mode
```

---

### Service Endpoints

#### 8. Process Leads

**Endpoint:** `POST /api/lead-scraper/process-leads`

**Description:** Process and store raw scraped leads.

**Request Body:**
```typescript
{
  platform: "apollo" | "apify" | "phantombuster";
  leads: Array<{
    fullName?: string;
    name?: string;
    email?: string;
    phone?: string;
    company?: string;
    website?: string;
    title?: string;
    location?: string;
    industry?: string;
    linkedin?: string;
  }>;
}
```

**Response:**
```typescript
{
  success: boolean;
  savedCount: number;
  totalLeads: number;
  scrapeSessionId: string;
  recordIds?: string[];
  error?: string;
}
```

---

#### 9. Apollo Service Direct Call

**Endpoint:** `POST /api/lead-scraper/service/apollo`

**Description:** Direct service-level call to Apollo scraper.

**Request Body:**
```typescript
{
  count?: number;
  filters?: ApolloFilters;
}
```

**Response:**
```typescript
{
  success: boolean;
  leads: ScrapedLead[];
  count: number;
  stored: boolean;
  savedCount: number;
  scrapeSessionId: string;
}
```

---

#### 10. Apify Service Direct Call

**Endpoint:** `POST /api/lead-scraper/service/apify`

**Description:** Direct service-level call to Apify scraper.

**Request Body:**
```typescript
{
  count?: number;
  filters?: ApifyFilters;
}
```

**Response:**
```typescript
{
  success: boolean;
  leads: ScrapedLead[];
  count: number;
  stored: boolean;
  savedCount: number;
  scrapeSessionId: string;
}
```

---

#### 11. PhantomBuster Service Direct Call

**Endpoint:** `POST /api/lead-scraper/service/phantombuster`

**Description:** Direct service-level call to PhantomBuster scraper.

**Request Body:**
```typescript
{
  count?: number;
  filters?: PhantomBusterFilters;
}
```

**Response:**
```typescript
{
  success: boolean;
  leads: ScrapedLead[];
  count: number;
  stored: boolean;
  savedCount: number;
  scrapeSessionId: string;
}
```

---

### PhantomBuster-Specific Endpoints

#### 12. Get PhantomBuster Agents

**Endpoint:** `GET /api/lead-scraper/phantombuster/agents`

**Description:** List all available PhantomBuster agents.

**Response:**
```typescript
{
  success: boolean;
  agents: Array<{
    id: string;
    name: string;
    status: string;
    lastLaunch?: string;
  }>;
}
```

---

#### 13. Launch PhantomBuster Agent

**Endpoint:** `POST /api/lead-scraper/phantombuster/agents/:agentId/launch`

**Description:** Launch a specific PhantomBuster agent.

**Request Body:**
```typescript
{
  argument?: {
    // Agent-specific configuration
  };
}
```

**Response:**
```typescript
{
  success: boolean;
  containerId: string;
  message: string;
}
```

---

#### 14. Get PhantomBuster Agent Output

**Endpoint:** `GET /api/lead-scraper/phantombuster/agents/:agentId/output`

**Description:** Retrieve output from a PhantomBuster agent.

**Response:**
```typescript
{
  success: boolean;
  data: any[];
  status: string;
}
```

---

#### 15. Test PhantomBuster Connection

**Endpoint:** `GET /api/lead-scraper/phantombuster/test`

**Description:** Test PhantomBuster API connection.

**Response:**
```typescript
{
  success: boolean;
  message: string;
}
```

---

### Health Check

#### 16. Lead Scraper Health Check

**Endpoint:** `GET /api/lead-scraper/health`

**Description:** Check module health and configuration status.

**Response:**
```typescript
{
  status: "operational";
  module: "lead-scraper";
  timestamp: string;
  capabilities: {
    apollo: boolean;          // API key configured
    apify: boolean;           // API key configured
    phantombuster: boolean;   // API key configured
    airtableStorage: boolean; // Airtable configured
    slackNotifications: boolean; // Slack webhook configured
  };
  endpoints: {
    apollo: string;
    apify: string;
    phantombuster: string;
    launch: string;
    storedLeads: string;
    phantombusterAgents: string;
  };
  features: string[];
}
```

**Example:**
```bash
curl http://localhost:3001/api/lead-scraper/health
```

---

## Data Models

### ScrapedLead Interface

```typescript
interface ScrapedLeadData {
  fullName?: string;    // Full name or name
  name?: string;        // Alternative name field
  email?: string;       // Email address
  phone?: string;       // Phone number
  company?: string;     // Company name
  website?: string;     // Website or LinkedIn URL
  title?: string;       // Job title
  location?: string;    // Location
  industry?: string;    // Industry
  linkedin?: string;    // LinkedIn profile URL
  source?: string;      // Source platform
}
```

### Lead Quality Scoring

Leads are automatically scored 0-100 based on data completeness:

- **Email (30 points)**: Valid email address present
- **Job Title (25 points)**: Decision-maker title (CEO, Director, VP, etc.)
- **Company (20 points)**: Company name present
- **Phone (15 points)**: Phone number present
- **Website/LinkedIn (10 points)**: URL present

**Score Ranges:**
- 80-100: High quality lead
- 60-79: Medium quality lead
- 40-59: Low quality lead
- 0-39: Minimal data lead

---

## Error Handling

### Common Error Responses

```typescript
{
  success: false;
  error: string;  // Error message
}
```

### Error Codes

- **400**: Bad request (invalid parameters)
- **401**: Unauthorized (missing API key)
- **404**: Not found (invalid endpoint)
- **429**: Rate limit exceeded
- **500**: Internal server error
- **503**: Service unavailable (external API down)

### Platform-Specific Errors

**Apollo.io:**
- `APOLLO_API_KEY not configured`
- `Apollo API error: [status code]`
- `Apollo scraping failed: [error message]`

**Apify:**
- `APIFY_API_KEY not configured`
- `Apify run failed: [status code]`
- `Apify scraping timeout`

**PhantomBuster:**
- `PHANTOMBUSTER_API_KEY not configured`
- `PhantomBuster launch failed: [status code]`
- `PhantomBuster scraping timeout or no results`

**Airtable:**
- `LEAD_ENGINE_BASE_ID not configured`
- `AIRTABLE_API_KEY not configured`
- `Airtable API error: [status code]`

---

## Integration Examples

### TypeScript/Node.js

```typescript
import axios from 'axios';

const BASE_URL = 'http://localhost:3001';

// Scrape Apollo leads
async function scrapeApolloLeads() {
  try {
    const response = await axios.post(`${BASE_URL}/api/lead-scraper/scraping/apollo`, {
      count: 25,
      filters: {
        industry: 'technology',
        location: 'San Francisco, CA',
        jobTitles: ['CEO', 'CTO', 'Founder']
      }
    });

    console.log(`Scraped ${response.data.count} leads`);
    console.log(`Saved ${response.data.savedCount} to Airtable`);
    return response.data;
  } catch (error) {
    console.error('Apollo scraping failed:', error.response?.data || error.message);
    throw error;
  }
}

// Get stored leads
async function getStoredLeads(platform?: string) {
  try {
    const url = platform
      ? `${BASE_URL}/api/lead-scraper/scraped-leads?platform=${platform}&limit=50`
      : `${BASE_URL}/api/lead-scraper/scraped-leads`;

    const response = await axios.get(url);
    return response.data.leads;
  } catch (error) {
    console.error('Failed to fetch leads:', error.response?.data || error.message);
    throw error;
  }
}

// Launch universal scraper
async function launchScraper(tool: string, count: number, filters: any) {
  try {
    const response = await axios.post(`${BASE_URL}/api/lead-scraper/launch-scrape`, {
      tool,
      count,
      filters
    });

    return response.data;
  } catch (error) {
    console.error('Scraper launch failed:', error.response?.data || error.message);
    throw error;
  }
}

// Example usage
async function main() {
  // Scrape from Apollo
  const apolloLeads = await scrapeApolloLeads();

  // Scrape from Apify
  const apifyLeads = await launchScraper('apify', 20, {
    searchTerms: 'restaurants',
    location: 'New York'
  });

  // Get all stored leads
  const allLeads = await getStoredLeads();
  console.log(`Total leads in database: ${allLeads.length}`);
}

main();
```

---

### Python

```python
import requests

BASE_URL = 'http://localhost:3001'

# Scrape Apollo leads
def scrape_apollo_leads():
    response = requests.post(
        f'{BASE_URL}/api/lead-scraper/scraping/apollo',
        json={
            'count': 25,
            'filters': {
                'industry': 'technology',
                'location': 'San Francisco, CA',
                'jobTitles': ['CEO', 'CTO', 'Founder']
            }
        }
    )

    data = response.json()
    print(f"Scraped {data['count']} leads")
    print(f"Saved {data['savedCount']} to Airtable")
    return data

# Get stored leads
def get_stored_leads(platform=None):
    params = {}
    if platform:
        params['platform'] = platform
        params['limit'] = 50

    response = requests.get(
        f'{BASE_URL}/api/lead-scraper/scraped-leads',
        params=params
    )

    return response.json()['leads']

# Example usage
if __name__ == '__main__':
    # Scrape leads
    apollo_leads = scrape_apollo_leads()

    # Get all Apollo leads from database
    stored_apollo_leads = get_stored_leads(platform='apollo')
    print(f"Total Apollo leads: {len(stored_apollo_leads)}")
```

---

## Rate Limiting and Best Practices

### Apollo.io
- **Rate Limit**: 100 requests/minute
- **Max per request**: 25 leads
- **Batch delay**: 250ms between batches

### Apify
- **Rate Limit**: Depends on subscription
- **Max per request**: 20 leads
- **Polling timeout**: 30 seconds
- **Recommended delay**: 1 second between requests

### PhantomBuster
- **Rate Limit**: Depends on subscription
- **Max per request**: 50 leads
- **Polling timeout**: 60 seconds
- **Recommended delay**: 1 second between requests

### Airtable Storage
- **Rate Limit**: 5 requests/second
- **Batch size**: 10 records per request
- **Delay**: 250ms between batches

---

## Troubleshooting

### Issue: "API key not configured"

**Solution:**
1. Check `.env` file for required API keys
2. Ensure API key format is correct (no spaces, quotes, etc.)
3. Restart server after updating `.env`

### Issue: "Scraping timeout"

**Solution:**
1. Reduce count parameter (try 10 or fewer)
2. Simplify filters
3. Check external service status
4. Increase timeout in scrapingService.ts

### Issue: "Airtable storage failed"

**Solution:**
1. Verify `LEAD_ENGINE_BASE_ID` is correct
2. Check Airtable API key permissions
3. Verify table name matches: "📥 Scraped Leads (Universal)"
4. Check field names match expected format

### Issue: "Duplicate leads not detected"

**Solution:**
Airtable deduplication relies on unique constraints. Ensure:
1. Email field has unique constraint in Airtable
2. Or implement custom deduplication in scrapingService.ts

### Issue: "No Slack notifications"

**Solution:**
1. Verify `SLACK_WEBHOOK_URL` is configured
2. Test webhook URL with curl
3. Check Slack channel permissions

---

## Module Files

### Core Files

- `server/modules/lead-scraper/routes.ts` - Main router (consolidates all endpoints)
- `server/modules/lead-scraper/scrapingService.ts` - Service layer with API integrations
- `server/modules/lead-scraper/airtableLeadsService.ts` - Airtable storage service
- `server/modules/lead-scraper/realScrapingRoutes.ts` - Apollo/Apify/PhantomBuster routes
- `server/modules/lead-scraper/phantombuster.ts` - PhantomBuster-specific router

### Supporting Files

- `server/modules/lead-scraper/airtableLeadStorage.ts` - Legacy storage (deprecated)
- `server/modules/lead-scraper/airtableIntegrationLogger.ts` - Integration test logging
- `server/modules/lead-scraper/scrapingApiEndpoints.ts` - Universal launcher endpoint
- `server/modules/lead-scraper/scrapingPipeline.ts` - Lead processing pipeline (has merge conflicts, not currently used)

---

## Migration Notes

### From Previous Implementation

If migrating from an older lead scraping setup:

1. **Update import paths**: All `@shared` imports changed to relative paths
2. **New service file**: `airtableLeadsService.ts` replaces direct Airtable calls
3. **Consolidated routes**: All endpoints now under `/api/lead-scraper`
4. **Lead quality scoring**: Automatic 0-100 scoring added
5. **Batch processing**: Built-in rate limiting and delays

### Breaking Changes

- Import paths changed from `@shared/airtableConfig` to `../../../shared/airtableConfig.js`
- `airtableLeadStorage.ts` deprecated in favor of `airtableLeadsService.ts`
- All routes now use consolidated router pattern

---

## Future Enhancements

Planned features for future phases:

- **Email verification**: Validate email addresses before storage
- **Phone validation**: Verify phone number formats
- **Enrichment services**: Additional data from Clearbit, Hunter.io
- **CRM auto-sync**: Automatic sync to HubSpot, Salesforce
- **Lead scoring ML**: Machine learning-based quality scoring
- **Duplicate prevention**: Advanced deduplication before storage
- **Webhook callbacks**: Real-time notifications via webhooks
- **Scheduled scraping**: Cron-based automated scraping
- **Lead nurturing**: Automatic follow-up sequences

---

**Documentation Version:** 1.0
**Last Updated:** December 4, 2024
**Module Status:** Operational ✅
