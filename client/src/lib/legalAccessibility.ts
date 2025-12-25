/**
 * LegalFlow - Accessibility Utilities
 * WCAG 2.1 AA compliance helpers
 */

// ============================================================================
// ARIA LABELS
// ============================================================================

export const ariaLabels = {
  navigation: {
    main: 'Main navigation',
    user: 'User menu',
    breadcrumb: 'Breadcrumb navigation',
    pagination: 'Pagination navigation',
    tabs: 'Tab navigation',
  },
  regions: {
    header: 'Site header',
    main: 'Main content',
    aside: 'Sidebar',
    footer: 'Site footer',
    search: 'Search',
    filters: 'Filters',
  },
  buttons: {
    close: 'Close',
    menu: 'Menu',
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    edit: 'Edit',
    add: 'Add',
    remove: 'Remove',
    search: 'Search',
    filter: 'Filter',
    sort: 'Sort',
    more: 'More options',
  },
  forms: {
    required: 'Required field',
    optional: 'Optional field',
    error: 'Error message',
    help: 'Help text',
  },
  status: {
    loading: 'Loading',
    success: 'Success',
    error: 'Error',
    warning: 'Warning',
    info: 'Information',
  },
};

// ============================================================================
// FOCUS MANAGEMENT
// ============================================================================

/**
 * Trap focus within a modal or dialog
 */
export const trapFocus = (element: HTMLElement) => {
  const focusableElements = element.querySelectorAll<HTMLElement>(
    'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
  );

  const firstElement = focusableElements[0];
  const lastElement = focusableElements[focusableElements.length - 1];

  const handleTabKey = (e: KeyboardEvent) => {
    if (e.key !== 'Tab') return;

    if (e.shiftKey) {
      // Shift + Tab
      if (document.activeElement === firstElement) {
        e.preventDefault();
        lastElement.focus();
      }
    } else {
      // Tab
      if (document.activeElement === lastElement) {
        e.preventDefault();
        firstElement.focus();
      }
    }
  };

  element.addEventListener('keydown', handleTabKey);

  // Return cleanup function
  return () => {
    element.removeEventListener('keydown', handleTabKey);
  };
};

/**
 * Get the first focusable element in a container
 */
export const getFirstFocusable = (container: HTMLElement): HTMLElement | null => {
  const focusable = container.querySelectorAll<HTMLElement>(
    'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
  );

  return focusable[0] || null;
};

/**
 * Focus the first element in a container
 */
export const focusFirstElement = (container: HTMLElement) => {
  const first = getFirstFocusable(container);
  if (first) {
    first.focus();
  }
};

/**
 * Save and restore focus
 */
export const createFocusManager = () => {
  let previousElement: HTMLElement | null = null;

  return {
    save: () => {
      previousElement = document.activeElement as HTMLElement;
    },
    restore: () => {
      if (previousElement && previousElement.focus) {
        previousElement.focus();
      }
    },
  };
};

// ============================================================================
// KEYBOARD NAVIGATION
// ============================================================================

export const keyboardKeys = {
  ENTER: 'Enter',
  SPACE: ' ',
  ESCAPE: 'Escape',
  ARROW_UP: 'ArrowUp',
  ARROW_DOWN: 'ArrowDown',
  ARROW_LEFT: 'ArrowLeft',
  ARROW_RIGHT: 'ArrowRight',
  TAB: 'Tab',
  HOME: 'Home',
  END: 'End',
} as const;

/**
 * Check if an element is keyboard-accessible
 */
export const isKeyboardAccessible = (element: HTMLElement): boolean => {
  const tabIndex = element.getAttribute('tabindex');
  const isButton = element.tagName === 'BUTTON';
  const isLink = element.tagName === 'A' && element.hasAttribute('href');
  const isInput = ['INPUT', 'SELECT', 'TEXTAREA'].includes(element.tagName);

  return isButton || isLink || isInput || (tabIndex !== null && parseInt(tabIndex) >= 0);
};

/**
 * Make an element keyboard-accessible with Enter/Space support
 */
export const makeKeyboardAccessible = (
  element: HTMLElement,
  onClick: (e: Event) => void
): (() => void) => {
  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === keyboardKeys.ENTER || e.key === keyboardKeys.SPACE) {
      e.preventDefault();
      onClick(e);
    }
  };

  element.addEventListener('keydown', handleKeyDown);
  element.addEventListener('click', onClick);

  // Ensure element is focusable
  if (!isKeyboardAccessible(element)) {
    element.setAttribute('tabindex', '0');
  }

  // Add role if not interactive
  if (!['BUTTON', 'A'].includes(element.tagName)) {
    element.setAttribute('role', 'button');
  }

  // Return cleanup function
  return () => {
    element.removeEventListener('keydown', handleKeyDown);
    element.removeEventListener('click', onClick);
  };
};

// ============================================================================
// SCREEN READER UTILITIES
// ============================================================================

/**
 * Create a visually hidden element for screen readers
 */
export const visuallyHiddenStyle: React.CSSProperties = {
  position: 'absolute',
  width: '1px',
  height: '1px',
  padding: 0,
  margin: '-1px',
  overflow: 'hidden',
  clip: 'rect(0, 0, 0, 0)',
  whiteSpace: 'nowrap',
  border: 0,
};

/**
 * Announce message to screen readers
 */
export const announceToScreenReader = (message: string, priority: 'polite' | 'assertive' = 'polite') => {
  const announcement = document.createElement('div');
  announcement.setAttribute('role', 'status');
  announcement.setAttribute('aria-live', priority);
  announcement.setAttribute('aria-atomic', 'true');
  announcement.style.position = 'absolute';
  announcement.style.left = '-10000px';
  announcement.style.width = '1px';
  announcement.style.height = '1px';
  announcement.style.overflow = 'hidden';

  announcement.textContent = message;

  document.body.appendChild(announcement);

  // Remove after announcement
  setTimeout(() => {
    document.body.removeChild(announcement);
  }, 1000);
};

// ============================================================================
// COLOR CONTRAST
// ============================================================================

/**
 * Calculate relative luminance for WCAG contrast
 */
const getRelativeLuminance = (rgb: [number, number, number]): number => {
  const [r, g, b] = rgb.map((val) => {
    const normalized = val / 255;
    return normalized <= 0.03928
      ? normalized / 12.92
      : Math.pow((normalized + 0.055) / 1.055, 2.4);
  });

  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

/**
 * Calculate contrast ratio between two colors
 */
export const getContrastRatio = (
  color1: [number, number, number],
  color2: [number, number, number]
): number => {
  const lum1 = getRelativeLuminance(color1);
  const lum2 = getRelativeLuminance(color2);

  const lighter = Math.max(lum1, lum2);
  const darker = Math.min(lum1, lum2);

  return (lighter + 0.05) / (darker + 0.05);
};

/**
 * Check if color contrast meets WCAG AA standards
 */
export const meetsContrastAA = (
  color1: [number, number, number],
  color2: [number, number, number],
  isLargeText = false
): boolean => {
  const ratio = getContrastRatio(color1, color2);
  return isLargeText ? ratio >= 3 : ratio >= 4.5;
};

// ============================================================================
// RESPONSIVE BREAKPOINTS
// ============================================================================

export const breakpoints = {
  xs: '320px',   // Mobile portrait
  sm: '640px',   // Mobile landscape
  md: '768px',   // Tablet portrait
  lg: '1024px',  // Tablet landscape / Small desktop
  xl: '1280px',  // Desktop
  '2xl': '1536px', // Large desktop
} as const;

export type Breakpoint = keyof typeof breakpoints;

/**
 * Check if current viewport matches a breakpoint
 */
export const useMediaQuery = (query: string): boolean => {
  const [matches, setMatches] = React.useState(false);

  React.useEffect(() => {
    const media = window.matchMedia(query);
    if (media.matches !== matches) {
      setMatches(media.matches);
    }

    const listener = () => setMatches(media.matches);
    media.addEventListener('change', listener);

    return () => media.removeEventListener('change', listener);
  }, [matches, query]);

  return matches;
};

/**
 * Check if viewport is at or above a breakpoint
 */
export const isBreakpoint = (breakpoint: Breakpoint): boolean => {
  if (typeof window === 'undefined') return false;
  return window.matchMedia(`(min-width: ${breakpoints[breakpoint]})`).matches;
};

// ============================================================================
// FORM ACCESSIBILITY
// ============================================================================

/**
 * Generate unique ID for form fields
 */
let idCounter = 0;
export const generateFormId = (prefix: string): string => {
  return `${prefix}-${++idCounter}`;
};

/**
 * Get error message ID for aria-describedby
 */
export const getErrorId = (fieldId: string): string => {
  return `${fieldId}-error`;
};

/**
 * Get help text ID for aria-describedby
 */
export const getHelpId = (fieldId: string): string => {
  return `${fieldId}-help`;
};

// Import React for useMediaQuery hook
import React from 'react';
