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
        className={cn('flex gap-1', variant === 'default' && 'border-b-2 border-[#1e4778]/30')}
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
              'flex items-center gap-2 px-5 py-3 text-sm font-bold transition-all duration-300 focus:outline-none focus:ring-2 focus:ring-[#d4a017]/50 rounded-t-xl',
              variant === 'default' && [
                'border-b-2 -mb-0.5',
                activeTab === tab.id
                  ? 'border-[#d4a017] text-[#d4a017] shadow-lg shadow-[#d4a017]/20'
                  : 'border-transparent text-gray-400 hover:text-white hover:border-[#1e4778]/60 hover:bg-[#1e4778]/10',
              ],
              variant === 'pills' && [
                'rounded-xl',
                activeTab === tab.id
                  ? 'bg-gradient-to-br from-[#d4a017] to-[#e6b422] text-[#0f2140] shadow-lg shadow-[#d4a017]/30'
                  : 'bg-gradient-to-br from-[#1e4778]/20 to-[#0f2140]/30 text-gray-300 hover:bg-[#1e4778]/40 hover:text-white backdrop-blur-sm',
              ],
              tab.disabled && 'opacity-40 cursor-not-allowed'
            )}
          >
            {tab.icon && <span className="flex-shrink-0" aria-hidden="true">{tab.icon}</span>}
            <span>{tab.label}</span>
            {tab.badge !== undefined && (
              <span
                className={cn(
                  'px-2 py-0.5 text-xs font-bold rounded-full',
                  activeTab === tab.id
                    ? 'bg-[#0f2140]/20 text-[#0f2140]'
                    : 'bg-[#d4a017]/20 text-[#d4a017]'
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
