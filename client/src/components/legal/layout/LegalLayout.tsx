/**
 * LegalBot.ai - Main Layout Component
 * Combines sidebar, topbar, and content area
 */

import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { LegalSidebar } from './LegalSidebar';
import { LegalTopbar } from './LegalTopbar';
import { CommandPalette } from '../widgets/CommandPalette';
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

  const toggleSidebar = () => {
    setSidebarCollapsed(!sidebarCollapsed);
  };

  const openCommandPalette = () => {
    setCommandPaletteOpen(true);
  };

  const closeCommandPalette = () => {
    setCommandPaletteOpen(false);
  };

  // Keyboard shortcut for command palette (Cmd+K / Ctrl+K)
  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setCommandPaletteOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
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
    </div>
  );
};
