/**
 * LegalFlo - Badge Component
 * Status badges and labels
 */

import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

// ============================================================================
// VARIANTS
// ============================================================================

const badgeVariants = cva('legal-badge inline-flex items-center gap-1.5 font-semibold transition-colors uppercase tracking-wider', {
  variants: {
    variant: {
      default: 'bg-[var(--legal-primary)]/20 text-[var(--legal-primary)] border border-[var(--legal-primary)]',
      active: 'bg-[var(--legal-success)]/20 text-[var(--legal-success)] border border-[var(--legal-success)]',
      pending: 'bg-[var(--legal-warning)]/20 text-[var(--legal-warning)] border border-[var(--legal-warning)]',
      closed: 'bg-[var(--legal-text-muted)]/20 text-[var(--legal-text-muted)] border border-[var(--legal-text-muted)]',
      urgent: 'bg-[var(--legal-error)]/20 text-[var(--legal-error)] border border-[var(--legal-error)] animate-pulse',
      success: 'bg-[var(--legal-success)]/20 text-[var(--legal-success)] border border-[var(--legal-success)]',
      warning: 'bg-[var(--legal-warning)]/20 text-[var(--legal-warning)] border border-[var(--legal-warning)]',
      danger: 'bg-[var(--legal-error)]/20 text-[var(--legal-error)] border border-[var(--legal-error)]',
      premium: 'bg-[var(--legal-accent)]/20 text-[var(--legal-accent)] border border-[var(--legal-accent)]',
      ghost: 'bg-transparent text-[var(--legal-text-secondary)] border border-[var(--legal-text-secondary)]/30',
    },
    size: {
      sm: 'px-2 py-0.5 text-xs rounded-full',
      md: 'px-3 py-1 text-xs rounded-full',
      lg: 'px-4 py-1.5 text-sm rounded-full',
    },
  },
  defaultVariants: {
    variant: 'default',
    size: 'md',
  },
});

// ============================================================================
// TYPES
// ============================================================================

export interface LegalBadgeProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {
  icon?: React.ReactNode;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const LegalBadge = React.forwardRef<HTMLSpanElement, LegalBadgeProps>(
  ({ className, variant, size, icon, children, ...props }, ref) => {
    return (
      <span ref={ref} className={cn(badgeVariants({ variant, size, className }))} {...props}>
        {icon && <span className="flex-shrink-0">{icon}</span>}
        {children}
      </span>
    );
  }
);

LegalBadge.displayName = 'LegalBadge';
