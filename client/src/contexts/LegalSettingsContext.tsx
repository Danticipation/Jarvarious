/**
 * LegalFlow - Settings Context
 * Manages theme (light/dark) and data mode (mock/live) settings
 */

import React, { createContext, useContext, useState, useEffect } from 'react';

// ============================================================================
// TYPES
// ============================================================================

export type Theme = 'light' | 'dark';
export type DataMode = 'mock' | 'live';

interface LegalSettings {
  theme: Theme;
  dataMode: DataMode;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  setDataMode: (mode: DataMode) => void;
  toggleDataMode: () => void;
}

// ============================================================================
// CONTEXT
// ============================================================================

const LegalSettingsContext = createContext<LegalSettings | undefined>(undefined);

export const useLegalSettings = () => {
  const context = useContext(LegalSettingsContext);
  if (!context) {
    throw new Error('useLegalSettings must be used within LegalSettingsProvider');
  }
  return context;
};

// ============================================================================
// STORAGE KEYS
// ============================================================================

const THEME_STORAGE_KEY = 'legalflow-theme';
const DATA_MODE_STORAGE_KEY = 'legalflow-data-mode';

// ============================================================================
// PROVIDER
// ============================================================================

export const LegalSettingsProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  // Initialize theme from localStorage or default to light
  const [theme, setThemeState] = useState<Theme>(() => {
    const stored = localStorage.getItem(THEME_STORAGE_KEY);
    return (stored as Theme) || 'light';
  });

  // Initialize data mode from localStorage or default to mock for demo purposes
  const [dataMode, setDataModeState] = useState<DataMode>(() => {
    const stored = localStorage.getItem(DATA_MODE_STORAGE_KEY);
    return (stored as DataMode) || 'mock';
  });

  // Apply theme to document
  useEffect(() => {
    const root = document.documentElement;

    if (theme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.add('light');
      root.classList.remove('dark');
    }

    localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  // Persist data mode
  useEffect(() => {
    localStorage.setItem(DATA_MODE_STORAGE_KEY, dataMode);
  }, [dataMode]);

  const setTheme = (newTheme: Theme) => {
    setThemeState(newTheme);
  };

  const toggleTheme = () => {
    setThemeState((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  const setDataMode = (mode: DataMode) => {
    setDataModeState(mode);
  };

  const toggleDataMode = () => {
    setDataModeState((prev) => (prev === 'mock' ? 'live' : 'mock'));
  };

  const value: LegalSettings = {
    theme,
    dataMode,
    setTheme,
    toggleTheme,
    setDataMode,
    toggleDataMode,
  };

  return (
    <LegalSettingsContext.Provider value={value}>
      {children}
    </LegalSettingsContext.Provider>
  );
};
