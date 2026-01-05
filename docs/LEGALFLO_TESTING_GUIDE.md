# LegalFlow Testing Guide

**Comprehensive Testing Strategy for Production Readiness**

Version: 2.0
Last Updated: 2026-01-04

---

## Table of Contents

- [Overview](#overview)
- [Testing Philosophy](#testing-philosophy)
- [Testing Stack](#testing-stack)
- [Unit Testing](#unit-testing)
- [Integration Testing](#integration-testing)
- [End-to-End Testing](#end-to-end-testing)
- [Component Testing](#component-testing)
- [API Testing](#api-testing)
- [Performance Testing](#performance-testing)
- [Accessibility Testing](#accessibility-testing)
- [Security Testing](#security-testing)
- [Test Coverage Goals](#test-coverage-goals)
- [CI/CD Integration](#cicd-integration)
- [Best Practices](#best-practices)

---

## Overview

This guide outlines the comprehensive testing strategy for LegalFlow v2.0, ensuring production readiness, reliability, and maintainability.

### Current Test Status

```
✓ Unit Tests: 130+ passing
✓ Build Tests: Passing
✓ TypeScript: 0 errors
⚠ Integration Tests: Recommended
⚠ E2E Tests: Recommended
⚠ Performance Tests: Recommended
```

---

## Testing Philosophy

### Testing Pyramid

```
         /\
        /  \       E2E Tests (10%)
       /____\      - Critical user flows
      /      \
     /        \    Integration Tests (30%)
    /__________\   - Component interactions
   /            \
  /              \ Unit Tests (60%)
 /________________\- Individual functions/components
```

### Key Principles

1. **Test Behavior, Not Implementation** - Focus on what users experience
2. **Write Tests First** - TDD when adding new features
3. **Keep Tests Simple** - Each test should verify one thing
4. **Fast Feedback** - Unit tests run in <5s, integration in <30s
5. **Isolation** - Tests should not depend on each other
6. **Readability** - Tests are documentation

---

## Testing Stack

### Frontend Testing

```json
{
  "testFramework": "Vitest",
  "componentTesting": "@testing-library/react",
  "e2eTesting": "Playwright",
  "mocking": "MSW (Mock Service Worker)",
  "coverage": "c8",
  "visual": "Chromatic (optional)"
}
```

### Backend Testing

```json
{
  "testFramework": "Jest",
  "apiTesting": "Supertest",
  "dbTesting": "PostgreSQL Test Instance",
  "mocking": "jest.mock"
}
```

### Installation

```bash
# Frontend testing dependencies
npm install -D vitest @testing-library/react @testing-library/jest-dom \
  @testing-library/user-event msw c8

# E2E testing
npm install -D @playwright/test

# Backend testing
npm install -D jest supertest @types/jest
```

---

## Unit Testing

### Component Unit Tests

**Example: LegalButton.test.tsx**

```typescript
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { LegalButton } from './LegalButton';

describe('LegalButton', () => {
  it('renders with correct text', () => {
    render(<LegalButton>Click Me</LegalButton>);
    expect(screen.getByText('Click Me')).toBeInTheDocument();
  });

  it('calls onClick when clicked', () => {
    const handleClick = vi.fn();
    render(<LegalButton onClick={handleClick}>Click Me</LegalButton>);

    fireEvent.click(screen.getByText('Click Me'));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('renders loading state correctly', () => {
    render(<LegalButton loading>Loading</LegalButton>);
    expect(screen.getByRole('button')).toBeDisabled();
    expect(screen.getByTestId('spinner')).toBeInTheDocument();
  });

  it('applies variant styles correctly', () => {
    const { rerender } = render(<LegalButton variant="primary">Primary</LegalButton>);
    expect(screen.getByRole('button')).toHaveClass('bg-[var(--lf-primary)]');

    rerender(<LegalButton variant="danger">Danger</LegalButton>);
    expect(screen.getByRole('button')).toHaveClass('bg-[var(--lf-danger)]');
  });

  it('is accessible', () => {
    render(<LegalButton>Accessible Button</LegalButton>);
    const button = screen.getByRole('button');
    expect(button).toHaveAttribute('type', 'button');
  });
});
```

### Hook Unit Tests

**Example: useVoiceRecognition.test.ts**

```typescript
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useVoiceRecognition } from './useVoiceRecognition';

// Mock Web Speech API
const mockRecognition = {
  start: vi.fn(),
  stop: vi.fn(),
  addEventListener: vi.fn(),
  removeEventListener: vi.fn(),
};

beforeEach(() => {
  global.SpeechRecognition = vi.fn(() => mockRecognition);
  global.webkitSpeechRecognition = vi.fn(() => mockRecognition);
});

describe('useVoiceRecognition', () => {
  it('initializes with correct default state', () => {
    const { result } = renderHook(() => useVoiceRecognition());

    expect(result.current.isListening).toBe(false);
    expect(result.current.transcript).toBe('');
    expect(result.current.isSupported).toBe(true);
  });

  it('starts recognition when start is called', () => {
    const { result } = renderHook(() => useVoiceRecognition());

    act(() => {
      result.current.start();
    });

    expect(mockRecognition.start).toHaveBeenCalled();
    expect(result.current.isListening).toBe(true);
  });

  it('updates transcript when speech is recognized', async () => {
    const { result } = renderHook(() => useVoiceRecognition());

    act(() => {
      result.current.start();
    });

    // Simulate speech recognition event
    const mockEvent = {
      results: [[{ transcript: 'Hello world' }]],
      resultIndex: 0,
    };

    act(() => {
      const onResult = mockRecognition.addEventListener.mock.calls
        .find(call => call[0] === 'result')[1];
      onResult(mockEvent);
    });

    await waitFor(() => {
      expect(result.current.transcript).toBe('Hello world');
    });
  });
});
```

### Utility Function Tests

**Example: apiClient.test.ts**

```typescript
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { apiClient } from './apiClient';
import { server } from '../mocks/server';
import { rest } from 'msw';

describe('apiClient', () => {
  it('makes GET request with correct params', async () => {
    server.use(
      rest.get('/api/clients', (req, res, ctx) => {
        return res(ctx.json({ success: true, data: [] }));
      })
    );

    const response = await apiClient.get('/api/clients');
    expect(response.success).toBe(true);
  });

  it('includes auth token in headers', async () => {
    let authHeader = '';

    server.use(
      rest.get('/api/clients', (req, res, ctx) => {
        authHeader = req.headers.get('Authorization') || '';
        return res(ctx.json({ success: true }));
      })
    );

    await apiClient.get('/api/clients');
    expect(authHeader).toContain('Bearer');
  });

  it('caches GET requests correctly', async () => {
    const mockFetch = vi.fn(() =>
      Promise.resolve({
        ok: true,
        json: () => Promise.resolve({ success: true, data: [] }),
      })
    );
    global.fetch = mockFetch as any;

    // First call
    await apiClient.get('/api/clients', { cache: { enabled: true, ttl: 30000 } });

    // Second call (should use cache)
    await apiClient.get('/api/clients', { cache: { enabled: true, ttl: 30000 } });

    expect(mockFetch).toHaveBeenCalledTimes(1); // Only called once
  });

  it('handles errors correctly', async () => {
    server.use(
      rest.get('/api/clients', (req, res, ctx) => {
        return res(ctx.status(500), ctx.json({ error: 'Server error' }));
      })
    );

    const response = await apiClient.get('/api/clients');
    expect(response.success).toBe(false);
    expect(response.error).toBeDefined();
  });
});
```

---

## Integration Testing

### Page Integration Tests

**Example: DashboardPage.integration.test.tsx**

```typescript
import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen, waitFor } from '@testing-library/react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';
import { LegalSettingsProvider } from '@/contexts/LegalSettingsContext';
import { Dashboard } from './Dashboard';
import { server } from '../mocks/server';
import { rest } from 'msw';

const renderDashboard = () => {
  return render(
    <BrowserRouter>
      <AuthProvider>
        <LegalSettingsProvider>
          <Dashboard />
        </LegalSettingsProvider>
      </AuthProvider>
    </BrowserRouter>
  );
};

describe('Dashboard Integration', () => {
  it('loads and displays dashboard data', async () => {
    server.use(
      rest.get('/api/legal/dashboard/stats', (req, res, ctx) => {
        return res(ctx.json({
          success: true,
          data: {
            activeMatters: 12,
            pendingTasks: 8,
            upcomingDeadlines: 3,
          },
        }));
      })
    );

    renderDashboard();

    await waitFor(() => {
      expect(screen.getByText('12')).toBeInTheDocument(); // Active matters
      expect(screen.getByText('8')).toBeInTheDocument(); // Pending tasks
      expect(screen.getByText('3')).toBeInTheDocument(); // Deadlines
    });
  });

  it('shows loading skeleton while fetching', () => {
    renderDashboard();
    expect(screen.getAllByTestId('skeleton')).toHaveLength(4);
  });

  it('displays error state on API failure', async () => {
    server.use(
      rest.get('/api/legal/dashboard/stats', (req, res, ctx) => {
        return res(ctx.status(500), ctx.json({ error: 'Failed to load' }));
      })
    );

    renderDashboard();

    await waitFor(() => {
      expect(screen.getByText(/failed to load/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /try again/i })).toBeInTheDocument();
    });
  });
});
```

---

## End-to-End Testing

### Playwright E2E Tests

**playwright.config.ts**

```typescript
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : undefined,
  reporter: 'html',
  use: {
    baseURL: 'http://localhost:5173',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
    {
      name: 'Mobile Chrome',
      use: { ...devices['Pixel 5'] },
    },
  ],
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: !process.env.CI,
  },
});
```

**Example: clientIntake.e2e.ts**

```typescript
import { test, expect } from '@playwright/test';

test.describe('Client Intake Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/legal/login');
    await page.fill('[name="email"]', 'attorney@firm.com');
    await page.fill('[name="password"]', 'password123');
    await page.click('button[type="submit"]');
    await page.waitForURL('/legal/dashboard');
  });

  test('complete client intake workflow', async ({ page }) => {
    // Navigate to clients page
    await page.click('text=Clients');
    await expect(page).toHaveURL('/legal/clients');

    // Open new client modal
    await page.click('text=Add Client');
    await expect(page.getByRole('dialog')).toBeVisible();

    // Fill in client information
    await page.fill('[name="firstName"]', 'John');
    await page.fill('[name="lastName"]', 'Doe');
    await page.fill('[name="email"]', 'john.doe@email.com');
    await page.fill('[name="phone"]', '555-123-4567');
    await page.selectOption('[name="clientType"]', 'individual');

    // Submit form
    await page.click('button:has-text("Create Client")');

    // Verify success
    await expect(page.getByText('Client created successfully')).toBeVisible();
    await expect(page.getByText('John Doe')).toBeVisible();

    // Verify client appears in list
    await expect(page.locator('table')).toContainText('John Doe');
  });

  test('validates required fields', async ({ page }) => {
    await page.click('text=Clients');
    await page.click('text=Add Client');

    // Try to submit without filling required fields
    await page.click('button:has-text("Create Client")');

    // Verify validation messages
    await expect(page.getByText('First name is required')).toBeVisible();
    await expect(page.getByText('Last name is required')).toBeVisible();
  });
});
```

---

## Component Testing

### Visual Regression Testing with Chromatic

```typescript
import { test, expect } from '@playwright/test';

test.describe('Visual Regression Tests', () => {
  test('dashboard matches snapshot', async ({ page }) => {
    await page.goto('/legal/dashboard');
    await page.waitForSelector('[data-testid="dashboard-loaded"]');
    await expect(page).toHaveScreenshot('dashboard.png');
  });

  test('client card matches snapshot', async ({ page }) => {
    await page.goto('/legal/clients');
    const clientCard = page.locator('[data-testid="client-card"]').first();
    await expect(clientCard).toHaveScreenshot('client-card.png');
  });
});
```

---

## API Testing

### Backend API Tests

**Example: clientRoutes.test.ts**

```typescript
import request from 'supertest';
import app from '../app';
import { createTestUser, cleanupTestData } from './helpers';

describe('Client API Endpoints', () => {
  let authToken: string;

  beforeAll(async () => {
    const user = await createTestUser();
    const response = await request(app)
      .post('/api/auth/login')
      .send({ email: user.email, password: 'password123' });
    authToken = response.body.token;
  });

  afterAll(async () => {
    await cleanupTestData();
  });

  describe('POST /api/legal/clients', () => {
    it('creates a new client successfully', async () => {
      const response = await request(app)
        .post('/api/legal/clients')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          clientType: 'individual',
          firstName: 'Jane',
          lastName: 'Smith',
          email: 'jane.smith@email.com',
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toHaveProperty('id');
      expect(response.body.data.firstName).toBe('Jane');
    });

    it('returns 400 for invalid data', async () => {
      const response = await request(app)
        .post('/api/legal/clients')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          clientType: 'invalid',
        });

      expect(response.status).toBe(400);
      expect(response.body.error).toBeDefined();
    });

    it('returns 401 without auth token', async () => {
      const response = await request(app)
        .post('/api/legal/clients')
        .send({
          clientType: 'individual',
          firstName: 'Test',
          lastName: 'User',
        });

      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/legal/clients/:id', () => {
    it('retrieves client by ID', async () => {
      // Create a client first
      const createResponse = await request(app)
        .post('/api/legal/clients')
        .set('Authorization', `Bearer ${authToken}`)
        .send({
          clientType: 'individual',
          firstName: 'Test',
          lastName: 'Client',
        });

      const clientId = createResponse.body.data.id;

      // Retrieve it
      const response = await request(app)
        .get(`/api/legal/clients/${clientId}`)
        .set('Authorization', `Bearer ${authToken}`);

      expect(response.status).toBe(200);
      expect(response.body.data.id).toBe(clientId);
    });
  });
});
```

---

## Performance Testing

### Load Testing with k6

**loadtest.js**

```javascript
import http from 'k6/http';
import { check, sleep } from 'k6';

export const options = {
  stages: [
    { duration: '30s', target: 20 }, // Ramp up to 20 users
    { duration: '1m', target: 20 },  // Stay at 20 users
    { duration: '30s', target: 0 },  // Ramp down to 0
  ],
  thresholds: {
    http_req_duration: ['p(95)<500'], // 95% of requests should be below 500ms
    http_req_failed: ['rate<0.01'],   // Error rate should be below 1%
  },
};

export default function () {
  const response = http.get('http://localhost:3000/api/legal/dashboard/stats');

  check(response, {
    'status is 200': (r) => r.status === 200,
    'response time < 500ms': (r) => r.timings.duration < 500,
  });

  sleep(1);
}
```

### Frontend Performance Testing

```typescript
import { test, expect } from '@playwright/test';

test.describe('Performance Tests', () => {
  test('dashboard loads within 2 seconds', async ({ page }) => {
    const startTime = Date.now();

    await page.goto('/legal/dashboard');
    await page.waitForSelector('[data-testid="dashboard-loaded"]');

    const loadTime = Date.now() - startTime;
    expect(loadTime).toBeLessThan(2000);
  });

  test('client list handles 100 items smoothly', async ({ page }) => {
    await page.goto('/legal/clients');

    // Measure FPS during scroll
    const fps = await page.evaluate(() => {
      return new Promise((resolve) => {
        let frameCount = 0;
        const startTime = performance.now();

        function countFrame() {
          frameCount++;
          if (performance.now() - startTime < 1000) {
            requestAnimationFrame(countFrame);
          } else {
            resolve(frameCount);
          }
        }

        requestAnimationFrame(countFrame);
      });
    });

    expect(fps).toBeGreaterThan(30); // Maintain 30+ FPS
  });
});
```

---

## Accessibility Testing

### Automated A11y Tests

```typescript
import { test, expect } from '@playwright/test';
import { injectAxe, checkA11y } from 'axe-playwright';

test.describe('Accessibility Tests', () => {
  test('dashboard is accessible', async ({ page }) => {
    await page.goto('/legal/dashboard');
    await injectAxe(page);
    await checkA11y(page);
  });

  test('forms have proper labels', async ({ page }) => {
    await page.goto('/legal/clients/new');

    // Check that all form inputs have labels
    const inputs = await page.locator('input[type="text"], input[type="email"]').all();

    for (const input of inputs) {
      const id = await input.getAttribute('id');
      const label = page.locator(`label[for="${id}"]`);
      await expect(label).toBeVisible();
    }
  });

  test('keyboard navigation works', async ({ page }) => {
    await page.goto('/legal/dashboard');

    // Tab through interactive elements
    await page.keyboard.press('Tab');
    const firstFocused = await page.evaluate(() => document.activeElement?.tagName);
    expect(['BUTTON', 'A', 'INPUT']).toContain(firstFocused);
  });

  test('color contrast meets WCAG AA', async ({ page }) => {
    await page.goto('/legal/dashboard');
    await injectAxe(page);

    const results = await page.evaluate(() => {
      return (window as any).axe.run({
        runOnly: ['color-contrast'],
      });
    });

    expect(results.violations).toHaveLength(0);
  });
});
```

---

## Security Testing

### Security Checks

```typescript
import { test, expect } from '@playwright/test';

test.describe('Security Tests', () => {
  test('prevents XSS attacks', async ({ page }) => {
    await page.goto('/legal/clients/new');

    const xssPayload = '<script>alert("XSS")</script>';
    await page.fill('[name="firstName"]', xssPayload);
    await page.click('button:has-text("Create")');

    // Verify script doesn't execute
    const alerts = [];
    page.on('dialog', dialog => alerts.push(dialog.message()));

    await page.waitForTimeout(1000);
    expect(alerts).toHaveLength(0);
  });

  test('requires authentication for protected routes', async ({ page }) => {
    // Try to access protected page without login
    await page.goto('/legal/clients');

    // Should redirect to login
    await expect(page).toHaveURL(/\/login/);
  });

  test('session expires after timeout', async ({ page }) => {
    // Login
    await page.goto('/legal/login');
    await page.fill('[name="email"]', 'test@example.com');
    await page.fill('[name="password"]', 'password');
    await page.click('button[type="submit"]');

    // Wait for session timeout (mock)
    await page.evaluate(() => {
      localStorage.setItem('sessionExpiry', String(Date.now() - 1000));
    });

    // Try to access protected resource
    await page.goto('/legal/clients');
    await expect(page).toHaveURL(/\/login/);
  });
});
```

---

## Test Coverage Goals

### Coverage Targets

```
Overall Coverage: 80%+
├── Statements: 80%
├── Branches: 75%
├── Functions: 80%
└── Lines: 80%

Critical Paths: 100%
├── Authentication
├── Data modification
├── Payment processing
└── Trust accounting
```

### Running Coverage Reports

```bash
# Frontend coverage
npm run test:coverage

# Backend coverage
npm run test:api:coverage

# View coverage report
open coverage/index.html
```

---

## CI/CD Integration

### GitHub Actions Workflow

**.github/workflows/test.yml**

```yaml
name: Tests

on:
  push:
    branches: [main, dev]
  pull_request:
    branches: [main, dev]

jobs:
  unit-tests:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v3

      - name: Setup Node.js
        uses: actions/setup-node@v3
        with:
          node-version: '18'
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Run unit tests
        run: npm run test:unit

      - name: Upload coverage
        uses: codecov/codecov-action@v3

  integration-tests:
    runs-on: ubuntu-latest

    services:
      postgres:
        image: postgres:14
        env:
          POSTGRES_PASSWORD: postgres
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5

    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'

      - name: Install dependencies
        run: npm ci

      - name: Run integration tests
        run: npm run test:integration
        env:
          DATABASE_URL: postgresql://postgres:postgres@localhost:5432/legalflow_test

  e2e-tests:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'

      - name: Install dependencies
        run: npm ci

      - name: Install Playwright
        run: npx playwright install --with-deps

      - name: Run E2E tests
        run: npm run test:e2e

      - name: Upload test results
        if: always()
        uses: actions/upload-artifact@v3
        with:
          name: playwright-report
          path: playwright-report/
```

---

## Best Practices

### 1. Test Naming Conventions

```typescript
// ✅ Good
it('creates a new client when valid data is provided');
it('shows validation error when email is invalid');
it('disables submit button while loading');

// ❌ Bad
it('test1');
it('works');
it('client test');
```

### 2. Arrange-Act-Assert Pattern

```typescript
it('creates a matter successfully', async () => {
  // Arrange
  const clientId = 'client-123';
  const matterData = {
    name: 'Test Matter',
    clientId,
  };

  // Act
  const result = await createMatter(matterData);

  // Assert
  expect(result.success).toBe(true);
  expect(result.data.name).toBe('Test Matter');
});
```

### 3. Use Test IDs for Stable Selectors

```typescript
// Component
<button data-testid="submit-button">Submit</button>

// Test
const submitButton = screen.getByTestId('submit-button');
```

### 4. Mock External Dependencies

```typescript
vi.mock('@/services/apiClient', () => ({
  apiClient: {
    get: vi.fn(),
    post: vi.fn(),
  },
}));
```

### 5. Clean Up After Tests

```typescript
afterEach(() => {
  vi.clearAllMocks();
  cleanup();
});

afterAll(async () => {
  await cleanupDatabase();
});
```

---

## Running Tests

### Commands

```bash
# Unit tests
npm run test:unit
npm run test:unit:watch
npm run test:unit:coverage

# Integration tests
npm run test:integration

# E2E tests
npm run test:e2e
npm run test:e2e:headed  # With browser UI
npm run test:e2e:debug   # Debug mode

# All tests
npm run test:all

# Specific file
npm run test ClientsList.test.tsx

# Update snapshots
npm run test:unit -- -u
```

### Watch Mode Tips

```bash
# In watch mode, press:
# 'a' - run all tests
# 'f' - run only failed tests
# 'p' - filter by filename
# 't' - filter by test name
# 'q' - quit watch mode
```

---

## Troubleshooting

### Common Issues

#### 1. Tests Failing in CI but Passing Locally

```bash
# Likely timezone or environment difference
# Solution: Mock dates and use UTC
vi.setSystemTime(new Date('2024-01-01T00:00:00Z'));
```

#### 2. Flaky E2E Tests

```typescript
// Use waitFor instead of fixed timeouts
await waitFor(() => {
  expect(screen.getByText('Loaded')).toBeInTheDocument();
}, { timeout: 5000 });
```

#### 3. Memory Leaks in Tests

```typescript
// Clear timers and subscriptions
afterEach(() => {
  vi.clearAllTimers();
  cleanupSubscriptions();
});
```

---

## Next Steps

1. **Implement Missing Tests**
   - Add E2E tests for critical workflows
   - Increase integration test coverage
   - Add performance benchmarks

2. **Set Up CI/CD Pipeline**
   - Configure GitHub Actions
   - Set up test reporting
   - Enable coverage tracking

3. **Establish Testing Culture**
   - Require tests for all new features
   - Run tests before each commit (pre-commit hook)
   - Review test coverage in PRs

4. **Monitor Test Health**
   - Track flaky tests
   - Maintain test execution time <5min
   - Keep coverage above 80%

---

**Version**: 2.0.0
**Last Updated**: 2026-01-04
**Maintained By**: LegalFlow Development Team
