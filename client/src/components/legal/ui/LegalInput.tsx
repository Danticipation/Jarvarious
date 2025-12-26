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
          <label htmlFor={inputId} className="block mb-2 text-sm font-bold text-white tracking-wide">
            {label}
            {required && <span className="text-red-400 ml-1" aria-label="required">*</span>}
          </label>
        )}

        <div className="relative">
          {leftIcon && (
            <div className="absolute left-4 top-1/2 transform -translate-y-1/2 text-[#d4a017]" aria-hidden="true">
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
              'legal-input w-full bg-gradient-to-br from-[#1e4778]/20 to-[#0f2140]/30 border-2 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-400 transition-all duration-300 backdrop-blur-sm',
              'focus:outline-none focus:ring-2 focus:ring-[#d4a017]/50 focus:shadow-lg focus:shadow-[#d4a017]/20',
              error
                ? 'border-red-500/60 focus:border-red-500'
                : 'border-[#1e4778]/40 focus:border-[#d4a017] hover:border-[#1e4778]/60',
              leftIcon && 'pl-12',
              rightIcon && 'pr-12',
              disabled && 'opacity-40 cursor-not-allowed',
              className
            )}
            {...props}
          />

          {rightIcon && (
            <div className="absolute right-4 top-1/2 transform -translate-y-1/2 text-[#d4a017]" aria-hidden="true">
              {rightIcon}
            </div>
          )}
        </div>

        {error && (
          <p id={errorId} className="mt-2 text-xs text-red-400 font-semibold flex items-center gap-1" role="alert">
            <span className="inline-block w-1 h-1 bg-red-400 rounded-full"></span>
            {error}
          </p>
        )}

        {!error && helperText && (
          <p id={helperTextId} className="mt-2 text-xs text-gray-400">
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

LegalInput.displayName = 'LegalInput';
