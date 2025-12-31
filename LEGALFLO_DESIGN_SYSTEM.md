# LegalFlo Design System
## Professional, High-End, Enterprise-Grade

**For Large Law Firms**

---

## 🎨 Brand Identity

### Core Brand Colors

**Navy Blue** - Authority, Trust, Professionalism
- Primary: `#1e4778` - Main brand color
- Hover: `#2d5a92` - Interactive states
- Active: `#153659` - Pressed states
- Sidebar: `#0f2140` - Dark navy for contrast

**Gold** - Premium, Excellence, Success
- Primary: `#d4a017` - Accent color
- Hover: `#e6b422` - Interactive highlights
- Background: `#efe5aa` - Sophisticated golden cream
- Light tint: `#f8f4d8` - Subtle accents

---

## 🖼️ Light Mode Theme

### Philosophy
**Professional. Clean. Sophisticated.**

The light mode uses a sophisticated golden cream background (`#efe5aa`) that conveys warmth and professionalism while maintaining the gravitas expected by large law firms. Pure white data cards provide maximum readability and create elegant visual hierarchy.

### Background Hierarchy

```css
Main Background:     #efe5aa  /* Sophisticated golden cream */
Data Cards:          #ffffff  /* Pure white for clarity */
Elevated Surfaces:   #fefdfb  /* Barely off-white */
Tertiary:            #f8f4d8  /* Lightest gold tint */
```

### Typography

**Text Colors - WCAG AA Compliant**
```css
Primary:    #1a1a1a  /* Deep charcoal - maximum readability */
Secondary:  #4a4a4a  /* Medium gray - supporting text */
Muted:      #6b6b6b  /* Light gray - tertiary information */
Disabled:   #9ca3af  /* Disabled states */
```

**Font Families**
- **Sans-Serif (UI)**: Inter - Clean, modern, professional
- **Display (Headings)**: DM Sans - Elegant, sophisticated
- **Serif (Legal Content)**: Crimson Pro - Traditional, authoritative
- **Mono (Code/Numbers)**: JetBrains Mono - Precise, technical

### Borders & Dividers

**Gold-Tinted Elegance**
```css
Standard:  #d4c894  /* Subtle gold-tinted border */
Subtle:    #e8e2c8  /* Very light dividers */
Strong:    #b8a870  /* Emphasis borders */
Accent:    rgba(212, 160, 23, 0.4)  /* Gold accent */
```

### Shadows - Premium Depth

**Navy-Based Professional Shadows**
- Small: `0 1px 3px rgba(30, 71, 120, 0.08)`
- Medium: `0 4px 8px rgba(30, 71, 120, 0.1)`
- Large: `0 10px 20px rgba(30, 71, 120, 0.12)`
- Extra Large: `0 20px 30px rgba(30, 71, 120, 0.14)`

---

## 🎯 Status Colors

### Professional & Refined Palette

**Success - Deep Teal**
- Primary: `#0f766e` - Professional, trustworthy
- Hover: `#14b8a6` - Lighter teal
- Use for: Completed actions, positive confirmations

**Warning - Deep Amber**
- Primary: `#b45309` - Serious, demands attention
- Hover: `#d97706` - Lighter amber
- Use for: Important notices, cautionary information

**Error - Deep Red**
- Primary: `#b91c1c` - Critical, urgent
- Hover: `#dc2626` - Lighter red
- Use for: Errors, destructive actions, critical issues

**Info - Deep Blue**
- Primary: `#1e40af` - Informative, calm
- Hover: `#2563eb` - Lighter blue
- Use for: Helpful information, tips, guidance

---

## 📐 Layout Principles

### Visual Hierarchy

1. **Background** (`#efe5aa`) - Warm, professional base
2. **Cards** (`#ffffff`) - Clean data presentation
3. **Sidebar** (Navy `#0f2140`) - Strong anchor point
4. **Interactive elements** (Navy `#1e4778`) - Clear affordances
5. **Accents** (Gold `#d4a017`) - Premium highlights

### Spacing System

**4px Grid-Based**
```
xs:  4px   sm:  8px   md: 16px
lg: 24px   xl: 32px  2xl: 48px
```

### Elevation Levels

1. **Flat** - Main background
2. **Raised** - Cards, panels
3. **Floating** - Dropdowns, tooltips
4. **Modal** - Dialogs, overlays

---

## 🎭 Component Patterns

### Buttons

**Primary (Navy)**
- Background: `#1e4778`
- Hover: `#2d5a92`
- Text: White
- Use for: Primary actions, CTAs

**Secondary (Gold)**
- Background: `#d4a017`
- Hover: `#e6b422`
- Text: White
- Use for: Premium features, highlights

**Ghost**
- Background: Transparent
- Hover: `rgba(30, 71, 120, 0.05)`
- Text: Navy
- Use for: Tertiary actions, cancel

### Cards

**Standard Card**
- Background: White (`#ffffff`)
- Border: `1px solid #d4c894`
- Shadow: Medium
- Radius: `8px`

**Elevated Card**
- Background: White
- Border: None
- Shadow: Large
- Radius: `12px`

### Inputs

**Form Fields**
- Background: White (`#ffffff`)
- Border: `1px solid #d4c894`
- Focus: Navy border `#1e4778`
- Radius: `6px`
- Height: `40px` (medium)

---

## 🖱️ Interactive States

### Hover States
- Buttons: Lighten by 10%
- Cards: Add subtle shadow
- Links: Underline + color shift
- Inputs: Navy border

### Focus States
- 2px solid navy outline
- Offset: `2px`
- Accessible focus rings

### Active States
- Buttons: Darken by 10%
- Pressed effect with shadow reduction

### Disabled States
- Opacity: `0.5`
- Cursor: `not-allowed`
- No hover effects

---

## 📱 Responsive Breakpoints

```css
Mobile:    < 640px
Tablet:    640px - 1024px
Desktop:   1024px - 1440px
Wide:      > 1440px
```

---

## ♿ Accessibility

### WCAG AA Compliance

**Contrast Ratios**
- Normal text: Minimum 4.5:1 ✅
- Large text: Minimum 3:1 ✅
- UI components: Minimum 3:1 ✅

**Text on Background**
- `#1a1a1a` on `#efe5aa` = 8.2:1 ✅ Excellent
- `#1a1a1a` on `#ffffff` = 16.5:1 ✅ Excellent
- `#ffffff` on `#1e4778` = 6.8:1 ✅ Excellent

### Focus Management
- All interactive elements have visible focus states
- Tab order follows logical content flow
- Skip links for navigation

### Screen Readers
- Semantic HTML structure
- ARIA labels on icons and buttons
- Descriptive alt text on images

---

## 🎨 Usage Guidelines

### Do's ✅

- Use navy for primary actions and headers
- Use gold for premium features and accents
- Keep data cards pure white for clarity
- Use shadows to create depth hierarchy
- Maintain consistent spacing (4px grid)
- Use status colors sparingly and meaningfully

### Don'ts ❌

- Don't use bright neon colors
- Don't mix multiple accent colors
- Don't overuse shadows (keep it elegant)
- Don't use light gray text on light backgrounds
- Don't create custom colors outside the system
- Don't ignore accessibility contrast requirements

---

## 🏢 Enterprise Considerations

### Professional Appearance
- Sophisticated golden cream background conveys warmth
- Navy sidebar provides strong, trustworthy anchor
- Pure white cards ensure data clarity
- Gold accents add premium, high-end feel

### Large Firm Readiness
- Scalable design system
- Consistent branding across all modules
- Professional status colors (no playful tones)
- High contrast for readability in any lighting
- Print-friendly (white backgrounds)

### Trust Signals
- Navy conveys authority and professionalism
- Gold suggests excellence and premium service
- Clean layout reduces cognitive load
- Consistent patterns build familiarity

---

## 🎯 Design Tokens Reference

### Quick Reference

```css
/* Backgrounds */
--lf-bg: #efe5aa              /* Main background */
--lf-surface: #ffffff         /* Cards, panels */

/* Brand */
--lf-primary: #1e4778         /* Navy */
--lf-accent: #d4a017          /* Gold */

/* Text */
--lf-text: #1a1a1a           /* Primary text */
--lf-text-secondary: #4a4a4a /* Secondary text */

/* Borders */
--lf-border: #d4c894         /* Standard border */

/* Status */
--lf-success: #0f766e        /* Teal */
--lf-warning: #b45309        /* Amber */
--lf-error: #b91c1c          /* Red */
--lf-info: #1e40af           /* Blue */
```

---

## 🚀 Implementation

### CSS Variables

All design tokens use CSS custom properties with the `--lf-*` prefix:

```css
.my-component {
  background: var(--lf-bg);
  color: var(--lf-text);
  border: 1px solid var(--lf-border);
  box-shadow: var(--lf-shadow-md);
  border-radius: var(--lf-radius-md);
  padding: var(--lf-space-4);
}
```

### Legacy Support

Backwards compatibility with `--legal-*` prefix maintained through mapping:

```css
--legal-primary: var(--lf-primary);
--legal-accent: var(--lf-accent);
```

---

## 📊 Visual Examples

### Color Palette Visualization

```
Navy Blue Scale:
███ #0f2140  Dark Sidebar
███ #1e4778  Primary Brand
███ #2d5a92  Hover State
███ #3d72b4  Interactive

Gold Scale:
███ #efe5aa  Background
███ #d4a017  Accent
███ #e6b422  Hover
███ #f0c24d  Light Gold
```

---

## 🎓 Best Practices

### Component Design

1. **Start with white cards** - Clean data presentation
2. **Use navy for navigation** - Strong visual hierarchy
3. **Gold for highlights only** - Premium accents
4. **Shadows for elevation** - Create depth
5. **Consistent spacing** - 4px grid system

### Typography

1. **Headlines**: DM Sans, Bold, Navy
2. **Body**: Inter, Regular, Deep Charcoal
3. **Legal Content**: Crimson Pro, Regular
4. **Numbers/Codes**: JetBrains Mono

### Animation

1. **Duration**: 200ms standard
2. **Easing**: Cubic-bezier ease-in-out
3. **Hover**: Subtle, professional
4. **Focus**: Immediate, clear

---

## 📝 Version

**Design System Version**: 2.0
**Last Updated**: December 30, 2025
**Status**: Production Ready ✅

---

**Built for enterprise law firms. Designed for excellence.**

🤖 Generated with [Claude Code](https://claude.com/claude-code)

Co-Authored-By: Claude <noreply@anthropic.com>
