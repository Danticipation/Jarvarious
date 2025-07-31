# YoBotAssistant


## Environment Variables

The server expects an `AIRTABLE_API_KEY` environment variable to authorize API calls.
Copy `.env.example` to `.env` and fill in your key.



## Setup

1. Install the Node.js dependencies:
   ```bash
   npm install
   ```
2. Install the Python requirements if you plan to run the iCloud sync service:
   ```bash
   pip install -r requirements.txt
   ```
3. Copy `.env.example` to `.env` and fill in the environment variables.
4. Start the development server:
   ```bash
   npm run dev
   ```
   The server listens on the port defined by `PORT` (defaults to `3000`).
5. To manually start the iCloud calendar sync run:
   ```bash
   python app.py
   ```

## Environment Variables

The application relies on a number of environment variables for external services. Below is a consolidated list of all variables referenced in the codebase:

YoBotAssistant is the backend command center that powers YoBot’s automation and metrics tracking. It exposes a small Express API and a collection of modules for scraping, voice generation, automation runs and more.

## Running the Express Server

1. Install dependencies:

   ```bash
   npm install
   ```

2. Start the development server:

   ```bash
   npm run dev
   ```

   The server listens on `http://localhost:3000` by default or the value of the `PORT` environment variable.

## Environment Variables

Create a `.env` file based on `.env.example` and fill in the values for your environment. At minimum the server expects:

```bash
AIRTABLE_API_KEY=your-airtable-api-key
AIRTABLE_BASE_ID=your-airtable-base-id
AIRTABLE_TABLE_NAME=Command Center · Metrics Tracker
ICLOUD_USERNAME=your-icloud-username
ICLOUD_PASSWORD=your-icloud-password
DATABASE_URL=postgres-connection-string
```

The `DATABASE_URL` is required for the database pool and `PORT` can be set to change the listening port. Other environment variables such as `ELEVENLABS_API_KEY`, `SLACK_WEBHOOK_URL` or `TWILIO_*` enable additional integrations.

## Available Modules

Server modules live under [`server/modules`](server/modules) and include:

- **airtable** – Airtable integrations and lead management
- **automation** – various automation batch scripts
- **auth** – auth helpers and role utilities
- **command-center** – dashboard metrics and real/live data providers
- **control-center** – configuration helpers
- **lead-scraper** – scraping pipelines for lead generation
- **pdf** – PDF generation utilities
- **qa** – QA tracking and validation
- **rag** – RAG engine and knowledge store helpers
- **sales** – sales order processing
- **scraper** – generic scraping routes
- **voice** – voice generation and callback handling
- **webhooks** – centralized webhook processing

See [`YOBOT_BRAND_GUIDE.md`](YOBOT_BRAND_GUIDE.md) for UI styling guidelines.
YoBot® Command Center
md
Copy
Edit
# 🧠 YoBot® Command Center


```
ADMIN_PASSWORD
AIRTABLE_API_KEY
AIRTABLE_BASE_ID
AIRTABLE_COMMAND_CENTER_BASE_TOKEN
AIRTABLE_PERSONAL_ACCESS_TOKEN
AIRTABLE_TABLE_ID
AIRTABLE_TABLE_NAME
AIRTABLE_VALID_TOKEN
APIFY_API_KEY
APOLLO_API_KEY
BOOKING_LINK
COMMAND_CENTER_URL
DASHBOARD_ID
DATABASE_URL
ELEVENLABS_API_KEY
ELEVENLABS_VOICE_ID
EMAIL_APP_PASSWORD
GOOGLE_CLIENT_ID
GOOGLE_CLIENT_SECRET
GOOGLE_REFRESH_TOKEN
HUBSPOT_API_KEY
HUBSPOT_WEBHOOK_URL
ICLOUD_PASSWORD
ICLOUD_USERNAME
KILL_SWITCH
LINKEDIN_SESSION_COOKIE
MAKE_WEBHOOK_URL
NODE_ENV
OPENAI_API_KEY
PHANTOMBUSTER_AGENT_ID
PHANTOMBUSTER_API_KEY
PORT
QUICKBOOKS_ACCESS_TOKEN
QUICKBOOKS_REALM_ID
REPL_ID
SLACK_BOT_TOKEN
SLACK_CHANNEL_ID
SLACK_WEBHOOK_URL
STRIPE_SECRET_KEY
SYSTEM_MODE
TWILIO_ACCOUNT_SID
TWILIO_AUTH_TOKEN
TWILIO_PHONE_NUMBER
TWILIO_SMS_URL
VOICEBOT_API_KEY
VOICEBOT_TRIGGER_URL
ZENDESK_API_TOKEN
ZENDESK_DOMAIN
ZENDESK_EMAIL

YoBotAssistant is the backend command center that powers YoBot’s automation and metrics tracking. It exposes a small Express API and a collection of modules for scraping, voice generation, automation runs and more.

## Running the Express Server

1. Install dependencies:


## Installation

1. Install Node dependencies in the project root:

   ```bash
   npm install
   ```


2. Start the development server:

   ```bash
   npm run dev
   ```

   The server listens on `http://localhost:3000` by default or the value of the `PORT` environment variable.

2. Install dependencies for the React client:
   ```bash
   cd client && npm install
   ```

3. (Optional) Install Python requirements if you plan to run the sync scripts:
   ```bash
   pip install -r requirements.txt
   ```


## Environment Variables

Create a `.env` file based on `.env.example` and fill in the values for your environment. At minimum the server expects:

```bash
AIRTABLE_API_KEY=<your-airtable-api-key>
AIRTABLE_BASE_ID=your-airtable-base-id
AIRTABLE_TABLE_NAME=Command Center · Metrics Tracker
ICLOUD_USERNAME=your-icloud-username
ICLOUD_PASSWORD=your-icloud-password
DATABASE_URL=postgres-connection-string


The `DATABASE_URL` is required for the database pool and `PORT` can be set to change the listening port. Other environment variables such as `ELEVENLABS_API_KEY`, `SLACK_WEBHOOK_URL` or `TWILIO_*` enable additional integrations.
## Prerequisites
- Real-time dashboards for monitoring metrics
- Integration with Slack, HubSpot, Stripe, QuickBooks, and Airtable
- Automated voice handling, lead scraping, billing, and more


## Available Modules



Not every variable is required for a basic development setup, but specific features (voice automation, Slack integration, lead scraping, etc.) will require the related keys.
Server modules live under [`server/modules`](server/modules) and include:

- **airtable** – Airtable integrations and lead management
- **automation** – various automation batch scripts
- **auth** – auth helpers and role utilities
- **command-center** – dashboard metrics and real/live data providers
- **control-center** – configuration helpers
- **lead-scraper** – scraping pipelines for lead generation
- **pdf** – PDF generation utilities
- **qa** – QA tracking and validation
- **rag** – RAG engine and knowledge store helpers
- **sales** – sales order processing
- **scraper** – generic scraping routes
- **voice** – voice generation and callback handling
- **webhooks** – centralized webhook processing

See [`YOBOT_BRAND_GUIDE.md`](YOBOT_BRAND_GUIDE.md) for UI styling guidelines.

Ensure `AIRTABLE_API_KEY` is provided in your environment before running the server.

These variables are used throughout the server modules for Airtable and iCloud integrations.

## Running the Node/Express Server

Start the API server from the project root:

```bash
npm run dev
```

The server listens on `PORT` (default `3000`).

## Starting the React Client

The front‑end lives in `client/`. Launch the Vite dev server:

```bash
cd client
npm run dev

### 1. Clone the Repo
```bash
git clone https://github.com/tyson-yobot/command-center.git
cd command-center
2. Install Dependencies
bash
Copy
Edit
pnpm install
3. Run Dev Server
bash
Copy
Edit

### 3. Run Dev Server
pnpm dev
🌐 Environment Setup
Create a .env file in the root of the project with the following variables

env
Copy
Edit


## Modules

Server modules live under [`server/modules`](server/modules) and include:

- **airtable** – Airtable integrations and lead management
- **automation** – automation batch scripts
- **auth** – authentication helpers
- **command-center** – metrics and live data providers
- **control-center** – configuration helpers
- **lead-scraper** – scraping pipelines for lead generation
- **pdf** – PDF generation utilities
- **qa** – QA tracking and validation
- **rag** – RAG engine helpers
- **sales** – sales order processing
- **scraper** – generic scraping routes
- **voice** – voice generation and callbacks
- **webhooks** – centralized webhook processing

Refer to the code in each module for detailed usage. UI guidelines are documented in [`YOBOT_BRAND_GUIDE.md`](YOBOT_BRAND_GUIDE.md).
## Environment Variables

At minimum provide the following variables:

```bash
AIRTABLE_API_KEY=your-airtable-api-key
AIRTABLE_BASE_ID=your-airtable-base-id
AIRTABLE_TABLE_NAME=Command Center - Metrics Tracker Table
ICLOUD_USERNAME=your-icloud-username
ICLOUD_PASSWORD=your-icloud-password
DATABASE_URL=postgres-connection-string

```

AIRTABLE_API_KEY=your_airtable_api_key
SLACK_WEBHOOK_URL=your_slack_webhook_url
OPENAI_API_KEY=your_openai_key

📐 YoBot® Design System

ICLOUD_USERNAME=your_icloud_username
ICLOUD_PASSWORD=your_icloud_app_specific_password


```

This starts the React client on port `5173` by default.

## Optional Python Scripts

Two helper scripts provide iCloud calendar syncing:

* `app.py` – a small Flask server that schedules `sync_calendar_to_airtable` every 15 minutes.
* `sync.py` – a standalone script for manual one‑off syncs.

They require the same environment variables as above and the packages listed in `requirements.txt`.

These variables are used throughout the server modules for Airtable and iCloud
integrations.


## Setup

Install the Python dependencies:

```bash
pip install -r requirements.txt
```


## Running Tests

Install dependencies if you haven't already:

```bash
npm install
```

Then run the test suite with:

```bash
npm test
```

## License

This project is licensed under the [MIT License](LICENSE)

## 📐 YoBot® Design System
All components, styles, and behaviors must align with the YoBot® Design System for a consistent user experience.

✅ Global Styling Reference
Element	Style
Background	#000000 (pure black)
Cards	#1a1a1a with electric-blue border-4 border-[#0d82da] and shadow-2xl
Fonts	text-white by default, text-[#c3c3c3] for secondary text
Primary Buttons	.btn-blue, .btn-green, .btn-red, .btn-silver, etc. with emojis for UX
Analytics Cards	Dark background, thin electric-blue border, inner glow

🎨 Components Styling
Buttons: Rounded, large padding, glowing on hover.

Card Containers: Charcoal background #1a1a1a, glowing box shadow #0d82da.

Title Styling: Emoji labels required on every title for better UX.

📌 Quick Tip: Never create new color schemes or button styles that deviate from this structure. This system is built for automation and scalability.

🧩 Command Center Layout
🔲 Main Container
bg-[#000000], text-white, p-10, space-y-12

🚀 Interactive Tools Section
Container styling for all buttons:

bg-[#1a1a1a], border-4 border-[#0d82da], glowing box-shadow

Top Row Buttons (Example):
Emoji	Action	Color
📞	Start Pipeline	Green
💬	Manual Call	Green
🔍	Lead Scraper	Green
✍️	Content Creator	Purple
📩	Mailchimp	Purple

📊 Analytics Dashboard Cards (Live, Auto-Refreshed)
The following cards are powered by real-time data from Airtable and refreshed every 30 seconds.

File	Card Purpose
ABTestCard.tsx	🧪 A/B Script Testing Metrics
AIavatarOverlayCard.tsx	👤 AI Avatar Rendering Overlay
BotalyticsCard.tsx	📈 SmartSpend™ ROI Tracker
CalendarSyncCard.tsx	📆 Calendar Sync Status
CallsCompletedCard.tsx	📞 Calls Completed Count
ComplianceCheckerCard.tsx	✅ Compliance Checklist Completion
ContactRatioCard.tsx	🧠 Contact Rate %
CRMSyncCard.tsx	🗂 CRM Sync Verification
DealsClosedCard.tsx	🟢 Closed Deals Log
FollowUpTrackerCard.tsx	✅ Follow-Up Reminder Tracker
KPIAnalyticsCard.tsx	📊 Master KPI Summary Grid
LeadQualifierCard.tsx	🎯 Lead Score & Source Breakdown
LoggerIntegrityCard.tsx	🕵️‍♂️ Logger Tampering Detection
MissedCallLogCard.tsx	⚠️ Missed Calls Overview
MonthlyRevenueCard.tsx	💰 Monthly Recurring Revenue
PDFGeneratorCard.tsx	🧾 Quotes Generated (PDF)
PersonalityPackCard.tsx	🧠 AI Personality Module Status
QuickActionCard.tsx	🚀 Quick Action Launchpad UI
QuickBooksSyncCard.tsx	💳 QuickBooks Integration Status
RAGInsightCard.tsx	📚 RAG/Knowledge Search Metrics
RepScorecardCard.tsx	🧑‍💼 Agent Scorecard (QA)
SentimentCard.tsx	😄 Avg. Sentiment Score
SlackAlertsCard.tsx	📣 Slack Alert Logger
SmartCalendarCard.tsx	🗓 Smart Calendar Sync/Filters
SmartSpendCard.tsx	🧮 SmartSpend™ Calculations
StripeBillingCard.tsx	💵 Stripe Billing Tracker
TicketReviewCard.tsx	🧾 Zendesk Review Scorecard
TopNavBarCard.tsx	⬆️ Command Center Navbar
VoicePerformanceCard.tsx	🎤 VoiceBot Call Metrics

🧠 AI Agent System
For detailed agent workflows and behavior logic, refer to AGENTS.md.

📂 Related Links
🧠 Design System Wiki

🧱 Deployment Guide (if exists)

📊 Botalytics + SmartSpend™ dashboards

📁 AGENTS.md 

🔧 Build & Notes
All Airtable Base IDs and Table IDs are hardcoded.

No parameters, no shells — the code must be 100% production-ready.

Backend integration is built using Flask.



