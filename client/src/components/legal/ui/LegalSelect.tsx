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

    // Defensive: ensure options is always an array
    const safeOptions = options ?? [];

    return (
      <div className="w-full">
        {label && (
          <label htmlFor={selectId} className="block mb-2 text-sm font-medium text-[var(--lf-text-primary)] tracking-wide">
            {label}
            {required && <span className="text-[var(--lf-danger)] ml-1" aria-label="required">*</span>}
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
              'legal-select w-full bg-[var(--lf-surface-input)] border rounded-lg px-4 py-3 pr-12 text-sm text-[var(--lf-text-primary)] appearance-none transition-all duration-200 cursor-pointer',
              'focus:outline-none focus:ring-2 focus:ring-[var(--lf-accent)] focus:border-[var(--lf-accent)]',
              error
                ? 'border-[var(--lf-danger)] focus:border-[var(--lf-danger)] focus:ring-[var(--lf-danger)]'
                : 'border-[var(--lf-border)] hover:border-[var(--lf-border-strong)]',
              disabled && 'opacity-40 cursor-not-allowed',
              className
            )}
            {...props}
          >
            {safeOptions.map(option => (
              <option
                key={option.value}
                value={option.value}
                disabled={option.disabled}
                className="bg-[var(--lf-bg-surface)] text-[var(--lf-text-primary)]"
              >
                {option.label}
              </option>
            ))}
          </select>

          <ChevronDown
            className="absolute right-4 top-1/2 transform -translate-y-1/2 w-4 h-4 text-[var(--lf-text-secondary)] pointer-events-none"
            aria-hidden="true"
          />
        </div>

        {error && (
          <p id={errorId} className="mt-2 text-xs text-[var(--lf-danger)] font-medium flex items-center gap-1" role="alert">
            <span className="inline-block w-1 h-1 bg-[var(--lf-danger)] rounded-full"></span>
            {error}
          </p>
        )}

        {!error && helperText && (
          <p id={helperTextId} className="mt-2 text-xs text-[var(--lf-text-muted)]">
            {helperText}
          </p>
        )}
      </div>
    );
  }
);

LegalSelect.displayName = 'LegalSelect';
