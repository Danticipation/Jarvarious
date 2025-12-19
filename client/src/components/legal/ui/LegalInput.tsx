/**
 * LegalBot.ai - Input Component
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
  (
    {
      className,
      label,
      error,
      helperText,
      leftIcon,
      rightIcon,
      type = 'text',
      disabled,
      ...props
    },
    ref
  ) => {
    const inputId = React.useId();

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={inputId}
            className="legal-label block mb-2 text-sm font-medium text-legal-text-secondary"
          >
            {label}
          </label>
        )}

        <div className="relative">
          {leftIcon && (
            <div className="absolute left-3 top-1/2 transform -translate-y-1/2 text-legal-text-muted">
              {leftIcon}
            </div>
          )}

          <input
            id={inputId}
            ref={ref}
            type={type}
            disabled={disabled}
            className={cn(
              'legal-input w-full bg-white/5 border rounded-lg px-3 py-2.5 text-sm text-legal-text-primary transition-all duration-200',
              'focus:outline-none focus:ring-2 focus:ring-legal-primary/50',
              error
                ? 'border-legal-status-urgent focus:border-legal-status-urgent'
                : 'border-legal-primary/30 focus:border-legal-primary',
              leftIcon && 'pl-10',
              rightIcon && 'pr-10',
              disabled && 'opacity-50 cursor-not-allowed',
              className
            )}
            {...props}
          />

          {rightIcon && (
            <div className="absolute right-3 top-1/2 transform -translate-y-1/2 text-legal-text-muted">
              {rightIcon}
            </div>
          )}
        </div>

        {error && (
          <p className="legal-error-message mt-1.5 text-xs text-legal-status-urgent">
            {error}
          </p>
        )}

        {!error && helperText && (
          <p className="mt-1.5 text-xs text-legal-text-muted">{helperText}</p>
        )}
      </div>
    );
  }
);

LegalInput.displayName = 'LegalInput';
