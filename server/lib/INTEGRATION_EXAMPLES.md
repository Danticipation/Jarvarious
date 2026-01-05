# LegalFlow API Integration Examples

This document shows how to integrate the new utility libraries (`apiHelpers.ts`, `openai.ts`) into your API routes for consistent, production-ready endpoints.

## Table of Contents
1. [API Helpers Integration](#api-helpers-integration)
2. [OpenAI Integration](#openai-integration)
3. [Complete Route Example](#complete-route-example)
4. [Middleware Setup](#middleware-setup)

---

## API Helpers Integration

### Basic Response Handling

**Before:**
```typescript
// Old inconsistent way
router.get('/clients/:id', async (req, res) => {
  try {
    const client = await clientService.getClient(req.params.id);
    if (!client) {
      return res.status(404).json({ error: 'Client not found' });
    }
    res.json(client);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});
```

**After (with apiHelpers):**
```typescript
import {
  asyncHandler,
  sendSuccess,
  sendNotFound,
  sendError,
  isValidUUID,
} from '../lib/apiHelpers';

router.get('/clients/:id', asyncHandler(async (req, res) => {
  // Validate UUID
  if (!isValidUUID(req.params.id)) {
    return sendError(res, 'Invalid client ID format', 'INVALID_ID', 400);
  }

  const client = await clientService.getClient(req.params.id);

  if (!client) {
    return sendNotFound(res, 'Client');
  }

  sendSuccess(res, client);
}));
```

### Pagination

**Before:**
```typescript
router.get('/clients', async (req, res) => {
  const page = parseInt(req.query.page) || 1;
  const limit = parseInt(req.query.limit) || 20;
  const offset = (page - 1) * limit;

  const clients = await clientService.getClients({ limit, offset });
  const total = await clientService.countClients();

  res.json({
    data: clients,
    page,
    limit,
    total,
    totalPages: Math.ceil(total / limit),
  });
});
```

**After (with apiHelpers):**
```typescript
import {
  asyncHandler,
  sendSuccess,
  parsePaginationParams,
  createPaginationMeta,
  parseSortParams,
  parseSearchParam,
} from '../lib/apiHelpers';

router.get('/clients', asyncHandler(async (req, res) => {
  // Parse parameters
  const pagination = parsePaginationParams(req);
  const sort = parseSortParams(req, 'createdAt');
  const search = parseSearchParam(req);

  // Get data
  const { clients, total } = await clientService.getClients({
    ...pagination,
    ...sort,
    search,
  });

  // Create metadata
  const meta = createPaginationMeta(pagination.page!, pagination.limit!, total);

  // Send response
  sendSuccess(res, clients, meta);
}));
```

### Validation

**Before:**
```typescript
router.post('/clients', async (req, res) => {
  if (!req.body.firstName || !req.body.lastName || !req.body.email) {
    return res.status(400).json({ error: 'Missing required fields' });
  }

  // More validation...
  res.json(await clientService.createClient(req.body));
});
```

**After (with apiHelpers):**
```typescript
import {
  asyncHandler,
  sendSuccess,
  sendValidationError,
  validateRequiredFields,
  isValidEmail,
  sanitizeString,
} from '../lib/apiHelpers';

router.post('/clients', asyncHandler(async (req, res) => {
  // Validate required fields
  const validation = validateRequiredFields(req.body, [
    'firstName',
    'lastName',
    'email',
  ]);

  if (!validation.valid) {
    return sendValidationError(res,
      validation.missing!.map(field => ({
        field,
        message: `${field} is required`,
      }))
    );
  }

  // Validate email
  if (!isValidEmail(req.body.email)) {
    return sendValidationError(res, [{
      field: 'email',
      message: 'Invalid email format',
    }]);
  }

  // Sanitize inputs
  const sanitizedData = {
    ...req.body,
    firstName: sanitizeString(req.body.firstName),
    lastName: sanitizeString(req.body.lastName),
  };

  const client = await clientService.createClient(sanitizedData);
  sendSuccess(res, client, undefined, 201);
}));
```

### Error Handling

**Global error handler in server/index.ts:**
```typescript
import { errorHandler } from './lib/apiHelpers';

// ... other middleware ...

// Add error handler at the end
app.use(errorHandler);
```

Now any error thrown in async handlers will be caught and formatted consistently:
```json
{
  "success": false,
  "error": {
    "code": "INTERNAL_ERROR",
    "message": "An unexpected error occurred"
  },
  "timestamp": "2024-01-04T10:30:00.000Z"
}
```

---

## OpenAI Integration

### Basic AI Call

```typescript
import { openai } from '../lib/openai';

// Simple chat
const response = await openai.chat(
  'Summarize this contract in 3 sentences',
  {
    systemPrompt: 'You are a legal AI assistant',
    temperature: 0.3,
  }
);
```

### Document Summarization

**In your service file (e.g., documentService.ts):**
```typescript
import { openai } from '../lib/openai';

export async function summarizeDocument(documentId: string) {
  // Get document
  const document = await getDocument(documentId);

  if (!document.aiExtractedText) {
    throw new Error('Document has no extracted text. Run OCR first.');
  }

  // Use OpenAI to summarize
  const summary = await openai.summarizeDocument(
    document.aiExtractedText,
    {
      length: 'standard',
      focus: ['parties', 'obligations', 'risks'],
    }
  );

  // Save to database
  await db.update(legalDocuments)
    .set({ aiSummary: summary.summary })
    .where(eq(legalDocuments.id, documentId));

  return summary;
}
```

### Time Entry Enhancement

**In timeEntryService.ts:**
```typescript
import { openai } from '../lib/openai';

export async function createTimeEntry(data: CreateTimeEntryRequest) {
  // Enhance description with AI if enabled
  let description = data.description;

  if (process.env.ENABLE_AI_FEATURES === 'true' && openai.isConfigured()) {
    try {
      const matter = await getMatter(data.matterId);
      description = await openai.enhanceTimeEntryDescription(
        data.description,
        {
          name: matter.name,
          practiceArea: matter.practiceArea,
        }
      );
    } catch (error) {
      console.error('AI enhancement failed, using original description:', error);
      // Fallback to original description
    }
  }

  // Create time entry with enhanced description
  return await db.insert(legalTimeEntries).values({
    ...data,
    description,
  }).returning();
}
```

### Task Generation

**In API route:**
```typescript
import { openai } from '../lib/openai';
import { asyncHandler, sendSuccess } from '../lib/apiHelpers';

router.post('/matters/:matterId/tasks/generate', asyncHandler(async (req, res) => {
  const matter = await matterService.getMatter(req.params.matterId);

  if (!matter) {
    return sendNotFound(res, 'Matter');
  }

  // Generate tasks with AI
  const tasks = await openai.generateTasksForMatter({
    name: matter.name,
    practiceArea: matter.practiceArea,
    description: matter.description,
  });

  // Save tasks to database
  const savedTasks = await Promise.all(
    tasks.map(task => taskService.createTask({
      matterId: matter.id,
      title: task.title,
      description: task.description,
      priority: task.priority,
      status: 'todo',
    }))
  );

  sendSuccess(res, savedTasks, undefined, 201);
}));
```

### Cost Tracking

```typescript
import { openai } from '../lib/openai';

const response = await openai.createChatCompletion({
  messages: [
    { role: 'system', content: 'You are a helpful assistant' },
    { role: 'user', content: 'Hello!' },
  ],
});

// Track usage
const cost = openai.estimateCost(
  response.model,
  response.usage.prompt_tokens,
  response.usage.completion_tokens
);

console.log(`AI request cost: $${cost.toFixed(4)}`);
console.log(`Tokens used: ${response.usage.total_tokens}`);

// Optionally log to database for billing
await logAIUsage({
  model: response.model,
  tokens: response.usage.total_tokens,
  cost,
  feature: 'document_summary',
});
```

---

## Complete Route Example

**Complete production-ready route with all features:**

```typescript
import { Router } from 'express';
import {
  asyncHandler,
  sendSuccess,
  sendError,
  sendNotFound,
  sendValidationError,
  parsePaginationParams,
  createPaginationMeta,
  parseSortParams,
  parseFilterParams,
  parseSearchParam,
  validateRequiredFields,
  isValidUUID,
  sanitizeString,
  createRateLimitMiddleware,
} from '../lib/apiHelpers';
import { openai } from '../lib/openai';
import * as clientService from '../services/legal/clientService';

const router = Router();

// Apply rate limiting to all routes in this router
router.use(createRateLimitMiddleware(100, 15 * 60 * 1000)); // 100 req/15min

// ============================================================================
// GET /clients - List clients with pagination, sorting, filtering
// ============================================================================

router.get('/', asyncHandler(async (req, res) => {
  // Parse all parameters
  const pagination = parsePaginationParams(req);
  const sort = parseSortParams(req, 'createdAt');
  const filters = parseFilterParams(req, ['status', 'clientType']);
  const search = parseSearchParam(req);

  // Validate sort field
  const allowedSortFields = ['createdAt', 'lastName', 'companyName'];
  if (sort.sortBy && !allowedSortFields.includes(sort.sortBy)) {
    return sendError(
      res,
      `Invalid sort field. Allowed: ${allowedSortFields.join(', ')}`,
      'INVALID_SORT_FIELD',
      400
    );
  }

  // Get data from service
  const { clients, total } = await clientService.getClients({
    ...pagination,
    ...sort,
    ...filters,
    search,
  });

  // Create pagination metadata
  const meta = createPaginationMeta(pagination.page!, pagination.limit!, total);

  // Send success response
  sendSuccess(res, clients, meta);
}));

// ============================================================================
// GET /clients/:id - Get single client
// ============================================================================

router.get('/:id', asyncHandler(async (req, res) => {
  // Validate UUID
  if (!isValidUUID(req.params.id)) {
    return sendError(res, 'Invalid client ID format', 'INVALID_ID', 400);
  }

  const client = await clientService.getClient(req.params.id);

  if (!client) {
    return sendNotFound(res, 'Client');
  }

  sendSuccess(res, client);
}));

// ============================================================================
// POST /clients - Create client
// ============================================================================

router.post('/', asyncHandler(async (req, res) => {
  // Validate required fields
  const required = ['clientType', 'email'];
  const validation = validateRequiredFields(req.body, required);

  if (!validation.valid) {
    return sendValidationError(
      res,
      validation.missing!.map(field => ({
        field,
        message: `${field} is required`,
      }))
    );
  }

  // Additional validation
  const errors = [];

  if (req.body.email && !isValidEmail(req.body.email)) {
    errors.push({ field: 'email', message: 'Invalid email format' });
  }

  if (!['individual', 'business', 'government'].includes(req.body.clientType)) {
    errors.push({ field: 'clientType', message: 'Invalid client type' });
  }

  if (errors.length > 0) {
    return sendValidationError(res, errors);
  }

  // Sanitize inputs
  const sanitizedData = {
    ...req.body,
    firstName: req.body.firstName ? sanitizeString(req.body.firstName) : undefined,
    lastName: req.body.lastName ? sanitizeString(req.body.lastName) : undefined,
    companyName: req.body.companyName ? sanitizeString(req.body.companyName) : undefined,
  };

  // Create client
  const client = await clientService.createClient(sanitizedData);

  // Calculate AI risk score if enabled
  if (process.env.ENABLE_AI_FEATURES === 'true' && openai.isConfigured()) {
    try {
      // Trigger AI risk score calculation (async, don't wait)
      clientService.calculateRiskScore(client.id).catch(console.error);
    } catch (error) {
      console.error('AI risk score calculation failed:', error);
    }
  }

  sendSuccess(res, client, undefined, 201);
}));

// ============================================================================
// PATCH /clients/:id - Update client
// ============================================================================

router.patch('/:id', asyncHandler(async (req, res) => {
  if (!isValidUUID(req.params.id)) {
    return sendError(res, 'Invalid client ID format', 'INVALID_ID', 400);
  }

  // Check client exists
  const existing = await clientService.getClient(req.params.id);
  if (!existing) {
    return sendNotFound(res, 'Client');
  }

  // Sanitize inputs
  const sanitizedData = { ...req.body };
  if (req.body.firstName) sanitizedData.firstName = sanitizeString(req.body.firstName);
  if (req.body.lastName) sanitizedData.lastName = sanitizeString(req.body.lastName);

  // Update client
  const updated = await clientService.updateClient(req.params.id, sanitizedData);

  sendSuccess(res, updated);
}));

// ============================================================================
// DELETE /clients/:id - Delete client
// ============================================================================

router.delete('/:id', asyncHandler(async (req, res) => {
  if (!isValidUUID(req.params.id)) {
    return sendError(res, 'Invalid client ID format', 'INVALID_ID', 400);
  }

  const client = await clientService.getClient(req.params.id);
  if (!client) {
    return sendNotFound(res, 'Client');
  }

  await clientService.deleteClient(req.params.id);

  sendSuccess(res, { deleted: true });
}));

// ============================================================================
// POST /clients/:id/ai/risk-score - Calculate AI risk score
// ============================================================================

router.post('/:id/ai/risk-score', asyncHandler(async (req, res) => {
  if (!openai.isConfigured()) {
    return sendError(res, 'AI features not configured', 'AI_NOT_CONFIGURED', 503);
  }

  if (!isValidUUID(req.params.id)) {
    return sendError(res, 'Invalid client ID format', 'INVALID_ID', 400);
  }

  const client = await clientService.getClient(req.params.id);
  if (!client) {
    return sendNotFound(res, 'Client');
  }

  // Calculate risk score with AI
  const riskScore = await clientService.calculateRiskScore(req.params.id);

  sendSuccess(res, { riskScore });
}));

export default router;
```

---

## Middleware Setup

**In server/index.ts:**

```typescript
import express from 'express';
import {
  errorHandler,
  requestIdMiddleware,
  createRateLimitMiddleware,
} from './lib/apiHelpers';

const app = express();

// ============================================================================
// MIDDLEWARE
// ============================================================================

// Body parsing
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Request ID tracking (for debugging and logging)
app.use(requestIdMiddleware);

// Global rate limiting (can also apply per-route)
app.use('/api', createRateLimitMiddleware(1000, 15 * 60 * 1000)); // 1000 req/15min

// ============================================================================
// ROUTES
// ============================================================================

app.use('/api/legal/clients', clientRoutes);
app.use('/api/legal/matters', matterRoutes);
// ... other routes ...

// ============================================================================
// ERROR HANDLING (must be last)
// ============================================================================

// 404 handler
app.use((req, res) => {
  sendError(res, 'Endpoint not found', 'NOT_FOUND', 404);
});

// Global error handler
app.use(errorHandler);

// ============================================================================
// START SERVER
// ============================================================================

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
```

---

## Benefits

### With apiHelpers:
- ✅ Consistent response format across all endpoints
- ✅ Automatic error handling
- ✅ Built-in validation
- ✅ Pagination standardized
- ✅ Rate limiting ready
- ✅ Input sanitization
- ✅ Request tracing with IDs

### With OpenAI Integration:
- ✅ Drop-in AI features (just set API key)
- ✅ Cost tracking and monitoring
- ✅ Retry logic for reliability
- ✅ Rate limit awareness
- ✅ Legal-specific helpers
- ✅ Graceful fallbacks

---

## Migration Strategy

1. **Start with new routes:** Use apiHelpers for all new routes
2. **Migrate high-traffic routes:** Update popular endpoints first
3. **Update remaining routes:** Gradually migrate all routes
4. **Enable AI features:** Add OpenAI integration where valuable
5. **Monitor and optimize:** Track performance and costs

---

## Environment Variables

```bash
# OpenAI Configuration
OPENAI_API_KEY=sk-...
OPENAI_ORG_ID=org-...  # Optional

# Feature Flags
ENABLE_AI_FEATURES=true

# Rate Limiting (optional, has defaults)
RATE_LIMIT_WINDOW_MS=900000  # 15 minutes
RATE_LIMIT_MAX_REQUESTS=100
```

---

## Next Steps

1. Review this document
2. Update one route as a proof of concept
3. Test thoroughly
4. Migrate remaining routes
5. Enable OpenAI features (optional)
6. Monitor production metrics

---

**For more examples and API reference, see:**
- `server/lib/apiHelpers.ts` - Full API helpers source
- `server/lib/openai.ts` - Full OpenAI integration source
- `docs/LEGALFLO_API_REFERENCE.md` - Complete API documentation
