/**
 * LegalFlo - Tabs Component
 * Tabbed interface for organizing content
 */

import React from 'react';
import { cn } from '@/lib/utils';

// ============================================================================
// TYPES
// ============================================================================

export interface LegalTab {
  id: string;
  label: string;
  icon?: React.ReactNode;
  badge?: number | string;
  disabled?: boolean;
}

export interface LegalTabsProps {
  tabs: LegalTab[];
  activeTab: string;
  onTabChange: (tabId: string) => void;
  children: React.ReactNode;
  variant?: 'default' | 'pills';
  className?: string;
}

export interface LegalTabPanelProps {
  tabId: string;
  activeTab: string;
  children: React.ReactNode;
}

// ============================================================================
// COMPONENTS
// ============================================================================

export const LegalTabs: React.FC<LegalTabsProps> = ({
  tabs,
  activeTab,
  onTabChange,
  children,
  variant = 'default',
  className,
}) => {
  const handleKeyDown = (e: React.KeyboardEvent, currentIndex: number) => {
    const enabledTabs = tabs.filter(tab => !tab.disabled);
    const currentEnabledIndex = enabledTabs.findIndex(tab => tab.id === tabs[currentIndex].id);

    let nextIndex = currentEnabledIndex;

    if (e.key === 'ArrowRight') {
      e.preventDefault();
      nextIndex = (currentEnabledIndex + 1) % enabledTabs.length;
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      nextIndex = (currentEnabledIndex - 1 + enabledTabs.length) % enabledTabs.length;
    } else if (e.key === 'Home') {
      e.preventDefault();
      nextIndex = 0;
    } else if (e.key === 'End') {
      e.preventDefault();
      nextIndex = enabledTabs.length - 1;
    } else {
      return;
    }

    onTabChange(enabledTabs[nextIndex].id);
  };

  return (
    <div className={cn('w-full', className)}>
      {/* Tab List */}
      <div
        className={cn('flex gap-1', variant === 'default' && 'border-b-2 border-legal-primary/20')}
        role="tablist"
        aria-label="Content tabs"
      >
        {tabs.map((tab, index) => (
          <button
            key={tab.id}
            id={`tab-${tab.id}`}
            role="tab"
            aria-selected={activeTab === tab.id}
            aria-controls={`tabpanel-${tab.id}`}
            aria-disabled={tab.disabled}
            tabIndex={activeTab === tab.id ? 0 : -1}
            onClick={() => !tab.disabled && onTabChange(tab.id)}
            onKeyDown={e => handleKeyDown(e, index)}
            disabled={tab.disabled}
            className={cn(
              'flex items-center gap-2 px-4 py-3 text-sm font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-legal-primary/50 rounded-t-lg',
              variant === 'default' && [
                'border-b-2 -mb-0.5',
                activeTab === tab.id
                  ? 'border-legal-primary text-legal-primary'
                  : 'border-transparent text-legal-text-secondary hover:text-legal-primary hover:border-legal-primary/50',
              ],
              variant === 'pills' && [
                'rounded-lg',
                activeTab === tab.id
                  ? 'bg-legal-primary text-white'
                  : 'bg-legal-surface-light text-legal-text-secondary hover:bg-legal-primary/10 hover:text-legal-primary',
              ],
              tab.disabled && 'opacity-50 cursor-not-allowed'
            )}
          >
            {tab.icon && <span className="flex-shrink-0" aria-hidden="true">{tab.icon}</span>}
            <span>{tab.label}</span>
            {tab.badge !== undefined && (
              <span
                className="px-2 py-0.5 text-xs font-bold bg-legal-primary/20 text-legal-primary rounded-full"
                aria-label={`${tab.badge} items`}
              >
                {tab.badge}
              </span>
            )}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="mt-6">{children}</div>
    </div>
  );
};

export const LegalTabPanel: React.FC<LegalTabPanelProps> = ({ tabId, activeTab, children }) => {
  if (tabId !== activeTab) return null;

  return <div className="animate-[fadeIn_200ms_ease-out]">{children}</div>;
};

LegalTabs.displayName = 'LegalTabs';
LegalTabPanel.displayName = 'LegalTabPanel';
