/**
 * LegalFlow - Main Layout Component
 * Combines sidebar, topbar, and content area with global keyboard shortcuts
 */

import React, { useState, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import { LegalSidebar } from './LegalSidebar';
import { LegalTopbar } from './LegalTopbar';
import { CommandPalette } from '../widgets/CommandPalette';
import { KeyboardShortcutsModal } from '../widgets/KeyboardShortcutsModal';
import { useLegalFlowShortcuts } from '@/hooks/legal/useKeyboardShortcuts';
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
      {/* Sidebar */}
      <LegalSidebar collapsed={sidebarCollapsed} onToggle={toggleSidebar} />

      {/* Main Content Area */}
      <div className={cn('transition-all duration-300', sidebarCollapsed ? 'ml-20' : 'ml-72')}>
        {/* Topbar */}
        <LegalTopbar
          sidebarCollapsed={sidebarCollapsed}
          onMenuToggle={toggleSidebar}
          onCommandPaletteOpen={openCommandPalette}
        />

        {/* Page Content */}
        <main className="p-6 min-h-[calc(100vh-4rem)]">{children || <Outlet />}</main>
      </div>

      {/* Command Palette */}
      <CommandPalette isOpen={commandPaletteOpen} onClose={closeCommandPalette} />

      {/* Keyboard Shortcuts Help Modal */}
      <KeyboardShortcutsModal shortcuts={shortcuts} />
    </div>
  );
};
