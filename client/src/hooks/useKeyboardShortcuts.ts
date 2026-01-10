/**
 * LegalFlow - Keyboard Shortcuts Hook
 *
 * Provides global keyboard shortcuts for power users
 * Improves accessibility and productivity
 *
 * Usage:
 * ```tsx
 * useKeyboardShortcuts({
 *   'cmd+k': () => openCommandPalette(),
 *   'cmd+n': () => createNewClient(),
 *   '/': () => focusSearch(),
 * });
 * ```
 */

import { useEffect, useCallback, useRef } from 'react';

type KeyboardShortcutHandler = (event: KeyboardEvent) => void;

interface KeyboardShortcut {
  key: string;
  handler: KeyboardShortcutHandler;
  description?: string;
  preventDefault?: boolean;
  stopPropagation?: boolean;
}

interface KeyboardShortcutsOptions {
  /**
   * Whether shortcuts are enabled
   */
  enabled?: boolean;

  /**
   * Disable shortcuts when user is typing in these elements
   */
  disableInInputs?: boolean;

  /**
   * Custom condition to disable shortcuts
   */
  shouldDisable?: () => boolean;
}

/**
 * Parse keyboard shortcut string into modifier keys and key
 * Example: "cmd+shift+k" -> { cmd: true, shift: true, key: "k" }
 */
function parseShortcut(shortcut: string): {
  ctrl: boolean;
  meta: boolean;  // cmd on Mac, Win on Windows
  alt: boolean;
  shift: boolean;
  key: string;
} {
  const parts = shortcut.toLowerCase().split('+');
  const key = parts[parts.length - 1];

  return {
    ctrl: parts.includes('ctrl'),
    meta: parts.includes('cmd') || parts.includes('meta'),
    alt: parts.includes('alt') || parts.includes('option'),
    shift: parts.includes('shift'),
    key,
  };
}

/**
 * Check if keyboard event matches the shortcut
 */
function matchesShortcut(event: KeyboardEvent, shortcut: string): boolean {
  const parsed = parseShortcut(shortcut);
  const eventKey = event.key.toLowerCase();

  // Check modifiers
  if (parsed.ctrl !== event.ctrlKey) return false;
  if (parsed.meta !== event.metaKey) return false;
  if (parsed.alt !== event.altKey) return false;
  if (parsed.shift !== event.shiftKey) return false;

  // Check key
  return eventKey === parsed.key;
}

/**
 * Check if element is an input-like element where we should not trigger shortcuts
 */
function isInputElement(element: Element | null): boolean {
  if (!element) return false;

  const tagName = element.tagName.toLowerCase();
  const inputTags = ['input', 'textarea', 'select'];

  if (inputTags.includes(tagName)) {
    return true;
  }

  // Check for contenteditable
  if (element.getAttribute('contenteditable') === 'true') {
    return true;
  }

  // Check if element is inside a contenteditable
  let parent = element.parentElement;
  while (parent) {
    if (parent.getAttribute('contenteditable') === 'true') {
      return true;
    }
    parent = parent.parentElement;
  }

  return false;
}

/**
 * Hook for registering keyboard shortcuts
 */
export function useKeyboardShortcuts(
  shortcuts: Record<string, KeyboardShortcutHandler | KeyboardShortcut>,
  options: KeyboardShortcutsOptions = {}
) {
  const {
    enabled = true,
    disableInInputs = true,
    shouldDisable,
  } = options;

  // Store shortcuts in ref to avoid re-registering on every render
  const shortcutsRef = useRef(shortcuts);
  shortcutsRef.current = shortcuts;

  // Store options in ref
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const handleKeyDown = useCallback((event: KeyboardEvent) => {
    // Check if shortcuts are enabled
    if (!optionsRef.current.enabled) return;

    // Check custom disable condition
    if (optionsRef.current.shouldDisable?.()) return;

    // Check if we should disable in input elements
    if (optionsRef.current.disableInInputs && isInputElement(event.target as Element)) {
      return;
    }

    // Find matching shortcut
    const shortcuts = shortcutsRef.current;
    for (const [shortcutKey, shortcutValue] of Object.entries(shortcuts)) {
      if (matchesShortcut(event, shortcutKey)) {
        // Determine if we should prevent default and stop propagation
        let preventDefault = true;
        let stopPropagation = true;
        let handler: KeyboardShortcutHandler;

        if (typeof shortcutValue === 'function') {
          handler = shortcutValue;
        } else {
          handler = shortcutValue.handler;
          preventDefault = shortcutValue.preventDefault ?? true;
          stopPropagation = shortcutValue.stopPropagation ?? true;
        }

        if (preventDefault) {
          event.preventDefault();
        }

        if (stopPropagation) {
          event.stopPropagation();
        }

        handler(event);
        return;
      }
    }
  }, []);

  useEffect(() => {
    if (!enabled) return;

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [enabled, handleKeyDown]);
}

/**
 * Hook for getting keyboard shortcut help text
 * Useful for displaying shortcuts in UI
 */
export function useShortcutHelp(shortcuts: Record<string, KeyboardShortcut>): Array<{
  key: string;
  description: string;
  displayKey: string;
}> {
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPod|iPad/i.test(navigator.platform);

  return Object.entries(shortcuts).map(([key, shortcut]) => {
    // Convert shortcut key to display format
    let displayKey = key
      .replace(/cmd/gi, isMac ? '⌘' : 'Ctrl')
      .replace(/meta/gi, isMac ? '⌘' : 'Win')
      .replace(/ctrl/gi, isMac ? '⌃' : 'Ctrl')
      .replace(/alt/gi, isMac ? '⌥' : 'Alt')
      .replace(/shift/gi, isMac ? '⇧' : 'Shift')
      .replace(/option/gi, '⌥')
      .replace(/\+/g, isMac ? '' : '+');

    return {
      key,
      description: shortcut.description || '',
      displayKey,
    };
  });
}

/**
 * Get platform-appropriate modifier key name
 */
export function getModifierKeyName(): 'cmd' | 'ctrl' {
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPod|iPad/i.test(navigator.platform);
  return isMac ? 'cmd' : 'ctrl';
}

/**
 * Format shortcut for display
 */
export function formatShortcut(shortcut: string): string {
  const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPod|iPad/i.test(navigator.platform);

  return shortcut
    .replace(/cmd/gi, isMac ? '⌘' : 'Ctrl')
    .replace(/meta/gi, isMac ? '⌘' : 'Win')
    .replace(/ctrl/gi, isMac ? '⌃' : 'Ctrl')
    .replace(/alt/gi, isMac ? '⌥' : 'Alt')
    .replace(/shift/gi, isMac ? '⇧' : 'Shift')
    .replace(/option/gi, '⌥')
    .replace(/\+/g, isMac ? ' ' : ' + ')
    .toUpperCase();
}
