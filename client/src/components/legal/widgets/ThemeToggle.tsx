/**
 * LegalFlow - Theme Toggle Component
 * Switches between light and dark mode with localStorage persistence
 * Light mode is the default theme
 */

import React, { useState, useEffect } from 'react';
import { Sun, Moon } from 'lucide-react';

const STORAGE_KEY = 'legalflow-theme';

// Apply theme immediately before React renders to prevent flash
const initializeTheme = () => {
  const stored = localStorage.getItem(STORAGE_KEY) as 'light' | 'dark' | null;
  const theme = stored || 'light'; // Default to light mode
  const root = document.documentElement;

  if (theme === 'light') {
    root.classList.add('light');
    root.classList.remove('dark');
  } else {
    root.classList.remove('light');
    root.classList.add('dark');
  }

  return theme;
};

export const ThemeToggle: React.FC = () => {
  // Initialize from localStorage with light as default
  const [theme, setTheme] = useState<'light' | 'dark'>(() => initializeTheme());

  // Apply theme class to document root when theme changes
  useEffect(() => {
    const root = document.documentElement;

    if (theme === 'light') {
      root.classList.add('light');
      root.classList.remove('dark');
    } else {
      root.classList.remove('light');
      root.classList.add('dark');
    }

    // Persist to localStorage
    localStorage.setItem(STORAGE_KEY, theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme(prev => prev === 'dark' ? 'light' : 'dark');
  };

  return (
    <button
      onClick={toggleTheme}
      className="w-11 h-11 flex items-center justify-center text-[var(--lf-text-secondary)] hover:text-[var(--lf-text-primary)] hover:bg-[var(--lf-surface-hover)] rounded-lg transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lf-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--lf-bg-base)]"
      title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
    >
      {theme === 'dark' ? (
        <Sun className="w-5 h-5" strokeWidth={2} />
      ) : (
        <Moon className="w-5 h-5" strokeWidth={2} />
      )}
    </button>
  );
};
