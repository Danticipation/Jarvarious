/**
 * LegalBot.ai - Topbar Component
 * Top navigation with search, timer, notifications, and user menu
 */

import React, { useState } from 'react';
import {
  Search,
  Clock,
  Bell,
  User,
  Play,
  Pause,
  Square,
  Menu,
  Command,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import '@/styles/legal.css';

// ============================================================================
// TYPES
// ============================================================================

interface LegalTopbarProps {
  sidebarCollapsed?: boolean;
  onMenuToggle?: () => void;
  onCommandPaletteOpen?: () => void;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const LegalTopbar: React.FC<LegalTopbarProps> = ({
  sidebarCollapsed = false,
  onMenuToggle,
  onCommandPaletteOpen,
}) => {
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerSeconds, setTimerSeconds] = useState(0);
  const [searchFocused, setSearchFocused] = useState(false);

  // Timer controls
  const startTimer = () => {
    setTimerRunning(true);
    // In a real implementation, this would start an interval
  };

  const pauseTimer = () => {
    setTimerRunning(false);
  };

  const stopTimer = () => {
    setTimerRunning(false);
    setTimerSeconds(0);
  };

  // Format timer display
  const formatTimer = (seconds: number): string => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <header
      className="legal-topbar sticky top-0 h-16 bg-gradient-to-r from-black to-[#0a0a0a] border-b-2 border-legal-primary z-[var(--legal-z-sticky)] flex items-center px-6 gap-6"
      style={{
        boxShadow: '0 0 20px rgba(13, 130, 218, 0.5)',
        marginLeft: sidebarCollapsed ? '5rem' : '18rem',
        transition: 'margin-left 300ms cubic-bezier(0.4, 0, 0.2, 1)',
      }}
    >
      {/* Mobile Menu Toggle */}
      <button
        onClick={onMenuToggle}
        className="lg:hidden p-2 rounded-lg hover:bg-legal-primary/10 transition-colors"
        aria-label="Toggle menu"
      >
        <Menu className="w-5 h-5 text-legal-primary" />
      </button>

      {/* Search Bar */}
      <div className="flex-1 max-w-2xl">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-legal-text-muted" />
          <input
            type="text"
            placeholder="Search matters, clients, documents... (Cmd+K)"
            className={cn(
              'legal-search w-full pl-10 pr-12 py-2.5 bg-white/5 border rounded-lg text-sm transition-all duration-200',
              searchFocused
                ? 'border-legal-primary bg-white/8 shadow-[0_0_0_3px_rgba(13,130,218,0.1)]'
                : 'border-legal-primary/30'
            )}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            onClick={onCommandPaletteOpen}
            readOnly
          />
          <div className="absolute right-3 top-1/2 transform -translate-y-1/2 flex items-center gap-1">
            <kbd className="px-2 py-1 text-xs bg-legal-surface-light border border-legal-primary/30 rounded">
              <Command className="w-3 h-3 inline" />
            </kbd>
            <kbd className="px-2 py-1 text-xs bg-legal-surface-light border border-legal-primary/30 rounded">
              K
            </kbd>
          </div>
        </div>
      </div>

      {/* Timer Widget */}
      <div className="hidden md:flex items-center gap-2 px-4 py-2 rounded-lg bg-legal-surface-light border border-legal-primary/30">
        <Clock className="w-4 h-4 text-legal-primary" />
        <span className="font-mono text-sm text-legal-text-primary min-w-[80px]">
          {formatTimer(timerSeconds)}
        </span>

        <div className="flex items-center gap-1 ml-2 border-l border-legal-primary/30 pl-2">
          {!timerRunning ? (
            <button
              onClick={startTimer}
              className="p-1 rounded hover:bg-legal-primary/20 transition-colors"
              title="Start timer"
            >
              <Play className="w-3.5 h-3.5 text-legal-status-active" />
            </button>
          ) : (
            <button
              onClick={pauseTimer}
              className="p-1 rounded hover:bg-legal-primary/20 transition-colors"
              title="Pause timer"
            >
              <Pause className="w-3.5 h-3.5 text-legal-status-pending" />
            </button>
          )}

          <button
            onClick={stopTimer}
            className="p-1 rounded hover:bg-legal-primary/20 transition-colors"
            title="Stop timer"
          >
            <Square className="w-3.5 h-3.5 text-legal-status-urgent" />
          </button>
        </div>
      </div>

      {/* Notifications */}
      <button
        className="relative p-2 rounded-lg hover:bg-legal-primary/10 transition-colors"
        title="Notifications"
      >
        <Bell className="w-5 h-5 text-legal-text-secondary" />
        <span className="absolute top-1 right-1 w-2 h-2 bg-legal-status-urgent rounded-full animate-pulse" />
      </button>

      {/* User Menu */}
      <div className="flex items-center gap-3">
        <div className="hidden sm:block text-right">
          <p className="text-sm font-medium text-legal-text-primary">
            Attorney Name
          </p>
          <p className="text-xs text-legal-text-muted">Admin</p>
        </div>

        <button className="flex items-center justify-center w-10 h-10 rounded-full bg-gradient-to-br from-legal-primary to-legal-primary-dark border-2 border-legal-gold hover:shadow-[0_0_20px_rgba(245,158,11,0.5)] transition-all duration-200">
          <User className="w-5 h-5 text-white" />
        </button>
      </div>
    </header>
  );
};
