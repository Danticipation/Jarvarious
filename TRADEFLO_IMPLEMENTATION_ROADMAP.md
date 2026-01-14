# TradeFlo Implementation Roadmap
## AI-Native Field Service Management Platform

**Status**: Backend API Complete (15 modules, 120+ endpoints) | Frontend: Not Started
**Priority**: Desktop-first with extensive mobile capabilities
**Approach**: ADAPT existing Command Center components, EXTEND TradeFlo backend

---

## EXISTING FOUNDATION (Already Built)

### Backend API (✅ Complete - 15 Modules)
- `/api/tradeflo/auth` - Authentication & MFA (950 lines)
- `/api/tradeflo/companies` - Multi-tenant company management (800 lines)
- `/api/tradeflo/users` - User & role management (700 lines)
- `/api/tradeflo/customers` - Customer & property management (850 lines)
- `/api/tradeflo/estimates` - Estimates & proposals (950 lines)
- `/api/tradeflo/pricebook` - Service & parts catalog (800 lines)
- `/api/tradeflo/jobs` - Job lifecycle management (1,100 lines)
- `/api/tradeflo/invoices` - Invoicing & payments (900 lines)
- `/api/tradeflo/scheduling` - AI scheduling with 6-factor scoring (1,200 lines)
- `/api/tradeflo/analytics` - ML-based forecasting & KPIs (1,300 lines)
- `/api/tradeflo/inventory` - Multi-location inventory (884 lines)
- `/api/tradeflo/service-agreements` - Recurring revenue/MRR (916 lines)
- `/api/tradeflo/communications` - SMS/Email/Call logging (881 lines)
- `/api/tradeflo/equipment` - Asset & equipment tracking (776 lines)
- `/api/tradeflo/index` - Route aggregator (63 lines)

**Total**: 17,121 lines of production TypeScript

### Database Schema (✅ Complete)
**File**: `server/db/schema/tradeflo.ts` (2,266 lines)
- 40+ tables with strategic indexing (90+ indexes)
- Multi-tenant architecture with company isolation
- Soft deletes, audit trails, full-text search ready
- Zod validation schemas generated for all tables

---

## GAPS TO FILL (Backend Extensions)

### Missing API Modules (8 modules needed)

#### 1. **AI Services Module** ⭐ PRIORITY #1
**File**: `server/routes/tradeflo/ai.ts` (new)

```typescript
// AI Services Endpoints
POST   /api/tradeflo/ai/receptionist/call/handle       // Handle inbound call
POST   /api/tradeflo/ai/receptionist/sms/respond       // AI SMS responses
POST   /api/tradeflo/ai/dispatcher/optimize            // Route optimization
POST   /api/tradeflo/ai/dispatcher/assign-best         // Best technician match
POST   /api/tradeflo/ai/estimator/generate             // Generate estimate from photos
POST   /api/tradeflo/ai/estimator/analyze-photos       // Photo analysis
POST   /api/tradeflo/ai/copilot/command                // Natural language commands
POST   /api/tradeflo/ai/copilot/suggest                // Proactive suggestions
POST   /api/tradeflo/ai/coach/real-time                // Real-time coaching
POST   /api/tradeflo/ai/coach/feedback                 // Post-call feedback
POST   /api/tradeflo/ai/voice/synthesize               // Text-to-speech
POST   /api/tradeflo/ai/transcribe                     // Speech-to-text
```

**Integrations Required**:
- OpenAI GPT-4o (reasoning)
- Anthropic Claude (complex analysis)
- ElevenLabs (voice synthesis)
- Whisper (transcription)

#### 2. **Leads Module**
**File**: `server/routes/tradeflo/leads.ts` (new)

```typescript
POST   /api/tradeflo/leads                             // Create lead
GET    /api/tradeflo/leads                             // List leads with filtering
GET    /api/tradeflo/leads/:id                         // Get lead details
PATCH  /api/tradeflo/leads/:id                         // Update lead
POST   /api/tradeflo/leads/:id/convert                 // Convert to customer
POST   /api/tradeflo/leads/:id/qualify                 // AI lead scoring
POST   /api/tradeflo/leads/webhook/google-lsa          // Google LSA webhook
POST   /api/tradeflo/leads/webhook/thumbtack           // Thumbtack webhook
POST   /api/tradeflo/leads/webhook/angi                // Angi webhook
GET    /api/tradeflo/leads/sources/stats               // Lead source analytics
```

#### 3. **Marketing Module**
**File**: `server/routes/tradeflo/marketing.ts` (new)

```typescript
GET    /api/tradeflo/marketing/campaigns               // List campaigns
POST   /api/tradeflo/marketing/campaigns               // Create campaign
GET    /api/tradeflo/marketing/campaigns/:id/stats     // Campaign performance
GET    /api/tradeflo/marketing/roi                     // ROI dashboard
POST   /api/tradeflo/marketing/email/blast             // Email campaigns
POST   /api/tradeflo/marketing/sms/broadcast           // SMS broadcasts
```

#### 4. **Reviews Module**
**File**: `server/routes/tradeflo/reviews.ts` (new)

```typescript
GET    /api/tradeflo/reviews                           // List reviews
POST   /api/tradeflo/reviews                           // Create review
POST   /api/tradeflo/reviews/:id/respond               // AI response generation
POST   /api/tradeflo/reviews/request/:customerId       // Request review
GET    /api/tradeflo/reviews/stats                     // Reputation analytics
POST   /api/tradeflo/reviews/webhook/google            // Google review webhook
```

#### 5. **Knowledge Base Module**
**File**: `server/routes/tradeflo/knowledge-base.ts` (new)

```typescript
GET    /api/tradeflo/knowledge-base                    // List knowledge bases
POST   /api/tradeflo/knowledge-base                    // Create knowledge base
PATCH  /api/tradeflo/knowledge-base/:id                // Update content
POST   /api/tradeflo/knowledge-base/:id/embed          // Generate embeddings
POST   /api/tradeflo/knowledge-base/search             // RAG search
```

#### 6. **Automations Module**
**File**: `server/routes/tradeflo/automations.ts` (new)

```typescript
GET    /api/tradeflo/automations                       // List workflows
POST   /api/tradeflo/automations                       // Create workflow
POST   /api/tradeflo/automations/:id/run               // Manual trigger
GET    /api/tradeflo/automations/:id/history           // Execution history
```

#### 7. **Reports Module**
**File**: `server/routes/tradeflo/reports.ts` (new)

```typescript
GET    /api/tradeflo/reports/revenue                   // Revenue reports
GET    /api/tradeflo/reports/technicians               // Technician performance
GET    /api/tradeflo/reports/customers                 // Customer reports
GET    /api/tradeflo/reports/aging                     // AR aging
POST   /api/tradeflo/reports/export                    // Export to PDF/Excel
POST   /api/tradeflo/reports/custom                    // Custom report builder
```

#### 8. **Uploads Module**
**File**: `server/routes/tradeflo/uploads.ts` (new)

```typescript
POST   /api/tradeflo/uploads/image                     // Upload images (S3/Cloudinary)
POST   /api/tradeflo/uploads/document                  // Upload PDFs/docs
GET    /api/tradeflo/uploads/:id                       // Get upload
DELETE /api/tradeflo/uploads/:id                       // Delete upload
```

---

## DATABASE SCHEMA EXTENSIONS

### Additional Tables Needed

```typescript
// In server/db/schema/tradeflo.ts

// Leads table (extend existing customers table relationship)
export const leads = pgTable('tradeflo_leads', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id').references(() => companies.id).notNull(),
  // ... rest of lead fields
});

// Marketing campaigns table
export const marketingCampaigns = pgTable('tradeflo_marketing_campaigns', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id').references(() => companies.id).notNull(),
  // ... campaign fields
});

// Reviews table
export const reviews = pgTable('tradeflo_reviews', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id').references(() => companies.id).notNull(),
  customerId: uuid('customer_id').references(() => customers.id),
  jobId: uuid('job_id').references(() => jobs.id),
  // ... review fields
});

// AI Agents table
export const aiAgents = pgTable('tradeflo_ai_agents', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id').references(() => companies.id).notNull(),
  type: aiAgentTypeEnum('type').notNull(), // receptionist, dispatcher, estimator, coach, copilot
  // ... agent config
});

// AI Conversations table
export const aiConversations = pgTable('tradeflo_ai_conversations', {
  id: uuid('id').defaultRandom().primaryKey(),
  agentId: uuid('agent_id').references(() => aiAgents.id).notNull(),
  customerId: uuid('customer_id').references(() => customers.id),
  // ... conversation data
});

// Knowledge Base table
export const knowledgeBases = pgTable('tradeflo_knowledge_bases', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id').references(() => companies.id).notNull(),
  // ... KB fields with embeddings
});

// Automation Workflows table
export const automationWorkflows = pgTable('tradeflo_automation_workflows', {
  id: uuid('id').defaultRandom().primaryKey(),
  companyId: uuid('company_id').references(() => companies.id).notNull(),
  // ... workflow definition
});
```

---

## FRONTEND IMPLEMENTATION (Desktop-First)

### Component Reuse Strategy

**DO NOT REWRITE - ADAPT & EXTEND EXISTING COMMAND CENTER COMPONENTS**

#### Voice & Communications Components
```
Command Center Component          → TradeFlo Adaptation
══════════════════════════════════════════════════════════════
VoicePerformanceCard             → TF_VoiceAnalyticsCard
VoicePatternRecognition          → TF_CallIntelligenceCard
VoiceStudioModal                 → TF_VoiceAgentStudioModal
ManualDialerModal                → TF_PowerDialerModal
CallQueueModal                   → TF_DispatchQueueModal
LiveTransferModal                → TF_TechHandoffModal
```

**Changes needed**:
- Rebrand UI (colors, copy)
- Connect to `/api/tradeflo/*` endpoints instead of Command Center
- Add trade-specific fields (job type, service type)

#### KPI & Analytics Components
```
KPIAnalyticsCard                 → TF_BusinessHealthCard
SmartSpendCard                   → TF_MarketingROICard
RepScorecardCard                 → TF_TechScorecardCard
PredictiveAnalyticsCard          → TF_DemandForecastCard
```

#### AI Components
```
RAGInsightCard                   → TF_KnowledgeBaseCard
PersonaTrainerCard               → TF_AIAgentTrainerCard
SmartQuotingEngineCard           → TF_InstantEstimatorCard
SmartCalendarCard                → TF_AISchedulerCard
CopilotModal                     → TF_AICopilotModal
```

#### Integration Components
```
QuickBooksSyncCard               → TF_AccountingSyncCard (keep as-is, just rebrand)
StripeBillingCard                → TF_PaymentsCard
CRMSyncCard                      → TF_CustomerSyncCard
SlackAlertsCard                  → TF_TeamNotificationsCard
```

#### Operations Components
```
LeadQualifierCard                → TF_LeadScoringCard
AlertCenterCard                  → TF_DispatchAlertsCard
PDFGeneratorCard                 → TF_DocumentGeneratorCard
```

### New TradeFlo-Specific Components (Build from scratch)

```
client/src/pages/TradeFlo/
├── Dashboard/
│   ├── TradeFloDashboard.tsx              // Main desktop dashboard
│   ├── components/
│   │   ├── TodayOverview.tsx              // Today's schedule & revenue
│   │   ├── DispatchBoardPreview.tsx       // Mini dispatch view
│   │   ├── QuickActions.tsx               // Quick job/estimate/invoice creation
│   │   └── AIInsightsPanel.tsx            // AI-generated business insights
│
├── Dispatch/
│   ├── DispatchBoard.tsx                  // Full-screen dispatch board
│   ├── components/
│   │   ├── CalendarView.tsx               // Full-day calendar with swimlanes
│   │   ├── TechnicianLane.tsx             // Individual tech schedule
│   │   ├── JobCard.tsx                    // Draggable job card
│   │   ├── MapView.tsx                    // Google Maps with routes
│   │   ├── RouteOptimizer.tsx             // AI route optimization UI
│   │   └── LiveGPSTracker.tsx             // Real-time tech locations
│
├── Customers/
│   ├── CustomerList.tsx                   // Searchable customer list
│   ├── Customer360.tsx                    // Full customer view
│   ├── components/
│   │   ├── CustomerHeader.tsx             // Contact info, tags, actions
│   │   ├── PropertiesPanel.tsx            // All customer properties
│   │   ├── JobHistoryTimeline.tsx         // Complete job history
│   │   ├── CommunicationsTimeline.tsx     // All communications
│   │   ├── EstimatesInvoicesPanel.tsx     // Financial records
│   │   ├── ServiceAgreementsPanel.tsx     // Active memberships
│   │   └── AIInsightsPanel.tsx            // AI customer insights
│
├── Jobs/
│   ├── JobList.tsx                        // All jobs with filters
│   ├── JobDetail.tsx                      // Single job view
│   ├── components/
│   │   ├── JobHeader.tsx                  // Job info, status, actions
│   │   ├── TaskChecklist.tsx              // Job tasks
│   │   ├── TimeEntries.tsx                // Tech time tracking
│   │   ├── PartsUsed.tsx                  // Materials used
│   │   ├── PhotoGallery.tsx               // Before/after photos
│   │   ├── CustomerSignature.tsx          // Digital signature
│   │   └── InvoiceGenerator.tsx           // Convert to invoice
│
├── Estimates/
│   ├── EstimateList.tsx                   // All estimates
│   ├── EstimateBuilder.tsx                // Create/edit estimate
│   ├── components/
│   │   ├── CustomerPropertySelector.tsx   // Select customer & property
│   │   ├── PhotoUploadAnalyzer.tsx        // Upload photos → AI analysis
│   │   ├── GoodBetterBestBuilder.tsx      // 3-tier pricing builder
│   │   ├── LineItemEditor.tsx             // Add/edit line items
│   │   ├── FinancingOptions.tsx           // Wisetack/GreenSky integration
│   │   ├── PreviewPanel.tsx               // Live estimate preview
│   │   └── SendModal.tsx                  // Email/SMS estimate
│
├── Invoices/
│   ├── InvoiceList.tsx                    // All invoices with aging
│   ├── InvoiceDetail.tsx                  // Single invoice
│   ├── components/
│   │   ├── InvoiceEditor.tsx              // Create/edit invoice
│   │   ├── PaymentRecorder.tsx            // Record payment
│   │   ├── SendInvoiceModal.tsx           // Email/SMS invoice
│   │   └── QuickBooksSyncStatus.tsx       // Sync status indicator
│
├── Scheduling/
│   ├── SchedulingCalendar.tsx             // Main calendar view
│   ├── components/
│   │   ├── WeekView.tsx                   // Weekly schedule
│   │   ├── DayView.tsx                    // Daily detail
│   │   ├── TechAvailability.tsx           // Tech availability editor
│   │   ├── AIAutoScheduler.tsx            // AI scheduling UI
│   │   ├── CapacityForecast.tsx           // Capacity planning
│   │   └── AppointmentReminders.tsx       // Automated reminders setup
│
├── Mobile/
│   ├── TechnicianApp/                     // Mobile-optimized for techs
│   │   ├── TodaySchedule.tsx              // Today's jobs
│   │   ├── JobDetail.tsx                  // Job details (mobile)
│   │   ├── Navigation.tsx                 // Turn-by-turn
│   │   ├── TimeClock.tsx                  // Clock in/out
│   │   ├── PhotoCapture.tsx               // Camera integration
│   │   ├── Checklist.tsx                  // Job checklist
│   │   ├── Signature.tsx                  // Signature pad
│   │   └── InvoicePayment.tsx             // Collect payment
│
├── Settings/
│   ├── CompanyProfile.tsx                 // Company settings
│   ├── UserManagement.tsx                 // Users & roles
│   ├── PricebookEditor.tsx                // Edit pricebook
│   ├── IntegrationSettings.tsx            // API connections
│   ├── AIAgentConfig.tsx                  // Configure AI agents
│   ├── AutomationBuilder.tsx              // Build workflows
│   ├── Templates.tsx                      // Email/SMS templates
│   └── NotificationPreferences.tsx        // Alert settings
│
└── AI/
    ├── ReceptionistConfig.tsx             // AI receptionist setup
    ├── VoiceAgentStudio.tsx               // Voice agent training
    ├── ConversationHistory.tsx            // AI conversation logs
    ├── CoachingDashboard.tsx              // AI coaching insights
    └── CopilotInterface.tsx               // AI copilot chat
```

---

## DESKTOP UI LAYOUT (Multi-Column Workspace)

### Layout Architecture

```
┌────────────────────────────────────────────────────────────────────────────┐
│  TradeFlo Header                                    [User] [Notifications]  │
├────────────────────────────────────────────────────────────────────────────┤
│┌──────────┬─────────────────────────────────────────────────────────────┐ │
││          │                                                               │ │
││          │                   Main Content Area                           │ │
││  Sidebar │                   (Dashboard, Dispatch, Jobs, etc.)            │ │
││  Nav     │                                                               │ │
││          │                                                               │ │
││  - Home  │                                                               │ │
││  - Disp  │                                                               │ │
││  - Jobs  │                                                               │ │
││  - Cust  │                                                               │ │
││  - Est   │                                                               │ │
││  - Inv   │                                                               │ │
││  - Sched │                                                               │ │
││  - Mkting│                                                               │ │
││  - AI    │                                                               │ │
││  - Rep   │                                                               │ │
││  - Set   │                                                               │ │
│└──────────┴─────────────────────────────────────────────────────────────┘ │
└────────────────────────────────────────────────────────────────────────────┘
```

### Dashboard Layout (Multi-Column)

```
┌────────────────────────────────────────────────────────────────────────────┐
│  Today's Overview          │  Dispatch Board Preview                       │
│  ────────────────          │  ────────────────────────                     │
│  Revenue: $12,450          │  Tech 1: [Job 1] [Job 2] [Job 3]              │
│  Jobs: 8 completed, 4 act  │  Tech 2: [Job 4] [Job 5]                      │
│  Calls: 15 inbound (AI)    │  Tech 3: [Job 6] [Job 7] [Job 8]              │
│                            │                                                │
├────────────────────────────┼────────────────────────────────────────────────┤
│  AI Insights               │  Quick Actions                                 │
│  ────────────              │  ─────────────                                 │
│  • 3 high-value leads      │  [+ New Job] [+ Estimate] [+ Invoice]         │
│  • Schedule Tech 2 lighter │  [AI Schedule] [Optimize Routes] [Reports]    │
│  • HVAC demand up 15%      │                                                │
├────────────────────────────┴────────────────────────────────────────────────┤
│  Alerts & Notifications                                                     │
│  ──────────────────────                                                     │
│  ⚠ Invoice #1234 overdue by 15 days                                        │
│  ⚠ Tech 1 running 20 mins late - ETA updated                               │
│  ✓ Job #5678 completed - ready to invoice                                  │
└────────────────────────────────────────────────────────────────────────────┘
```

---

## PRIORITY #1: AI RECEPTIONIST + VOICE AGENT

### Implementation Tasks

#### Backend (AI Services Module)
```
✓ Create server/routes/tradeflo/ai.ts
✓ Implement Twilio Voice webhooks (/api/tradeflo/ai/receptionist/call/handle)
✓ Implement real-time speech-to-text (Whisper/Deepgram)
✓ Implement GPT-4o conversation logic with function calling
✓ Implement text-to-speech (ElevenLabs)
✓ Implement intent classification (schedule, quote, emergency, info)
✓ Implement entity extraction (customer info, job details, times)
✓ Implement availability check integration
✓ Implement job scheduling from conversation
✓ Implement escalation logic (to human)
✓ Create ai_agents table
✓ Create ai_conversations table
```

#### Frontend Components
```
✓ Adapt VoiceStudioModal → TF_VoiceAgentStudioModal
  - Configure voice personality
  - Train on company-specific responses
  - Set working hours & escalation rules

✓ Adapt VoicePerformanceCard → TF_VoiceAnalyticsCard
  - Calls handled by AI vs human
  - Customer satisfaction scores
  - Conversion rates (call → job)

✓ Create AI/ReceptionistConfig.tsx
  - Setup wizard for AI receptionist
  - Voice selection (ElevenLabs voices)
  - Greeting script editor
  - Knowledge base assignment
  - Escalation rules

✓ Create AI/ConversationHistory.tsx
  - All AI conversations
  - Transcripts with sentiment analysis
  - Outcomes (booked, escalated, abandoned)
  - Playback recordings
```

#### Integration Setup
```
✓ Twilio Account Setup
  - Purchase phone number
  - Configure Voice webhook → /api/tradeflo/ai/receptionist/call/handle
  - Configure SMS webhook → /api/tradeflo/ai/receptionist/sms/respond

✓ ElevenLabs Setup
  - API key configuration
  - Voice selection and testing
  - Streaming audio setup

✓ OpenAI Setup
  - GPT-4o API access
  - Function calling for scheduling
  - Prompt engineering for trade context
```

#### Testing Checklist
```
□ Call inbound number → AI answers
□ AI handles "I need my AC fixed" → schedules appointment
□ AI handles "How much for roof replacement?" → captures lead info
□ AI handles "EMERGENCY water leak!" → escalates to on-call
□ AI handles "What's your address?" → provides company info
□ Call recording and transcription working
□ Sentiment analysis accurate
□ Job successfully created in system from call
```

---

## PRIORITY #2: SMART DISPATCH + SCHEDULING

### Implementation Tasks

#### Backend Enhancements
```
✓ Extend scheduling.ts with real-time GPS integration
✓ Add route optimization (Google Maps Distance Matrix API)
✓ Add predictive travel time (ML-based on historical data)
✓ Add emergency re-routing logic
✓ Add overtime alerts
✓ Add break enforcement
✓ WebSocket support for real-time updates
```

#### Frontend Components
```
✓ Create Dispatch/DispatchBoard.tsx
  - Full-screen calendar view
  - Technician swimlanes (horizontal rows)
  - Draggable job cards
  - Map view toggle
  - Real-time GPS tracking overlay

✓ Create Dispatch/components/RouteOptimizer.tsx
  - AI optimize button
  - Show savings (time, miles)
  - Preview optimized routes
  - Apply optimization

✓ Create Dispatch/components/LiveGPSTracker.tsx
  - Google Maps integration
  - Live technician locations
  - Routes drawn on map
  - Traffic overlay
  - ETA calculations

✓ Adapt SmartCalendarCard → TF_AISchedulerCard
  - AI auto-schedule button
  - Capacity forecast
  - Conflict alerts
```

#### Testing Checklist
```
□ Drag job from unassigned to tech → updates schedule
□ Click "AI Optimize" → routes optimized, time saved shown
□ Emergency job → AI finds nearest available tech
□ Tech running late → customers auto-notified with new ETA
□ Overtime alert → dispatcher warned before 40hr threshold
□ Map view → all techs visible with live locations
```

---

## PRIORITY #3: AI ESTIMATOR + QUOTING

### Implementation Tasks

#### Backend (AI Services Module)
```
✓ Implement /api/tradeflo/ai/estimator/analyze-photos
  - GPT-4 Vision integration
  - Identify issues (roof damage, HVAC age, etc.)
  - Extract measurements from photos
  - Detect safety concerns

✓ Implement /api/tradeflo/ai/estimator/generate
  - Calculate materials needed
  - Estimate labor hours
  - Generate Good/Better/Best options
  - Optimize pricing for profitability

✓ Integrate EagleView/RoofSnap for aerial measurements
```

#### Frontend Components
```
✓ Create Estimates/EstimateBuilder.tsx
  - Photo upload with drag-drop
  - AI analysis results display
  - Good/Better/Best pricing editor
  - Material list with quantities
  - Customer-friendly description generator
  - Financing calculator integration

✓ Adapt SmartQuotingEngineCard → TF_InstantEstimatorCard
  - "Generate Estimate from Photos" button
  - Confidence score display
  - Edit AI-generated estimates

✓ Create Estimates/components/PhotoUploadAnalyzer.tsx
  - Upload photos
  - Show AI analysis (damage, measurements)
  - Allow manual adjustments
```

#### Testing Checklist
```
□ Upload roof photos → AI identifies shingle damage, measures sqft
□ Generate estimate → Good/Better/Best options created
□ Good option: 3-tab shingles, 10yr warranty, $8,500
□ Better option: Architectural shingles, 25yr, $12,000
□ Best option: Designer shingles, 50yr, $18,500
□ Financing: Wisetack pre-qual link generated
□ Email estimate → customer receives branded PDF
□ Customer approves online → converts to job
```

---

## PRIORITY #4: JOB MANAGEMENT + MOBILE TECHNICIAN APP

### Implementation Tasks

#### Backend Enhancements
```
✓ Add photo upload to /api/tradeflo/jobs/:id/photos (S3/Cloudinary)
✓ Add signature capture to /api/tradeflo/jobs/:id/complete
✓ Add parts lookup from inventory
✓ Add offline-sync capability (queue operations)
✓ Add GPS check-in/check-out
```

#### Frontend - Desktop Job Management
```
✓ Create Jobs/JobDetail.tsx
  - Full job information
  - Task checklist
  - Time entries
  - Parts used
  - Before/after photos
  - Customer signature
  - Generate invoice button

✓ Create Jobs/JobList.tsx
  - All jobs with filters
  - Status indicators
  - Quick actions
```

#### Frontend - Mobile Technician App
```
✓ Create Mobile/TechnicianApp/TodaySchedule.tsx
  - Today's jobs in order
  - Drive time between jobs
  - Customer info & directions
  - Tap to start navigation

✓ Create Mobile/TechnicianApp/JobDetail.tsx
  - Customer name, phone, address
  - Job description & notes
  - Access instructions (gate codes, etc.)
  - Checklist of tasks
  - [Start Job] button

✓ Create Mobile/TechnicianApp/TimeClock.tsx
  - Clock in/out with GPS
  - Travel time tracking
  - Break time tracking

✓ Create Mobile/TechnicianApp/PhotoCapture.tsx
  - Camera integration (native)
  - Before/during/after categories
  - Auto-upload to job

✓ Create Mobile/TechnicianApp/Checklist.tsx
  - Display job tasks
  - Check off completed
  - Add notes

✓ Create Mobile/TechnicianApp/Signature.tsx
  - Signature canvas
  - Customer name confirmation
  - Upload to job

✓ Create Mobile/TechnicianApp/InvoicePayment.tsx
  - Display invoice
  - Collect payment (Stripe Terminal)
  - Email receipt
```

#### Testing Checklist (Desktop)
```
□ Create job → assign to tech → appears on tech's mobile
□ View job detail → all info visible
□ Upload photos → appear in gallery
□ Mark tasks complete → checklist updates
□ Record time → calculates labor cost
□ Add parts → inventory decrements
□ Complete job → ready to invoice
```

#### Testing Checklist (Mobile)
```
□ Tech opens app → sees today's schedule
□ Tap job → directions open in Google Maps
□ Arrive at job → GPS check-in
□ Take before photos → uploaded
□ Complete checklist → synced to server
□ Customer signs → signature saved
□ Collect payment → Stripe processes
□ Leave job → GPS check-out
□ Offline mode → changes queue, sync when online
```

---

## FULL AUTOMATION WORKFLOWS

### Automation #1: Inbound Lead → Scheduled Job

**Trigger**: Inbound call/form/LSA lead

**Workflow**:
```
1. Lead capture (call, website form, Google LSA, Thumbtack, Angi)
2. AI Receptionist answers (if call)
   - Collects: name, phone, address, problem description, urgency
3. AI Lead Scoring (0-100)
   - High-value indicators: large job, repeat customer, premium zip code
4. If score > 70: Auto-schedule with best available tech
   - AI finds: closest tech, with right skills, with availability
5. Send confirmation SMS/email to customer
6. Create job in system with "scheduled" status
7. Notify assigned tech (push notification)
8. Add to dispatch board
```

**Implementation**:
```typescript
// server/routes/tradeflo/automations.ts
export const inboundLeadToJobWorkflow = {
  id: 'inbound-lead-to-job',
  trigger: {
    type: 'event',
    event: 'lead.created'
  },
  conditions: [
    { field: 'aiScore', operator: '>', value: 70 },
    { field: 'urgency', operator: 'in', value: ['high', 'emergency'] }
  ],
  actions: [
    { type: 'ai.schedule', params: { findBestTech: true, within: '24h' } },
    { type: 'sms.send', template: 'appointment-confirmation' },
    { type: 'notification.push', target: 'assigned-tech' },
    { type: 'job.create', status: 'scheduled' }
  ]
};
```

### Automation #2: Job Complete → Invoice → Payment

**Trigger**: Job marked "completed"

**Workflow**:
```
1. Job completed by tech (signature captured)
2. Auto-generate invoice from job data
   - Line items from tasks completed
   - Parts used from inventory
   - Labor hours from time entries
   - Tax calculation
3. AI review invoice for accuracy
   - Flag: materials without cost
   - Flag: unusually high/low totals
4. If total < $500: Auto-send invoice via email/SMS
5. If total >= $500: Hold for office review
6. Customer receives invoice with payment link
7. Customer pays online (Stripe)
8. Payment recorded in system
9. Sync to QuickBooks
10. Send receipt to customer
11. Request review (if high satisfaction score)
```

**Implementation**:
```typescript
export const jobCompleteToPaymentWorkflow = {
  id: 'job-complete-to-payment',
  trigger: {
    type: 'event',
    event: 'job.completed'
  },
  actions: [
    { type: 'invoice.generate', source: 'job-data' },
    { type: 'ai.review-invoice', flags: ['missing-costs', 'outliers'] },
    {
      type: 'conditional',
      if: { field: 'invoice.total', operator: '<', value: 500 },
      then: [
        { type: 'invoice.send', methods: ['email', 'sms'] },
        { type: 'stripe.create-payment-link' }
      ],
      else: [
        { type: 'notification.send', target: 'office-manager', message: 'Review invoice' }
      ]
    },
    // On payment received:
    { type: 'event.listen', event: 'payment.completed', then: [
      { type: 'quickbooks.sync-payment' },
      { type: 'email.send', template: 'receipt' },
      { type: 'reviews.request', delay: '1 hour' }
    ]}
  ]
};
```

### Automation #3: Customer Lifecycle Management

**Workflow**: Onboarding → Service → Retention

**Stage 1: Onboarding (First 30 days)**
```
Day 0:  Customer created → Welcome email with portal access
Day 1:  Job scheduled → Reminder SMS
Day 0:  Job completed → Thank you email + review request
Day 3:  If no review → Gentle reminder
Day 7:  Follow-up: "How's everything working?"
Day 30: Offer: "Join our maintenance plan - 15% off"
```

**Stage 2: Active Service (Days 31-365)**
```
Every 90 days: Maintenance reminder (for HVAC/plumbing members)
6 months:      Birthday/anniversary email with discount
12 months:     Loyalty reward: "$50 off next service"
```

**Stage 3: Retention (At-Risk Detection)**
```
Trigger: No job in 12 months
Action:  AI identifies at-risk customers
         Send: "We miss you! Here's 20% off your next service"

Trigger: Low review score (< 3 stars)
Action:  Alert: Customer success team
         Call within 24 hours to resolve issue
```

**Implementation**:
```typescript
export const customerLifecycleWorkflow = {
  workflows: [
    // Onboarding
    {
      id: 'customer-onboarding',
      trigger: { type: 'event', event: 'customer.created' },
      actions: [
        { type: 'email.send', template: 'welcome', delay: '0' },
        { type: 'email.send', template: 'review-request', delay: '1 day', condition: 'job.completed' },
        { type: 'email.send', template: 'how-are-things', delay: '7 days' },
        { type: 'email.send', template: 'membership-offer', delay: '30 days' }
      ]
    },
    // At-Risk Detection
    {
      id: 'at-risk-winback',
      trigger: { type: 'schedule', cron: '0 9 * * 1' }, // Every Monday 9am
      actions: [
        { type: 'ai.identify-at-risk', criteria: { daysNoJob: 365, previousJobs: '>1' } },
        { type: 'email.send', template: 'winback-discount', target: 'at-risk-customers' }
      ]
    },
    // Low Review Response
    {
      id: 'low-review-alert',
      trigger: { type: 'event', event: 'review.created' },
      conditions: [{ field: 'rating', operator: '<', value: 3 }],
      actions: [
        { type: 'notification.urgent', target: 'customer-success', message: 'Low review - call ASAP' },
        { type: 'task.create', assignee: 'cs-manager', priority: 'high', title: 'Resolve low review' }
      ]
    }
  ]
};
```

### Automation #4: Real-Time Dispatch Optimization

**Trigger**: Every 15 minutes during business hours

**Workflow**:
```
1. Collect current state:
   - All scheduled jobs for today
   - Current tech locations (GPS)
   - Traffic conditions (Google Maps)
   - Job durations (actual vs estimated)

2. AI analyzes:
   - Is anyone running late?
   - Can routes be optimized?
   - Any techs with capacity for emergency?

3. If optimization possible (> 15 min savings):
   - Generate new optimized routes
   - Calculate ETA changes
   - Alert dispatcher with recommendation

4. If tech running late (> 10 mins):
   - Auto-send SMS to customer with new ETA
   - Notify dispatcher

5. If tech finishes early:
   - Check for nearby unscheduled jobs
   - Suggest: "Tech 1 free at 2pm, assign Job #X?"
```

**Implementation**:
```typescript
export const realtimeDispatchOptimization = {
  id: 'realtime-dispatch-optimize',
  trigger: {
    type: 'schedule',
    cron: '*/15 6-18 * * 1-5' // Every 15 mins, 6am-6pm, weekdays
  },
  actions: [
    { type: 'ai.analyze-dispatch', params: {
      collectGPS: true,
      checkTraffic: true,
      predictDurations: true
    }},
    {
      type: 'conditional',
      if: { field: 'optimization.savings', operator: '>', value: 15 },
      then: [
        { type: 'notification.send', target: 'dispatcher', message: 'Route optimization available' },
        { type: 'dispatch.preview-optimization' }
      ]
    },
    {
      type: 'conditional',
      if: { field: 'tech.lateMinutes', operator: '>', value: 10 },
      then: [
        { type: 'sms.send', template: 'running-late', target: 'customer' },
        { type: 'notification.send', target: 'dispatcher', message: 'Tech running late' }
      ]
    }
  ]
};
```

---

## INTEGRATION PRIORITIES

### 1. QuickBooks Online (HIGHEST PRIORITY)

**Endpoints needed**:
```typescript
// server/routes/tradeflo/integrations.ts
POST   /api/tradeflo/integrations/quickbooks/connect       // OAuth flow
POST   /api/tradeflo/integrations/quickbooks/sync          // Manual sync
GET    /api/tradeflo/integrations/quickbooks/status        // Sync status
POST   /api/tradeflo/integrations/quickbooks/webhook       // QBO webhook
```

**Sync Requirements**:
- **Customers**: Bidirectional sync
- **Invoices**: TradeFlo → QuickBooks (with line items)
- **Payments**: TradeFlo → QuickBooks
- **Items**: QuickBooks → TradeFlo pricebook (one-way)
- **Real-time**: Webhook-driven, not batch

**Implementation**:
```typescript
// server/modules/integrations/quickbooks/QuickBooksService.ts
class QuickBooksService {
  // OAuth
  async initiateOAuth(): Promise<AuthorizationURL>;
  async handleCallback(code: string): Promise<Tokens>;

  // Customers
  async syncCustomer(customer: Customer): Promise<QBOCustomer>;
  async importCustomers(): Promise<Customer[]>;

  // Invoices
  async syncInvoice(invoice: Invoice): Promise<QBOInvoice>;

  // Payments
  async syncPayment(payment: Payment): Promise<QBOPayment>;

  // Webhooks
  async handleWebhook(payload: QBOWebhook): Promise<void>;
}
```

### 2. Stripe Payments + Subscriptions

**Endpoints needed**:
```typescript
POST   /api/tradeflo/integrations/stripe/connect           // Connect account
POST   /api/tradeflo/integrations/stripe/payment-intent    // Create payment intent
POST   /api/tradeflo/integrations/stripe/subscription      // Create subscription
POST   /api/tradeflo/integrations/stripe/webhook           // Stripe webhook
```

**Use Cases**:
- **One-time payments**: Job invoices
- **Subscriptions**: Service agreements (monthly/annual billing)
- **Payment links**: Email/SMS to customers
- **Terminal**: In-field payments (Stripe Terminal on mobile)

### 3. Twilio Voice + SMS

**Already started in communications.ts, needs completion**:

```typescript
// server/modules/integrations/twilio/TwilioService.ts
class TwilioService {
  // Voice
  async initiateCall(to: string, from: string): Promise<Call>;
  async handleIncomingCall(params: IncomingCallParams): Promise<TwiML>;
  async transferCall(callSid: string, to: string): Promise<void>;
  async recordCall(callSid: string): Promise<RecordingURL>;

  // SMS
  async sendSMS(to: string, body: string): Promise<Message>;
  async handleIncomingSMS(params: IncomingSMSParams): Promise<void>;

  // Webhooks
  async handleVoiceWebhook(payload: TwilioVoiceWebhook): Promise<TwiML>;
  async handleSMSWebhook(payload: TwilioSMSWebhook): Promise<void>;
}
```

---

## TESTING STRATEGY (80%+ Coverage Target)

### Unit Tests (Jest/Vitest)

```
tests/unit/
├── services/
│   ├── ai/
│   │   ├── AIReceptionistService.test.ts
│   │   ├── AIEstimatorService.test.ts
│   │   └── AIDispatcherService.test.ts
│   ├── integrations/
│   │   ├── QuickBooksService.test.ts
│   │   ├── StripeService.test.ts
│   │   └── TwilioService.test.ts
│   └── scheduling/
│       └── SchedulingService.test.ts
│
└── utils/
    ├── validation.test.ts
    └── calculations.test.ts
```

### Integration Tests (Supertest)

```
tests/integration/
├── api/
│   ├── auth.test.ts                    // Authentication flow
│   ├── jobs.test.ts                    // Job CRUD operations
│   ├── scheduling.test.ts              // AI scheduling
│   └── automations.test.ts             // Workflow execution
│
└── database/
    └── multi-tenant.test.ts            // Tenant isolation
```

### E2E Tests (Playwright)

```
tests/e2e/
├── workflows/
│   ├── create-job-to-invoice.spec.ts   // Full job lifecycle
│   ├── estimate-to-job.spec.ts         // Estimate conversion
│   └── ai-call-to-job.spec.ts          // AI receptionist flow
│
└── mobile/
    └── technician-app.spec.ts          // Mobile app flow
```

### Load Tests (k6)

```
tests/load/
├── dispatch-optimization.js            // 1000 jobs, 50 techs
├── ai-receptionist.js                  // 100 concurrent calls
└── dashboard-queries.js                // Heavy analytics queries
```

---

## DEPLOYMENT CHECKLIST

### Prerequisites
```
□ PostgreSQL database (RDS, Supabase, or Railway)
□ Redis instance (caching, real-time)
□ S3/Cloudinary (file storage)
□ Twilio account + phone number
□ Stripe account
□ QuickBooks Developer account
□ OpenAI API key
□ Anthropic API key
□ ElevenLabs API key
□ Google Maps API key
□ Domain name + SSL certificate
```

### Environment Variables
```bash
# Database
DATABASE_URL=postgresql://...
REDIS_URL=redis://...

# JWT
JWT_SECRET=...
JWT_REFRESH_SECRET=...

# Twilio
TWILIO_ACCOUNT_SID=...
TWILIO_AUTH_TOKEN=...
TWILIO_PHONE_NUMBER=...

# Stripe
STRIPE_SECRET_KEY=...
STRIPE_PUBLISHABLE_KEY=...
STRIPE_WEBHOOK_SECRET=...

# QuickBooks
QUICKBOOKS_CLIENT_ID=...
QUICKBOOKS_CLIENT_SECRET=...
QUICKBOOKS_REDIRECT_URI=...

# OpenAI
OPENAI_API_KEY=...

# Anthropic
ANTHROPIC_API_KEY=...

# ElevenLabs
ELEVENLABS_API_KEY=...

# Google Maps
GOOGLE_MAPS_API_KEY=...

# Storage
AWS_ACCESS_KEY_ID=...
AWS_SECRET_ACCESS_KEY=...
AWS_S3_BUCKET=...

# Email
SENDGRID_API_KEY=...
```

### Deployment Steps
```
1. Database setup:
   - Run migrations: npx drizzle-kit push:pg
   - Seed initial data (trade types, roles, etc.)

2. Backend deployment:
   - Deploy to Railway/Render/AWS/GCP
   - Set environment variables
   - Run health check: GET /api/tradeflo/health

3. Frontend deployment:
   - Build: npm run build
   - Deploy to Vercel/Netlify/Cloudflare Pages
   - Set API_URL environment variable

4. Mobile app:
   - Build iOS: eas build --platform ios
   - Build Android: eas build --platform android
   - Submit to App Store & Play Store

5. Integrations setup:
   - Configure Twilio webhooks
   - Configure Stripe webhooks
   - OAuth QuickBooks connection
```

---

## SUCCESS METRICS

### Technical Metrics
- ✓ 80%+ test coverage
- ✓ <2s page load time (desktop)
- ✓ <100ms API response time (P95)
- ✓ 99.9% uptime
- ✓ Zero critical security vulnerabilities

### Business Metrics
- ✓ AI handles 70%+ of inbound calls without human intervention
- ✓ Dispatch optimization saves 25%+ drive time
- ✓ 95%+ on-time arrival rate
- ✓ Invoice sent within 1 hour of job completion
- ✓ 24-hour lead-to-scheduled-job conversion

### User Experience Metrics
- ✓ <1 hour onboarding time (company setup to first job)
- ✓ 4.5+ star mobile app rating
- ✓ 90%+ customer satisfaction score
- ✓ <5 clicks to create job/estimate/invoice

---

## NEXT STEPS (Immediate Actions)

### Week 1: Backend Completion
```
Day 1-2: Implement AI Services Module
  - Create ai.ts route file
  - Implement AI receptionist endpoints
  - Implement AI estimator endpoints
  - Implement AI dispatcher endpoints

Day 3-4: Implement Missing Modules
  - Create leads.ts
  - Create marketing.ts
  - Create reviews.ts
  - Create reports.ts
  - Create uploads.ts

Day 5: Database Schema Extensions
  - Add ai_agents table
  - Add ai_conversations table
  - Add leads table
  - Add marketing_campaigns table
  - Add reviews table
  - Add knowledge_bases table
  - Add automation_workflows table
  - Run migrations

Day 6-7: Integration Implementation
  - Complete QuickBooks OAuth flow
  - Complete Stripe integration
  - Complete Twilio webhooks
  - Test all integrations
```

### Week 2: Priority Features (AI Receptionist + Dispatch)
```
Day 1-2: AI Receptionist
  - Frontend: VoiceAgentStudioModal
  - Frontend: ReceptionistConfig.tsx
  - Frontend: ConversationHistory.tsx
  - Integration: Twilio Voice working end-to-end
  - Integration: ElevenLabs voice synthesis
  - Test: Call → AI answers → schedules job

Day 3-4: Smart Dispatch
  - Frontend: DispatchBoard.tsx
  - Frontend: CalendarView.tsx with swimlanes
  - Frontend: RouteOptimizer.tsx
  - Frontend: LiveGPSTracker.tsx
  - Test: Drag-drop scheduling
  - Test: AI route optimization

Day 5-7: Testing & Bug Fixes
  - Unit tests for AI services
  - Integration tests for scheduling
  - E2E test: Call to job creation
  - Performance testing
```

### Week 3: AI Estimator + Job Management
```
Day 1-2: AI Estimator
  - Frontend: EstimateBuilder.tsx
  - Frontend: PhotoUploadAnalyzer.tsx
  - Frontend: GoodBetterBestBuilder.tsx
  - Integration: GPT-4 Vision for photo analysis
  - Test: Upload photos → estimate generated

Day 3-4: Job Management (Desktop)
  - Frontend: JobDetail.tsx
  - Frontend: JobList.tsx
  - Frontend: Task management
  - Frontend: Photo gallery
  - Frontend: Invoice generation

Day 5-7: Mobile Technician App
  - Mobile: TodaySchedule.tsx
  - Mobile: JobDetail.tsx
  - Mobile: TimeClock.tsx
  - Mobile: PhotoCapture.tsx
  - Mobile: Signature.tsx
  - Mobile: InvoicePayment.tsx
  - Test: Full mobile workflow
```

### Week 4: Automation + Testing
```
Day 1-2: Automation Workflows
  - Implement workflow engine
  - Workflow: Lead → Job
  - Workflow: Job → Invoice → Payment
  - Workflow: Customer Lifecycle
  - Workflow: Dispatch Optimization

Day 3-4: Comprehensive Testing
  - Unit test coverage to 80%+
  - Integration tests for all APIs
  - E2E tests for critical workflows
  - Load testing (1000 concurrent users)

Day 5: Documentation & Training
  - User manual
  - Admin guide
  - API documentation
  - Video tutorials

Day 6-7: Beta Launch Prep
  - Production deployment
  - Monitoring setup (Datadog/Sentry)
  - Customer onboarding wizard
  - Initial beta customers
```

---

## CONCLUSION

**Current State**:
- ✅ Solid backend API foundation (15 modules, 120+ endpoints)
- ✅ Complete database schema (40+ tables)
- ✅ Multi-tenant architecture
- ❌ No frontend yet
- ❌ AI services not implemented
- ❌ Integrations incomplete (TODOs)

**Path Forward**:
1. **Complete backend gaps** (AI services, leads, marketing, reviews, reports)
2. **Implement 4 priority features** (AI Receptionist, Dispatch, Estimator, Mobile)
3. **Build automation workflows** (full lights-out operation)
4. **Desktop UI with multi-column workspace** (adapt Command Center components)
5. **Testing to 80%+ coverage**
6. **Production deployment**

**Timeline**: 4 weeks to beta-ready platform

**Differentiation**: AI-first automation, modern tech stack, faster time-to-value than ServiceTitan

**Competitive Position**: Ready to compete and win against ServiceTitan, Jobber, Housecall Pro

---

**Next Command**: Begin Week 1, Day 1 - Implement AI Services Module 🚀
