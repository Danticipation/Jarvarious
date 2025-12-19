/**
 * LegalBot.ai - Main Layout Component
 * Combines sidebar, topbar, and content area
 */

import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { LegalSidebar } from './LegalSidebar';
import { LegalTopbar } from './LegalTopbar';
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

      // Escape to close command palette
      if (e.key === 'Escape' && commandPaletteOpen) {
        setCommandPaletteOpen(false);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [commandPaletteOpen]);

  return (
    <div className="legal-app min-h-screen bg-black">
      {/* Sidebar */}
      <LegalSidebar
        collapsed={sidebarCollapsed}
        onToggle={toggleSidebar}
      />

      {/* Main Content Area */}
      <div
        className={cn(
          'transition-all duration-300',
          sidebarCollapsed ? 'ml-20' : 'ml-72'
        )}
      >
        {/* Topbar */}
        <LegalTopbar
          sidebarCollapsed={sidebarCollapsed}
          onMenuToggle={toggleSidebar}
          onCommandPaletteOpen={openCommandPalette}
        />

        {/* Page Content */}
        <main className="p-6 min-h-[calc(100vh-4rem)]">
          {children || <Outlet />}
        </main>
      </div>

      {/* Command Palette Modal (placeholder for future implementation) */}
      {commandPaletteOpen && (
        <div
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[var(--legal-z-modal-backdrop)] flex items-start justify-center pt-24"
          onClick={closeCommandPalette}
        >
          <div
            className="legal-card w-full max-w-2xl p-6"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-xl font-semibold text-legal-text-primary mb-4">
              Command Palette
            </h3>
            <p className="text-legal-text-secondary text-sm">
              Quick search and navigation coming soon...
            </p>
            <button
              onClick={closeCommandPalette}
              className="legal-btn legal-btn-primary mt-4"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
