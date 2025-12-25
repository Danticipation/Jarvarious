/**
 * LegalFlow - Main Layout Component
 * Combines sidebar, topbar, and content area with global keyboard shortcuts
 * WCAG 2.1 AA compliant with skip links and ARIA landmarks
 */

import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { LegalSidebar } from './LegalSidebar';
import { LegalTopbar } from './LegalTopbar';
import { CommandPalette } from '../widgets/CommandPalette';
import { KeyboardShortcutsModal } from '../widgets/KeyboardShortcutsModal';
import { useLegalFlowShortcuts } from '@/hooks/legal/useKeyboardShortcuts';
import { ariaLabels } from '@/lib/legalAccessibility';
import { cn } from '@/lib/utils';
import '@/styles/legal.css';

// ============================================================================
// TYPES
// ============================================================================

interface LegalLayoutProps {
  children?: React.ReactNode;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const LegalLayout: React.FC<LegalLayoutProps> = ({ children }) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [commandPaletteOpen, setCommandPaletteOpen] = useState(false);

  // Initialize global keyboard shortcuts
  const { shortcuts } = useLegalFlowShortcuts();

  const toggleSidebar = () => {
    setSidebarCollapsed(!sidebarCollapsed);
  };

  const openCommandPalette = () => {
    setCommandPaletteOpen(true);
  };

  const closeCommandPalette = () => {
    setCommandPaletteOpen(false);
  };

  // Listen for custom events from keyboard shortcuts
  useEffect(() => {
    const handleOpenCommandPalette = () => setCommandPaletteOpen(true);
    const handleFocusSearch = () => {
      const searchInput = document.querySelector('input[type="search"]') as HTMLInputElement;
      if (searchInput) searchInput.focus();
    };

    window.addEventListener('legalflow:open-command-palette', handleOpenCommandPalette);
    window.addEventListener('legalflow:focus-search', handleFocusSearch);

    return () => {
      window.removeEventListener('legalflow:open-command-palette', handleOpenCommandPalette);
      window.removeEventListener('legalflow:focus-search', handleFocusSearch);
    };
  }, []);

  return (
    <div className="legal-app min-h-screen bg-black">
      {/* Skip Links for Accessibility */}
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-legal-primary focus:text-white focus:rounded-lg focus:shadow-lg"
      >
        Skip to main content
      </a>
      <a
        href="#navigation"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-40 focus:z-50 focus:px-4 focus:py-2 focus:bg-legal-primary focus:text-white focus:rounded-lg focus:shadow-lg"
      >
        Skip to navigation
      </a>

      {/* Sidebar - Navigation Landmark */}
      <nav id="navigation" aria-label={ariaLabels.navigation.main}>
        <LegalSidebar collapsed={sidebarCollapsed} onToggle={toggleSidebar} />
      </nav>

      {/* Main Content Area */}
      <div className={cn('transition-all duration-300', sidebarCollapsed ? 'ml-20' : 'ml-72')}>
        {/* Topbar - Banner Landmark */}
        <header aria-label={ariaLabels.regions.header}>
          <LegalTopbar
            sidebarCollapsed={sidebarCollapsed}
            onMenuToggle={toggleSidebar}
            onCommandPaletteOpen={openCommandPalette}
          />
        </header>

        {/* Page Content - Main Landmark */}
        <main id="main-content" aria-label={ariaLabels.regions.main} className="p-6 min-h-[calc(100vh-4rem)]">
          {children || <Outlet />}
        </main>
      </div>

      {/* Command Palette */}
      <CommandPalette isOpen={commandPaletteOpen} onClose={closeCommandPalette} />

      {/* Keyboard Shortcuts Help Modal */}
      <KeyboardShortcutsModal shortcuts={shortcuts} />
    </div>
  );
};
