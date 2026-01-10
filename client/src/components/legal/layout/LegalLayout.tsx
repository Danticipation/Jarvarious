/**
 * LegalFlo - Main Layout Component
 * Enterprise-grade layout with CSS Grid architecture
 */

import React, { useState, useEffect, useRef } from 'react';
import { Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Scale,
  Users,
  FileText,
  Calendar,
  DollarSign,
  Building2,
  BarChart3,
  Settings,
  ChevronLeft,
  ChevronRight,
  Bell,
  User,
  Menu,
  X,
  LogOut,
  HelpCircle,
  MessageSquare,
  Sparkles,
  CheckSquare,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { CommandPalette } from '../widgets/CommandPalette';
import { ThemeToggle } from '../widgets/ThemeToggle';
import { SupportDrawer } from '@/components/support/SupportDrawer';
import { useSupportContext } from '@/contexts/SupportContextProvider';
import { LegalGlobalSearch } from '../ui/LegalGlobalSearch';
import { NetworkStatusBadge, SyncStatusIndicator } from '../widgets/OfflineIndicators';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';

// ============================================================================
// NAVIGATION ITEMS
// ============================================================================

const navigationItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard, path: '/legal/dashboard' },
  { id: 'matters', label: 'Matters', icon: Scale, path: '/legal/matters' },
  { id: 'clients', label: 'Clients', icon: Users, path: '/legal/clients' },
  { id: 'documents', label: 'Documents', icon: FileText, path: '/legal/documents' },
  { id: 'calendar', label: 'Calendar', icon: Calendar, path: '/legal/calendar' },
  { id: 'billing', label: 'Time & Billing', icon: DollarSign, path: '/legal/billing' },
  { id: 'trust', label: 'Trust Accounting', icon: Building2, path: '/legal/trust' },
  { id: 'communications', label: 'Communications', icon: MessageSquare, path: '/legal/communications' },
  { id: 'tasks', label: 'Tasks', icon: CheckSquare, path: '/legal/tasks' },
  { id: 'ai', label: 'AI Assistant', icon: Sparkles, path: '/legal/ai' },
  { id: 'reports', label: 'Reports', icon: BarChart3, path: '/legal/reports' },
  { id: 'feature-requests', label: 'Feature Requests', icon: Sparkles, path: '/legal/feedback' },
  { id: 'settings', label: 'Settings', icon: Settings, path: '/legal/settings' },
];

// ============================================================================
// CONSTANTS
// ============================================================================

const SIDEBAR_WIDTH_EXPANDED = 260; // 16.25rem
const SIDEBAR_WIDTH_COLLAPSED = 76;  // 4.75rem
const STORAGE_KEY = 'legalflo-sidebar-state-v2'; // v2: force reset to default expanded state

// ============================================================================
// COMPONENT
// ============================================================================

export const LegalLayout: React.FC = () => {
  const navigate = useNavigate();
  const { context } = useSupportContext();

  // Initialize from localStorage with desktop-responsive default
  // Desktop (>= 1024px): Expanded by default
  // Mobile (< 1024px): Collapsed by default
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored !== null) {
      return JSON.parse(stored);
    }
    // Default: expanded on desktop, collapsed on mobile
    const defaultExpanded = window.innerWidth >= 1024;
    return !defaultExpanded; // collapsed = !expanded
  });
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const [showAISupport, setShowAISupport] = useState(false);
  const [isDesktop, setIsDesktop] = useState(window.innerWidth >= 1024);
  const location = useLocation();

  // Refs for click outside detection
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const notificationsRef = useRef<HTMLDivElement>(null);

  const isActive = (path: string): boolean => {
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  // Persist sidebar state
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sidebarCollapsed));
  }, [sidebarCollapsed]);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  // Close mobile menu on desktop resize & update isDesktop
  useEffect(() => {
    const handleResize = () => {
      const desktop = window.innerWidth >= 1024;
      setIsDesktop(desktop);
      if (desktop) {
        setMobileMenuOpen(false);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  // Keyboard shortcuts - Enhanced with useKeyboardShortcuts hook
  useKeyboardShortcuts({
    // Command palette
    'cmd+k': () => setShowCommandPalette(true),

    // Sidebar toggle
    'cmd+b': () => setSidebarCollapsed(prev => !prev),

    // Navigation - "Go to" pattern (Gmail-style)
    'g d': () => navigate('/legal/dashboard'),
    'g m': () => navigate('/legal/matters'),
    'g c': () => navigate('/legal/clients'),
    'g f': () => navigate('/legal/documents'), // f for files
    'g a': () => navigate('/legal/calendar'),
    'g t': () => navigate('/legal/billing'), // t for time & billing
    'g r': () => navigate('/legal/reports'),
    'g s': () => navigate('/legal/settings'),

    // Quick actions
    'cmd+/': () => setShowAISupport(prev => !prev), // Toggle help/AI support

    // Close overlays
    'escape': () => {
      if (mobileMenuOpen) setMobileMenuOpen(false);
      if (showProfileMenu) setShowProfileMenu(false);
      if (showNotifications) setShowNotifications(false);
      if (showCommandPalette) setShowCommandPalette(false);
      if (showAISupport) setShowAISupport(false);
    },
  }, {
    enabled: true,
    disableInInputs: true, // Don't trigger while typing
  });

  // Click outside to close dropdowns
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target as Node)) {
        setShowProfileMenu(false);
      }
      if (notificationsRef.current && !notificationsRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // Handle user menu actions
  const handleProfileClick = () => {
    setShowProfileMenu(false);
    navigate('/legal/profile');
  };

  const handleSettingsClick = () => {
    setShowProfileMenu(false);
    navigate('/legal/settings');
  };

  const handleHelpClick = () => {
    setShowProfileMenu(false);
    // Open AI Support chat
    setShowAISupport(true);
  };

  const handleSignOut = () => {
    if (confirm('Are you sure you want to sign out?')) {
      // Clear any auth tokens, user data, etc.
      localStorage.removeItem('user');
      localStorage.removeItem('token');
      // Redirect to login or home
      window.location.href = '/';
    }
  };

  return (
    <div
      className="min-h-screen bg-[var(--lf-bg-base)] text-[var(--lf-text-primary)]"
      style={{
        display: 'grid',
        gridTemplateColumns: isDesktop ? `${sidebarCollapsed ? SIDEBAR_WIDTH_COLLAPSED : SIDEBAR_WIDTH_EXPANDED}px 1fr` : '1fr',
        gridTemplateRows: 'auto 1fr',
        gridTemplateAreas: isDesktop ? `
          "sidebar header"
          "sidebar main"
        ` : `
          "header"
          "main"
        `,
      }}
    >
      {/* Mobile Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-black/50 lg:hidden"
          style={{ zIndex: 'var(--lf-z-modal-backdrop)' }}
          onClick={() => setMobileMenuOpen(false)}
          aria-label="Close mobile menu"
        />
      )}

      {/* ================================================================== */}
      {/* SIDEBAR */}
      {/* ================================================================== */}
      <aside
        className={cn(
          "bg-[var(--lf-surface-sidebar)] border-r border-[var(--lf-border)] transition-all duration-300 flex flex-col",
          // Mobile: fixed and slide in/out
          "lg:relative fixed inset-y-0 left-0",
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
        )}
        style={{
          gridArea: 'sidebar',
          width: sidebarCollapsed ? SIDEBAR_WIDTH_COLLAPSED : SIDEBAR_WIDTH_EXPANDED,
          zIndex: 'var(--lf-z-modal)',
        }}
      >
        {/* Logo Section */}
        <div className="h-20 flex items-center justify-between px-4 border-b border-[var(--lf-border)]">
          {!sidebarCollapsed && (
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-[var(--lf-primary)] rounded-lg flex items-center justify-center">
                <Scale className="w-7 h-7 text-white" strokeWidth={2.5} />
              </div>
              <div className="flex flex-col">
                <span className="font-bold text-xl text-[var(--lf-text-sidebar)]">LegalFlo</span>
                <span className="text-xs text-[var(--lf-accent)] font-semibold tracking-wider uppercase">Practice Suite</span>
              </div>
            </div>
          )}
          {sidebarCollapsed && (
            <div className="w-12 h-12 bg-[var(--lf-primary)] rounded-lg flex items-center justify-center mx-auto">
              <Scale className="w-7 h-7 text-white" strokeWidth={2.5} />
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 pt-6 pb-4 px-3 space-y-1 overflow-y-auto">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);

            return (
              <Link
                key={item.id}
                to={item.path}
                className={cn(
                  'flex items-center gap-4 px-3 py-3.5 rounded-lg transition-all duration-150 font-medium relative group',
                  active
                    ? 'bg-[var(--lf-primary)] text-white shadow-sm'
                    : 'text-[var(--lf-text-sidebar-secondary)] hover:bg-[var(--lf-surface-hover)] hover:text-[var(--lf-text-sidebar)]',
                  sidebarCollapsed && 'justify-center px-3'
                )}
                title={sidebarCollapsed ? item.label : undefined}
              >
                {/* Active indicator */}
                {active && (
                  <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-6 bg-[var(--lf-accent)] rounded-r-full" />
                )}

                <Icon
                  className="w-5 h-5 flex-shrink-0"
                  strokeWidth={active ? 2.5 : 2}
                />
                {!sidebarCollapsed && (
                  <span className="text-base">{item.label}</span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Collapse Toggle */}
        <div className="p-3 border-t border-[var(--lf-border)]">
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="w-full flex items-center justify-center gap-2 px-3 py-2 text-[var(--lf-text-sidebar-secondary)] hover:text-[var(--lf-text-sidebar)] hover:bg-[var(--lf-surface-hover)] rounded-lg transition-colors duration-150"
            title={sidebarCollapsed ? "Expand sidebar (Ctrl+B)" : "Collapse sidebar (Ctrl+B)"}
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-5 h-5" strokeWidth={2} />
            ) : (
              <>
                <ChevronLeft className="w-5 h-5" strokeWidth={2} />
                <span className="text-sm font-medium">Collapse</span>
              </>
            )}
          </button>
        </div>

        {/* Footer */}
        {!sidebarCollapsed && (
          <div className="p-4 border-t border-[var(--lf-border)]">
            <div className="text-center">
              <p className="text-xs text-[var(--lf-accent)] font-semibold">LegalFlo v1.0</p>
              <p className="text-xs text-[var(--lf-text-sidebar-muted)] mt-0.5">Enterprise Practice Suite</p>
            </div>
          </div>
        )}
      </aside>

      {/* ================================================================== */}
      {/* HEADER */}
      {/* ================================================================== */}
      <header
        className="bg-[var(--lf-surface-sidebar)] border-b border-[var(--lf-border)] sticky top-0"
        style={{
          gridArea: 'header',
          zIndex: 'var(--lf-z-topbar)',
          height: '64px',
          display: 'grid',
          gridTemplateColumns: 'auto 1fr auto',
          alignItems: 'center',
          gap: '16px',
          padding: '0 24px',
        }}
      >
        {/* Left: Mobile Menu Button */}
        <div className="flex items-center">
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="lg:hidden w-11 h-11 flex items-center justify-center text-[var(--lf-text-sidebar-secondary)] hover:text-[var(--lf-text-sidebar)] hover:bg-[var(--lf-surface-hover)] rounded-lg transition-colors duration-150"
            aria-label="Toggle mobile menu"
          >
            {mobileMenuOpen ? (
              <X className="w-6 h-6" strokeWidth={2} />
            ) : (
              <Menu className="w-6 h-6" strokeWidth={2} />
            )}
          </button>
        </div>

        {/* Center: Search (expands to fill available space) */}
        <div className="flex-1 max-w-3xl">
          <LegalGlobalSearch
            placeholder="Search matters, clients, documents... (Cmd+K)"
            showRecent
            maxResults={8}
          />
        </div>

        {/* Right: Action Icons */}
        <div className="flex items-center gap-2">
          {/* AI Support Button */}
          <button
            onClick={() => setShowAISupport(true)}
            className="w-11 h-11 flex items-center justify-center text-[var(--lf-text-sidebar-secondary)] hover:text-[var(--lf-text-sidebar)] hover:bg-[var(--lf-surface-hover)] rounded-lg transition-colors duration-150"
            title="AI Support - Get Help"
            aria-label="Open AI Support"
          >
            <MessageSquare className="w-5 h-5" strokeWidth={2} />
          </button>

          {/* Theme Toggle */}
          <ThemeToggle />

          {/* Offline Status Indicators */}
          <NetworkStatusBadge size="sm" />
          <SyncStatusIndicator showDetails />

          {/* Notifications */}
          <div className="relative" ref={notificationsRef}>
            <button
              onClick={() => setShowNotifications(!showNotifications)}
              className="w-11 h-11 flex items-center justify-center text-[var(--lf-text-sidebar-secondary)] hover:text-[var(--lf-text-sidebar)] hover:bg-[var(--lf-surface-hover)] rounded-lg transition-colors duration-150 relative"
              aria-label="View notifications"
            >
              <Bell className="w-5 h-5" strokeWidth={2} />
              <span className="absolute top-2 right-2 w-2 h-2 bg-[var(--lf-danger)] rounded-full"></span>
            </button>

            {/* Notifications Dropdown */}
            {showNotifications && (
              <div
                className="absolute right-0 mt-2 w-80 bg-[var(--lf-bg-surface)] border border-[var(--lf-border)] rounded-lg shadow-lg py-2 max-h-96 overflow-y-auto"
                style={{ zIndex: 'var(--lf-z-dropdown)' }}
              >
                <div className="px-4 py-3 border-b border-[var(--lf-border)]">
                  <h3 className="font-semibold text-[var(--lf-text-primary)] text-sm">Notifications</h3>
                  <p className="text-xs text-[var(--lf-text-muted)] mt-0.5">You have 3 unread notifications</p>
                </div>
                <div className="py-1">
                  {[
                    { title: 'New deadline approaching', desc: 'Smith v. Jones - Due in 2 days', time: '10 min ago', urgent: true },
                    { title: 'Invoice paid', desc: 'Client payment received - $2,500', time: '1 hour ago', urgent: false },
                    { title: 'Document signed', desc: 'Settlement agreement executed', time: '3 hours ago', urgent: false },
                  ].map((notif, i) => (
                    <button
                      key={i}
                      className="w-full px-4 py-3 hover:bg-[var(--lf-surface-hover)] transition-colors text-left border-b border-[var(--lf-border)] last:border-0"
                    >
                      <div className="flex items-start gap-3">
                        <div className={`w-2 h-2 rounded-full mt-1.5 ${notif.urgent ? 'bg-[var(--lf-danger)]' : 'bg-[var(--lf-accent)]'}`} />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-[var(--lf-text-primary)] truncate">{notif.title}</p>
                          <p className="text-xs text-[var(--lf-text-secondary)] mt-0.5">{notif.desc}</p>
                          <p className="text-xs text-[var(--lf-text-muted)] mt-1">{notif.time}</p>
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
                <div className="px-4 py-2 border-t border-[var(--lf-border)]">
                  <button className="text-xs text-[var(--lf-primary)] hover:text-[var(--lf-primary-hover)] font-medium">
                    View all notifications →
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Profile Menu */}
          <div className="relative" ref={profileMenuRef}>
            <button
              onClick={() => setShowProfileMenu(!showProfileMenu)}
              className="flex items-center gap-3 pl-3 pr-4 h-11 text-[var(--lf-text-sidebar-secondary)] hover:text-[var(--lf-text-sidebar)] hover:bg-[var(--lf-surface-hover)] rounded-lg transition-colors duration-150"
              aria-label="Open profile menu"
            >
              <div className="w-9 h-9 rounded-full bg-[var(--lf-primary)] flex items-center justify-center font-semibold text-white text-sm flex-shrink-0">
                JD
              </div>
              <span className="text-sm font-medium hidden sm:inline">John Doe</span>
            </button>

            {/* Profile Dropdown */}
            {showProfileMenu && (
              <div
                className="absolute right-0 mt-2 w-64 bg-[var(--lf-bg-surface)] border border-[var(--lf-border)] rounded-lg shadow-lg py-2"
                style={{ zIndex: 'var(--lf-z-dropdown)' }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="px-4 py-3 border-b border-[var(--lf-border)]">
                  <p className="font-semibold text-[var(--lf-text-primary)] text-sm">John Doe</p>
                  <p className="text-xs text-[var(--lf-text-muted)] mt-0.5">john.doe@lawfirm.com</p>
                  <div className="mt-2">
                    <span className="inline-block px-2 py-1 bg-[var(--lf-accent)]/10 text-[var(--lf-accent)] text-xs font-medium rounded">
                      Attorney
                    </span>
                  </div>
                </div>
                <div className="py-1">
                  <button
                    onClick={handleProfileClick}
                    className="w-full px-4 py-2.5 hover:bg-[var(--lf-surface-hover)] transition-colors text-left flex items-center gap-3 text-[var(--lf-text-secondary)] hover:text-[var(--lf-text-primary)]"
                  >
                    <User className="w-4 h-4" strokeWidth={2} />
                    <span className="text-sm font-medium">My Profile</span>
                  </button>
                  <button
                    onClick={handleSettingsClick}
                    className="w-full px-4 py-2.5 hover:bg-[var(--lf-surface-hover)] transition-colors text-left flex items-center gap-3 text-[var(--lf-text-secondary)] hover:text-[var(--lf-text-primary)]"
                  >
                    <Settings className="w-4 h-4" strokeWidth={2} />
                    <span className="text-sm font-medium">Settings</span>
                  </button>
                  <button
                    onClick={handleHelpClick}
                    className="w-full px-4 py-2.5 hover:bg-[var(--lf-surface-hover)] transition-colors text-left flex items-center gap-3 text-[var(--lf-text-secondary)] hover:text-[var(--lf-text-primary)]"
                  >
                    <HelpCircle className="w-4 h-4" strokeWidth={2} />
                    <span className="text-sm font-medium">Help & Support</span>
                  </button>
                </div>
                <div className="px-4 py-2 border-t border-[var(--lf-border)]">
                  <button
                    onClick={handleSignOut}
                    className="w-full px-3 py-2 bg-[var(--lf-danger)]/10 hover:bg-[var(--lf-danger)]/20 text-[var(--lf-danger)] rounded-lg transition-colors text-sm font-medium flex items-center justify-center gap-2"
                  >
                    <LogOut className="w-4 h-4" strokeWidth={2} />
                    Sign Out
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* ================================================================== */}
      {/* MAIN CONTENT */}
      {/* ================================================================== */}
      <main
        className="p-6 min-h-[calc(100vh-64px)]"
        style={{ gridArea: 'main', background: 'var(--lf-bg-base)' }}
      >
        <Outlet />
      </main>

      {/* Command Palette */}
      <CommandPalette
        isOpen={showCommandPalette}
        onClose={() => setShowCommandPalette(false)}
      />

      {/* Support Drawer */}
      <SupportDrawer
        open={showAISupport}
        onOpenChange={setShowAISupport}
        initialContext={context}
      />
    </div>
  );
};

export default LegalLayout;
