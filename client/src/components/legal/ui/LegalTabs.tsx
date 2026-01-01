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
        className={cn('flex gap-1', variant === 'default' && 'border-b border-[var(--lf-border)]')}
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
              'flex items-center gap-2 px-5 py-3 text-sm font-semibold transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[var(--lf-accent)] rounded-t-lg',
              variant === 'default' && [
                'border-b-2 -mb-px',
                activeTab === tab.id
                  ? 'border-[var(--lf-primary)] text-[var(--lf-primary)]'
                  : 'border-transparent text-[var(--lf-text-secondary)] hover:text-[var(--lf-text-primary)] hover:bg-[var(--lf-bg-hover)]',
              ],
              variant === 'pills' && [
                'rounded-lg',
                activeTab === tab.id
                  ? 'bg-[var(--lf-primary)] text-[var(--lf-text-inverse)] shadow-sm'
                  : 'bg-[var(--lf-bg-surface)] text-[var(--lf-text-secondary)] hover:bg-[var(--lf-bg-hover)] hover:text-[var(--lf-text-primary)] border border-[var(--lf-border)]',
              ],
              tab.disabled && 'opacity-40 cursor-not-allowed'
            )}
          >
            {tab.icon && <span className="flex-shrink-0" aria-hidden="true">{tab.icon}</span>}
            <span>{tab.label}</span>
            {tab.badge !== undefined && (
              <span
                className={cn(
                  'px-2 py-0.5 text-xs font-semibold rounded-full',
                  activeTab === tab.id
                    ? 'bg-[var(--lf-accent)] text-[var(--lf-text-inverse)]'
                    : 'bg-[var(--lf-bg-base)] text-[var(--lf-text-secondary)] border border-[var(--lf-border)]'
                )}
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
