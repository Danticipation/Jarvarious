# LegalFlo Quick Start Guide

Get up and running with LegalFlo development in minutes.

---

## Prerequisites

- **Node.js** 18+ ([Download](https://nodejs.org/))
- **pnpm** 8+ ([Install](https://pnpm.io/installation))
- **Git** ([Download](https://git-scm.com/downloads))

---

## Installation

### 1. Clone Repository

```bash
git clone <repository-url>
cd command-center/client
```

### 2. Install Dependencies

```bash
pnpm install
```

### 3. Install Test Dependencies (Optional)

```bash
pnpm add -D vitest @vitest/ui @testing-library/react \
  @testing-library/jest-dom @testing-library/user-event \
  jsdom @vitest/coverage-v8
```

---

## Development

### Start Development Server

```bash
pnpm dev
```

Opens at http://localhost:5173

### Build for Production

```bash
pnpm build
```

### Preview Production Build

```bash
pnpm preview
```

---

## Testing

### Run All Tests (Watch Mode)

```bash
pnpm test
```

### Run Tests Once (CI Mode)

```bash
pnpm test:run
```

### Run Tests with UI

```bash
pnpm test:ui
```

Opens interactive UI at http://localhost:51204

### Run Test Coverage

```bash
pnpm test:coverage
```

Generates report in `coverage/` directory

### Run Specific Test Suites

```bash
pnpm test:unit          # Unit tests only
pnpm test:integration   # Integration tests only
pnpm test:smoke         # Smoke tests only
```

### Run Specific Test File

```bash
pnpm test LegalButton   # Tests matching "LegalButton"
```

### Run Specific Test Case

```bash
pnpm test -t "renders with text"
```

---

## Project Structure

```
client/
├── src/
│   ├── components/
│   │   └── legal/
│   │       ├── layout/
│   │       │   └── LegalLayout.tsx        # App shell
│   │       └── ui/
│   │           ├── LegalButton.tsx        # Button component
│   │           ├── LegalInput.tsx         # Input component
│   │           ├── LegalBreadcrumb.tsx    # Breadcrumb navigation
│   │           ├── LegalGlobalSearch.tsx  # Global search
│   │           ├── LegalAuditLog.tsx      # Audit log
│   │           ├── PermissionGate.tsx     # Permission-based rendering
│   │           ├── RoleGate.tsx           # Role-based rendering
│   │           ├── ProtectedComponent.tsx # Protected routes
│   │           └── index.ts               # Barrel exports
│   │
│   ├── hooks/
│   │   └── legal/
│   │       ├── usePermission.ts           # RBAC hook
│   │       └── index.ts
│   │
│   ├── pages/
│   │   └── Legal/
│   │       ├── routes.tsx                 # Lazy-loaded routes
│   │       ├── Dashboard.tsx
│   │       ├── Matters/
│   │       ├── Clients/
│   │       └── ...
│   │
│   ├── styles/
│   │   ├── legalflow-theme.css            # Theme tokens
│   │   └── legalflow-layout.css           # Layout styles
│   │
│   └── test/
│       ├── setup.ts                       # Test environment
│       ├── test-utils.tsx                 # Custom utilities
│       ├── integration/                   # Integration tests
│       └── smoke/                         # Smoke tests
│
├── vitest.config.ts                       # Test configuration
├── package.json                           # Dependencies & scripts
├── TESTING_SETUP.md                       # Testing guide
├── WCAG_AA_ACCESSIBILITY_AUDIT.md         # Accessibility report
└── QUICK_START.md                         # This file
```

---

## Common Tasks

### Create New Component

1. Create component file:
   ```tsx
   // src/components/legal/ui/MyComponent.tsx
   export const MyComponent: React.FC = () => {
     return <div>My Component</div>;
   };
   ```

2. Create test file:
   ```tsx
   // src/components/legal/ui/MyComponent.test.tsx
   import { describe, it, expect } from 'vitest';
   import { render, screen } from '@/test/test-utils';
   import { MyComponent } from './MyComponent';

   describe('MyComponent', () => {
     it('renders correctly', () => {
       render(<MyComponent />);
       expect(screen.getByText('My Component')).toBeInTheDocument();
     });
   });
   ```

3. Export from barrel:
   ```tsx
   // src/components/legal/ui/index.ts
   export * from './MyComponent';
   ```

### Add New Permission

1. Edit `usePermission.ts`:
   ```typescript
   export type LegalPermission =
     | 'matter:create'
     | 'your:new-permission'  // Add here
     | ...
   ```

2. Update role permissions:
   ```typescript
   const LEGAL_ROLE_PERMISSIONS: Record<LegalRole, LegalPermission[]> = {
     partner: ['your:new-permission', ...],
     // Add to appropriate roles
   };
   ```

3. Use in components:
   ```tsx
   <PermissionGate permission="your:new-permission">
     <YourProtectedComponent />
   </PermissionGate>
   ```

### Add New Route

1. Create page component:
   ```tsx
   // src/pages/Legal/NewPage.tsx
   export const NewPage = () => {
     return <div>New Page</div>;
   };
   ```

2. Add to routes:
   ```tsx
   // src/pages/Legal/routes.tsx
   const NewPage = lazy(() => import('./NewPage').then(m => ({ default: m.NewPage })));

   // In component:
   <Route
     path="new-page"
     element={
       <Suspense fallback={<RouteLoadingFallback />}>
         <NewPage />
       </Suspense>
     }
   />
   ```

---

## Styling

### Using Theme Tokens

```tsx
// Use CSS custom properties
className="bg-[var(--lf-bg-surface)] text-[var(--lf-text-primary)]"

// Available tokens:
// --lf-bg-base, --lf-bg-surface, --lf-bg-hover
// --lf-text-primary, --lf-text-secondary, --lf-text-muted
// --lf-primary, --lf-accent
// --lf-border, --lf-border-strong
// --lf-shadow-sm, --lf-shadow-md, --lf-shadow-lg
```

### Dark Mode

Dark mode is automatic based on `prefers-color-scheme` or manual toggle.

```css
/* Light mode (default) */
:root {
  --lf-bg-base: #F6F4F1;
}

/* Dark mode */
.dark {
  --lf-bg-base: #0F1E2E;
}
```

---

## Keyboard Shortcuts

| Shortcut | Action |
|----------|--------|
| `Cmd/Ctrl + K` | Open global search |
| `Cmd/Ctrl + B` | Toggle sidebar |
| `Escape` | Close modals/dropdowns |

---

## Troubleshooting

### Issue: Tests fail to run

**Solution:**
```bash
# Install test dependencies
pnpm add -D vitest @vitest/ui @testing-library/react \
  @testing-library/jest-dom @testing-library/user-event \
  jsdom @vitest/coverage-v8
```

### Issue: TypeScript errors

**Solution:**
```bash
# Check TypeScript
npx tsc --noEmit

# Fix common issues
pnpm install  # Reinstall dependencies
```

### Issue: Styles not applying

**Solution:**
1. Check if theme CSS is imported in main.tsx
2. Verify Tailwind is configured
3. Clear browser cache

### Issue: Component not found

**Solution:**
1. Check import path uses `@/` alias
2. Verify component is exported from `index.ts`
3. Restart dev server

---

## Resources

- **Full Testing Guide:** [TESTING_SETUP.md](./TESTING_SETUP.md)
- **Accessibility Audit:** [WCAG_AA_ACCESSIBILITY_AUDIT.md](./WCAG_AA_ACCESSIBILITY_AUDIT.md)
- **Project Completion:** [LEGALFLO_TRANSFORMATION_COMPLETE.md](../LEGALFLO_TRANSFORMATION_COMPLETE.md)

### External Documentation

- [Vitest](https://vitest.dev/)
- [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/)
- [Radix UI](https://www.radix-ui.com/)
- [Tailwind CSS](https://tailwindcss.com/)
- [React Router](https://reactrouter.com/)

---

## Getting Help

### Check Existing Tests

Most questions can be answered by looking at existing test files:
```bash
# Find test examples
find src -name "*.test.tsx"
```

### Review Component Examples

```bash
# Find component examples
find src/components/legal/ui -name "*.tsx" | grep -v test
```

### Run Linter

```bash
# Check code quality
npx eslint src/
```

---

## Best Practices

### Component Development
- ✅ Co-locate tests with components
- ✅ Use TypeScript for type safety
- ✅ Follow accessibility guidelines (WCAG AA)
- ✅ Use semantic HTML
- ✅ Add ARIA labels for screen readers
- ✅ Support keyboard navigation

### Testing
- ✅ Test user behavior, not implementation
- ✅ Use `screen.getByRole()` for accessibility
- ✅ Mock external dependencies
- ✅ Test error and loading states
- ✅ Keep tests simple and focused

### Styling
- ✅ Use theme tokens (CSS custom properties)
- ✅ Follow 4px spacing grid
- ✅ Ensure color contrast meets WCAG AA
- ✅ Support dark mode
- ✅ Make components responsive

---

## Quick Reference

### Component Template

```tsx
/**
 * ComponentName - Brief description
 */

import React from 'react';
import { cn } from '@/lib/utils';

export interface ComponentNameProps {
  /**
   * Prop description
   */
  className?: string;
  children?: React.ReactNode;
}

export const ComponentName: React.FC<ComponentNameProps> = ({
  className,
  children,
}) => {
  return (
    <div className={cn('base-classes', className)}>
      {children}
    </div>
  );
};

ComponentName.displayName = 'ComponentName';
```

### Test Template

```tsx
/**
 * ComponentName Tests
 */

import { describe, it, expect, vi } from 'vitest';
import { render, screen, userEvent } from '@/test/test-utils';
import { ComponentName } from './ComponentName';

describe('ComponentName', () => {
  describe('Rendering', () => {
    it('renders correctly', () => {
      render(<ComponentName>Test</ComponentName>);
      expect(screen.getByText('Test')).toBeInTheDocument();
    });
  });

  describe('Interactions', () => {
    it('handles click', async () => {
      const handleClick = vi.fn();
      const user = userEvent.setup();

      render(<ComponentName onClick={handleClick} />);
      await user.click(screen.getByRole('button'));

      expect(handleClick).toHaveBeenCalled();
    });
  });
});
```

---

**Ready to build? Run `pnpm dev` and start coding!** 🚀

Last Updated: January 1, 2026
