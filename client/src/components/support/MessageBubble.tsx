// ============================================================================
// Message Bubble - Individual chat message display
// ============================================================================

import React, { useState } from 'react';
import { User, Bot, ThumbsUp, ThumbsDown, ExternalLink } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import type { SupportMessage } from '@/types/support';
import { CitationsList } from './CitationsList';
import { ActionSuggestions } from './ActionSuggestions';

// ============================================================================
// Types
// ============================================================================

interface MessageBubbleProps {
  message: SupportMessage;
  className?: string;
}

// ============================================================================
// Component
// ============================================================================

export const MessageBubble: React.FC<MessageBubbleProps> = ({ message, className }) => {
  const [feedback, setFeedback] = useState<'positive' | 'negative' | null>(null);
  const [showCitations, setShowCitations] = useState(false);

  const isUser = message.role === 'user';
  const isAssistant = message.role === 'assistant';

  // Handle feedback submission
  const handleFeedback = async (type: 'positive' | 'negative') => {
    setFeedback(type);
    // TODO: Send feedback to analytics/API
    console.log('Feedback:', type, message.id);
  };

  // Format message content (simple markdown support)
  const formatContent = (content: string) => {
    // Convert markdown-style code blocks to HTML
    let formatted = content
      .replace(/```(.*?)\n([\s\S]*?)```/g, '<pre><code class="language-$1">$2</code></pre>')
      .replace(/`([^`]+)`/g, '<code class="inline-code">$1</code>')
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/\n/g, '<br />');

    return formatted;
  };

  return (
    <div
      className={cn(
        'flex gap-3 mb-6',
        isUser && 'flex-row-reverse',
        className
      )}
    >
      {/* Avatar */}
      <div
        className={cn(
          'flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center',
          isUser
            ? 'bg-[var(--legal-accent)]/20 text-[var(--legal-accent)]'
            : 'bg-[var(--legal-primary)]/20 text-[var(--legal-primary)]'
        )}
      >
        {isUser ? <User className="h-4 w-4" /> : <Bot className="h-4 w-4" />}
      </div>

      {/* Message Content */}
      <div className={cn('flex-1 max-w-[80%]', isUser && 'flex flex-col items-end')}>
        {/* Bubble */}
        <div
          className={cn(
            'rounded-lg px-4 py-3',
            isUser
              ? 'bg-[var(--legal-primary)] text-white'
              : 'bg-[var(--legal-bg-secondary)] text-[var(--legal-text-primary)] border border-[var(--legal-border)]'
          )}
        >
          {/* Message Text */}
          <div
            className={cn(
              'text-sm leading-relaxed',
              isUser ? 'text-white' : 'text-[var(--legal-text-primary)]'
            )}
            dangerouslySetInnerHTML={{ __html: formatContent(message.content) }}
          />
        </div>

        {/* Timestamp */}
        <div className={cn('text-xs text-[var(--legal-text-secondary)] mt-1 px-1')}>
          {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
        </div>

        {/* Citations */}
        {isAssistant && message.citations && message.citations.length > 0 && (
          <div className="mt-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowCitations(!showCitations)}
              className="text-xs text-[var(--legal-text-secondary)] hover:text-[var(--legal-text-primary)] h-auto p-1"
            >
              <ExternalLink className="h-3 w-3 mr-1" />
              {message.citations.length} {message.citations.length === 1 ? 'source' : 'sources'}
            </Button>

            {showCitations && (
              <div className="mt-2">
                <CitationsList citations={message.citations} />
              </div>
            )}
          </div>
        )}

        {/* Action Suggestions */}
        {isAssistant && message.actions && message.actions.length > 0 && (
          <div className="mt-3">
            <ActionSuggestions actions={message.actions} />
          </div>
        )}

        {/* Feedback Buttons (Assistant only) */}
        {isAssistant && (
          <div className="flex gap-2 mt-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleFeedback('positive')}
              disabled={feedback !== null}
              className={cn(
                'h-7 px-2 text-xs',
                feedback === 'positive'
                  ? 'text-green-600 dark:text-green-400'
                  : 'text-[var(--legal-text-secondary)] hover:text-[var(--legal-text-primary)]'
              )}
              aria-label="This was helpful"
            >
              <ThumbsUp className="h-3 w-3" />
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => handleFeedback('negative')}
              disabled={feedback !== null}
              className={cn(
                'h-7 px-2 text-xs',
                feedback === 'negative'
                  ? 'text-red-600 dark:text-red-400'
                  : 'text-[var(--legal-text-secondary)] hover:text-[var(--legal-text-primary)]'
              )}
              aria-label="This was not helpful"
            >
              <ThumbsDown className="h-3 w-3" />
            </Button>
          </div>
        )}
      </div>

      {/* Add custom CSS for code blocks */}
      <style>{`
        .inline-code {
          background-color: var(--legal-bg-secondary);
          border: 1px solid var(--legal-border);
          border-radius: 4px;
          padding: 2px 6px;
          font-family: 'Monaco', 'Courier New', monospace;
          font-size: 0.9em;
        }

        pre {
          background-color: var(--legal-bg-secondary);
          border: 1px solid var(--legal-border);
          border-radius: 6px;
          padding: 12px;
          margin: 8px 0;
          overflow-x: auto;
        }

        pre code {
          font-family: 'Monaco', 'Courier New', monospace;
          font-size: 0.85em;
          color: var(--legal-text-primary);
        }
      `}</style>
    </div>
  );
};

// ============================================================================
// Export Default
// ============================================================================

export default MessageBubble;
