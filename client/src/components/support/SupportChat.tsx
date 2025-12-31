// ============================================================================
// Support Chat - Main chat interface with messages, composer, and quick actions
// ============================================================================

import React, { useState, useRef, useEffect, useReducer } from 'react';
import { Send, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { ScrollArea } from '@/components/ui/scroll-area';
import { cn } from '@/lib/utils';
import { MessageBubble } from './MessageBubble';
import { QuickActions } from './QuickActions';
import type { SupportMessage, SupportContext } from '@/types/support';

// ============================================================================
// Types
// ============================================================================

interface SupportChatProps {
  sendContext: boolean;
  initialContext?: SupportContext;
  className?: string;
}

interface ChatState {
  messages: SupportMessage[];
  isLoading: boolean;
  error: string | null;
}

type ChatAction =
  | { type: 'ADD_MESSAGE'; payload: SupportMessage }
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'RESET' };

// ============================================================================
// Reducer
// ============================================================================

function chatReducer(state: ChatState, action: ChatAction): ChatState {
  switch (action.type) {
    case 'ADD_MESSAGE':
      return {
        ...state,
        messages: [...state.messages, action.payload],
        error: null,
      };
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    case 'SET_ERROR':
      return { ...state, error: action.payload, isLoading: false };
    case 'RESET':
      return { messages: [], isLoading: false, error: null };
    default:
      return state;
  }
}

// ============================================================================
// Component
// ============================================================================

export const SupportChat: React.FC<SupportChatProps> = ({
  sendContext,
  initialContext,
  className,
}) => {
  const [state, dispatch] = useReducer(chatReducer, {
    messages: [],
    isLoading: false,
    error: null,
  });

  const [input, setInput] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom when new messages arrive
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [state.messages]);

  // Auto-focus textarea on mount
  useEffect(() => {
    textareaRef.current?.focus();
  }, []);

  // Handle sending a message
  const handleSendMessage = async (messageText?: string) => {
    const text = messageText || input.trim();
    if (!text || state.isLoading) return;

    // Clear input
    setInput('');

    // Create user message
    const userMessage: SupportMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: text,
      timestamp: new Date(),
      context: sendContext ? initialContext : undefined,
    };

    dispatch({ type: 'ADD_MESSAGE', payload: userMessage });
    dispatch({ type: 'SET_LOADING', payload: true });

    try {
      // Call support chat API
      const response = await fetch('/api/support/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [...state.messages, userMessage],
          context: sendContext ? initialContext : undefined,
        }),
      });

      if (!response.ok) {
        throw new Error('Failed to get response');
      }

      const data = await response.json();

      if (data.success && data.data) {
        const assistantMessage: SupportMessage = {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: data.data.assistantMessage.content,
          timestamp: new Date(),
          citations: data.data.citations,
          actions: data.data.actions,
        };

        dispatch({ type: 'ADD_MESSAGE', payload: assistantMessage });
      } else {
        throw new Error(data.error || 'Unknown error');
      }
    } catch (error) {
      console.error('Chat error:', error);
      dispatch({
        type: 'SET_ERROR',
        payload: 'Sorry, I encountered an error. Please try again.',
      });
    } finally {
      dispatch({ type: 'SET_LOADING', payload: false });
    }
  };

  // Handle quick action click
  const handleQuickAction = (prompt: string) => {
    handleSendMessage(prompt);
  };

  // Handle Enter key (Shift+Enter for new line)
  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <div className={cn('flex flex-col h-full', className)}>
      {/* Messages Area - Scrollable */}
      <ScrollArea
        ref={scrollRef}
        className="flex-1 px-6 py-4"
      >
        {/* Empty State */}
        {state.messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center py-12">
            <div className="mb-6">
              <div className="w-16 h-16 rounded-full bg-[var(--legal-primary)]/10 flex items-center justify-center mx-auto mb-4">
                <svg
                  className="w-8 h-8 text-[var(--legal-primary)]"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-[var(--legal-text-primary)] mb-2">
                How can I help you today?
              </h3>
              <p className="text-sm text-[var(--legal-text-secondary)] max-w-xs mx-auto">
                Ask me anything about using the platform, troubleshooting issues, or get step-by-step guidance.
              </p>
            </div>

            {/* Quick Actions */}
            <QuickActions onActionClick={handleQuickAction} />
          </div>
        )}

        {/* Message List */}
        {state.messages.map((message) => (
          <MessageBubble key={message.id} message={message} />
        ))}

        {/* Loading Indicator */}
        {state.isLoading && (
          <div className="flex items-center gap-2 text-[var(--legal-text-secondary)] mb-4">
            <Loader2 className="h-4 w-4 animate-spin" />
            <span className="text-sm">Thinking...</span>
          </div>
        )}

        {/* Error Message */}
        {state.error && (
          <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-4 mb-4">
            <p className="text-sm text-red-800 dark:text-red-200">{state.error}</p>
          </div>
        )}
      </ScrollArea>

      {/* Composer - Fixed at bottom */}
      <div className="border-t border-[var(--legal-border)] p-4 bg-[var(--legal-bg-primary)]">
        <div className="flex gap-2">
          <Textarea
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask a question or describe your issue..."
            className={cn(
              'min-h-[80px] max-h-[200px] resize-none',
              'bg-[var(--legal-bg-secondary)] border-[var(--legal-border)]',
              'text-[var(--legal-text-primary)] placeholder:text-[var(--legal-text-secondary)]',
              'focus:ring-2 focus:ring-[var(--legal-primary)] focus:border-transparent'
            )}
            aria-label="Type your message"
          />
          <Button
            onClick={() => handleSendMessage()}
            disabled={!input.trim() || state.isLoading}
            className={cn(
              'h-[80px] px-4',
              'bg-[var(--legal-primary)] hover:bg-[var(--legal-primary-hover)]',
              'text-white disabled:opacity-50 disabled:cursor-not-allowed'
            )}
            aria-label="Send message"
          >
            {state.isLoading ? (
              <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
              <Send className="h-5 w-5" />
            )}
          </Button>
        </div>

        {/* Hint Text */}
        <p className="text-xs text-[var(--legal-text-secondary)] mt-2">
          Press <kbd className="px-1 py-0.5 bg-[var(--legal-bg-secondary)] border border-[var(--legal-border)] rounded text-xs">Enter</kbd> to send,{' '}
          <kbd className="px-1 py-0.5 bg-[var(--legal-bg-secondary)] border border-[var(--legal-border)] rounded text-xs">Shift+Enter</kbd> for new line
        </p>
      </div>
    </div>
  );
};

// ============================================================================
// Export Default
// ============================================================================

export default SupportChat;
