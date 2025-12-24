/**
 * LegalBot.ai - Theme Configuration
 * Centralized theme constants and utilities
 */

import { PracticeArea, MatterStatus, DeadlineType, EventType } from '@/types/legal';

// ============================================================================
// COLOR CONSTANTS
// ============================================================================

export const LegalColors = {
  // Navy Scale - Professional legal palette
  navy: {
    50: '#f0f4f8',
    100: '#d9e2ec',
    200: '#bcccdc',
    300: '#9fb3c8',
    400: '#829ab1',
    500: '#627d98',
    600: '#486581',
    700: '#3d72b4',  // Prompt spec: Trust, authority
    800: '#1e4778',  // Prompt spec: Deep professional
    900: '#0f2140',  // Prompt spec: Primary dark navy
  },

  // Primary Navy - Deep professional blue
  primary: {
    DEFAULT: '#1e4778',  // Mid navy from prompt
    hover: '#3d72b4',    // Lighter navy
    light: '#627d98',    // Soft navy
    dark: '#0f2140',     // Darkest navy
    glow: 'rgba(30, 71, 120, 0.5)',
  },

  // Gold Scale - Premium accent palette
  gold: {
    50: '#fffbea',
    100: '#fff3c4',
    200: '#fce588',
    300: '#fadb5f',
    400: '#e6b422',   // Prompt spec: Warm gold
    DEFAULT: '#d4a017', // Prompt spec: Primary gold
    500: '#d4a017',
    600: '#b8880f',
    700: '#9c6f0c',
    800: '#805809',
    900: '#644006',
    glow: 'rgba(212, 160, 23, 0.4)',
  },

  // Status
  status: {
    active: '#10b981',
    closed: '#6b7280',
    pending: '#f59e0b',
    urgent: '#ef4444',
    archived: '#4b5563',
  },

  // Risk
  risk: {
    low: '#10b981',
    medium: '#f59e0b',
    high: '#ef4444',
    critical: '#dc2626',
  },

  // Surfaces
  surface: {
    DEFAULT: '#0a0a0a',
    elevated: '#141414',
    glass: 'rgba(26, 26, 26, 0.7)',
    glassDark: 'rgba(10, 10, 10, 0.9)',
    document: '#1e293b',
    modal: 'rgba(0, 0, 0, 0.95)',
  },

  // Text
  text: {
    primary: '#f9fafb',
    secondary: '#d1d5db',
    muted: '#9ca3af',
    legal: '#e5e7eb',
    inverse: '#1f2937',
  },

  // Borders
  border: {
    DEFAULT: 'rgba(13, 130, 218, 0.3)',
    light: 'rgba(255, 255, 255, 0.1)',
    strong: '#0d82da',
    gold: 'rgba(240, 180, 41, 0.4)',
  },

  // Accents
  accent: {
    blue: '#0d82da',
    cyan: '#06b6d4',
    purple: '#a855f7',
    green: '#10b981',
    orange: '#f97316',
    annotation: '#fef3c7',
  },
} as const;

// ============================================================================
// PRACTICE AREA CONFIGURATION
// ============================================================================

export const PracticeAreaConfig: Record<PracticeArea, { icon: string; color: string; label: string }> = {
  litigation: {
    icon: '⚖️',
    color: '#0d82da',
    label: 'Litigation',
  },
  corporate: {
    icon: '🏢',
    color: '#10b981',
    label: 'Corporate',
  },
  'real-estate': {
    icon: '🏠',
    color: '#8b5cf6',
    label: 'Real Estate',
  },
  'family-law': {
    icon: '👨‍👩‍👧‍👦',
    color: '#ec4899',
    label: 'Family Law',
  },
  criminal: {
    icon: '⚠️',
    color: '#ef4444',
    label: 'Criminal',
  },
  immigration: {
    icon: '✈️',
    color: '#06b6d4',
    label: 'Immigration',
  },
  'intellectual-property': {
    icon: '💡',
    color: '#f59e0b',
    label: 'Intellectual Property',
  },
  employment: {
    icon: '💼',
    color: '#6366f1',
    label: 'Employment',
  },
  bankruptcy: {
    icon: '💰',
    color: '#f97316',
    label: 'Bankruptcy',
  },
  tax: {
    icon: '📊',
    color: '#14b8a6',
    label: 'Tax',
  },
  'estate-planning': {
    icon: '📜',
    color: '#a855f7',
    label: 'Estate Planning',
  },
  other: {
    icon: '📁',
    color: '#6b7280',
    label: 'Other',
  },
};

// ============================================================================
// MATTER STATUS CONFIGURATION
// ============================================================================

export const MatterStatusConfig: Record<MatterStatus, { color: string; label: string; icon: string }> = {
  active: {
    color: '#10b981',
    label: 'Active',
    icon: '✓',
  },
  pending: {
    color: '#f59e0b',
    label: 'Pending',
    icon: '○',
  },
  closed: {
    color: '#6b7280',
    label: 'Closed',
    icon: '✕',
  },
  archived: {
    color: '#4b5563',
    label: 'Archived',
    icon: '📦',
  },
};

// ============================================================================
// DEADLINE TYPE CONFIGURATION
// ============================================================================

export const DeadlineTypeConfig: Record<DeadlineType, { icon: string; color: string; label: string }> = {
  'court-filing': {
    icon: '⚖️',
    color: '#ef4444',
    label: 'Court Filing',
  },
  'statute-of-limitations': {
    icon: '⏰',
    color: '#dc2626',
    label: 'Statute of Limitations',
  },
  discovery: {
    icon: '🔍',
    color: '#f59e0b',
    label: 'Discovery',
  },
  hearing: {
    icon: '🏛️',
    color: '#ef4444',
    label: 'Hearing',
  },
  trial: {
    icon: '⚖️',
    color: '#dc2626',
    label: 'Trial',
  },
  appeal: {
    icon: '📝',
    color: '#ef4444',
    label: 'Appeal',
  },
  'response-due': {
    icon: '📤',
    color: '#f59e0b',
    label: 'Response Due',
  },
  internal: {
    icon: '📌',
    color: '#0d82da',
    label: 'Internal',
  },
  'client-deadline': {
    icon: '👤',
    color: '#8b5cf6',
    label: 'Client Deadline',
  },
};

// ============================================================================
// EVENT TYPE CONFIGURATION
// ============================================================================

export const EventTypeConfig: Record<EventType, { color: string; icon: string; label: string }> = {
  'court-date': {
    color: '#ef4444',
    icon: '⚖️',
    label: 'Court Date',
  },
  deposition: {
    color: '#f59e0b',
    icon: '📝',
    label: 'Deposition',
  },
  'client-meeting': {
    color: '#0d82da',
    icon: '👤',
    label: 'Client Meeting',
  },
  'internal-meeting': {
    color: '#6b7280',
    icon: '🏢',
    label: 'Internal Meeting',
  },
  deadline: {
    color: '#ef4444',
    icon: '⏰',
    label: 'Deadline',
  },
  'conference-call': {
    color: '#06b6d4',
    icon: '📞',
    label: 'Conference Call',
  },
  other: {
    color: '#6b7280',
    icon: '📅',
    label: 'Other',
  },
};

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Get color for deadline urgency based on days remaining
 */
export function getDeadlineUrgencyColor(daysRemaining: number): string {
  if (daysRemaining < 0) return LegalColors.risk.critical; // Overdue
  if (daysRemaining <= 3) return LegalColors.risk.high; // Critical
  if (daysRemaining <= 7) return LegalColors.risk.medium; // Warning
  if (daysRemaining <= 30) return LegalColors.status.pending; // Caution
  return LegalColors.risk.low; // Safe
}

/**
 * Get urgency level for deadline
 */
export function getDeadlineUrgency(daysRemaining: number): 'safe' | 'warning' | 'critical' | 'overdue' {
  if (daysRemaining < 0) return 'overdue';
  if (daysRemaining <= 3) return 'critical';
  if (daysRemaining <= 7) return 'warning';
  return 'safe';
}

/**
 * Get confidence color (0-100 scale)
 */
export function getConfidenceColor(confidence: number): string {
  if (confidence >= 90) return LegalColors.risk.low;
  if (confidence >= 70) return LegalColors.status.pending;
  if (confidence >= 50) return LegalColors.risk.medium;
  return LegalColors.risk.high;
}

/**
 * Format currency
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    minimumFractionDigits: 2,
  }).format(amount);
}

/**
 * Format hours
 */
export function formatHours(hours: number): string {
  if (hours === 0) return '0.00';
  return hours.toFixed(2);
}

/**
 * Format date
 */
export function formatDate(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(d);
}

/**
 * Format date with time
 */
export function formatDateTime(date: string | Date): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(d);
}

/**
 * Calculate days between dates
 */
export function daysBetween(date1: string | Date, date2: string | Date): number {
  const d1 = typeof date1 === 'string' ? new Date(date1) : date1;
  const d2 = typeof date2 === 'string' ? new Date(date2) : date2;
  const diffTime = d2.getTime() - d1.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
}

/**
 * Calculate days until deadline
 */
export function daysUntilDeadline(deadline: string | Date): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return daysBetween(today, deadline);
}

/**
 * Format deadline text
 */
export function formatDeadlineText(daysRemaining: number): string {
  if (daysRemaining < 0) {
    const daysPast = Math.abs(daysRemaining);
    return `${daysPast} ${daysPast === 1 ? 'day' : 'days'} overdue`;
  }
  if (daysRemaining === 0) return 'Due today';
  if (daysRemaining === 1) return 'Due tomorrow';
  return `${daysRemaining} days`;
}

/**
 * Get initials from name
 */
export function getInitials(firstName: string, lastName?: string): string {
  if (!lastName) {
    const words = firstName.split(' ');
    if (words.length > 1) {
      return (words[0][0] + words[1][0]).toUpperCase();
    }
    return firstName.substring(0, 2).toUpperCase();
  }
  return (firstName[0] + lastName[0]).toUpperCase();
}

/**
 * Generate matter number
 */
export function generateMatterNumber(year: number = new Date().getFullYear(), sequence: number): string {
  return `${year}-${sequence.toString().padStart(4, '0')}`;
}

/**
 * Generate invoice number
 */
export function generateInvoiceNumber(year: number = new Date().getFullYear(), sequence: number): string {
  return `INV-${year}-${sequence.toString().padStart(5, '0')}`;
}

/**
 * Calculate billable amount
 */
export function calculateBillableAmount(hours: number, rate: number): number {
  return Math.round(hours * rate * 100) / 100;
}

/**
 * Calculate total invoice amount
 */
export function calculateInvoiceTotal(
  subtotal: number,
  taxRate: number = 0
): { subtotal: number; tax: number; total: number } {
  const tax = Math.round(subtotal * taxRate * 100) / 100;
  const total = Math.round((subtotal + tax) * 100) / 100;
  return { subtotal, tax, total };
}

/**
 * Get file size display
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
}

/**
 * Truncate text with ellipsis
 */
export function truncate(text: string, maxLength: number): string {
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength - 3) + '...';
}

/**
 * Validate email format
 */
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Validate phone format (basic US format)
 */
export function isValidPhone(phone: string): boolean {
  const phoneRegex = /^[\d\s\-\(\)]+$/;
  const digitsOnly = phone.replace(/\D/g, '');
  return phoneRegex.test(phone) && digitsOnly.length === 10;
}

/**
 * Format phone number (US format)
 */
export function formatPhone(phone: string): string {
  const digitsOnly = phone.replace(/\D/g, '');
  if (digitsOnly.length !== 10) return phone;
  return `(${digitsOnly.substring(0, 3)}) ${digitsOnly.substring(3, 6)}-${digitsOnly.substring(6)}`;
}

/**
 * Get percentage color
 */
export function getPercentageColor(percentage: number, inverse: boolean = false): string {
  if (inverse) {
    if (percentage >= 90) return LegalColors.risk.high;
    if (percentage >= 70) return LegalColors.risk.medium;
    return LegalColors.risk.low;
  }

  if (percentage >= 90) return LegalColors.risk.low;
  if (percentage >= 70) return LegalColors.risk.medium;
  return LegalColors.risk.high;
}

// ============================================================================
// NAVIGATION CONSTANTS
// ============================================================================

export const LegalNavigation = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: '📊',
    path: '/legal/dashboard',
  },
  {
    id: 'matters',
    label: 'Matters',
    icon: '⚖️',
    path: '/legal/matters',
  },
  {
    id: 'clients',
    label: 'Clients',
    icon: '👥',
    path: '/legal/clients',
  },
  {
    id: 'documents',
    label: 'Documents',
    icon: '📄',
    path: '/legal/documents',
  },
  {
    id: 'calendar',
    label: 'Calendar',
    icon: '📅',
    path: '/legal/calendar',
  },
  {
    id: 'billing',
    label: 'Time & Billing',
    icon: '💰',
    path: '/legal/billing',
  },
  {
    id: 'trust',
    label: 'Trust Accounting',
    icon: '🏦',
    path: '/legal/trust',
  },
  {
    id: 'reports',
    label: 'Reports',
    icon: '📈',
    path: '/legal/reports',
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: '⚙️',
    path: '/legal/settings',
  },
] as const;

// ============================================================================
// TYPOGRAPHY CONSTANTS
// ============================================================================

export const LegalTypography = {
  fonts: {
    // Body text - highly readable
    sans: "'Inter', system-ui, sans-serif",
    // Headings - clean sans-serif (per prompt: DM Sans or Source Sans Pro)
    heading: "'DM Sans', 'Source Sans Pro', system-ui, sans-serif",
    // Legal documents - professional serif (per prompt: Crimson Pro or Source Serif Pro)
    serif: "'Crimson Pro', 'Source Serif Pro', 'Merriweather', Georgia, serif",
    // Display/Logo - elegant serif (per prompt: Playfair Display or Cormorant Garamond)
    display: "'Playfair Display', 'Cormorant Garamond', serif",
    // Monospace - case numbers, IDs (per prompt: JetBrains Mono)
    mono: "'JetBrains Mono', 'Consolas', monospace",
  },
  sizes: {
    xs: '0.75rem',
    sm: '0.875rem',
    base: '1rem',
    lg: '1.125rem',
    xl: '1.25rem',
    '2xl': '1.5rem',
    '3xl': '1.875rem',
    '4xl': '2.25rem',
  },
  weights: {
    normal: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
  },
} as const;

// ============================================================================
// SPACING CONSTANTS
// ============================================================================

export const LegalSpacing = {
  xs: '0.5rem',    // 8px
  sm: '0.75rem',   // 12px
  md: '1rem',      // 16px
  lg: '1.5rem',    // 24px
  xl: '2rem',      // 32px
  '2xl': '3rem',   // 48px
  '3xl': '4rem',   // 64px
} as const;

// ============================================================================
// SHADOW CONSTANTS
// ============================================================================

export const LegalShadows = {
  sm: '0 1px 2px rgba(0, 0, 0, 0.05)',
  md: '0 4px 6px rgba(0, 0, 0, 0.1)',
  lg: '0 10px 15px rgba(0, 0, 0, 0.15)',
  xl: '0 20px 25px rgba(0, 0, 0, 0.25)',
  '2xl': '0 25px 50px rgba(0, 0, 0, 0.35)',
  glowBlue: '0 0 20px rgba(13, 130, 218, 0.5)',
  glowBlueSoft: '0 0 15px rgba(13, 130, 218, 0.3)',
  glowBlueIntense: '0 0 30px rgba(13, 130, 218, 0.8)',
  glowGold: '0 0 20px rgba(240, 180, 41, 0.4)',
  glowGoldSoft: '0 0 15px rgba(240, 180, 41, 0.2)',
  glowGoldIntense: '0 0 30px rgba(240, 180, 41, 0.7)',
} as const;

// ============================================================================
// BORDER RADIUS CONSTANTS
// ============================================================================

export const LegalBorderRadius = {
  sm: '0.5rem',       // 8px
  md: '0.75rem',      // 12px
  lg: '1rem',         // 16px
  xl: '1.25rem',      // 20px - YoBot standard
  '2xl': '1.5rem',    // 24px
  full: '9999px',     // Fully rounded
} as const;

// ============================================================================
// ANIMATION CONSTANTS
// ============================================================================

export const LegalAnimations = {
  transition: {
    fast: '150ms cubic-bezier(0.4, 0, 0.2, 1)',
    base: '200ms cubic-bezier(0.4, 0, 0.2, 1)',
    slow: '300ms cubic-bezier(0.4, 0, 0.2, 1)',
  },
  duration: {
    fast: 150,
    base: 200,
    slow: 300,
  },
} as const;
