/**
 * LegalBot.ai - Badge Component
 * Status badges and labels
 */

import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

// ============================================================================
// VARIANTS
// ============================================================================

const badgeVariants = cva(
  'legal-badge inline-flex items-center gap-1.5 font-semibold transition-colors',
  {
    variants: {
      variant: {
        default:
          'bg-legal-primary/20 text-legal-primary border border-legal-primary',
        active:
          'bg-legal-status-active/20 text-legal-status-active border border-legal-status-active',
        pending:
          'bg-legal-status-pending/20 text-legal-status-pending border border-legal-status-pending',
        closed:
          'bg-legal-status-closed/20 text-legal-status-closed border border-legal-status-closed',
        urgent:
          'bg-legal-status-urgent/20 text-legal-status-urgent border border-legal-status-urgent animate-pulse',
        success:
          'bg-legal-risk-low/20 text-legal-risk-low border border-legal-risk-low',
        warning:
          'bg-legal-risk-medium/20 text-legal-risk-medium border border-legal-risk-medium',
        danger:
          'bg-legal-risk-high/20 text-legal-risk-high border border-legal-risk-high',
        premium:
          'bg-legal-gold/20 text-legal-gold border border-legal-gold',
        ghost:
          'bg-transparent text-legal-text-secondary border border-legal-text-secondary/30',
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
  }
);

// ============================================================================
// TYPES
// ============================================================================

export interface LegalBadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  icon?: React.ReactNode;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const LegalBadge = React.forwardRef<HTMLSpanElement, LegalBadgeProps>(
  ({ className, variant, size, icon, children, ...props }, ref) => {
    return (
      <span
        ref={ref}
        className={cn(badgeVariants({ variant, size, className }))}
        {...props}
      >
        {icon && <span className="flex-shrink-0">{icon}</span>}
        {children}
      </span>
    );
  }
);

LegalBadge.displayName = 'LegalBadge';
