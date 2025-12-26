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
  'legal-btn inline-flex items-center justify-center gap-2 font-bold tracking-wide transition-all duration-300 disabled:opacity-40 disabled:cursor-not-allowed disabled:transform-none focus:outline-none focus:ring-2 focus:ring-[#d4a017]/50 active:scale-95',
  {
    variants: {
      variant: {
        primary:
          'bg-gradient-to-br from-[#1e4778] via-[#3d72b4] to-[#1e4778] text-white border-2 border-[#1e4778] hover:shadow-[0_8px_30px_rgba(30,71,120,0.8)] hover:-translate-y-1 hover:border-[#3d72b4] shadow-lg',
        premium:
          'bg-gradient-to-br from-[#d4a017] via-[#e6b422] to-[#d4a017] text-[#0f2140] border-2 border-[#d4a017] hover:shadow-[0_8px_30px_rgba(212,160,23,0.9)] hover:-translate-y-1 hover:border-[#e6b422] shadow-lg font-extrabold',
        secondary:
          'bg-gradient-to-br from-[#1e4778]/20 to-[#0f2140]/20 text-white border-2 border-[#1e4778]/40 hover:bg-gradient-to-br hover:from-[#1e4778]/30 hover:to-[#0f2140]/30 hover:border-[#d4a017]/60 hover:shadow-lg',
        ghost:
          'bg-transparent text-gray-300 border-2 border-transparent hover:bg-[#1e4778]/20 hover:text-white hover:border-[#d4a017]/30',
        danger:
          'bg-gradient-to-br from-red-600 to-red-700 text-white border-2 border-red-600 hover:shadow-[0_8px_30px_rgba(239,68,68,0.8)] hover:-translate-y-1 hover:border-red-500 shadow-lg',
        success:
          'bg-gradient-to-br from-green-600 to-green-700 text-white border-2 border-green-600 hover:shadow-[0_8px_30px_rgba(16,185,129,0.8)] hover:-translate-y-1 hover:border-green-500 shadow-lg',
        outline:
          'bg-transparent text-[#d4a017] border-2 border-[#d4a017] hover:bg-[#d4a017] hover:text-[#0f2140] hover:shadow-lg shadow-md',
        link: 'bg-transparent text-[#d4a017] underline-offset-4 hover:underline hover:text-[#e6b422] border-none shadow-none',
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
