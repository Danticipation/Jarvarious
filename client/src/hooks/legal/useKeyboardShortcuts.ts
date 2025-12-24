/**
 * LegalFlow - Keyboard Shortcuts Hook
 * Provides keyboard navigation and shortcuts throughout the app
 */

import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

export interface KeyboardShortcut {
  key: string;
  ctrl?: boolean;
  shift?: boolean;
  alt?: boolean;
  description: string;
  action: () => void;
  category: 'navigation' | 'actions' | 'search' | 'general';
}

export const useKeyboardShortcuts = (shortcuts: KeyboardShortcut[]) => {
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      for (const shortcut of shortcuts) {
        const ctrlMatch = shortcut.ctrl ? (event.ctrlKey || event.metaKey) : !event.ctrlKey && !event.metaKey;
        const shiftMatch = shortcut.shift ? event.shiftKey : !event.shiftKey;
        const altMatch = shortcut.alt ? event.altKey : !event.altKey;
        const keyMatch = event.key.toLowerCase() === shortcut.key.toLowerCase();

        if (ctrlMatch && shiftMatch && altMatch && keyMatch) {
          event.preventDefault();
          shortcut.action();
          break;
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [shortcuts]);
};

// ============================================================================
// GLOBAL LEGALFLOW SHORTCUTS
// ============================================================================

export const useLegalFlowShortcuts = () => {
  const navigate = useNavigate();

  const shortcuts: KeyboardShortcut[] = [
    // Navigation
    {
      key: 'd',
      ctrl: true,
      description: 'Go to Dashboard',
      action: () => navigate('/legal/dashboard'),
      category: 'navigation',
    },
    {
      key: 'm',
      ctrl: true,
      description: 'Go to Matters',
      action: () => navigate('/legal/matters'),
      category: 'navigation',
    },
    {
      key: 'c',
      ctrl: true,
      description: 'Go to Clients',
      action: () => navigate('/legal/clients'),
      category: 'navigation',
    },
    {
      key: 'b',
      ctrl: true,
      description: 'Go to Billing',
      action: () => navigate('/legal/billing'),
      category: 'navigation',
    },
    {
      key: ',',
      ctrl: true,
      description: 'Go to Settings',
      action: () => navigate('/legal/settings'),
      category: 'navigation',
    },

    // Actions
    {
      key: 'n',
      ctrl: true,
      shift: true,
      description: 'New Matter',
      action: () => {
        // This will be handled by the page component
        window.dispatchEvent(new CustomEvent('legalflow:new-matter'));
      },
      category: 'actions',
    },
    {
      key: 't',
      ctrl: true,
      shift: true,
      description: 'Log Time',
      action: () => {
        window.dispatchEvent(new CustomEvent('legalflow:log-time'));
      },
      category: 'actions',
    },
    {
      key: 'i',
      ctrl: true,
      shift: true,
      description: 'New Invoice',
      action: () => {
        window.dispatchEvent(new CustomEvent('legalflow:new-invoice'));
      },
      category: 'actions',
    },

    // Search
    {
      key: 'k',
      ctrl: true,
      description: 'Open Command Palette',
      action: () => {
        window.dispatchEvent(new CustomEvent('legalflow:open-command-palette'));
      },
      category: 'search',
    },
    {
      key: 'f',
      ctrl: true,
      description: 'Search',
      action: () => {
        window.dispatchEvent(new CustomEvent('legalflow:focus-search'));
      },
      category: 'search',
    },

    // General
    {
      key: '?',
      shift: true,
      description: 'Show Keyboard Shortcuts',
      action: () => {
        window.dispatchEvent(new CustomEvent('legalflow:show-shortcuts'));
      },
      category: 'general',
    },
  ];

  useKeyboardShortcuts(shortcuts);

  return { shortcuts };
};
