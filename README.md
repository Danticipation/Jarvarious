# YoBot® Command Center

**Production-grade control plane for multi-agent operations, automation, and business intelligence.**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

---

## What is YoBot Command Center?

YoBot Command Center is a full-stack TypeScript/React application that serves as the central hub for:

- 🎯 **Multi-Agent Orchestration** - Coordinate AI agents across voice, text, and automation workflows
- 📊 **Real-Time Dashboards** - Monitor metrics, calls, leads, sales, and system health
- 🤖 **Voice Automation** - Tw

ilio-based telephony with ElevenLabs voice synthesis
- 🔍 **Lead Generation** - Apollo.io, Phantombuster, and custom scraping pipelines
- 💰 **Sales & Billing** - Quote generation, invoice processing, Stripe/QuickBooks integration
- 📚 **Knowledge Management** - RAG-powered document ingestion and search
- 🔗 **Integrations** - Airtable, Slack, HubSpot, Zendesk, DocuSign, and more

---

## Technology Stack

### Frontend
- **Framework:** React 19 + TypeScript 5.8
- **Build Tool:** Vite 7
- **Styling:** Tailwind CSS 4.1 with custom YoBot design system
- **State Management:** @tanstack/react-query (no Redux/Zustand)
- **Routing:** Wouter
- **UI Components:** Radix UI primitives

### Backend
- **Runtime:** Node.js 18+ / TypeScript 5.8
- **Framework:** Express 4.21
- **Database:** PostgreSQL with Drizzle ORM
- **Validation:** Zod
- **Process Manager:** tsx (development) / node (production)

### Python (Optional)
- **RAG Engine:** OpenAI-powered document retrieval
- **Calendar Sync:** iCloud calendar integration
- **Dependencies:** See `requirements.txt`

---

## Quick Start

### Prerequisites

- **Node.js:** v18 or higher
- **pnpm:** v9+ (recommended) or npm
- **PostgreSQL:** v14+ (for persistent storage)
- **Python:** 3.9+ (optional, for RAG/calendar features)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/tyson-yobot/command-center.git
   cd command-center
   ```

2. **Install dependencies**
   ```bash
   pnpm install
   # or
   npm install
   ```

3. **Configure environment variables**
   ```bash
   cp .env.example .env
   # Edit .env with your API keys and credentials
   ```

4. **Start development server**
   ```bash
   pnpm dev
   # or
   npm run dev
   ```

   This starts:
   - **Backend:** Express server on `http://localhost:3001`
   - **Frontend:** Vite dev server on `http://localhost:5177` (proxies `/api` to backend)

5. **(Optional) Install Python dependencies**
   ```bash
   pip install -r requirements.txt
   ```

---

## Environment Variables

### Required for Core Operations

```bash
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/yobot

# Server
PORT=3001
NODE_ENV=development

# Airtable (used by 6+ modules)
AIRTABLE_API_KEY=keyXXXXXXXXXXXXXX
AIRTABLE_BASE_ID=appXXXXXXXXXXXXXX
AIRTABLE_TABLE_NAME="Command Center - Metrics Tracker"
COMMAND_CENTER_BASE_ID=appXXXXXXXXXXXXXX
```

### Feature-Specific Variables

#### Phase 1: Voice & Telephony
```bash
TWILIO_ACCOUNT_SID=ACXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX
TWILIO_AUTH_TOKEN=your_auth_token
TWILIO_PHONE_NUMBER=+1XXXXXXXXXX
ELEVENLABS_API_KEY=your_api_key
ELEVENLABS_VOICE_ID=voice_id
VOICEBOT_API_KEY=your_voicebot_key
VOICEBOT_TRIGGER_URL=https://...
VOICEBOT_CALLBACK_URL=https://...
```

#### Phase 2: Lead Scraping
```bash
APOLLO_API_KEY=your_apollo_key
PHANTOMBUSTER_API_KEY=your_phantombuster_key
PHANTOMBUSTER_AGENT_ID=agent_id
LINKEDIN_SESSION_COOKIE=your_session_cookie
APIFY_API_KEY=your_apify_key
```

#### Phase 3: Sales & Documents
```bash
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
GOOGLE_REFRESH_TOKEN=your_refresh_token
DOCUSIGN_ACCESS_TOKEN=your_docusign_token
DOCUSIGN_TEMPLATE_ID=template_id
EMAIL_APP_PASSWORD=your_email_password
```

#### Phase 4: Integrations
```bash
SLACK_WEBHOOK_URL=https://hooks.slack.com/services/...
SLACK_BOT_TOKEN=xoxb-...
STRIPE_SECRET_KEY=sk_test_...
QUICKBOOKS_ACCESS_TOKEN=your_qb_token
QUICKBOOKS_REALM_ID=your_realm_id
HUBSPOT_API_KEY=your_hubspot_key
ZENDESK_API_TOKEN=your_zendesk_token
ZENDESK_DOMAIN=your_domain.zendesk.com
ZENDESK_EMAIL=your_email@example.com
```

#### Phase 6: AI/RAG (Python)
```bash
OPENAI_API_KEY=sk-...
```

#### Optional
```bash
KILL_SWITCH=false
SYSTEM_MODE=live
COMMAND_CENTER_URL=https://your-domain.com
BOOKING_LINK=https://calendly.com/your-link
INTERNAL_API_KEY=your_internal_key
```

**See `.env.example` for a complete list with descriptions.**

---

## Project Structure

```
command-center/
├── client/                    # React frontend (Vite)
│   ├── src/
│   │   ├── components/        # UI components
│   │   │   ├── ui/            # Base primitives (Radix)
│   │   │   ├── analytics-cards/  # Dashboard cards
│   │   │   └── modals/        # Feature modals
│   │   ├── pages/             # Page components
│   │   ├── hooks/             # Custom React hooks
│   │   ├── lib/               # Utilities
│   │   └── types/             # Frontend types
│   ├── public/                # Static assets
│   └── package.json           # Client dependencies
│
├── server/                    # Express backend
│   ├── modules/               # Domain modules (see below)
│   ├── routes/                # Additional route handlers
│   ├── core/                  # Core utilities
│   ├── utils/                 # Helper functions
│   ├── server.ts              # Main entry point
│   ├── routes.ts              # Route registration
│   └── db.ts                  # Database connection
│
├── shared/                    # Shared code (client + server)
│   ├── schema.ts              # Drizzle database schema
│   ├── types.ts               # Shared TypeScript types
│   └── airtableConfig.ts      # Airtable configuration
│
├── docs/                      # Documentation
│   └── architecture/          # Architecture docs
│
├── scripts/                   # Build & dev scripts
├── tests/                     # Test files
├── .env.example               # Environment variable template
├── package.json               # Root workspace configuration
├── pnpm-workspace.yaml        # pnpm workspace config
└── README.md                  # This file
```

---

## Server Modules

All server modules live under `server/modules/`. Each module is self-contained with its own routes, services, and types.

| Module | Purpose | Status | API Routes |
|--------|---------|--------|------------|
| **airtable** | Airtable integration & sync | ✅ Active | `/api/airtable/*` |
| **automation** | Automation batch scripts (1040+ functions) | ⚠️ Not Registered | N/A |
| **auth** | Authentication & RBAC | ✅ Implemented | Middleware only |
| **command-center** | Dashboard metrics & live data | ✅ Active | `/api/command-center/*` |
| **control-center** | Feature flags & configuration | ✅ Implemented | Service layer |
| **lead-scraper** | Apollo, Phantombuster, LinkedIn scraping | ⚠️ Not Registered | N/A |
| **pdf** | PDF generation (quotes, reports) | ✅ Implemented | Service layer |
| **qa** | QA validation & testing | ⚠️ Not Registered | N/A |
| **rag** | RAG engine & knowledge base | ⚠️ Partial | `/api/rag/*` |
| **sales** | Sales order processing | ⚠️ Not Registered | N/A |
| **voice** | Twilio telephony & ElevenLabs TTS | ⚠️ No Routes | N/A |
| **webhooks** | Centralized webhook handling | ⚠️ Not Registered | N/A |

**Note:** Many modules are implemented but not yet registered in the main server. See `docs/architecture/server-modules-inventory.md` for detailed analysis.

---

## Available Scripts

### Development
```bash
# Start full stack (client + server)
pnpm dev

# Start server only
pnpm dev:server

# Start client only
pnpm dev:client

# Run dev environment check
pnpm check
```

### Production
```bash
# Build client for production
pnpm build

# Start production server
pnpm start
```

### Testing
```bash
# Run test suite
pnpm test
```

### Utilities
```bash
# Kill process on port 3000 (Windows)
pnpm kill3000
```

---

## Development Workflow

### 1. Start Development Environment

```bash
pnpm dev
```

This runs both:
- **Backend:** `tsx server/server.ts` (hot reload on file changes)
- **Frontend:** `vite` (HMR for instant updates)

### 2. Access the Application

- **Frontend:** http://localhost:5177
- **Backend API:** http://localhost:3001
- **Health Check:** http://localhost:3001/healthz

### 3. Make Changes

- **Frontend:** Edit files in `client/src/` - changes reflect instantly via HMR
- **Backend:** Edit files in `server/` - server auto-restarts via nodemon
- **Shared Types:** Edit files in `shared/` - used by both client and server

### 4. Build for Production

```bash
# Build client
cd client && npm run build

# Output: client/dist/
# - index.html
# - assets/index-[hash].css
# - assets/index-[hash].js

# Express serves these files in production
```

---

## Testing

### Unit Tests
```bash
pnpm test
```

Uses Jest + ts-jest for TypeScript testing.

### Integration Tests

QA validation system in `server/modules/qa/`:
- Apollo.io scraper validation
- Airtable sync validation
- Voice callback validation
- Sales order processing validation
- Webhook handler validation
- PDF generation validation

*(Tests need to be registered - see Phase 5)*

---

## Deployment

See [`DEPLOY.md`](DEPLOY.md) for detailed deployment instructions.

### Quick Production Deployment

1. **Build client**
   ```bash
   cd client && npm run build
   ```

2. **Set environment variables**
   ```bash
   export NODE_ENV=production
   export PORT=3001
   export DATABASE_URL=postgresql://...
   # ... other vars
   ```

3. **Start server**
   ```bash
   npm start
   # or
   tsx server/server.ts
   ```

Server serves both API and static frontend from `client/dist/`.

---

## Architecture Documentation

Comprehensive architecture documentation is available in `docs/architecture/`:

- **[command-center-overview.md](docs/architecture/command-center-overview.md)** - Complete architecture guide, technology stack, and extension points for Phase 1-6
- **[server-modules-inventory.md](docs/architecture/server-modules-inventory.md)** - Detailed inventory of all 12 server modules with implementation status
- **[reorganization-compliance.md](docs/architecture/reorganization-compliance.md)** - Analysis of current structure vs. proposed reorganization plan

---

## Key Features

### 🎯 Real-Time Dashboard
- Live metrics from Airtable
- Auto-refreshing analytics cards
- System health monitoring
- Call queue management
- Lead funnel visualization

### 🤖 Voice Automation
- Twilio-powered telephony
- ElevenLabs text-to-speech
- Automated call workflows
- Call queue & escalation
- SMS follow-ups

### 🔍 Lead Generation
- Apollo.io API integration
- Phantombuster automation
- LinkedIn profile scraping
- Automatic Airtable storage
- Deduplication & enrichment

### 💰 Sales & Billing
- Quote PDF generation
- Invoice processing
- Stripe payment integration
- QuickBooks sync
- DocuSign e-signatures

### 📚 Knowledge Base
- Multi-format document ingestion (PDF, DOCX, MD, CSV)
- RAG-powered search
- OpenAI embeddings
- Airtable synchronization

### 🔗 Integrations
- **CRM:** Airtable, HubSpot
- **Communication:** Slack, Twilio
- **Payments:** Stripe, QuickBooks
- **Support:** Zendesk
- **Documents:** Google Drive, DocuSign
- **Calendar:** iCloud (Python)

---

## Design System

All UI components follow the **YoBot® Design System**. See [`YOBOT_BRAND_GUIDE.md`](YOBOT_BRAND_GUIDE.md) for:

- Color palette (`#000000` background, `#0d82da` electric blue accents)
- Typography guidelines
- Button styles
- Card layouts
- Animation patterns

**Key Design Principles:**
- Dark mode by default (pure black `#000000`)
- Neon accent colors for CTAs and metrics
- Glass-morphism effects on cards
- Emoji labels for better UX
- Consistent spacing and borders

---

## Agent System

YoBot Command Center coordinates multiple AI agents for different tasks. See [`AGENTS.md`](AGENTS.md) for:

- Agent types and capabilities
- Trigger conditions
- Integration points
- Escalation workflows
- Decision matrices

---

## Contributing

### Code Style
- **TypeScript:** Strict mode, no `any` unless documented
- **React:** Functional components with hooks
- **Naming:** camelCase (TS/JS), PascalCase (components), kebab-case (files)
- **Imports:** Absolute paths using `@/` alias

### Pull Request Process
1. Create feature branch from `main`
2. Write tests for new functionality
3. Ensure `pnpm build` succeeds
4. Update documentation as needed
5. Submit PR with clear description

---

## Troubleshooting

### Port Already in Use
```bash
# Kill process on port 3000 (Windows)
pnpm kill3000

# Or manually:
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

### Module Not Found Errors
```bash
# Reinstall dependencies
rm -rf node_modules
pnpm install
```

### Database Connection Issues
```bash
# Verify DATABASE_URL in .env
echo $DATABASE_URL

# Test PostgreSQL connection
psql $DATABASE_URL
```

### Build Failures
```bash
# Clear Vite cache
rm -rf client/node_modules/.vite
rm -rf client/dist

# Rebuild
cd client && npm run build
```

---

## License

This project is licensed under the [MIT License](LICENSE).

---

## Support & Resources

- **Documentation:** `docs/architecture/`
- **Issues:** [GitHub Issues](https://github.com/tyson-yobot/command-center/issues)
- **Brand Guidelines:** `YOBOT_BRAND_GUIDE.md`
- **Deployment Guide:** `DEPLOY.md`
- **Agent Workflows:** `AGENTS.md`

---

**Built with ❤️ by the YoBot team**
