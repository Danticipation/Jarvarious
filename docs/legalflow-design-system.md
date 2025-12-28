# LegalFlow Design System

**Version:** 1.0.0
**Last Updated:** Sprint 4 - Phase 1 Completion
**Status:** Production Ready

---

## Overview

The LegalFlow Design System provides a comprehensive set of design tokens, components, and guidelines for building enterprise-grade legal practice management interfaces. The system prioritizes professionalism, accessibility, and brand consistency.

### Design Principles

1. **Professional Authority** - Navy & Gold convey trust and expertise
2. **Premium Quality** - Subtle elevation, no glow effects or neon
3. **Calm & Focused** - Minimal distractions, readable typography
4. **Accessible** - WCAG AA compliant, high contrast mode support
5. **Consistent** - Single source of truth for all design decisions

---

## Brand Colors

### Navy - Primary Brand Color

Professional legal authority, trust, and expertise.

| Token | Value | Usage |
|-------|-------|-------|
| `--lf-navy-950` | `#0a1628` | Dark mode backgrounds |
| `--lf-navy-900` | `#0f2140` | Sidebars, elevated surfaces |
| `--lf-navy-800` | `#1e4778` | **PRIMARY** - Buttons, headers, brand |
| `--lf-navy-700` | `#3d72b4` | Hover states, interactive elements |
| `--lf-navy-600` | `#5a8fd3` | Lighter interactive states |
| `--lf-navy-500` | `#7aa8e0` | Lightest - Accents, borders |

### Gold - Accent Brand Color

Premium features, calls to action, highlights.

| Token | Value | Usage |
|-------|-------|-------|
| `--lf-gold-700` | `#a67c00` | Dark gold for light mode |
| `--lf-gold-600` | `#d4a017` | **ACCENT** - Primary gold |
| `--lf-gold-500` | `#e6b422` | Hover gold |
| `--lf-gold-400` | `#f0c24d` | Light gold |
| `--lf-gold-300` | `#f5d278` | Lightest - Subtle highlights |

### Status Colors

Use sparingly, only for status indication.

- **Success:** `--lf-success` (#10b981)
- **Warning:** `--lf-warning` (#f59e0b)
- **Error:** `--lf-error` (#ef4444)
- **Info:** `--lf-info` (Navy-700)

---

## Typography

### Font Families

```css
--lf-font-sans: 'Inter', system-ui, sans-serif;         /* UI elements */
--lf-font-display: 'DM Sans', 'Inter', sans-serif;      /* Headings */
--lf-font-serif: 'Crimson Pro', Georgia, serif;         /* Legal content */
--lf-font-mono: 'JetBrains Mono', 'Consolas', monospace; /* Code, case numbers */
```

### Font Sizes

| Token | Size | Usage |
|-------|------|-------|
| `--lf-text-xs` | 12px | Captions, labels |
| `--lf-text-sm` | 14px | Secondary text, metadata |
| `--lf-text-base` | 16px | Body text (default) |
| `--lf-text-lg` | 18px | Emphasized body text |
| `--lf-text-xl` | 20px | Small headings |
| `--lf-text-2xl` | 24px | Section headings |
| `--lf-text-3xl` | 30px | Page headings |
| `--lf-text-4xl` | 36px | Hero headings |
| `--lf-text-5xl` | 48px | Display headings |

### Font Weights

- **Light:** `--lf-font-light` (300)
- **Normal:** `--lf-font-normal` (400)
- **Medium:** `--lf-font-medium` (500)
- **Semibold:** `--lf-font-semibold` (600)
- **Bold:** `--lf-font-bold` (700)
- **Extrabold:** `--lf-font-extrabold` (800)

### Line Heights

- **None:** `--lf-leading-none` (1)
- **Tight:** `--lf-leading-tight` (1.25)
- **Snug:** `--lf-leading-snug` (1.375)
- **Normal:** `--lf-leading-normal` (1.5)
- **Relaxed:** `--lf-leading-relaxed` (1.625)
- **Loose:** `--lf-leading-loose` (2)

---

## Spacing

### 4px Grid System

All spacing is based on a 4px grid for visual consistency.

| Token | Size | Pixels | Usage |
|-------|------|--------|-------|
| `--lf-space-xs` | 0.25rem | 4px | Tight spacing |
| `--lf-space-sm` | 0.5rem | 8px | Small gaps |
| `--lf-space-md` | 1rem | 16px | Standard spacing |
| `--lf-space-lg` | 1.5rem | 24px | Large gaps |
| `--lf-space-xl` | 2rem | 32px | Section spacing |
| `--lf-space-2xl` | 3rem | 48px | Major sections |

**Full scale available:** 0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 7, 8, 9, 10, 11, 12, 14, 16, 20, 24, 28, 32

---

## Elevation & Shadows

**No glows, no neon effects.** Shadows are subtle and professional.

| Token | Value | Usage |
|-------|-------|-------|
| `--lf-shadow-xs` | Minimal | Hover hints |
| `--lf-shadow-sm` | Subtle | Cards |
| `--lf-shadow-md` | Medium | Elevated panels |
| `--lf-shadow-lg` | Large | Modals, drawers |
| `--lf-shadow-xl` | Extra large | Overlays |
| `--lf-shadow-2xl` | Maximum | Hero sections |
| `--lf-shadow-inner` | Inset | Input fields |

**Light mode** shadows use navy-tinted shadows for brand consistency.
**Dark mode** shadows use pure black for depth.

---

## Border Radius

| Token | Size | Usage |
|-------|------|-------|
| `--lf-radius-sm` | 6px | Small elements, badges |
| `--lf-radius-md` | 8px | Buttons, inputs |
| `--lf-radius-lg` | 12px | Cards, panels |
| `--lf-radius-xl` | 16px | Large cards |
| `--lf-radius-2xl` | 20px | Modals |
| `--lf-radius-3xl` | 24px | Hero sections |
| `--lf-radius-full` | 9999px | Pills, avatars |

---

## Z-Index Scale

**Always use tokens, never hardcode z-index values.**

| Token | Value | Usage |
|-------|-------|-------|
| `--lf-z-base` | 1 | Default layer |
| `--lf-z-dropdown` | 1000 | Dropdown menus |
| `--lf-z-sticky` | 1020 | Sticky headers |
| `--lf-z-fixed` | 1030 | Fixed elements |
| `--lf-z-modal-backdrop` | 1040 | Modal backdrop |
| `--lf-z-modal` | 1050 | Modal content |
| `--lf-z-popover` | 1060 | Popovers |
| `--lf-z-tooltip` | 1070 | Tooltips |
| `--lf-z-toast` | 1080 | Toast notifications |

---

## Semantic Tokens

### Backgrounds

- `--lf-bg` - Root background
- `--lf-bg-secondary` - Subtle variation
- `--lf-bg-tertiary` - Third level

### Surfaces

- `--lf-surface` - Cards, panels
- `--lf-surface-raised` - Slightly elevated
- `--lf-surface-elevated` - Modals, dropdowns
- `--lf-surface-hover` - Hover state background
- `--lf-surface-input` - Input field background
- `--lf-surface-sidebar` - Sidebar (stays dark in both modes)

### Text

- `--lf-text` - Primary text
- `--lf-text-secondary` - Secondary text
- `--lf-text-muted` - Muted, disabled
- `--lf-text-disabled` - Disabled state
- `--lf-text-inverse` - Text on colored backgrounds

### Borders

- `--lf-border` - Default border
- `--lf-border-subtle` - Very subtle
- `--lf-border-strong` - Strong emphasis
- `--lf-border-accent` - Gold accent border

---

## Light vs Dark Mode

### Dark Mode (Default)

- **Background:** Navy-950 (#0a1628)
- **Surface:** Navy-900 (#0f2140)
- **Text:** White (#ffffff)
- **Sidebar:** Dark navy (stays consistent)
- **Shadows:** Pure black with low opacity

### Light Mode

- **Background:** Soft off-white (#f5f7fa)
- **Surface:** Pure white (#ffffff)
- **Text:** Nearly black navy (#0a1628)
- **Sidebar:** Dark navy (professional contrast)
- **Shadows:** Navy-tinted for brand consistency

### Theme Toggle

```tsx
import { useTheme } from '@/contexts/ThemeContext';

const { theme, toggleTheme } = useTheme();
// theme: 'light' | 'dark'
```

---

## Transitions & Animations

### Duration

- `--lf-duration-fast` - 150ms (hover states)
- `--lf-duration-base` - 200ms (most animations)
- `--lf-duration-slow` - 300ms (complex transitions)
- `--lf-duration-slower` - 500ms (page transitions)

### Easing Functions

- `--lf-ease-linear` - Linear
- `--lf-ease-in` - Ease in
- `--lf-ease-out` - Ease out (preferred)
- `--lf-ease-in-out` - Ease in-out

### Combined Transitions

```css
transition: all var(--lf-transition-fast);
/* Expands to: 150ms cubic-bezier(0.4, 0, 0.2, 1) */
```

---

## Usage Examples

### CSS Custom Properties

```css
.my-card {
  background: var(--lf-surface);
  border: 1px solid var(--lf-border);
  border-radius: var(--lf-radius-lg);
  box-shadow: var(--lf-shadow-sm);
  padding: var(--lf-space-md);
  color: var(--lf-text);
  transition: all var(--lf-transition-fast);
}

.my-card:hover {
  box-shadow: var(--lf-shadow-md);
  border-color: var(--lf-border-strong);
}
```

### Tailwind CSS

```tsx
<div className="bg-lf-surface border border-lf-border rounded-lf-lg shadow-lf-sm p-lf-md text-lf-text">
  <h2 className="text-lf-2xl font-semibold text-lf-text">Heading</h2>
  <p className="text-lf-base text-lf-text-secondary">Content</p>
</div>
```

### React Components

```tsx
import { LegalCard } from '@/components/legal/ui/LegalCard';
import { LegalButton } from '@/components/legal/ui/LegalButton';

<LegalCard variant="default" padding="md">
  <h2>Matter Details</h2>
  <LegalButton variant="primary" size="md">
    Open Matter
  </LegalButton>
</LegalCard>
```

---

## Accessibility

### WCAG AA Compliance

- All text colors meet 4.5:1 contrast ratio
- Touch targets minimum 44x44px (48x48px on mobile)
- Focus indicators clearly visible
- Keyboard navigation fully supported

### High Contrast Mode

```css
@media (prefers-contrast: high) {
  :root {
    --lf-text: #000000;
    --lf-bg: #ffffff;
    --lf-border: #000000;
  }
}
```

### Reduced Motion

```css
@media (prefers-reduced-motion: reduce) {
  :root {
    --lf-transition-fast: 0.01ms;
    --lf-transition-base: 0.01ms;
    --lf-transition-slow: 0.01ms;
  }
}
```

---

## Component Library

### UI Components

| Component | Path | Usage |
|-----------|------|-------|
| LegalButton | `@/components/legal/ui/LegalButton` | Primary UI actions |
| LegalCard | `@/components/legal/ui/LegalCard` | Content containers |
| LegalInput | `@/components/legal/ui/LegalInput` | Form inputs |
| LegalBadge | `@/components/legal/ui/LegalBadge` | Status indicators |
| LegalModal | `@/components/legal/ui/LegalModal` | Modal dialogs |
| LegalTable | `@/components/legal/ui/LegalTable` | Data tables |
| LegalTabs | `@/components/legal/ui/LegalTabs` | Tab navigation |
| LegalSkeleton | `@/components/legal/ui/LegalSkeleton` | Loading states |

### Widgets

| Component | Path | Usage |
|-----------|------|-------|
| LegalMetricsCard | `@/components/legal/widgets/LegalMetricsCard` | KPI display |
| LegalChart | `@/components/legal/widgets/LegalChart` | Data visualization |
| AICopilot | `@/components/legal/widgets/AICopilot` | AI assistance |

### Domain Components

| Component | Path | Usage |
|-----------|------|-------|
| DeadlineIndicator | `@/components/legal/domain/DeadlineIndicator` | Deadline status |
| RiskScoreIndicator | `@/components/legal/domain/RiskScoreIndicator` | Risk display |
| TimeEntryTimer | `@/components/legal/domain/TimeEntryTimer` | Time tracking |
| PracticeAreaBadge | `@/components/legal/domain/PracticeAreaBadge` | Practice area tags |
| BillingTypeIndicator | `@/components/legal/domain/BillingTypeIndicator` | Billing method |

---

## File Structure

```
client/src/
├── styles/
│   ├── legalflow-theme.css      # Design tokens (import first)
│   └── legal.css                # Component styles
├── components/legal/
│   ├── ui/                      # Base UI components
│   ├── widgets/                 # Complex widgets
│   ├── domain/                  # Domain-specific components
│   ├── forms/                   # Form components
│   └── layout/                  # Layout components
└── lib/
    └── legalTheme.ts            # TypeScript theme utilities
```

---

## Migration Guide

### From Legacy Variables

Old variables (`--legal-*`) are aliased to new tokens (`--lf-*`) for backwards compatibility.

```css
/* Old (still works) */
color: var(--legal-text-primary);

/* New (preferred) */
color: var(--lf-text);
```

### Gradual Migration

1. New code should use `--lf-*` tokens
2. Existing code can remain on `--legal-*` (aliased)
3. Update components incrementally during maintenance

---

## Best Practices

### Do's ✅

- Use semantic tokens (`--lf-text`, not `#ffffff`)
- Reference design tokens in Tailwind (`bg-lf-surface`)
- Keep shadows subtle and professional
- Use Navy & Gold for brand consistency
- Test in both light and dark modes
- Verify WCAG AA contrast ratios

### Don'ts ❌

- Don't hardcode colors in components
- Don't use glow effects or neon colors
- Don't mix old blue (#0d82da) with Navy brand
- Don't skip semantic tokens for direct palette
- Don't use z-index values outside the scale
- Don't create custom shadows without approval

---

## Resources

- **Figma:** [LegalFlow Design System](#)
- **Storybook:** [Component Library](#)
- **GitHub:** [Design System Repository](#)
- **Slack:** #legalflow-design-system

---

**Maintained by:** LegalFlow Design Team
**Questions?** Contact design@legalflow.com
