/**
 * LegalFlow - Keyboard Shortcuts Modal
 * Displays all available keyboard shortcuts
 */

import React, { useState, useEffect } from 'react';
import { X, Command, Keyboard } from 'lucide-react';
import { LegalModal } from '../ui/LegalModal';
import { LegalBadge } from '../ui/LegalBadge';
import type { KeyboardShortcut } from '@/hooks/legal/useKeyboardShortcuts';

interface KeyboardShortcutsModalProps {
  shortcuts: KeyboardShortcut[];
}

export const KeyboardShortcutsModal: React.FC<KeyboardShortcutsModalProps> = ({ shortcuts }) => {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    const handleShow = () => setIsOpen(true);
    window.addEventListener('legalflow:show-shortcuts', handleShow);
    return () => window.removeEventListener('legalflow:show-shortcuts', handleShow);
  }, []);

  const categories = {
    navigation: { title: 'Navigation', icon: '🧭', color: 'text-blue-400' },
    actions: { title: 'Actions', icon: '⚡', color: 'text-amber-400' },
    search: { title: 'Search', icon: '🔍', color: 'text-green-400' },
    general: { title: 'General', icon: '⚙️', color: 'text-gray-400' },
  } as const;

  const groupedShortcuts = shortcuts.reduce((acc, shortcut) => {
    if (!acc[shortcut.category]) {
      acc[shortcut.category] = [];
    }
    acc[shortcut.category].push(shortcut);
    return acc;
  }, {} as Record<string, KeyboardShortcut[]>);

  const formatKey = (shortcut: KeyboardShortcut): string => {
    const parts: string[] = [];
    if (shortcut.ctrl) parts.push('Ctrl');
    if (shortcut.shift) parts.push('Shift');
    if (shortcut.alt) parts.push('Alt');
    parts.push(shortcut.key.toUpperCase());
    return parts.join(' + ');
  };

  return (
    <LegalModal
      isOpen={isOpen}
      onClose={() => setIsOpen(false)}
      title="Keyboard Shortcuts"
      size="lg"
    >
      <div className="space-y-6">
        {/* Header Info */}
        <div className="flex items-center gap-3 p-4 rounded-lg bg-blue-950/50 border border-blue-500/30">
          <Keyboard className="w-6 h-6 text-blue-400" />
          <p className="text-sm text-blue-200">
            Use these keyboard shortcuts to navigate and perform actions quickly throughout LegalFlow.
          </p>
        </div>

        {/* Shortcuts by Category */}
        {Object.entries(categories).map(([key, category]) => {
          const categoryShortcuts = groupedShortcuts[key as keyof typeof categories];
          if (!categoryShortcuts || categoryShortcuts.length === 0) return null;

          return (
            <div key={key}>
              <h3 className="text-lg font-semibold mb-3 flex items-center gap-2">
                <span>{category.icon}</span>
                <span className={category.color}>{category.title}</span>
              </h3>

              <div className="space-y-2">
                {categoryShortcuts.map((shortcut, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 rounded-lg bg-legal-surface-elevated border border-legal-border hover:border-legal-primary/50 transition-colors"
                  >
                    <span className="text-sm text-legal-text-primary">{shortcut.description}</span>
                    <div className="flex items-center gap-1">
                      {shortcut.ctrl && (
                        <kbd className="px-2 py-1 text-xs font-mono bg-legal-primary/20 text-legal-primary rounded border border-legal-primary/40">
                          {navigator.platform.includes('Mac') ? '⌘' : 'Ctrl'}
                        </kbd>
                      )}
                      {shortcut.shift && (
                        <kbd className="px-2 py-1 text-xs font-mono bg-legal-primary/20 text-legal-primary rounded border border-legal-primary/40">
                          ⇧
                        </kbd>
                      )}
                      {shortcut.alt && (
                        <kbd className="px-2 py-1 text-xs font-mono bg-legal-primary/20 text-legal-primary rounded border border-legal-primary/40">
                          Alt
                        </kbd>
                      )}
                      <kbd className="px-2 py-1 text-xs font-mono bg-legal-primary/20 text-legal-primary rounded border border-legal-primary/40">
                        {shortcut.key.toUpperCase()}
                      </kbd>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}

        {/* Footer Tip */}
        <div className="pt-4 border-t border-legal-border">
          <p className="text-xs text-legal-text-muted text-center">
            Press <kbd className="px-2 py-1 text-xs font-mono bg-legal-surface-elevated rounded border border-legal-border">Shift</kbd> + <kbd className="px-2 py-1 text-xs font-mono bg-legal-surface-elevated rounded border border-legal-border">?</kbd> to show this help dialog
          </p>
        </div>
      </div>
    </LegalModal>
  );
};
