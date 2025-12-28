# LegalFlow AI Workflows

**Version:** 1.0.0
**Last Updated:** Phase 6 - AI Integration
**Status:** Framework Complete, Endpoints TBD

---

## Overview

LegalFlow integrates AI-powered workflows to enhance attorney productivity, reduce manual work, and provide intelligent insights. All AI features are explainable, actionable, and logged for audit trails.

---

## AI Copilot System (✅ Implemented)

### AICopilot Component
**Location:** `client/src/components/legal/widgets/AICopilot.tsx`

**Features:**
- Context-aware suggestions based on current page
- Inline and fixed positioning modes
- Collapsible interface with localStorage persistence
- Four suggestion types: insight, warning, action, citation
- Message input with Enter-to-send
- Loading and error states

**Integration Points:**
- Dashboard (fixed bottom-right)
- Matters List (inline at top)
- Clients List (ready to integrate)
- Matter Detail (ready to integrate)
- Time & Billing (ready to integrate)

### useAISuggestions Hook
**Location:** `client/src/hooks/legal/useAISuggestions.ts`

**Supported Pages:**
- `dashboard` - Practice overview insights
- `matters-list` - Matter filtering and organization tips
- `clients-list` - Client management suggestions
- `matter-detail` - Case-specific recommendations
- `billing` - Time tracking and invoicing guidance

**Suggestion Structure:**
```typescript
interface AISuggestion {
  id: string;
  type: 'insight' | 'warning' | 'action' | 'citation';
  title: string;
  description: string;
  citation?: string; // Optional legal citation
  action?: {
    label: string;
    onClick: () => void;
  };
}
```

---

## AI Workflows to Implement

### 1. Document Summarization

**Purpose:** AI-generated summaries of uploaded legal documents

**Endpoint:** `POST /api/legal/ai/summarize-document`

**Request:**
```typescript
{
  documentId: string;
  options?: {
    length: 'short' | 'medium' | 'long'; // Summary length
    focus?: string; // Specific aspect to focus on
    extractKeyDates?: boolean; // Extract important dates
    extractParties?: boolean; // Extract party names
  }
}
```

**Response:**
```typescript
{
  success: boolean;
  data?: {
    summary: string; // Markdown-formatted summary
    keyDates: Array<{
      date: string; // ISO 8601
      description: string;
      confidence: number; // 0-1
    }>;
    parties: Array<{
      name: string;
      role: string; // Plaintiff, Defendant, etc.
    }>;
    topics: string[]; // Key topics identified
    wordCount: number; // Original document word count
    processingTime: number; // ms
  };
  error?: string;
}
```

**Implementation:**
- Use OpenAI GPT-4 or Claude API
- Extract text from PDF/DOCX using pdf-parse or mammoth
- Chunk long documents (max 8k tokens per request)
- Store summary in Documents table `aiSummary` field
- Mark `analyzed` as true
- Log to Audit Logs

**UI Integration:**
- Add "Analyze with AI" button in Documents list
- Show analysis progress spinner
- Display summary in document detail modal
- Allow re-analysis with different options

---

### 2. Deadline Extraction

**Purpose:** Automatically extract deadlines from court documents, emails, and pleadings

**Endpoint:** `POST /api/legal/ai/extract-deadlines`

**Request:**
```typescript
{
  documentId?: string; // Extract from uploaded document
  text?: string; // Or provide raw text
  matterId: string; // Associate with matter
  options?: {
    jurisdiction?: string; // Apply jurisdiction-specific rules
    includeImplicit?: boolean; // Include implied deadlines
  }
}
```

**Response:**
```typescript
{
  success: boolean;
  data?: {
    deadlines: Array<{
      title: string;
      dueDate: string; // ISO 8601
      dueTime?: string; // HH:MM if specified
      priority: 'low' | 'medium' | 'high' | 'critical';
      context: string; // Surrounding text from source
      confidence: number; // 0-1
      rule?: string; // Applicable court rule
    }>;
    source: string; // Document title or text snippet
    extractedCount: number;
    processingTime: number;
  };
  error?: string;
}
```

**Implementation:**
- Use NLP to identify date patterns and deadline language
- Apply jurisdiction-specific court rules (e.g., +30 days for response)
- Calculate business days vs calendar days
- Identify keywords: "due", "deadline", "by", "no later than"
- Auto-create Deadline records (with user confirmation)
- Send to review queue before auto-creation

**UI Integration:**
- "Extract Deadlines" button in document viewer
- Review modal showing extracted deadlines
- Bulk accept/reject interface
- Confidence score indicators

---

### 3. Template Drafting

**Purpose:** AI-assisted drafting of common legal documents

**Endpoint:** `POST /api/legal/ai/draft-document`

**Request:**
```typescript
{
  templateType: string; // 'motion', 'contract', 'letter', etc.
  matterId: string;
  parameters: {
    [key: string]: any; // Template-specific parameters
  };
  options?: {
    tone?: 'formal' | 'professional' | 'friendly';
    length?: 'concise' | 'detailed';
    includeBoilerplate?: boolean;
  }
}
```

**Response:**
```typescript
{
  success: boolean;
  data?: {
    content: string; // Markdown/HTML formatted document
    suggestedTitle: string;
    requiredFields: string[]; // Fields needing attorney review
    citations: Array<{
      text: string;
      source: string;
      url?: string;
    }>;
    processingTime: number;
  };
  error?: string;
}
```

**Templates:**
- Motion to Dismiss
- Discovery Request
- Demand Letter
- Settlement Agreement
- Client Engagement Letter
- Opinion Letter
- Non-Disclosure Agreement

**Implementation:**
- Store templates in Documents table with `type: 'Template'`
- Use AI to fill in matter-specific details
- Include jurisdiction-appropriate citations
- Generate editable draft (not final document)
- Require attorney review and approval
- Track AI-generated content for ethics compliance

**UI Integration:**
- "Draft from Template" button in Matter Detail
- Template selection modal
- Parameter input form
- Live preview
- Edit in rich text editor
- Save as draft document

---

### 4. Legal Research Assistant

**Purpose:** AI-powered case law and statute search

**Endpoint:** `POST /api/legal/ai/research`

**Request:**
```typescript
{
  query: string; // Natural language research question
  jurisdiction: string; // State/federal jurisdiction
  practiceArea?: string;
  dateRange?: {
    start: string; // YYYY-MM-DD
    end: string;
  };
  limit?: number; // Max results
}
```

**Response:**
```typescript
{
  success: boolean;
  data?: {
    cases: Array<{
      citation: string;
      title: string;
      court: string;
      date: string;
      relevance: number; // 0-1
      snippet: string; // Relevant excerpt
      url?: string; // Link to full text
    }>;
    statutes: Array<{
      citation: string;
      title: string;
      jurisdiction: string;
      relevance: number;
      text: string;
    }>;
    summary: string; // AI-generated research summary
    suggestedFollowUp: string[]; // Additional research questions
    processingTime: number;
  };
  error?: string;
}
```

**Implementation:**
- Integrate with legal databases (CourtListener, Google Scholar, etc.)
- Use semantic search for case law similarity
- Rank by relevance and recency
- Generate research memorandum summary
- Save research sessions to Research Sessions table
- Cite all sources

**UI Integration:**
- Research panel in Matter Detail
- Search interface with filters
- Results list with relevance scoring
- Save to research session
- Export as PDF memorandum
- Copy citations to clipboard

---

### 5. Communication Transcription & Analysis

**Purpose:** Transcribe calls and extract action items

**Endpoint:** `POST /api/legal/ai/analyze-communication`

**Request:**
```typescript
{
  audioUrl?: string; // For transcription
  transcript?: string; // Or provide existing transcript
  matterId: string;
  clientId: string;
  communicationType: 'phone' | 'meeting' | 'email';
}
```

**Response:**
```typescript
{
  success: boolean;
  data?: {
    transcript: string; // Full transcription
    summary: string; // Meeting summary
    actionItems: Array<{
      description: string;
      assignedTo?: string;
      dueDate?: string;
      priority: 'low' | 'medium' | 'high';
    }>;
    keyTopics: string[];
    sentiment: 'positive' | 'neutral' | 'negative';
    followUpRequired: boolean;
    suggestedFollowUpDate?: string;
    processingTime: number;
  };
  error?: string;
}
```

**Implementation:**
- Use Whisper API for transcription
- Speaker diarization (identify who spoke)
- Extract action items using NLP
- Sentiment analysis for client satisfaction
- Auto-create follow-up tasks
- Store in Communications Log table

**UI Integration:**
- Record button in communication modal
- Transcription progress indicator
- Editable transcript
- Action item checklist
- Auto-create tasks from action items

---

### 6. Contract Review Assistant

**Purpose:** Identify risks and suggest edits in contracts

**Endpoint:** `POST /api/legal/ai/review-contract`

**Request:**
```typescript
{
  documentId: string;
  reviewType: 'general' | 'client-favorable' | 'opposing-favorable';
  focusAreas?: string[]; // 'liability', 'payment', 'termination', etc.
}
```

**Response:**
```typescript
{
  success: boolean;
  data?: {
    risks: Array<{
      severity: 'low' | 'medium' | 'high' | 'critical';
      category: string;
      description: string;
      location: string; // Section/paragraph reference
      suggestedEdit?: string;
      explanation: string;
    }>;
    favorabilityScore: number; // 0-100 (100 = most favorable to client)
    missingClauses: string[];
    unusualTerms: string[];
    processingTime: number;
  };
  error?: string;
}
```

**Implementation:**
- Analyze contract clauses against best practices
- Identify one-sided terms
- Flag missing standard protections
- Suggest redlines
- Compare to similar contracts
- Generate redline document

**UI Integration:**
- "Review Contract" button in document viewer
- Risk severity badges
- Inline annotations in document
- Suggested edit preview
- Export redlined version
- Review checklist

---

## AI Action Logging

All AI operations must be logged for ethics compliance and audit trails.

### Audit Log Entry Format
```typescript
{
  user: string; // Attorney who triggered AI action
  action: 'ai_document_summary' | 'ai_deadline_extraction' | 'ai_template_draft' | 'ai_research' | 'ai_transcription' | 'ai_contract_review';
  entityType: 'document' | 'matter' | 'communication' | 'template';
  entityId: string;
  timestamp: string; // ISO 8601
  before: string; // State before (JSON)
  after: string; // State after (JSON)
  metadata: {
    aiModel: string; // e.g., 'gpt-4', 'claude-3'
    confidence?: number;
    processingTime: number;
    tokensUsed?: number;
    costEstimate?: number; // USD
  };
}
```

---

## Ethics & Compliance

### Attorney Supervision Required
- All AI-generated content is marked as DRAFT
- Human attorney must review and approve
- AI assistance disclosed to clients (where applicable)
- No fully automated legal advice

### Data Privacy
- Client data encrypted at rest and in transit
- AI providers sign BAAs (Business Associate Agreements)
- No training on client data
- Option to use local AI models for sensitive matters

### Bias Mitigation
- Regular audits of AI suggestions
- Diversity testing on training data
- Human oversight on all critical decisions
- Option to disable AI per matter

---

## Cost Tracking

Track AI usage for billing and budgeting:

```typescript
interface AIUsageMetrics {
  month: string; // YYYY-MM
  totalCalls: number;
  totalTokens: number;
  totalCost: number; // USD
  byWorkflow: {
    [workflow: string]: {
      calls: number;
      tokens: number;
      cost: number;
    };
  };
  byAttorney: {
    [attorneyId: string]: {
      calls: number;
      cost: number;
    };
  };
}
```

---

## Future Enhancements

1. **Predictive Case Outcomes:** ML model to predict case success probability
2. **Automated Cite Checking:** Verify all citations are current and valid
3. **Brief Drafting:** AI-assisted brief writing with automatic citation formatting
4. **Discovery Review:** AI-powered document review for discovery
5. **Conflict Detection:** Automated conflict check using NLP
6. **Fee Prediction:** Predict total legal fees based on matter type and complexity

---

**Maintained by:** LegalFlow AI Team
**API Documentation:** See individual endpoint specifications above
**Questions?** Contact ai-integration@legalflow.com
