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
      default: 'bg-[var(--lf-primary)]/20 text-[var(--lf-primary)] border border-[var(--lf-primary)]',
      active: 'bg-[var(--lf-success)]/20 text-[var(--lf-success)] border border-[var(--lf-success)]',
      pending: 'bg-[var(--lf-warning)]/20 text-[var(--lf-warning)] border border-[var(--lf-warning)]',
      closed: 'bg-[var(--lf-text-muted)]/20 text-[var(--lf-text-muted)] border border-[var(--lf-text-muted)]',
      urgent: 'bg-[var(--lf-error)]/20 text-[var(--lf-error)] border border-[var(--lf-error)] animate-pulse',
      success: 'bg-[var(--lf-success)]/20 text-[var(--lf-success)] border border-[var(--lf-success)]',
      warning: 'bg-[var(--lf-warning)]/20 text-[var(--lf-warning)] border border-[var(--lf-warning)]',
      danger: 'bg-[var(--lf-error)]/20 text-[var(--lf-error)] border border-[var(--lf-error)]',
      premium: 'bg-[var(--lf-accent)]/20 text-[var(--lf-accent)] border border-[var(--lf-accent)]',
      ghost: 'bg-transparent text-[var(--lf-text-secondary)] border border-[var(--lf-text-secondary)]/30',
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
