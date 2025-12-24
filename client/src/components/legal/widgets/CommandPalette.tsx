/**
 * LegalBot.ai - Command Palette Component
 * Quick search and navigation (Cmd+K / Ctrl+K)
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, ArrowRight, Hash, User, FileText, Calendar, DollarSign, Settings } from 'lucide-react';
import { cn } from '@/lib/utils';
import { LegalInput } from '../ui/LegalInput';

// ============================================================================
// TYPES
// ============================================================================

export interface CommandItem {
  id: string;
  label: string;
  description?: string;
  icon?: React.ReactNode;
  action: () => void;
  keywords?: string[];
  category?: string;
}

export interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  customCommands?: CommandItem[];
}

// ============================================================================
// COMPONENT
// ============================================================================

export const CommandPalette: React.FC<CommandPaletteProps> = ({ isOpen, onClose, customCommands = [] }) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  // Default navigation commands
  const defaultCommands: CommandItem[] = useMemo(
    () => [
      {
        id: 'dashboard',
        label: 'Dashboard',
        description: 'Go to dashboard',
        icon: <Hash className="w-4 h-4" />,
        action: () => navigate('/legal/dashboard'),
        keywords: ['home', 'overview'],
        category: 'Navigation',
      },
      {
        id: 'matters',
        label: 'Matters',
        description: 'View all matters',
        icon: <FileText className="w-4 h-4" />,
        action: () => navigate('/legal/matters'),
        keywords: ['cases', 'files'],
        category: 'Navigation',
      },
      {
        id: 'clients',
        label: 'Clients',
        description: 'View all clients',
        icon: <User className="w-4 h-4" />,
        action: () => navigate('/legal/clients'),
        keywords: ['contacts', 'people'],
        category: 'Navigation',
      },
      {
        id: 'documents',
        label: 'Documents',
        description: 'Browse documents',
        icon: <FileText className="w-4 h-4" />,
        action: () => navigate('/legal/documents'),
        keywords: ['files', 'pdfs'],
        category: 'Navigation',
      },
      {
        id: 'calendar',
        label: 'Calendar',
        description: 'View calendar',
        icon: <Calendar className="w-4 h-4" />,
        action: () => navigate('/legal/calendar'),
        keywords: ['events', 'schedule', 'dates'],
        category: 'Navigation',
      },
      {
        id: 'billing',
        label: 'Time & Billing',
        description: 'Manage time and billing',
        icon: <DollarSign className="w-4 h-4" />,
        action: () => navigate('/legal/billing'),
        keywords: ['time', 'invoices', 'payments'],
        category: 'Navigation',
      },
      {
        id: 'trust',
        label: 'Trust Accounting',
        description: 'Manage trust accounts',
        icon: <DollarSign className="w-4 h-4" />,
        action: () => navigate('/legal/trust'),
        keywords: ['iolta', 'escrow'],
        category: 'Navigation',
      },
      {
        id: 'reports',
        label: 'Reports',
        description: 'View analytics and reports',
        icon: <Hash className="w-4 h-4" />,
        action: () => navigate('/legal/reports'),
        keywords: ['analytics', 'stats'],
        category: 'Navigation',
      },
      {
        id: 'settings',
        label: 'Settings',
        description: 'Configure settings',
        icon: <Settings className="w-4 h-4" />,
        action: () => navigate('/legal/settings'),
        keywords: ['preferences', 'config'],
        category: 'Navigation',
      },
      {
        id: 'new-matter',
        label: 'New Matter',
        description: 'Create a new matter',
        icon: <FileText className="w-4 h-4" />,
        action: () => navigate('/legal/matters/new'),
        keywords: ['create', 'add'],
        category: 'Actions',
      },
      {
        id: 'new-client',
        label: 'New Client',
        description: 'Add a new client',
        icon: <User className="w-4 h-4" />,
        action: () => navigate('/legal/clients/new'),
        keywords: ['create', 'add'],
        category: 'Actions',
      },
    ],
    [navigate]
  );

  const allCommands = [...defaultCommands, ...customCommands];

  // Filter commands based on query
  const filteredCommands = useMemo(() => {
    if (!query.trim()) return allCommands;

    const lowerQuery = query.toLowerCase();

    return allCommands.filter(cmd => {
      const matchLabel = cmd.label.toLowerCase().includes(lowerQuery);
      const matchDescription = cmd.description?.toLowerCase().includes(lowerQuery);
      const matchKeywords = cmd.keywords?.some(kw => kw.toLowerCase().includes(lowerQuery));

      return matchLabel || matchDescription || matchKeywords;
    });
  }, [query, allCommands]);

  // Group commands by category
  const groupedCommands = useMemo(() => {
    const groups: Record<string, CommandItem[]> = {};

    filteredCommands.forEach(cmd => {
      const category = cmd.category || 'Other';
      if (!groups[category]) {
        groups[category] = [];
      }
      groups[category].push(cmd);
    });

    return groups;
  }, [filteredCommands]);

  // Keyboard navigation
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (!isOpen) return;

      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIndex(prev => (prev + 1) % filteredCommands.length);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIndex(prev => (prev - 1 + filteredCommands.length) % filteredCommands.length);
      } else if (e.key === 'Enter') {
        e.preventDefault();
        if (filteredCommands[selectedIndex]) {
          filteredCommands[selectedIndex].action();
          onClose();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, filteredCommands, selectedIndex, onClose]);

  // Reset state when opening
  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setSelectedIndex(0);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[var(--legal-z-modal-backdrop)] flex items-start justify-center pt-24 animate-fade-in"
      onClick={onClose}
    >
      <div
        className="legal-card w-full max-w-2xl p-0 border-2 border-legal-primary shadow-2xl animate-slide-in-down"
        onClick={e => e.stopPropagation()}
      >
        {/* Search Input */}
        <div className="p-4 border-b border-legal-border">
          <LegalInput
            value={query}
            onChange={e => {
              setQuery(e.target.value);
              setSelectedIndex(0);
            }}
            placeholder="Search commands, pages, actions..."
            leftIcon={<Search className="w-4 h-4" />}
            autoFocus
            className="border-none bg-transparent focus:ring-0"
          />
        </div>

        {/* Results */}
        <div className="max-h-96 overflow-y-auto legal-scrollbar">
          {Object.keys(groupedCommands).length === 0 ? (
            <div className="p-8 text-center text-legal-text-muted">
              <Search className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p>No commands found</p>
            </div>
          ) : (
            Object.entries(groupedCommands).map(([category, commands]) => (
              <div key={category} className="p-2">
                <div className="px-3 py-2 text-xs font-semibold text-legal-text-muted uppercase tracking-wide">
                  {category}
                </div>

                {commands.map((cmd, index) => {
                  const globalIndex = filteredCommands.indexOf(cmd);
                  const isSelected = globalIndex === selectedIndex;

                  return (
                    <button
                      key={cmd.id}
                      onClick={() => {
                        cmd.action();
                        onClose();
                      }}
                      onMouseEnter={() => setSelectedIndex(globalIndex)}
                      className={cn(
                        'w-full flex items-center gap-3 px-3 py-3 rounded-lg transition-all',
                        'hover:bg-legal-primary/20',
                        isSelected && 'bg-legal-primary/20 border border-legal-primary'
                      )}
                    >
                      {cmd.icon && <div className="text-legal-primary">{cmd.icon}</div>}

                      <div className="flex-1 text-left">
                        <div className="text-legal-text-primary font-medium">{cmd.label}</div>
                        {cmd.description && (
                          <div className="text-legal-text-muted text-sm">{cmd.description}</div>
                        )}
                      </div>

                      <ArrowRight className="w-4 h-4 text-legal-text-muted" />
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t border-legal-border flex items-center justify-between text-xs text-legal-text-muted">
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              <kbd className="px-2 py-1 bg-legal-surface-elevated rounded border border-legal-border">↑</kbd>
              <kbd className="px-2 py-1 bg-legal-surface-elevated rounded border border-legal-border">↓</kbd>
              Navigate
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-2 py-1 bg-legal-surface-elevated rounded border border-legal-border">Enter</kbd>
              Select
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-2 py-1 bg-legal-surface-elevated rounded border border-legal-border">Esc</kbd>
              Close
            </span>
          </div>

          <div className="text-legal-text-muted">
            {filteredCommands.length} {filteredCommands.length === 1 ? 'result' : 'results'}
          </div>
        </div>
      </div>
    </div>
  );
};
