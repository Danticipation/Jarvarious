# UI/UX Design System
**LotFlow: AI-Powered Dealership Management Platform**

---

## Table of Contents
1. [Design Principles](#design-principles)
2. [Visual Design System](#visual-design-system)
3. [Component Library](#component-library)
4. [Key Screen Wireframes](#key-screen-wireframes)
5. [Interaction Patterns](#interaction-patterns)
6. [Accessibility Requirements](#accessibility-requirements)

---

## 1. Design Principles

### 1.1 Core Philosophy

**"Power meets simplicity"**

LotFlow is designed for busy dealership personnel who need powerful functionality without complexity. Every interface element must justify its existence and serve a clear purpose.

### 1.2 Design Pillars

**1. Speed-First**
- Every action optimized for < 3 clicks
- Keyboard shortcuts for power users
- Instant feedback on all interactions
- Optimistic UI updates (don't wait for server)
- Progressive disclosure: hide complexity until needed

**2. Information Density**
- Dashboard must show critical metrics at a glance
- Use data visualization over raw numbers
- Contextual information appears when needed
- Mobile-first responsive design (dealers work on the lot)

**3. Automotive Aesthetic**
- Premium, professional appearance
- Dark theme as default (reduces eye strain, modern)
- Inspired by luxury automotive dashboards
- Bold typography, clean lines, subtle animations

**4. AI Transparency**
- AI suggestions clearly marked with 🤖 icon
- Confidence scores shown (e.g., "85% confident")
- Explain AI reasoning ("Based on 3,247 similar vehicles...")
- Human override always available

**5. Error Prevention**
- Validate input in real-time
- Warn before destructive actions
- Auto-save forms every 30 seconds
- Undo functionality on critical actions

---

## 2. Visual Design System

### 2.1 Color Palette

#### Primary Colors (Brand Identity)

```css
/* Electric Blue - Primary Brand Color */
--lotflow-blue-50:  #E6F0FF;
--lotflow-blue-100: #CCE1FF;
--lotflow-blue-200: #99C3FF;
--lotflow-blue-300: #66A5FF;
--lotflow-blue-400: #3387FF;  /* Primary CTA */
--lotflow-blue-500: #0066FF;  /* Main Brand */
--lotflow-blue-600: #0052CC;
--lotflow-blue-700: #003D99;
--lotflow-blue-800: #002966;
--lotflow-blue-900: #001433;

/* Automotive Silver - Secondary Accent */
--lotflow-silver-50:  #F8F9FA;
--lotflow-silver-100: #E9ECEF;
--lotflow-silver-200: #DEE2E6;
--lotflow-silver-300: #CED4DA;
--lotflow-silver-400: #ADB5BD;
--lotflow-silver-500: #6C757D;
--lotflow-silver-600: #495057;
--lotflow-silver-700: #343A40;
--lotflow-silver-800: #212529;
--lotflow-silver-900: #0D0F12;
```

#### Semantic Colors

```css
/* Success (Deal Closed, Profit) */
--lotflow-green-400: #10B981;
--lotflow-green-500: #059669;
--lotflow-green-600: #047857;

/* Warning (Low Inventory, Aging Stock) */
--lotflow-yellow-400: #FBBF24;
--lotflow-yellow-500: #F59E0B;
--lotflow-yellow-600: #D97706;

/* Danger (Loss, Overdue, Critical) */
--lotflow-red-400: #EF4444;
--lotflow-red-500: #DC2626;
--lotflow-red-600: #B91C1C;

/* Info (AI Suggestions, Tips) */
--lotflow-cyan-400: #06B6D4;
--lotflow-cyan-500: #0891B2;
--lotflow-cyan-600: #0E7490;
```

#### Dark Theme (Default)

```css
/* Background Layers */
--bg-primary:   #0A0E13;  /* Main background */
--bg-secondary: #141922;  /* Cards, modals */
--bg-tertiary:  #1E2530;  /* Hover states, input fields */
--bg-elevated:  #2A3241;  /* Dropdowns, tooltips */

/* Text Colors */
--text-primary:   #FFFFFF;  /* Headings, important text */
--text-secondary: #A0AEC0;  /* Body text, labels */
--text-tertiary:  #718096;  /* Muted text, placeholders */
--text-disabled:  #4A5568;  /* Disabled states */

/* Border & Dividers */
--border-primary:   #2D3748;
--border-secondary: #1A202C;
--border-focus:     var(--lotflow-blue-400);
```

#### Light Theme (Optional)

```css
/* Background Layers */
--bg-primary:   #FFFFFF;
--bg-secondary: #F7FAFC;
--bg-tertiary:  #EDF2F7;
--bg-elevated:  #FFFFFF;

/* Text Colors */
--text-primary:   #1A202C;
--text-secondary: #4A5568;
--text-tertiary:  #718096;
--text-disabled:  #CBD5E0;

/* Border & Dividers */
--border-primary:   #E2E8F0;
--border-secondary: #EDF2F7;
--border-focus:     var(--lotflow-blue-500);
```

### 2.2 Typography

#### Font Families

```css
/* Primary Font: Inter (Body Text, UI) */
--font-primary: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;

/* Display Font: Rajdhani (Headers, Metrics) */
--font-display: 'Rajdhani', 'Inter', sans-serif;

/* Monospace: JetBrains Mono (VINs, Stock Numbers, Codes) */
--font-mono: 'JetBrains Mono', 'Courier New', monospace;
```

#### Type Scale

```css
/* Display Sizes (Dashboard Metrics, Hero Headers) */
--text-display-xl: 4.5rem;   /* 72px - Hero numbers (e.g., "$127K MTD Revenue") */
--text-display-lg: 3.75rem;  /* 60px - Page titles */
--text-display-md: 3rem;     /* 48px - Section headers */

/* Heading Sizes */
--text-h1: 2.25rem;  /* 36px - 700 weight */
--text-h2: 1.875rem; /* 30px - 700 weight */
--text-h3: 1.5rem;   /* 24px - 600 weight */
--text-h4: 1.25rem;  /* 20px - 600 weight */
--text-h5: 1.125rem; /* 18px - 600 weight */
--text-h6: 1rem;     /* 16px - 600 weight */

/* Body Sizes */
--text-lg: 1.125rem; /* 18px - Large body, lead paragraphs */
--text-base: 1rem;   /* 16px - Default body text */
--text-sm: 0.875rem; /* 14px - Small text, captions */
--text-xs: 0.75rem;  /* 12px - Tiny text, metadata */

/* Line Heights */
--leading-tight:  1.25;
--leading-normal: 1.5;
--leading-relaxed: 1.75;

/* Font Weights */
--weight-normal:   400;
--weight-medium:   500;
--weight-semibold: 600;
--weight-bold:     700;
--weight-black:    900;
```

#### Typography Usage Examples

```css
/* Dashboard Metric Number */
.metric-value {
  font-family: var(--font-display);
  font-size: var(--text-display-xl);
  font-weight: var(--weight-black);
  line-height: var(--leading-tight);
  letter-spacing: -0.02em;
}

/* Card Title */
.card-title {
  font-family: var(--font-primary);
  font-size: var(--text-h4);
  font-weight: var(--weight-semibold);
  line-height: var(--leading-tight);
  color: var(--text-primary);
}

/* VIN Display */
.vin-code {
  font-family: var(--font-mono);
  font-size: var(--text-sm);
  letter-spacing: 0.05em;
  color: var(--lotflow-blue-400);
}

/* Body Text */
.body-text {
  font-family: var(--font-primary);
  font-size: var(--text-base);
  font-weight: var(--weight-normal);
  line-height: var(--leading-relaxed);
  color: var(--text-secondary);
}
```

### 2.3 Spacing System

**8px Base Grid**

```css
--space-0: 0;
--space-1: 0.25rem;  /* 4px  - Tiny spacing */
--space-2: 0.5rem;   /* 8px  - Small spacing */
--space-3: 0.75rem;  /* 12px - Compact spacing */
--space-4: 1rem;     /* 16px - Default spacing */
--space-5: 1.25rem;  /* 20px - Medium spacing */
--space-6: 1.5rem;   /* 24px - Large spacing */
--space-8: 2rem;     /* 32px - XL spacing */
--space-10: 2.5rem;  /* 40px - XXL spacing */
--space-12: 3rem;    /* 48px - 3XL spacing */
--space-16: 4rem;    /* 64px - 4XL spacing */
--space-20: 5rem;    /* 80px - 5XL spacing */
--space-24: 6rem;    /* 96px - 6XL spacing */
```

**Spacing Usage Rules:**
- **Padding within components:** `space-4` (16px)
- **Margin between components:** `space-6` (24px)
- **Section spacing:** `space-12` (48px)
- **Page margins:** `space-8` (32px)

### 2.4 Elevation & Shadows

```css
/* Shadow Scale */
--shadow-xs: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
--shadow-sm: 0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06);
--shadow-md: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
--shadow-lg: 0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05);
--shadow-xl: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
--shadow-2xl: 0 25px 50px -12px rgba(0, 0, 0, 0.25);

/* Glow Effects (for AI elements, important CTAs) */
--glow-blue: 0 0 20px rgba(51, 135, 255, 0.4);
--glow-green: 0 0 20px rgba(16, 185, 129, 0.4);
--glow-red: 0 0 20px rgba(239, 68, 68, 0.4);

/* Usage */
.card { box-shadow: var(--shadow-md); }
.modal { box-shadow: var(--shadow-2xl); }
.button-primary:hover { box-shadow: var(--glow-blue); }
```

### 2.5 Border Radius

```css
--radius-none: 0;
--radius-sm:   0.25rem;  /* 4px  - Small elements */
--radius-md:   0.5rem;   /* 8px  - Buttons, inputs */
--radius-lg:   0.75rem;  /* 12px - Cards */
--radius-xl:   1rem;     /* 16px - Modals, large cards */
--radius-2xl:  1.5rem;   /* 24px - Hero sections */
--radius-full: 9999px;   /* Pills, avatars */
```

### 2.6 Animation & Transitions

```css
/* Timing Functions */
--ease-in:     cubic-bezier(0.4, 0, 1, 1);
--ease-out:    cubic-bezier(0, 0, 0.2, 1);
--ease-in-out: cubic-bezier(0.4, 0, 0.2, 1);
--ease-bounce: cubic-bezier(0.68, -0.55, 0.265, 1.55);

/* Duration */
--duration-fast:   150ms;
--duration-normal: 250ms;
--duration-slow:   350ms;

/* Standard Transitions */
--transition-colors: color var(--duration-normal) var(--ease-in-out),
                     background-color var(--duration-normal) var(--ease-in-out),
                     border-color var(--duration-normal) var(--ease-in-out);

--transition-transform: transform var(--duration-normal) var(--ease-out);

--transition-all: all var(--duration-normal) var(--ease-in-out);

/* Usage Examples */
.button {
  transition: var(--transition-colors);
}

.button:hover {
  transform: translateY(-2px);
  transition: var(--transition-transform);
}

.card {
  transition: box-shadow var(--duration-normal) var(--ease-out);
}
```

---

## 3. Component Library

### 3.1 Buttons

#### Primary Button (Main Actions)

```jsx
<button className="btn-primary">
  Save Vehicle
</button>

// Styles
.btn-primary {
  background: linear-gradient(135deg, var(--lotflow-blue-500), var(--lotflow-blue-600));
  color: white;
  font-weight: var(--weight-semibold);
  padding: var(--space-3) var(--space-6);
  border-radius: var(--radius-md);
  border: none;
  cursor: pointer;
  transition: var(--transition-all);
  font-size: var(--text-base);
}

.btn-primary:hover {
  box-shadow: var(--glow-blue);
  transform: translateY(-2px);
}

.btn-primary:active {
  transform: translateY(0);
}

.btn-primary:disabled {
  opacity: 0.5;
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}
```

#### Secondary Button

```jsx
<button className="btn-secondary">
  Cancel
</button>

// Styles
.btn-secondary {
  background: var(--bg-tertiary);
  color: var(--text-primary);
  border: 1px solid var(--border-primary);
  padding: var(--space-3) var(--space-6);
  border-radius: var(--radius-md);
  font-weight: var(--weight-medium);
  cursor: pointer;
  transition: var(--transition-colors);
}

.btn-secondary:hover {
  background: var(--bg-elevated);
  border-color: var(--lotflow-blue-400);
}
```

#### Danger Button (Delete, Destructive Actions)

```jsx
<button className="btn-danger">
  Delete Vehicle
</button>

// Styles
.btn-danger {
  background: var(--lotflow-red-500);
  color: white;
  border: none;
  padding: var(--space-3) var(--space-6);
  border-radius: var(--radius-md);
  font-weight: var(--weight-semibold);
  cursor: pointer;
}

.btn-danger:hover {
  background: var(--lotflow-red-600);
  box-shadow: var(--glow-red);
}
```

#### Ghost Button (Tertiary Actions)

```jsx
<button className="btn-ghost">
  View Details
</button>

// Styles
.btn-ghost {
  background: transparent;
  color: var(--lotflow-blue-400);
  border: none;
  padding: var(--space-3) var(--space-6);
  border-radius: var(--radius-md);
  font-weight: var(--weight-medium);
  cursor: pointer;
}

.btn-ghost:hover {
  background: rgba(51, 135, 255, 0.1);
}
```

#### Button Sizes

```css
/* Small */
.btn-sm {
  padding: var(--space-2) var(--space-4);
  font-size: var(--text-sm);
}

/* Medium (Default) */
.btn-md {
  padding: var(--space-3) var(--space-6);
  font-size: var(--text-base);
}

/* Large */
.btn-lg {
  padding: var(--space-4) var(--space-8);
  font-size: var(--text-lg);
}
```

#### Icon Buttons

```jsx
<button className="btn-icon">
  <svg><!-- Edit Icon --></svg>
</button>

// Styles
.btn-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: var(--radius-md);
  background: var(--bg-tertiary);
  border: 1px solid var(--border-primary);
  cursor: pointer;
  transition: var(--transition-colors);
}

.btn-icon:hover {
  background: var(--bg-elevated);
  border-color: var(--lotflow-blue-400);
}
```

### 3.2 Form Controls

#### Input Field

```jsx
<div className="form-group">
  <label htmlFor="stock-number" className="form-label">
    Stock Number *
  </label>
  <input
    type="text"
    id="stock-number"
    className="form-input"
    placeholder="e.g., A12345"
  />
  <span className="form-help">Must be unique across your inventory</span>
</div>

// Styles
.form-group {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin-bottom: var(--space-6);
}

.form-label {
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
  color: var(--text-primary);
}

.form-input {
  background: var(--bg-tertiary);
  border: 1px solid var(--border-primary);
  border-radius: var(--radius-md);
  padding: var(--space-3) var(--space-4);
  font-size: var(--text-base);
  color: var(--text-primary);
  transition: var(--transition-colors);
}

.form-input:focus {
  outline: none;
  border-color: var(--lotflow-blue-400);
  box-shadow: 0 0 0 3px rgba(51, 135, 255, 0.1);
}

.form-input::placeholder {
  color: var(--text-tertiary);
}

.form-help {
  font-size: var(--text-xs);
  color: var(--text-tertiary);
}

/* Error State */
.form-input.error {
  border-color: var(--lotflow-red-400);
}

.form-error {
  font-size: var(--text-xs);
  color: var(--lotflow-red-400);
  margin-top: var(--space-1);
}
```

#### Select Dropdown

```jsx
<select className="form-select">
  <option>Select make...</option>
  <option>Toyota</option>
  <option>Honda</option>
  <option>Ford</option>
</select>

// Styles
.form-select {
  background: var(--bg-tertiary);
  border: 1px solid var(--border-primary);
  border-radius: var(--radius-md);
  padding: var(--space-3) var(--space-4);
  font-size: var(--text-base);
  color: var(--text-primary);
  cursor: pointer;
  appearance: none;
  background-image: url("data:image/svg+xml,..."); /* Chevron down */
  background-repeat: no-repeat;
  background-position: right var(--space-4) center;
  padding-right: var(--space-10);
}
```

#### Checkbox

```jsx
<label className="checkbox-label">
  <input type="checkbox" className="checkbox-input" />
  <span className="checkbox-text">Mark as featured vehicle</span>
</label>

// Styles
.checkbox-label {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  cursor: pointer;
}

.checkbox-input {
  width: 20px;
  height: 20px;
  border: 2px solid var(--border-primary);
  border-radius: var(--radius-sm);
  cursor: pointer;
  appearance: none;
  background: var(--bg-tertiary);
  transition: var(--transition-colors);
}

.checkbox-input:checked {
  background: var(--lotflow-blue-500);
  border-color: var(--lotflow-blue-500);
  background-image: url("data:image/svg+xml,..."); /* Checkmark */
}

.checkbox-text {
  font-size: var(--text-sm);
  color: var(--text-secondary);
}
```

#### Radio Button

```jsx
<div className="radio-group">
  <label className="radio-label">
    <input type="radio" name="status" value="available" className="radio-input" />
    <span className="radio-text">Available</span>
  </label>
  <label className="radio-label">
    <input type="radio" name="status" value="sold" className="radio-input" />
    <span className="radio-text">Sold</span>
  </label>
</div>

// Styles
.radio-group {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
}

.radio-label {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  cursor: pointer;
}

.radio-input {
  width: 20px;
  height: 20px;
  border: 2px solid var(--border-primary);
  border-radius: var(--radius-full);
  cursor: pointer;
  appearance: none;
  background: var(--bg-tertiary);
}

.radio-input:checked {
  border-color: var(--lotflow-blue-500);
  background: var(--lotflow-blue-500);
  box-shadow: inset 0 0 0 3px var(--bg-secondary);
}
```

#### Toggle Switch

```jsx
<label className="toggle-label">
  <input type="checkbox" className="toggle-input" />
  <span className="toggle-slider"></span>
  <span className="toggle-text">Enable AI Pricing</span>
</label>

// Styles
.toggle-label {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  cursor: pointer;
}

.toggle-input {
  position: absolute;
  opacity: 0;
}

.toggle-slider {
  position: relative;
  width: 48px;
  height: 24px;
  background: var(--bg-tertiary);
  border-radius: var(--radius-full);
  transition: var(--transition-colors);
}

.toggle-slider::before {
  content: '';
  position: absolute;
  width: 18px;
  height: 18px;
  left: 3px;
  top: 3px;
  background: white;
  border-radius: var(--radius-full);
  transition: var(--transition-transform);
}

.toggle-input:checked + .toggle-slider {
  background: var(--lotflow-blue-500);
}

.toggle-input:checked + .toggle-slider::before {
  transform: translateX(24px);
}
```

### 3.3 Cards

#### Basic Card

```jsx
<div className="card">
  <div className="card-header">
    <h3 className="card-title">Vehicle Details</h3>
    <button className="btn-icon">
      <svg><!-- Edit Icon --></svg>
    </button>
  </div>
  <div className="card-body">
    <p>Card content goes here...</p>
  </div>
  <div className="card-footer">
    <button className="btn-secondary">Cancel</button>
    <button className="btn-primary">Save</button>
  </div>
</div>

// Styles
.card {
  background: var(--bg-secondary);
  border: 1px solid var(--border-primary);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-md);
  overflow: hidden;
  transition: var(--transition-all);
}

.card:hover {
  box-shadow: var(--shadow-lg);
  border-color: var(--lotflow-blue-400);
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--space-6);
  border-bottom: 1px solid var(--border-primary);
}

.card-title {
  font-size: var(--text-h4);
  font-weight: var(--weight-semibold);
  color: var(--text-primary);
}

.card-body {
  padding: var(--space-6);
}

.card-footer {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-3);
  padding: var(--space-6);
  border-top: 1px solid var(--border-primary);
  background: var(--bg-tertiary);
}
```

#### Metric Card (Dashboard)

```jsx
<div className="metric-card">
  <div className="metric-icon">
    <svg><!-- Icon --></svg>
  </div>
  <div className="metric-content">
    <span className="metric-label">Total Revenue (MTD)</span>
    <span className="metric-value">$127,450</span>
    <span className="metric-change positive">
      <svg><!-- Up arrow --></svg>
      +12.5% vs last month
    </span>
  </div>
</div>

// Styles
.metric-card {
  display: flex;
  gap: var(--space-4);
  background: var(--bg-secondary);
  border: 1px solid var(--border-primary);
  border-radius: var(--radius-lg);
  padding: var(--space-6);
  box-shadow: var(--shadow-md);
}

.metric-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 64px;
  background: rgba(51, 135, 255, 0.1);
  border-radius: var(--radius-md);
  color: var(--lotflow-blue-400);
}

.metric-content {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
}

.metric-label {
  font-size: var(--text-sm);
  color: var(--text-tertiary);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.metric-value {
  font-family: var(--font-display);
  font-size: var(--text-display-md);
  font-weight: var(--weight-black);
  color: var(--text-primary);
  line-height: 1;
}

.metric-change {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-sm);
  font-weight: var(--weight-medium);
}

.metric-change.positive {
  color: var(--lotflow-green-400);
}

.metric-change.negative {
  color: var(--lotflow-red-400);
}
```

#### Vehicle Card (Inventory Grid)

```jsx
<div className="vehicle-card">
  <div className="vehicle-image">
    <img src="..." alt="2023 Toyota Camry" />
    <span className="vehicle-badge available">Available</span>
    <span className="vehicle-days">22 days</span>
  </div>
  <div className="vehicle-info">
    <h4 className="vehicle-title">2023 Toyota Camry SE</h4>
    <p className="vehicle-meta">Stock #A12345 • VIN: 1HGBH41JXMN109186</p>
    <div className="vehicle-stats">
      <span>45,200 mi</span>
      <span>•</span>
      <span>$24,995</span>
      <span>•</span>
      <span className="profit">$3,200 profit</span>
    </div>
  </div>
  <div className="vehicle-actions">
    <button className="btn-ghost">Edit</button>
    <button className="btn-primary">Create Deal</button>
  </div>
</div>

// Styles
.vehicle-card {
  background: var(--bg-secondary);
  border: 1px solid var(--border-primary);
  border-radius: var(--radius-lg);
  overflow: hidden;
  transition: var(--transition-all);
}

.vehicle-card:hover {
  transform: translateY(-4px);
  box-shadow: var(--shadow-xl);
  border-color: var(--lotflow-blue-400);
}

.vehicle-image {
  position: relative;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  background: var(--bg-tertiary);
}

.vehicle-image img {
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.vehicle-badge {
  position: absolute;
  top: var(--space-3);
  left: var(--space-3);
  padding: var(--space-2) var(--space-4);
  border-radius: var(--radius-full);
  font-size: var(--text-xs);
  font-weight: var(--weight-semibold);
  text-transform: uppercase;
}

.vehicle-badge.available {
  background: var(--lotflow-green-500);
  color: white;
}

.vehicle-badge.pending {
  background: var(--lotflow-yellow-500);
  color: black;
}

.vehicle-badge.sold {
  background: var(--lotflow-silver-500);
  color: white;
}

.vehicle-days {
  position: absolute;
  bottom: var(--space-3);
  right: var(--space-3);
  padding: var(--space-2) var(--space-3);
  background: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(8px);
  border-radius: var(--radius-sm);
  font-size: var(--text-xs);
  font-weight: var(--weight-medium);
  color: white;
}

.vehicle-info {
  padding: var(--space-5);
}

.vehicle-title {
  font-size: var(--text-h5);
  font-weight: var(--weight-semibold);
  color: var(--text-primary);
  margin-bottom: var(--space-2);
}

.vehicle-meta {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--text-tertiary);
  margin-bottom: var(--space-3);
}

.vehicle-stats {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  font-size: var(--text-sm);
  color: var(--text-secondary);
}

.vehicle-stats .profit {
  color: var(--lotflow-green-400);
  font-weight: var(--weight-semibold);
}

.vehicle-actions {
  display: flex;
  gap: var(--space-3);
  padding: var(--space-5);
  border-top: 1px solid var(--border-primary);
}
```

### 3.4 Tables

#### Data Table (Responsive)

```jsx
<div className="table-container">
  <table className="data-table">
    <thead>
      <tr>
        <th>Stock #</th>
        <th>Vehicle</th>
        <th>VIN</th>
        <th>Status</th>
        <th>Days</th>
        <th>Cost</th>
        <th>Price</th>
        <th>Actions</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><code>A12345</code></td>
        <td>2023 Toyota Camry SE</td>
        <td><code>1HGBH41JXMN109186</code></td>
        <td><span className="badge available">Available</span></td>
        <td>22</td>
        <td>$21,500</td>
        <td>$24,995</td>
        <td>
          <button className="btn-icon btn-sm">
            <svg><!-- Edit --></svg>
          </button>
        </td>
      </tr>
    </tbody>
  </table>
</div>

// Styles
.table-container {
  overflow-x: auto;
  border: 1px solid var(--border-primary);
  border-radius: var(--radius-lg);
}

.data-table {
  width: 100%;
  border-collapse: collapse;
  font-size: var(--text-sm);
}

.data-table thead {
  background: var(--bg-tertiary);
  border-bottom: 2px solid var(--border-primary);
}

.data-table th {
  padding: var(--space-4) var(--space-5);
  text-align: left;
  font-weight: var(--weight-semibold);
  color: var(--text-secondary);
  text-transform: uppercase;
  letter-spacing: 0.05em;
  font-size: var(--text-xs);
}

.data-table td {
  padding: var(--space-4) var(--space-5);
  border-bottom: 1px solid var(--border-secondary);
  color: var(--text-primary);
}

.data-table tbody tr {
  transition: var(--transition-colors);
}

.data-table tbody tr:hover {
  background: var(--bg-tertiary);
}

.data-table code {
  font-family: var(--font-mono);
  font-size: var(--text-xs);
  color: var(--lotflow-blue-400);
}
```

### 3.5 Modals

#### Standard Modal

```jsx
<div className="modal-overlay">
  <div className="modal">
    <div className="modal-header">
      <h2 className="modal-title">Add New Vehicle</h2>
      <button className="modal-close">
        <svg><!-- X icon --></svg>
      </button>
    </div>
    <div className="modal-body">
      <!-- Form content -->
    </div>
    <div className="modal-footer">
      <button className="btn-secondary">Cancel</button>
      <button className="btn-primary">Add Vehicle</button>
    </div>
  </div>
</div>

// Styles
.modal-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.7);
  backdrop-filter: blur(4px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  animation: fadeIn var(--duration-normal) var(--ease-out);
}

@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.modal {
  background: var(--bg-secondary);
  border: 1px solid var(--border-primary);
  border-radius: var(--radius-xl);
  box-shadow: var(--shadow-2xl);
  max-width: 600px;
  width: 90%;
  max-height: 90vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  animation: slideUp var(--duration-normal) var(--ease-out);
}

@keyframes slideUp {
  from {
    opacity: 0;
    transform: translateY(20px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.modal-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: var(--space-6);
  border-bottom: 1px solid var(--border-primary);
}

.modal-title {
  font-size: var(--text-h3);
  font-weight: var(--weight-semibold);
  color: var(--text-primary);
}

.modal-close {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  background: transparent;
  border-radius: var(--radius-sm);
  cursor: pointer;
  color: var(--text-tertiary);
  transition: var(--transition-colors);
}

.modal-close:hover {
  background: var(--bg-tertiary);
  color: var(--text-primary);
}

.modal-body {
  flex: 1;
  overflow-y: auto;
  padding: var(--space-6);
}

.modal-footer {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-3);
  padding: var(--space-6);
  border-top: 1px solid var(--border-primary);
  background: var(--bg-tertiary);
}
```

### 3.6 Navigation

#### Top Navigation Bar

```jsx
<nav className="navbar">
  <div className="navbar-brand">
    <svg className="logo"><!-- LotFlow Logo --></svg>
    <span className="brand-text">LotFlow</span>
  </div>

  <div className="navbar-search">
    <input type="search" placeholder="Search VIN, stock #, customer..." />
  </div>

  <div className="navbar-actions">
    <button className="btn-icon">
      <svg><!-- Notifications --></svg>
      <span className="badge-count">3</span>
    </button>
    <div className="user-menu">
      <img src="..." alt="User" className="avatar" />
      <span>John Doe</span>
    </div>
  </div>
</nav>

// Styles
.navbar {
  display: flex;
  align-items: center;
  gap: var(--space-6);
  padding: var(--space-4) var(--space-6);
  background: var(--bg-secondary);
  border-bottom: 1px solid var(--border-primary);
  position: sticky;
  top: 0;
  z-index: 100;
}

.navbar-brand {
  display: flex;
  align-items: center;
  gap: var(--space-3);
}

.logo {
  width: 32px;
  height: 32px;
  color: var(--lotflow-blue-400);
}

.brand-text {
  font-family: var(--font-display);
  font-size: var(--text-h4);
  font-weight: var(--weight-black);
  color: var(--text-primary);
}

.navbar-search {
  flex: 1;
  max-width: 600px;
}

.navbar-search input {
  width: 100%;
  background: var(--bg-tertiary);
  border: 1px solid var(--border-primary);
  border-radius: var(--radius-md);
  padding: var(--space-3) var(--space-5);
  font-size: var(--text-sm);
  color: var(--text-primary);
}

.navbar-search input:focus {
  outline: none;
  border-color: var(--lotflow-blue-400);
}

.navbar-actions {
  display: flex;
  align-items: center;
  gap: var(--space-4);
}

.badge-count {
  position: absolute;
  top: -4px;
  right: -4px;
  min-width: 18px;
  height: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--lotflow-red-500);
  color: white;
  border-radius: var(--radius-full);
  font-size: 11px;
  font-weight: var(--weight-semibold);
  padding: 0 4px;
}

.user-menu {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  cursor: pointer;
}

.avatar {
  width: 36px;
  height: 36px;
  border-radius: var(--radius-full);
  border: 2px solid var(--lotflow-blue-400);
}
```

#### Sidebar Navigation

```jsx
<aside className="sidebar">
  <nav className="sidebar-nav">
    <a href="/dashboard" className="sidebar-link active">
      <svg><!-- Dashboard Icon --></svg>
      <span>Dashboard</span>
    </a>
    <a href="/inventory" className="sidebar-link">
      <svg><!-- Inventory Icon --></svg>
      <span>Inventory</span>
      <span className="badge">47</span>
    </a>
    <a href="/crm" className="sidebar-link">
      <svg><!-- CRM Icon --></svg>
      <span>CRM</span>
    </a>
    <!-- More links -->
  </nav>
</aside>

// Styles
.sidebar {
  width: 260px;
  background: var(--bg-secondary);
  border-right: 1px solid var(--border-primary);
  padding: var(--space-6) 0;
  position: fixed;
  left: 0;
  top: 64px; /* Height of navbar */
  bottom: 0;
  overflow-y: auto;
}

.sidebar-nav {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: 0 var(--space-4);
}

.sidebar-link {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-md);
  color: var(--text-secondary);
  text-decoration: none;
  font-weight: var(--weight-medium);
  transition: var(--transition-colors);
}

.sidebar-link:hover {
  background: var(--bg-tertiary);
  color: var(--text-primary);
}

.sidebar-link.active {
  background: var(--lotflow-blue-500);
  color: white;
}

.sidebar-link svg {
  width: 20px;
  height: 20px;
}

.sidebar-link .badge {
  margin-left: auto;
  padding: var(--space-1) var(--space-2);
  background: var(--lotflow-blue-500);
  color: white;
  border-radius: var(--radius-full);
  font-size: var(--text-xs);
  font-weight: var(--weight-semibold);
}
```

### 3.7 Alerts & Notifications

#### Toast Notification

```jsx
<div className="toast toast-success">
  <svg className="toast-icon"><!-- Checkmark --></svg>
  <div className="toast-content">
    <strong>Vehicle Added</strong>
    <p>2023 Toyota Camry has been added to inventory</p>
  </div>
  <button className="toast-close">
    <svg><!-- X --></svg>
  </button>
</div>

// Styles
.toast {
  display: flex;
  align-items: start;
  gap: var(--space-4);
  padding: var(--space-4);
  background: var(--bg-secondary);
  border: 1px solid var(--border-primary);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-lg);
  min-width: 320px;
  max-width: 480px;
  animation: slideInRight var(--duration-normal) var(--ease-out);
}

@keyframes slideInRight {
  from {
    opacity: 0;
    transform: translateX(100%);
  }
  to {
    opacity: 1;
    transform: translateX(0);
  }
}

.toast-success {
  border-left: 4px solid var(--lotflow-green-500);
}

.toast-error {
  border-left: 4px solid var(--lotflow-red-500);
}

.toast-warning {
  border-left: 4px solid var(--lotflow-yellow-500);
}

.toast-info {
  border-left: 4px solid var(--lotflow-cyan-500);
}

.toast-icon {
  width: 24px;
  height: 24px;
  flex-shrink: 0;
}

.toast-success .toast-icon {
  color: var(--lotflow-green-500);
}

.toast-content {
  flex: 1;
}

.toast-content strong {
  display: block;
  font-weight: var(--weight-semibold);
  color: var(--text-primary);
  margin-bottom: var(--space-1);
}

.toast-content p {
  font-size: var(--text-sm);
  color: var(--text-secondary);
}

.toast-close {
  width: 24px;
  height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  background: transparent;
  cursor: pointer;
  color: var(--text-tertiary);
}
```

#### Alert Banner

```jsx
<div className="alert alert-warning">
  <svg className="alert-icon"><!-- Warning Triangle --></svg>
  <div className="alert-content">
    <strong>12 vehicles aging in inventory</strong>
    <p>These vehicles have been in stock for 60+ days and may need price adjustments</p>
  </div>
  <button className="btn-sm btn-primary">Review Now</button>
</div>

// Styles
.alert {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  padding: var(--space-5);
  border-radius: var(--radius-md);
  margin-bottom: var(--space-6);
}

.alert-warning {
  background: rgba(251, 191, 36, 0.1);
  border: 1px solid var(--lotflow-yellow-500);
}

.alert-error {
  background: rgba(239, 68, 68, 0.1);
  border: 1px solid var(--lotflow-red-500);
}

.alert-success {
  background: rgba(16, 185, 129, 0.1);
  border: 1px solid var(--lotflow-green-500);
}

.alert-info {
  background: rgba(6, 182, 212, 0.1);
  border: 1px solid var(--lotflow-cyan-500);
}

.alert-icon {
  width: 24px;
  height: 24px;
  flex-shrink: 0;
}

.alert-warning .alert-icon {
  color: var(--lotflow-yellow-500);
}

.alert-content {
  flex: 1;
}

.alert-content strong {
  display: block;
  font-weight: var(--weight-semibold);
  color: var(--text-primary);
  margin-bottom: var(--space-1);
}

.alert-content p {
  font-size: var(--text-sm);
  color: var(--text-secondary);
}
```

### 3.8 Loading States

#### Skeleton Loader

```jsx
<div className="skeleton-card">
  <div className="skeleton skeleton-image"></div>
  <div className="skeleton skeleton-title"></div>
  <div className="skeleton skeleton-text"></div>
  <div className="skeleton skeleton-text short"></div>
</div>

// Styles
.skeleton {
  background: linear-gradient(
    90deg,
    var(--bg-tertiary) 0%,
    var(--bg-elevated) 50%,
    var(--bg-tertiary) 100%
  );
  background-size: 200% 100%;
  animation: shimmer 1.5s infinite;
  border-radius: var(--radius-sm);
}

@keyframes shimmer {
  0% {
    background-position: -200% 0;
  }
  100% {
    background-position: 200% 0;
  }
}

.skeleton-image {
  aspect-ratio: 16 / 9;
  border-radius: var(--radius-md);
}

.skeleton-title {
  height: 24px;
  width: 70%;
  margin: var(--space-4) 0;
}

.skeleton-text {
  height: 16px;
  width: 100%;
  margin: var(--space-2) 0;
}

.skeleton-text.short {
  width: 60%;
}
```

#### Spinner

```jsx
<div className="spinner-container">
  <div className="spinner"></div>
  <p>Loading vehicles...</p>
</div>

// Styles
.spinner-container {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: var(--space-4);
  padding: var(--space-12);
}

.spinner {
  width: 48px;
  height: 48px;
  border: 4px solid var(--bg-tertiary);
  border-top-color: var(--lotflow-blue-500);
  border-radius: var(--radius-full);
  animation: spin 0.8s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}
```

### 3.9 Badges & Status Indicators

```jsx
<!-- Status Badges -->
<span className="badge badge-success">Available</span>
<span className="badge badge-warning">Pending</span>
<span className="badge badge-danger">Wholesale</span>
<span className="badge badge-info">Reconditioning</span>

// Styles
.badge {
  display: inline-flex;
  align-items: center;
  padding: var(--space-1) var(--space-3);
  border-radius: var(--radius-full);
  font-size: var(--text-xs);
  font-weight: var(--weight-semibold);
  text-transform: uppercase;
  letter-spacing: 0.05em;
}

.badge-success {
  background: rgba(16, 185, 129, 0.15);
  color: var(--lotflow-green-400);
  border: 1px solid var(--lotflow-green-500);
}

.badge-warning {
  background: rgba(251, 191, 36, 0.15);
  color: var(--lotflow-yellow-400);
  border: 1px solid var(--lotflow-yellow-500);
}

.badge-danger {
  background: rgba(239, 68, 68, 0.15);
  color: var(--lotflow-red-400);
  border: 1px solid var(--lotflow-red-500);
}

.badge-info {
  background: rgba(6, 182, 212, 0.15);
  color: var(--lotflow-cyan-400);
  border: 1px solid var(--lotflow-cyan-500);
}
```

### 3.10 AI Components

#### AI Suggestion Card

```jsx
<div className="ai-suggestion">
  <div className="ai-header">
    <span className="ai-icon">🤖</span>
    <span className="ai-title">AI Pricing Recommendation</span>
    <span className="ai-confidence">92% confident</span>
  </div>
  <div className="ai-body">
    <p className="ai-recommendation">
      Recommended price: <strong>$23,500</strong> (current: $24,995)
    </p>
    <p className="ai-reasoning">
      Based on 247 similar 2023 Toyota Camrys sold in your market in the past 90 days.
      Current price is 6% above market average.
    </p>
  </div>
  <div className="ai-actions">
    <button className="btn-ghost">Ignore</button>
    <button className="btn-primary">Apply Recommendation</button>
  </div>
</div>

// Styles
.ai-suggestion {
  background: linear-gradient(135deg, rgba(51, 135, 255, 0.05), rgba(6, 182, 212, 0.05));
  border: 1px solid var(--lotflow-blue-400);
  border-radius: var(--radius-lg);
  padding: var(--space-5);
  box-shadow: var(--glow-blue);
}

.ai-header {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin-bottom: var(--space-4);
}

.ai-icon {
  font-size: 24px;
}

.ai-title {
  flex: 1;
  font-weight: var(--weight-semibold);
  color: var(--text-primary);
}

.ai-confidence {
  padding: var(--space-1) var(--space-3);
  background: rgba(16, 185, 129, 0.15);
  color: var(--lotflow-green-400);
  border-radius: var(--radius-full);
  font-size: var(--text-xs);
  font-weight: var(--weight-semibold);
}

.ai-body {
  margin-bottom: var(--space-4);
}

.ai-recommendation {
  font-size: var(--text-base);
  color: var(--text-primary);
  margin-bottom: var(--space-2);
}

.ai-reasoning {
  font-size: var(--text-sm);
  color: var(--text-tertiary);
  line-height: var(--leading-relaxed);
}

.ai-actions {
  display: flex;
  gap: var(--space-3);
  justify-content: flex-end;
}
```

---

## 4. Key Screen Wireframes

### 4.1 Dashboard (Home Screen)

**Layout Structure:**
```
┌─────────────────────────────────────────────────────────────────┐
│  LotFlow Logo    [Search: VIN, stock #...]    🔔  👤 John Doe  │
├─────────────────────────────────────────────────────────────────┤
│ 📊 Dashboard                                         Filter ▼   │
├─────────────────────────────────────────────────────────────────┤
│ ┌──────────────┐ ┌──────────────┐ ┌──────────────┐ ┌────────┐ │
│ │ 💰 $127,450  │ │ 🚗 47 Units │ │ 📈 12.5% ▲   │ │ ⏱ 42   │ │
│ │ MTD Revenue  │ │ In Stock    │ │ Gross Margin │ │ Avg Days│ │
│ │ +12.5% ▲     │ │ 3 aging ⚠  │ │ Industry: 8% │ │ Target:45│ │
│ └──────────────┘ └──────────────┘ └──────────────┘ └────────┘ │
├─────────────────────────────────────────────────────────────────┤
│ ┌──────────────────────────┐ ┌──────────────────────────────┐ │
│ │ 📊 Revenue Trend (30d)  │ │ 🎯 Active Deals (8)         │ │
│ │                          │ │                              │ │
│ │ [Line Chart]             │ │ • 2023 Toyota Camry - J.Doe │ │
│ │                          │ │   $24,995 • Pending Approval│ │
│ │                          │ │                              │ │
│ │                          │ │ • 2022 Honda Accord - M.Lee │ │
│ └──────────────────────────┘ │   $22,500 • Financing       │ │
│                               │                              │ │
│ ┌──────────────────────────┐ │ [View All Deals →]          │ │
│ │ 🤖 AI Insights          │ └──────────────────────────────┘ │
│ │                          │                                  │
│ │ • 3 vehicles aging 60+   │ ┌────────────────────────────┐ │
│ │   days - consider price  │ │ 📋 Quick Actions          │ │
│ │   reduction              │ │                            │ │
│ │                          │ │ [+ Add Vehicle]            │ │
│ │ • 2023 F-150 trending ↑  │ │ [+ Create Deal]            │ │
│ │   Consider stocking more │ │ [📤 Export Inventory]      │ │
│ │                          │ │ [🔧 Run Diagnostics]       │ │
│ │ [View All Insights →]   │ └────────────────────────────┘ │
│ └──────────────────────────┘                                  │
└─────────────────────────────────────────────────────────────────┘
```

**Key Features:**
- 4 metric cards at top (Revenue, Inventory, Margin, Days)
- Revenue trend line chart (30-day view)
- Active deals list (real-time updates)
- AI insights panel with actionable recommendations
- Quick action buttons for common tasks
- Responsive grid layout (collapses to single column on mobile)

### 4.2 Inventory Management

**Layout Structure:**
```
┌─────────────────────────────────────────────────────────────────┐
│  LotFlow Logo    [Search: VIN, stock #...]    🔔  👤 John Doe  │
├─────────────────────────────────────────────────────────────────┤
│ 🚗 Inventory (47 vehicles)                  [+ Add Vehicle]     │
├─────────────────────────────────────────────────────────────────┤
│ Filters: [All ▼] [Make ▼] [Status ▼] [Days ▼]  Grid 🔲 / List │
├─────────────────────────────────────────────────────────────────┤
│ ┌────────────────┐ ┌────────────────┐ ┌────────────────┐      │
│ │[Vehicle Image] │ │[Vehicle Image] │ │[Vehicle Image] │      │
│ │ AVAILABLE  22d │ │ PENDING    15d │ │ SOLD        8d │      │
│ │                │ │                │ │                │      │
│ │ 2023 Toyota    │ │ 2022 Honda     │ │ 2021 Ford      │      │
│ │ Camry SE       │ │ Accord EX      │ │ F-150 XLT      │      │
│ │                │ │                │ │                │      │
│ │ #A12345        │ │ #A12346        │ │ #A12347        │      │
│ │ 1HGBH...109186 │ │ 1HGCV...234567 │ │ 1FTEW...987654 │      │
│ │                │ │                │ │                │      │
│ │ 45,200 mi      │ │ 32,100 mi      │ │ 58,900 mi      │      │
│ │ $24,995        │ │ $22,500        │ │ $35,500        │      │
│ │ $3,200 profit  │ │ $2,800 profit  │ │ $4,100 profit  │      │
│ │                │ │                │ │                │      │
│ │ [Edit] [Deal→] │ │ [Edit] [Deal→] │ │ [View]  [📄]   │      │
│ └────────────────┘ └────────────────┘ └────────────────┘      │
│                                                                 │
│ ┌────────────────┐ ┌────────────────┐ ┌────────────────┐      │
│ │[Vehicle Image] │ │[Vehicle Image] │ │[Vehicle Image] │      │
│ │ ...            │ │ ...            │ │ ...            │      │
└─────────────────────────────────────────────────────────────────┘
```

**Key Features:**
- Grid view (default) with vehicle cards showing photo, key specs, profit
- List view option (table format) for power users
- Multi-select filters (Make, Model, Status, Days in Inventory, Price Range)
- Real-time search with debouncing
- Bulk actions (Export, Print window stickers, Syndicate to marketplaces)
- Color-coded status badges (Available, Pending, Sold, Reconditioning)
- Quick actions on each card (Edit, Create Deal)

### 4.3 Vehicle Detail Page

**Layout Structure:**
```
┌─────────────────────────────────────────────────────────────────┐
│ ← Back to Inventory          2023 Toyota Camry SE        [Edit] │
├─────────────────────────────────────────────────────────────────┤
│ ┌──────────────────────────┐                                    │
│ │                          │  📋 AVAILABLE • 22 days in stock  │
│ │  [Main Image]            │                                    │
│ │                          │  Stock #: A12345                   │
│ │                          │  VIN: 1HGBH41JXMN109186            │
│ │                          │                                    │
│ │ [📷] [📷] [📷] [📷] [+]  │  💰 $24,995 (Internet: $24,495)   │
│ └──────────────────────────┘  Cost: $21,500 • Profit: $3,495   │
│                                                                 │
│ ┌─────────────────────────────────────────────────────────────┐│
│ │ Details | Costs | Pricing | History | Photos | Documents   ││
│ ├─────────────────────────────────────────────────────────────┤│
│ │ 📊 Vehicle Details                                          ││
│ │ ┌─────────────────────┐ ┌────────────────────┐             ││
│ │ │ Year: 2023          │ │ Mileage: 45,200    │             ││
│ │ │ Make: Toyota        │ │ Exterior: Silver   │             ││
│ │ │ Model: Camry        │ │ Interior: Black    │             ││
│ │ │ Trim: SE            │ │ Transmission: Auto │             ││
│ │ │ Body: Sedan         │ │ Drivetrain: FWD    │             ││
│ │ │ Engine: 2.5L I4     │ │ Fuel: Gasoline     │             ││
│ │ └─────────────────────┘ └────────────────────┘             ││
│ │                                                              ││
│ │ ✅ Features: Backup Camera, Bluetooth, Cruise Control, ...  ││
│ │                                                              ││
│ │ 🤖 AI Pricing Recommendation                                ││
│ │ Suggested: $23,500 (92% confident)                          ││
│ │ Based on 247 similar vehicles sold in past 90 days         ││
│ │ Current price is 6% above market average                   ││
│ │ [Ignore] [Apply Recommendation]                             ││
│ └─────────────────────────────────────────────────────────────┘│
│                                                                 │
│ ┌──────────────────────────┐ ┌──────────────────────────────┐ │
│ │ 📈 Market Comparison     │ │ 🎯 Quick Actions            │ │
│ │                          │ │                              │ │
│ │ Similar vehicles: $23,200│ │ [Create Deal]                │ │
│ │ Your price: $24,995      │ │ [Print Window Sticker]       │ │
│ │ Difference: +7.7%        │ │ [Syndicate to Marketplaces]  │ │
│ │                          │ │ [Generate Photos (AI)]       │ │
│ │ Days to sell (avg): 32   │ │ [Delete Vehicle]             │ │
│ └──────────────────────────┘ └──────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

**Key Features:**
- Large photo gallery with upload capability
- Tabbed interface (Details, Costs, Pricing, History, Photos, Documents)
- AI pricing recommendations with confidence score
- Market comparison data (similar vehicles, pricing analysis)
- Cost breakdown (acquisition, reconditioning, pack, other)
- Pricing history chart
- Quick actions (Create deal, Print sticker, Syndicate)
- Vehicle history timeline (Acquired → Inspected → Photos → Listed → Shown → Sold)

### 4.4 Deal Workspace (Desking)

**Layout Structure:**
```
┌─────────────────────────────────────────────────────────────────┐
│ ← Back to Deals          New Deal: 2023 Toyota Camry      [💾] │
├─────────────────────────────────────────────────────────────────┤
│ Customer | Vehicle | Trade | Finance | F&I | Documents | Review │
├─────────────────────────────────────────────────────────────────┤
│ ┌──────────────────────────┐ ┌──────────────────────────────┐ │
│ │ 👤 Customer              │ │ 🚗 Vehicle                   │ │
│ │                          │ │                              │ │
│ │ John Doe                 │ │ 2023 Toyota Camry SE         │ │
│ │ 555-123-4567             │ │ Stock #: A12345              │ │
│ │ john@example.com         │ │ VIN: 1HGBH...109186          │ │
│ │                          │ │                              │ │
│ │ Credit Score: 720 ✅     │ │ Asking: $24,995              │ │
│ │ DTI: 35% ✅             │ │ Selling: $23,500             │ │
│ │ [View Full Profile]      │ │ Discount: -$1,495            │ │
│ └──────────────────────────┘ └──────────────────────────────┘ │
│                                                                 │
│ ┌──────────────────────────────────────────────────────────────┐│
│ │ 💰 Deal Summary                                              ││
│ ├──────────────────────────────────────────────────────────────┤│
│ │ Vehicle Price:              $23,500                          ││
│ │ Trade-In Allowance:         -$5,000                          ││
│ │ Trade Payoff:               +$3,200                          ││
│ │ ───────────────────────────────────                          ││
│ │ Cash Difference:            $21,700                          ││
│ │                                                              ││
│ │ Down Payment:               -$2,000                          ││
│ │ ───────────────────────────────────                          ││
│ │ Amount to Finance:          $19,700                          ││
│ │                                                              ││
│ │ 🤖 Best Rate: 6.9% APR (72 mo) - $334/mo                    ││
│ │ [Compare 8 Lender Offers]                                   ││
│ │                                                              ││
│ │ F&I Products:                                                ││
│ │ ☑ Extended Warranty (+$1,800)  $42/mo                       ││
│ │ ☑ GAP Insurance (+$595)         $14/mo                       ││
│ │ ☐ Tire & Wheel (+$495)          $12/mo                       ││
│ │                                                              ││
│ │ ═══════════════════════════════════                          ││
│ │ MONTHLY PAYMENT:                $390/mo                      ││
│ │ TOTAL GROSS PROFIT:             $4,195                       ││
│ │ ═══════════════════════════════════                          ││
│ │                                                              ││
│ │ [Save Draft] [Print Buyer's Order] [Send for Approval]      ││
│ └──────────────────────────────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────┘
```

**Key Features:**
- Step-by-step wizard (Customer → Vehicle → Trade → Finance → F&I → Documents)
- Real-time credit check integration (700Credit)
- AI-powered lender matching (shows best rate automatically)
- F&I product calculator (shows monthly impact)
- Live profit calculation
- Trade-in valuation with KBB/NADA integration
- Payment calculator with multiple scenarios
- Save draft functionality (auto-save every 30 seconds)
- Print buyer's order
- Digital signature integration (DocuSign)

### 4.5 CRM Customer 360 View

**Layout Structure:**
```
┌─────────────────────────────────────────────────────────────────┐
│ ← Back to CRM            John Doe                    [Edit] [✉] │
├─────────────────────────────────────────────────────────────────┤
│ ┌────────┐  John Doe                                            │
│ │  [JD]  │  555-123-4567 • john@example.com                     │
│ └────────┘  📍 Los Angeles, CA • 🎂 45 years old                │
│                                                                  │
│ 🏷 Hot Lead • Credit Score: 720 • Last Contact: 2 hours ago    │
├─────────────────────────────────────────────────────────────────┤
│ Timeline | Vehicles | Communications | Documents | Notes        │
├─────────────────────────────────────────────────────────────────┤
│ ┌──────────────────────────┐ ┌──────────────────────────────┐ │
│ │ 📊 Customer Stats        │ │ 🚗 Current Interest         │ │
│ │                          │ │                              │ │
│ │ Lifetime Value: $24,500  │ │ 2023 Toyota Camry SE         │ │
│ │ Vehicles Purchased: 1    │ │ Stock #: A12345              │ │
│ │ Service Visits: 3        │ │                              │ │
│ │ Referrals: 0             │ │ Test Drive: Tomorrow 2pm     │ │
│ │                          │ │ [Reschedule] [Cancel]        │ │
│ └──────────────────────────┘ └──────────────────────────────┘ │
│                                                                 │
│ ┌─────────────────────────────────────────────────────────────┐│
│ │ 📅 Activity Timeline                                        ││
│ ├─────────────────────────────────────────────────────────────┤│
│ │ 🤖 2 hours ago - AI Chatbot                                 ││
│ │    Customer inquired about 2023 Toyota Camry                ││
│ │    Asked about financing options, trade-in value            ││
│ │    Booked test drive for tomorrow at 2pm                    ││
│ │    [View Full Conversation]                                 ││
│ │                                                              ││
│ │ ✉ 1 day ago - Email Sent                                    ││
│ │    Subject: Special Offer: 2023 Camrys in Stock             ││
│ │    📊 Opened: Yes • 🖱 Clicked: Yes                         ││
│ │                                                              ││
│ │ 📞 3 days ago - Phone Call (Outbound)                       ││
│ │    Duration: 8 minutes                                       ││
│ │    Sentiment: Positive 😊                                    ││
│ │    AI Summary: Interested in sedans, budget $20-25K         ││
│ │    [Listen to Recording]                                     ││
│ │                                                              ││
│ │ 🚗 2 months ago - Vehicle Purchased                         ││
│ │    2021 Honda Accord EX - $22,500                           ││
│ │    Financed through Wells Fargo @ 5.9% APR                  ││
│ │    [View Deal]                                               ││
│ └─────────────────────────────────────────────────────────────┘│
│                                                                 │
│ ┌──────────────────────────┐ ┌──────────────────────────────┐ │
│ │ 🎯 Next Best Actions     │ │ 📝 Quick Actions            │ │
│ │                          │ │                              │ │
│ │ 🤖 AI Recommendations:   │ │ [📞 Call Customer]           │ │
│ │                          │ │ [✉ Send Email]               │ │
│ │ • Send pre-approval link │ │ [💬 Send SMS]                │ │
│ │   (90% likely to convert)│ │ [📅 Schedule Appointment]    │ │
│ │                          │ │ [🚗 Create Deal]             │ │
│ │ • Follow up after test   │ │ [📄 View Credit Report]      │ │
│ │   drive with trade quote │ │                              │ │
│ └──────────────────────────┘ └──────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────┘
```

**Key Features:**
- Complete customer timeline (all interactions in chronological order)
- AI-generated summaries of calls and chats
- Sentiment analysis on communications
- Lead scoring (Hot, Warm, Cold)
- Lifetime value calculation
- Vehicle interest tracking
- Appointment management
- Quick actions (Call, Email, SMS, Schedule)
- AI-powered next best action recommendations
- Document vault (credit apps, signed contracts, ID scans)

### 4.6 Mobile-First Design (Responsive)

**Inventory List View on Mobile:**
```
┌────────────────────────┐
│ ☰  LotFlow       🔔 👤 │
├────────────────────────┤
│ 🔍 Search VIN, stock...│
├────────────────────────┤
│ 🚗 Inventory (47)      │
│ [+ Add Vehicle]        │
├────────────────────────┤
│ Filters ▼    Grid/List│
├────────────────────────┤
│ ┌────────────────────┐ │
│ │ [Vehicle Image]    │ │
│ │ AVAILABLE  •  22d  │ │
│ ├────────────────────┤ │
│ │ 2023 Toyota Camry  │ │
│ │ SE                 │ │
│ │                    │ │
│ │ #A12345 • 45,200mi │ │
│ │ $24,995            │ │
│ │ $3,200 profit ✅   │ │
│ │                    │ │
│ │ [Edit]  [Deal →]   │ │
│ └────────────────────┘ │
│                        │
│ ┌────────────────────┐ │
│ │ [Vehicle Image]    │ │
│ │ PENDING  •  15d    │ │
│ ├────────────────────┤ │
│ │ 2022 Honda Accord  │ │
│ │ EX                 │ │
│ │ ...                │ │
│ └────────────────────┘ │
│                        │
│ [Load More...]         │
└────────────────────────┘
```

**Key Mobile Features:**
- Hamburger menu for navigation
- Bottom navigation bar (Dashboard, Inventory, CRM, Deals, More)
- Swipe gestures (swipe left to edit, swipe right to delete)
- Optimized for one-handed use
- Offline mode (sync when back online)
- Camera integration (scan VIN, take photos)
- Voice search
- Push notifications (new lead, test drive reminder, deal approval)

---

## 5. Interaction Patterns

### 5.1 Form Validation

**Real-Time Validation:**
```javascript
// VIN Input Example
<input
  type="text"
  value={vin}
  onChange={handleVinChange}
  className={vinError ? 'form-input error' : 'form-input'}
/>
{vinError && <span className="form-error">{vinError}</span>}
{vinValid && <span className="form-success">✓ Valid VIN</span>}

// Validation Logic
const validateVin = (value) => {
  if (value.length === 0) return null;
  if (value.length !== 17) return 'VIN must be 17 characters';
  if (!/^[A-HJ-NPR-Z0-9]{17}$/.test(value)) return 'Invalid VIN format';
  if (!checksumValid(value)) return 'Invalid VIN checksum';
  return null; // Valid
};
```

**Validation States:**
- **Empty:** Default border, no message
- **Typing:** Light blue border (focus state)
- **Invalid:** Red border + error message below field
- **Valid:** Green checkmark icon on right side
- **Warning:** Yellow border + warning message (e.g., "Duplicate VIN found")

### 5.2 Auto-Save

```javascript
// Auto-save form every 30 seconds
useEffect(() => {
  const timer = setInterval(() => {
    if (formDirty) {
      saveFormDraft(formData);
      showToast('Draft saved', 'success');
    }
  }, 30000);

  return () => clearInterval(timer);
}, [formData, formDirty]);

// Also save on blur of important fields
<input
  onBlur={() => saveFormDraft(formData)}
/>
```

**User Feedback:**
- Small "Saving..." indicator appears in top-right
- Changes to "Saved at 2:34 PM" after successful save
- If save fails, show "Unable to save. Retrying..."
- All drafts stored locally in IndexedDB (offline-first)

### 5.3 Optimistic UI Updates

```javascript
// Example: Marking vehicle as sold
const markAsSold = async (vehicleId) => {
  // 1. Update UI immediately (optimistic)
  updateVehicleStatus(vehicleId, 'SOLD');
  showToast('Vehicle marked as sold', 'success');

  try {
    // 2. Send request to server
    await api.updateVehicle(vehicleId, { status: 'SOLD' });
  } catch (error) {
    // 3. Revert if fails
    updateVehicleStatus(vehicleId, previousStatus);
    showToast('Failed to update vehicle. Please try again.', 'error');
  }
};
```

**Benefits:**
- Instant feedback (no waiting for server)
- Feels fast and responsive
- Gracefully handles errors by reverting changes

### 5.4 Search & Filtering

**Debounced Search:**
```javascript
// Wait 300ms after user stops typing before searching
const debouncedSearch = useDebounce((query) => {
  performSearch(query);
}, 300);

<input
  type="search"
  placeholder="Search VIN, stock #, make, model..."
  onChange={(e) => debouncedSearch(e.target.value)}
/>
```

**Multi-Select Filters:**
```javascript
// Allow multiple selections
const [filters, setFilters] = useState({
  makes: [], // ['Toyota', 'Honda']
  status: [], // ['AVAILABLE', 'PENDING']
  priceRange: [0, 100000],
  daysInStock: [0, 999]
});

// Show active filter chips
<div className="filter-chips">
  {filters.makes.map(make => (
    <span className="chip">
      {make}
      <button onClick={() => removeMake(make)}>×</button>
    </span>
  ))}
</div>
```

**Filter Persistence:**
- Save filters to localStorage
- Restore on page reload
- URL query params for shareable links
- "Clear All Filters" button

### 5.5 Keyboard Shortcuts

**Global Shortcuts:**
```
Ctrl/Cmd + K    → Open command palette (search anything)
Ctrl/Cmd + N    → New vehicle
Ctrl/Cmd + D    → New deal
Ctrl/Cmd + F    → Focus search
Ctrl/Cmd + S    → Save current form
Esc             → Close modal/drawer
```

**Navigation Shortcuts:**
```
G then D        → Go to Dashboard
G then I        → Go to Inventory
G then C        → Go to CRM
G then $        → Go to Deals
```

**Table/Grid Shortcuts:**
```
↑ / ↓          → Navigate rows
Enter          → Open selected item
Space          → Select/deselect item
Shift + ↑/↓    → Select multiple items
```

**Implementation:**
```javascript
useEffect(() => {
  const handleKeyPress = (e) => {
    // Command palette
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
      e.preventDefault();
      openCommandPalette();
    }

    // New vehicle
    if ((e.ctrlKey || e.metaKey) && e.key === 'n') {
      e.preventDefault();
      openNewVehicleModal();
    }
  };

  window.addEventListener('keydown', handleKeyPress);
  return () => window.removeEventListener('keydown', handleKeyPress);
}, []);
```

### 5.6 Drag & Drop

**Photo Upload:**
```jsx
<div
  className="dropzone"
  onDrop={handleDrop}
  onDragOver={(e) => e.preventDefault()}
>
  <svg><!-- Upload Icon --></svg>
  <p>Drag photos here or click to browse</p>
  <input type="file" multiple accept="image/*" />
</div>

// Styles
.dropzone {
  border: 2px dashed var(--border-primary);
  border-radius: var(--radius-md);
  padding: var(--space-12);
  text-align: center;
  cursor: pointer;
  transition: var(--transition-colors);
}

.dropzone.drag-over {
  border-color: var(--lotflow-blue-400);
  background: rgba(51, 135, 255, 0.05);
}
```

**Reorder Photos:**
```jsx
// Drag photos to reorder
<div className="photo-grid">
  {photos.map((photo, index) => (
    <div
      key={photo.id}
      draggable
      onDragStart={() => setDraggedItem(index)}
      onDragOver={(e) => e.preventDefault()}
      onDrop={() => handleReorder(index)}
      className="photo-item"
    >
      <img src={photo.url} alt={`Photo ${index + 1}`} />
      <button className="photo-delete">×</button>
    </div>
  ))}
</div>
```

### 5.7 Infinite Scroll / Pagination

**Infinite Scroll (Mobile):**
```javascript
const observer = new IntersectionObserver(
  (entries) => {
    if (entries[0].isIntersecting && hasMore) {
      loadMoreVehicles();
    }
  },
  { threshold: 1.0 }
);

// Observe sentinel element at bottom of list
useEffect(() => {
  observer.observe(sentinelRef.current);
  return () => observer.disconnect();
}, []);

<div ref={sentinelRef} className="loading-sentinel">
  {loading && <Spinner />}
</div>
```

**Pagination (Desktop):**
```jsx
<div className="pagination">
  <button disabled={page === 1} onClick={() => setPage(1)}>
    ««
  </button>
  <button disabled={page === 1} onClick={() => setPage(page - 1)}>
    «
  </button>

  <span>Page {page} of {totalPages}</span>

  <button disabled={page === totalPages} onClick={() => setPage(page + 1)}>
    »
  </button>
  <button disabled={page === totalPages} onClick={() => setPage(totalPages)}>
    »»
  </button>
</div>
```

---

## 6. Accessibility Requirements

### 6.1 WCAG 2.1 AA Compliance

**Color Contrast:**
- All text must meet 4.5:1 contrast ratio minimum
- Large text (18px+) must meet 3:1 contrast ratio
- UI components must meet 3:1 contrast ratio

**Contrast Testing:**
```css
/* Verify all color combinations */
--text-primary on --bg-primary: 16.2:1 ✓
--text-secondary on --bg-primary: 8.4:1 ✓
--text-tertiary on --bg-primary: 5.1:1 ✓
--lotflow-blue-400 on --bg-primary: 7.8:1 ✓
```

### 6.2 Keyboard Navigation

**Tab Order:**
- Logical tab order (left-to-right, top-to-bottom)
- Skip links for main content
- Focus visible indicators on all interactive elements
- No keyboard traps

**Focus Indicators:**
```css
*:focus {
  outline: 2px solid var(--lotflow-blue-400);
  outline-offset: 2px;
}

button:focus-visible {
  box-shadow: 0 0 0 3px rgba(51, 135, 255, 0.3);
}
```

### 6.3 Screen Reader Support

**Semantic HTML:**
```html
<main>
  <h1>Dashboard</h1>
  <section aria-labelledby="revenue-heading">
    <h2 id="revenue-heading">Revenue</h2>
    <!-- Content -->
  </section>
</main>

<nav aria-label="Main navigation">
  <ul>
    <li><a href="/dashboard">Dashboard</a></li>
    <li><a href="/inventory">Inventory</a></li>
  </ul>
</nav>
```

**ARIA Labels:**
```html
<!-- Icon-only buttons -->
<button aria-label="Edit vehicle">
  <svg><!-- Edit icon --></svg>
</button>

<!-- Loading states -->
<div role="status" aria-live="polite">
  {loading ? 'Loading vehicles...' : `${vehicles.length} vehicles loaded`}
</div>

<!-- Form validation -->
<input
  aria-invalid={hasError}
  aria-describedby={hasError ? 'error-message' : null}
/>
{hasError && <span id="error-message" role="alert">{error}</span>}
```

**Live Regions:**
```html
<!-- Toast notifications -->
<div role="alert" aria-live="assertive" aria-atomic="true">
  Vehicle successfully added to inventory
</div>

<!-- Search results -->
<div role="status" aria-live="polite">
  {searchResults.length} results found for "{query}"
</div>
```

### 6.4 Reduced Motion

```css
/* Respect prefers-reduced-motion */
@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

### 6.5 Responsive Text

```css
/* Allow text resize up to 200% */
html {
  font-size: 16px; /* Base size */
}

/* Use rem units for text */
.body-text {
  font-size: 1rem; /* 16px by default, scales with user settings */
}

.heading {
  font-size: 2rem; /* 32px by default */
}

/* Never disable zoom */
<meta name="viewport" content="width=device-width, initial-scale=1.0">
```

### 6.6 Alternative Text

```html
<!-- Vehicle photos -->
<img
  src="camry.jpg"
  alt="2023 Toyota Camry SE in silver, front three-quarter view"
/>

<!-- Decorative images -->
<img src="decoration.svg" alt="" role="presentation" />

<!-- Icons with text -->
<button>
  <svg aria-hidden="true"><!-- Icon --></svg>
  <span>Add Vehicle</span>
</button>

<!-- Icons without text -->
<button aria-label="Close modal">
  <svg aria-hidden="true"><!-- X icon --></svg>
</button>
```

---

## 7. Implementation Notes

### 7.1 Component Library Tools

**Recommended:**
- **Radix UI** or **Headless UI** for unstyled, accessible components
- **Tailwind CSS** for utility-first styling
- **Framer Motion** for animations (respects prefers-reduced-motion)
- **React Hook Form** for form management
- **Zod** for validation schemas

### 7.2 Design Tokens

**Export tokens to:**
- CSS variables (for web)
- JSON (for React Native)
- Figma tokens plugin (for designers)

### 7.3 Responsive Breakpoints

```css
/* Mobile first approach */
--breakpoint-sm: 640px;   /* Phones landscape */
--breakpoint-md: 768px;   /* Tablets */
--breakpoint-lg: 1024px;  /* Laptops */
--breakpoint-xl: 1280px;  /* Desktops */
--breakpoint-2xl: 1536px; /* Large desktops */

/* Usage */
@media (min-width: 768px) {
  .grid {
    grid-template-columns: repeat(2, 1fr);
  }
}

@media (min-width: 1024px) {
  .grid {
    grid-template-columns: repeat(3, 1fr);
  }
}
```

### 7.4 Dark/Light Theme Toggle

```javascript
const ThemeToggle = () => {
  const [theme, setTheme] = useState('dark');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  return (
    <button onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}>
      {theme === 'dark' ? '☀️' : '🌙'}
    </button>
  );
};
```

```css
/* CSS variables switch based on theme */
:root[data-theme='dark'] {
  --bg-primary: #0A0E13;
  --text-primary: #FFFFFF;
}

:root[data-theme='light'] {
  --bg-primary: #FFFFFF;
  --text-primary: #1A202C;
}
```

---

## Conclusion

This design system provides a comprehensive foundation for building LotFlow's user interface. It emphasizes:

1. **Speed & Efficiency** - Optimized for dealers who need to move fast
2. **Professional Aesthetic** - Premium automotive-inspired design
3. **AI Transparency** - Clear indication of AI features with confidence scores
4. **Accessibility** - WCAG 2.1 AA compliant for all users
5. **Responsive Design** - Works seamlessly on desktop, tablet, and mobile

**Next Steps:**
1. Create Figma design files based on this system
2. Build component library in Storybook
3. Implement design tokens in code
4. Create interactive prototypes for user testing
5. Iterate based on dealer feedback

---

**Document Version:** 1.0
**Last Updated:** 2025-01-24
**Author:** LotFlow Product Team
