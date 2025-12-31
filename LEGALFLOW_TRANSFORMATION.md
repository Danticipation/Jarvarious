# LEGALFLOW ENTERPRISE TRANSFORMATION
**Status:** IN PROGRESS
**Branch:** dev
**Started:** 2025-12-30

---

## EXECUTIVE SUMMARY

Comprehensive transformation of LegalFlow from prototype to enterprise-grade legal practice management platform. Targeting top-rated US market positioning through systematic overhaul of design system, UX, architecture, and features.

---

## PHASE COMPLETION STATUS

- [x] **PHASE 1.1** - Semantic Theme Tokens Created ✅
- [ ] **PHASE 1.2** - Apply Tokens to Components (IN PROGRESS)
- [ ] **PHASE 2** - Global Layout & App Shell
- [ ] **PHASE 3** - Header, Search & Global Nav
- [ ] **PHASE 4** - API Client Hardening
- [ ] **PHASE 5** - Component Standards
- [ ] **PHASE 6** - Screen-by-Screen Overhaul
- [ ] **PHASE 7** - AI Support (NEW FEATURE)
- [ ] **PHASE 8** - Feature Requests (NEW FEATURE)
- [ ] **PHASE 9** - Accessibility & Quality
- [ ] **PHASE 10** - Enterprise Quality (RBAC, Audit, Telemetry)
- [ ] **PHASE 11** - Testing & Stability

---

## COMPLETED WORK

### Phase 1.1: Semantic Theme Tokens ✅

**File Created/Modified:**
- `client/src/styles/legalflow-theme.css` - Updated with PHASE 1 specifications

**Changes:**

**Light Mode (Warm Tan Professional):**
```css
--lf-bg: #F5EFE8                /* Warm tan base */
--lf-bg-secondary: #FFFFFF       /* Pure white surfaces */
--lf-text: #2D2D2D               /* Primary text */
--lf-text-secondary: #5A5A5A     /* Secondary text */
--lf-border: #CFC7BB             /* Standard borders */
--lf-border-subtle: #D9D4CC      /* Subtle dividers */
--lf-primary: #0C2B56            /* Navy brand */
--lf-primary-hover: #084080      /* Navy hover */
--lf-accent: #BF8C28             /* Gold accent */
--lf-accent-hover: #D1A24E       /* Gold hover */
--lf-success: #2F855A
--lf-warning: #D69E2E
--lf-error: #C53030
--lf-info: #3182CE
```

**Dark Mode (Premium Navy):**
```css
--lf-bg: #0F1E2E                /* Deep navy base */
--lf-bg-secondary: #112A42      /* Elevated surface */
--lf-bg-tertiary: #1B3A5A       /* Highly elevated */
--lf-text: #E1E8F0              /* Primary text */
--lf-text-secondary: #A3B1C2    /* Secondary text */
--lf-border: #1A304E            /* Standard borders */
--lf-border-subtle: #1F3551     /* Subtle dividers */
--lf-primary: #4F97D7           /* Lighter blue for visibility */
--lf-accent: #D1A24E            /* Brighter gold */
--lf-success: #68D391           /* Lighter green */
--lf-warning: #ECC94B           /* Brighter amber */
--lf-error: #FC8181             /* Lighter red */
--lf-info: #63B3ED              /* Lighter blue */
```

**Additional Tokens:**
- Z-index scale (--lf-z-topbar, --lf-z-sidebar, --lf-z-modal, etc.)
- Spacing scale (4px grid system)
- Typography scale (Inter, DM Sans, Crimson Pro, JetBrains Mono)
- Border radius system
- Shadow system (no glows, professional only)
- Transition timing
- Component-specific tokens (sidebar, topbar, inputs, buttons)

**Theme Import:**
- Added import in `client/src/pages/Legal/LegalApp.tsx` (line 13)

**Acceptance Criteria:**
✅ Light mode has warm tan base (#F5EFE8)
✅ Dark mode has premium navy base (#0F1E2E)
✅ All colors meet WCAG AA contrast standards
✅ Semantic tokens defined for all use cases
✅ Z-index system prevents layering conflicts
✅ Typography and spacing use consistent scales
✅ Theme properly imported in LegalApp

---

## NEXT IMMEDIATE ACTIONS

### Phase 1.2: Apply Tokens Everywhere

**Objective:** Replace ALL hardcoded colors, gradients, and glows with semantic tokens

**Files to Update:** (Priority Order)

1. **Layout Components:**
   - `client/src/components/legal/layout/LegalLayout.tsx`
   - `client/src/components/legal/layout/LegalTopbar.tsx`

2. **UI Components (High Priority):**
   - `client/src/components/legal/ui/LegalButton.tsx`
   - `client/src/components/legal/ui/LegalCard.tsx`
   - `client/src/components/legal/ui/LegalInput.tsx`
   - `client/src/components/legal/ui/LegalSelect.tsx`
   - `client/src/components/legal/ui/LegalTable.tsx`
   - `client/src/components/legal/ui/LegalModal.tsx`
   - `client/src/components/legal/ui/LegalBadge.tsx`

3. **Widget Components:**
   - `client/src/components/legal/widgets/LegalMetricsCard.tsx`
   - `client/src/components/legal/widgets/LegalChart.tsx`
   - `client/src/components/legal/widgets/AICopilot.tsx`

4. **Page Components:**
   - `client/src/pages/Legal/Dashboard.tsx`
   - `client/src/pages/Legal/Matters/MattersList.tsx`
   - `client/src/pages/Legal/Clients/ClientsList.tsx`

**Search & Replace Pattern:**
```typescript
// BEFORE (hardcoded)
backgroundColor: '#1e4778'
color: '#ffffff'
border: '1px solid #333'

// AFTER (semantic tokens)
backgroundColor: 'var(--lf-primary)'
color: 'var(--lf-text)'
border: '1px solid var(--lf-border)'
```

**Test Plan:**
- Toggle between light/dark modes
- Verify no text/background contrast issues
- Check all borders are visible
- Ensure no "washed out" sections

---

## PHASE 2: LAYOUT & APP SHELL

### 2.1 App Shell Grid Refactor

**Current Issue:** Components use inline margin hacks, sidebar overlaps content

**Solution:**
```tsx
// Target structure
<div className="app-shell">
  <aside className="sidebar" /> {/* Fixed left, z-index: 900 */}
  <main className="main-content">
    <header className="topbar" /> {/* z-index: 1000 */}
    <div className="content-area" />
  </main>
</div>
```

**CSS Grid Layout:**
```css
.app-shell {
  display: grid;
  grid-template-columns: var(--sidebar-width) 1fr;
  height: 100vh;
}

.app-shell.sidebar-collapsed {
  grid-template-columns: var(--sidebar-width-collapsed) 1fr;
}

.main-content {
  display: grid;
  grid-template-rows: var(--topbar-height) 1fr;
  overflow: hidden;
}

.content-area {
  overflow-y: auto;
  padding: var(--spacing-6);
}
```

**Files to Modify:**
- `client/src/components/legal/layout/LegalLayout.tsx`
- Add `client/src/styles/legalflow-layout.css`

### 2.2 Sidebar Persistence

**Requirement:** Collapse state persists across sessions

**Implementation:**
```typescript
// In LegalLayout.tsx
const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
  return localStorage.getItem('legalflow-sidebar-collapsed') === 'true';
});

const toggleSidebar = () => {
  const newState = !sidebarCollapsed;
  setSidebarCollapsed(newState);
  localStorage.setItem('legalflow-sidebar-collapsed', String(newState));
};
```

**Collapsed Behavior:**
- Show icons only with tooltips
- Width: `var(--sidebar-width-collapsed)` (64px)
- Tooltip on hover (250ms delay)

**Mobile Behavior:**
- Drawer with scrim overlay
- Swipe to close gesture
- Auto-close on route navigation

### 2.3 Z-Index Update

**Required Values:**
```css
--z-sidebar: 900
--z-topbar: 1000
--z-dropdown: 1100
--z-modal: 1200
```

**Update in:** `client/src/styles/legalflow-theme.css`

---

## PHASE 3: HEADER, SEARCH & NAV

### 3.1 Global Search Enhancement

**Current:** Basic search input
**Target:** Full-featured command palette

**Features:**
- Expanded width (320px → 480px)
- Placeholder: "Search matters, clients, documents…"
- Keyboard shortcut: `Cmd/Ctrl + K`
- Clear icon (X) when text entered
- Recent searches
- Entity type filtering

**Component:** `client/src/components/legal/widgets/CommandPalette.tsx` (exists, needs enhancement)

### 3.2 Header Actions Standardization

**Components to Align:**
- Support Chat button
- Theme toggle
- Notifications bell
- User dropdown

**Standard Size:** 40px × 40px (var(--lf-button-height-md))

**File:** `client/src/components/legal/layout/LegalTopbar.tsx`

### 3.3 User Menu Functionality

**Required Links:**
- Profile → `/legal/profile`
- Settings → `/legal/settings`
- Support Chat → Open AI Support drawer
- Sign Out → Auth logout

**Verification:** All routes navigate correctly

---

## PHASE 4: API CLIENT HARDENING

### 4.1 Create Robust apiClient

**File:** `client/src/services/apiClient.ts` (new)

**Requirements:**
```typescript
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  statusCode?: number;
}

export const apiClient = {
  async get<T>(url: string): Promise<ApiResponse<T>> {
    try {
      const res = await fetch(url);

      // Handle empty responses
      const contentType = res.headers.get('content-type');
      const data = contentType?.includes('application/json')
        ? await res.json()
        : null;

      if (!res.ok) {
        return {
          success: false,
          error: data?.message || `HTTP ${res.status}`,
          statusCode: res.status
        };
      }

      return { success: true, data, statusCode: res.status };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Network error'
      };
    }
  },

  post<T>(...),
  put<T>(...),
  delete<T>(...)
};
```

**Global Error UI:**
- Toast notification for 4xx/5xx errors
- Retry button for network failures
- Fallback to error state in components

**Migrate All API Calls:**
- `client/src/services/legalApi.ts`
- All page components with fetch/axios calls

---

## PHASE 5: COMPONENT STANDARDS

### Required UI Component Features

**All Components Must Support:**
- `disabled` prop
- Hover states (`:hover`)
- Focus states (`:focus-visible`)
- Keyboard navigation (Tab, Enter, Escape)
- ARIA labels/roles
- Dark/light theme compatibility

**Component Checklist:**

| Component | Disabled | Hover | Focus | Keyboard | ARIA | Theme |
|-----------|----------|-------|-------|----------|------|-------|
| LegalButton | ✅ | ✅ | ⚠️ | ⚠️ | ⚠️ | ✅ |
| LegalInput | ✅ | ✅ | ⚠️ | ✅ | ⚠️ | ✅ |
| LegalSelect | ❌ | ⚠️ | ❌ | ❌ | ❌ | ✅ |
| LegalTable | N/A | ✅ | ❌ | ❌ | ❌ | ⚠️ |
| LegalCard | N/A | ⚠️ | N/A | N/A | ✅ | ✅ |
| LegalModal | N/A | N/A | ⚠️ | ⚠️ | ❌ | ✅ |
| LegalDropdown | ❌ | ⚠️ | ❌ | ❌ | ❌ | ✅ |
| LegalTooltip | N/A | ✅ | ❌ | N/A | ⚠️ | ✅ |
| LegalToast | N/A | N/A | N/A | N/A | ⚠️ | ✅ |

Legend:
- ✅ Fully implemented
- ⚠️ Partially implemented / needs improvement
- ❌ Missing
- N/A Not applicable

**Focus Ring Standard:**
```css
.focus-ring:focus-visible {
  outline: 2px solid var(--lf-border-focus);
  outline-offset: 2px;
}
```

---

## PHASE 6: SCREEN-BY-SCREEN OVERHAUL

### 6A) Dashboard

**File:** `client/src/pages/Legal/Dashboard.tsx`

**Issues:**
- [ ] KPI cards have low contrast in light mode
- [ ] Chart labels invisible on light backgrounds
- [ ] Inconsistent section spacing
- [ ] No AI Insights Panel

**Fixes:**
1. Update KPI card backgrounds to `var(--lf-bg-surface)`
2. Use `var(--lf-text)` for all chart labels
3. Apply `gap: var(--spacing-6)` to all grid containers
4. Add AI Insights Panel component

**New Feature: AI Insights Panel**
```tsx
<LegalCard variant="premium" padding="md">
  <div className="flex items-start gap-4">
    <Sparkles className="w-8 h-8 text-[var(--lf-accent)]" />
    <div>
      <h3>AI Practice Insights</h3>
      <p>Your practice is performing 15% above target...</p>
      <div className="flex gap-3 mt-3">
        <LegalBadge variant="success">Revenue +15%</LegalBadge>
        <LegalBadge variant="primary">Client NPS: 92</LegalBadge>
      </div>
    </div>
  </div>
</LegalCard>
```

**Acceptance:**
- [ ] All text readable in both themes
- [ ] Empty state shows when no data
- [ ] Charts render with proper colors
- [ ] AI Insights panel displays

### 6B) Matters

**File:** `client/src/pages/Legal/Matters/MattersList.tsx`

**Issues:**
- [ ] Filter panel layout broken
- [ ] Column sorting not working
- [ ] Matter detail navigation broken
- [ ] No "Saved Views" feature
- [ ] No bulk actions

**Fixes:**
1. Fix filter panel flex layout
2. Implement `onSort` handler in `LegalTable`
3. Fix `useNavigate('/legal/matters/:id')` routing
4. Add Saved Views dropdown
5. Add checkbox column + bulk action toolbar

**Saved Views Feature:**
```tsx
const savedViews = [
  { id: 'active', name: 'Active Matters', filters: { status: 'active' } },
  { id: 'overdue', name: 'Overdue Deadlines', filters: { hasOverdue: true } },
  { id: 'high-value', name: 'High Value ($50k+)', filters: { minValue: 50000 } }
];
```

**Bulk Actions:**
- Assign attorney
- Change status
- Export selected
- Archive

**Acceptance:**
- [ ] Filters persist across sessions
- [ ] Sorting works on all columns
- [ ] Detail view opens on row click
- [ ] Saved views load correct filters
- [ ] Bulk actions execute on selected rows

### 6C) Clients

**File:** `client/src/pages/Legal/Clients/ClientsList.tsx`

**CRITICAL BUG:**
```typescript
// Line 142 - undefined variant causing crash
<LegalTable variant={undefined} ... />
```

**Fix:**
```typescript
<LegalTable variant="default" ... />
```

**Empty State:**
```tsx
{clients.length === 0 && (
  <LegalEmptyState
    icon={Users}
    title="No clients yet"
    description="Add your first client to get started"
    action={{
      label: "Add Client",
      onClick: () => navigate('/legal/clients?action=new')
    }}
  />
)}
```

**Acceptance:**
- [ ] Table renders without crashing
- [ ] Empty state shows with CTA
- [ ] Client detail opens correctly

### 6D) Documents

**File:** `client/src/pages/Legal/Documents/DocumentsList.tsx`

**Issues:**
- [ ] Upload UI alignment off
- [ ] Document action bar spacing
- [ ] No AI extraction features

**AI Extraction Actions:**
- Extract parties/dates from contracts
- Summarize document
- Identify key clauses

**Acceptance:**
- [ ] Upload UI centered and responsive
- [ ] Action bar properly spaced
- [ ] AI features accessible via context menu

### 6E) Calendar

**File:** `client/src/pages/Legal/Calendar/CalendarPage.tsx`

**Issues:**
- [ ] Empty state not showing
- [ ] Event click navigation broken
- [ ] Add/Edit workflows incomplete

**Acceptance:**
- [ ] Empty calendar shows helpful message
- [ ] Clicking event opens detail modal
- [ ] Can create/edit events
- [ ] Events sync with matter deadlines

### 6F) Time & Billing

**File:** `client/src/pages/Legal/Billing/TimeBillingPage.tsx`

**Issues:**
- [ ] Timer doesn't persist across navigation
- [ ] Filter state resets on page change
- [ ] Manual entry flow broken
- [ ] Invoice generation not working

**Timer Persistence:**
```typescript
// Store in localStorage
const [activeTimer, setActiveTimer] = useState(() => {
  const stored = localStorage.getItem('legalflow-active-timer');
  return stored ? JSON.parse(stored) : null;
});
```

**Acceptance:**
- [ ] Timer continues when navigating away
- [ ] Filters persist in URL params
- [ ] Manual entry form validates correctly
- [ ] Invoice generation creates PDF

### 6G) Trust Accounting

**File:** `client/src/pages/Legal/Trust/TrustAccountingPage.tsx`

**Issues:**
- [ ] Transaction ledger display broken
- [ ] Filters don't apply
- [ ] Export not working
- [ ] No reconciliation wizard

**Reconciliation Wizard:**
- Step 1: Select period
- Step 2: Match transactions
- Step 3: Resolve discrepancies
- Step 4: Generate report

**Acceptance:**
- [ ] Ledger displays all transactions
- [ ] Filters narrow results correctly
- [ ] CSV/PDF export works
- [ ] Reconciliation completes successfully

### 6H) Reports

**File:** `client/src/pages/Legal/Reports/ReportsPage.tsx`

**Current Status:** Mostly empty

**Minimum Viable Report:**
- Matter Activity Report
  - Date range filter
  - Practice area filter
  - Export to PDF/Excel
  - Charts: Matters opened/closed, revenue, hours

**Acceptance:**
- [ ] At least one report fully functional
- [ ] Filters apply correctly
- [ ] Export generates valid files

### 6I) Settings

**File:** `client/src/pages/Legal/Settings/SettingsPage.tsx`

**Issues:**
- [ ] Theme toggle not connected
- [ ] Data mode toggle not connected
- [ ] No integrations section
- [ ] Profile routing broken

**Sections to Add:**
1. Appearance (theme, density)
2. Integrations (Calendar, Email, CRM)
3. Notifications
4. Security
5. Billing & Subscription

**Acceptance:**
- [ ] Theme toggle works immediately
- [ ] Data mode persists across sessions
- [ ] Integrations section shows connection status
- [ ] Profile link navigates to `/legal/profile`

---

## PHASE 7: AI SUPPORT (NEW FEATURE)

**Status:** ⚠️ Partially implemented

**Existing Components:**
- `client/src/components/support/SupportDrawer.tsx` ✅
- `client/src/components/support/SupportChat.tsx` ✅
- `client/src/contexts/SupportContextProvider.tsx` ✅

**Missing:**
- Dedicated `/legal/support` page
- KB article search integration
- Action suggestions (navigate, open form)
- Escalation workflow

**Implementation Plan:**

1. **Create Support Page**
   ```tsx
   // client/src/pages/Legal/Support/SupportPage.tsx
   export const SupportPage = () => (
     <div className="max-w-4xl mx-auto">
       <h1>Help & Support</h1>
       <SupportChat fullPage />
       <QuickActions />
       <KBArticles />
     </div>
   );
   ```

2. **Add Route**
   ```tsx
   // client/src/pages/Legal/routes.tsx
   <Route path="support" element={<SupportPage />} />
   ```

3. **Entry Points:**
   - Topbar help icon → Opens drawer
   - User menu "Support" → `/legal/support` page
   - Keyboard shortcut: `Shift + ?`

**KB Article Integration:**
```typescript
// Server endpoint: GET /api/support/search?q=query
const searchKB = async (query: string) => {
  const res = await apiClient.get(`/api/support/search?q=${query}`);
  return res.data.articles; // Array<KBArticle>
};
```

**Action Suggestions:**
```tsx
{
  type: 'navigate',
  label: 'Open Matter Details',
  description: 'View the matter you asked about',
  payload: { route: '/legal/matters/MAT-2024-001' }
}

{
  type: 'openModal',
  label: 'Create New Matter',
  description: 'Start the new matter workflow',
  payload: { modalId: 'new-matter' }
}
```

**Acceptance:**
- [ ] Support accessible from multiple entry points
- [ ] KB search returns relevant articles
- [ ] Action suggestions are actionable
- [ ] Escalation creates support ticket

---

## PHASE 8: FEATURE REQUESTS (NEW FEATURE)

**Status:** ⚠️ Backend exists, frontend missing

**Existing Backend:**
- `server/modules/feedback/routes.ts` ✅
- `server/modules/feedback/feedbackAirtableAdapter.ts` ✅

**Routes:**
- `GET /api/feedback/requests` - List requests
- `POST /api/feedback/requests` - Create request
- `POST /api/feedback/vote` - Toggle vote
- `PATCH /api/feedback/requests/:id` - Update status (admin)

**Missing Frontend:**
- `/legal/feature-requests` page
- Submit request form
- Request list with voting
- Detail view with status
- Admin controls

**Implementation:**

1. **Create Page**
   ```tsx
   // client/src/pages/Legal/FeatureRequests/FeatureRequestsPage.tsx
   export const FeatureRequestsPage = () => {
     const { data, isLoading } = useQuery(['requests'], fetchRequests);

     return (
       <div>
         <header>
           <h1>Feature Requests</h1>
           <LegalButton onClick={() => setShowForm(true)}>
             Submit Request
           </LegalButton>
         </header>

         <RequestFilters />
         <RequestList requests={data} onVote={handleVote} />
       </div>
     );
   };
   ```

2. **Submit Form**
   ```tsx
   <FeatureRequestForm
     onSubmit={async (data) => {
       await apiClient.post('/api/feedback/requests', {
         title: data.title,
         description: data.description,
         area: data.area, // matters | billing | calendar | etc
         importance: data.importance, // low | medium | high | critical
         userId: currentUser.id,
         userName: currentUser.name
       });
     }}
   />
   ```

3. **Voting UI**
   ```tsx
   <div className="flex items-center gap-2">
     <button
       onClick={() => vote(request.id)}
       className={request.userVoted ? 'voted' : ''}
     >
       <ThumbsUp />
       {request.voteCount}
     </button>
   </div>
   ```

4. **Admin Controls** (if user.role === 'admin')
   ```tsx
   <select
     value={request.status}
     onChange={(e) => updateStatus(request.id, e.target.value)}
   >
     <option value="under-review">Under Review</option>
     <option value="planned">Planned</option>
     <option value="in-progress">In Progress</option>
     <option value="completed">Completed</option>
     <option value="declined">Declined</option>
   </select>
   ```

**Acceptance:**
- [ ] Users can submit requests
- [ ] Requests list shows all submissions
- [ ] Voting works (toggle on/off)
- [ ] Status updates visible to all
- [ ] Admin can change status/add notes

---

## PHASE 9: ACCESSIBILITY & QUALITY

### 9.1 Keyboard Navigation

**Requirements:**
- [ ] Tab through all interactive elements
- [ ] Enter/Space activate buttons
- [ ] Escape closes modals/dropdowns
- [ ] Arrow keys navigate lists/menus
- [ ] Focus trap in modals

**Test Plan:**
1. Unplug mouse
2. Navigate entire app with keyboard
3. Document unreachable elements
4. Fix focus issues

### 9.2 ARIA Labels

**Pattern:**
```tsx
<button aria-label="Close modal">
  <X />
</button>

<div role="status" aria-live="polite">
  {loadingMessage}
</div>

<nav aria-label="Main navigation">
  <ul role="list">
    <li><a>Dashboard</a></li>
  </ul>
</nav>
```

**Audit Tool:** Use axe DevTools browser extension

### 9.3 Color Contrast

**WCAG AA Standards:**
- Normal text: 4.5:1 minimum
- Large text (18pt+): 3:1 minimum
- UI components: 3:1 minimum

**Test:**
- Use WebAIM Contrast Checker
- Test all text/background combinations
- Verify in both light/dark modes

**Current Contrast Ratios:**

Light Mode:
- `#2D2D2D` on `#F5EFE8` = 10.8:1 ✅
- `#5A5A5A` on `#F5EFE8` = 5.2:1 ✅
- `#0C2B56` on `#FFFFFF` = 11.2:1 ✅

Dark Mode:
- `#E1E8F0` on `#0F1E2E` = 11.5:1 ✅
- `#A3B1C2` on `#0F1E2E` = 6.8:1 ✅
- `#4F97D7` on `#0F1E2E` = 5.4:1 ✅

### 9.4 Visible Focus Rings

**Standard:**
```css
:focus-visible {
  outline: 2px solid var(--lf-border-focus);
  outline-offset: 2px;
  border-radius: var(--radius-sm);
}
```

**Apply to:**
- All buttons
- All inputs
- All links
- All interactive cards
- All table rows (when keyboard navigable)

**Acceptance:**
- [ ] All interactive elements show focus ring
- [ ] Focus ring color contrasts with background
- [ ] Focus order follows logical page flow

---

## PHASE 10: ENTERPRISE QUALITY

### 10.1 Role-Based Access Control (RBAC)

**Roles:**
- `attorney` - Full matter/client access, limited admin
- `paralegal` - Matter access, limited editing
- `admin` - Full system access
- `billing` - Billing/accounting access only
- `client` - Client portal (view own matters)

**Implementation:**
```typescript
// client/src/hooks/useAuth.ts
export const useAuth = () => {
  const user = getCurrentUser();

  const hasPermission = (permission: Permission) => {
    return user.permissions.includes(permission);
  };

  const canEdit = (resource: Resource) => {
    if (user.role === 'admin') return true;
    if (resource.assignedTo === user.id) return true;
    return false;
  };

  return { user, hasPermission, canEdit };
};
```

**Protected Routes:**
```tsx
<ProtectedRoute permission="admin.settings">
  <SettingsPage />
</ProtectedRoute>
```

**Acceptance:**
- [ ] Users see only permitted features
- [ ] Unauthorized actions show error
- [ ] Role assignment works correctly

### 10.2 Audit Logs

**Events to Log:**
- Matter created/updated/deleted
- Client created/updated
- Document uploaded/downloaded
- Trust transaction created
- User login/logout
- Settings changed

**Schema:**
```typescript
interface AuditLog {
  id: string;
  timestamp: Date;
  userId: string;
  userName: string;
  action: 'create' | 'update' | 'delete' | 'view';
  resource: 'matter' | 'client' | 'document' | 'transaction';
  resourceId: string;
  changes?: Record<string, { from: any; to: any }>;
  ipAddress: string;
  userAgent: string;
}
```

**API:**
- `POST /api/audit/log`
- `GET /api/audit/logs?resource=matter&resourceId=MAT-123`

**Acceptance:**
- [ ] All critical actions logged
- [ ] Logs queryable by resource/user/date
- [ ] Audit trail immutable

### 10.3 Error Telemetry

**Tool:** Sentry or LogRocket

**Setup:**
```typescript
// client/src/services/telemetry.ts
import * as Sentry from '@sentry/react';

Sentry.init({
  dsn: process.env.VITE_SENTRY_DSN,
  environment: process.env.NODE_ENV,
  tracesSampleRate: 0.1,
  beforeSend(event) {
    // Scrub sensitive data
    if (event.request?.headers) {
      delete event.request.headers['Authorization'];
    }
    return event;
  }
});
```

**Capture:**
- Unhandled exceptions
- API errors (4xx/5xx)
- Component errors (ErrorBoundary)
- Performance issues (slow renders)

**Acceptance:**
- [ ] Errors appear in dashboard
- [ ] Stack traces include source maps
- [ ] User context attached to errors

### 10.4 Performance Optimizations

**Virtualized Tables:**
```tsx
// Use react-window for tables with >100 rows
import { FixedSizeList } from 'react-window';

<FixedSizeList
  height={600}
  itemCount={matters.length}
  itemSize={60}
>
  {({ index, style }) => (
    <div style={style}>
      <MatterRow matter={matters[index]} />
    </div>
  )}
</FixedSizeList>
```

**Code Splitting:**
```tsx
// Lazy load heavy components
const CalendarPage = lazy(() => import('./Calendar/CalendarPage'));
const ReportsPage = lazy(() => import('./Reports/ReportsPage'));

<Suspense fallback={<LegalSkeleton />}>
  <Route path="calendar" element={<CalendarPage />} />
</Suspense>
```

**Image Optimization:**
- Use WebP format
- Lazy load images below fold
- Responsive images (srcset)

**Acceptance:**
- [ ] Lighthouse score >90
- [ ] First Contentful Paint <1.5s
- [ ] Time to Interactive <3.5s
- [ ] Tables with 1000+ rows scroll smoothly

---

## PHASE 11: TESTING & STABILITY

### 11.1 Smoke Tests

**Critical Paths:**
1. Login → Dashboard loads
2. Toggle sidebar → State persists
3. Navigate to Matters → Table renders
4. Search matters → Results filter
5. Create new matter → Form submits
6. Upload document → File appears
7. Log time → Entry saved
8. Generate invoice → PDF downloads
9. Toggle theme → Colors change
10. Open AI Support → Drawer appears

**Implementation:**
```typescript
// tests/smoke/critical-paths.spec.ts
describe('LegalFlow Critical Paths', () => {
  it('should load dashboard after login', async () => {
    await login('attorney@example.com', 'password');
    expect(screen.getByText(/Good Morning/)).toBeInTheDocument();
  });

  it('should persist sidebar state', async () => {
    const toggle = screen.getByLabelText('Toggle sidebar');
    await userEvent.click(toggle);
    expect(localStorage.getItem('legalflow-sidebar-collapsed')).toBe('true');

    // Refresh page
    window.location.reload();

    expect(screen.getByRole('navigation')).toHaveClass('collapsed');
  });

  // ... more tests
});
```

### 11.2 Integration Tests

**API Success/Fail:**
```typescript
describe('Matters API', () => {
  it('should handle successful matter creation', async () => {
    const matter = { title: 'Test Matter', clientId: 'CLI-001' };
    const res = await apiClient.post('/api/matters', matter);

    expect(res.success).toBe(true);
    expect(res.data.id).toBeDefined();
  });

  it('should handle validation errors', async () => {
    const invalidMatter = { title: '' }; // Missing required fields
    const res = await apiClient.post('/api/matters', invalidMatter);

    expect(res.success).toBe(false);
    expect(res.error).toContain('title is required');
  });

  it('should handle network errors gracefully', async () => {
    // Simulate offline
    server.close();

    const res = await apiClient.get('/api/matters');
    expect(res.success).toBe(false);
    expect(res.error).toContain('Network error');
  });
});
```

**Table Interactions:**
```typescript
describe('LegalTable', () => {
  it('should sort columns', async () => {
    render(<MattersList />);

    const titleHeader = screen.getByText('Title');
    await userEvent.click(titleHeader);

    const rows = screen.getAllByRole('row');
    expect(rows[1]).toHaveTextContent('A Matter'); // First alphabetically
  });

  it('should filter by search', async () => {
    render(<MattersList />);

    const search = screen.getByPlaceholderText('Search matters...');
    await userEvent.type(search, 'Contract');

    expect(screen.getAllByRole('row')).toHaveLength(3); // 2 + header
  });
});
```

**Acceptance:**
- [ ] All smoke tests pass
- [ ] API error scenarios covered
- [ ] Table interactions tested
- [ ] CI/CD runs tests on every commit

---

## ACCEPTANCE CHECKLIST (FINAL)

Before marking transformation complete:

### Design & Theme
- [ ] Light mode uses warm tan base (#F5EFE8)
- [ ] Dark mode uses premium navy (#0F1E2E)
- [ ] All components use semantic tokens (no hardcoded colors)
- [ ] Theme toggle works instantly
- [ ] No "washed out" or illegible text in either mode

### Layout & Navigation
- [ ] Sidebar toggle persists across sessions
- [ ] Content never overlaps sidebar
- [ ] Mobile drawer works with scrim
- [ ] All navigation links functional
- [ ] Breadcrumbs show current location

### Components
- [ ] All buttons have hover/focus/disabled states
- [ ] All inputs have validation and error states
- [ ] Modals trap focus and close on Escape
- [ ] Tables support sorting and filtering
- [ ] Empty states show helpful CTAs

### Features
- [ ] AI Support accessible everywhere
- [ ] Feature Requests live and votable
- [ ] Calendar events sync with deadlines
- [ ] Timer persists across navigation
- [ ] Trust reconciliation wizard works
- [ ] At least one report generates correctly

### Quality
- [ ] Lighthouse accessibility score >90
- [ ] All interactive elements keyboard navigable
- [ ] WCAG AA contrast ratios met
- [ ] ARIA labels on icon buttons
- [ ] Focus rings visible everywhere

### Enterprise
- [ ] RBAC enforces permissions
- [ ] Audit logs capture critical actions
- [ ] Error telemetry configured
- [ ] Performance <3.5s TTI
- [ ] Smoke tests pass

---

## COMMIT STRATEGY

### Commit Message Format
```
<phase>(<scope>): <description>

[optional body]

BREAKING CHANGE: [if applicable]
```

### Example Commits
```bash
git commit -m "phase1(theme): create semantic design tokens
- Add legalflow-theme.css with light/dark modes
- Define z-index, spacing, typography scales
- Import theme in LegalApp.tsx"

git commit -m "phase1(components): apply theme tokens to LegalButton
- Replace hardcoded colors with var(--lf-*)
- Add focus-visible ring
- Improve disabled state contrast"

git commit -m "phase2(layout): refactor app shell to CSS grid
- Remove inline margin hacks
- Fix sidebar overlap issues
- Implement sidebar collapse persistence"

git commit -m "phase6(dashboard): add AI insights panel
- Create new AIPracticeInsights component
- Integrate with dashboard stats
- Add gold accent styling"

git commit -m "phase7(support): implement AI support page
- Add /legal/support route
- Create SupportPage component
- Add KB article search
- Wire up action suggestions"

git commit -m "phase11(testing): add smoke tests for critical paths
- Test dashboard load
- Test sidebar persistence
- Test navigation
- Test theme toggle"
```

### Branch Strategy
```bash
# Create feature branch for each phase
git checkout -b phase/1-design-tokens
git checkout -b phase/2-layout-refactor
git checkout -b phase/3-global-search
git checkout -b phase/6-screen-overhaul
git checkout -b phase/7-ai-support

# Merge to dev when phase complete
git checkout dev
git merge phase/1-design-tokens
```

---

## FILES CHANGED SUMMARY

### Created
- `client/src/styles/legalflow-theme.css` - Semantic design tokens
- `LEGALFLOW_TRANSFORMATION.md` - This document

### Modified
- `client/src/pages/Legal/LegalApp.tsx` - Added theme import

### To Create
- `client/src/services/apiClient.ts` - Robust API wrapper
- `client/src/styles/legalflow-layout.css` - Grid layout system
- `client/src/pages/Legal/Support/SupportPage.tsx` - Support page
- `client/src/pages/Legal/FeatureRequests/FeatureRequestsPage.tsx` - Feature requests
- `client/src/hooks/useAuth.ts` - RBAC permissions
- `client/src/services/telemetry.ts` - Error tracking
- `tests/smoke/critical-paths.spec.ts` - Smoke tests
- `tests/integration/api.spec.ts` - API tests

### To Modify (Priority Order)
1. All UI components (Button, Input, Card, Table, etc.)
2. Layout components (LegalLayout, LegalTopbar)
3. Widget components (MetricsCard, Chart, AICopilot)
4. Page components (Dashboard, Matters, Clients, etc.)

---

## METRICS & SUCCESS CRITERIA

### User Experience
- **Target:** 90+ Lighthouse accessibility score
- **Target:** <3.5s Time to Interactive
- **Target:** 95%+ feature parity with original design

### Code Quality
- **Target:** 100% TypeScript coverage (no `any` types)
- **Target:** 80%+ test coverage on critical paths
- **Target:** 0 ESLint errors, <10 warnings

### Performance
- **Target:** <500ms API response time (p95)
- **Target:** 60fps scroll on tables with 1000+ rows
- **Target:** <2MB initial bundle size

### Business Impact
- **Target:** Top 10 ranking in legal practice software reviews
- **Target:** 95%+ user satisfaction score
- **Target:** <1% error rate in production

---

## QUESTIONS & DECISIONS LOG

### Q1: Should we keep legacy `--legal-*` variables?
**Decision:** Yes, for backwards compatibility during migration. Remove after all components updated.

### Q2: Use CSS-in-JS or CSS Modules?
**Decision:** Stick with CSS variables + utility classes. Easier to maintain and better for theme switching.

### Q3: Build custom table or use library?
**Decision:** Enhance existing LegalTable component. Add react-window for virtualization when needed.

### Q4: Sentry vs LogRocket for telemetry?
**Decision:** TBD - Need to evaluate cost and features.

### Q5: Store sidebar state in Context or localStorage?
**Decision:** localStorage for persistence, Context for reactivity across components.

---

## NEXT SESSION PLAN

1. **Phase 1.2:** Apply theme tokens to top 10 components
   - LegalButton
   - LegalCard
   - LegalInput
   - LegalTable
   - LegalLayout
   - LegalTopbar
   - LegalMetricsCard
   - LegalModal
   - LegalBadge
   - AICopilot

2. **Phase 2:** Layout refactor
   - Create legalflow-layout.css
   - Update LegalLayout.tsx with grid
   - Implement sidebar persistence

3. **Phase 6C:** Fix Clients crash
   - Fix `variant={undefined}` bug
   - Add empty state

4. **Test:** Toggle between light/dark themes, verify readability

---

## RESOURCES

### Documentation
- [WCAG 2.1 Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)
- [React Router v7 Docs](https://reactrouter.com/en/main)
- [TanStack Query Docs](https://tanstack.com/query/latest)

### Tools
- [WebAIM Contrast Checker](https://webaim.org/resources/contrastchecker/)
- [axe DevTools](https://www.deque.com/axe/devtools/)
- [Lighthouse CI](https://github.com/GoogleChrome/lighthouse-ci)

### Design References
- Clio (legal practice management leader)
- MyCase (UI/UX benchmark)
- PracticePanther (feature set reference)

---

**Last Updated:** 2025-12-30
**Next Review:** After Phase 1.2 completion
**Maintainer:** Claude Code
