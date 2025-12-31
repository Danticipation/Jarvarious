// ============================================================================
// Support Context Provider - Collects page context for AI support
// ============================================================================

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useLocation } from 'react-router-dom';
import type { SupportContext, ErrorContext } from '@/types/support';

// ============================================================================
// Types
// ============================================================================

interface SupportContextValue {
  context: SupportContext;
  updateContext: (updates: Partial<SupportContext>) => void;
  addError: (error: ErrorContext) => void;
  clearErrors: () => void;
}

interface SupportContextProviderProps {
  children: React.ReactNode;
}

// ============================================================================
// Context
// ============================================================================

const SupportContextContext = createContext<SupportContextValue | undefined>(undefined);

// ============================================================================
// Provider Component
// ============================================================================

export const SupportContextProvider: React.FC<SupportContextProviderProps> = ({ children }) => {
  const location = useLocation();

  // Initialize context state
  const [context, setContext] = useState<SupportContext>({
    currentRoute: location.pathname,
    screenName: getScreenName(location.pathname),
    theme: detectTheme(),
    dataMode: 'live', // Default to live, can be overridden
    recentErrors: [],
    appVersion: getAppVersion(),
    buildSha: getBuildSha(),
    userAgent: navigator.userAgent,
  });

  // Update route when location changes
  useEffect(() => {
    setContext((prev) => ({
      ...prev,
      currentRoute: location.pathname,
      screenName: getScreenName(location.pathname),
    }));
  }, [location]);

  // Monitor theme changes
  useEffect(() => {
    const observer = new MutationObserver(() => {
      setContext((prev) => ({ ...prev, theme: detectTheme() }));
    });

    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ['class'],
    });

    return () => observer.disconnect();
  }, []);

  // Update context
  const updateContext = useCallback((updates: Partial<SupportContext>) => {
    setContext((prev) => ({ ...prev, ...updates }));
  }, []);

  // Add error to context
  const addError = useCallback((error: ErrorContext) => {
    setContext((prev) => ({
      ...prev,
      recentErrors: [
        error,
        ...(prev.recentErrors || []).slice(0, 4), // Keep last 5 errors
      ],
    }));
  }, []);

  // Clear errors
  const clearErrors = useCallback(() => {
    setContext((prev) => ({ ...prev, recentErrors: [] }));
  }, []);

  const value: SupportContextValue = {
    context,
    updateContext,
    addError,
    clearErrors,
  };

  return (
    <SupportContextContext.Provider value={value}>
      {children}
    </SupportContextContext.Provider>
  );
};

// ============================================================================
// Hook
// ============================================================================

export const useSupportContext = (): SupportContextValue => {
  const context = useContext(SupportContextContext);
  if (!context) {
    throw new Error('useSupportContext must be used within SupportContextProvider');
  }
  return context;
};

// ============================================================================
// Helper Functions
// ============================================================================

/**
 * Get human-readable screen name from route
 */
function getScreenName(pathname: string): string {
  const segments = pathname.split('/').filter(Boolean);

  if (segments.length === 0) return 'Dashboard';

  // Legal module routes
  if (segments[0] === 'legal') {
    if (segments.length === 1) return 'Legal Dashboard';

    const screen = segments[1];
    switch (screen) {
      case 'matters':
        return segments[2] ? 'Matter Details' : 'Matters List';
      case 'clients':
        return segments[2] ? 'Client Details' : 'Clients List';
      case 'documents':
        return 'Documents';
      case 'calendar':
        return 'Calendar';
      case 'billing':
        return 'Billing';
      case 'trust':
        return 'Trust Accounting';
      case 'reports':
        return 'Reports';
      case 'settings':
        return 'Settings';
      default:
        return `Legal ${screen.charAt(0).toUpperCase() + screen.slice(1)}`;
    }
  }

  // Support/Feedback routes
  if (segments[0] === 'support') return 'Support';
  if (segments[0] === 'feedback') return 'Feature Requests';

  // Default: capitalize first segment
  return segments[0].charAt(0).toUpperCase() + segments[0].slice(1);
}

/**
 * Detect current theme (light or dark)
 */
function detectTheme(): 'light' | 'dark' {
  // Check for light class on html element
  if (document.documentElement.classList.contains('light')) {
    return 'light';
  }

  // Check for explicit dark class
  if (document.documentElement.classList.contains('dark')) {
    return 'dark';
  }

  // Check system preference
  if (window.matchMedia && window.matchMedia('(prefers-color-scheme: light)').matches) {
    return 'light';
  }

  return 'dark'; // Default to dark
}

/**
 * Get app version from package.json or meta tag
 */
function getAppVersion(): string | undefined {
  const metaTag = document.querySelector('meta[name="app-version"]');
  return metaTag?.getAttribute('content') || undefined;
}

/**
 * Get build SHA from meta tag or environment
 */
function getBuildSha(): string | undefined {
  const metaTag = document.querySelector('meta[name="build-sha"]');
  return metaTag?.getAttribute('content') || undefined;
}

// ============================================================================
// Export Default
// ============================================================================

export default SupportContextProvider;
