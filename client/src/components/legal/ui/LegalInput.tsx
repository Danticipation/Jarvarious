/**
 * LegalFlo - Input Component
 * Form input with legal styling
 */

import React from 'react';
import { cn } from '@/lib/utils';

// ============================================================================
// TYPES
// ============================================================================

export interface LegalInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const LegalInput = React.forwardRef<HTMLInputElement, LegalInputProps>(
  ({ className, label, error, helperText, leftIcon, rightIcon, type = 'text', disabled, required, ...props }, ref) => {
    const inputId = React.useId();
    const errorId = React.useId();
    const helperTextId = React.useId();

    return (
      <div className="w-full">
        {label && (
          <label htmlFor={inputId} className="block mb-2 text-sm font-semibold text-[var(--legal-text-primary)]">
            {label}
            {required && <span className="text-[var(--legal-error)] ml-1" aria-label="required">*</span>}
          </label>
        )}

        <div className="relative">
          {leftIcon && (
            <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-[var(--legal-text-muted)]" aria-hidden="true">
              {leftIcon}
            </div>
          )}

          <input
            id={inputId}
            ref={ref}
            type={type}
            disabled={disabled}
            required={required}
            aria-invalid={error ? 'true' : 'false'}
            aria-describedby={cn(error && errorId, helperText && helperTextId)}
            className={cn(
              'legal-input w-full bg-[var(--legal-surface-input)] border border-[var(--legal-border)] rounded-lg px-4 py-2.5 text-sm text-[var(--legal-text-primary)] placeholder-[var(--legal-text-muted)] transition-all duration-150',
              'focus:outline-none focus:ring-2 focus:ring-[var(--legal-primary)]/20 focus:border-[var(--legal-primary)]',
              error
                ? 'border-[var(--legal-error)] focus:border-[var(--legal-error)] focus:ring-[var(--legal-error)]/20'
                : 'hover:border-[var(--legal-border-strong)]',
              leftIcon && 'pl-10',
              rightIcon && 'pr-10',
              disabled && 'opacity-40 cursor-not-allowed bg-[var(--legal-surface-raised)]',
              className
            )}
            {...props}
          />

          {rightIcon && (
            <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-[var(--legal-text-muted)]" aria-hidden="true">
              {rightIcon}
            </div>
          )}
        </div>

        {error && (
          <p id={errorId} className="mt-1.5 text-xs text-[var(--legal-error)] font-medium flex items-center gap-1.5" role="alert">
            <span className="inline-block w-1.5 h-1.5 bg-[var(--legal-error)] rounded-full"></span>
            {error}
          </p>
        )}

        {!error && helperText && (
          <p id={helperTextId} className="mt-1.5 text-xs text-[var(--legal-text-muted)]">
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

LegalInput.displayName = 'LegalInput';
