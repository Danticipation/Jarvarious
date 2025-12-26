/**
 * LegalFlo - Main Layout Component
 * Clean, professional layout for legal practice management
 */

import React, { useState, useEffect } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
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
  Search,
  Bell,
  User,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { CommandPalette } from '../widgets/CommandPalette';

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
  { id: 'reports', label: 'Reports', icon: BarChart3, path: '/legal/reports' },
  { id: 'settings', label: 'Settings', icon: Settings, path: '/legal/settings' },
];

// ============================================================================
// COMPONENT
// ============================================================================

export const LegalLayout: React.FC = () => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfileMenu, setShowProfileMenu] = useState(false);
  const [showCommandPalette, setShowCommandPalette] = useState(false);
  const location = useLocation();

  const isActive = (path: string): boolean => {
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  const sidebarWidth = sidebarCollapsed ? 'w-16' : 'w-64';
  const mainMargin = sidebarCollapsed ? 'ml-16' : 'ml-64';

  // Keyboard shortcut for Command Palette (Cmd+K / Ctrl+K)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setShowCommandPalette(true);
        setSearchQuery(''); // Clear search input when opening command palette
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a1628] via-[#0f2140] to-[#1a2f4f] text-gray-100">
      {/* ================================================================== */}
      {/* SIDEBAR */}
      {/* ================================================================== */}
      <aside
        className={cn(
          'fixed left-0 top-0 h-screen bg-gradient-to-b from-[#0f2140] to-[#1a2f4f] border-r-2 border-[#d4a017]/30 z-40 transition-all duration-300 flex flex-col shadow-2xl',
          sidebarWidth
        )}
        style={{
          boxShadow: '4px 0 24px rgba(212, 160, 23, 0.15)',
        }}
      >
        {/* Logo Section */}
        <div className="h-16 flex items-center justify-between px-4 border-b-2 border-[#d4a017]/20 bg-gradient-to-r from-[#0f2140] to-[#1e4778]">
          {!sidebarCollapsed && (
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-[#d4a017] to-[#e6b422] rounded-xl flex items-center justify-center shadow-lg">
                <Scale className="w-6 h-6 text-[#0f2140]" strokeWidth={2.5} />
              </div>
              <div className="flex flex-col">
                <span className="font-bold text-xl text-white tracking-tight">LegalFlo</span>
                <span className="text-[10px] text-[#d4a017] font-semibold tracking-wider uppercase">Practice Suite</span>
              </div>
            </div>
          )}
          {sidebarCollapsed && (
            <div className="w-10 h-10 bg-gradient-to-br from-[#d4a017] to-[#e6b422] rounded-xl flex items-center justify-center mx-auto shadow-lg">
              <Scale className="w-6 h-6 text-[#0f2140]" strokeWidth={2.5} />
            </div>
          )}
        </div>

        {/* Navigation */}
        <nav className="flex-1 py-4 px-3 space-y-1.5 overflow-y-auto scrollbar-thin scrollbar-thumb-[#d4a017]/30">
          {navigationItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);

            return (
              <Link
                key={item.id}
                to={item.path}
                className={cn(
                  'flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 font-medium group relative overflow-hidden',
                  active
                    ? 'bg-gradient-to-r from-[#d4a017] to-[#e6b422] text-[#0f2140] shadow-lg'
                    : 'text-gray-300 hover:bg-[#1e4778]/40 hover:text-white hover:shadow-md hover:shadow-[#d4a017]/10',
                  sidebarCollapsed && 'justify-center px-3'
                )}
                title={sidebarCollapsed ? item.label : undefined}
                style={active ? {
                  boxShadow: '0 4px 14px rgba(212, 160, 23, 0.4)'
                } : undefined}
              >
                {/* Active indicator bar */}
                {active && (
                  <div className="absolute left-0 top-0 bottom-0 w-1 bg-[#0f2140] rounded-r-full" />
                )}

                <Icon className={cn(
                  "w-5 h-5 flex-shrink-0 transition-transform duration-200",
                  active ? "scale-110" : "group-hover:scale-110"
                )}
                strokeWidth={active ? 2.5 : 2}
                />
                {!sidebarCollapsed && (
                  <span className="text-sm font-semibold tracking-wide">{item.label}</span>
                )}

                {/* Hover glow effect */}
                {!active && (
                  <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-200 bg-gradient-to-r from-[#d4a017]/5 to-transparent rounded-xl pointer-events-none" />
                )}
              </Link>
            );
          })}
        </nav>

        {/* Collapse Toggle */}
        <div className="p-3 border-t-2 border-[#d4a017]/20">
          <button
            onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
            className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-gray-300 hover:text-white hover:bg-[#1e4778]/40 rounded-xl transition-all duration-200 hover:shadow-md"
          >
            {sidebarCollapsed ? (
              <ChevronRight className="w-5 h-5" strokeWidth={2} />
            ) : (
              <>
                <ChevronLeft className="w-5 h-5" strokeWidth={2} />
                <span className="text-sm font-semibold">Collapse</span>
              </>
            )}
          </button>
        </div>

        {/* Footer */}
        {!sidebarCollapsed && (
          <div className="p-4 border-t-2 border-[#d4a017]/20 bg-[#0f2140]/50">
            <div className="text-center">
              <p className="text-xs text-[#d4a017] font-bold tracking-wider uppercase">LegalFlo v1.0</p>
              <p className="text-xs text-gray-400 mt-1">Enterprise Practice Suite</p>
            </div>
          </div>
        )}
      </aside>

      {/* ================================================================== */}
      {/* MAIN CONTENT AREA */}
      {/* ================================================================== */}
      <div className={cn('transition-all duration-300', mainMargin)}>
        {/* Top Bar */}
        <header className="h-16 bg-gradient-to-r from-[#0f2140] via-[#1a2f4f] to-[#0f2140] border-b-2 border-[#d4a017]/30 flex items-center justify-between px-6 sticky top-0 z-30 shadow-xl backdrop-blur-sm">
          {/* Search */}
          <div className="flex-1 max-w-xl">
            <div className="relative">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-[#d4a017]" strokeWidth={2} />
              <input
                type="text"
                placeholder="Search matters, clients, documents... (Cmd+K)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => setShowCommandPalette(true)}
                className="w-full pl-12 pr-4 py-2.5 bg-[#1e4778]/30 border-2 border-[#d4a017]/20 rounded-xl text-sm text-white placeholder-gray-400 focus:outline-none focus:border-[#d4a017] focus:shadow-lg focus:shadow-[#d4a017]/20 transition-all duration-200 hover:bg-[#1e4778]/40"
              />
            </div>
          </div>

          {/* Right Actions */}
          <div className="flex items-center gap-3 ml-6">
            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="p-2.5 text-gray-300 hover:text-white hover:bg-[#1e4778]/60 rounded-xl transition-all duration-200 relative hover:shadow-md"
              >
                <Bell className="w-5 h-5" strokeWidth={2} />
                <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-gradient-to-br from-red-500 to-red-600 rounded-full animate-pulse shadow-lg shadow-red-500/50"></span>
              </button>

              {/* Notifications Dropdown */}
              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 bg-gradient-to-b from-[#1e4778] to-[#0f2140] border-2 border-[#d4a017]/30 rounded-xl shadow-2xl py-2 max-h-96 overflow-y-auto">
                  <div className="px-4 py-3 border-b border-[#d4a017]/20">
                    <h3 className="font-bold text-white text-sm">Notifications</h3>
                    <p className="text-xs text-gray-400 mt-0.5">You have 3 unread notifications</p>
                  </div>
                  <div className="py-1">
                    {[
                      { title: 'New deadline approaching', desc: 'Smith v. Jones - Due in 2 days', time: '10 min ago', urgent: true },
                      { title: 'Invoice paid', desc: 'Client payment received - $2,500', time: '1 hour ago', urgent: false },
                      { title: 'Document signed', desc: 'Settlement agreement executed', time: '3 hours ago', urgent: false },
                    ].map((notif, i) => (
                      <button
                        key={i}
                        className="w-full px-4 py-3 hover:bg-[#1e4778]/40 transition-colors text-left border-b border-[#d4a017]/10 last:border-0"
                      >
                        <div className="flex items-start gap-3">
                          <div className={`w-2 h-2 rounded-full mt-1.5 ${notif.urgent ? 'bg-red-500 animate-pulse' : 'bg-[#d4a017]'}`} />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-semibold text-white truncate">{notif.title}</p>
                            <p className="text-xs text-gray-400 mt-0.5">{notif.desc}</p>
                            <p className="text-xs text-gray-500 mt-1">{notif.time}</p>
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                  <div className="px-4 py-2 border-t border-[#d4a017]/20">
                    <button className="text-xs text-[#d4a017] hover:text-[#e6b422] font-semibold">
                      View all notifications →
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* Profile Menu */}
            <div className="relative">
              <button
                onClick={() => setShowProfileMenu(!showProfileMenu)}
                className="flex items-center gap-2 px-3 py-2 text-gray-300 hover:text-white hover:bg-[#1e4778]/60 rounded-xl transition-all duration-200 hover:shadow-md"
              >
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#d4a017] to-[#e6b422] flex items-center justify-center font-bold text-[#0f2140] text-sm">
                  JD
                </div>
                <span className="text-sm font-semibold">John Doe</span>
              </button>

              {/* Profile Dropdown */}
              {showProfileMenu && (
                <div className="absolute right-0 mt-2 w-64 bg-gradient-to-b from-[#1e4778] to-[#0f2140] border-2 border-[#d4a017]/30 rounded-xl shadow-2xl py-2">
                  <div className="px-4 py-3 border-b border-[#d4a017]/20">
                    <p className="font-bold text-white text-sm">John Doe</p>
                    <p className="text-xs text-gray-400 mt-0.5">john.doe@lawfirm.com</p>
                    <div className="mt-2">
                      <span className="inline-block px-2 py-1 bg-[#d4a017]/20 text-[#d4a017] text-xs font-semibold rounded-md">
                        Attorney
                      </span>
                    </div>
                  </div>
                  <div className="py-1">
                    {[
                      { label: 'My Profile', icon: User },
                      { label: 'Settings', icon: Settings },
                      { label: 'Help & Support', icon: FileText },
                    ].map((item, i) => (
                      <button
                        key={i}
                        className="w-full px-4 py-2.5 hover:bg-[#1e4778]/40 transition-colors text-left flex items-center gap-3 text-gray-300 hover:text-white"
                      >
                        <item.icon className="w-4 h-4" strokeWidth={2} />
                        <span className="text-sm font-medium">{item.label}</span>
                      </button>
                    ))}
                  </div>
                  <div className="px-4 py-2 border-t border-[#d4a017]/20">
                    <button className="w-full px-3 py-2 bg-red-600/20 hover:bg-red-600/30 text-red-400 rounded-lg transition-colors text-sm font-semibold">
                      Sign Out
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Content */}
        <main className="p-6 min-h-[calc(100vh-4rem)]">
          <Outlet />
        </main>
      </div>

      {/* Command Palette */}
      <CommandPalette
        isOpen={showCommandPalette}
        onClose={() => setShowCommandPalette(false)}
      />
    </div>
  );
};

export default LegalLayout;