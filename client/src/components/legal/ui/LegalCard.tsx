/**
 * LegalFlow - Card Component
 * Enterprise-grade container cards with clean, professional styling
 */

import React from 'react';
import { cn } from '@/lib/utils';

// ============================================================================
// TYPES
// ============================================================================

export interface LegalCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'premium' | 'success' | 'danger' | 'ghost';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  hoverable?: boolean;
}

export interface LegalCardHeaderProps extends React.HTMLAttributes<HTMLDivElement> {}
export interface LegalCardTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {}
export interface LegalCardDescriptionProps extends React.HTMLAttributes<HTMLParagraphElement> {}
export interface LegalCardContentProps extends React.HTMLAttributes<HTMLDivElement> {}
export interface LegalCardFooterProps extends React.HTMLAttributes<HTMLDivElement> {}

// ============================================================================
// VARIANT STYLES - Simplified & Professional
// ============================================================================

const variantStyles = {
  default: 'bg-[var(--legal-surface-elevated)] border border-[var(--legal-border)] shadow-sm',
  premium: 'bg-[var(--legal-surface-elevated)] border border-[var(--legal-accent)]/30 shadow-sm',
  success: 'bg-[var(--legal-surface-elevated)] border border-[var(--legal-success)]/30 shadow-sm',
  danger: 'bg-[var(--legal-surface-elevated)] border border-[var(--legal-error)]/30 shadow-sm',
  ghost: 'bg-transparent border border-[var(--legal-border)]',
};

const hoverStyles = {
  default: 'hover:border-[var(--legal-primary)]/50 hover:shadow-md transition-all duration-150',
  premium: 'hover:border-[var(--legal-accent)]/50 hover:shadow-md transition-all duration-150',
  success: 'hover:border-[var(--legal-success)]/50 hover:shadow-md transition-all duration-150',
  danger: 'hover:border-[var(--legal-error)]/50 hover:shadow-md transition-all duration-150',
  ghost: 'hover:bg-[var(--legal-surface-hover)] transition-all duration-150',
};

// ============================================================================
// PADDING MAP
// ============================================================================

const paddingMap = {
  none: '',
  sm: 'p-4',
  md: 'p-6',
  lg: 'p-8',
};

// ============================================================================
// COMPONENTS
// ============================================================================

export const LegalCard = React.forwardRef<HTMLDivElement, LegalCardProps>(
  ({ className, variant = 'default', padding = 'md', hoverable = false, ...props }, ref) => {
    const baseClass = 'rounded-lg';
    const variantClass = variantStyles[variant];
    const hoverClass = hoverable ? `cursor-pointer ${hoverStyles[variant]}` : '';
    const paddingClass = paddingMap[padding];

    return (
      <div
        ref={ref}
        className={cn(baseClass, variantClass, paddingClass, hoverClass, className)}
        {...props}
      />
    );
  }
);

LegalCard.displayName = 'LegalCard';

export const LegalCardHeader = React.forwardRef<HTMLDivElement, LegalCardHeaderProps>(
  ({ className, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn('flex flex-col space-y-1.5 mb-4', className)}
        {...props}
      />
    );
  }
);

LegalCardHeader.displayName = 'LegalCardHeader';

export const LegalCardTitle = React.forwardRef<HTMLHeadingElement, LegalCardTitleProps>(
  ({ className, ...props }, ref) => {
    return (
      <h3
        ref={ref}
        className={cn('text-lg font-semibold text-[var(--legal-text-primary)] leading-none tracking-tight', className)}
        {...props}
      />
    );
  }
);

LegalCardTitle.displayName = 'LegalCardTitle';

export const LegalCardDescription = React.forwardRef<HTMLParagraphElement, LegalCardDescriptionProps>(
  ({ className, ...props }, ref) => {
    return (
      <p
        ref={ref}
        className={cn('text-sm text-[var(--legal-text-secondary)] leading-relaxed', className)}
        {...props}
      />
    );
  }
);

LegalCardDescription.displayName = 'LegalCardDescription';

export const LegalCardContent = React.forwardRef<HTMLDivElement, LegalCardContentProps>(
  ({ className, ...props }, ref) => {
    return <div ref={ref} className={cn('', className)} {...props} />;
  }
);

LegalCardContent.displayName = 'LegalCardContent';

export const LegalCardFooter = React.forwardRef<HTMLDivElement, LegalCardFooterProps>(
  ({ className, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'flex items-center pt-4 mt-4 border-t border-[var(--legal-border)]',
          className
        )}
        {...props}
      />
    );
  }
);

LegalCardFooter.displayName = 'LegalCardFooter';
