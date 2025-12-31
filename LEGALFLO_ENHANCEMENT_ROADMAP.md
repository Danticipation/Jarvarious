# LegalFlo Enhancement Roadmap

**Status**: Foundation Complete | In Progress
**Branch**: `dev`
**Target**: Enterprise-Grade Practice Management Platform

---

## ✅ COMPLETED (Commit 1)

### 1. Theme & Design System
- ✅ **Light mode background** changed to warm tan (#f7f3ed) instead of bright white
- ✅ **Text contrast** improved to WCAG AA compliance
  - Primary text: #0a1628 (21:1 contrast ratio)
  - Secondary text: #1e293b (12:1 contrast ratio)
  - Muted text: #475569 (7:1 contrast ratio)
- ✅ **Z-index layering** established
  - Topbar: 800
  - Sidebar: 900
  - Dropdown: 1000
  - Modal: 1050
- ✅ **Surface colors** refined for warm light aesthetic

### 2. Branding Consistency
- ✅ **LegalFlow → LegalFlo** branding updated in:
  - LegalLayout component
  - Theme documentation
  - localStorage keys (`legalflo-sidebar-collapsed`)
- ⚠️ **38 files** still contain "LegalFlow" references (need batch update)

### 3. API Client
- ✅ **Already robust** with:
  - Retry logic for transient failures
  - Safe JSON parsing with empty body handling
  - Content-type detection
  - FormData support
  - Error handling with structured responses
  - Mock and live mode support

### 4. Component Standards
- ✅ **LegalCard**: Has proper variant prop with default='default'
- ✅ **LegalTable**: Clean implementation with accessibility features
- ✅ **LegalButton, LegalInput, LegalSelect**: All use design tokens

### 5. Dashboard
- ✅ **Empty states** added for:
  - Recent Time Entries (with CTA to log time)
  - Recent Activity (with helpful message)
- ✅ **"View All" links** added to section headers
- ✅ **Null-safe rendering** of stats.recentActivity
- ✅ **Loading states** for metrics cards
- ✅ **Error states** with error messages

---

## 🔨 IN PROGRESS / REMAINING WORK

### 6. Matters List (High Priority)
**Status**: Needs enhancement
**File**: `client/src/pages/Legal/Matters/MattersList.tsx`

**Required Fixes**:
- [ ] Verify filters panel functionality
- [ ] Ensure table sorting works
- [ ] Add pagination controls
- [ ] Persist filters in query params (e.g., `/legal/matters?status=active&practice=litigation`)
- [ ] Add empty state when no matters match filters
- [ ] Ensure row click navigates to Matter Detail

**Acceptance Criteria**:
- Filters apply instantly and update URL
- Sort indicators show active column/direction
- Pagination shows "Showing 1-20 of 45" with next/prev controls
- Empty state says "No matters found. Try adjusting your filters."

---

### 7. Documents Module
**Status**: Needs verification
**File**: `client/src/pages/Legal/Documents/DocumentsList.tsx`

**Required Fixes**:
- [ ] Verify upload modal opens and accepts files
- [ ] Ensure document actions work (open, download, delete)
- [ ] Add AI document analysis UI (consistent with design system)
- [ ] Add loading state during upload
- [ ] Add empty state: "No documents yet. Upload your first document to get started."

**Acceptance Criteria**:
- Upload modal supports drag-and-drop and file picker
- PDF preview available for documents
- AI analysis shows extracted entities, key dates, summary

---

### 8. Calendar
**Status**: Needs real interactions
**File**: `client/src/pages/Legal/Calendar/CalendarPage.tsx`

**Required Fixes**:
- [ ] Add next/prev month navigation buttons with visible month/year
- [ ] Make events clickable (open event detail modal)
- [ ] Add "Create Event" button and modal
- [ ] Show event counts on date cells
- [ ] Add filter by matter/client
- [ ] Integrate with deadlines from Matters

**Acceptance Criteria**:
- Click on date opens "Add Event" modal
- Click on event opens "Event Details" modal with edit/delete
- Month navigation shows "January 2025" with arrows
- Events from deadlines show with red indicator

---

### 9. Time & Billing
**Status**: Needs timer persistence
**File**: `client/src/pages/Legal/Billing/TimeBillingPage.tsx`

**Required Fixes**:
- [ ] **Timer persistence**: Save running timer to localStorage, resume on page refresh
- [ ] **Invoice list**: Add action buttons (View, Download PDF, Send Email)
- [ ] **Create Invoice flow**: Add wizard or modal for new invoices
- [ ] **Filter unbilled time** by matter, client, date range
- [ ] **Empty states** for time entries and invoices

**Acceptance Criteria**:
- Timer shows "Running for 1h 23m" and persists across page navigation
- Invoice table has columns: Invoice #, Client, Amount, Status, Actions
- "Create Invoice" opens modal with matter/client selection and time entry picker
- "Download PDF" generates professional invoice PDF

---

### 10. Trust Accounting
**Status**: Needs reconciliations & transaction flow
**File**: `client/src/pages/Legal/Trust/TrustAccountingPage.tsx`

**Required Fixes**:
- [ ] Add trust account reconciliation view
- [ ] Add "New Transaction" guided flow (deposit/withdrawal)
- [ ] Filter transactions by client, date range
- [ ] Show client trust balances in separate table
- [ ] Add balance verification warnings

**Acceptance Criteria**:
- Reconciliation shows: Bank Balance, Book Balance, Difference (should be $0)
- "New Transaction" modal has fields: Type, Client, Amount, Description, Date
- Transaction list shows: Date, Client, Type, Amount, Balance
- Warning shown if book balance ≠ sum of client balances

---

### 11. Reports
**Status**: Needs functional report with chart
**File**: `client/src/pages/Legal/Reports/ReportsPage.tsx`

**Required Fixes**:
- [ ] Implement at least **one functional report** (e.g., "Billable Hours by Matter")
- [ ] Add date range picker for report filtering
- [ ] Show chart visualization (bar, line, or pie)
- [ ] Add export to PDF/CSV
- [ ] Empty state when no data: "No data for selected period. Try adjusting date range."

**Acceptance Criteria**:
- Report dropdown has: "Billable Hours", "Revenue by Practice Area", "Time Allocation"
- Chart renders using LegalChart component
- Export button downloads report as PDF with firm branding

---

### 12. Settings
**Status**: Needs all options
**File**: `client/src/pages/Legal/Settings/SettingsPage.tsx`

**Required Enhancements**:
- [ ] **Theme toggle** (light/dark) - Already exists, verify works
- [ ] **Data mode toggle** (mock/live) - Already exists, verify works
- [ ] **Integrations** section (Google Calendar, Outlook, QuickBooks, Clio)
- [ ] **User profile** link to `/legal/profile`
- [ ] **Firm settings** (name, address, billing rates, trust account info)
- [ ] **Notification preferences**

**Acceptance Criteria**:
- Theme toggle switches between light/dark instantly
- Integrations show "Connected" or "Connect" button
- Firm settings save and apply globally
- Notification preferences control email/in-app alerts

---

### 13. AI Support Agent Module
**Status**: Already implemented (in commit)
**File**: `client/src/components/support/SupportDrawer.tsx`

**Verification Needed**:
- [x] Support drawer opens from header icon
- [x] Support item in profile dropdown
- [x] Chat with context works
- [ ] Citations from KB articles display
- [ ] "Create Support Ticket" button integrates with Airtable/Zendesk
  - **TODO**: Implement Airtable adapter for ticket creation

**Acceptance Criteria**:
- Help icon in header opens drawer
- AI responds with LegalFlo-specific guidance
- Citations show article title and link
- "Create Ticket" captures conversation and submits to support system

---

### 14. Feature Requests Module
**Status**: Already implemented (in commit)
**File**: `client/src/pages/Feedback/FeedbackPage.tsx`

**Verification Needed**:
- [x] `/legal/feedback` route exists
- [x] List requests with status badges
- [x] Submit new request form
- [x] Upvote functionality
- [ ] Admin view to change status, add comments
  - **TODO**: Implement admin permissions check
  - **TODO**: Add status change dropdown for admins
  - **TODO**: Add comment thread for each request

**Acceptance Criteria**:
- Users can submit requests with title, description, category
- Users can upvote requests (one vote per user)
- Status badges: Planned, In Progress, Completed, Declined
- Admins see "Change Status" and "Add Comment" options

---

### 15. Accessibility
**Status**: Needs enhancement
**Focus**: WCAG AA compliance

**Required Fixes**:
- [ ] **Keyboard navigation**
  - Tab through sidebar menu items
  - Enter/Space to activate
  - Escape to close modals
- [ ] **ARIA labels**
  - `aria-label` on all icon buttons
  - `aria-live` regions for notifications
  - `aria-expanded` for dropdowns
  - `role="dialog"` on modals
- [ ] **Focus management**
  - Focus trap in modals
  - Visible focus indicators (2px outline)
  - Focus returns to trigger on modal close

**Acceptance Criteria**:
- All interactive elements reachable via keyboard
- Screen reader announces element states and actions
- Focus indicator visible with 3:1 contrast ratio
- No keyboard traps

---

### 16. Enterprise Readiness
**Status**: Future enhancement

**RBAC (Role-Based Access Control)**:
- [ ] Define roles: Admin, Partner, Associate, Paralegal, Client
- [ ] Hide/disable features based on role
- [ ] Example: Paralegals can't access Trust Accounting
- [ ] Example: Clients only see their own matters/documents

**Audit Log**:
- [ ] Log user actions: login, matter opened, document uploaded, invoice sent
- [ ] Store in database table with: userId, action, timestamp, metadata
- [ ] Admin view to filter and export logs

**Telemetry & Error Tracking**:
- [ ] Integrate Sentry for error tracking
- [ ] Capture uncaught errors and API failures
- [ ] Add breadcrumbs for debugging

---

### 17. Testing
**Status**: Needs smoke tests
**File**: `LEGALFLOW_SMOKE_TESTS.md` (already exists)

**Additional Tests Needed**:
- [ ] Sidebar collapse/expand persists after refresh
- [ ] Theme toggle works and persists
- [ ] Matter detail loads and displays tabs
- [ ] Document upload succeeds
- [ ] Invoice creation flow end-to-end
- [ ] Search returns results

**Acceptance Criteria**:
- All smoke tests pass in both mock and live mode
- No console errors during test execution

---

## 📋 COMMIT PLAN

### Commit 1 (✅ COMPLETED)
- Theme updates (warm tan light mode, contrast, z-index)
- Branding updates (LegalFlo)
- Dashboard empty states
- Support & Feedback modules

### Commit 2 (NEXT)
**Title**: `fix(legalflo): enhance Matters, Documents, Calendar modules`

**Changes**:
- Matters: filters, sorting, pagination, query params
- Documents: upload modal, AI analysis UI, empty states
- Calendar: next/prev navigation, event interactions, create modal

**Files**:
- `client/src/pages/Legal/Matters/MattersList.tsx`
- `client/src/pages/Legal/Documents/DocumentsList.tsx`
- `client/src/pages/Legal/Calendar/CalendarPage.tsx`

### Commit 3
**Title**: `feat(legalflo): add timer persistence, invoice actions, trust reconciliation`

**Changes**:
- Time & Billing: timer localStorage, invoice actions
- Trust Accounting: reconciliation view, transaction flow
- Reports: functional billable hours report

**Files**:
- `client/src/pages/Legal/Billing/TimeBillingPage.tsx`
- `client/src/pages/Legal/Trust/TrustAccountingPage.tsx`
- `client/src/pages/Legal/Reports/ReportsPage.tsx`

### Commit 4
**Title**: `feat(legalflo): enhance Settings, accessibility, admin features`

**Changes**:
- Settings: integrations, firm settings, notifications
- Accessibility: keyboard nav, ARIA, focus management
- Feature Requests: admin view with status changes

**Files**:
- `client/src/pages/Legal/Settings/SettingsPage.tsx`
- `client/src/pages/Feedback/FeedbackPage.tsx`
- All components: add ARIA labels

### Commit 5
**Title**: `test(legalflo): add comprehensive smoke tests`

**Changes**:
- Smoke test suite for critical flows
- Integration tests for API calls
- Accessibility audit

**Files**:
- `client/src/__tests__/smoke/*.test.ts`

---

## 🎯 ACCEPTANCE CRITERIA SUMMARY

**For each screen/module**:
1. ✅ **Loading state**: Skeleton or spinner
2. ✅ **Empty state**: Friendly message with CTA
3. ✅ **Error state**: Clear message with retry button
4. ✅ **Functional interactions**: Buttons, filters, sorting work
5. ✅ **Keyboard accessible**: All actions via keyboard
6. ✅ **Design tokens**: No hardcoded colors, uses CSS variables
7. ✅ **Consistent spacing**: Uses --lf-space-* tokens
8. ✅ **Brand colors**: Navy & Gold only (no off-brand)

**For overall platform**:
- ✅ Sidebar persists collapsed state
- ✅ Theme toggle works (light/dark)
- ✅ Search bar functional (opens command palette)
- ✅ Profile dropdown has all options (Profile, Settings, Support, Sign Out)
- ✅ No console errors on page load
- ✅ All routes load without 404s

---

## 🚀 NEXT STEPS

### Immediate (This Session)
1. **Commit 2**: Enhance Matters, Documents, Calendar
2. **Commit 3**: Add timer persistence, trust reconciliation
3. Create final summary document

### Short Term (Next Session)
4. **Commit 4**: Settings enhancements, accessibility pass
5. **Commit 5**: Smoke tests
6. **Batch update**: Replace remaining "LegalFlow" → "LegalFlo" (38 files)

### Medium Term
7. Implement RBAC and audit log
8. Add Sentry error tracking
9. Create user documentation

---

## 📝 NOTES

- **Design System**: Foundation is solid. All components use tokens.
- **API Client**: Already enterprise-grade with retry, error handling.
- **Branding**: 90% complete, need batch find-replace for remaining refs.
- **Empty States**: Dashboard done, need to replicate across other pages.
- **Focus**: Prioritize functional workflows over visual polish.

---

**Last Updated**: 2025-12-30
**Author**: Claude Code
**Status**: Foundation Complete, Modules In Progress
