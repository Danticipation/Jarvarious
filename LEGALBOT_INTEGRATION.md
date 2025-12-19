# LegalBot.ai - Integration Guide

## Overview

LegalBot.ai is a complete legal practice management UI/UX module for YoBot Command Center. This guide explains how to integrate the legal module into the main application.

---

## Quick Start

### 1. Add to Main Router

In your main `App.tsx` or routing configuration:

```typescript
import { Route } from 'react-router-dom';
import { LegalRoutes } from '@/pages/Legal/routes';

// Add to your routes
<Route path="/legal/*" element={<LegalRoutes />} />
```

### 2. Add Navigation Link

In your main navigation:

```typescript
<Link to="/legal/dashboard">
  <Scale className="w-5 h-5" />
  Legal Module
</Link>
```

### 3. Ensure Dependencies

The legal module requires these dependencies (already installed):
- `react-router-dom` - Routing
- `@tanstack/react-query` - Data fetching
- `lucide-react` - Icons
- `framer-motion` - Animations
- `class-variance-authority` - Component variants

---

## Module Structure

```
client/src/
├── components/legal/
│   ├── ui/                    # 11 Core UI components
│   ├── domain/                # 4 Legal-specific components
│   └── layout/                # 3 Layout components
├── pages/Legal/
│   ├── Dashboard.tsx          # Main dashboard
│   ├── Matters/
│   │   ├── MattersList.tsx    # Matter directory
│   │   └── MatterDetail.tsx   # Matter detail view
│   ├── Clients/
│   │   ├── ClientsList.tsx    # Client directory
│   │   └── ClientDetail.tsx   # Client detail view
│   ├── LegalApp.tsx           # Module wrapper
│   └── routes.tsx             # Route configuration
├── hooks/legal/
│   └── useLegalAPI.ts         # React Query hooks
├── types/
│   └── legal.ts               # TypeScript definitions (50+ types)
├── lib/
│   └── legalTheme.ts          # Theme config & utilities
└── styles/
    └── legal.css              # Legal-specific styles
```

---

## API Integration

### Backend Setup

The legal module expects REST API endpoints at `/api/legal/*`:

```typescript
// server/routes.ts
import { legalRouter } from './modules/legal/routes';

app.use('/api/legal', legalRouter);
```

### Required Endpoints

**Matters:**
- `GET /api/legal/matters` - List matters (with filters)
- `GET /api/legal/matters/:id` - Get matter details
- `POST /api/legal/matters` - Create matter
- `PATCH /api/legal/matters/:id` - Update matter

**Clients:**
- `GET /api/legal/clients` - List clients
- `GET /api/legal/clients/:id` - Get client details
- `POST /api/legal/clients` - Create client

**Documents:**
- `GET /api/legal/documents` - List documents
- `GET /api/legal/documents/:id` - Get document
- `POST /api/legal/documents` - Upload document

**Time & Billing:**
- `GET /api/legal/time-entries` - List time entries
- `POST /api/legal/time-entries` - Create time entry
- `GET /api/legal/invoices` - List invoices

**Deadlines:**
- `GET /api/legal/deadlines` - List deadlines
- `POST /api/legal/deadlines` - Create deadline

**Dashboard:**
- `GET /api/legal/dashboard-metrics` - Get metrics

### Response Format

All endpoints should return:

```typescript
{
  success: boolean;
  data?: T;
  error?: string;
  timestamp?: string;
}
```

---

## Data Hooks

The legal module uses React Query for data management:

```typescript
import {
  useMatters,
  useMatter,
  useCreateMatter,
  useClients,
  useClient,
  useDashboardMetrics,
} from '@/hooks/legal/useLegalAPI';

// Example usage
function MattersList() {
  const { data: matters, isLoading } = useMatters({ status: 'active' });
  const createMatter = useCreateMatter();

  const handleCreate = async (matterData) => {
    await createMatter.mutateAsync(matterData);
  };

  // ...
}
```

---

## Component Usage

### Import Components

```typescript
// Import UI components
import {
  LegalButton,
  LegalCard,
  LegalInput,
  LegalTable,
  LegalModal,
  LegalTabs,
} from '@/components/legal/ui';

// Import legal-specific components
import {
  MatterStatusBadge,
  DeadlineIndicator,
  TimeEntryTimer,
  RiskScoreIndicator,
} from '@/components/legal/domain';

// Import layout
import {
  LegalLayout,
  LegalSidebar,
  LegalTopbar,
} from '@/components/legal/layout';
```

### Example: Create a Custom Page

```typescript
import React from 'react';
import { LegalButton, LegalCard, LegalTable } from '@/components/legal/ui';
import { MatterStatusBadge } from '@/components/legal/domain';
import { useMatters } from '@/hooks/legal/useLegalAPI';

export function MyCustomPage() {
  const { data: matters, isLoading } = useMatters();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-display font-bold text-legal-text-primary">
          My Custom Page
        </h1>
        <LegalButton variant="primary">Action</LegalButton>
      </div>

      <LegalTable
        columns={[
          { key: 'matterNumber', label: 'Matter #', sortable: true },
          {
            key: 'status',
            label: 'Status',
            render: (value) => <MatterStatusBadge status={value} />,
          },
        ]}
        data={matters || []}
        loading={isLoading}
      />
    </div>
  );
}
```

---

## Theme Customization

### Colors

Legal colors are defined in `tailwind.config.ts`:

```typescript
colors: {
  legal: {
    primary: '#0d82da',      // YoBot blue
    gold: '#f59e0b',         // Premium accent
    status: {
      active: '#10b981',     // Green
      pending: '#f59e0b',    // Amber
      closed: '#6b7280',     // Gray
      urgent: '#ef4444',     // Red
    },
    // ... more colors
  }
}
```

### Typography

Legal uses a multi-font system:
- **UI**: Inter (sans-serif)
- **Legal Content**: Merriweather (serif)
- **Headings**: Playfair Display (display serif)
- **Code**: JetBrains Mono (monospace)

Fonts are auto-loaded by `LegalApp.tsx`.

---

## Utilities & Helpers

The `legalTheme.ts` file provides utilities:

```typescript
import {
  formatCurrency,       // Format dollar amounts
  formatDate,           // Format dates
  formatHours,          // Format time (hours)
  daysUntilDeadline,    // Calculate days remaining
  formatDeadlineText,   // Format deadline text
  getDeadlineUrgency,   // Get urgency level
  PracticeAreaConfig,   // Practice area metadata
  MatterStatusConfig,   // Matter status metadata
} from '@/lib/legalTheme';

// Example
const amount = formatCurrency(15000);  // "$15,000.00"
const days = daysUntilDeadline('2025-01-15');  // 27
const urgency = getDeadlineUrgency(days);  // "safe" | "warning" | "critical"
```

---

## Type System

Full TypeScript support with 50+ interfaces:

```typescript
import type {
  Matter,
  Client,
  Document,
  TimeEntry,
  Invoice,
  Deadline,
  ServiceResponse,
  PaginatedResponse,
} from '@/types/legal';
```

---

## Mock Data

Pages currently use mock data. To connect real data:

1. Implement backend endpoints (see `server/modules/legal/*`)
2. Replace mock data imports with React Query hooks:

```typescript
// Before (mock data)
const mockMatters = [...];

// After (real data)
const { data: matters, isLoading } = useMatters();
```

---

## Features Implemented

### ✅ Complete
- Full design system (colors, typography, components)
- 15 reusable UI components
- Matter List & Detail pages
- Client List & Detail pages
- Dashboard with metrics
- React Query integration hooks
- TypeScript type system
- Responsive layouts
- Dark theme with neon accents
- Sidebar navigation with collapse
- Search, filter, sort functionality
- Tab-based detail views

### ⏳ Placeholders (Ready for Implementation)
- Documents management
- Calendar view
- Time & Billing pages
- Trust Accounting pages
- Reports & Analytics
- Settings configuration
- AI features (document analysis, legal research)

---

## Performance

The legal module is optimized for production:
- Code splitting via React Router
- React Query caching (60s refetch interval)
- Lazy loading of heavy components
- Optimistic UI updates
- Skeleton loading states

---

## Accessibility

- Keyboard navigation support
- ARIA labels on interactive elements
- Focus management in modals
- High contrast color scheme
- Screen reader friendly

---

## Testing

To test the legal module:

```bash
# Navigate to legal module
http://localhost:5173/legal/dashboard

# Test routes
/legal/dashboard      # Main dashboard
/legal/matters        # Matter list
/legal/matters/m1     # Matter detail
/legal/clients        # Client list
/legal/clients/c1     # Client detail
```

---

## Troubleshooting

**Issue: Components not found**
- Ensure imports use `@/components/legal/*` paths
- Check `vite.config.ts` has path aliases configured

**Issue: Styles not applied**
- Verify `legal.css` is imported in `index.css`
- Check Tailwind config includes legal colors

**Issue: Routing not working**
- Ensure React Router is configured with `/legal/*` route
- Check `BrowserRouter` basename in `LegalApp.tsx`

**Issue: API calls failing**
- Verify backend endpoints exist at `/api/legal/*`
- Check CORS configuration if running separate backend
- Ensure `ServiceResponse` format is correct

---

## Next Steps

1. **Connect Backend**: Implement server endpoints in `server/modules/legal/*`
2. **Replace Mock Data**: Swap mock data with React Query hooks
3. **Add Pages**: Implement placeholder pages (Documents, Calendar, etc.)
4. **AI Features**: Integrate OpenAI for document analysis
5. **Testing**: Add unit tests with Jest/React Testing Library

---

## Support

For issues or questions:
- Check existing server patterns in `server/modules/field-service/`
- Review component patterns in `client/src/components/legal/`
- See type definitions in `client/src/types/legal.ts`

---

## License

Part of YoBot Command Center - LegalBot.ai Module

🤖 Generated with [Claude Code](https://claude.com/claude-code)
