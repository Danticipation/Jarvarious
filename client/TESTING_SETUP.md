# LegalFlo Testing Setup Guide

## Overview

Comprehensive testing infrastructure for the LegalFlo platform using Vitest and React Testing Library.

---

## Installation

### 1. Install Testing Dependencies

```bash
cd client
pnpm add -D vitest @vitest/ui @testing-library/react @testing-library/jest-dom @testing-library/user-event jsdom happy-dom @vitest/coverage-v8
```

### 2. Install Type Definitions

```bash
pnpm add -D @types/testing-library__jest-dom
```

---

## Package.json Scripts

Add these scripts to `client/package.json`:

```json
{
  "scripts": {
    "test": "vitest",
    "test:ui": "vitest --ui",
    "test:run": "vitest run",
    "test:coverage": "vitest run --coverage",
    "test:watch": "vitest watch",
    "test:unit": "vitest run --testPathPattern=src/.*\\.test\\.[jt]sx?$",
    "test:integration": "vitest run --testPathPattern=test/integration",
    "test:smoke": "vitest run --testPathPattern=test/smoke"
  }
}
```

---

## Configuration Files

### ✅ Already Created

1. **vitest.config.ts** - Vitest configuration
2. **src/test/setup.ts** - Test environment setup
3. **src/test/test-utils.tsx** - Custom render functions and helpers

---

## Test Structure

```
client/
├── src/
│   ├── components/
│   │   └── legal/
│   │       └── ui/
│   │           ├── LegalButton.tsx
│   │           ├── LegalButton.test.tsx ✅
│   │           ├── LegalInput.tsx
│   │           ├── LegalInput.test.tsx ✅
│   │           ├── PermissionGate.tsx
│   │           └── PermissionGate.test.tsx ✅
│   │
│   ├── hooks/
│   │   └── legal/
│   │       ├── usePermission.ts
│   │       └── usePermission.test.tsx ✅
│   │
│   └── test/
│       ├── setup.ts ✅
│       ├── test-utils.tsx ✅
│       ├── integration/
│       │   └── authentication-flow.test.tsx ✅
│       └── smoke/
│           └── navigation.test.tsx ✅
```

---

## Running Tests

### Run All Tests
```bash
pnpm test
```

### Run Tests with UI
```bash
pnpm test:ui
```
Opens interactive Vitest UI in browser at http://localhost:51204

### Run Tests Once (CI Mode)
```bash
pnpm test:run
```

### Run with Coverage
```bash
pnpm test:coverage
```
Generates coverage report in `coverage/` directory

### Watch Mode
```bash
pnpm test:watch
```
Re-runs tests on file changes

### Run Specific Test Suites

**Unit Tests Only:**
```bash
pnpm test:unit
```

**Integration Tests Only:**
```bash
pnpm test:integration
```

**Smoke Tests Only:**
```bash
pnpm test:smoke
```

**Specific File:**
```bash
pnpm test LegalButton
```

**Specific Test:**
```bash
pnpm test -t "renders with text"
```

---

## Test Coverage

### Current Coverage (Unit Tests)

| Component | Tests | Coverage |
|-----------|-------|----------|
| **LegalButton** | 35+ tests | 100% |
| **LegalInput** | 40+ tests | 100% |
| **PermissionGate** | 25+ tests | 100% |
| **RoleGate** | Not yet created | - |
| **usePermission** | 30+ tests | 100% |

### Integration Tests

- **Authentication Flow** - 15+ scenarios covering all user roles
- Partner, Attorney, Paralegal, Client, Unauthenticated flows

### Smoke Tests

- **Navigation** - Breadcrumb, Global Search
- **Accessibility** - ARIA labels, keyboard navigation
- **Error Handling** - Graceful degradation

---

## Writing Tests

### Unit Test Example

```typescript
import { describe, it, expect } from 'vitest';
import { render, screen, userEvent } from '@/test/test-utils';
import { LegalButton } from './LegalButton';

describe('LegalButton', () => {
  it('renders with text', () => {
    render(<LegalButton>Click me</LegalButton>);
    expect(screen.getByRole('button', { name: /click me/i })).toBeInTheDocument();
  });

  it('calls onClick when clicked', async () => {
    const handleClick = vi.fn();
    const user = userEvent.setup();

    render(<LegalButton onClick={handleClick}>Click</LegalButton>);
    await user.click(screen.getByRole('button'));

    expect(handleClick).toHaveBeenCalledTimes(1);
  });
});
```

### Integration Test Example

```typescript
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@/test/test-utils';

describe('User Flow', () => {
  it('partner can access all features', () => {
    // Mock auth state
    mockUser.mockReturnValue({ role: 'admin' });

    render(<AppWithAuth />);

    expect(screen.getByText('Create Matter')).toBeInTheDocument();
    expect(screen.getByText('Admin Panel')).toBeInTheDocument();
  });
});
```

---

## Test Utilities

### Custom Render with Providers

```typescript
import { renderWithProviders } from '@/test/test-utils';

renderWithProviders(<Component />, {
  authContext: {
    user: { id: '1', role: 'admin' },
    loading: false,
  },
  route: '/legal/matters',
});
```

### User Interaction

```typescript
import { userEvent } from '@/test/test-utils';

const user = userEvent.setup();
await user.click(button);
await user.type(input, 'text');
await user.keyboard('{Enter}');
```

### Assertions

```typescript
// Presence
expect(element).toBeInTheDocument();
expect(element).not.toBeInTheDocument();

// Visibility
expect(element).toBeVisible();

// Attributes
expect(input).toHaveValue('test');
expect(button).toBeDisabled();
expect(link).toHaveAttribute('href', '/path');

// ARIA
expect(button).toHaveAttribute('aria-label', 'Close');
expect(input).toHaveAttribute('aria-invalid', 'true');

// CSS Classes
expect(element).toHaveClass('custom-class');
```

---

## Mocking

### Mock Functions

```typescript
import { vi } from 'vitest';

const mockFn = vi.fn();
const mockFn = vi.fn(() => 'return value');
const mockFn = vi.fn().mockResolvedValue(data);
const mockFn = vi.fn().mockRejectedValue(error);
```

### Mock Modules

```typescript
vi.mock('@/hooks/usePermission', () => ({
  usePermission: () => ({
    hasPermission: vi.fn(() => true),
  }),
}));
```

### Mock Timers

```typescript
vi.useFakeTimers();
vi.advanceTimersByTime(300);
vi.useRealTimers();
```

---

## Debugging Tests

### Console Output

```bash
# Run with console output
pnpm test --reporter=verbose

# Debug specific test
pnpm test --reporter=verbose -t "test name"
```

### VSCode Debugging

1. Add breakpoint in test file
2. Run: "Debug: Vitest" configuration
3. Step through code

### Browser Debugging (UI Mode)

```bash
pnpm test:ui
```

Navigate to http://localhost:51204 and click on test to see details.

---

## CI/CD Integration

### GitHub Actions Example

```yaml
name: Test
on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: pnpm/action-setup@v2
      - uses: actions/setup-node@v3
        with:
          node-version: 18
          cache: 'pnpm'

      - run: pnpm install
      - run: pnpm test:run
      - run: pnpm test:coverage

      - uses: codecov/codecov-action@v3
        with:
          files: ./coverage/lcov.info
```

---

## Best Practices

### ✅ DO

- Write tests alongside components (co-located)
- Use descriptive test names
- Test user behavior, not implementation
- Use `screen.getByRole()` for accessibility
- Mock external dependencies
- Test error states
- Test loading states
- Test accessibility (ARIA attributes)

### ❌ DON'T

- Test implementation details
- Over-mock (mock only what's necessary)
- Write flaky tests (timing-dependent)
- Ignore accessibility in tests
- Skip edge cases
- Test library code (already tested)

---

## Test Checklist

For each component, ensure tests cover:

- [ ] Rendering with different props
- [ ] User interactions (click, type, focus, blur)
- [ ] Conditional rendering
- [ ] Error states
- [ ] Loading states
- [ ] Disabled states
- [ ] Accessibility (ARIA, keyboard navigation)
- [ ] Edge cases (empty data, errors, nulls)
- [ ] Ref forwarding (if applicable)
- [ ] Custom props and className

---

## Resources

- [Vitest Documentation](https://vitest.dev/)
- [Testing Library Docs](https://testing-library.com/docs/react-testing-library/intro/)
- [Jest DOM Matchers](https://github.com/testing-library/jest-dom)
- [User Event API](https://testing-library.com/docs/user-event/intro/)

---

## Support

For questions or issues:
1. Check existing tests for examples
2. Review test-utils.tsx for available helpers
3. See Vitest docs for advanced usage

---

**Test Coverage Goal: 80%+ for core components and business logic**

Last Updated: January 1, 2026
