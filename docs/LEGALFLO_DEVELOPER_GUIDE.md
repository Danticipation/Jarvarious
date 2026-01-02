# LegalFlo Developer Guide

**Version:** 2.0.0
**Last Updated:** January 1, 2026
**Architecture:** Enterprise React + TypeScript

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [Project Structure](#project-structure)
3. [Design System](#design-system)
4. [API Client](#api-client)
5. [Component Patterns](#component-patterns)
6. [State Management](#state-management)
7. [Performance Optimization](#performance-optimization)
8. [Testing Strategy](#testing-strategy)
9. [Common Tasks](#common-tasks)
10. [Troubleshooting](#troubleshooting)

---

## Architecture Overview

LegalFlo uses a **modular, enterprise-grade architecture** with the following core principles:

### Key Technologies
- **React 18** - UI framework with concurrent rendering
- **TypeScript 5.8** - Type-safe development
- **Vite 7** - Build tool and dev server
- **React Router 6** - Client-side routing
- **Custom API Client** - Enterprise HTTP client with caching

### Architecture Layers

```
┌─────────────────────────────────────┐
│         Presentation Layer          │
│  (React Components, Legal Modules)  │
├─────────────────────────────────────┤
│          Business Logic             │
│   (Hooks, Context, State Mgmt)      │
├─────────────────────────────────────┤
│         API Client Layer            │
│  (apiClient, Cache, Interceptors)   │
├─────────────────────────────────────┤
│         Backend Services            │
│      (Express REST API)             │
└─────────────────────────────────────┘
```

### Core Principles

1. **Single Responsibility** - Each component has one job
2. **DRY (Don't Repeat Yourself)** - Reusable components and utilities
3. **Type Safety** - Full TypeScript coverage
4. **Performance First** - Memoization, caching, code splitting
5. **Accessibility** - WCAG AA compliance target
6. **Mobile First** - Responsive design from the ground up

---

## Project Structure

```
client/src/
├── components/
│   ├── legal/           # Legal module components
│   │   ├── ui/          # Base UI components (Button, Input, etc.)
│   │   └── widgets/     # Complex widgets (Charts, Modals, etc.)
│   ├── nav/             # Navigation components
│   └── ui/              # Shared UI components
├── contexts/            # React Context providers
│   ├── AuthContext.tsx
│   ├── LegalSettingsContext.tsx
│   └── ThemeContext.tsx
├── pages/
│   └── Legal/           # Legal module pages
│       ├── Dashboard/
│       ├── Matters/
│       ├── Clients/
│       ├── Documents/
│       ├── Calendar/
│       ├── Billing/
│       ├── Trust/
│       ├── Reports/
│       └── Settings/
├── services/
│   ├── apiClient.ts     # Enterprise API client ⭐
│   └── legalApi.ts      # Legacy API (deprecated)
├── styles/
│   ├── legalflow-theme.css    # Theme tokens ⭐
│   └── legal.css              # Component styles
├── lib/
│   ├── legalTheme.ts          # Theme utilities
│   └── utils.ts               # Utility functions
└── utils/
    └── exportUtils.ts         # CSV/PDF export
```

---

## Design System

### Theme Architecture

LegalFlo uses a **CSS Custom Property-based theme system** with semantic tokens:

**File:** `client/src/styles/legalflow-theme.css`

```css
:root {
  /* Base colors */
  --lf-primary: #1a73e8;
  --lf-accent: #d4af37;

  /* Semantic tokens */
  --legal-primary: var(--lf-primary);
  --legal-accent: var(--lf-accent);
  --legal-text-primary: var(--lf-text-primary);
  --legal-surface: var(--lf-surface);
}
```

### Theme Modes

**Light Mode** (default):
```css
:root {
  --lf-surface: #ffffff;
  --lf-text-primary: #1a1a1a;
}
```

**Dark Mode**:
```css
:root[data-theme="dark"] {
  --lf-surface: #1a1a1a;
  --lf-text-primary: #ffffff;
}
```

### Using Theme Tokens

```tsx
// ✅ Good - Use semantic tokens
<div className="bg-[var(--legal-surface)] text-[var(--legal-text-primary)]">

// ❌ Bad - Hardcoded colors
<div className="bg-white text-black">
```

### Component Variants

All Legal components support consistent variants:

```tsx
<LegalButton variant="primary" />    // Blue primary button
<LegalButton variant="secondary" />  // Gray secondary button
<LegalButton variant="ghost" />      // Transparent ghost button
<LegalButton variant="danger" />     // Red danger button
```

---

## API Client

### Enterprise API Client

**File:** `client/src/services/apiClient.ts`

The `apiClient` is a wrapper around `fetch` with enterprise features:

```typescript
import { apiClient } from '@/services/apiClient';

// GET request with caching
const response = await apiClient.get<User[]>('/api/users', {
  params: { role: 'attorney' },
  cache: { enabled: true, ttl: 30000 }, // 30s cache
});

if (response.success && response.data) {
  setUsers(response.data);
}
```

### Features

1. **Automatic Caching** - 30s TTL by default
2. **Request/Response Interceptors** - Add auth headers automatically
3. **Type Safety** - Generic type support
4. **Error Handling** - Consistent error format
5. **Rate Limiting** - Built-in throttling
6. **Retry Logic** - Auto-retry on network errors

### API Client Methods

```typescript
// GET request
apiClient.get<T>(endpoint, options)

// POST request
apiClient.post<T>(endpoint, data, options)

// PUT request
apiClient.put<T>(endpoint, data, options)

// DELETE request
apiClient.delete<T>(endpoint, options)

// PATCH request
apiClient.patch<T>(endpoint, data, options)
```

### Response Format

```typescript
type ApiResponse<T> = {
  success: boolean;
  data?: T;
  error?: {
    message: string;
    code?: string;
  };
}
```

### Cache Configuration

```typescript
// Enable cache with custom TTL
cache: {
  enabled: true,
  ttl: 60000  // 60 seconds
}

// Disable cache
cache: { enabled: false }

// Default (30s cache)
cache: { enabled: true, ttl: 30000 }
```

---

## Component Patterns

### Standard Module Pattern

All Legal modules follow this consistent pattern:

```typescript
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { apiClient } from '@/services/apiClient';
import { toast } from '@/components/legal/ui/LegalToast';
import { LegalErrorState } from '@/components/legal/ui/LegalErrorState';
import { LegalSkeleton } from '@/components/legal/ui/LegalSkeleton';

export const ModulePage: React.FC = () => {
  // State
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<DataType[]>([]);

  // Data fetching with useCallback
  const fetchData = useCallback(async (showLoading = true) => {
    try {
      if (showLoading) setLoading(true);
      else setRefreshing(true);

      setError(null);

      const response = await apiClient.get<DataType[]>('/api/endpoint', {
        cache: { enabled: true, ttl: 30000 },
      });

      if (response.success && response.data) {
        setData(response.data);
      } else {
        throw new Error(response.error?.message || 'Failed to load data');
      }
    } catch (err: any) {
      console.error('Error:', err);
      setError(err.message);

      if (!showLoading) {
        toast.error('Failed to refresh data');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  // Refresh handler
  const handleRefresh = useCallback(() => {
    fetchData(false);
  }, [fetchData]);

  // Load data on mount
  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Computed values with useMemo
  const filteredData = useMemo(() => {
    return data.filter(/* filtering logic */);
  }, [data]);

  // Error boundary
  if (error) {
    return (
      <LegalErrorState
        title="Failed to load data"
        message={error}
        onRetry={() => fetchData()}
      />
    );
  }

  // Loading state
  if (loading) {
    return <LegalSkeleton height={400} />;
  }

  // Render
  return (
    <div>
      {/* Content */}
    </div>
  );
};
```

### Event Handler Pattern

All event handlers use `useCallback` for stable references:

```typescript
const handleCreate = useCallback(async (formData: FormData) => {
  try {
    const response = await apiClient.post('/api/endpoint', formData);

    if (response.success && response.data) {
      setData(prev => [response.data!, ...prev]);
      toast.success('Created successfully');
    }
  } catch (err: any) {
    toast.error(err.message);
  }
}, []);

const handleUpdate = useCallback(async (id: string, updates: Partial<DataType>) => {
  try {
    const response = await apiClient.put(`/api/endpoint/${id}`, updates);

    if (response.success && response.data) {
      setData(prev => prev.map(item =>
        item.id === id ? response.data! : item
      ));
      toast.success('Updated successfully');
    }
  } catch (err: any) {
    toast.error(err.message);
  }
}, []);

const handleDelete = useCallback(async (id: string) => {
  if (!confirm('Are you sure?')) return;

  try {
    const response = await apiClient.delete(`/api/endpoint/${id}`);

    if (response.success) {
      setData(prev => prev.filter(item => item.id !== id));
      toast.success('Deleted successfully');
    }
  } catch (err: any) {
    toast.error(err.message);
  }
}, []);
```

---

## State Management

### Local State (useState)

For component-specific state:

```typescript
const [showModal, setShowModal] = useState(false);
const [selectedItem, setSelectedItem] = useState<Item | null>(null);
```

### Context API

For app-wide state:

```typescript
// LegalSettingsContext
const { theme, dataMode, setTheme, setDataMode } = useLegalSettings();

// AuthContext
const { user, login, logout, isAuthenticated } = useAuth();
```

### Derived State (useMemo)

For computed values:

```typescript
const filteredItems = useMemo(() => {
  return items.filter(item => item.status === 'active');
}, [items]);

const totalAmount = useMemo(() => {
  return items.reduce((sum, item) => sum + item.amount, 0);
}, [items]);
```

---

## Performance Optimization

### 1. useCallback for Event Handlers

```typescript
// ✅ Good - Stable reference
const handleClick = useCallback(() => {
  console.log('clicked');
}, []);

// ❌ Bad - New function every render
const handleClick = () => {
  console.log('clicked');
};
```

### 2. useMemo for Expensive Computations

```typescript
// ✅ Good - Memoized computation
const sortedData = useMemo(() => {
  return data.sort((a, b) => a.name.localeCompare(b.name));
}, [data]);

// ❌ Bad - Re-sorts every render
const sortedData = data.sort((a, b) => a.name.localeCompare(b.name));
```

### 3. API Caching

```typescript
// ✅ Good - 30s cache
const response = await apiClient.get('/api/data', {
  cache: { enabled: true, ttl: 30000 }
});

// ❌ Bad - No cache, hits server every time
const response = await fetch('/api/data');
```

### 4. Code Splitting

```typescript
// ✅ Good - Lazy load heavy components
const ReportBuilderModal = React.lazy(() =>
  import('@/components/legal/widgets/ReportBuilderModal')
);

// Use with Suspense
<Suspense fallback={<LegalSkeleton />}>
  <ReportBuilderModal />
</Suspense>
```

---

## Testing Strategy

### Unit Tests

**File:** `*.test.tsx` or `*.spec.tsx`

```typescript
import { render, screen, fireEvent } from '@testing-library/react';
import { LegalButton } from './LegalButton';

describe('LegalButton', () => {
  it('renders with text', () => {
    render(<LegalButton>Click me</LegalButton>);
    expect(screen.getByText('Click me')).toBeInTheDocument();
  });

  it('calls onClick handler', () => {
    const handleClick = jest.fn();
    render(<LegalButton onClick={handleClick}>Click</LegalButton>);

    fireEvent.click(screen.getByText('Click'));
    expect(handleClick).toHaveBeenCalledTimes(1);
  });
});
```

### Integration Tests

```typescript
describe('MattersPage Integration', () => {
  it('fetches and displays matters', async () => {
    const mockMatters = [
      { id: '1', title: 'Matter 1', status: 'active' }
    ];

    jest.spyOn(apiClient, 'get').mockResolvedValue({
      success: true,
      data: mockMatters
    });

    render(<MattersPage />);

    // Wait for data to load
    await waitFor(() => {
      expect(screen.getByText('Matter 1')).toBeInTheDocument();
    });
  });
});
```

### Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm test -- --watch

# Run tests with coverage
npm test -- --coverage
```

---

## Common Tasks

### Adding a New Module Page

1. **Create the page component:**

```bash
mkdir client/src/pages/Legal/MyModule
touch client/src/pages/Legal/MyModule/MyModulePage.tsx
```

2. **Use the standard pattern:**

```typescript
// Copy the pattern from any existing module
// Follow the same structure: state, fetchData, handlers, render
```

3. **Add route:**

```typescript
// In your router config
<Route path="/legal/my-module" element={<MyModulePage />} />
```

4. **Add navigation item:**

```typescript
// In navigation config
{
  path: '/legal/my-module',
  label: 'My Module',
  icon: <Icon />,
}
```

### Creating a New UI Component

1. **Create component file:**

```bash
touch client/src/components/legal/ui/LegalMyComponent.tsx
```

2. **Follow component pattern:**

```typescript
import React from 'react';
import { cn } from '@/lib/utils';

interface LegalMyComponentProps {
  variant?: 'primary' | 'secondary';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  children: React.ReactNode;
}

export const LegalMyComponent: React.FC<LegalMyComponentProps> = ({
  variant = 'primary',
  size = 'md',
  className,
  children,
}) => {
  return (
    <div className={cn(
      'legal-my-component',
      `legal-my-component-${variant}`,
      `legal-my-component-${size}`,
      className
    )}>
      {children}
    </div>
  );
};
```

3. **Add styles:**

```css
/* client/src/styles/legal.css */
.legal-my-component {
  /* base styles */
}

.legal-my-component-primary {
  background: var(--legal-primary);
  color: white;
}
```

### Adding a New API Endpoint

1. **Define TypeScript interface:**

```typescript
interface MyData {
  id: string;
  name: string;
  createdAt: string;
}
```

2. **Create API call:**

```typescript
const fetchMyData = useCallback(async () => {
  const response = await apiClient.get<MyData[]>('/api/my-endpoint', {
    cache: { enabled: true, ttl: 30000 }
  });

  if (response.success && response.data) {
    setMyData(response.data);
  }
}, []);
```

### Exporting Data (CSV/PDF)

```typescript
import { exportToCSV, exportToPDF, type ExportColumn } from '@/utils/exportUtils';

const handleExport = async (format: 'csv' | 'pdf') => {
  const columns: ExportColumn<MyData>[] = [
    { header: 'ID', key: 'id' },
    { header: 'Name', key: 'name' },
    { header: 'Created', key: 'createdAt', format: formatDateForExport },
  ];

  if (format === 'csv') {
    exportToCSV({ filename: 'export.csv', data: myData, columns });
  } else {
    await exportToPDF({
      filename: 'export.pdf',
      title: 'My Export',
      subtitle: 'Data Report',
      data: myData,
      columns,
    });
  }
};
```

---

## Troubleshooting

### Build Errors

**Problem:** `Expected ")" but found ":"` in generic arrow function

```typescript
// ❌ Error
const myFunc = async <T>(data: T) => {}

// ✅ Fix - Add trailing comma
const myFunc = async <T,>(data: T) => {}
```

**Problem:** Missing CSS import

```bash
# Check if file exists
ls client/src/styles/myfile.css

# If not, remove the import or create the file
```

### Runtime Errors

**Problem:** `Cannot read property 'data' of undefined`

```typescript
// ✅ Always check response.success
if (response.success && response.data) {
  setData(response.data);
}
```

**Problem:** Infinite re-render loop

```typescript
// ❌ Missing dependency
useEffect(() => {
  fetchData();
}, []); // fetchData not in deps!

// ✅ Include all dependencies
useEffect(() => {
  fetchData();
}, [fetchData]);
```

### TypeScript Errors

**Problem:** `Type 'X' is not assignable to type 'Y'`

```typescript
// Check your interface definitions
// Ensure API response matches expected type
```

**Problem:** `Object is possibly 'null'`

```typescript
// ✅ Add null check
if (data) {
  console.log(data.name);
}

// ✅ Or use optional chaining
console.log(data?.name);
```

---

## Best Practices

### ✅ DO

- Use TypeScript for all new code
- Follow the established patterns
- Use `useCallback` for event handlers
- Use `useMemo` for computed values
- Use `apiClient` for all API calls
- Add proper error handling
- Write meaningful commit messages
- Test your changes
- Keep components under 500 lines

### ❌ DON'T

- Use `any` type unless absolutely necessary
- Hardcode colors (use theme tokens)
- Skip error handling
- Create new patterns (follow existing)
- Commit commented-out code
- Push to main directly
- Ignore TypeScript errors
- Use legacy `legalApi` (use `apiClient`)

---

## Resources

### Documentation
- [React Docs](https://react.dev)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
- [Vite Guide](https://vitejs.dev/guide/)

### Internal Docs
- `LEGALFLO_QA_REPORT.md` - QA and acceptance testing
- `ARCHITECTURE.md` - System architecture (if exists)
- Component Storybook (coming soon)

### Getting Help
1. Check this guide first
2. Search existing code for examples
3. Check git history for context
4. Ask the team

---

**Last Updated:** January 1, 2026
**Maintainer:** Development Team
**Version:** 2.0.0
