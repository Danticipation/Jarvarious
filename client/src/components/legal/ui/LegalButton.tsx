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
  'legal-btn inline-flex items-center justify-center gap-2 font-semibold transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed disabled:transform-none focus:outline-none focus:ring-2 focus:ring-[var(--legal-primary)]/50 active:scale-[0.98]',
  {
    variants: {
      variant: {
        primary:
          'bg-[var(--legal-primary)] text-white border border-[var(--legal-primary)] hover:bg-[var(--legal-primary-hover)] hover:border-[var(--legal-primary-hover)] shadow-sm hover:shadow-md',
        premium:
          'bg-[var(--legal-accent)] text-[var(--legal-text-inverse)] border border-[var(--legal-accent)] hover:bg-[var(--legal-accent-hover)] hover:border-[var(--legal-accent-hover)] shadow-sm hover:shadow-md font-bold',
        secondary:
          'bg-[var(--legal-primary)]/10 text-[var(--legal-text-primary)] border border-[var(--legal-border)] hover:bg-[var(--legal-primary)]/20 hover:border-[var(--legal-primary)]/50 shadow-sm hover:shadow-md',
        ghost:
          'bg-transparent text-[var(--legal-text-secondary)] border border-transparent hover:bg-[var(--legal-surface-hover)] hover:text-[var(--legal-text-primary)]',
        danger:
          'bg-red-600 text-white border border-red-600 hover:bg-red-700 hover:border-red-700 shadow-sm hover:shadow-md',
        success:
          'bg-green-600 text-white border border-green-600 hover:bg-green-700 hover:border-green-700 shadow-sm hover:shadow-md',
        outline:
          'bg-transparent text-[var(--legal-accent)] border border-[var(--legal-accent)] hover:bg-[var(--legal-accent)] hover:text-[var(--legal-text-inverse)] shadow-sm hover:shadow-md',
        link: 'bg-transparent text-[var(--legal-accent)] underline-offset-4 hover:underline hover:text-[var(--legal-accent-hover)] border-none shadow-none',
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
