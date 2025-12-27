/**
 * LegalFlow - AI Copilot Component
 * Contextual AI assistance with suggestions, citations, and smart insights
 */

import React, { useState } from 'react';
import {
  Sparkles,
  ChevronDown,
  ChevronUp,
  Lightbulb,
  AlertCircle,
  CheckCircle,
  FileText,
  Send,
  X,
  Loader2,
} from 'lucide-react';
import { LegalButton } from '../ui/LegalButton';
import { LegalCard } from '../ui/LegalCard';
import { LegalBadge } from '../ui/LegalBadge';
import { cn } from '@/lib/utils';

// ============================================================================
// TYPES
// ============================================================================

export interface AISuggestion {
  id: string;
  type: 'insight' | 'warning' | 'action' | 'citation';
  title: string;
  description: string;
  citation?: string;
  action?: {
    label: string;
    onClick: () => void;
  };
}

export interface AICopilotProps {
  /** Unique identifier for this copilot instance (for localStorage) */
  id: string;
  /** Context-specific title */
  title?: string;
  /** Current page/feature context */
  context: string;
  /** AI suggestions to display */
  suggestions: AISuggestion[];
  /** Loading state */
  loading?: boolean;
  /** Error state */
  error?: string;
  /** Optional custom prompt placeholder */
  promptPlaceholder?: string;
  /** Callback when user sends a message */
  onSendMessage?: (message: string) => void;
  /** Position: fixed bottom-right or inline */
  position?: 'fixed' | 'inline';
  /** Default expanded state */
  defaultExpanded?: boolean;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const AICopilot: React.FC<AICopilotProps> = ({
  id,
  title = 'AI Copilot',
  context,
  suggestions,
  loading = false,
  error,
  promptPlaceholder = 'Ask me anything about this page...',
  onSendMessage,
  position = 'fixed',
  defaultExpanded = false,
}) => {
  const [isExpanded, setIsExpanded] = useState(() => {
    // Restore from localStorage
    const stored = localStorage.getItem(`legalflow-copilot-${id}`);
    return stored ? JSON.parse(stored) : defaultExpanded;
  });
  const [message, setMessage] = useState('');

  // Persist expanded state
  const toggleExpanded = () => {
    const newState = !isExpanded;
    setIsExpanded(newState);
    localStorage.setItem(`legalflow-copilot-${id}`, JSON.stringify(newState));
  };

  const handleSend = () => {
    if (message.trim() && onSendMessage) {
      onSendMessage(message.trim());
      setMessage('');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const getSuggestionIcon = (type: AISuggestion['type']) => {
    switch (type) {
      case 'insight':
        return <Lightbulb className="w-4 h-4" />;
      case 'warning':
        return <AlertCircle className="w-4 h-4" />;
      case 'action':
        return <CheckCircle className="w-4 h-4" />;
      case 'citation':
        return <FileText className="w-4 h-4" />;
    }
  };

  const getSuggestionVariant = (type: AISuggestion['type']): 'default' | 'success' | 'danger' | 'premium' => {
    switch (type) {
      case 'insight':
        return 'premium';
      case 'warning':
        return 'danger';
      case 'action':
        return 'success';
      case 'citation':
        return 'default';
    }
  };

  // Fixed position copilot (bottom-right)
  if (position === 'fixed') {
    return (
      <div
        className={cn(
          'fixed z-40 transition-all duration-200',
          isExpanded ? 'bottom-6 right-6 w-96' : 'bottom-6 right-6 w-auto'
        )}
      >
        {!isExpanded ? (
          // Collapsed button
          <LegalButton
            variant="premium"
            size="lg"
            leftIcon={<Sparkles className="w-5 h-5" />}
            onClick={toggleExpanded}
            className="shadow-lg hover:shadow-xl"
          >
            {title}
            {suggestions.length > 0 && (
              <span className="ml-2 px-2 py-0.5 rounded-full bg-white/20 text-xs font-bold">
                {suggestions.length}
              </span>
            )}
          </LegalButton>
        ) : (
          // Expanded panel
          <LegalCard variant="premium" padding="none" className="shadow-2xl max-h-[600px] flex flex-col">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-[var(--legal-border)]">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-[var(--legal-gold)]" />
                <h3 className="font-semibold text-[var(--legal-text-primary)]">{title}</h3>
                {suggestions.length > 0 && (
                  <LegalBadge variant="premium" size="sm">
                    {suggestions.length}
                  </LegalBadge>
                )}
              </div>
              <button
                onClick={toggleExpanded}
                className="p-1.5 rounded-lg hover:bg-[var(--legal-surface-hover)] text-[var(--legal-text-secondary)] transition-colors"
                aria-label="Collapse copilot"
              >
                <ChevronDown className="w-5 h-5" />
              </button>
            </div>

            {/* Context indicator */}
            <div className="px-4 py-2 bg-[var(--legal-primary)]/10 border-b border-[var(--legal-border)]">
              <p className="text-xs text-[var(--legal-text-secondary)]">
                Context: <span className="font-semibold text-[var(--legal-primary)]">{context}</span>
              </p>
            </div>

            {/* Suggestions */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3">
              {loading && (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-[var(--legal-gold)]" />
                </div>
              )}

              {error && (
                <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
                  <p className="text-sm text-red-400">{error}</p>
                </div>
              )}

              {!loading && !error && suggestions.length === 0 && (
                <div className="text-center py-8">
                  <Lightbulb className="w-12 h-12 mx-auto mb-3 text-[var(--legal-text-muted)]" />
                  <p className="text-sm text-[var(--legal-text-muted)]">
                    No suggestions right now. Ask me anything!
                  </p>
                </div>
              )}

              {!loading &&
                !error &&
                suggestions.map((suggestion) => (
                  <div
                    key={suggestion.id}
                    className="p-3 rounded-lg bg-[var(--legal-surface-elevated)] border border-[var(--legal-border)] hover:border-[var(--legal-gold)]/50 transition-colors"
                  >
                    <div className="flex items-start gap-2">
                      <div className={cn(
                        'p-1.5 rounded',
                        suggestion.type === 'insight' && 'bg-[var(--legal-gold)]/20 text-[var(--legal-gold)]',
                        suggestion.type === 'warning' && 'bg-red-500/20 text-red-400',
                        suggestion.type === 'action' && 'bg-green-500/20 text-green-400',
                        suggestion.type === 'citation' && 'bg-[var(--legal-primary)]/20 text-[var(--legal-primary)]'
                      )}>
                        {getSuggestionIcon(suggestion.type)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-semibold text-[var(--legal-text-primary)] mb-1">
                          {suggestion.title}
                        </h4>
                        <p className="text-xs text-[var(--legal-text-secondary)] leading-relaxed">
                          {suggestion.description}
                        </p>
                        {suggestion.citation && (
                          <p className="mt-2 text-xs text-[var(--legal-text-muted)] italic border-l-2 border-[var(--legal-border)] pl-2">
                            {suggestion.citation}
                          </p>
                        )}
                        {suggestion.action && (
                          <LegalButton
                            variant="secondary"
                            size="sm"
                            onClick={suggestion.action.onClick}
                            className="mt-2"
                          >
                            {suggestion.action.label}
                          </LegalButton>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
            </div>

            {/* Input */}
            {onSendMessage && (
              <div className="p-4 border-t border-[var(--legal-border)]">
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder={promptPlaceholder}
                    className="flex-1 px-3 py-2 bg-[var(--legal-surface-input)] border border-[var(--legal-border)] rounded-lg text-sm text-[var(--legal-text-primary)] placeholder-[var(--legal-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--legal-primary)] focus:border-transparent"
                  />
                  <LegalButton
                    variant="primary"
                    size="sm"
                    onClick={handleSend}
                    disabled={!message.trim()}
                    aria-label="Send message"
                  >
                    <Send className="w-4 h-4" />
                  </LegalButton>
                </div>
              </div>
            )}
          </LegalCard>
        )}
      </div>
    );
  }

  // Inline copilot
  return (
    <LegalCard variant="premium" padding="none">
      {/* Header */}
      <button
        onClick={toggleExpanded}
        className="w-full flex items-center justify-between p-4 hover:bg-[var(--legal-surface-hover)] transition-colors rounded-t-lg"
      >
        <div className="flex items-center gap-2">
          <Sparkles className="w-5 h-5 text-[var(--legal-gold)]" />
          <h3 className="font-semibold text-[var(--legal-text-primary)]">{title}</h3>
          {suggestions.length > 0 && (
            <LegalBadge variant="premium" size="sm">
              {suggestions.length}
            </LegalBadge>
          )}
        </div>
        {isExpanded ? (
          <ChevronUp className="w-5 h-5 text-[var(--legal-text-secondary)]" />
        ) : (
          <ChevronDown className="w-5 h-5 text-[var(--legal-text-secondary)]" />
        )}
      </button>

      {/* Content (collapsible) */}
      {isExpanded && (
        <div className="border-t border-[var(--legal-border)]">
          {/* Context */}
          <div className="px-4 py-2 bg-[var(--legal-primary)]/10">
            <p className="text-xs text-[var(--legal-text-secondary)]">
              Context: <span className="font-semibold text-[var(--legal-primary)]">{context}</span>
            </p>
          </div>

          {/* Suggestions */}
          <div className="p-4 space-y-3 max-h-96 overflow-y-auto">
            {loading && (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="w-6 h-6 animate-spin text-[var(--legal-gold)]" />
              </div>
            )}

            {error && (
              <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg">
                <p className="text-sm text-red-400">{error}</p>
              </div>
            )}

            {!loading && !error && suggestions.length === 0 && (
              <div className="text-center py-8">
                <Lightbulb className="w-12 h-12 mx-auto mb-3 text-[var(--legal-text-muted)]" />
                <p className="text-sm text-[var(--legal-text-muted)]">No suggestions available</p>
              </div>
            )}

            {!loading &&
              !error &&
              suggestions.map((suggestion) => (
                <div
                  key={suggestion.id}
                  className="p-3 rounded-lg bg-[var(--legal-surface-elevated)] border border-[var(--legal-border)]"
                >
                  <div className="flex items-start gap-2">
                    <div className={cn(
                      'p-1.5 rounded',
                      suggestion.type === 'insight' && 'bg-[var(--legal-gold)]/20 text-[var(--legal-gold)]',
                      suggestion.type === 'warning' && 'bg-red-500/20 text-red-400',
                      suggestion.type === 'action' && 'bg-green-500/20 text-green-400',
                      suggestion.type === 'citation' && 'bg-[var(--legal-primary)]/20 text-[var(--legal-primary)]'
                    )}>
                      {getSuggestionIcon(suggestion.type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-semibold text-[var(--legal-text-primary)] mb-1">
                        {suggestion.title}
                      </h4>
                      <p className="text-xs text-[var(--legal-text-secondary)] leading-relaxed">
                        {suggestion.description}
                      </p>
                      {suggestion.citation && (
                        <p className="mt-2 text-xs text-[var(--legal-text-muted)] italic border-l-2 border-[var(--legal-border)] pl-2">
                          {suggestion.citation}
                        </p>
                      )}
                      {suggestion.action && (
                        <LegalButton
                          variant="secondary"
                          size="sm"
                          onClick={suggestion.action.onClick}
                          className="mt-2"
                        >
                          {suggestion.action.label}
                        </LegalButton>
                      )}
                    </div>
                  </div>
                </div>
              ))}
          </div>

          {/* Input */}
          {onSendMessage && (
            <div className="p-4 border-t border-[var(--legal-border)]">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={promptPlaceholder}
                  className="flex-1 px-3 py-2 bg-[var(--legal-surface-input)] border border-[var(--legal-border)] rounded-lg text-sm text-[var(--legal-text-primary)] placeholder-[var(--legal-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--legal-primary)] focus:border-transparent"
                />
                <LegalButton
                  variant="primary"
                  size="sm"
                  onClick={handleSend}
                  disabled={!message.trim()}
                  aria-label="Send message"
                >
                  <Send className="w-4 h-4" />
                </LegalButton>
              </div>
            </div>
          )}
        </div>
      )}
    </LegalCard>
  );
};
