/**
 * LegalFlo - Textarea Component
 * Multi-line text input with legal styling
 */

import React from 'react';
import { cn } from '@/lib/utils';

// ============================================================================
// TYPES
// ============================================================================

export interface LegalTextareaProps extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  error?: string;
  helperText?: string;
  showCharCount?: boolean;
  maxLength?: number;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const LegalTextarea = React.forwardRef<HTMLTextAreaElement, LegalTextareaProps>(
  ({ className, label, error, helperText, showCharCount, maxLength, disabled, value, required, ...props }, ref) => {
    const textareaId = React.useId();
    const errorId = React.useId();
    const helperTextId = React.useId();
    const charCountId = React.useId();
    const charCount = typeof value === 'string' ? value.length : 0;

    return (
      <div className="w-full">
        {label && (
          <label htmlFor={textareaId} className="block mb-2 text-sm font-medium text-[var(--lf-text-primary)] tracking-wide">
            {label}
            {required && <span className="text-[var(--lf-danger)] ml-1" aria-label="required">*</span>}
          </label>
        )}

        <textarea
          id={textareaId}
          ref={ref}
          disabled={disabled}
          required={required}
          maxLength={maxLength}
          value={value}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={cn(
            error && errorId,
            helperText && helperTextId,
            showCharCount && maxLength && charCountId
          )}
          className={cn(
            'legal-textarea w-full bg-[var(--lf-surface-input)] border rounded-lg px-4 py-3 text-sm text-[var(--lf-text-primary)] placeholder:text-[var(--lf-text-muted)] transition-all duration-200 resize-y min-h-[120px]',
            'focus:outline-none focus:ring-2 focus:ring-[var(--lf-accent)] focus:border-[var(--lf-accent)]',
            error
              ? 'border-[var(--lf-danger)] focus:border-[var(--lf-danger)] focus:ring-[var(--lf-danger)]'
              : 'border-[var(--lf-border)] hover:border-[var(--lf-border-strong)]',
            disabled && 'opacity-40 cursor-not-allowed',
            className
          )}
          {...props}
        />

        <div className="flex items-center justify-between mt-2">
          <div className="flex-1">
            {error && (
              <p id={errorId} className="text-xs text-[var(--lf-danger)] font-medium flex items-center gap-1" role="alert">
                <span className="inline-block w-1 h-1 bg-[var(--lf-danger)] rounded-full"></span>
                {error}
              </p>
            )}

            {!error && helperText && (
              <p id={helperTextId} className="text-xs text-[var(--lf-text-muted)]">
                {helperText}
              </p>
            )}
          </div>

          {showCharCount && maxLength && (
            <p id={charCountId} className="text-xs text-[var(--lf-text-secondary)] font-medium ml-4 tabular-nums" aria-live="polite">
              {charCount} / {maxLength}
            </p>
          )}
        </div>
      </div>
    );
  }
);

LegalTextarea.displayName = 'LegalTextarea';
