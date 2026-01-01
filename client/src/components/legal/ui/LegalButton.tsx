/**
 * LegalFlo - Premium Button Component
 * Navy & Gold themed buttons with professional polish
 */

import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

// ============================================================================
// VARIANTS
// ============================================================================

const buttonVariants = cva(
  'legal-btn inline-flex items-center justify-center gap-2 font-semibold transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed disabled:transform-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--lf-primary)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--lf-bg-base)] active:scale-[0.98]',
  {
    variants: {
      variant: {
        primary:
          'bg-[var(--lf-primary)] text-white border border-[var(--lf-primary)] hover:bg-[var(--lf-primary-hover)] hover:border-[var(--lf-primary-hover)] shadow-sm hover:shadow-md',
        premium:
          'bg-[var(--lf-accent)] text-[var(--lf-text-inverse)] border border-[var(--lf-accent)] hover:bg-[var(--lf-accent-hover)] hover:border-[var(--lf-accent-hover)] shadow-sm hover:shadow-md font-bold',
        secondary:
          'bg-[var(--lf-primary)]/10 text-[var(--lf-text-primary)] border border-[var(--lf-border)] hover:bg-[var(--lf-primary)]/20 hover:border-[var(--lf-primary)]/50 shadow-sm hover:shadow-md',
        ghost:
          'bg-transparent text-[var(--lf-text-secondary)] border border-transparent hover:bg-[var(--lf-surface-hover)] hover:text-[var(--lf-text-primary)]',
        danger:
          'bg-[var(--lf-danger)] text-white border border-[var(--lf-danger)] hover:bg-[var(--lf-danger-hover)] hover:border-[var(--lf-danger-hover)] shadow-sm hover:shadow-md',
        success:
          'bg-[var(--lf-success)] text-white border border-[var(--lf-success)] hover:bg-[var(--lf-success-hover)] hover:border-[var(--lf-success-hover)] shadow-sm hover:shadow-md',
        outline:
          'bg-transparent text-[var(--lf-accent)] border border-[var(--lf-accent)] hover:bg-[var(--lf-accent)] hover:text-[var(--lf-text-inverse)] shadow-sm hover:shadow-md',
        link: 'bg-transparent text-[var(--lf-accent)] underline-offset-4 hover:underline hover:text-[var(--lf-accent-hover)] border-none shadow-none',
      },
      size: {
        sm: 'h-8 px-3 text-xs rounded-md',
        md: 'h-10 px-4 text-sm rounded-lg',
        lg: 'h-12 px-6 text-base rounded-lg',
        xl: 'h-14 px-8 text-lg rounded-lg',
        icon: 'h-10 w-10 p-0 rounded-lg',
      },
      fullWidth: {
        true: 'w-full',
        false: 'w-auto',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
      fullWidth: false,
    },
  }
);

// ============================================================================
// TYPES
// ============================================================================

export interface LegalButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonVariants> {
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
  /**
   * Accessible label for icon-only buttons (required when children is empty)
   */
  'aria-label'?: string;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const LegalButton = React.forwardRef<HTMLButtonElement, LegalButtonProps>(
  ({ className, variant, size, fullWidth, loading, leftIcon, rightIcon, disabled, children, ...props }, ref) => {
    // Warn if icon-only button without aria-label
    const isIconOnly = !children && (leftIcon || rightIcon);
    if (isIconOnly && !props['aria-label']) {
      console.warn('LegalButton: Icon-only buttons should have an aria-label for accessibility');
    }

    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size, fullWidth, className }))}
        disabled={disabled || loading}
        aria-disabled={disabled || loading}
        aria-busy={loading}
        {...props}
      >
        {loading && (
          <svg
            className="animate-spin h-4 w-4"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        )}
        {!loading && leftIcon && <span className="flex-shrink-0" aria-hidden="true">{leftIcon}</span>}
        {children}
        {!loading && rightIcon && <span className="flex-shrink-0" aria-hidden="true">{rightIcon}</span>}
      </button>
    );
  }
);

LegalButton.displayName = 'LegalButton';
