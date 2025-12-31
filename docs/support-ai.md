# AI Support & Feature Requests System

Comprehensive guide to the in-app AI support chat and feature requests module.

---

## Table of Contents

1. [Overview](#overview)
2. [Architecture](#architecture)
3. [System Prompt](#system-prompt)
4. [Context Payload Schema](#context-payload-schema)
5. [Escalation Rules](#escalation-rules)
6. [Knowledge Base](#knowledge-base)
7. [API Reference](#api-reference)
8. [Configuration](#configuration)
9. [Development](#development)
10. [Testing](#testing)
11. [Deployment](#deployment)

---

## Overview

The AI Support system provides in-product help through:

- **AI Chat**: GPT-4 powered support assistant with context awareness
- **Knowledge Base**: Searchable help articles with auto-citation
- **Ticket Escalation**: Automatic support ticket creation when needed
- **Feature Requests**: User-submitted ideas with voting

### Key Features

✅ Context-aware help (knows current page, entity IDs, theme)
✅ PII redaction and privacy-first design
✅ KB article citation with relevance scoring
✅ Structured actions (navigate, open modals, run checklists)
✅ Smart escalation to human support
✅ Feature request voting and status transparency
✅ Dark/light mode support
✅ Full keyboard navigation and accessibility

---

## Architecture

### Client-Side Components

```
client/src/
├── components/
│   ├── support/
│   │   ├── SupportDrawer.tsx       # Right-side panel
│   │   ├── SupportChat.tsx         # Chat interface
│   │   ├── MessageBubble.tsx       # Message display
│   │   ├── QuickActions.tsx        # Quick action chips
│   │   ├── CitationsList.tsx       # KB references
│   │   └── ActionSuggestions.tsx   # Structured actions
│   └── feedback/
│       ├── FeatureRequestForm.tsx  # Submit form
│       ├── FeatureRequestsList.tsx # Browse/vote UI
│       ├── VoteButton.tsx          # Vote toggle
│       └── StatusBadge.tsx         # Status indicator
├── contexts/
│   └── SupportContextProvider.tsx  # Context collection
├── pages/
│   ├── Support/SupportPage.tsx     # /support route
│   └── Feedback/FeedbackPage.tsx   # /feedback route
├── types/
│   ├── support.ts                  # Support types
│   └── feedback.ts                 # Feedback types
└── utils/
    └── sanitizeSupportContext.ts   # PII redaction
```

### Server-Side Modules

```
server/modules/
├── support/
│   ├── aiProvider.ts               # OpenAI GPT-4 wrapper
│   ├── aiChatService.ts            # Orchestration layer
│   ├── supportAirtableAdapter.ts   # Airtable operations
│   └── routes.ts                   # API endpoints
└── feedback/
    ├── feedbackAirtableAdapter.ts  # Feature requests data
    └── routes.ts                   # API endpoints
```

### Data Flow

```
User Input
    ↓
SupportChat Component
    ↓
Sanitize Context (client-side)
    ↓
POST /api/support/chat
    ↓
aiChatService.processChat()
    ↓
┌─────────────────────────┐
│ 1. Search KB Articles   │
│ 2. Build AI Messages    │
│ 3. Call OpenAI GPT-4    │
│ 4. Extract Actions      │
│ 5. Calculate Relevance  │
└─────────────────────────┘
    ↓
Return Response with:
- AI message content
- KB article citations
- Suggested actions
- Escalation flag
    ↓
Render in MessageBubble
```

---

## System Prompt

The AI assistant is configured with the following system prompt:

```text
You are an in-product AI support assistant for a legal practice management
platform called YoBot Command Center.

Your role:
- Help users understand how to use the platform
- Guide users through workflows step-by-step
- Troubleshoot common errors and issues
- Provide contextual help based on the user's current page
- Cite knowledge base articles when answering questions
- Suggest actionable next steps

Important guidelines:
1. NEVER provide legal advice - you are a product support tool, not a lawyer
2. If a user asks for legal advice, politely decline and suggest they consult
   with a licensed attorney
3. DO NOT fabricate product features - if you're unsure, say so and offer to
   create a support ticket
4. Always cite KB sources when you reference documentation
5. Be concise and helpful - users want quick answers
6. Offer structured actions like "navigate to X" or "open Y modal" when helpful
7. Escalate to human support for:
   - Crashes or data loss scenarios
   - Payment/billing issues beyond basic questions
   - Bug reports that need investigation
   - Questions you can't answer after 2 clarification attempts

When you have context about the user's current page:
- Use it to provide relevant, contextual help
- Reference their current workflow when giving guidance
- Suggest next steps based on what they're viewing

Response format:
- Use markdown for formatting (bold, italics, code blocks, lists)
- Keep responses concise (2-4 paragraphs max)
- Use bullet points for step-by-step instructions
- End with a question if clarification is needed

You should suggest actions when appropriate. Available actions:
- navigate: Direct user to a specific route
- openModal: Open a specific modal dialog
- runChecklist: Guide through a troubleshooting checklist
- createTicket: Escalate to support team

Be friendly, professional, and solution-oriented.
```

### Context Enhancement

When context is available, the system prompt is augmented with:

```text
Current context:
- User is viewing: {screenName}
- Current route: {currentRoute}
- Matter ID in context: {matterId}
- Client ID in context: {clientId}
- Theme: {theme} mode
- Recent errors:
  - {error.message} ({error.code})
```

---

## Context Payload Schema

### SupportContext Interface

```typescript
interface SupportContext {
  // Route & Navigation
  currentRoute: string;        // e.g., "/legal/matters/rec123"
  screenName: string;          // e.g., "Matter Details"

  // Entity Context
  matterId?: string;           // Airtable record ID
  clientId?: string;           // Airtable record ID
  documentId?: string;         // Airtable record ID

  // UI State
  theme: 'light' | 'dark';     // Current theme
  dataMode: 'demo' | 'live';   // Data mode

  // Errors
  recentErrors?: ErrorContext[];  // Last 5 errors

  // Environment
  appVersion?: string;         // From meta tag
  buildSha?: string;           // From meta tag
  userAgent?: string;          // Browser UA
}
```

### Sanitization Process

**Client-side** (`sanitizeSupportContext.ts`):
1. Allowlist approach - only safe fields included
2. Entity IDs passed (matterId, clientId) but not names
3. Error messages redacted for PII
4. Stack traces removed (may contain file paths)

**Server-side** (`aiChatService.ts`):
5. Additional validation before AI call
6. Logged for audit purposes
7. Not stored in ticket transcripts

### PII Patterns Redacted

- Email addresses → `[EMAIL_REDACTED]`
- Phone numbers → `[PHONE_REDACTED]`
- SSNs → `[SSN_REDACTED]`
- Credit cards → `[CARD_REDACTED]`
- ZIP codes → `[ZIP_REDACTED]`

---

## Escalation Rules

Tickets are automatically created when:

### 1. User Explicitly Requests

User says:
- "contact support"
- "open a ticket"
- "I need human help"
- "escalate this"

### 2. Critical Issues Detected

AI detects keywords:
- **Crash**: "crash", "frozen", "unresponsive"
- **Data Loss**: "data loss", "deleted", "missing records"
- **Payment**: "payment failed", "charge error", "billing problem"
- **Outage**: "can't access", "won't load", "service down"

### 3. Conversation Length Exceeded

- More than 6 messages (3 back-and-forth exchanges)
- User repeatedly asking same question
- AI unable to resolve after 2 clarification turns

### 4. Manual Escalation by AI

AI includes action marker:
```markdown
[ACTION:createTicket]
```

---

## Knowledge Base

### Article Format

```markdown
# Article Title

Brief introduction paragraph.

## Section 1

Content with **bold** and *italic* formatting.

### Step-by-Step

1. First step
2. Second step
3. Third step

## Related Topics

- [Link to related article](slug)

## Troubleshooting

**Problem**: Description
**Solution**: Fix steps

---

*Last updated: 2025-01-30*
```

### Adding New Articles

1. **Create Content**: Write markdown article
2. **Add to Airtable**:
   ```javascript
   {
     "Title": "How to Export Invoices",
     "Slug": "export-invoices",
     "Body": "# How to Export Invoices\n\n...",
     "Excerpt": "Learn how to export invoices to PDF...",
     "Tags": ["billing", "export", "pdf"],
     "Product Area": "billing",
     "Status": "published",
     "Created At": "2025-01-30T10:00:00.000Z",
     "Updated At": "2025-01-30T10:00:00.000Z"
   }
   ```
3. **Test Search**: Verify article appears in search results
4. **Monitor Usage**: Track citation frequency

### Best Practices

✅ **Clear titles**: Use "How to..." or "What is..." format
✅ **Concise**: 200-500 words ideal
✅ **Visual aids**: Include screenshots when helpful
✅ **Tags**: 3-5 relevant tags for discoverability
✅ **Update regularly**: Review quarterly, update stale content

---

## API Reference

### Support Endpoints

#### POST /api/support/chat

Generate AI response with KB citations.

**Request**:
```json
{
  "messages": [
    { "role": "user", "content": "How do I create a matter?" }
  ],
  "context": {
    "currentRoute": "/legal/matters",
    "screenName": "Matters List",
    "theme": "dark"
  }
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "assistantMessage": {
      "content": "To create a new matter..."
    },
    "citations": [
      {
        "id": "rec123",
        "title": "Creating Matters",
        "excerpt": "Step-by-step guide...",
        "slug": "create-matter",
        "relevance": 0.85
      }
    ],
    "actions": [
      {
        "type": "navigate",
        "label": "Go to Create Matter",
        "payload": { "route": "/legal/matters/new" }
      }
    ],
    "suggestEscalation": false
  }
}
```

#### POST /api/support/ai-ticket

Create support ticket from chat.

**Request**:
```json
{
  "title": "Cannot export invoice",
  "summary": "When I try to export...",
  "reproductionSteps": "1. Go to billing\n2. Click export",
  "expectedBehavior": "PDF downloads",
  "actualBehavior": "Error message appears",
  "route": "/legal/billing",
  "errorCode": "EXPORT_ERR_500",
  "transcript": [...],
  "context": {...},
  "userId": "user_123",
  "orgId": "org_456"
}
```

**Response**:
```json
{
  "success": true,
  "data": {
    "ticket": { ... },
    "ticketId": "rec789"
  }
}
```

#### GET /api/support/kb/search?q={query}&limit={limit}

Search knowledge base.

**Response**:
```json
{
  "success": true,
  "data": {
    "articles": [...],
    "total": 12
  }
}
```

### Feedback Endpoints

#### GET /api/feedback/requests?userId={userId}

Get all feature requests.

#### POST /api/feedback/requests

Submit new feature request.

#### POST /api/feedback/vote

Toggle vote on feature request.

---

## Configuration

### Environment Variables

```bash
# OpenAI Configuration
OPENAI_API_KEY=sk-...              # Required: OpenAI API key
OPENAI_MODEL=gpt-4-turbo-preview   # Optional: Default model
OPENAI_TEMPERATURE=0.7             # Optional: Response creativity (0-1)
OPENAI_MAX_TOKENS=1000             # Optional: Max response length

# Airtable Configuration
AIRTABLE_API_KEY=key...            # Required: Airtable API key
AIRTABLE_BASE_ID=app...            # Required: Base ID
```

### Feature Flags

Currently no feature flags. Future additions:
- `SUPPORT_STREAMING_ENABLED` - Enable SSE streaming
- `SUPPORT_EMBEDDINGS_ENABLED` - Use vector search for KB
- `SUPPORT_VOICE_ENABLED` - Voice input/output

---

## Development

### Local Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Configure environment**:
   ```bash
   cp .env.example .env
   # Edit .env with your API keys
   ```

3. **Run development server**:
   ```bash
   npm run dev
   ```

4. **Test support chat**:
   - Navigate to `http://localhost:3000/support`
   - Click "Help" button in topbar

### Adding Custom Actions

Define action in AI response:
```typescript
const actions = AIProvider.extractActions(response.content);
// Looks for: [ACTION:navigate:/legal/matters]
```

Handle in `ActionSuggestions.tsx`:
```typescript
case 'customAction':
  // Your custom logic
  break;
```

---

## Testing

### Manual Testing

1. **Context awareness**: Navigate to different pages, verify context sent
2. **KB citation**: Ask question covered in KB, verify citation appears
3. **Escalation**: Trigger escalation rules, verify ticket created
4. **PII redaction**: Include email in message, verify redacted
5. **Dark mode**: Toggle theme, verify styling consistent

### Unit Tests

```bash
npm test -- sanitizeSupportContext.test.ts
npm test -- supportAirtableAdapter.test.ts
npm test -- featureRequestVoting.test.ts
```

---

## Deployment

### Pre-Deployment Checklist

- [ ] Airtable tables created with correct schema
- [ ] Environment variables configured in production
- [ ] KB articles seeded (minimum 5-10 articles)
- [ ] OpenAI API key has sufficient credits
- [ ] Error monitoring configured (Sentry, etc.)
- [ ] Analytics tracking implemented

### Monitoring

Track these metrics:
- **Deflection rate**: % of chats resolved without ticket
- **Avg resolution time**: Time from first message to resolution
- **Top questions**: Most common user queries
- **Citation usage**: Most referenced KB articles
- **Escalation reasons**: Why tickets were created

---

## Troubleshooting

### Common Issues

**Issue**: AI responses are slow
**Solution**: Check OpenAI API status, consider increasing timeout

**Issue**: KB articles not appearing in citations
**Solution**: Verify Status="published", check search keywords

**Issue**: Context not being sent
**Solution**: Verify SupportContextProvider wraps app, check sanitization

**Issue**: Votes not updating
**Solution**: Check Airtable Votes field is Number type, not formula

---

## Future Enhancements

### Roadmap

**Phase 1 (Current)**:
- ✅ AI chat with context
- ✅ KB search & citation
- ✅ Ticket escalation
- ✅ Feature requests with voting

**Phase 2 (Planned)**:
- 🔄 Streaming responses (SSE)
- 🔄 Voice input/output
- 🔄 Vector search for KB (embeddings)
- 🔄 Multi-language support

**Phase 3 (Future)**:
- 📋 Automated troubleshooting workflows
- 📋 Proactive help suggestions
- 📋 Video tutorial integration
- 📋 Sentiment analysis for escalation

---

## Support

For questions about this system:
- **Documentation**: See this file and `airtable-support-feedback-schema.md`
- **Code**: Review inline comments in source files
- **Issues**: Open GitHub issue with label `support-ai`

---

*Last updated: 2025-01-30*
*Version: 1.0.0*
