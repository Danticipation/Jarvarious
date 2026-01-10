# LegalFlow Developer Utilities Guide
**Date:** January 9, 2026
**Version:** 1.0.0

---

## Overview

This guide documents the developer utilities and tools created to enhance code quality, type safety, performance monitoring, and user experience in the LegalFlow application.

---

## Table of Contents

1. [Error Handling Utilities](#error-handling-utilities)
2. [Keyboard Shortcuts System](#keyboard-shortcuts-system)
3. [Performance Monitoring](#performance-monitoring)
4. [React Performance Hooks](#react-performance-hooks)
5. [Best Practices](#best-practices)
6. [Examples](#examples)

---

## Error Handling Utilities

### Location
`client/src/lib/errorUtils.ts`

### Purpose
Replace unsafe `catch (err: any)` patterns with type-safe error handling using TypeScript's `unknown` type and proper type narrowing.

### Key Functions

#### `getErrorMessage(error: unknown): string`
Safely extract error message from any error type.

```tsx
try {
  await apiCall();
} catch (error) {
  const message = getErrorMessage(error);
  toast.error(message);
}
```

#### `structureError(error: unknown): StructuredError`
Convert unknown errors into structured format for logging and reporting.

```tsx
try {
  await dangerousOperation();
} catch (error) {
  const structured = structureError(error);
  errorTracking.captureException(structured);

  // structured has: message, stack, name, code, originalError
}
```

#### `handle<T>(promise: Promise<T>): Promise<[Error | null, T | null]>`
Go-style error handling for cleaner async code.

```tsx
const [error, data] = await handle(apiClient.get('/api/legal/clients'));

if (error) {
  toast.error(error.message);
  return;
}

// data is safely typed here
setClients(data);
```

#### `retryWithBackoff<T>(fn, options): Promise<T>`
Retry failed operations with exponential backoff.

```tsx
const data = await retryWithBackoff(
  () => apiClient.get('/api/legal/dashboard'),
  {
    maxRetries: 3,
    initialDelay: 1000,
    shouldRetry: (error) => isNetworkError(error),
  }
);
```

#### Type Guards

```tsx
isError(value): value is Error
isNetworkError(error): boolean
isHttpError(error, statusCode?): boolean
isAbortError(error): boolean
isErrorWithCode(error, code): boolean
```

### Migration Example

**Before:**
```tsx
try {
  const response = await apiClient.get('/api/legal/clients');
  setClients(response.data);
} catch (err: any) {
  console.error(err);
  setError(err.message || 'Failed to load');
}
```

**After:**
```tsx
import { getErrorMessage, handle } from '@/lib/errorUtils';

// Option 1: Traditional try-catch with type safety
try {
  const response = await apiClient.get('/api/legal/clients');
  setClients(response.data);
} catch (error) {  // No 'any' type!
  console.error(error);
  setError(getErrorMessage(error));
}

// Option 2: Go-style error handling
const [error, response] = await handle(
  apiClient.get('/api/legal/clients')
);

if (error) {
  setError(getErrorMessage(error));
  return;
}

setClients(response.data);
```

---

## Keyboard Shortcuts System

### Location
`client/src/hooks/useKeyboardShortcuts.ts`

### Purpose
Provide global keyboard shortcuts for power users, improving accessibility and productivity.

### Key Features
- Cross-platform support (Mac/Windows)
- Automatic input element detection (disables shortcuts when typing)
- Modifier key support (Cmd, Ctrl, Alt, Shift)
- Customizable behavior (preventDefault, stopPropagation)
- Human-readable shortcut formatting

### Basic Usage

```tsx
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';

function ClientsList() {
  const navigate = useNavigate();
  const [showNewClientModal, setShowNewClientModal] = useState(false);
  const searchRef = useRef<HTMLInputElement>(null);

  useKeyboardShortcuts({
    // Create new client (Cmd+N or Ctrl+N)
    'cmd+n': () => setShowNewClientModal(true),

    // Focus search (/)
    '/': () => searchRef.current?.focus(),

    // Navigate to dashboard (g d)
    'g d': () => navigate('/legal'),

    // Refresh data (Cmd+R or Ctrl+R)
    'cmd+r': {
      handler: (e) => {
        fetchClients();
      },
      description: 'Refresh client list',
      preventDefault: true,
    },
  });

  return (
    // ... component JSX
  );
}
```

### Advanced Options

```tsx
useKeyboardShortcuts(
  {
    'cmd+k': () => openCommandPalette(),
    'escape': () => closeModal(),
  },
  {
    enabled: true,  // Can be toggled
    disableInInputs: true,  // Don't trigger when user is typing
    shouldDisable: () => isModalOpen,  // Custom disable logic
  }
);
```

### Utility Functions

```tsx
import {
  formatShortcut,
  getModifierKeyName
} from '@/hooks/useKeyboardShortcuts';

// Format shortcut for display
formatShortcut('cmd+k');  // "⌘ K" on Mac, "Ctrl + K" on Windows

// Get platform modifier
const modifier = getModifierKeyName();  // 'cmd' on Mac, 'ctrl' on Windows
```

### Common Shortcuts Pattern

```tsx
// Global shortcuts in LegalLayout.tsx
useKeyboardShortcuts({
  'g d': () => navigate('/legal'),  // Go to Dashboard
  'g c': () => navigate('/legal/clients'),  // Go to Clients
  'g m': () => navigate('/legal/matters'),  // Go to Matters
  'g t': () => navigate('/legal/billing'),  // Go to Time & Billing
  'cmd+k': () => setShowCommandPalette(true),  // Command palette
  'cmd+/': () => setShowKeyboardHelp(true),  // Show keyboard help
});

// Page-specific shortcuts
useKeyboardShortcuts({
  'cmd+n': () => createNew(),  // New item
  '/': () => focusSearch(),  // Focus search
  'cmd+f': () => focusSearch(),  // Focus search (alt)
  'escape': () => clearFilters(),  // Clear filters
});
```

---

## Performance Monitoring

### Location
`client/src/lib/performanceMonitoring.ts`

### Purpose
Track and monitor application performance for identifying bottlenecks and slow operations.

### Key Features
- Component render time tracking
- API call duration monitoring
- Page load metrics
- Web Vitals integration
- Automatic threshold warnings
- Performance summaries

### Basic Usage

```tsx
import { performanceMonitor } from '@/lib/performanceMonitoring';

// Measure synchronous operation
const result = performanceMonitor.measureSync(
  'process-clients',
  () => clients.filter(c => c.status === 'active')
);

// Measure async operation
const data = await performanceMonitor.measureAsync(
  'fetch-dashboard-stats',
  () => apiClient.get('/api/legal/dashboard')
);

// Manual measurement
const end = performanceMonitor.measure('complex-calculation');
// ... do complex work ...
const duration = end();  // Returns duration in ms

// Get performance summary
performanceMonitor.logSummary();
```

### Configuration

```tsx
// Enable/disable monitoring
performanceMonitor.setEnabled(true);

// Set custom thresholds
performanceMonitor.setThresholds({
  slowRender: 50,    // Warn if render > 50ms
  slowApiCall: 1000, // Warn if API call > 1s
  slowPageLoad: 2000, // Warn if page load > 2s
});
```

### Getting Metrics

```tsx
// Get all metrics
const metrics = performanceMonitor.getMetrics();

// Get specific metrics
const renderMetrics = performanceMonitor.getMetricsByName(/render/);

// Get average duration
const avgRenderTime = performanceMonitor.getAverageDuration('ClientsList - Render');

// Get summary
const summary = performanceMonitor.getSummary();
console.log('Slow Renders:', summary.slowRenders);
console.log('Average Render Time:', summary.averageRenderTime);

// Get Web Vitals
const vitals = performanceMonitor.getWebVitals();
console.log('First Contentful Paint:', vitals.fcp);
console.log('Time to First Byte:', vitals.ttfb);
```

### Export Metrics

```tsx
// Export as JSON for analysis
const json = performanceMonitor.exportMetrics();
console.log(json);

// Or save to file
const blob = new Blob([json], { type: 'application/json' });
const url = URL.createObjectURL(blob);
// Download or send to analytics service
```

---

## React Performance Hooks

### Location
`client/src/hooks/usePerformanceMonitor.ts`

### Purpose
React-specific hooks for monitoring component performance and detecting optimization opportunities.

### usePerformanceMonitor

Track component render times automatically.

```tsx
import { usePerformanceMonitor } from '@/hooks/usePerformanceMonitor';

function ClientsList() {
  // Track initial render only
  usePerformanceMonitor('ClientsList');

  // Track all re-renders
  usePerformanceMonitor('ClientsList', {
    trackRerenders: true,
    logToConsole: true,
    metadata: { pageSize: clients.length },
  });

  return (
    // ... component JSX
  );
}
```

### useApiMonitor

Track API call performance in components.

```tsx
import { useApiMonitor } from '@/hooks/usePerformanceMonitor';

function Dashboard() {
  const { measure } = useApiMonitor();

  const fetchStats = async () => {
    const data = await measure(
      'fetch-dashboard-stats',
      () => apiClient.get('/api/legal/dashboard'),
      { timestamp: Date.now() }
    );

    setStats(data);
  };

  useEffect(() => {
    fetchStats();
  }, []);

  return (
    // ... component JSX
  );
}
```

### useRenderOptimizationCheck

Detect unnecessary re-renders and identify optimization opportunities.

```tsx
import { useRenderOptimizationCheck } from '@/hooks/usePerformanceMonitor';

function ClientCard({ client, onEdit, onDelete }) {
  // Warn about re-renders when props haven't changed
  useRenderOptimizationCheck('ClientCard', { client, onEdit, onDelete });

  return (
    // ... component JSX
  );
}
```

This will log warnings like:
```
[Performance Warning] ClientCard re-rendered with no prop changes (render #3)
```

Or:
```
[Performance] ClientCard re-rendered due to: onEdit, onDelete
```

**Fix:** Memoize the callbacks:
```tsx
const handleEdit = useCallback(() => editClient(client), [client]);
const handleDelete = useCallback(() => deleteClient(client.id), [client.id]);
```

### useLifecycleMonitor

Track component mount/unmount lifecycle.

```tsx
import { useLifecycleMonitor } from '@/hooks/usePerformanceMonitor';

function ExpensiveModal() {
  useLifecycleMonitor('ExpensiveModal', true);

  // Logs:
  // [Lifecycle] ExpensiveModal mounted
  // [Lifecycle] ExpensiveModal unmounted (lifespan: 5423ms)

  return (
    // ... modal JSX
  );
}
```

### usePerformanceMetrics

Access performance data within components.

```tsx
import { usePerformanceMetrics } from '@/hooks/usePerformanceMonitor';

function PerformanceDashboard() {
  const { getMetrics, getSummary, logSummary } = usePerformanceMetrics();

  return (
    <div>
      <button onClick={logSummary}>
        Log Performance Summary
      </button>

      <pre>
        {JSON.stringify(getSummary(), null, 2)}
      </pre>
    </div>
  );
}
```

---

## Best Practices

### 1. Error Handling

**DO:**
```tsx
✅ catch (error) {
  const message = getErrorMessage(error);
}

✅ const [error, data] = await handle(apiCall());

✅ try { ... } catch (error: unknown) { ... }
```

**DON'T:**
```tsx
❌ catch (err: any) { ... }

❌ catch (error) { error.message }  // error might not have message

❌ catch (e) { throw e }  // Without type narrowing
```

### 2. Keyboard Shortcuts

**DO:**
```tsx
✅ Use platform-agnostic shortcuts: 'cmd+k' (works as Ctrl+K on Windows)

✅ Disable in input fields (default behavior)

✅ Provide visual indication of shortcuts in UI

✅ Document shortcuts in help modal
```

**DON'T:**
```tsx
❌ Hard-code platform-specific shortcuts

❌ Trigger shortcuts when user is typing

❌ Use ambiguous single-key shortcuts like 'a', 'b' (use '/' or 'g' pattern)
```

### 3. Performance Monitoring

**DO:**
```tsx
✅ Monitor critical render paths

✅ Track expensive computations

✅ Measure API calls with metadata

✅ Review metrics regularly in development
```

**DON'T:**
```tsx
❌ Monitor every single component (adds overhead)

❌ Enable detailed logging in production

❌ Ignore performance warnings

❌ Forget to set appropriate thresholds
```

### 4. Performance Optimization

**DO:**
```tsx
✅ Use React.memo for pure components

✅ Memoize callbacks with useCallback

✅ Memoize expensive computations with useMemo

✅ Monitor with useRenderOptimizationCheck

✅ Use code splitting for large routes
```

**DON'T:**
```tsx
❌ Memo everything blindly

❌ Create new functions in render

❌ Create new objects/arrays as props

❌ Ignore re-render warnings
```

---

## Examples

### Example 1: Complete Page with All Utilities

```tsx
import React, { useState, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { usePerformanceMonitor, useApiMonitor } from '@/hooks/usePerformanceMonitor';
import { handle, getErrorMessage } from '@/lib/errorUtils';
import { apiClient } from '@/services/apiClient';
import { toast } from '@/components/legal/ui/LegalToast';

export function ClientsList() {
  const navigate = useNavigate();
  const { measure } = useApiMonitor();

  // Performance monitoring
  usePerformanceMonitor('ClientsList', {
    trackRerenders: true,
    logToConsole: false,
  });

  // State
  const [clients, setClients] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);

  // Fetch clients with performance tracking and error handling
  const fetchClients = useCallback(async () => {
    setLoading(true);

    const [error, response] = await handle(
      measure(
        'fetch-clients',
        () => apiClient.get('/api/legal/clients'),
        { searchQuery }
      )
    );

    setLoading(false);

    if (error) {
      toast.error(getErrorMessage(error));
      return;
    }

    setClients(response.data);
  }, [measure, searchQuery]);

  // Filtered clients with memoization
  const filteredClients = useMemo(() => {
    return clients.filter(client =>
      client.name.toLowerCase().includes(searchQuery.toLowerCase())
    );
  }, [clients, searchQuery]);

  // Keyboard shortcuts
  useKeyboardShortcuts({
    '/': () => document.getElementById('search')?.focus(),
    'cmd+n': () => navigate('/legal/clients/new'),
    'cmd+r': () => fetchClients(),
    'g d': () => navigate('/legal'),
  });

  return (
    <div>
      <input
        id="search"
        value={searchQuery}
        onChange={(e) => setSearchQuery(e.target.value)}
        placeholder="Search clients (press / to focus)"
      />

      {loading ? (
        <div>Loading...</div>
      ) : (
        filteredClients.map(client => (
          <ClientCard key={client.id} client={client} />
        ))
      )}
    </div>
  );
}
```

### Example 2: Error Handling with Retry

```tsx
import { retryWithBackoff, isNetworkError, getErrorMessage } from '@/lib/errorUtils';
import { toast } from '@/components/legal/ui/LegalToast';

async function syncDataToServer(data) {
  try {
    await retryWithBackoff(
      () => apiClient.post('/api/legal/sync', data),
      {
        maxRetries: 3,
        initialDelay: 1000,
        maxDelay: 5000,
        shouldRetry: (error) => isNetworkError(error),
      }
    );

    toast.success('Data synced successfully');
  } catch (error) {
    const message = getErrorMessage(error);

    if (isNetworkError(error)) {
      toast.error('Network error. Please check your connection.');
    } else {
      toast.error(`Failed to sync: ${message}`);
    }
  }
}
```

### Example 3: Keyboard Shortcuts Help Modal

```tsx
import { formatShortcut } from '@/hooks/useKeyboardShortcuts';

const SHORTCUTS = [
  { key: 'cmd+n', description: 'Create new client' },
  { key: '/', description: 'Focus search' },
  { key: 'g d', description: 'Go to dashboard' },
  { key: 'g c', description: 'Go to clients' },
  { key: 'cmd+k', description: 'Open command palette' },
];

function KeyboardShortcutsHelp() {
  return (
    <table>
      <thead>
        <tr>
          <th>Shortcut</th>
          <th>Action</th>
        </tr>
      </thead>
      <tbody>
        {SHORTCUTS.map(({ key, description }) => (
          <tr key={key}>
            <td>
              <kbd>{formatShortcut(key)}</kbd>
            </td>
            <td>{description}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
```

---

## Integration Checklist

### For Existing Pages

- [ ] Replace `catch (err: any)` with `catch (error)`
- [ ] Use `getErrorMessage(error)` or `handle()` pattern
- [ ] Add keyboard shortcuts for common actions
- [ ] Add performance monitoring for data fetching
- [ ] Check for unnecessary re-renders with `useRenderOptimizationCheck`

### For New Pages

- [ ] Use error handling utilities from the start
- [ ] Plan keyboard shortcuts before implementation
- [ ] Add performance monitoring hooks
- [ ] Follow memoization best practices
- [ ] Document shortcuts in help modal

---

## Performance Metrics Reference

### Web Vitals

| Metric | Good | Needs Improvement | Poor |
|--------|------|-------------------|------|
| FCP (First Contentful Paint) | ≤ 1.8s | 1.8s - 3s | > 3s |
| LCP (Largest Contentful Paint) | ≤ 2.5s | 2.5s - 4s | > 4s |
| FID (First Input Delay) | ≤ 100ms | 100ms - 300ms | > 300ms |
| CLS (Cumulative Layout Shift) | ≤ 0.1 | 0.1 - 0.25 | > 0.25 |
| TTFB (Time to First Byte) | ≤ 800ms | 800ms - 1800ms | > 1800ms |

### Component Performance

| Operation | Good | Acceptable | Needs Optimization |
|-----------|------|------------|-------------------|
| Component Render | < 16ms | 16ms - 100ms | > 100ms |
| API Call | < 500ms | 500ms - 2000ms | > 2000ms |
| User Interaction Response | < 100ms | 100ms - 300ms | > 300ms |

---

## Troubleshooting

### TypeScript Errors with Error Handling

**Problem:** `Property 'message' does not exist on type 'unknown'`

**Solution:** Use error utility functions:
```tsx
import { getErrorMessage } from '@/lib/errorUtils';

catch (error) {
  const message = getErrorMessage(error);  // ✅ Type-safe
}
```

### Keyboard Shortcuts Not Working

**Problem:** Shortcuts trigger even when typing in inputs

**Solution:** Ensure `disableInInputs` is enabled (it's default):
```tsx
useKeyboardShortcuts(shortcuts, { disableInInputs: true });
```

### Performance Monitoring Overhead

**Problem:** Too much logging slowing down development

**Solution:** Disable monitoring or adjust thresholds:
```tsx
performanceMonitor.setEnabled(false);
// OR
performanceMonitor.setThresholds({ slowRender: 200 });
```

---

## Future Enhancements

### Planned Features
- [ ] Command palette component (Cmd+K)
- [ ] Performance monitoring dashboard page
- [ ] Error tracking integration with Sentry
- [ ] Keyboard shortcuts customization UI
- [ ] Real-time performance alerts
- [ ] Performance budget enforcement
- [ ] Bundle size monitoring

---

## Resources

### Documentation
- [TypeScript Unknown Type](https://www.typescriptlang.org/docs/handbook/2/functions.html#unknown)
- [Web Vitals](https://web.dev/vitals/)
- [React Performance](https://react.dev/learn/render-and-commit)

### Tools
- Chrome DevTools Performance Panel
- React DevTools Profiler
- Lighthouse CI

---

**Created:** January 9, 2026
**Last Updated:** January 9, 2026
**Maintainer:** Development Team
