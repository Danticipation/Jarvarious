/**
 * LegalBot.ai - Checkbox Component
 * Checkbox input with legal styling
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
  ({ className, label, error, helperText, disabled, checked, ...props }, ref) => {
    const inputId = React.useId();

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
              className={cn(
                'peer sr-only',
                className
              )}
              {...props}
            />
            <div
              className={cn(
                'w-5 h-5 rounded border-2 transition-all duration-200 flex items-center justify-center cursor-pointer',
                error
                  ? 'border-legal-status-urgent'
                  : 'border-legal-primary/50 peer-focus:border-legal-primary peer-focus:ring-2 peer-focus:ring-legal-primary/30',
                checked && 'bg-legal-primary border-legal-primary',
                disabled && 'opacity-50 cursor-not-allowed'
              )}
            >
              {checked && <Check className="w-3.5 h-3.5 text-white" strokeWidth={3} />}
            </div>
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
            </label>
          )}
        </div>

        {error && <p className="legal-error-message mt-1.5 text-xs text-legal-status-urgent ml-8">{error}</p>}

        {!error && helperText && <p className="mt-1.5 text-xs text-legal-text-muted ml-8">{helperText}</p>}
      </div>
    );
  }
);

LegalCheckbox.displayName = 'LegalCheckbox';
