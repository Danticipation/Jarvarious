/**
 * LegalFlow - Theme Toggle Component
 * Switches between light and dark mode with localStorage persistence
 */

import React, { useState, useEffect } from 'react';
import { Sun, Moon } from 'lucide-react';

const STORAGE_KEY = 'legalflow-theme';

export const ThemeToggle: React.FC = () => {
  // Initialize from localStorage (default to 'dark')
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    return (stored as 'light' | 'dark') || 'dark';
  });

  // Apply theme class to document root on mount and when theme changes
  useEffect(() => {
    const root = document.documentElement;

    if (theme === 'light') {
      root.classList.add('light');
    } else {
      root.classList.remove('light');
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
      className="p-2 text-[var(--legal-text-secondary)] hover:text-[var(--legal-text-primary)] hover:bg-[var(--legal-surface-hover)] rounded-lg transition-colors duration-150"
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
