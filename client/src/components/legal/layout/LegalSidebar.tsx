/**
 * LegalBot.ai - Sidebar Navigation Component
 * Collapsible sidebar with legal module navigation
 */

import React from 'react';
import { Link, useLocation } from 'react-router-dom';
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
} from 'lucide-react';
import { cn } from '@/lib/utils';
import '@/styles/legal.css';

// ============================================================================
// TYPES
// ============================================================================

interface NavItem {
  id: string;
  label: string;
  icon: React.ComponentType<any>;
  path: string;
  badge?: number;
}

interface LegalSidebarProps {
  collapsed?: boolean;
  onToggle?: () => void;
}

// ============================================================================
// NAVIGATION ITEMS
// ============================================================================

const navigationItems: NavItem[] = [
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    path: '/legal/dashboard',
  },
  {
    id: 'matters',
    label: 'Matters',
    icon: Scale,
    path: '/legal/matters',
  },
  {
    id: 'clients',
    label: 'Clients',
    icon: Users,
    path: '/legal/clients',
  },
  {
    id: 'documents',
    label: 'Documents',
    icon: FileText,
    path: '/legal/documents',
  },
  {
    id: 'calendar',
    label: 'Calendar',
    icon: Calendar,
    path: '/legal/calendar',
  },
  {
    id: 'billing',
    label: 'Time & Billing',
    icon: DollarSign,
    path: '/legal/billing',
  },
  {
    id: 'trust',
    label: 'Trust Accounting',
    icon: Building2,
    path: '/legal/trust',
  },
  {
    id: 'reports',
    label: 'Reports',
    icon: BarChart3,
    path: '/legal/reports',
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: Settings,
    path: '/legal/settings',
  },
];

// ============================================================================
// COMPONENT
// ============================================================================

export const LegalSidebar: React.FC<LegalSidebarProps> = ({
  collapsed = false,
  onToggle,
}) => {
  const location = useLocation();

  const isActive = (path: string): boolean => {
    return location.pathname === path || location.pathname.startsWith(path + '/');
  };

  return (
    <aside
      className={cn(
        'legal-sidebar fixed left-0 top-0 h-screen bg-gradient-to-b from-black to-[#0a0a0a] border-r-2 border-legal-primary z-[var(--legal-z-fixed)] transition-all duration-300',
        collapsed ? 'w-20' : 'w-72',
        'legal-scrollbar overflow-y-auto'
      )}
      style={{
        boxShadow: '0 0 20px rgba(13, 130, 218, 0.5)',
      }}
    >
      {/* Header */}
      <div className="p-6 border-b border-legal-primary/30">
        <div className="flex items-center justify-between">
          {!collapsed && (
            <div className="flex-1">
              <h1 className="text-2xl font-display font-bold legal-text-gradient-blue">
                LegalBot.ai
              </h1>
              <p className="text-xs text-legal-text-muted mt-1">
                Practice Management
              </p>
            </div>
          )}

          {!collapsed && (
            <button
              onClick={onToggle}
              className="p-2 rounded-lg hover:bg-legal-primary/10 transition-colors"
              aria-label="Collapse sidebar"
            >
              <ChevronLeft className="w-5 h-5 text-legal-primary" />
            </button>
          )}

          {collapsed && (
            <button
              onClick={onToggle}
              className="p-2 rounded-lg hover:bg-legal-primary/10 transition-colors mx-auto"
              aria-label="Expand sidebar"
            >
              <ChevronRight className="w-5 h-5 text-legal-primary" />
            </button>
          )}
        </div>

        {collapsed && (
          <div className="mt-2 text-center">
            <span className="text-xl font-display font-bold legal-text-gradient-blue">
              LB
            </span>
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav className="p-4 space-y-1">
        {navigationItems.map((item) => {
          const Icon = item.icon;
          const active = isActive(item.path);

          return (
            <Link
              key={item.id}
              to={item.path}
              className={cn(
                'legal-nav-item group relative flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200',
                active
                  ? 'bg-legal-primary/20 border border-legal-primary text-legal-primary shadow-[0_0_10px_rgba(13,130,218,0.3)]'
                  : 'text-legal-text-secondary hover:bg-legal-primary/10 hover:text-legal-primary-light',
                collapsed && 'justify-center'
              )}
            >
              <Icon
                className={cn(
                  'w-5 h-5 flex-shrink-0 transition-transform group-hover:scale-110',
                  active && 'text-legal-primary'
                )}
              />

              {!collapsed && (
                <>
                  <span className="flex-1 font-medium text-sm">
                    {item.label}
                  </span>

                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="legal-nav-badge">
                      {item.badge}
                    </span>
                  )}
                </>
              )}

              {/* Tooltip for collapsed state */}
              {collapsed && (
                <div className="absolute left-full ml-2 px-3 py-2 bg-legal-surface-light border border-legal-primary/30 rounded-lg shadow-lg opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-200 whitespace-nowrap z-50">
                  <span className="text-sm text-legal-text-primary">
                    {item.label}
                  </span>
                  {item.badge !== undefined && item.badge > 0 && (
                    <span className="ml-2 legal-nav-badge">
                      {item.badge}
                    </span>
                  )}
                </div>
              )}
            </Link>
          );
        })}
      </nav>

      {/* Footer */}
      {!collapsed && (
        <div className="absolute bottom-0 left-0 right-0 p-4 border-t border-legal-primary/30 bg-black/50">
          <div className="text-xs text-legal-text-muted text-center">
            <p className="mb-1">YoBot Command Center</p>
            <p className="text-legal-primary">Legal Module v1.0</p>
          </div>
        </div>
      )}
    </aside>
  );
};
