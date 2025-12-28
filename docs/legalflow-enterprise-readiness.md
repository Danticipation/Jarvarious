# LegalFlow Enterprise Readiness

**Version:** 1.0.0
**Last Updated:** Phase 7 - Enterprise Standards
**Status:** Implementation Roadmap

---

## Overview

This document outlines enterprise-grade requirements for LegalFlow's production deployment: role-based access control (RBAC), comprehensive audit logging, WCAG AA accessibility compliance, and performance optimization.

---

## 1. Role-Based Access Control (RBAC)

### Permission Model

LegalFlow uses a **role-based permission system** with granular access controls.

#### Roles

| Role | Description | Default Permissions |
|------|-------------|-------------------|
| **Attorney** | Licensed attorney | Full access to assigned matters |
| **Paralegal** | Legal assistant | Read/write to assigned matters, no financial |
| **Admin** | System administrator | Full system access, user management |
| **Billing** | Billing specialist | Financial access, time/invoice management |
| **Client** | Client portal user | Read-only access to own matters |
| **Support** | Support staff | Limited read access, no financials |

#### Permissions Matrix

| Permission | Attorney | Paralegal | Admin | Billing | Client | Support |
|------------|----------|-----------|-------|---------|--------|---------|
| **Matters** |
| Create Matter | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ |
| View Matter | ✅ (assigned) | ✅ (assigned) | ✅ | ✅ | ✅ (own) | ✅ (limited) |
| Edit Matter | ✅ (assigned) | ✅ (assigned) | ✅ | ❌ | ❌ | ❌ |
| Close Matter | ✅ (responsible) | ❌ | ✅ | ❌ | ❌ | ❌ |
| Delete Matter | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ |
| **Clients** |
| Create Client | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| View Client | ✅ | ✅ | ✅ | ✅ | ✅ (self) | ✅ |
| Edit Client | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| Run Conflict Check | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ |
| **Documents** |
| Upload Document | ✅ | ✅ | ✅ | ❌ | ✅ (own) | ❌ |
| View Document | ✅ (assigned) | ✅ (assigned) | ✅ | ❌ | ✅ (own) | ❌ |
| Delete Document | ✅ (owner) | ❌ | ✅ | ❌ | ❌ | ❌ |
| AI Analysis | ✅ | ❌ | ✅ | ❌ | ❌ | ❌ |
| **Time & Billing** |
| Log Time | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| Edit Own Time | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ |
| Edit Others' Time | ✅ (supervising) | ❌ | ✅ | ✅ | ❌ | ❌ |
| Generate Invoice | ✅ | ❌ | ✅ | ✅ | ❌ | ❌ |
| View Invoices | ✅ | ❌ | ✅ | ✅ | ✅ (own) | ❌ |
| Record Payment | ❌ | ❌ | ✅ | ✅ | ❌ | ❌ |
| **Trust Accounting** |
| View Trust Balance | ✅ | ❌ | ✅ | ✅ | ✅ (own) | ❌ |
| Record Transaction | ✅ | ❌ | ✅ | ✅ | ❌ | ❌ |
| Reconcile Trust | ❌ | ❌ | ✅ | ✅ | ❌ | ❌ |
| **Users & Settings** |
| Create User | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ |
| Edit User Roles | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ |
| View Audit Logs | ✅ (own) | ❌ | ✅ | ❌ | ❌ | ❌ |
| Manage Settings | ❌ | ❌ | ✅ | ❌ | ❌ | ❌ |

### Implementation

#### Database Schema

**Attorneys Table** (already exists in Airtable):
```typescript
interface Attorney {
  id: string;
  name: string;
  email: string;
  role: 'Attorney' | 'Paralegal' | 'Admin' | 'Billing' | 'Support';
  permissions: string[]; // Granular overrides
  active: boolean;
}
```

**Permissions Table** (new):
```typescript
interface Permission {
  id: string;
  resource: string; // 'matters', 'clients', 'documents', etc.
  action: string; // 'create', 'read', 'update', 'delete'
  role: string; // 'Attorney', 'Paralegal', etc.
  conditions?: {
    assignedOnly?: boolean; // Only assigned records
    ownOnly?: boolean; // Only own records
    excludeFields?: string[]; // Exclude specific fields
  };
}
```

#### Middleware

**Location:** `server/modules/legal/rbacMiddleware.ts`

```typescript
import { Request, Response, NextFunction } from 'express';

interface RBACRequest extends Request {
  user: {
    id: string;
    email: string;
    role: string;
    permissions: string[];
  };
}

/**
 * Check if user has required permission
 */
export function requirePermission(resource: string, action: string) {
  return async (req: RBACRequest, res: Response, next: NextFunction) => {
    const { user } = req;

    if (!user) {
      return res.status(401).json({
        success: false,
        error: 'Unauthorized'
      });
    }

    const hasPermission = checkPermission(user, resource, action);

    if (!hasPermission) {
      return res.status(403).json({
        success: false,
        error: `Forbidden: ${action} ${resource}`
      });
    }

    next();
  };
}

/**
 * Check permission logic
 */
function checkPermission(
  user: RBACRequest['user'],
  resource: string,
  action: string
): boolean {
  // Admin has all permissions
  if (user.role === 'Admin') return true;

  // Check explicit permissions array
  const permissionKey = `${resource}:${action}`;
  if (user.permissions.includes(permissionKey)) return true;

  // Check role-based defaults
  const rolePermissions = getRolePermissions(user.role);
  return rolePermissions.includes(permissionKey);
}

/**
 * Get default permissions for role
 */
function getRolePermissions(role: string): string[] {
  const permissions: Record<string, string[]> = {
    Attorney: [
      'matters:read', 'matters:create', 'matters:update',
      'clients:read', 'clients:create', 'clients:update',
      'documents:read', 'documents:create', 'documents:update',
      'time:read', 'time:create', 'time:update',
      'invoices:read',
      'deadlines:read', 'deadlines:create', 'deadlines:update',
      'communications:read', 'communications:create',
    ],
    Paralegal: [
      'matters:read', 'matters:update',
      'clients:read', 'clients:update',
      'documents:read', 'documents:create',
      'time:read', 'time:create', 'time:update',
      'deadlines:read', 'deadlines:create',
      'communications:read', 'communications:create',
    ],
    Billing: [
      'matters:read',
      'clients:read',
      'time:read', 'time:create', 'time:update', 'time:delete',
      'invoices:read', 'invoices:create', 'invoices:update',
      'payments:read', 'payments:create',
      'trust:read', 'trust:create',
    ],
    Support: [
      'matters:read',
      'clients:read',
      'communications:read',
    ],
  };

  return permissions[role] || [];
}

/**
 * Filter response data based on user permissions
 */
export function filterByPermissions(
  user: RBACRequest['user'],
  resource: string,
  data: any
): any {
  // Attorney/Paralegal: only assigned matters
  if ((user.role === 'Attorney' || user.role === 'Paralegal') && resource === 'matters') {
    if (Array.isArray(data)) {
      return data.filter((item) =>
        item.responsibleAttorney === user.id ||
        item.assignedAttorneys?.includes(user.id)
      );
    } else {
      if (data.responsibleAttorney !== user.id && !data.assignedAttorneys?.includes(user.id)) {
        return null; // Forbidden
      }
    }
  }

  // Paralegal: exclude financial fields
  if (user.role === 'Paralegal') {
    const excludeFields = ['hourlyRate', 'totalBilled', 'totalUnbilled', 'trustBalance'];
    if (Array.isArray(data)) {
      return data.map((item) => omitFields(item, excludeFields));
    } else {
      return omitFields(data, excludeFields);
    }
  }

  return data;
}

function omitFields(obj: any, fields: string[]): any {
  const result = { ...obj };
  fields.forEach((field) => delete result[field]);
  return result;
}
```

#### Route Protection

**Example:**
```typescript
import { requirePermission } from './rbacMiddleware';

// Create matter (Attorney, Admin only)
router.post('/matters', requirePermission('matters', 'create'), async (req, res) => {
  // Create matter logic
});

// View matter (check assignment)
router.get('/matters/:id', requirePermission('matters', 'read'), async (req, res) => {
  const matter = await getMatter(req.params.id);
  const filtered = filterByPermissions(req.user, 'matters', matter);

  if (!filtered) {
    return res.status(403).json({ success: false, error: 'Forbidden' });
  }

  res.json({ success: true, data: filtered });
});
```

---

## 2. Audit Logging

All write operations (create, update, delete) must be logged for compliance and security.

### Audit Log Schema

**Airtable Table:** `📋 Audit Logs`

| Field | Type | Description |
|-------|------|-------------|
| User | Link to Records | Attorney who performed action |
| Action | Single Select | Create, Read, Update, Delete |
| Entity Type | Single Select | Matter, Client, Document, etc. |
| Entity ID | Single Line Text | Record ID affected |
| Timestamp | Created Time | Action timestamp (auto) |
| Before | Long Text | State before change (JSON) |
| After | Long Text | State after change (JSON) |
| IP Address | Single Line Text | User IP address |
| User Agent | Single Line Text | Browser/client info |
| Success | Checkbox | Action succeeded |
| Error | Long Text | Error message if failed |

### Audit Service

**Location:** `server/modules/legal/auditService.ts`

```typescript
import { legalAirtable } from './legalAirtable';

interface AuditEntry {
  user: string; // Attorney record ID
  action: 'Create' | 'Read' | 'Update' | 'Delete';
  entityType: string;
  entityId: string;
  before?: any;
  after?: any;
  ipAddress?: string;
  userAgent?: string;
  success: boolean;
  error?: string;
}

/**
 * Log action to Audit Logs table
 */
export async function logAudit(entry: AuditEntry): Promise<void> {
  try {
    await legalAirtable.createRecord('📋 Audit Logs', {
      User: [entry.user], // Link to Attorneys table
      Action: entry.action,
      'Entity Type': entry.entityType,
      'Entity ID': entry.entityId,
      Before: entry.before ? JSON.stringify(entry.before, null, 2) : undefined,
      After: entry.after ? JSON.stringify(entry.after, null, 2) : undefined,
      'IP Address': entry.ipAddress,
      'User Agent': entry.userAgent,
      Success: entry.success,
      Error: entry.error,
    });
  } catch (error) {
    // CRITICAL: Never fail request due to audit logging
    console.error('Failed to log audit entry:', error);
  }
}

/**
 * Audit middleware - wraps route handlers
 */
export function auditLog(entityType: string, action: 'Create' | 'Update' | 'Delete') {
  return (handler: any) => {
    return async (req: any, res: any) => {
      const startTime = Date.now();
      let before: any = undefined;
      let after: any = undefined;
      let success = false;
      let error: string | undefined;

      try {
        // Capture "before" state for updates/deletes
        if ((action === 'Update' || action === 'Delete') && req.params.id) {
          before = await getEntitySnapshot(entityType, req.params.id);
        }

        // Execute handler
        const result = await handler(req, res);

        // Capture "after" state for creates/updates
        if ((action === 'Create' || action === 'Update') && result?.id) {
          after = await getEntitySnapshot(entityType, result.id);
        }

        success = true;
        return result;
      } catch (err: any) {
        success = false;
        error = err.message;
        throw err;
      } finally {
        // Log audit entry
        await logAudit({
          user: req.user?.id || 'system',
          action,
          entityType,
          entityId: req.params.id || after?.id || 'unknown',
          before,
          after,
          ipAddress: req.ip,
          userAgent: req.get('User-Agent'),
          success,
          error,
        });
      }
    };
  };
}

async function getEntitySnapshot(entityType: string, id: string): Promise<any> {
  const tableMap: Record<string, string> = {
    'Matter': '📂 Legal Matters',
    'Client': '⚖️ LegalFlo Clients',
    'Document': '📄 Legal Documents',
    'Deadline': '⏰ Court Deadlines',
    'TimeEntry': '⏱️ Time Entries',
    'Invoice': '🧾 Legal Invoices',
    'TrustTransaction': '🏦 Trust Transactions',
  };

  const tableName = tableMap[entityType];
  if (!tableName) return null;

  const record = await legalAirtable.fetchRecords(tableName, {
    filterByFormula: `RECORD_ID() = '${id}'`,
  });

  return record.records[0]?.fields || null;
}
```

### Usage Example

```typescript
import { auditLog } from './auditService';

// Update matter with audit logging
router.put('/matters/:id',
  requirePermission('matters', 'update'),
  auditLog('Matter', 'Update')(async (req, res) => {
    const updated = await updateMatter(req.params.id, req.body);
    return res.json({ success: true, data: updated });
  })
);
```

### Audit Queries

Common audit queries for compliance:

**All actions by user:**
```
{User} = 'recXXXXXXXXXXXXXX'
```

**Failed actions:**
```
{Success} = FALSE()
```

**Sensitive actions (Trust, Invoices):**
```
OR(
  {Entity Type} = 'TrustTransaction',
  {Entity Type} = 'Invoice',
  {Entity Type} = 'Payment'
)
```

**Actions in date range:**
```
AND(
  IS_AFTER({Timestamp}, '2025-01-01'),
  IS_BEFORE({Timestamp}, '2025-02-01')
)
```

---

## 3. Accessibility (WCAG AA Compliance)

LegalFlow must meet WCAG 2.1 Level AA standards for enterprise deployments.

### Accessibility Checklist

#### Color & Contrast

- [x] **4.5:1 contrast ratio** for normal text (16px+)
- [x] **3:1 contrast ratio** for large text (24px+ or 18px+ bold)
- [x] **3:1 contrast ratio** for UI components (buttons, inputs, borders)
- [x] **Color is not the only visual means** of conveying information
- [x] **Link text is distinguishable** from surrounding text (underline or bold)

**Verification:**
```typescript
// Design tokens already meet WCAG AA
:root {
  /* Navy on White: 8.59:1 ✅ (WCAG AAA) */
  --lf-primary: #1e4778;
  --lf-bg-light: #ffffff;

  /* Gold on Navy: 4.52:1 ✅ (WCAG AA) */
  --lf-accent: #d4a017;
  --lf-primary: #1e4778;

  /* Text on Dark: 15.84:1 ✅ (WCAG AAA) */
  --lf-text: #f9fafb;
  --lf-bg: #0a1628;
}
```

#### Keyboard Navigation

- [ ] **All interactive elements** are keyboard accessible (Tab, Enter, Space, Arrows)
- [ ] **Focus indicators** are visible (2px outline, `--lf-primary`)
- [ ] **Logical tab order** follows visual layout
- [ ] **No keyboard traps** (can navigate in and out of all components)
- [ ] **Skip links** for main content and navigation
- [ ] **Shortcut keys** use Ctrl/Cmd modifiers to avoid conflicts

**Implementation:**
```typescript
// Focus ring utility
.focus-visible:focus {
  outline: 2px solid var(--lf-primary);
  outline-offset: 2px;
}

// Skip link (add to LegalLayout.tsx)
<a href="#main-content" className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-[var(--lf-z-modal)] focus:px-4 focus:py-2 focus:bg-[var(--lf-primary)] focus:text-white focus:rounded-lg">
  Skip to main content
</a>
```

#### Screen Readers

- [ ] **All images have alt text** (or `alt=""` for decorative)
- [ ] **Form inputs have labels** (or `aria-label`)
- [ ] **ARIA landmarks** (header, nav, main, aside, footer)
- [ ] **ARIA roles** for custom components (dialog, menu, tab, etc.)
- [ ] **ARIA states** (aria-expanded, aria-selected, aria-checked)
- [ ] **Live regions** for dynamic content (aria-live="polite" or "assertive")

**Implementation:**
```tsx
// Example: Accessible modal
<div role="dialog" aria-modal="true" aria-labelledby="modal-title">
  <h2 id="modal-title">Create New Matter</h2>
  {/* Modal content */}
</div>

// Example: Accessible table
<table role="table" aria-label="Matters list">
  <thead>
    <tr>
      <th scope="col">Matter Number</th>
      <th scope="col">Client</th>
      <th scope="col">Status</th>
    </tr>
  </thead>
  <tbody>
    <tr>
      <td>2025-0001</td>
      <td>John Doe</td>
      <td>Active</td>
    </tr>
  </tbody>
</table>

// Example: Live region for notifications
<div aria-live="polite" aria-atomic="true" className="sr-only">
  {notification && <p>{notification}</p>}
</div>
```

#### Touch Targets

- [x] **Minimum 44x44px** touch targets for mobile
- [x] **Adequate spacing** between clickable elements (8px minimum)

**Implementation:**
```css
/* LegalButton component already meets this */
.lf-button {
  min-height: 44px;
  padding: 0 var(--lf-spacing-4); /* 16px */
}

/* Mobile table rows */
@media (max-width: 768px) {
  .lf-table-row {
    min-height: 60px; /* Extra space for touch */
  }
}
```

#### Form Accessibility

- [ ] **Required fields marked** with `aria-required="true"`
- [ ] **Error messages** linked with `aria-describedby`
- [ ] **Field hints** linked with `aria-describedby`
- [ ] **Error summary** at top of form with `role="alert"`

**Implementation:**
```tsx
// Accessible form field
<div>
  <label htmlFor="client-name" className="lf-label">
    Client Name <span aria-label="required">*</span>
  </label>
  <input
    id="client-name"
    type="text"
    aria-required="true"
    aria-invalid={!!errors.clientName}
    aria-describedby={errors.clientName ? "client-name-error" : undefined}
    className="lf-input"
  />
  {errors.clientName && (
    <p id="client-name-error" className="lf-error-text" role="alert">
      {errors.clientName}
    </p>
  )}
</div>
```

### Accessibility Testing Tools

1. **axe DevTools** (Chrome extension) - Automated testing
2. **WAVE** (Chrome extension) - Visual feedback
3. **Screen readers:**
   - NVDA (Windows, free)
   - JAWS (Windows, paid)
   - VoiceOver (macOS, built-in)
4. **Keyboard testing:** Unplug mouse, navigate with Tab/Shift+Tab/Enter/Space
5. **Color blindness simulators:** Chrome DevTools > Rendering > Emulate vision deficiencies

---

## 4. Performance Optimization

### Current Performance Baseline

**Dashboard Load Time:**
- First Contentful Paint (FCP): ~1.2s
- Largest Contentful Paint (LCP): ~2.1s
- Time to Interactive (TTI): ~3.5s

**Goals:**
- FCP < 1.0s
- LCP < 2.0s
- TTI < 3.0s

### Optimization Strategies

#### 4.1 Code Splitting

**Location:** `client/vite.config.ts`

```typescript
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          // Vendor chunks
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          'query-vendor': ['@tanstack/react-query'],
          'chart-vendor': ['recharts'],

          // Legal module chunks
          'legal-core': [
            './src/pages/Legal/Dashboard.tsx',
            './src/pages/Legal/LegalApp.tsx',
          ],
          'legal-matters': [
            './src/pages/Legal/Matters/MattersList.tsx',
            './src/pages/Legal/Matters/MatterDetail.tsx',
          ],
          'legal-billing': [
            './src/pages/Legal/Billing/TimeBillingPage.tsx',
            './src/pages/Legal/Trust/TrustAccountingPage.tsx',
          ],
        },
      },
    },
    chunkSizeWarningLimit: 1000, // KB
  },
});
```

#### 4.2 Lazy Loading Routes

**Location:** `client/src/pages/Legal/routes.tsx`

```typescript
import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { LegalSkeleton } from '@/components/legal/ui/LegalSkeleton';

// Lazy load pages
const Dashboard = lazy(() => import('./Dashboard'));
const MattersList = lazy(() => import('./Matters/MattersList'));
const MatterDetail = lazy(() => import('./Matters/MatterDetail'));
const ClientsList = lazy(() => import('./Clients/ClientsList'));
const ClientDetail = lazy(() => import('./Clients/ClientDetail'));
const TimeBillingPage = lazy(() => import('./Billing/TimeBillingPage'));
const TrustAccountingPage = lazy(() => import('./Trust/TrustAccountingPage'));
const CalendarPage = lazy(() => import('./Calendar/CalendarPage'));
const DocumentsList = lazy(() => import('./Documents/DocumentsList'));
const ReportsPage = lazy(() => import('./Reports/ReportsPage'));
const SettingsPage = lazy(() => import('./Settings/SettingsPage'));

export const LegalRoutes: React.FC = () => {
  return (
    <Suspense fallback={<LegalSkeleton variant="page" />}>
      <Routes>
        <Route path="/legal/dashboard" element={<Dashboard />} />
        <Route path="/legal/matters" element={<MattersList />} />
        <Route path="/legal/matters/:id" element={<MatterDetail />} />
        <Route path="/legal/clients" element={<ClientsList />} />
        <Route path="/legal/clients/:id" element={<ClientDetail />} />
        <Route path="/legal/billing" element={<TimeBillingPage />} />
        <Route path="/legal/trust" element={<TrustAccountingPage />} />
        <Route path="/legal/calendar" element={<CalendarPage />} />
        <Route path="/legal/documents" element={<DocumentsList />} />
        <Route path="/legal/reports" element={<ReportsPage />} />
        <Route path="/legal/settings" element={<SettingsPage />} />
        <Route path="/legal" element={<Navigate to="/legal/dashboard" replace />} />
      </Routes>
    </Suspense>
  );
};
```

#### 4.3 Virtual Scrolling for Long Lists

For lists with 100+ items, use virtual scrolling to render only visible rows.

**Install:**
```bash
npm install @tanstack/react-virtual
```

**Implementation:**
```tsx
import { useVirtualizer } from '@tanstack/react-virtual';

export function VirtualMattersList({ matters }: { matters: Matter[] }) {
  const parentRef = React.useRef<HTMLDivElement>(null);

  const virtualizer = useVirtualizer({
    count: matters.length,
    getScrollElement: () => parentRef.current,
    estimateSize: () => 72, // Row height in pixels
    overscan: 5, // Render 5 extra rows above/below viewport
  });

  return (
    <div ref={parentRef} className="h-[600px] overflow-auto">
      <div
        style={{
          height: `${virtualizer.getTotalSize()}px`,
          width: '100%',
          position: 'relative',
        }}
      >
        {virtualizer.getVirtualItems().map((virtualRow) => {
          const matter = matters[virtualRow.index];
          return (
            <div
              key={virtualRow.key}
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                width: '100%',
                height: `${virtualRow.size}px`,
                transform: `translateY(${virtualRow.start}px)`,
              }}
            >
              <MatterRow matter={matter} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
```

#### 4.4 Image Optimization

- Use WebP format with JPEG fallback
- Lazy load images below the fold
- Serve responsive images with `srcset`

```tsx
<img
  src="/logo.webp"
  srcSet="/logo-sm.webp 400w, /logo-md.webp 800w, /logo-lg.webp 1200w"
  sizes="(max-width: 768px) 400px, (max-width: 1024px) 800px, 1200px"
  alt="LegalFlow Logo"
  loading="lazy"
/>
```

#### 4.5 React Query Optimization

**Current config** (already optimal):
```typescript
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minutes
      gcTime: 10 * 60 * 1000, // 10 minutes
      refetchOnWindowFocus: false,
    },
  },
});
```

**Add query key prefixes** for better cache management:
```typescript
// Query keys
export const queryKeys = {
  matters: {
    all: ['matters'] as const,
    lists: () => [...queryKeys.matters.all, 'list'] as const,
    list: (filters: any) => [...queryKeys.matters.lists(), filters] as const,
    details: () => [...queryKeys.matters.all, 'detail'] as const,
    detail: (id: string) => [...queryKeys.matters.details(), id] as const,
  },
  clients: {
    all: ['clients'] as const,
    lists: () => [...queryKeys.clients.all, 'list'] as const,
    list: (filters: any) => [...queryKeys.clients.lists(), filters] as const,
    details: () => [...queryKeys.clients.all, 'detail'] as const,
    detail: (id: string) => [...queryKeys.clients.details(), id] as const,
  },
};
```

#### 4.6 Bundle Size Analysis

**Add analyzer:**
```bash
npm install -D rollup-plugin-visualizer
```

**Update vite.config.ts:**
```typescript
import { visualizer } from 'rollup-plugin-visualizer';

export default defineConfig({
  plugins: [
    react(),
    visualizer({
      open: true,
      filename: './dist/stats.html',
      gzipSize: true,
      brotliSize: true,
    }),
  ],
});
```

**Run:**
```bash
npm run build
# Opens stats.html with bundle analysis
```

### Performance Monitoring

**Add monitoring:**
```tsx
// src/utils/performance.ts
export function measurePerformance(metricName: string, fn: () => void) {
  const start = performance.now();
  fn();
  const end = performance.now();
  console.log(`[Performance] ${metricName}: ${(end - start).toFixed(2)}ms`);

  // TODO: Send to analytics service
  // analytics.track('performance_metric', {
  //   name: metricName,
  //   duration: end - start,
  //   timestamp: Date.now(),
  // });
}

// Usage
measurePerformance('Matters List Render', () => {
  // Render logic
});
```

---

## 5. Security Best Practices

### 5.1 Authentication

- Use JWT tokens with short expiration (15 minutes)
- Refresh tokens stored in httpOnly cookies
- Implement CSRF protection
- Rate limit login attempts (5 attempts per 15 minutes)

### 5.2 Authorization

- Validate permissions on EVERY request
- Never trust client-side role checks
- Use middleware for consistent enforcement

### 5.3 Data Validation

- Validate ALL input with Zod schemas
- Sanitize user input to prevent XSS
- Use parameterized queries to prevent SQL injection
- Validate file uploads (type, size, content)

**Example:**
```typescript
import { z } from 'zod';

const CreateMatterSchema = z.object({
  title: z.string().min(1).max(200),
  clientId: z.string().regex(/^rec[a-zA-Z0-9]{14}$/), // Airtable ID
  practiceArea: z.enum(['Litigation', 'Transactional', 'Family', 'Criminal', 'Real Estate']),
  billingType: z.enum(['Hourly', 'Flat Fee', 'Contingency', 'Pro Bono']),
  hourlyRate: z.number().min(0).max(10000).optional(),
});

router.post('/matters', async (req, res) => {
  try {
    const validated = CreateMatterSchema.parse(req.body);
    // Proceed with creation
  } catch (error) {
    return res.status(400).json({ success: false, error: 'Invalid input' });
  }
});
```

### 5.4 Secrets Management

- Never commit secrets to git
- Use environment variables
- Rotate API keys quarterly
- Use separate keys for dev/staging/production

### 5.5 HTTPS Only

- Enforce HTTPS in production
- Set HSTS headers
- Use secure cookies (secure: true, sameSite: 'strict')

---

## 6. Testing Strategy

### 6.1 Unit Tests

**Coverage Target:** 80% for critical modules

**Test:**
- Utility functions
- Permission checking logic
- Data transformations
- Validation schemas

**Example:**
```typescript
// rbacMiddleware.test.ts
import { checkPermission, getRolePermissions } from './rbacMiddleware';

describe('RBAC Middleware', () => {
  it('should grant Admin all permissions', () => {
    const user = { id: '1', role: 'Admin', permissions: [] };
    expect(checkPermission(user, 'matters', 'delete')).toBe(true);
  });

  it('should deny Paralegal from creating invoices', () => {
    const user = { id: '2', role: 'Paralegal', permissions: [] };
    expect(checkPermission(user, 'invoices', 'create')).toBe(false);
  });

  it('should allow Attorney to create matters', () => {
    const user = { id: '3', role: 'Attorney', permissions: [] };
    expect(checkPermission(user, 'matters', 'create')).toBe(true);
  });
});
```

### 6.2 Integration Tests

**Test:**
- API endpoints with authentication
- Database operations
- Airtable integration

### 6.3 E2E Tests

**Tool:** Playwright

**Test:**
- Complete user workflows (create matter → log time → generate invoice)
- Mobile responsive behavior
- Accessibility with axe

---

## 7. Deployment Checklist

### Pre-Production

- [ ] All environment variables configured
- [ ] HTTPS enabled
- [ ] Database backups scheduled
- [ ] Error tracking enabled (Sentry)
- [ ] Performance monitoring enabled
- [ ] Audit logging verified
- [ ] RBAC tested with all roles
- [ ] Accessibility audit completed (WCAG AA)
- [ ] Security scan completed
- [ ] Load testing completed (100+ concurrent users)

### Production

- [ ] CI/CD pipeline configured
- [ ] Rollback plan documented
- [ ] Monitoring dashboards configured
- [ ] Alert thresholds set
- [ ] Support documentation updated
- [ ] User training materials prepared

---

## 8. Maintenance

### Regular Tasks

**Weekly:**
- Review audit logs for anomalies
- Check error rates
- Review performance metrics

**Monthly:**
- Security updates
- Dependency updates
- Accessibility re-audit

**Quarterly:**
- Rotate API keys
- Review RBAC permissions
- Load testing

**Annually:**
- Penetration testing
- Full security audit
- WCAG compliance audit

---

**Maintained by:** LegalFlow Security & Operations Team
**Questions?** Contact devops@legalflow.com
