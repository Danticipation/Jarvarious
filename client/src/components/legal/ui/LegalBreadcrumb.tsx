/**
 * LegalFlo - Breadcrumb Navigation Component
 * Hierarchical navigation showing current location in app
 */

import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';
import { cn } from '@/lib/utils';

// ============================================================================
// TYPES
// ============================================================================

export interface BreadcrumbItem {
  label: string;
  href?: string;
  icon?: React.ReactNode;
}

export interface LegalBreadcrumbProps {
  items: BreadcrumbItem[];
  className?: string;
  showHome?: boolean;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const LegalBreadcrumb: React.FC<LegalBreadcrumbProps> = ({
  items,
  className,
  showHome = true,
}) => {
  const allItems = showHome
    ? [{ label: 'Home', href: '/legal/dashboard', icon: <Home className="w-4 h-4" /> }, ...items]
    : items;

  return (
    <nav
      aria-label="Breadcrumb"
      className={cn('flex items-center space-x-2 text-sm', className)}
    >
      <ol className="flex items-center space-x-2">
        {allItems.map((item, index) => {
          const isLast = index === allItems.length - 1;
          const isFirst = index === 0;

          return (
            <li
              key={index}
              className="flex items-center space-x-2"
            >
              {/* Separator */}
              {!isFirst && (
                <ChevronRight
                  className="w-4 h-4 text-[var(--lf-text-muted)]"
                  aria-hidden="true"
                />
              )}

              {/* Breadcrumb Item */}
              {item.href && !isLast ? (
                <Link
                  to={item.href}
                  className={cn(
                    'flex items-center gap-1.5 text-[var(--lf-text-secondary)] hover:text-[var(--lf-primary)] transition-colors duration-200',
                    'focus:outline-none focus:ring-2 focus:ring-[var(--lf-accent)] rounded px-2 py-1'
                  )}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </Link>
              ) : (
                <span
                  className={cn(
                    'flex items-center gap-1.5 px-2 py-1',
                    isLast
                      ? 'text-[var(--lf-text-primary)] font-medium'
                      : 'text-[var(--lf-text-muted)]'
                  )}
                  aria-current={isLast ? 'page' : undefined}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

LegalBreadcrumb.displayName = 'LegalBreadcrumb';
