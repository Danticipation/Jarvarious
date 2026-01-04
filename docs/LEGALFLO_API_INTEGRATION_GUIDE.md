# LegalFlow API Integration Guide

**Quick Start Guide for Developers**

This guide provides practical examples and best practices for integrating with the LegalFlow API.

## Table of Contents

- [Getting Started](#getting-started)
- [Authentication](#authentication)
- [Common Workflows](#common-workflows)
- [Code Examples](#code-examples)
- [Best Practices](#best-practices)
- [Error Handling](#error-handling)
- [Testing](#testing)

---

## Getting Started

### Prerequisites

- Node.js 18+ or Python 3.9+
- API credentials (contact your administrator)
- PostgreSQL 14+ (for self-hosted deployments)

### Installation

#### JavaScript/TypeScript

```bash
npm install axios
# or
yarn add axios
```

#### Python

```bash
pip install requests
```

---

## Authentication

### Obtaining an Access Token

```typescript
// TypeScript Example
import axios from 'axios';

const API_BASE_URL = 'http://localhost:3000/api/legal';

async function login(email: string, password: string) {
  const response = await axios.post(`${API_BASE_URL}/auth/login`, {
    email,
    password
  });

  return response.data.token;
}

// Usage
const token = await login('attorney@firm.com', 'securePassword123');
```

```python
# Python Example
import requests

API_BASE_URL = 'http://localhost:3000/api/legal'

def login(email, password):
    response = requests.post(
        f'{API_BASE_URL}/auth/login',
        json={'email': email, 'password': password}
    )
    return response.json()['token']

# Usage
token = login('attorney@firm.com', 'securePassword123')
```

### Using the Token

```typescript
// TypeScript
const client = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  }
});
```

```python
# Python
headers = {
    'Authorization': f'Bearer {token}',
    'Content-Type': 'application/json'
}
```

---

## Common Workflows

### Workflow 1: Client Intake

Complete workflow from new client through matter creation to first time entry.

```typescript
async function clientIntakeWorkflow() {
  const token = await login('attorney@firm.com', 'password');
  const client = axios.create({
    baseURL: API_BASE_URL,
    headers: { 'Authorization': `Bearer ${token}` }
  });

  // Step 1: Run conflict check
  console.log('Running conflict check...');
  const conflictCheck = await client.post('/conflicts/check', {
    checkType: 'new_client',
    searchTerms: ['John Doe', 'ABC Corporation']
  });

  if (conflictCheck.data.data.status !== 'clear') {
    throw new Error('Conflict detected! Manual review required.');
  }

  // Step 2: Create client
  console.log('Creating client...');
  const newClient = await client.post('/clients', {
    clientType: 'individual',
    firstName: 'John',
    lastName: 'Doe',
    email: 'john.doe@email.com',
    phone: '(555) 123-4567',
    address1: '123 Main St',
    city: 'New York',
    state: 'NY',
    zipCode: '10001',
    defaultBillingRate: 400.00,
    autoGenerateClientNumber: true
  });

  const clientId = newClient.data.data.id;
  console.log(`Client created: ${newClient.data.data.clientNumber}`);

  // Step 3: Enable client portal
  console.log('Enabling client portal...');
  await client.post(`/clients/${clientId}/portal/enable`, {
    email: 'john.doe@email.com',
    password: 'temp123456',
    sendInvitation: true
  });

  // Step 4: Create matter
  console.log('Creating matter...');
  const matter = await client.post('/matters', {
    clientId: clientId,
    name: 'Doe v. ABC Corporation',
    description: 'Employment discrimination case',
    practiceArea: 'Employment Law',
    matterType: 'Litigation',
    status: 'active',
    openDate: new Date().toISOString().split('T')[0],
    billingType: 'hourly',
    billingRate: 400.00,
    autoGenerateMatterNumber: true
  });

  const matterId = matter.data.data.id;
  console.log(`Matter created: ${matter.data.data.matterNumber}`);

  // Step 5: Create initial task list
  console.log('Generating AI task list...');
  const tasks = await client.post(`/matters/${matterId}/tasks/generate`);
  console.log(`Generated ${tasks.data.data.length} tasks`);

  // Step 6: Create initial consultation time entry
  console.log('Logging initial consultation...');
  const timeEntry = await client.post('/time-entries', {
    matterId: matterId,
    userId: 'your-user-id',
    date: new Date().toISOString().split('T')[0],
    hours: 1.5,
    description: 'Initial client consultation - case intake and assessment',
    activityCode: 'L200',
    billable: true,
    rate: 400.00
  });

  console.log('✓ Client intake complete!');
  return {
    client: newClient.data.data,
    matter: matter.data.data,
    timeEntry: timeEntry.data.data
  };
}
```

### Workflow 2: Invoice Generation and Payment

```typescript
async function invoiceWorkflow(matterId: string) {
  // Step 1: Get unbilled time
  const unbilledTime = await client.get(`/time-entries/unbilled/${matterId}`);
  console.log(`Found ${unbilledTime.data.data.length} unbilled time entries`);

  // Step 2: Preview invoice
  const preview = await client.get(`/invoices/preview/${matterId}`, {
    params: {
      includeTime: true,
      includeExpenses: true
    }
  });

  console.log(`Invoice preview: $${preview.data.data.totalAmount}`);

  // Step 3: Create invoice
  const invoice = await client.post('/invoices', {
    matterId: matterId,
    invoiceDate: new Date().toISOString().split('T')[0],
    dueDate: new Date(Date.now() + 30*24*60*60*1000).toISOString().split('T')[0],
    includeTimeEntries: true,
    includeExpenses: true,
    taxRate: 0 // No tax for legal services in most jurisdictions
  });

  const invoiceId = invoice.data.data.id;
  console.log(`Invoice created: ${invoice.data.data.invoiceNumber}`);

  // Step 4: Approve invoice
  await client.post(`/invoices/${invoiceId}/approve`);
  console.log('Invoice approved');

  // Step 5: Send invoice
  const client_email = 'client@email.com';
  await client.post(`/invoices/${invoiceId}/send`, {
    recipients: [client_email],
    subject: `Invoice ${invoice.data.data.invoiceNumber}`,
    message: 'Please find your invoice attached. Payment is due within 30 days.'
  });

  console.log('Invoice sent to client');

  // Step 6: Generate PDF for records
  const pdfResponse = await client.get(`/invoices/${invoiceId}/pdf`);
  console.log(`PDF available at: ${pdfResponse.data.pdfUrl}`);

  return invoice.data.data;
}
```

### Workflow 3: Trust Accounting

```typescript
async function trustAccountingWorkflow(clientId: string, trustAccountId: string) {
  // Step 1: Receive retainer check
  console.log('Depositing retainer to trust...');
  const deposit = await client.post(`/trust-accounts/${trustAccountId}/deposit`, {
    clientId: clientId,
    amount: 10000.00,
    transactionDate: new Date().toISOString().split('T')[0],
    description: 'Initial retainer deposit',
    referenceNumber: 'CHECK-12345'
  });

  console.log(`Trust deposit recorded: $${deposit.data.data.amount}`);

  // Step 2: Check client trust balance
  const balance = await client.get(`/clients/${clientId}/trust-balance`);
  console.log(`Client trust balance: $${balance.data.balance}`);

  // Step 3: Generate invoice from time worked
  const invoiceId = 'generated-invoice-id';

  // Step 4: Apply trust funds to invoice
  console.log('Applying trust funds to invoice...');
  await client.post(`/invoices/${invoiceId}/apply-trust`, {
    amount: 2500.00
  });

  // Step 5: Get updated trust balance
  const newBalance = await client.get(`/clients/${clientId}/trust-balance`);
  console.log(`New trust balance: $${newBalance.data.balance}`);

  // Step 6: Get trust ledger for client
  const ledger = await client.get(`/clients/${clientId}/trust-ledger`);
  console.log(`Trust transactions: ${ledger.data.data.length}`);

  return ledger.data.data;
}
```

### Workflow 4: Document Management with AI

```typescript
async function documentWorkflow(matterId: string, filePath: string) {
  const FormData = require('form-data');
  const fs = require('fs');

  // Step 1: Upload document
  console.log('Uploading document...');
  const form = new FormData();
  form.append('file', fs.createReadStream(filePath));
  form.append('matterId', matterId);
  form.append('name', 'Employment Contract');
  form.append('documentType', 'contract');
  form.append('category', 'agreements');
  form.append('extractText', 'true');
  form.append('generateSummary', 'true');

  const upload = await client.post('/documents/upload', form, {
    headers: form.getHeaders()
  });

  const documentId = upload.data.data.id;
  console.log(`Document uploaded: ${documentId}`);

  // Step 2: Wait for AI processing (in production, use webhooks)
  await new Promise(resolve => setTimeout(resolve, 5000));

  // Step 3: Get AI-generated summary
  const doc = await client.get(`/documents/${documentId}`);
  console.log('AI Summary:', doc.data.data.aiSummary);

  // Step 4: Extract key terms
  const keyTerms = await client.post(`/documents/${documentId}/ai/extract-key-terms`);
  console.log('Key Terms:', keyTerms.data.keyTerms);

  // Step 5: AI contract review
  const review = await client.post('/ai/contract/review', {
    documentId: documentId,
    reviewType: 'comprehensive',
    focusAreas: ['termination', 'liability', 'indemnification']
  });

  console.log('Contract Review:', review.data);

  // Step 6: Send for e-signature
  const signature = await client.post(`/documents/${documentId}/signature`, {
    signers: [
      {
        name: 'John Doe',
        email: 'john.doe@email.com',
        role: 'Employee'
      },
      {
        name: 'Jane Smith',
        email: 'jane.smith@abccorp.com',
        role: 'Employer Representative'
      }
    ],
    message: 'Please review and sign this employment agreement'
  });

  console.log('Document sent for signature:', signature.data.data.signatureEnvelopeId);

  return {
    documentId,
    summary: doc.data.data.aiSummary,
    review: review.data,
    signatureStatus: signature.data.data.signatureStatus
  };
}
```

### Workflow 5: Deadline Tracking

```typescript
async function deadlineWorkflow(matterId: string) {
  // Step 1: Calculate deadline from court rule
  console.log('Calculating deadline...');
  const deadline = await client.post('/deadlines/calculate', {
    matterId: matterId,
    jurisdiction: 'New York',
    triggerEvent: 'complaint_served',
    triggerDate: '2024-03-15',
    ruleNumber: 'CPLR 3012'
  });

  console.log(`Deadline calculated: ${deadline.data.data.startDate}`);

  // Step 2: Create calendar event for deadline
  const event = await client.post('/events', {
    matterId: matterId,
    title: 'Answer Due - Complaint Response',
    eventType: 'deadline',
    startDate: deadline.data.data.startDate,
    isDeadline: true,
    deadlineType: 'court_rule',
    priority: 'critical',
    reminders: [
      { type: 'email', minutes: 10080 }, // 7 days before
      { type: 'email', minutes: 1440 },  // 1 day before
      { type: 'email', minutes: 60 }     // 1 hour before
    ]
  });

  console.log('Calendar event created');

  // Step 3: Create task for deadline
  const task = await client.post('/tasks', {
    matterId: matterId,
    title: 'Draft and file answer to complaint',
    description: 'Prepare responsive pleading per CPLR 3012',
    dueDate: new Date(new Date(deadline.data.data.startDate).getTime() - 2*24*60*60*1000).toISOString(), // 2 days before
    priority: 'high',
    estimatedMinutes: 240
  });

  console.log('Task created for deadline');

  // Step 4: Get all upcoming deadlines
  const upcoming = await client.get('/deadlines/upcoming', {
    params: { daysAhead: 30, priority: 'high' }
  });

  console.log(`Total upcoming deadlines: ${upcoming.data.data.length}`);

  return {
    deadline: deadline.data.data,
    event: event.data.data,
    task: task.data.data
  };
}
```

---

## Code Examples

### Time Tracking with Timer

```typescript
class TimeTracker {
  private client: any;
  private activeTimer: any = null;

  constructor(apiClient: any) {
    this.client = apiClient;
  }

  async startTimer(matterId: string, userId: string, description: string) {
    const response = await this.client.post('/timers/start', {
      matterId,
      userId,
      description
    });

    this.activeTimer = response.data.data;
    console.log(`Timer started: ${this.activeTimer.id}`);
    return this.activeTimer;
  }

  async stopTimer() {
    if (!this.activeTimer) {
      throw new Error('No active timer');
    }

    const response = await this.client.post(`/timers/${this.activeTimer.id}/stop`);
    const timeEntry = response.data.data;

    console.log(`Timer stopped. Duration: ${timeEntry.hours} hours`);
    this.activeTimer = null;

    return timeEntry;
  }

  async getActiveTimers(userId: string) {
    const response = await this.client.get('/timers/active', {
      params: { userId }
    });

    return response.data.data;
  }
}

// Usage
const tracker = new TimeTracker(client);
await tracker.startTimer(matterId, userId, 'Legal research');
// ... do work ...
const timeEntry = await tracker.stopTimer();
```

### Voice-to-Text Time Entry

```typescript
async function voiceTimeEntry(matterId: string, userId: string, audioTranscript: string) {
  const response = await client.post('/time-entries/voice', {
    matterId,
    userId,
    audioTranscript,
    generateDescription: true
  });

  const entry = response.data.data;
  console.log('Time entry created from voice:');
  console.log(`  Hours: ${entry.hours}`);
  console.log(`  Description: ${entry.description}`);
  console.log(`  Suggested Code: ${entry.aiSuggestedCode}`);

  return entry;
}

// Usage
await voiceTimeEntry(
  matterId,
  userId,
  "Spent two and a half hours on legal research for the employment discrimination case"
);
```

### Bulk Operations

```typescript
async function bulkCreateTimeEntries(matterId: string, entries: any[]) {
  const response = await client.post('/time-entries/bulk', {
    entries: entries.map(e => ({
      matterId,
      userId: e.userId,
      date: e.date,
      hours: e.hours,
      description: e.description,
      activityCode: e.activityCode,
      billable: true
    }))
  });

  console.log(`Created ${response.data.data.length} time entries`);
  return response.data.data;
}

// Usage
await bulkCreateTimeEntries(matterId, [
  { userId: 'user1', date: '2024-03-20', hours: 2.0, description: 'Research', activityCode: 'L100' },
  { userId: 'user1', date: '2024-03-21', hours: 1.5, description: 'Client call', activityCode: 'L300' },
  { userId: 'user2', date: '2024-03-20', hours: 3.0, description: 'Document review', activityCode: 'L200' }
]);
```

### Pagination Helper

```typescript
async function getAllPages<T>(
  endpoint: string,
  params: any = {},
  limit: number = 100
): Promise<T[]> {
  let allResults: T[] = [];
  let offset = 0;
  let hasMore = true;

  while (hasMore) {
    const response = await client.get(endpoint, {
      params: { ...params, limit, offset }
    });

    const data = response.data.data;
    allResults = allResults.concat(data);

    hasMore = data.length === limit;
    offset += limit;

    console.log(`Fetched ${allResults.length} items so far...`);
  }

  return allResults;
}

// Usage
const allClients = await getAllPages('/clients', { status: 'active' });
console.log(`Total clients: ${allClients.length}`);
```

---

## Best Practices

### 1. Error Handling

```typescript
async function safeApiCall<T>(apiCall: () => Promise<T>): Promise<T | null> {
  try {
    return await apiCall();
  } catch (error: any) {
    if (error.response) {
      // Server responded with error
      console.error('API Error:', {
        status: error.response.status,
        code: error.response.data.error?.code,
        message: error.response.data.error?.message,
        details: error.response.data.error?.details
      });

      // Handle specific error codes
      switch (error.response.status) {
        case 401:
          console.log('Unauthorized - refreshing token...');
          // Implement token refresh
          break;
        case 429:
          console.log('Rate limited - backing off...');
          await new Promise(resolve => setTimeout(resolve, 5000));
          return safeApiCall(apiCall); // Retry
        case 409:
          console.log('Conflict - resource already exists');
          break;
        default:
          console.error('Unexpected error');
      }
    } else if (error.request) {
      // Request made but no response
      console.error('Network error - no response received');
    } else {
      // Something else happened
      console.error('Error:', error.message);
    }

    return null;
  }
}

// Usage
const client = await safeApiCall(() =>
  axios.post('/clients', clientData)
);
```

### 2. Rate Limiting with Retry

```typescript
class RateLimitedClient {
  private client: any;
  private requestQueue: any[] = [];
  private processing = false;

  constructor(apiClient: any) {
    this.client = apiClient;
  }

  async request(method: string, endpoint: string, data?: any) {
    return new Promise((resolve, reject) => {
      this.requestQueue.push({ method, endpoint, data, resolve, reject });
      this.processQueue();
    });
  }

  private async processQueue() {
    if (this.processing || this.requestQueue.length === 0) return;

    this.processing = true;

    while (this.requestQueue.length > 0) {
      const { method, endpoint, data, resolve, reject } = this.requestQueue.shift();

      try {
        const response = await this.client[method](endpoint, data);
        resolve(response.data);

        // Check rate limit headers
        const remaining = parseInt(response.headers['x-ratelimit-remaining'] || '999');

        if (remaining < 10) {
          console.log('Approaching rate limit, slowing down...');
          await new Promise(r => setTimeout(r, 1000));
        }
      } catch (error: any) {
        if (error.response?.status === 429) {
          console.log('Rate limited! Waiting 60 seconds...');
          await new Promise(r => setTimeout(r, 60000));
          this.requestQueue.unshift({ method, endpoint, data, resolve, reject });
        } else {
          reject(error);
        }
      }
    }

    this.processing = false;
  }
}
```

### 3. Caching Strategy

```typescript
class CachedApiClient {
  private cache: Map<string, { data: any, timestamp: number }> = new Map();
  private cacheDuration = 5 * 60 * 1000; // 5 minutes

  async get(endpoint: string, params: any = {}) {
    const cacheKey = `${endpoint}:${JSON.stringify(params)}`;
    const cached = this.cache.get(cacheKey);

    if (cached && Date.now() - cached.timestamp < this.cacheDuration) {
      console.log('Cache hit:', cacheKey);
      return cached.data;
    }

    console.log('Cache miss:', cacheKey);
    const response = await client.get(endpoint, { params });

    this.cache.set(cacheKey, {
      data: response.data,
      timestamp: Date.now()
    });

    return response.data;
  }

  invalidate(pattern: string) {
    for (const key of this.cache.keys()) {
      if (key.includes(pattern)) {
        this.cache.delete(key);
      }
    }
  }
}

// Usage
const cachedClient = new CachedApiClient();

// First call - hits API
const clients1 = await cachedClient.get('/clients', { status: 'active' });

// Second call within 5 minutes - returns cached
const clients2 = await cachedClient.get('/clients', { status: 'active' });

// Invalidate cache after creating new client
await client.post('/clients', newClientData);
cachedClient.invalidate('/clients');
```

### 4. Webhook Handling

```typescript
import express from 'express';
import crypto from 'crypto';

const app = express();

function verifyWebhookSignature(payload: string, signature: string, secret: string): boolean {
  const expectedSignature = crypto
    .createHmac('sha256', secret)
    .update(payload)
    .digest('hex');

  return crypto.timingSafeEqual(
    Buffer.from(signature),
    Buffer.from(expectedSignature)
  );
}

app.post('/webhooks/legalflow', express.raw({ type: 'application/json' }), (req, res) => {
  const signature = req.headers['x-legalflow-signature'] as string;
  const webhookSecret = process.env.LEGALFLOW_WEBHOOK_SECRET!;

  if (!verifyWebhookSignature(req.body.toString(), signature, webhookSecret)) {
    return res.status(401).send('Invalid signature');
  }

  const event = JSON.parse(req.body.toString());

  // Handle different event types
  switch (event.event) {
    case 'invoice.paid':
      console.log(`Invoice ${event.data.invoiceNumber} was paid!`);
      // Update your system
      break;

    case 'deadline.approaching':
      console.log(`Deadline approaching: ${event.data.title}`);
      // Send notifications
      break;

    case 'document.signed':
      console.log(`Document ${event.data.documentId} fully signed`);
      // Process signed document
      break;
  }

  res.status(200).send('OK');
});
```

---

## Testing

### Unit Test Example

```typescript
import { describe, it, expect, beforeAll } from '@jest/globals';

describe('LegalFlow API Integration', () => {
  let token: string;
  let testClientId: string;

  beforeAll(async () => {
    token = await login('test@firm.com', 'password');
  });

  it('should create a client', async () => {
    const response = await client.post('/clients', {
      clientType: 'individual',
      firstName: 'Test',
      lastName: 'Client',
      email: 'test@test.com'
    });

    expect(response.status).toBe(201);
    expect(response.data.success).toBe(true);
    expect(response.data.data).toHaveProperty('id');
    expect(response.data.data).toHaveProperty('clientNumber');

    testClientId = response.data.data.id;
  });

  it('should retrieve client by ID', async () => {
    const response = await client.get(`/clients/${testClientId}`);

    expect(response.status).toBe(200);
    expect(response.data.data.id).toBe(testClientId);
    expect(response.data.data.firstName).toBe('Test');
  });

  it('should handle validation errors', async () => {
    try {
      await client.post('/clients', {
        clientType: 'invalid_type'
      });
      fail('Should have thrown validation error');
    } catch (error: any) {
      expect(error.response.status).toBe(422);
      expect(error.response.data.error.code).toBe('VALIDATION_ERROR');
    }
  });
});
```

### Integration Test Example

```typescript
describe('Complete Client Workflow', () => {
  it('should complete full client intake to invoice workflow', async () => {
    // 1. Create client
    const client = await createClient({
      firstName: 'Integration',
      lastName: 'Test'
    });

    // 2. Create matter
    const matter = await createMatter({
      clientId: client.id,
      name: 'Test Matter'
    });

    // 3. Add time entries
    await createTimeEntry({
      matterId: matter.id,
      hours: 5.0,
      description: 'Work performed'
    });

    // 4. Create invoice
    const invoice = await createInvoice({
      matterId: matter.id
    });

    // 5. Verify invoice amount
    expect(invoice.totalAmount).toBe(2000.00); // 5 hours * $400/hr
    expect(invoice.status).toBe('draft');

    // 6. Send invoice
    await sendInvoice(invoice.id, [client.email]);

    // 7. Verify status changed
    const updatedInvoice = await getInvoice(invoice.id);
    expect(updatedInvoice.status).toBe('sent');
  });
});
```

---

## Troubleshooting

### Common Issues

#### Issue 1: 401 Unauthorized

```typescript
// Problem: Token expired
// Solution: Implement token refresh

async function refreshToken(refreshToken: string) {
  const response = await axios.post(`${API_BASE_URL}/auth/refresh`, {
    refreshToken
  });
  return response.data.token;
}

// Use axios interceptor to auto-refresh
client.interceptors.response.use(
  response => response,
  async error => {
    if (error.response?.status === 401) {
      const newToken = await refreshToken(storedRefreshToken);
      error.config.headers['Authorization'] = `Bearer ${newToken}`;
      return client.request(error.config);
    }
    return Promise.reject(error);
  }
);
```

#### Issue 2: Rate Limiting

```typescript
// Problem: 429 Too Many Requests
// Solution: Implement exponential backoff

async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  maxRetries = 3,
  baseDelay = 1000
): Promise<T> {
  for (let i = 0; i < maxRetries; i++) {
    try {
      return await fn();
    } catch (error: any) {
      if (error.response?.status === 429 && i < maxRetries - 1) {
        const delay = baseDelay * Math.pow(2, i);
        console.log(`Rate limited. Retrying in ${delay}ms...`);
        await new Promise(resolve => setTimeout(resolve, delay));
      } else {
        throw error;
      }
    }
  }
  throw new Error('Max retries exceeded');
}
```

---

## Additional Resources

- **API Reference**: See `LEGALFLO_API_REFERENCE.md`
- **Database Schema**: See `LEGALFLO_DATABASE_SCHEMA.md`
- **Developer Guide**: See `LEGALFLO_DEVELOPER_GUIDE.md`
- **Sample Code**: https://github.com/legalflow/examples

---

**Version**: 2.0.0
**Last Updated**: 2026-01-04
**Support**: api-support@legalflow.com
