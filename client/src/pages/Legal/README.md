# LegalFlo Modules

**Version:** 2.0.0
**Architecture:** Enterprise React + TypeScript

This directory contains all Legal practice management modules for the LegalFlo application.

---

## Module Overview

### 📊 Dashboard (`Dashboard/`)
**Purpose:** Real-time practice metrics and insights

**Features:**
- Key performance indicators (KPIs)
- Revenue and billing metrics
- Upcoming deadlines and calendar events
- Recent activity feed
- Practice area distribution
- Quick actions panel

**Key Files:**
- `DashboardPage.tsx` - Main dashboard component
- Analytics widgets and metric cards

---

### 📁 Matters (`Matters/`)
**Purpose:** Case and matter management system

**Features:**
- Full CRUD operations for matters
- Matter status workflow (Open → Active → Closed)
- Advanced filtering and search
- Client associations
- Document attachments
- AI-powered matter insights
- Time entry integration

**Key Files:**
- `MattersPage.tsx` - Matter list and management
- Matter detail views and forms
- Status management components

---

### 👥 Clients (`Clients/`)
**Purpose:** Client relationship management

**Features:**
- Client contact information management
- Matter associations and history
- Communication tracking
- Client portal access
- Billing preferences
- Conflict checking

**Key Files:**
- `ClientsPage.tsx` - Client directory
- Client detail views
- Contact management forms

---

### 📄 Documents (`Documents/`)
**Purpose:** Document management with AI analysis

**Features:**
- Secure document upload/download
- AI-powered document analysis
- Full-text search
- Document categorization
- Version control
- Access permissions
- OCR and metadata extraction

**Key Files:**
- `DocumentsList.tsx` - Document library
- Upload and preview components
- AI analysis integration

---

### 📅 Calendar (`Calendar/`)
**Purpose:** Scheduling and deadline management

**Features:**
- Multi-view calendar (month/week/day)
- Event creation and management
- Deadline tracking
- Court date management
- AI scheduling assistant
- iCloud sync support
- Reminder notifications

**Key Files:**
- `CalendarPage.tsx` - Main calendar interface
- Event forms and modals
- Calendar views (month/week/day)

---

### 💰 Billing (`Billing/`)
**Purpose:** Time tracking and invoicing

**Features:**
- Time entry tracking with timer
- Billable vs non-billable hours
- Invoice generation
- Payment recording
- Aging reports
- Utilization tracking
- Rate management
- CSV/PDF export

**Key Files:**
- `TimeBillingPage.tsx` - Time and billing dashboard
- Time entry forms
- Invoice generator
- Payment tracking

---

### 🏦 Trust (`Trust/`)
**Purpose:** IOLTA trust accounting

**Features:**
- Trust account transactions
- Client balance tracking
- IOLTA compliance
- Three-way reconciliation
- Audit trail
- Compliance reporting
- Transaction history

**Key Files:**
- `TrustAccountingPage.tsx` - Trust accounting interface
- Transaction forms
- Reconciliation workflow
- Compliance dashboard

---

### 📈 Reports (`Reports/`)
**Purpose:** Analytics and custom reporting

**Features:**
- Pre-built report templates
- Custom report builder
- Interactive data visualizations
- Multi-tab analytics:
  - Overview (practice metrics)
  - Financial (revenue, AR, profitability)
  - Productivity (utilization, realization)
  - Clients (revenue distribution)
- CSV/PDF export
- Scheduled reports

**Key Files:**
- `ReportsPage.tsx` - Report dashboard
- Report builder modal
- Template library
- Chart components

---

### ⚙️ Settings (`Settings/`)
**Purpose:** System and firm configuration

**Features:**
- Firm profile management
- User and role management
- Billing rate configuration
- Integration settings
- Notification preferences
- Security settings (2FA)
- API key management
- Data export

**Key Files:**
- `SettingsPage.tsx` - Settings interface
- Configuration panels
- User management
- Integration settings

---

## Architecture Patterns

All modules follow consistent enterprise patterns:

### 1. Component Structure

```typescript
export const ModulePage: React.FC = () => {
  // ============================================================================
  // STATE
  // ============================================================================
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<DataType[]>([]);

  // ============================================================================
  // DATA FETCHING
  // ============================================================================
  const fetchData = useCallback(async (showLoading = true) => {
    // Implementation with apiClient
  }, [dependencies]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // ============================================================================
  // EVENT HANDLERS
  // ============================================================================
  const handleCreate = useCallback(async (formData) => {
    // Implementation
  }, [dependencies]);

  // ============================================================================
  // COMPUTED VALUES
  // ============================================================================
  const filteredData = useMemo(() => {
    return data.filter(/* logic */);
  }, [data]);

  // ============================================================================
  // RENDER
  // ============================================================================
  if (error) return <LegalErrorState />;
  if (loading) return <LegalSkeleton />;
  return <div>Content</div>;
};
```

### 2. API Integration

All modules use the enterprise `apiClient`:

```typescript
import { apiClient } from '@/services/apiClient';

// GET request with caching
const response = await apiClient.get<DataType[]>('/api/endpoint', {
  params: { filter: 'value' },
  cache: { enabled: true, ttl: 30000 }
});

if (response.success && response.data) {
  setData(response.data);
}

// POST request
const response = await apiClient.post('/api/endpoint', formData);

// PUT request
const response = await apiClient.put(`/api/endpoint/${id}`, updates);

// DELETE request
const response = await apiClient.delete(`/api/endpoint/${id}`);
```

### 3. Performance Optimization

**useCallback for handlers:**
```typescript
const handleClick = useCallback(() => {
  // Handler logic
}, [dependencies]);
```

**useMemo for computed values:**
```typescript
const filteredData = useMemo(() => {
  return data.filter(item => item.active);
}, [data]);
```

### 4. Error Handling

```typescript
if (error) {
  return (
    <LegalErrorState
      title="Failed to load data"
      message={error}
      onRetry={() => fetchData()}
    />
  );
}
```

### 5. Loading States

```typescript
if (loading) {
  return <LegalSkeleton height={400} />;
}

// Or for refresh
<LegalButton
  onClick={handleRefresh}
  disabled={refreshing}
>
  <RefreshCw className={refreshing ? 'animate-spin' : ''} />
</LegalButton>
```

---

## Common Components

All modules use standardized Legal UI components:

### Buttons
```typescript
<LegalButton variant="primary">Primary</LegalButton>
<LegalButton variant="secondary">Secondary</LegalButton>
<LegalButton variant="ghost">Ghost</LegalButton>
<LegalButton variant="danger">Danger</LegalButton>
```

### Form Inputs
```typescript
<LegalInput
  value={value}
  onChange={(e) => setValue(e.target.value)}
  placeholder="Enter text"
/>

<LegalTextarea rows={4} />

<LegalSelect
  value={value}
  onChange={(e) => setValue(e.target.value)}
  options={[
    { value: 'option1', label: 'Option 1' },
    { value: 'option2', label: 'Option 2' },
  ]}
/>
```

### Cards
```typescript
<LegalCard padding="md">
  <h3>Card Title</h3>
  <p>Card content</p>
</LegalCard>
```

### Tables
```typescript
<LegalTable
  columns={columns}
  data={data}
  sortBy="name"
  sortDirection="asc"
/>
```

### Modals
```typescript
<LegalModal
  open={isOpen}
  onClose={() => setIsOpen(false)}
  title="Modal Title"
>
  <p>Modal content</p>
</LegalModal>
```

### Notifications
```typescript
import { toast } from '@/components/legal/ui/LegalToast';

toast.success('Operation successful');
toast.error('Operation failed');
toast.info('Information message');
toast.warning('Warning message');
```

---

## Data Flow

```
┌─────────────────────────────────────────────────────────┐
│                     User Interface                      │
│                  (React Components)                     │
└───────────────────────┬─────────────────────────────────┘
                        │
                        │ User Actions
                        ↓
┌─────────────────────────────────────────────────────────┐
│                   Event Handlers                        │
│              (useCallback functions)                    │
└───────────────────────┬─────────────────────────────────┘
                        │
                        │ API Calls
                        ↓
┌─────────────────────────────────────────────────────────┐
│                   API Client                            │
│         (Request/Response + Caching)                    │
└───────────────────────┬─────────────────────────────────┘
                        │
                        │ HTTP Requests
                        ↓
┌─────────────────────────────────────────────────────────┐
│                  Backend API                            │
│              (Express Server)                           │
└───────────────────────┬─────────────────────────────────┘
                        │
                        │ Database Queries
                        ↓
┌─────────────────────────────────────────────────────────┐
│                    Database                             │
│            (PostgreSQL/MongoDB)                         │
└─────────────────────────────────────────────────────────┘
```

---

## State Management

### Local State
Use `useState` for component-specific state:
```typescript
const [showModal, setShowModal] = useState(false);
const [selectedItem, setSelectedItem] = useState<Item | null>(null);
```

### Context State
Use `useLegalSettings` for app-wide settings:
```typescript
const { theme, dataMode, setTheme } = useLegalSettings();
```

### Derived State
Use `useMemo` for computed values:
```typescript
const totalAmount = useMemo(() => {
  return items.reduce((sum, item) => sum + item.amount, 0);
}, [items]);
```

---

## File Naming Conventions

- **Pages:** `ModulePage.tsx` (PascalCase)
- **Components:** `ComponentName.tsx` (PascalCase)
- **Utilities:** `utilityName.ts` (camelCase)
- **Types:** `types.ts` or inline with component
- **Tests:** `ComponentName.test.tsx`
- **Styles:** `module.css` or inline with components

---

## Testing

Each module should have corresponding tests:

```typescript
import { render, screen, waitFor } from '@testing-library/react';
import { MattersPage } from './MattersPage';

describe('MattersPage', () => {
  it('renders matters list', async () => {
    render(<MattersPage />);

    await waitFor(() => {
      expect(screen.getByText('Matter 1')).toBeInTheDocument();
    });
  });

  it('handles create matter', async () => {
    // Test implementation
  });
});
```

---

## Adding a New Module

1. **Create module directory:**
   ```bash
   mkdir client/src/pages/Legal/MyModule
   ```

2. **Create main page component:**
   ```bash
   touch client/src/pages/Legal/MyModule/MyModulePage.tsx
   ```

3. **Follow the standard pattern:**
   - Copy structure from an existing module
   - Implement state management
   - Add data fetching with `apiClient`
   - Create event handlers with `useCallback`
   - Add computed values with `useMemo`
   - Implement error and loading states

4. **Add route:**
   ```typescript
   <Route path="/legal/my-module" element={<MyModulePage />} />
   ```

5. **Add navigation:**
   ```typescript
   {
     path: '/legal/my-module',
     label: 'My Module',
     icon: <Icon />,
   }
   ```

6. **Write tests:**
   ```bash
   touch client/src/pages/Legal/MyModule/MyModulePage.test.tsx
   ```

---

## Best Practices

### ✅ DO

- Use TypeScript for all new code
- Follow the established component pattern
- Use `useCallback` for event handlers
- Use `useMemo` for computed values
- Use `apiClient` for all API calls
- Add proper error handling
- Write meaningful tests
- Keep components under 500 lines
- Use semantic HTML
- Follow accessibility guidelines

### ❌ DON'T

- Use `any` type
- Hardcode colors (use theme tokens)
- Skip error handling
- Create new patterns
- Use legacy `legalApi`
- Ignore TypeScript errors
- Commit without testing
- Mix concerns in components

---

## Performance Tips

1. **Memoize expensive computations:**
   ```typescript
   const sortedData = useMemo(() => {
     return data.sort((a, b) => a.name.localeCompare(b.name));
   }, [data]);
   ```

2. **Stabilize callback references:**
   ```typescript
   const handleClick = useCallback(() => {
     // Handler logic
   }, [dependencies]);
   ```

3. **Use API caching:**
   ```typescript
   const response = await apiClient.get('/api/data', {
     cache: { enabled: true, ttl: 30000 }
   });
   ```

4. **Lazy load heavy components:**
   ```typescript
   const HeavyComponent = React.lazy(() => import('./HeavyComponent'));
   ```

---

## Troubleshooting

### Common Issues

**Problem:** Infinite re-render loop
```typescript
// ❌ Wrong
useEffect(() => {
  fetchData(); // fetchData not in deps!
}, []);

// ✅ Correct
useEffect(() => {
  fetchData();
}, [fetchData]);
```

**Problem:** Data not refreshing
```typescript
// Check cache TTL
const response = await apiClient.get('/api/data', {
  cache: { enabled: true, ttl: 30000 } // 30 seconds
});
```

**Problem:** TypeScript errors
```typescript
// Always check response.success
if (response.success && response.data) {
  setData(response.data); // TypeScript knows data is defined
}
```

---

## Resources

- **Developer Guide:** `docs/LEGALFLO_DEVELOPER_GUIDE.md`
- **Deployment Guide:** `docs/DEPLOYMENT_GUIDE.md`
- **QA Report:** `LEGALFLO_QA_REPORT.md`
- **Changelog:** `CHANGELOG.md`

---

**Version:** 2.0.0
**Last Updated:** January 1, 2026
**Status:** Production Ready ✅
