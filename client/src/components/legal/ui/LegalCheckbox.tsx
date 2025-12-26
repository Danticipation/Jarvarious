/**
 * LegalFlow - Checkbox Component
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
                'w-5 h-5 rounded border-2 transition-all duration-200 flex items-center justify-center cursor-pointer',
                error
                  ? 'border-legal-status-urgent'
                  : 'border-legal-primary/50 peer-focus:border-legal-primary peer-focus:ring-2 peer-focus:ring-legal-primary/30',
                checked && 'bg-legal-primary border-legal-primary',
                disabled && 'opacity-50 cursor-not-allowed'
              )}
              aria-label={!label ? 'Checkbox' : undefined}
            >
              {checked && <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} aria-hidden="true" />}
            </label>
          </div>
          {label && (
            <label
              htmlFor={inputId}
              className={cn(
                'text-sm text-legal-text-primary cursor-pointer select-none',
                disabled && 'opacity-50 cursor-not-allowed'
              )}
            >
              {label}
              {required && <span className="text-legal-status-urgent ml-1" aria-label="required">*</span>}
            </label>
          )}
        </div>

        {helperText && !error && (
          <p id={helperTextId} className="mt-1.5 text-xs text-legal-text-secondary ml-8">
            {helperText}
          </p>
        )}

        {error && (
          <p id={errorId} className="mt-1.5 text-xs text-legal-status-urgent ml-8" role="alert">
            {error}
          </p>
        )}
      </div>
    );
  }
);

LegalCheckbox.displayName = 'LegalCheckbox';
