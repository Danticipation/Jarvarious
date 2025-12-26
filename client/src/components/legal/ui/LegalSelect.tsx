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
          <label htmlFor={selectId} className="block mb-2 text-sm font-bold text-white tracking-wide">
            {label}
            {required && <span className="text-red-400 ml-1" aria-label="required">*</span>}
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
              'legal-select w-full bg-gradient-to-br from-[#1e4778]/20 to-[#0f2140]/30 border-2 rounded-xl px-4 py-3 pr-12 text-sm text-white appearance-none transition-all duration-300 backdrop-blur-sm cursor-pointer',
              'focus:outline-none focus:ring-2 focus:ring-[#d4a017]/50 focus:shadow-lg focus:shadow-[#d4a017]/20',
              error
                ? 'border-red-500/60 focus:border-red-500'
                : 'border-[#1e4778]/40 focus:border-[#d4a017] hover:border-[#1e4778]/60',
              disabled && 'opacity-40 cursor-not-allowed',
              className
            )}
            {...props}
          >
            {options.map(option => (
              <option
                key={option.value}
                value={option.value}
                disabled={option.disabled}
                className="bg-[#0f2140] text-white"
              >
                {option.label}
              </option>
            ))}
          </select>

          <ChevronDown
            className="absolute right-4 top-1/2 transform -translate-y-1/2 w-4 h-4 text-[#d4a017] pointer-events-none"
            aria-hidden="true"
          />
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

LegalSelect.displayName = 'LegalSelect';
