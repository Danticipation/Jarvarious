/**
 * LegalFlo - Select Component
 * Dropdown select with legal styling
 */

import React from 'react';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/utils';

// ============================================================================
// TYPES
// ============================================================================

export interface LegalSelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  helperText?: string;
  options: Array<{ value: string; label: string; disabled?: boolean }>;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const LegalSelect = React.forwardRef<HTMLSelectElement, LegalSelectProps>(
  ({ className, label, error, helperText, options, disabled, required, ...props }, ref) => {
    const selectId = React.useId();
    const errorId = React.useId();
    const helperTextId = React.useId();

    return (
      <div className="w-full">
        {label && (
          <label htmlFor={selectId} className="legal-label block mb-2 text-sm font-medium text-legal-text-secondary">
            {label}
            {required && <span className="text-legal-status-urgent ml-1" aria-label="required">*</span>}
          </label>
        )}

        <div className="relative">
          <select
            id={selectId}
            ref={ref}
            disabled={disabled}
            required={required}
            aria-invalid={error ? 'true' : 'false'}
            aria-describedby={cn(error && errorId, helperText && helperTextId)}
            className={cn(
              'legal-select w-full bg-white/5 border rounded-lg px-3 py-2.5 pr-10 text-sm text-legal-text-primary appearance-none transition-all duration-200',
              'focus:outline-none focus:ring-2 focus:ring-legal-primary/50',
              error
                ? 'border-legal-status-urgent focus:border-legal-status-urgent'
                : 'border-legal-primary/30 focus:border-legal-primary',
              disabled && 'opacity-50 cursor-not-allowed',
              className
            )}
            {...props}
          >
            {options.map(option => (
              <option
                key={option.value}
                value={option.value}
                disabled={option.disabled}
                className="bg-legal-surface text-legal-text-primary"
              >
                {option.label}
              </option>
            ))}
          </select>

          <ChevronDown
            className="absolute right-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-legal-text-muted pointer-events-none"
            aria-hidden="true"
          />
        </div>

        {error && (
          <p id={errorId} className="legal-error-message mt-1.5 text-xs text-legal-status-urgent" role="alert">
            {error}
          </p>
        )}

        {!error && helperText && (
          <p id={helperTextId} className="mt-1.5 text-xs text-legal-text-muted">
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

LegalSelect.displayName = 'LegalSelect';
