/**
 * LegalFlo - Checkbox Component
 * Styled checkbox input for forms and selections
 */

import React from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

// ============================================================================
// TYPES
// ============================================================================

export interface LegalCheckboxProps extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
  error?: string;
  helperText?: string;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const LegalCheckbox = React.forwardRef<HTMLInputElement, LegalCheckboxProps>(
  ({ className, label, error, helperText, disabled, checked, required, ...props }, ref) => {
    const inputId = React.useId();
    const errorId = React.useId();
    const helperTextId = React.useId();

    return (
      <div className="w-full">
        <div className="flex items-start gap-3">
          <div className="relative flex items-center">
            <input
              id={inputId}
              ref={ref}
              type="checkbox"
              disabled={disabled}
              checked={checked}
              required={required}
              aria-invalid={error ? 'true' : 'false'}
              aria-describedby={cn(error && errorId, helperText && helperTextId)}
              className={cn('peer sr-only', className)}
              {...props}
            />
            <label
              htmlFor={inputId}
              className={cn(
                'w-5 h-5 rounded-md border-2 transition-all duration-300 flex items-center justify-center cursor-pointer shadow-sm',
                error
                  ? 'border-red-500/60'
                  : 'border-[#1e4778]/60 peer-focus:border-[#d4a017] peer-focus:ring-2 peer-focus:ring-[#d4a017]/50 peer-focus:shadow-lg peer-focus:shadow-[#d4a017]/20',
                checked && 'bg-gradient-to-br from-[#d4a017] to-[#e6b422] border-[#d4a017] shadow-md shadow-[#d4a017]/30',
                !checked && 'bg-gradient-to-br from-[#1e4778]/20 to-[#0f2140]/30 backdrop-blur-sm',
                disabled && 'opacity-40 cursor-not-allowed'
              )}
              aria-label={!label ? 'Checkbox' : undefined}
            >
              {checked && <Check className="w-3.5 h-3.5 text-[#0f2140]" strokeWidth={3} aria-hidden="true" />}
            </label>
          </div>
          {label && (
            <label
              htmlFor={inputId}
              className={cn(
                'text-sm text-white cursor-pointer select-none font-medium leading-tight',
                disabled && 'opacity-40 cursor-not-allowed'
              )}
            >
              {label}
              {required && <span className="text-red-400 ml-1" aria-label="required">*</span>}
            </label>
          )}
        </div>

        {helperText && !error && (
          <p id={helperTextId} className="mt-2 text-xs text-gray-400 ml-8">
            {helperText}
          </p>
        )}

        {error && (
          <p id={errorId} className="mt-2 text-xs text-red-400 font-semibold flex items-center gap-1 ml-8" role="alert">
            <span className="inline-block w-1 h-1 bg-red-400 rounded-full"></span>
            {error}
          </p>
        )}
      </div>
    );
  }
);

LegalCheckbox.displayName = 'LegalCheckbox';
