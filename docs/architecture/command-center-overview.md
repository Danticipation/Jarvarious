# YoBot Command Center - Architecture Overview

**Document Version:** 1.0
**Last Updated:** 2025-12-03
**Purpose:** Comprehensive architecture documentation for the YoBot Command Center web application

---

## Table of Contents

1. [System Overview](#system-overview)
2. [Technology Stack](#technology-stack)
3. [Project Structure](#project-structure)
4. [Frontend Architecture](#frontend-architecture)
5. [Backend Architecture](#backend-architecture)
6. [Data Layer](#data-layer)
7. [Domain Modules](#domain-modules)
8. [External Integrations](#external-integrations)
9. [Extension Points for Phase 1-4](#extension-points-for-phase-1-4)
10. [Development Workflow](#development-workflow)

---

## System Overview

The **YoBot Command Center** is a production-grade, full-stack web application that serves as the central control plane for multi-agent operations, automation, and business intelligence. It provides:

- Real-time dashboards and analytics
- Multi-agent orchestration and monitoring
- CRM, sales, and lead management
- Voice automation and telephony (Twilio-based)
- Knowledge base and RAG-powered insights
- Integration with external platforms (Airtable, Slack, Stripe, QuickBooks, HubSpot)

### Architecture Style

- **Pattern:** Monorepo with client/server separation
- **Communication:** RESTful APIs with JSON payloads
- **Deployment:** Single server hosts both API and static frontend
- **Database:** PostgreSQL with Drizzle ORM

---

## Technology Stack

### Frontend (`client/`)

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Framework** | React 18.3+ | UI library |
| **Build Tool** | Vite 7.0+ | Fast bundler & dev server |
| **Language** | TypeScript 5.8+ | Type safety |
| **Routing** | Wouter 3.3+ | Lightweight client-side routing |
| **State Management** | @tanstack/react-query 5.83+ | Server state caching & sync |
| **Styling** | Tailwind CSS 4.1+ | Utility-first CSS |
| **UI Components** | Radix UI + custom components | Accessible primitives |
| **Icons** | Lucide React | Icon library |
| **HTTP Client** | Axios | API requests |
| **Forms** | React Hook Form | Form state management |
| **Toasts** | Sonner | Toast notifications |

### Backend (`server/`)

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Framework** | Express 4.21+ | Web server |
| **Language** | TypeScript 5.8+ | Type safety |
| **Runtime** | Node.js 18+ (via tsx) | Server execution |
| **Database ORM** | Drizzle ORM 0.44+ | Type-safe database queries |
| **Database** | PostgreSQL | Persistent storage |
| **Validation** | Zod 3.24+ | Schema validation |
| **Security** | Helmet, CORS | HTTP security headers |
| **Logging** | Morgan | HTTP request logging |

### Shared (`shared/`)

- **Schema Definitions:** Drizzle schema, Zod validation
- **Types:** TypeScript interfaces shared between client & server
- **Config:** Airtable and feature configurations

### Development Tools

- **Package Manager:** pnpm (preferred) or npm
- **Dev Server:** Concurrently runs client (Vite) + server (tsx)
- **Testing:** Jest 30.0+ with ts-jest
- **Linting:** ESLint (configured)
- **Git Hooks:** Husky 8.0+

---

## Project Structure

```
command-center/
├── client/                    # Frontend React application
│   ├── src/
│   │   ├── components/        # Reusable UI components
│   │   │   ├── ui/            # Base UI primitives (Radix-based)
│   │   │   ├── analytics-cards/ # Dashboard cards
│   │   │   ├── modals/        # Modal dialogs
│   │   │   ├── features/      # Feature-specific components
│   │   │   └── CommandCenter.tsx
│   │   ├── pages/             # Page components
│   │   │   ├── Command-Center/
│   │   │   │   ├── CommandCenterPage.tsx
│   │   │   │   └── components/
│   │   │   └── Lead-Scraper/
│   │   ├── hooks/             # Custom React hooks
│   │   ├── lib/               # Utility functions
│   │   ├── types/             # Frontend-specific types
│   │   ├── styles/            # Global styles
│   │   ├── utils/             # Helper utilities
│   │   ├── App.tsx            # Root app component
│   │   ├── main.tsx           # Entry point
│   │   └── index.css          # Global styles
│   ├── public/                # Static assets
│   ├── index.html             # HTML entry point
│   ├── vite.config.ts         # Vite configuration
│   ├── tsconfig.json          # TypeScript config
│   ├── tailwind.config.ts     # Tailwind config
│   └── package.json           # Client dependencies
│
├── server/                    # Backend Express application
│   ├── modules/               # Domain modules (see below)
│   │   ├── airtable/          # Airtable integration & sync
│   │   ├── automation/        # Automation batch scripts
│   │   ├── auth/              # Authentication helpers
│   │   ├── command-center/    # Dashboard metrics & live data
│   │   ├── control-center/    # Configuration management
│   │   ├── lead-scraper/      # Lead generation pipelines
│   │   ├── pdf/               # PDF generation
│   │   ├── qa/                # QA tracking & validation
│   │   ├── rag/               # RAG engine & knowledge base
│   │   ├── sales/             # Sales order processing
│   │   ├── voice/             # Voice generation & telephony
│   │   └── webhooks/          # Webhook processing
│   ├── routes/                # Additional route handlers
│   ├── core/                  # Core utilities
│   ├── utils/                 # Helper functions
│   ├── config/                # Server configuration
│   ├── server.ts              # Express server entry point
│   ├── routes.ts              # Main route registration
│   ├── db.ts                  # Database connection
│   └── package.json           # Server dependencies (if separate)
│
├── shared/                    # Shared code between client & server
│   ├── schema.ts              # Drizzle database schema
│   ├── types.ts               # Shared TypeScript types
│   └── airtableConfig.ts      # Airtable configuration
│
├── docs/                      # Documentation
│   └── architecture/          # Architecture docs
│       └── command-center-overview.md
│
├── scripts/                   # Build & dev scripts
├── tests/                     # Test files
├── .env.example               # Environment variable template
├── package.json               # Root workspace configuration
├── pnpm-workspace.yaml        # pnpm workspace config
├── tsconfig.server.json       # Server TypeScript config
├── drizzle.config.ts          # Drizzle ORM config
└── README.md                  # Project README
```

---

## Frontend Architecture

### Entry Point

**File:** `client/src/main.tsx`

```typescript
import ReactDOM from "react-dom/client";
import CommandCenter from "./components/CommandCenter";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <StrictMode>
    <CommandCenter />
  </StrictMode>
);
```

### Routing

- **Library:** Wouter 3.3+
- **Pattern:** Minimal client-side routing; most views are modal-based overlays on the main dashboard
- **Pages:**
  - `/` → Command Center Dashboard (default)
  - `/lead-scraper` → Lead Scraper interface

### State Management

#### Server State (API Data)

- **Tool:** `@tanstack/react-query`
- **Pattern:** Query keys map to API endpoints
- **Example:**

```typescript
const { data: metrics } = useQuery<KpiMetric[]>({
  queryKey: ['/api/kpi-metrics'],
});
```

- **Benefits:**
  - Automatic caching
  - Background refetching
  - Loading & error states
  - Optimistic updates

#### Local UI State

- **Tool:** React `useState`, `useReducer`
- **Scope:** Component-level modal open/close, form inputs, UI toggles
- **No Global Store:** No Redux or Zustand; React Query handles server state

### Component Structure

#### Design System

- **Base Primitives:** Radix UI components wrapped in `client/src/components/ui/`
  - Examples: `button.tsx`, `card.tsx`, `dialog.tsx`, `input.tsx`, etc.
- **Styling:** Tailwind CSS with custom YoBot design tokens
  - Colors: `#000000` (black bg), `#0d82da` (electric blue), `#1a1a1a` (card bg)
  - Patterns: Glow effects, gradients, emojis in labels

#### Feature Components

- **Location:** `client/src/components/`
- **Examples:**
  - `analytics-cards/` — Dashboard metric cards (BotalyticsCard, VoicePerformanceCard)
  - `modals/` — Feature modals (RAGModal, PipelineCallsModal, ManualDialerModal)
  - `features/` — Domain-specific feature components

#### Page Components

- **Location:** `client/src/pages/`
- **Main Page:** `Command-Center/CommandCenterPage.tsx`
  - Displays analytics cards
  - Uses React Query to fetch metrics from `/api/kpi-metrics`
  - Renders modals for quick actions

### API Communication

- **Pattern:** Axios + React Query
- **Proxy:** Vite dev server proxies `/api/*` to `http://localhost:3001`
- **Production:** Express serves the built client from `client/dist`

---

## Backend Architecture

### Entry Point

**File:** `server/server.ts`

- Creates Express app
- Configures middleware (helmet, cors, morgan)
- Registers routes via `registerRoutes(app)` from `server/routes.ts`
- Mounts module-specific routers (e.g., `/api/airtable`)
- Serves static frontend in production

### Route Organization

#### Main Routes (`server/routes.ts`)

Centralized route registration with simplified endpoints:

- `GET /` — Health check
- `GET /healthz` — Health check with timestamp
- `GET /api/feature-status` — Feature registry status
- `POST /api/behavior-tuning` — Update bot behavior
- `GET /api/dashboard-metrics` — Dashboard metrics
- `GET /api/live-activity` — Live activity feed
- `GET /api/system-health` — System health status
- `GET /api/automation-performance` — Automation metrics
- `GET /api/knowledge/stats` — Knowledge base stats
- `GET /api/voice/personas` — Voice personas
- `POST /api/voice/generate` — Voice generation
- `GET /api/calls/active` — Active calls
- `GET /api/calls/metrics` — Call metrics
- `POST /api/system/log-event` — System event logging
- `POST /api/content/create` — Content creation
- `POST /api/pipeline/start` — Start pipeline
- `POST /api/stop-pipeline-calls` — Stop pipeline calls

#### Module Routers

Each domain module can export its own Express router:

- **Airtable:** `/api/airtable/*` → `server/modules/airtable/airtableRouter.ts`
- **Logger:** `/api/logger/*` → `server/routes/loggerWebhookRouter.ts`
- **Pipeline:** Registered via `pipelineDashboardRoutes(app)`

### Middleware Stack

1. **Helmet** — Security headers
2. **CORS** — Cross-origin resource sharing
3. **express.json({ limit: "2mb" })** — JSON body parser
4. **Morgan** — HTTP request logger

### Error Handling

- **404 Handler:** Returns JSON error for undefined API routes
- **Global Error Handler:** Catches unhandled errors, logs, and returns 500

---

## Data Layer

### Database

- **Type:** PostgreSQL
- **ORM:** Drizzle ORM 0.44+
- **Connection:** `server/db.ts` initializes the connection pool
- **Configuration:** `drizzle.config.ts` at root

### Schema

**Location:** `shared/schema.ts`

**Key Tables:**

| Table | Purpose |
|-------|---------|
| `users` | User accounts, roles, and client associations |
| `bots` | Bot configurations and performance metrics |
| `conversations` | Bot conversation history |
| `notifications` | User notifications and alerts |
| `metrics` | Daily bot performance metrics |
| `crmData` | CRM integration data (hot leads, follow-ups, pipeline) |
| `knowledgeItems` | Knowledge base documents |
| `callLogs` | Call history and transcripts |
| `clientCompanies` | Client company records |
| `scannedContacts` | OCR-scanned business card contacts |
| `knowledgeBase` | Advanced knowledge base with RAG metadata |

### Data Access Patterns

- **Direct ORM Queries:** Modules use Drizzle queries directly
- **Validation:** Zod schemas validate API inputs
- **Type Safety:** Shared types ensure consistency between client and server

---

## Domain Modules

### Overview

Domain modules live in `server/modules/` and encapsulate specific business capabilities:

### Module: `airtable/`

**Purpose:** Airtable integration and data synchronization

**Key Files:**
- `airtableRouter.ts` — Express router for Airtable endpoints
- `airtableService.ts` — Business logic for Airtable operations
- `airtableUtils.ts` — Utility functions
- `airtableBase.ts` — Base Airtable client configuration

**Endpoints:**
- CRUD operations on Airtable records
- Sync data between Airtable and PostgreSQL
- QA tracking and logging

**Dependencies:**
- `airtable` npm package
- Environment: `AIRTABLE_API_KEY`, `AIRTABLE_BASE_ID`, `AIRTABLE_TABLE_NAME`

### Module: `automation/`

**Purpose:** Batch automation scripts and scheduled tasks

**Key Files:**
- Various batch files (e.g., `automationBatch15.ts`)

**Capabilities:**
- Automated workflows
- Scheduled task execution
- Batch data processing

### Module: `auth/`

**Purpose:** Authentication and authorization helpers

**Key Files:**
- `auth.ts` — Authentication utilities
- `roles.ts` — Role definitions and checks

**Capabilities:**
- User authentication
- Role-based access control (RBAC)
- Session management

### Module: `command-center/`

**Purpose:** Dashboard metrics and real-time data providers

**Key Files:**
- `commandCenterMetrics.ts` — Metrics computation
- `commandCenterRoutes.ts` — API routes for metrics
- `liveDashboardData.ts` — Live data streaming
- `pipelineDashboardRoutes.ts` — Pipeline-specific routes

**Endpoints:**
- `/api/dashboard-metrics` — Aggregated metrics
- `/api/live-activity` — Real-time activity feed
- Pipeline control endpoints

**Integration Point:**
- **Current:** Provides metrics to frontend cards
- **Future (Phase 1-4):** Can be extended to include telephony, lead, and quoting metrics

### Module: `lead-scraper/`

**Purpose:** Lead generation and web scraping pipelines

**Key Files:**
- `realScrapingRoutes.ts` — Scraping API routes
- `scrapingPipeline.ts` — Scraping workflow orchestration
- `scrapingService.ts` — Core scraping logic
- `phantombuster.ts` — PhantomBuster integration
- `airtableLeadStorage.ts` — Store scraped leads in Airtable

**Capabilities:**
- Google Maps scraping
- LinkedIn scraping (via PhantomBuster)
- Apollo API integration
- Puppeteer-based web scraping
- Lead storage and deduplication

**Integration Point:**
- **Current:** Leads stored in Airtable
- **Future (Phase 2):** Extend with unified Lead domain model, expose as `/api/leads/*`

### Module: `pdf/`

**Purpose:** PDF generation for quotes, invoices, reports

**Key Files:**
- PDF generation utilities

**Capabilities:**
- Generate PDF documents
- Template-based rendering

**Integration Point:**
- **Future (Phase 3):** Extend for quote and invoice generation

### Module: `qa/`

**Purpose:** Quality assurance tracking and validation

**Key Files:**
- `qaValidationSystem.ts` — Validation logic
- `qaTestEndpoints.ts` — QA API routes
- `qaTracker.ts` — QA tracking utilities

**Capabilities:**
- Track QA metrics
- Validate bot responses
- Performance scoring

### Module: `rag/`

**Purpose:** RAG (Retrieval-Augmented Generation) engine and knowledge base

**Key Files:**
- Knowledge retrieval and ingestion logic

**Capabilities:**
- Document ingestion
- Vector search
- Context retrieval for AI agents

**Integration Point:**
- **Current:** Powers RAG insights in dashboard
- **Future:** Can integrate with telephony for context-aware call handling

### Module: `sales/`

**Purpose:** Sales order processing and event tracking

**Key Files:**
- `salesOrderProcessor.ts` — Order processing logic
- `realSalesOrderRoutes.ts` — Sales API routes
- `salesEventTracker.ts` — Event tracking

**Capabilities:**
- Create and manage sales orders
- Track sales events
- Integration with CRM

**Integration Point:**
- **Future (Phase 3):** Extend for quoting and invoicing workflows

### Module: `voice/`

**Purpose:** Voice generation, telephony, and callback handling

**Key Files:**
- `voiceCallbackSystem.ts` — Twilio callback handling
- `voiceAutomation.ts` — Automated voice workflows
- `voiceGeneration.ts` — ElevenLabs voice synthesis
- `voiceBotCallback.ts` — Bot callback logic
- `speak.ts` — Voice playback utilities
- `voiceControl.ts` — Voice control logic

**Capabilities:**
- **Telephony:** Twilio integration for outbound/inbound calls
- **Voice Synthesis:** ElevenLabs text-to-speech
- **Call Automation:** Voicebot workflows
- **Callback Handling:** Process Twilio webhooks

**Dependencies:**
- `twilio` npm package
- Environment: `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_PHONE_NUMBER`
- `ELEVENLABS_API_KEY`, `ELEVENLABS_VOICE_ID`

**Integration Point:**
- **Current:** Basic telephony infrastructure exists
- **Future (Phase 1):** Extend with provider-agnostic interface, UI components for call control, live call status

### Module: `webhooks/`

**Purpose:** Centralized webhook processing for external services

**Key Files:**
- Webhook handlers for Slack, Twilio, Stripe, etc.

**Capabilities:**
- Process incoming webhooks
- Validate signatures
- Route events to appropriate handlers

---

## External Integrations

The system integrates with multiple external services:

| Service | Purpose | Module | Dependencies |
|---------|---------|--------|--------------|
| **Twilio** | Telephony (voice/SMS) | `voice/` | `twilio` npm package |
| **ElevenLabs** | Voice synthesis | `voice/` | API key |
| **Airtable** | No-code database & CRM | `airtable/` | `airtable` npm package |
| **Stripe** | Payment processing | TBD | `stripe` npm package |
| **QuickBooks** | Accounting | TBD | OAuth tokens |
| **Slack** | Team communication & alerts | `webhooks/` | `@slack/events-api` |
| **HubSpot** | CRM | TBD | API key |
| **OpenAI** | AI/LLM | `rag/` | API key |
| **Puppeteer** | Web scraping | `lead-scraper/` | `puppeteer` npm package |
| **PhantomBuster** | LinkedIn scraping | `lead-scraper/` | API key |
| **Apollo** | Lead data API | `lead-scraper/` | API key |
| **Nodemailer** | Email sending | TBD | SMTP credentials |

**Configuration:**
- All API keys and credentials are stored in `.env` (see `.env.example`)
- Secrets are never committed to version control

---

## Extension Points for Phase 1-4

Based on the architecture analysis, here are the recommended extension points for implementing the new features:

### Phase 1: Telephony Core

**Existing Foundation:**
- ✅ Twilio already integrated in `server/modules/voice/`
- ✅ Callback system exists in `voiceCallbackSystem.ts`
- ✅ Voice automation in `voiceAutomation.ts`

**Recommended Extension Points:**

1. **Create a Telephony Domain Module:**
   - **Location:** `server/modules/telephony/` (or enhance `voice/`)
   - **Files:**
     - `telephonyProvider.ts` — Provider-agnostic interface
     - `twilioAdapter.ts` — Twilio implementation
     - `telephonyRoutes.ts` — API routes for call operations
     - `telephonyTypes.ts` — Call, PhoneNumber, CallStatus types

2. **Frontend Telephony UI:**
   - **Location:** `client/src/components/telephony/`
   - **Components:**
     - `CallPanel.tsx` — Dialpad and call controls
     - `IncomingCallToast.tsx` — Incoming call notification
     - `CallHistoryCard.tsx` — Recent calls display
   - **State:** React Query hooks for active calls, call history
   - **API Endpoints:** `/api/calls/place`, `/api/calls/hangup`, `/api/calls/transfer`, `/api/calls/events`

3. **Database Extensions:**
   - ✅ `callLogs` table already exists in `shared/schema.ts`
   - Extend with additional fields if needed (e.g., recording URL, transfer history)

### Phase 2: Leads & Lead Scraping

**Existing Foundation:**
- ✅ `server/modules/lead-scraper/` with scraping pipelines
- ✅ Leads stored in Airtable via `airtableLeadStorage.ts`

**Recommended Extension Points:**

1. **Create a Unified Lead Domain:**
   - **Location:** `server/modules/leads/` (new module)
   - **Files:**
     - `leadTypes.ts` — Lead, LeadStatus, LeadSource types
     - `leadService.ts` — Business logic (create, update, assign, filter)
     - `leadRoutes.ts` — API routes (`/api/leads/*`)
     - `leadRepository.ts` — Database queries (Drizzle)

2. **Database Extensions:**
   - Add `leads` table to `shared/schema.ts` with fields:
     - `id`, `name`, `company`, `email`, `phone`, `source`, `status`, `tags`, `assignedAgentId`, `createdAt`, `updatedAt`

3. **Frontend Lead UI:**
   - **Location:** `client/src/components/leads/`
   - **Components:**
     - `LeadsList.tsx` — Lead list view with filters
     - `LeadDetail.tsx` — Lead detail view with activity timeline
     - `LeadScrapeModal.tsx` — Trigger scraping

4. **Integrate Scraping:**
   - Keep `lead-scraper/` module for scraping logic
   - Have scrapers call `leadService.create()` to store leads in unified model
   - Expose scraping via `/api/leads/scrape` endpoint

### Phase 3: Quoting and Invoicing

**Existing Foundation:**
- ✅ `server/modules/pdf/` for PDF generation
- ✅ `server/modules/sales/` for sales order processing
- ✅ Stripe integration (in dependencies)

**Recommended Extension Points:**

1. **Create a Billing Domain:**
   - **Location:** `server/modules/billing/` (new module)
   - **Files:**
     - `billingTypes.ts` — Quote, Invoice, LineItem, Payment types
     - `quoteService.ts` — Quote CRUD and conversion to invoice
     - `invoiceService.ts` — Invoice CRUD and payment tracking
     - `billingRoutes.ts` — API routes (`/api/quotes/*`, `/api/invoices/*`)
     - `stripeAdapter.ts` — Stripe payment processing (abstracted)
     - `quickbooksAdapter.ts` — QuickBooks sync (abstracted)

2. **Database Extensions:**
   - Add tables to `shared/schema.ts`:
     - `quotes` — id, leadId, status, items (jsonb), subtotal, tax, discount, total, createdAt
     - `invoices` — id, quoteId, status, items (jsonb), subtotal, tax, discount, total, paidAt, createdAt
     - `payments` — id, invoiceId, amount, method, stripePaymentId, createdAt

3. **Frontend Billing UI:**
   - **Location:** `client/src/components/billing/`
   - **Components:**
     - `QuoteEditor.tsx` — Create/edit quotes
     - `InvoiceView.tsx` — View invoice with payment status
     - `BillingTimeline.tsx` — Quote/invoice history in lead detail view

4. **Integrate with Sales:**
   - Link quotes/invoices to leads
   - Display in lead activity timeline
   - Trigger from lead detail view

### Phase 4: Emailing and Communications

**Existing Foundation:**
- ✅ `nodemailer` in dependencies
- ✅ Email config in `.env` (`EMAIL_APP_PASSWORD`)

**Recommended Extension Points:**

1. **Create an Email Domain:**
   - **Location:** `server/modules/email/` (new module)
   - **Files:**
     - `emailTypes.ts` — EmailMessage, EmailTemplate types
     - `emailProvider.ts` — Provider-agnostic interface
     - `sendgridAdapter.ts` or `nodemailerAdapter.ts` — Email sending implementation
     - `emailTemplates.ts` — Template definitions
     - `emailRoutes.ts` — API routes (`/api/email/send`, `/api/email/templates`)

2. **Database Extensions:**
   - Add `emailLogs` table to `shared/schema.ts`:
     - `id`, `leadId`, `from`, `to`, `subject`, `body`, `templateId`, `status`, `sentAt`, `createdAt`

3. **Frontend Email UI:**
   - **Location:** `client/src/components/email/`
   - **Components:**
     - `EmailComposer.tsx` — Compose and send emails
     - `EmailTemplateSelector.tsx` — Select email template
     - `EmailHistory.tsx` — Email history in lead detail view

4. **Integrate with Leads and Billing:**
   - Attach quotes/invoices to emails
   - Display email history in lead activity timeline
   - Trigger email from lead or invoice pages

---

## Development Workflow

### Local Development

1. **Install Dependencies:**
   ```bash
   pnpm install
   # or
   npm install
   ```

2. **Configure Environment:**
   ```bash
   cp .env.example .env
   # Edit .env with your credentials
   ```

3. **Start Dev Server:**
   ```bash
   npm run dev
   ```
   This runs:
   - **Backend:** `tsx server/server.ts` on `http://localhost:3001`
   - **Frontend:** Vite dev server on `http://localhost:5177` (proxies `/api/*` to backend)

4. **Access Application:**
   - Open browser to `http://localhost:5177`

### Testing

```bash
npm test
```
- Uses Jest + ts-jest
- Test files located in `tests/` directory
- Module-specific tests should be co-located with modules

### Building for Production

```bash
npm run build
```
- Builds client to `client/dist/`
- Express serves static files from `client/dist/` in production

### Deployment

- Server runs on port defined by `PORT` environment variable (default: 3001)
- Single server process serves both API and frontend
- Database connection via `DATABASE_URL` environment variable

---

## Key Architectural Decisions

### Why No Global State Management (Redux/Zustand)?

- **React Query handles server state:** Caching, refetching, invalidation
- **Local state sufficient for UI:** Modal open/close, form inputs
- **Simpler architecture:** Fewer dependencies, less boilerplate

### Why Wouter Over React Router?

- **Lightweight:** 1.5KB vs. 40KB+
- **Simple API:** Matches the minimal routing needs of the app
- **Good Enough:** Most views are modal overlays, not full page routes

### Why Drizzle Over Prisma/TypeORM?

- **Type Safety:** First-class TypeScript support
- **Performance:** Lightweight, no runtime overhead
- **Flexibility:** SQL-like query builder, closer to raw SQL

### Why Vite Over CRA/Next.js?

- **Speed:** Instant HMR, fast cold starts
- **Modern:** ESM-first, native TypeScript support
- **Simplicity:** No framework lock-in, works with plain React

---

## Next Steps

With this architecture documented, you can now proceed with:

1. **Phase 1:** Implement telephony core with provider-agnostic interface
2. **Phase 2:** Create unified lead domain and extend scraping
3. **Phase 3:** Build quoting and invoicing workflows
4. **Phase 4:** Add email composition and template system
5. **Phase 5:** Progressive hardening, observability, and agent integration

**Important:**
- Follow existing patterns (folder structure, naming conventions, API design)
- Keep modules cohesive and boundaries clear
- Write tests for new functionality
- Document new endpoints and types

---

**End of Document**
