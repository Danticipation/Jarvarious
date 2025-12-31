# LegalFlow Smoke Tests - Manual Testing Checklist

**Purpose**: Quick manual verification that critical paths work after deployment
**Time to Complete**: ~15 minutes
**Run**: After every deployment to staging/production

---

## Pre-Test Setup

- [ ] Application is running and accessible
- [ ] Test data is seeded (or using demo mode)
- [ ] Browser is open (Chrome/Firefox/Safari)
- [ ] Console is open (F12) to check for errors

---

## Test 1: Theme & Layout ⚙️

**Purpose**: Verify theme system works and layout is stable

### Steps:
1. [ ] Load application - light mode should be default
2. [ ] Verify warm tan background (#faf8f5)
3. [ ] Verify text is readable (dark text on light background)
4. [ ] Click theme toggle - switches to dark mode
5. [ ] Verify dark mode navy background
6. [ ] Click theme toggle - switches back to light mode
7. [ ] Refresh page - theme preference persists

### Desktop:
8. [ ] Sidebar is visible and fixed on left
9. [ ] Click collapse button - sidebar collapses to icons
10. [ ] Click expand button - sidebar expands
11. [ ] Resize window - layout adjusts smoothly

### Mobile (or narrow browser):
12. [ ] Sidebar is hidden by default
13. [ ] Click hamburger menu - sidebar slides in from left
14. [ ] Backdrop appears behind sidebar
15. [ ] Click outside sidebar - closes properly
16. [ ] Press ESC - closes sidebar

**Expected**: All theme and layout behaviors work smoothly, no visual glitches

---

## Test 2: Navigation 🧭

**Purpose**: Verify all navigation routes work

### Sidebar Navigation:
1. [ ] Click Dashboard - navigates to /legal/dashboard
2. [ ] Click Matters - navigates to /legal/matters
3. [ ] Click Clients - navigates to /legal/clients
4. [ ] Click Documents - navigates to /legal/documents
5. [ ] Click Calendar - navigates to /legal/calendar
6. [ ] Click Time & Billing - navigates to /legal/billing
7. [ ] Click Trust Accounting - navigates to /legal/trust
8. [ ] Click Reports - navigates to /legal/reports
9. [ ] Click Feature Requests - navigates to /legal/feedback
10. [ ] Click Settings - navigates to /legal/settings

### User Menu:
11. [ ] Click profile avatar - dropdown opens
12. [ ] Click My Profile - navigates to /legal/profile
13. [ ] Click Settings - navigates to /legal/settings
14. [ ] Click Help & Support - opens AI Support chat drawer
15. [ ] Click Sign Out - shows confirmation, signs out

**Expected**: All navigation works, no 404 errors, correct pages load

---

## Test 3: Data Fetching & Error Handling 📊

**Purpose**: Verify API client works and error states display properly

### Matters List (Live Mode):
1. [ ] Toggle to Live Mode (if available)
2. [ ] Navigate to Matters page
3. [ ] Verify loading skeleton appears
4. [ ] Verify data loads OR error state appears
5. [ ] If error state: verify "Try Again" button appears
6. [ ] Click "Try Again" - fetches data again

### Clients List (Live Mode):
7. [ ] Navigate to Clients page
8. [ ] Verify loading skeleton appears
9. [ ] Verify data loads OR error state appears
10. [ ] If error state: verify "Try Again" button appears

### Mock Mode:
11. [ ] Toggle to Mock/Demo Mode
12. [ ] Navigate to Matters page
13. [ ] Verify mock data loads immediately
14. [ ] No errors in console

**Expected**:
- Loading states show skeletons
- Data loads successfully
- Error states show friendly messages with retry buttons
- NO "Unexpected end of JSON input" errors in console

---

## Test 4: CRUD Operations ✏️

**Purpose**: Verify create, edit, delete flows work

### Create Matter:
1. [ ] Navigate to Matters page
2. [ ] Click "Create New Matter" button
3. [ ] Modal opens with form
4. [ ] Fill in required fields (title, client, practice area)
5. [ ] Click "Create" - modal closes, matter appears in list
6. [ ] Verify success toast appears

### Edit Matter:
7. [ ] Click on a matter to open detail page
8. [ ] Click "Edit Matter" button
9. [ ] Modify title or description
10. [ ] Click "Save Changes"
11. [ ] Verify changes saved and displayed

### Create Client:
12. [ ] Navigate to Clients page
13. [ ] Click "Create New Client" button
14. [ ] Modal opens with form
15. [ ] Fill in required fields (name, email)
16. [ ] Click "Create" - client appears in list

**Expected**: All CRUD operations complete successfully, no errors

---

## Test 5: Filters & Search 🔍

**Purpose**: Verify filtering and search work correctly

### Matters Filtering:
1. [ ] Navigate to Matters page
2. [ ] Enter text in search box - filters results in real-time
3. [ ] Select status filter (e.g., "Active") - filters list
4. [ ] Select practice area filter - further filters list
5. [ ] Clear filters - full list returns

### Clients Filtering:
6. [ ] Navigate to Clients page
7. [ ] Enter text in search box - filters results
8. [ ] Select status filter - filters list
9. [ ] Clear filters - full list returns

### Feature Requests:
10. [ ] Navigate to Feature Requests page
11. [ ] Enter search text - filters requests
12. [ ] Select status filter - filters by status
13. [ ] Select area filter - filters by area
14. [ ] Toggle sort (votes vs recent) - list reorders

**Expected**: Filters work instantly, search is case-insensitive, results are accurate

---

## Test 6: User Menu & Dropdown Interactions 👤

**Purpose**: Verify all dropdowns and menus function properly

### Profile Dropdown:
1. [ ] Click user avatar - dropdown opens
2. [ ] Click anywhere outside dropdown - closes
3. [ ] Click user avatar again - reopens
4. [ ] Press ESC key - closes dropdown
5. [ ] Click "My Profile" - navigates to profile page
6. [ ] Return to dashboard

### Notifications:
7. [ ] Click bell icon - notifications dropdown opens
8. [ ] Click outside - closes
9. [ ] Press ESC - closes

### Click-Outside Behavior:
10. [ ] Open profile dropdown
11. [ ] Open notifications dropdown
12. [ ] Profile dropdown should close when notifications opens
13. [ ] No overlapping dropdowns

**Expected**: Dropdowns open/close smoothly, no duplicate dropdowns, ESC key works

---

## Test 7: AI Support Module 🤖

**Purpose**: Verify AI Support chat works

### Opening AI Support:
1. [ ] Click MessageSquare icon in top bar - AI chat drawer opens
2. [ ] Verify gradient icon and "AI Support" title
3. [ ] Verify welcome message appears
4. [ ] Verify 4 quick action buttons appear

### Quick Actions:
5. [ ] Click "Explain this screen" - pre-fills message and sends
6. [ ] Verify AI response appears (mock response)
7. [ ] Click "Help me complete a task" - sends message
8. [ ] Verify response with suggestions

### Chat Functionality:
9. [ ] Type custom message in input
10. [ ] Click "Send" or press Enter - message sends
11. [ ] Verify user message appears (right-aligned, primary color)
12. [ ] Verify loading dots appear
13. [ ] Verify AI response appears (left-aligned, raised surface)
14. [ ] Verify timestamp on messages

### Closing:
15. [ ] Click X button - drawer closes
16. [ ] Reopen - conversation history persists
17. [ ] Click backdrop (mobile) - closes

**Expected**: Chat works smoothly, messages appear correctly, no errors

---

## Test 8: Feature Requests Module ✨

**Purpose**: Verify feature request submission and voting

### Submit Request:
1. [ ] Navigate to Feature Requests page (/legal/feedback)
2. [ ] Click "Submit Request" button
3. [ ] Modal opens with form
4. [ ] Fill in title, description, select area
5. [ ] Click "Submit Request" - request appears in list
6. [ ] Verify request has 1 vote (auto-voted)
7. [ ] Verify "Under Review" status badge

### Voting:
8. [ ] Click vote button on a request - vote count increases
9. [ ] Click vote button again - vote count decreases
10. [ ] Verify button changes color when voted

### Detail View:
11. [ ] Click on a request card - detail modal opens
12. [ ] Verify full description, status, area, votes
13. [ ] Click vote button in modal - toggles vote
14. [ ] Close modal - returns to list

### Filtering:
15. [ ] Search for request by title - filters results
16. [ ] Filter by status - shows only matching requests
17. [ ] Filter by area - shows only matching requests
18. [ ] Sort by votes - highest votes first
19. [ ] Sort by recent - newest first

**Expected**: All feature request functions work, voting toggles correctly

---

## Test 9: Profile & Support Pages 📄

**Purpose**: Verify auxiliary screens work

### Profile Page:
1. [ ] Navigate to /legal/profile via user menu
2. [ ] Verify profile information displays
3. [ ] Click "Edit Profile" - enter edit mode
4. [ ] Modify first name
5. [ ] Click "Save Changes" - changes saved
6. [ ] Click "Cancel" - reverts changes
7. [ ] Verify practice areas display
8. [ ] Verify security settings section exists

### Support Page:
9. [ ] Navigate to /legal/support
10. [ ] Verify AI Support Chat and Support Tickets tabs
11. [ ] Click "AI Chat" tab - chat interface appears
12. [ ] Click "My Tickets" tab - ticket list appears
13. [ ] Verify context toggle and new chat button work

**Expected**: Pages render correctly, edit mode works on Profile

---

## Test 10: Empty & Error States 🎨

**Purpose**: Verify empty states and error messages are user-friendly

### Empty States:
1. [ ] Create new browser profile (or clear local storage)
2. [ ] Navigate to Matters page (with no data)
3. [ ] Verify empty state appears with:
   - Icon (scales)
   - Title ("No Matters Found")
   - Description
   - "Create New Matter" CTA button
4. [ ] Click CTA - modal opens

### Error States:
5. [ ] Disconnect internet (or block API)
6. [ ] Navigate to Matters page
7. [ ] Verify error state appears with:
   - Error icon
   - Title ("Failed to Load Matters")
   - Error message
   - "Try Again" button
8. [ ] Reconnect internet
9. [ ] Click "Try Again" - data loads successfully

**Expected**: Empty states are helpful, error states are friendly with retry option

---

## Test 11: Responsive Design 📱

**Purpose**: Verify responsive behavior on different screen sizes

### Desktop (>1024px):
1. [ ] Sidebar fixed on left
2. [ ] Content fills remaining space
3. [ ] No horizontal scroll
4. [ ] Dropdowns position correctly

### Tablet (768px-1024px):
5. [ ] Resize browser to tablet width
6. [ ] Sidebar becomes drawer
7. [ ] Hamburger menu appears
8. [ ] Content uses full width
9. [ ] Tables remain readable

### Mobile (<768px):
10. [ ] Resize to mobile width
11. [ ] Hamburger menu visible
12. [ ] User name hidden (only avatar)
13. [ ] Search bar remains functional
14. [ ] Buttons stack vertically
15. [ ] Cards display in single column
16. [ ] AI Support becomes full-screen

**Expected**: Layout adapts smoothly at all breakpoints, no content cutoff

---

## Test 12: Console Errors ⚠️

**Purpose**: Ensure no console errors or warnings

1. [ ] Open browser console (F12)
2. [ ] Navigate through all pages
3. [ ] Perform various actions (create, edit, delete)
4. [ ] Check console for:
   - ❌ No red errors (except intentional network failures)
   - ⚠️ Minimal warnings (only dependency warnings acceptable)
   - ✅ Success logs from API client (optional)

**Expected**: Clean console with no unexpected errors

---

## Acceptance Criteria Summary

### ✅ Pass Criteria:
- All navigation routes work
- Theme toggle works in both directions
- Sidebar behaves correctly on all screen sizes
- No JSON parse errors in console
- Error states show retry buttons
- Empty states show helpful CTAs
- All user menu actions navigate correctly
- AI Support chat opens and functions
- Feature Requests submission and voting works
- CRUD operations complete successfully
- Filters and search work in real-time
- Responsive design adapts smoothly

### ❌ Fail Criteria (Must Fix Before Deploy):
- Navigation leads to 404 errors
- JSON parse errors in console
- Sidebar disappears or shifts off-screen
- Dead buttons (no action on click)
- White on white text in light mode
- User menu dropdowns don't work
- Layout breaks at any screen size
- Console full of red errors

---

## Test Results Template

```
Date: _____________
Tester: _____________
Environment: Staging / Production
Browser: _____________
Pass: ☐  Fail: ☐

Failed Tests (if any):
1.
2.
3.

Notes:


```

---

## Quick Automated Test Ideas (Future)

For future test automation, prioritize:

1. **Navigation Smoke Test**
   ```javascript
   test('all sidebar links navigate correctly', () => {
     navigationItems.forEach(item => {
       cy.visit(item.path);
       cy.url().should('include', item.path);
     });
   });
   ```

2. **Theme Toggle Test**
   ```javascript
   test('theme toggle switches modes', () => {
     cy.get('[data-testid="theme-toggle"]').click();
     cy.get('html').should('have.class', 'dark');
     cy.get('[data-testid="theme-toggle"]').click();
     cy.get('html').should('have.class', 'light');
   });
   ```

3. **API Error Handling Test**
   ```javascript
   test('shows error state on API failure', () => {
     cy.intercept('GET', '/api/legal/matters', { statusCode: 500 });
     cy.visit('/legal/matters');
     cy.contains('Failed to Load Matters').should('be.visible');
     cy.contains('Try Again').should('be.visible');
   });
   ```

4. **User Menu Test**
   ```javascript
   test('user menu navigates correctly', () => {
     cy.get('[data-testid="user-menu"]').click();
     cy.contains('My Profile').click();
     cy.url().should('include', '/legal/profile');
   });
   ```

---

**Time to Complete**: ~15-20 minutes
**Frequency**: After every deployment
**Owner**: QA Team / Release Manager
