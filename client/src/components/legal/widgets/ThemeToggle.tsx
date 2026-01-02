/**
 * LegalFlow - Theme Toggle Component
 * Switches between light and dark mode with localStorage persistence
 *
 * IMPORTANT: Light mode is the DEFAULT base state (no class required)
 * Dark mode is applied ONLY via .dark class on documentElement
 * This component ONLY toggles the .dark class - nothing else
 */

import React, { useState, useEffect } from 'react';
import { Sun, Moon } from 'lucide-react';

const STORAGE_KEY = 'legalflow-theme';

/**
 * Initialize theme before React renders to prevent flash
 * Returns true if dark mode should be active, false for light (default)
 */
const initializeTheme = (): boolean => {
  const stored = localStorage.getItem(STORAGE_KEY);
  const isDark = stored === 'dark'; // Only 'dark' activates dark mode
  const root = document.documentElement;

  if (isDark) {
    root.classList.add('dark');
  } else {
    // Light mode is default - just ensure .dark is not present
    root.classList.remove('dark');
  }

  return isDark;
};

export const ThemeToggle: React.FC = () => {
  // Initialize from localStorage - true for dark, false for light (default)
  const [isDark, setIsDark] = useState<boolean>(() => initializeTheme());

  // Apply theme class to document root when theme changes
  useEffect(() => {
    const root = document.documentElement;

    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }

    // Persist to localStorage
    localStorage.setItem(STORAGE_KEY, isDark ? 'dark' : 'light');
  }, [isDark]);

  const toggleTheme = () => {
    setIsDark(prev => !prev);
  };

  return (
    <button
      onClick={toggleTheme}
      className="w-11 h-11 flex items-center justify-center text-[var(--lf-text-secondary)] hover:text-[var(--lf-text-primary)] hover:bg-[var(--lf-surface-hover)] rounded-lg transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lf-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--lf-bg-base)]"
      title={`Switch to ${isDark ? 'light' : 'dark'} mode`}
      aria-label={`Switch to ${isDark ? 'light' : 'dark'} mode`}
    >
      {isDark ? (
        <Sun className="w-5 h-5" strokeWidth={2} />
      ) : (
        <Moon className="w-5 h-5" strokeWidth={2} />
      )}
    </button>
  );
};
