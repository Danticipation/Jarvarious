/**
 * LegalFlo - App Shell Layout Component
 * Provides consistent layout structure for all Legal modules
 */

import React from 'react';
import { Outlet } from 'react-router-dom';
import { cn } from '@/lib/utils';

// ============================================================================
// TYPES
// ============================================================================

export interface LegalAppShellProps {
  children?: React.ReactNode;
  className?: string;
}

export interface LegalPageHeaderProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  breadcrumbs?: { label: string; href?: string }[];
  className?: string;
}

export interface LegalPageContentProps {
  children: React.ReactNode;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  className?: string;
}

export interface LegalPageSidebarProps {
  children: React.ReactNode;
  position?: 'left' | 'right';
  width?: 'sm' | 'md' | 'lg';
  className?: string;
}

// ============================================================================
// APP SHELL COMPONENT
// ============================================================================

/**
 * Main app shell container
 * Wraps the entire Legal application and provides consistent layout
 */
export const LegalAppShell: React.FC<LegalAppShellProps> = ({
  children,
  className,
}) => {
  return (
    <div
      className={cn(
        'legal-app-shell',
        'min-h-screen',
        'bg-[var(--legal-background)]',
        className
      )}
    >
      {children || <Outlet />}
    </div>
  );
};

// ============================================================================
// PAGE HEADER COMPONENT
// ============================================================================

/**
 * Page header with title, subtitle, breadcrumbs, and actions
 * Used at the top of every Legal module page
 */
export const LegalPageHeader: React.FC<LegalPageHeaderProps> = ({
  title,
  subtitle,
  actions,
  breadcrumbs,
  className,
}) => {
  return (
    <div
      className={cn(
        'legal-page-header',
        'mb-6',
        'space-y-4',
        className
      )}
    >
      {/* Breadcrumbs */}
      {breadcrumbs && breadcrumbs.length > 0 && (
        <nav className="flex items-center space-x-2 text-sm text-[var(--legal-text-muted)]">
          {breadcrumbs.map((crumb, index) => (
            <React.Fragment key={index}>
              {index > 0 && <span>/</span>}
              {crumb.href ? (
                <a
                  href={crumb.href}
                  className="hover:text-[var(--legal-text-primary)] transition-colors"
                >
                  {crumb.label}
                </a>
              ) : (
                <span className="text-[var(--legal-text-primary)]">
                  {crumb.label}
                </span>
              )}
            </React.Fragment>
          ))}
        </nav>
      )}

      {/* Title and Actions */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[var(--legal-text-primary)]">
            {title}
          </h1>
          {subtitle && (
            <p className="text-sm sm:text-base text-[var(--legal-text-secondary)] mt-1">
              {subtitle}
            </p>
          )}
        </div>

        {actions && (
          <div className="flex items-center gap-2 w-full sm:w-auto">
            {actions}
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// PAGE CONTENT COMPONENT
// ============================================================================

/**
 * Main content area with configurable max-width and padding
 */
export const LegalPageContent: React.FC<LegalPageContentProps> = ({
  children,
  maxWidth = 'full',
  padding = 'md',
  className,
}) => {
  const maxWidthClasses = {
    sm: 'max-w-3xl',
    md: 'max-w-5xl',
    lg: 'max-w-7xl',
    xl: 'max-w-[1400px]',
    full: 'max-w-full',
  };

  const paddingClasses = {
    none: '',
    sm: 'px-4 py-4',
    md: 'px-4 sm:px-6 py-6',
    lg: 'px-6 sm:px-8 py-8',
  };

  return (
    <main
      className={cn(
        'legal-page-content',
        'mx-auto',
        'w-full',
        maxWidthClasses[maxWidth],
        paddingClasses[padding],
        className
      )}
    >
      {children}
    </main>
  );
};

// ============================================================================
// PAGE SIDEBAR COMPONENT
// ============================================================================

/**
 * Sidebar for navigation or additional content
 */
export const LegalPageSidebar: React.FC<LegalPageSidebarProps> = ({
  children,
  position = 'left',
  width = 'md',
  className,
}) => {
  const widthClasses = {
    sm: 'w-48',
    md: 'w-64',
    lg: 'w-80',
  };

  return (
    <aside
      className={cn(
        'legal-page-sidebar',
        widthClasses[width],
        'flex-shrink-0',
        position === 'right' && 'order-last',
        className
      )}
    >
      {children}
    </aside>
  );
};

// ============================================================================
// PAGE LAYOUT COMPONENT
// ============================================================================

/**
 * Complete page layout with header, content, and optional sidebar
 */
export interface LegalPageLayoutProps {
  header: React.ReactElement<LegalPageHeaderProps>;
  children: React.ReactNode;
  sidebar?: React.ReactElement<LegalPageSidebarProps>;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  className?: string;
}

export const LegalPageLayout: React.FC<LegalPageLayoutProps> = ({
  header,
  children,
  sidebar,
  maxWidth = 'full',
  className,
}) => {
  return (
    <LegalPageContent maxWidth={maxWidth} className={className}>
      {header}

      {sidebar ? (
        <div className="flex gap-6">
          {sidebar.props.position !== 'right' && sidebar}
          <div className="flex-1 min-w-0">{children}</div>
          {sidebar.props.position === 'right' && sidebar}
        </div>
      ) : (
        children
      )}
    </LegalPageContent>
  );
};

// ============================================================================
// USAGE EXAMPLES (in comments)
// ============================================================================

/*
// Example 1: Simple page with header
<LegalAppShell>
  <LegalPageLayout
    header={
      <LegalPageHeader
        title="Dashboard"
        subtitle="Practice overview and insights"
        actions={
          <LegalButton variant="primary">Create New</LegalButton>
        }
      />
    }
  >
    <div>Page content goes here</div>
  </LegalPageLayout>
</LegalAppShell>

// Example 2: Page with breadcrumbs
<LegalPageLayout
  header={
    <LegalPageHeader
      title="Matter Details"
      subtitle="Case #2024-0001"
      breadcrumbs={[
        { label: 'Matters', href: '/legal/matters' },
        { label: 'Matter #2024-0001' },
      ]}
      actions={
        <>
          <LegalButton variant="secondary">Edit</LegalButton>
          <LegalButton variant="primary">Save</LegalButton>
        </>
      }
    />
  }
>
  <div>Matter details content</div>
</LegalPageLayout>

// Example 3: Page with sidebar
<LegalPageLayout
  header={
    <LegalPageHeader
      title="Settings"
      subtitle="Configure your practice"
    />
  }
  sidebar={
    <LegalPageSidebar position="left" width="md">
      <nav>Sidebar navigation</nav>
    </LegalPageSidebar>
  }
>
  <div>Settings content</div>
</LegalPageLayout>

// Example 4: Constrained width page
<LegalPageLayout
  maxWidth="lg"
  header={
    <LegalPageHeader
      title="Create Invoice"
      subtitle="Generate a new invoice"
    />
  }
>
  <form>Invoice form</form>
</LegalPageLayout>
*/
