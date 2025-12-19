/**
 * LegalBot.ai - Textarea Component
 * Multi-line text input with legal styling
 */

import React from 'react';
import { cn } from '@/lib/utils';

// ============================================================================
// TYPES
// ============================================================================

export interface LegalTextareaProps
  extends React.TextareaHTMLAttributes<HTMLTextAreaElement> {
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
  (
    {
      className,
      label,
      error,
      helperText,
      showCharCount,
      maxLength,
      disabled,
      value,
      ...props
    },
    ref
  ) => {
    const textareaId = React.useId();
    const charCount = typeof value === 'string' ? value.length : 0;

    return (
      <div className="w-full">
        {label && (
          <label
            htmlFor={textareaId}
            className="legal-label block mb-2 text-sm font-medium text-legal-text-secondary"
          >
            {label}
          </label>
        )}

        <textarea
          id={textareaId}
          ref={ref}
          disabled={disabled}
          maxLength={maxLength}
          value={value}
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
              <p className="legal-error-message text-xs text-legal-status-urgent">
                {error}
              </p>
            )}

            {!error && helperText && (
              <p className="text-xs text-legal-text-muted">{helperText}</p>
            )}
          </div>

          {showCharCount && maxLength && (
            <p className="text-xs text-legal-text-muted ml-2">
              {charCount} / {maxLength}
            </p>
          )}
        </div>
      </div>
    );
  }
);

LegalTextarea.displayName = 'LegalTextarea';
