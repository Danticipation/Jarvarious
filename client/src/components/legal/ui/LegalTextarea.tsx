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
          <label htmlFor={textareaId} className="block mb-2 text-sm font-bold text-white tracking-wide">
            {label}
            {required && <span className="text-red-400 ml-1" aria-label="required">*</span>}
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
            'legal-textarea w-full bg-gradient-to-br from-[#1e4778]/20 to-[#0f2140]/30 border-2 rounded-xl px-4 py-3 text-sm text-white placeholder-gray-400 transition-all duration-300 resize-y min-h-[120px] backdrop-blur-sm',
            'focus:outline-none focus:ring-2 focus:ring-[#d4a017]/50 focus:shadow-lg focus:shadow-[#d4a017]/20',
            error
              ? 'border-red-500/60 focus:border-red-500'
              : 'border-[#1e4778]/40 focus:border-[#d4a017] hover:border-[#1e4778]/60',
            disabled && 'opacity-40 cursor-not-allowed',
            className
          )}
          {...props}
        />

        <div className="flex items-center justify-between mt-2">
          <div className="flex-1">
            {error && (
              <p id={errorId} className="text-xs text-red-400 font-semibold flex items-center gap-1" role="alert">
                <span className="inline-block w-1 h-1 bg-red-400 rounded-full"></span>
                {error}
              </p>
            )}

            {!error && helperText && (
              <p id={helperTextId} className="text-xs text-gray-400">
                {helperText}
              </p>
            )}
          </div>

          {showCharCount && maxLength && (
            <p id={charCountId} className="text-xs text-[#d4a017] font-semibold ml-4 tabular-nums" aria-live="polite">
              {charCount} / {maxLength}
            </p>
          )}
        </div>
      </div>
    );
  }
);

LegalTextarea.displayName = 'LegalTextarea';
