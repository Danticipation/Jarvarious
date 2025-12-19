/**
 * LegalBot.ai - Button Component
 * Styled button with multiple variants for legal interface
 */

import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

// ============================================================================
// VARIANTS
// ============================================================================

const buttonVariants = cva(
  'legal-btn inline-flex items-center justify-center gap-2 font-semibold transition-all duration-200 disabled:opacity-50 disabled:cursor-not-allowed disabled:transform-none focus:outline-none focus:ring-2 focus:ring-legal-primary/50',
  {
    variants: {
      variant: {
        primary:
          'bg-gradient-to-br from-legal-primary to-legal-primary-dark text-white border border-legal-primary hover:shadow-[0_0_25px_rgba(13,130,218,0.6)] hover:-translate-y-0.5',
        premium:
          'bg-gradient-to-br from-legal-gold to-legal-gold-dark text-white border border-legal-gold hover:shadow-[0_0_25px_rgba(245,158,11,0.6)] hover:-translate-y-0.5',
        secondary:
          'bg-legal-surface-light text-legal-text-primary border border-legal-primary/30 hover:bg-legal-primary/10 hover:border-legal-primary',
        ghost:
          'bg-transparent text-legal-text-secondary border border-legal-text-secondary/20 hover:bg-legal-surface-light hover:text-legal-primary hover:border-legal-primary',
        danger:
          'bg-gradient-to-br from-legal-status-urgent to-legal-risk-critical text-white border border-legal-status-urgent hover:shadow-[0_0_25px_rgba(239,68,68,0.6)] hover:-translate-y-0.5',
        success:
          'bg-gradient-to-br from-legal-status-active to-green-700 text-white border border-legal-status-active hover:shadow-[0_0_25px_rgba(16,185,129,0.6)] hover:-translate-y-0.5',
        outline:
          'bg-transparent text-legal-primary border-2 border-legal-primary hover:bg-legal-primary hover:text-white',
        link: 'bg-transparent text-legal-primary underline-offset-4 hover:underline border-none',
      },
      size: {
        sm: 'h-8 px-3 text-xs rounded-md',
        md: 'h-10 px-4 text-sm rounded-lg',
        lg: 'h-12 px-6 text-base rounded-lg',
        xl: 'h-14 px-8 text-lg rounded-xl',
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
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  loading?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const LegalButton = React.forwardRef<HTMLButtonElement, LegalButtonProps>(
  (
    {
      className,
      variant,
      size,
      fullWidth,
      loading,
      leftIcon,
      rightIcon,
      disabled,
      children,
      ...props
    },
    ref
  ) => {
    return (
      <button
        ref={ref}
        className={cn(buttonVariants({ variant, size, fullWidth, className }))}
        disabled={disabled || loading}
        {...props}
      >
        {loading && (
          <svg
            className="animate-spin h-4 w-4"
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            />
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            />
          </svg>
        )}
        {!loading && leftIcon && <span className="flex-shrink-0">{leftIcon}</span>}
        {children}
        {!loading && rightIcon && <span className="flex-shrink-0">{rightIcon}</span>}
      </button>
    );
  }
);

LegalButton.displayName = 'LegalButton';
