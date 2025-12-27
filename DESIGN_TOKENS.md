# LegalFlow Design Token System

## Overview

This document defines the unified design token system for the LegalFlow module. All components use CSS custom properties defined in `client/src/styles/legal.css` as the single source of truth.

## Core Principles

1. **CSS Custom Properties First**: Use `var(--legal-*)` tokens instead of hardcoded colors
2. **Dark Mode Default**: Navy backgrounds with gold accents
3. **Light Mode Support**: Clean white backgrounds with navy text
4. **Professional Authority**: Navy (#1e4778) conveys legal expertise
5. **Premium Touches**: Gold (#d4a017) highlights premium features

## Color Tokens

### Primary Colors

```css
--legal-primary: #1e4778        /* Navy - Main brand color */
--legal-primary-hover: #3d72b4  /* Navy Light - Hover states */
--legal-primary-dark: #0f2140   /* Navy Dark - Deep backgrounds */
--legal-gold: #d4a017           /* Gold - Premium accents */
--legal-gold-light: #e6b422     /* Gold Light - Hover states */
```

### Background Tokens

**Dark Mode (Default)**
```css
--legal-bg-primary: #0f2140         /* Main background */
--legal-bg-secondary: #0a1628       /* Secondary surfaces */
--legal-surface-sidebar: #0f2140    /* Sidebar background */
--legal-surface-elevated: #1a2f4f   /* Cards, modals */
--legal-surface-hover: rgba(61, 114, 180, 0.15)  /* Hover states */
--legal-surface-input: #243b55      /* Form inputs */
```

**Light Mode**
```css
--legal-bg-primary: #f9fafb         /* Main background */
--legal-bg-secondary: #f3f4f6       /* Secondary surfaces */
--legal-surface-sidebar: #ffffff    /* Sidebar background */
--legal-surface-elevated: #ffffff   /* Cards, modals */
--legal-surface-hover: rgba(30, 71, 120, 0.05)  /* Hover states */
--legal-surface-input: #ffffff      /* Form inputs */
```

### Text Tokens

**Dark Mode**
```css
--legal-text-primary: #f9fafb    /* Primary text - high contrast */
--legal-text-secondary: #d1d5db  /* Secondary text - medium contrast */
--legal-text-muted: #9ca3af      /* Muted text - low contrast */
```

**Light Mode**
```css
--legal-text-primary: #0f2140    /* Primary text - navy */
--legal-text-secondary: #486581  /* Secondary text */
--legal-text-muted: #9fb3c8      /* Muted text */
```

### Border Tokens

```css
--legal-border: rgba(212, 160, 23, 0.2)  /* Gold borders (20% opacity) */
```

## Typography Scale

### Font Families

```css
font-family: 'Inter', system-ui, sans-serif  /* Body text */
font-family: 'Merriweather', Georgia, serif  /* Headings (optional) */
font-family: 'JetBrains Mono', monospace     /* Code/numbers */
```

### Font Sizes (Tailwind)

```typescript
'legal-xs':   ['0.75rem',  { lineHeight: '1.5' }]     // 12px
'legal-sm':   ['0.875rem', { lineHeight: '1.6' }]     // 14px
'legal-base': ['1rem',     { lineHeight: '1.7' }]     // 16px (body)
'legal-lg':   ['1.125rem', { lineHeight: '1.7' }]     // 18px
'legal-xl':   ['1.25rem',  { lineHeight: '1.7' }]     // 20px
'legal-2xl':  ['1.5rem',   { lineHeight: '1.6' }]     // 24px
'legal-3xl':  ['1.875rem', { lineHeight: '1.5' }]     // 30px
'legal-4xl':  ['2.25rem',  { lineHeight: '1.3' }]     // 36px
```

### Font Weights

- `font-medium` (500) - Default for UI text
- `font-semibold` (600) - Buttons, labels
- `font-bold` (700) - Premium features only

## Spacing Scale

```typescript
'legal-xs':  '0.5rem'  // 8px
'legal-sm':  '0.75rem' // 12px
'legal-md':  '1rem'    // 16px (base unit)
'legal-lg':  '1.5rem'  // 24px
'legal-xl':  '2rem'    // 32px
'legal-2xl': '3rem'    // 48px
'legal-3xl': '4rem'    // 64px
```

## Border Radius

```typescript
'rounded-md': '0.375rem'  // 6px - Small elements
'rounded-lg': '0.5rem'    // 8px - Cards, buttons (primary)
'rounded-xl': '0.75rem'   // 12px - Large cards (rare)
```

## Shadow Scale

**Simplified - No Glow Effects**

```typescript
'shadow-sm': '0 1px 2px 0 rgba(0, 0, 0, 0.05)'              // Subtle depth
'shadow-md': '0 4px 6px -1px rgba(0, 0, 0, 0.1)'           // Standard cards
'shadow-lg': '0 10px 15px -3px rgba(0, 0, 0, 0.1)'         // Modals (rare)
```

**Removed:**
- ❌ No `shadow-xl`, `shadow-2xl`
- ❌ No colored glows (`shadow-[0_8px_30px_rgba(...)]`)
- ❌ No backdrop-blur effects

## Component Patterns

### LegalCard

```tsx
<LegalCard variant="default" padding="md">
  {/* Content */}
</LegalCard>
```

**Variants:**
- `default` - Standard card (most common)
- `premium` - Gold border accent
- `success` - Green border
- `danger` - Red border
- `ghost` - Transparent background

**Padding:**
- `none` - No padding
- `sm` - 16px (p-4)
- `md` - 24px (p-6) - **Default**
- `lg` - 32px (p-8)

### LegalButton

```tsx
<LegalButton variant="primary" size="md">
  Click Me
</LegalButton>
```

**Variants:**
- `primary` - Navy background (most actions)
- `premium` - Gold background (billing, upgrades)
- `secondary` - Transparent with navy border
- `ghost` - Minimal styling
- `outline` - Gold outline
- `danger` - Red background
- `success` - Green background

**Sizes:**
- `sm` - 32px height (h-8)
- `md` - 40px height (h-10) - **Default**
- `lg` - 48px height (h-12)
- `xl` - 56px height (h-14)

## Theme Switching

### Usage

```typescript
// Automatically handled by ThemeToggle component
// Persisted to localStorage as 'legalflow-theme'
```

### Implementation

1. Toggle adds/removes `.light` class on `<html>`
2. CSS custom properties update automatically
3. No JavaScript color calculations needed

## Migration Guide

### Before (Hardcoded Colors)

```tsx
<div className="bg-[#1e4778] border-2 border-[#d4a017]">
  <p className="text-white">Text</p>
</div>
```

### After (Design Tokens)

```tsx
<div className="bg-[var(--legal-primary)] border border-[var(--legal-gold)]">
  <p className="text-[var(--legal-text-primary)]">Text</p>
</div>
```

## Accessibility

- **Contrast Ratios**: All text meets WCAG AA (4.5:1 minimum)
- **Focus States**: 2px ring at 50% opacity of primary color
- **Color Blind Safe**: Navy/Gold combination is distinguishable
- **Dark/Light Support**: Both modes maintain contrast ratios

## References

- CSS Custom Properties: `client/src/styles/legal.css`
- Tailwind Config: `client/tailwind.config.ts`
- Theme Toggle: `client/src/components/legal/widgets/ThemeToggle.tsx`
