# LegalFlow Design System

## Overview
This document describes the LegalFlow design system - a premium, enterprise-grade UI framework for legal practice management. The system prioritizes accessibility, consistency, and professional polish.

## Design Principles

### 1. Calm Professionalism
- Subtle elevations instead of glows
- Single border system
- Consistent spacing rhythm
- Premium without being flashy

### 2. Brand Identity
- **Navy Blue**: Primary brand color, represents trust and professionalism
- **Gold**: Accent color, represents premium quality and excellence
- Strict adherence to brand palette - no random colors

### 3. Accessibility First
- WCAG 2.1 AA compliance in both themes
- Keyboard navigation throughout
- Screen reader optimized
- Touch targets minimum 44x44px

## Color System

### Navy Palette
```
--legal-navy-950: #0a1628  // Darkest backgrounds
--legal-navy-900: #0f2140  // Deep backgrounds
--legal-navy-800: #1e4778  // Primary brand
--legal-navy-700: #3d72b4  // Lighter accent
--legal-navy-600: #5a8fd3  // Very light (for light mode)
```

### Gold Palette
```
--legal-gold-700: #a67c00  // Darker gold
--legal-gold-600: #d4a017  // Primary gold
--legal-gold-500: #e6b422  // Lighter gold
--legal-gold-400: #f0c24d  // Very light (for light mode)
```

### Semantic Tokens

#### Dark Mode (Default)
- **Backgrounds**: Navy gradients (#0a1628 to #0f2140), subtle depth
- **Surfaces**: Layered navy with opacity
- **Sidebar**: Dark navy (#0f2140) with white/silver text
- **Text**: White to muted gray scale (#ffffff to #9ca3af)
- **Borders**: Subtle navy with low opacity (rgba 20%)

#### Light Mode
- **Backgrounds**: Off-white (#f8f9fa) to pure white (#ffffff)
- **Surfaces**: White with crisp shadows
- **Sidebar**: Stays dark navy (#0f2140) for professional contrast
- **Text**:
  - Main content: Dark navy (#0f2140) on white backgrounds
  - Sidebar: White/silver text on dark backgrounds (same as dark mode)
- **Borders**: Navy with 15% opacity
- **Shadows**: More pronounced and crisp for better definition

**Key Design Decision**: The sidebar maintains dark navy coloring in both light and dark modes to:
- Provide consistent navigation experience
- Create strong visual hierarchy
- Maintain professional appearance
- Ensure brand colors are always visible

## Typography

### Font Stack
- **Interface**: Inter (primary), DM Sans (headings)
- **Legal Content**: Crimson Pro, Source Serif Pro
- **Code/Numbers**: JetBrains Mono

### Scale
```
xs:   0.75rem  (12px)
sm:   0.875rem (14px)
base: 1rem     (16px)
lg:   1.125rem (18px)
xl:   1.25rem  (20px)
2xl:  1.5rem   (24px)
3xl:  1.875rem (30px)
4xl:  2.25rem  (36px)
```

### Weights
- Regular: 400
- Medium: 500
- Semibold: 600
- Bold: 700

## Spacing System

4px grid system:
```
--legal-space-1:   0.25rem  (4px)
--legal-space-2:   0.5rem   (8px)
--legal-space-3:   0.75rem  (12px)
--legal-space-4:   1rem     (16px)
--legal-space-6:   1.5rem   (24px)
--legal-space-8:   2rem     (32px)
--legal-space-12:  3rem     (48px)
--legal-space-16:  4rem     (64px)
```

## Layout Architecture

### Grid-Based Layout
- **No fixed positioning**: Uses CSS Grid for sidebar + content
- **Responsive behavior**:
  - Desktop: Sidebar pinned, collapsible
  - Tablet: Sidebar collapsed by default
  - Mobile: Sidebar as overlay with scrim

### Z-Index Scale
```
base:           1
dropdown:       1000
sticky:         1020
fixed:          1030
modal-backdrop: 1040
modal:          1050
popover:        1060
tooltip:        1070
```

### Page Structure
1. **Page Header**: Title, breadcrumbs, actions
2. **Toolbar**: Filters, search, view toggles
3. **Content Area**: Tables, cards, forms
4. **Footer**: Pagination, summary info

## Component Patterns

### Elevation System
Instead of glows, use subtle shadows:
- **sm**: Cards at rest
- **md**: Interactive elements
- **lg**: Modals and overlays

### Border System
Single border approach:
- 1px for most elements
- 2px for focused states
- No multiple nested borders
- Subtle opacity (10-20%)

### Interactive States
1. **Hover**: Subtle background change, no transform
2. **Focus**: 2px outline with brand color
3. **Active**: Slight opacity change
4. **Disabled**: 40% opacity

## Theme Toggle
Users can switch between light and dark modes via:
- **Header Toggle**: Quick access sun/moon icon in the top navigation bar
- **Settings Page**: Persistent theme preference configuration

The system:
- Detects user preference on first load (defaults to dark mode)
- Persists selection to localStorage for consistency across sessions
- Applies theme instantly without page reload via `.light` class on document root
- Maintains WCAG AA contrast ratios in both themes

## AI Integration Points

### 1. Contextual AI Panel
- Slides in from right
- Matter-aware suggestions
- Explainability built-in

### 2. Document Analysis
- Inline annotations
- Key term extraction
- Clause suggestions

### 3. Assisted Entry
- Time entry narratives
- Conflict detection
- Billing review

All AI outputs include:
- Source citations
- Confidence indicators
- Review/edit workflow
- Save/discard actions

## Responsive Breakpoints
```
sm:  640px   // Mobile landscape
md:  768px   // Tablet
lg:  1024px  // Desktop
xl:  1280px  // Large desktop
2xl: 1536px  // Extra large
```

## Performance Targets
- **LCP**: < 2.5s
- **FID**: < 100ms
- **CLS**: < 0.1
- **Bundle size**: < 200KB (gzipped)

## Browser Support
- Chrome/Edge: Last 2 versions
- Firefox: Last 2 versions
- Safari: Last 2 versions
- Mobile: iOS 14+, Android 10+
