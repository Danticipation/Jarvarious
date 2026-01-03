# LegalFlo Layout System (AppShell)

**Version:** 2.0.0
**Purpose:** Consistent layout architecture for all Legal modules

---

## Overview

The LegalFlo AppShell provides a unified layout system that ensures consistent structure, spacing, and behavior across all Legal module pages. It includes:

- **LegalAppShell** - Main application container
- **LegalPageLayout** - Complete page layout with header and content
- **LegalPageHeader** - Standardized page headers with breadcrumbs and actions
- **LegalPageContent** - Main content area with configurable constraints
- **LegalPageSidebar** - Optional sidebar for navigation or secondary content

---

## Components

### LegalAppShell

The root container for the entire Legal application.

**Props:**
```typescript
interface LegalAppShellProps {
  children?: React.ReactNode;
  className?: string;
}
```

**Usage:**
```tsx
import { LegalAppShell } from '@/components/legal/layouts';

<LegalAppShell>
  {/* Your page components */}
  <Outlet /> {/* Or direct children */}
</LegalAppShell>
```

**Features:**
- Sets minimum height to 100vh
- Applies background color from theme
- Wraps all Legal content

---

### LegalPageHeader

Standardized header for all Legal pages with title, subtitle, breadcrumbs, and action buttons.

**Props:**
```typescript
interface LegalPageHeaderProps {
  title: string;                                    // Page title (required)
  subtitle?: string;                                // Optional subtitle
  actions?: React.ReactNode;                        // Action buttons (right side)
  breadcrumbs?: { label: string; href?: string }[]; // Navigation breadcrumbs
  className?: string;                               // Additional CSS classes
}
```

**Usage:**
```tsx
import { LegalPageHeader } from '@/components/legal/layouts';
import { LegalButton } from '@/components/legal/ui/LegalButton';

// Simple header
<LegalPageHeader
  title="Dashboard"
  subtitle="Practice overview and insights"
/>

// Header with actions
<LegalPageHeader
  title="Matters"
  subtitle="Manage all your cases"
  actions={
    <>
      <LegalButton variant="secondary">Filter</LegalButton>
      <LegalButton variant="primary">New Matter</LegalButton>
    </>
  }
/>

// Header with breadcrumbs
<LegalPageHeader
  title="Matter #2024-0001"
  subtitle="Johnson v. Corporation"
  breadcrumbs={[
    { label: 'Matters', href: '/legal/matters' },
    { label: 'Matter #2024-0001' }
  ]}
  actions={
    <LegalButton variant="primary">Edit</LegalButton>
  }
/>
```

**Features:**
- Responsive design (stacks on mobile)
- Breadcrumb navigation with hover states
- Flexible action area
- Consistent spacing and typography

---

### LegalPageContent

Main content container with configurable max-width and padding.

**Props:**
```typescript
interface LegalPageContentProps {
  children: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | 'full';  // Default: 'full'
  padding?: 'none' | 'sm' | 'md' | 'lg';          // Default: 'md'
  className?: string;
}
```

**Max Width Options:**
- `sm` - 768px (3xl) - Forms, focused content
- `md` - 1024px (5xl) - Standard pages
- `lg` - 1280px (7xl) - Wide content
- `xl` - 1400px - Very wide content
- `full` - 100% - Full width (dashboards, tables)

**Padding Options:**
- `none` - No padding
- `sm` - Small padding (16px vertical/horizontal)
- `md` - Medium padding (24px responsive)
- `lg` - Large padding (32px responsive)

**Usage:**
```tsx
import { LegalPageContent } from '@/components/legal/layouts';

// Full width (default)
<LegalPageContent>
  <div>Dashboard content</div>
</LegalPageContent>

// Constrained width for forms
<LegalPageContent maxWidth="md">
  <form>Invoice form</form>
</LegalPageContent>

// No padding (when using cards)
<LegalPageContent padding="none">
  <LegalCard>Content in card</LegalCard>
</LegalPageContent>
```

---

### LegalPageSidebar

Optional sidebar for navigation, filters, or secondary content.

**Props:**
```typescript
interface LegalPageSidebarProps {
  children: React.ReactNode;
  position?: 'left' | 'right';  // Default: 'left'
  width?: 'sm' | 'md' | 'lg';   // Default: 'md'
  className?: string;
}
```

**Width Options:**
- `sm` - 192px (12rem)
- `md` - 256px (16rem)
- `lg` - 320px (20rem)

**Usage:**
```tsx
import { LegalPageSidebar } from '@/components/legal/layouts';

// Left sidebar (default)
<LegalPageSidebar>
  <nav>
    <ul>
      <li>Link 1</li>
      <li>Link 2</li>
    </ul>
  </nav>
</LegalPageSidebar>

// Right sidebar
<LegalPageSidebar position="right" width="sm">
  <div>Filters or metadata</div>
</LegalPageSidebar>

// Wide sidebar
<LegalPageSidebar width="lg">
  <div>Extended navigation</div>
</LegalPageSidebar>
```

---

### LegalPageLayout

Complete page layout combining header, content, and optional sidebar.

**Props:**
```typescript
interface LegalPageLayoutProps {
  header: React.ReactElement<LegalPageHeaderProps>;     // Page header (required)
  children: React.ReactNode;                            // Main content (required)
  sidebar?: React.ReactElement<LegalPageSidebarProps>;  // Optional sidebar
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | 'full';       // Content max-width
  className?: string;
}
```

**Usage:**
```tsx
import {
  LegalPageLayout,
  LegalPageHeader,
  LegalPageSidebar
} from '@/components/legal/layouts';

// Simple layout
<LegalPageLayout
  header={
    <LegalPageHeader
      title="Dashboard"
      subtitle="Practice overview"
    />
  }
>
  <div>Dashboard content</div>
</LegalPageLayout>

// Layout with sidebar
<LegalPageLayout
  header={
    <LegalPageHeader
      title="Settings"
      subtitle="Configure your practice"
    />
  }
  sidebar={
    <LegalPageSidebar>
      <nav>Settings navigation</nav>
    </LegalPageSidebar>
  }
>
  <div>Settings content</div>
</LegalPageLayout>

// Layout with constrained width
<LegalPageLayout
  maxWidth="lg"
  header={
    <LegalPageHeader
      title="Create Invoice"
      breadcrumbs={[
        { label: 'Billing', href: '/legal/billing' },
        { label: 'Create Invoice' }
      ]}
    />
  }
>
  <form>Invoice form</form>
</LegalPageLayout>
```

---

## Complete Examples

### Example 1: Dashboard Page

```tsx
import {
  LegalAppShell,
  LegalPageLayout,
  LegalPageHeader
} from '@/components/legal/layouts';
import { LegalButton } from '@/components/legal/ui/LegalButton';
import { RefreshCw } from 'lucide-react';

export const DashboardPage: React.FC = () => {
  return (
    <LegalAppShell>
      <LegalPageLayout
        header={
          <LegalPageHeader
            title="Dashboard"
            subtitle="Practice overview and insights"
            actions={
              <>
                <LegalButton
                  variant="ghost"
                  size="sm"
                  onClick={handleRefresh}
                >
                  <RefreshCw className="w-4 h-4" />
                </LegalButton>
                <LegalButton variant="primary">
                  Quick Action
                </LegalButton>
              </>
            }
          />
        }
      >
        {/* Dashboard content - metrics, charts, etc. */}
        <div className="space-y-6">
          {/* Content goes here */}
        </div>
      </LegalPageLayout>
    </LegalAppShell>
  );
};
```

### Example 2: Settings Page with Sidebar

```tsx
import {
  LegalAppShell,
  LegalPageLayout,
  LegalPageHeader,
  LegalPageSidebar
} from '@/components/legal/layouts';

export const SettingsPage: React.FC = () => {
  const [activeSection, setActiveSection] = useState('profile');

  return (
    <LegalAppShell>
      <LegalPageLayout
        header={
          <LegalPageHeader
            title="Settings"
            subtitle="Configure your legal practice"
          />
        }
        sidebar={
          <LegalPageSidebar width="md">
            <nav className="space-y-1">
              <button
                onClick={() => setActiveSection('profile')}
                className={activeSection === 'profile' ? 'active' : ''}
              >
                Firm Profile
              </button>
              <button
                onClick={() => setActiveSection('users')}
                className={activeSection === 'users' ? 'active' : ''}
              >
                Users & Roles
              </button>
              {/* More navigation items */}
            </nav>
          </LegalPageSidebar>
        }
      >
        {/* Settings content based on activeSection */}
        {activeSection === 'profile' && <FirmProfileSettings />}
        {activeSection === 'users' && <UsersSettings />}
      </LegalPageLayout>
    </LegalAppShell>
  );
};
```

### Example 3: Detail Page with Breadcrumbs

```tsx
import {
  LegalPageLayout,
  LegalPageHeader
} from '@/components/legal/layouts';
import { LegalButton } from '@/components/legal/ui/LegalButton';

export const MatterDetailPage: React.FC = () => {
  const matter = useMatter(id);

  return (
    <LegalPageLayout
      maxWidth="xl"
      header={
        <LegalPageHeader
          title={matter.title}
          subtitle={`Matter #${matter.number}`}
          breadcrumbs={[
            { label: 'Matters', href: '/legal/matters' },
            { label: `Matter #${matter.number}` }
          ]}
          actions={
            <>
              <LegalButton variant="secondary">
                View Documents
              </LegalButton>
              <LegalButton variant="primary">
                Edit Matter
              </LegalButton>
            </>
          }
        />
      }
    >
      {/* Matter details content */}
      <div className="space-y-6">
        <MatterInfo matter={matter} />
        <MatterTimeline matter={matter} />
        <MatterDocuments matter={matter} />
      </div>
    </LegalPageLayout>
  );
};
```

### Example 4: Form Page (Constrained Width)

```tsx
import {
  LegalPageLayout,
  LegalPageHeader
} from '@/components/legal/layouts';
import { LegalButton } from '@/components/legal/ui/LegalButton';

export const CreateInvoicePage: React.FC = () => {
  return (
    <LegalPageLayout
      maxWidth="md"
      header={
        <LegalPageHeader
          title="Create Invoice"
          subtitle="Generate a new invoice for time and expenses"
          breadcrumbs={[
            { label: 'Billing', href: '/legal/billing' },
            { label: 'Create Invoice' }
          ]}
          actions={
            <>
              <LegalButton variant="secondary">
                Cancel
              </LegalButton>
              <LegalButton variant="primary">
                Generate Invoice
              </LegalButton>
            </>
          }
        />
      }
    >
      <InvoiceForm />
    </LegalPageLayout>
  );
};
```

---

## Best Practices

### ✅ DO

- **Use LegalPageLayout** for all Legal module pages
- **Be consistent** with maxWidth across similar pages
- **Use breadcrumbs** for nested navigation
- **Group related actions** in the header
- **Constrain width** for forms and focused content
- **Use full width** for dashboards and data tables

### ❌ DON'T

- Don't create custom layout structures
- Don't hardcode page headers
- Don't mix layout patterns
- Don't skip the header component
- Don't use excessive padding in content

---

## Migration Guide

### Before (Custom Layout)

```tsx
export const OldPage: React.FC = () => {
  return (
    <div className="min-h-screen p-6">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6">
          <h1 className="text-3xl font-bold">Page Title</h1>
          <p className="text-gray-600">Subtitle</p>
        </div>
        <div className="flex gap-6">
          <aside className="w-64">
            <nav>Sidebar</nav>
          </aside>
          <main className="flex-1">
            Content
          </main>
        </div>
      </div>
    </div>
  );
};
```

### After (AppShell)

```tsx
import {
  LegalPageLayout,
  LegalPageHeader,
  LegalPageSidebar
} from '@/components/legal/layouts';

export const NewPage: React.FC = () => {
  return (
    <LegalPageLayout
      maxWidth="lg"
      header={
        <LegalPageHeader
          title="Page Title"
          subtitle="Subtitle"
        />
      }
      sidebar={
        <LegalPageSidebar>
          <nav>Sidebar</nav>
        </LegalPageSidebar>
      }
    >
      Content
    </LegalPageLayout>
  );
};
```

**Benefits:**
- ✅ Consistent spacing and styling
- ✅ Responsive out of the box
- ✅ Theme-aware colors
- ✅ Less code to maintain
- ✅ Easier to update globally

---

## Responsive Behavior

All layout components are mobile-responsive:

### LegalPageHeader
- **Desktop:** Title and actions side-by-side
- **Mobile:** Stacks vertically

### LegalPageSidebar
- **Desktop:** Fixed width sidebar
- **Tablet/Mobile:** Consider hiding or converting to dropdown

### LegalPageContent
- **All sizes:** Responsive padding and margins
- **Mobile:** Full width with minimal padding

---

## Theming

Layout components use theme tokens from `legalflow-theme.css`:

```css
--legal-background
--legal-text-primary
--legal-text-secondary
--legal-text-muted
--legal-border
--legal-hover
```

All colors adapt automatically to light/dark mode.

---

## Accessibility

- ✅ Semantic HTML (`header`, `main`, `aside`, `nav`)
- ✅ Proper heading hierarchy (h1 for page title)
- ✅ Keyboard navigation support
- ✅ ARIA labels where appropriate
- ✅ Focus management

---

## Performance

- ✅ Lightweight components (no heavy dependencies)
- ✅ CSS-based layouts (no JS calculations)
- ✅ Tree-shakeable exports
- ✅ Optimized re-renders with React.memo (where needed)

---

## Testing

```tsx
import { render, screen } from '@testing-library/react';
import { LegalPageLayout, LegalPageHeader } from './layouts';

describe('LegalPageLayout', () => {
  it('renders header and content', () => {
    render(
      <LegalPageLayout
        header={
          <LegalPageHeader title="Test Page" subtitle="Test subtitle" />
        }
      >
        <div>Test content</div>
      </LegalPageLayout>
    );

    expect(screen.getByText('Test Page')).toBeInTheDocument();
    expect(screen.getByText('Test subtitle')).toBeInTheDocument();
    expect(screen.getByText('Test content')).toBeInTheDocument();
  });
});
```

---

## Future Enhancements

Potential additions to the AppShell system:

- [ ] Mobile drawer navigation
- [ ] Sticky headers
- [ ] Collapsible sidebars
- [ ] Multi-level breadcrumbs
- [ ] Page loading states
- [ ] Skeleton layouts
- [ ] Print-optimized layouts

---

**Version:** 2.0.0
**Last Updated:** January 1, 2026
**Status:** Production Ready ✅
