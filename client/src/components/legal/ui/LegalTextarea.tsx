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
          <label htmlFor={textareaId} className="legal-label block mb-2 text-sm font-medium text-legal-text-secondary">
            {label}
            {required && <span className="text-legal-status-urgent ml-1" aria-label="required">*</span>}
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
            'legal-textarea w-full bg-white/5 border rounded-lg px-3 py-2.5 text-sm text-legal-text-primary transition-all duration-200 resize-y min-h-[100px]',
            'focus:outline-none focus:ring-2 focus:ring-legal-primary/50',
            error
              ? 'border-legal-status-urgent focus:border-legal-status-urgent'
              : 'border-legal-primary/30 focus:border-legal-primary',
            disabled && 'opacity-50 cursor-not-allowed',
            className
          )}
          {...props}
        />

        <div className="flex items-center justify-between mt-1.5">
          <div className="flex-1">
            {error && (
              <p id={errorId} className="legal-error-message text-xs text-legal-status-urgent" role="alert">
                {error}
              </p>
            )}

            {!error && helperText && (
              <p id={helperTextId} className="text-xs text-legal-text-muted">
                {helperText}
              </p>
            )}
          </div>

          {showCharCount && maxLength && (
            <p id={charCountId} className="text-xs text-legal-text-muted ml-2" aria-live="polite">
              {charCount} / {maxLength}
            </p>
          )}
        </div>
      </div>
    );
  }
);

LegalTextarea.displayName = 'LegalTextarea';
