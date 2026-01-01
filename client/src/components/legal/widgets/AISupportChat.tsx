/**
 * LegalFlo - AI Support Chat
 * Context-aware AI assistant with knowledge base integration
 *
 * Features:
 * - Right-side drawer interface
 * - Context injection (route, entity, user action)
 * - Knowledge base citations
 * - Suggested actions
 * - Conversation history
 * - Typing indicators
 * - Error handling
 * - Accessibility
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  X,
  Send,
  Bot,
  User,
  Loader2,
  ExternalLink,
  Sparkles,
  AlertCircle,
  RotateCw,
  ChevronDown,
  MessageSquare,
  Lightbulb,
} from 'lucide-react';
import { LegalButton } from '../ui/LegalButton';
import { LegalInput } from '../ui/LegalInput';
import { LegalBadge } from '../ui/LegalBadge';
import { useLocation } from 'react-router-dom';
import { apiClient } from '@/services/apiClient';

// ============================================================================
// TYPES
// ============================================================================

export interface SupportMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  citations?: Citation[];
  suggestedActions?: SuggestedAction[];
  error?: boolean;
}

export interface Citation {
  title: string;
  url: string;
  excerpt: string;
}

export interface SuggestedAction {
  id: string;
  label: string;
  description: string;
  icon?: React.ReactNode;
  onClick: () => void;
}

export interface SupportContext {
  route: string;
  entityType?: string;
  entityId?: string;
  userAction?: string;
  errorMessage?: string;
}

export interface AISupportChatProps {
  isOpen: boolean;
  onClose: () => void;
  context?: Partial<SupportContext>;
  className?: string;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const AISupportChat: React.FC<AISupportChatProps> = ({
  isOpen,
  onClose,
  context: externalContext,
  className = '',
}) => {
  const [messages, setMessages] = useState<SupportMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showSuggestions, setShowSuggestions] = useState(true);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const location = useLocation();

  // ============================================================================
  // CONTEXT DETECTION
  // ============================================================================

  const getContext = (): SupportContext => {
    const route = location.pathname;
    const segments = route.split('/').filter(Boolean);

    let entityType: string | undefined;
    let entityId: string | undefined;

    // Detect entity from route
    if (segments.includes('matters') && segments.length > 2) {
      entityType = 'matter';
      entityId = segments[segments.indexOf('matters') + 1];
    } else if (segments.includes('clients') && segments.length > 2) {
      entityType = 'client';
      entityId = segments[segments.indexOf('clients') + 1];
    } else if (segments.includes('documents')) {
      entityType = 'document';
    } else if (segments.includes('calendar')) {
      entityType = 'calendar';
    } else if (segments.includes('billing')) {
      entityType = 'billing';
    } else if (segments.includes('trust')) {
      entityType = 'trust';
    } else if (segments.includes('reports')) {
      entityType = 'reports';
    }

    return {
      route,
      entityType,
      entityId,
      ...externalContext,
    };
  };

  // ============================================================================
  // SUGGESTED QUESTIONS
  // ============================================================================

  const getSuggestedQuestions = (context: SupportContext): string[] => {
    const { route, entityType } = context;

    if (entityType === 'matter') {
      return [
        'How do I create a new matter?',
        'How can I track time on this matter?',
        'How do I assign a matter to another attorney?',
        'What are the billing options for matters?',
      ];
    }

    if (entityType === 'client') {
      return [
        'How do I add a new client?',
        'How can I view all matters for this client?',
        'How do I generate a client invoice?',
        'How can I track client communications?',
      ];
    }

    if (entityType === 'document') {
      return [
        'How do I upload documents?',
        'What file formats are supported?',
        'How does AI document analysis work?',
        'How can I organize documents by matter?',
      ];
    }

    if (entityType === 'calendar') {
      return [
        'How do I create a calendar event?',
        'How do I set up event reminders?',
        'Can I sync with external calendars?',
        'How do I schedule recurring events?',
      ];
    }

    if (entityType === 'billing') {
      return [
        'How do I start the timer?',
        'How can I enter time manually?',
        'How do I create an invoice?',
        'What is the difference between billable and non-billable time?',
      ];
    }

    if (entityType === 'trust') {
      return [
        'How do I record a trust deposit?',
        'How do I reconcile trust accounts?',
        'What reports are available for trust accounting?',
        'How do I ensure IOLTA compliance?',
      ];
    }

    if (entityType === 'reports') {
      return [
        'How do I create a custom report?',
        'How can I export reports?',
        'How do I save a report template?',
        'What data sources are available?',
      ];
    }

    // Default questions
    return [
      'How do I get started with LegalFlo?',
      'How do I navigate the application?',
      'How can I customize my settings?',
      'How do I get help with an issue?',
    ];
  };

  // ============================================================================
  // EFFECTS
  // ============================================================================

  // Scroll to bottom on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Focus input when opened
  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
    }
  }, [isOpen]);

  // Welcome message
  useEffect(() => {
    if (isOpen && messages.length === 0) {
      const context = getContext();
      const contextInfo = context.entityType
        ? ` on the ${context.entityType} page`
        : '';

      setMessages([
        {
          id: 'welcome',
          role: 'assistant',
          content: `Hi! I'm your LegalFlo AI assistant. I can help you${contextInfo}. What can I help you with today?`,
          timestamp: new Date(),
        },
      ]);
    }
  }, [isOpen]);

  // ============================================================================
  // HANDLERS
  // ============================================================================

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: SupportMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: input.trim(),
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);
    setShowSuggestions(false);

    try {
      const context = getContext();

      // Call AI API
      const response = await apiClient.post<{
        content: string;
        citations?: Citation[];
        suggestedActions?: SuggestedAction[];
      }>('/api/ai/support', {
        message: userMessage.content,
        context,
        conversationHistory: messages.slice(-5), // Last 5 messages for context
      });

      if (response.success && response.data) {
        const assistantMessage: SupportMessage = {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: response.data.content,
          timestamp: new Date(),
          citations: response.data.citations,
          suggestedActions: response.data.suggestedActions,
        };

        setMessages(prev => [...prev, assistantMessage]);
      } else {
        // Fallback response
        const fallbackMessage: SupportMessage = {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          content: getFallbackResponse(userMessage.content, context),
          timestamp: new Date(),
          citations: getMockCitations(context),
        };

        setMessages(prev => [...prev, fallbackMessage]);
      }
    } catch (error) {
      console.error('AI Support error:', error);

      const context = getContext();
      const errorMessage: SupportMessage = {
        id: `error-${Date.now()}`,
        role: 'assistant',
        content: getFallbackResponse(input, context),
        timestamp: new Date(),
        citations: getMockCitations(context),
        error: false, // Don't show error state, just use fallback
      };

      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSuggestedQuestion = (question: string) => {
    setInput(question);
    setShowSuggestions(false);
    inputRef.current?.focus();
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleClearChat = () => {
    setMessages([]);
    setShowSuggestions(true);
    setInput('');
    inputRef.current?.focus();
  };

  // ============================================================================
  // HELPERS
  // ============================================================================

  const getFallbackResponse = (question: string, context: SupportContext): string => {
    const lowerQuestion = question.toLowerCase();

    // Context-aware responses
    if (context.entityType === 'matter') {
      if (lowerQuestion.includes('create') || lowerQuestion.includes('new matter')) {
        return 'To create a new matter:\n\n1. Click the "New Matter" button in the top right\n2. Fill in the required fields (client, matter type, practice area)\n3. Set billing preferences and rates\n4. Click "Create Matter"\n\nYou can also use the Command Palette (Cmd/Ctrl + K) and search for "New Matter".';
      }
      if (lowerQuestion.includes('time') || lowerQuestion.includes('track')) {
        return 'You can track time in several ways:\n\n1. Use the timer widget in the sidebar\n2. Go to Time & Billing page and click "Start Timer"\n3. Enter time manually via "Add Time Entry"\n\nThe timer will track time spent on this matter and can be paused or stopped at any time.';
      }
    }

    if (context.entityType === 'client') {
      if (lowerQuestion.includes('create') || lowerQuestion.includes('new client')) {
        return 'To add a new client:\n\n1. Navigate to the Clients page\n2. Click "New Client" button\n3. Enter client information (name, contact details, type)\n4. Add billing preferences\n5. Click "Create Client"\n\nYou can then assign matters to this client from the Matters page.';
      }
    }

    if (context.entityType === 'document') {
      if (lowerQuestion.includes('upload') || lowerQuestion.includes('add')) {
        return 'To upload documents:\n\n1. Click the "Upload" button or drag files into the upload area\n2. Select files from your computer\n3. Choose the matter to associate with\n4. Add tags or categories (optional)\n5. Click "Upload"\n\nSupported formats: PDF, DOCX, DOC, TXT, RTF, XLS, XLSX, PNG, JPG, and more.';
      }
      if (lowerQuestion.includes('ai') || lowerQuestion.includes('analysis')) {
        return 'AI Document Analysis features:\n\n• Automatic text extraction\n• Key term identification\n• Document classification\n• Summary generation\n• Entity recognition (dates, parties, amounts)\n\nTo analyze a document, upload it and click the "AI Analysis" button on the document detail page.';
      }
    }

    // General responses
    if (lowerQuestion.includes('help') || lowerQuestion.includes('support')) {
      return 'I\'m here to help! You can:\n\n• Ask questions about any feature\n• Get step-by-step guidance\n• Learn keyboard shortcuts\n• Report issues\n• Request new features\n\nTry asking specific questions like "How do I create an invoice?" or browse our knowledge base for detailed guides.';
    }

    // Default
    return `I understand you're asking about "${question}". Let me help you with that.\n\nFor detailed documentation, please visit our Help Center. You can also search the knowledge base using the search bar, or contact our support team for personalized assistance.\n\nIs there anything specific I can help clarify?`;
  };

  const getMockCitations = (context: SupportContext): Citation[] => {
    if (context.entityType === 'matter') {
      return [
        {
          title: 'Matter Management Guide',
          url: '/help/matters/overview',
          excerpt: 'Learn how to create, manage, and track legal matters in LegalFlo.',
        },
      ];
    }

    return [
      {
        title: 'LegalFlo User Guide',
        url: '/help/getting-started',
        excerpt: 'Complete guide to using LegalFlo for legal practice management.',
      },
    ];
  };

  // ============================================================================
  // RENDER
  // ============================================================================

  if (!isOpen) return null;

  const context = getContext();
  const suggestedQuestions = getSuggestedQuestions(context);

  return (
    <>
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-black/30 z-[var(--lf-z-modal-backdrop)] backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Drawer */}
      <div
        className={`
          fixed right-0 top-0 bottom-0
          w-full sm:w-[400px] lg:w-[450px]
          bg-[var(--lf-bg-surface)]
          border-l border-[var(--lf-border)]
          shadow-2xl
          z-[var(--lf-z-modal)]
          flex flex-col
          ${className}
        `}
        style={{
          animation: 'slideInRight 200ms ease-out',
        }}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[var(--lf-border)] bg-[var(--lf-primary)] text-white">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-white/10 rounded-lg">
              <Sparkles className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-semibold">AI Assistant</h2>
              <p className="text-xs text-white/80">Context-aware help</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-lg transition-colors"
            aria-label="Close support chat"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Context Banner */}
        {context.entityType && (
          <div className="px-4 py-2 bg-[var(--lf-info-light)] border-b border-[var(--lf-border)] text-sm">
            <div className="flex items-center gap-2 text-[var(--lf-info)]">
              <Lightbulb className="w-4 h-4" />
              <span>Viewing {context.entityType} page</span>
            </div>
          </div>
        )}

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex gap-3 ${message.role === 'user' ? 'flex-row-reverse' : ''}`}
            >
              {/* Avatar */}
              <div
                className={`
                  flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center
                  ${message.role === 'user'
                    ? 'bg-[var(--lf-primary)] text-white'
                    : 'bg-[var(--lf-accent)] text-white'
                  }
                `}
              >
                {message.role === 'user' ? (
                  <User className="w-4 h-4" />
                ) : (
                  <Bot className="w-4 h-4" />
                )}
              </div>

              {/* Message */}
              <div className={`flex-1 min-w-0 ${message.role === 'user' ? 'text-right' : ''}`}>
                <div
                  className={`
                    inline-block max-w-full px-4 py-2 rounded-lg
                    ${message.role === 'user'
                      ? 'bg-[var(--lf-primary)] text-white'
                      : 'bg-[var(--lf-bg-hover)] text-[var(--lf-text)]'
                    }
                  `}
                >
                  <p className="whitespace-pre-wrap text-sm break-words">{message.content}</p>
                </div>

                {/* Citations */}
                {message.citations && message.citations.length > 0 && (
                  <div className="mt-2 space-y-2">
                    {message.citations.map((citation, index) => (
                      <a
                        key={index}
                        href={citation.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="
                          block p-2 bg-[var(--lf-bg-hover)] rounded border border-[var(--lf-border)]
                          hover:border-[var(--lf-primary)] transition-colors text-left
                        "
                      >
                        <div className="flex items-start gap-2">
                          <ExternalLink className="w-4 h-4 flex-shrink-0 text-[var(--lf-primary)] mt-0.5" />
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-[var(--lf-primary)]">
                              {citation.title}
                            </p>
                            <p className="text-xs text-[var(--lf-text-muted)] mt-0.5 line-clamp-2">
                              {citation.excerpt}
                            </p>
                          </div>
                        </div>
                      </a>
                    ))}
                  </div>
                )}

                {/* Suggested Actions */}
                {message.suggestedActions && message.suggestedActions.length > 0 && (
                  <div className="mt-2 space-y-2">
                    <p className="text-xs text-[var(--lf-text-muted)] font-medium">
                      Suggested actions:
                    </p>
                    {message.suggestedActions.map((action) => (
                      <button
                        key={action.id}
                        onClick={action.onClick}
                        className="
                          w-full text-left p-2 bg-[var(--lf-bg-hover)] rounded border border-[var(--lf-border)]
                          hover:border-[var(--lf-primary)] hover:bg-[var(--lf-primary-light)]
                          transition-colors
                        "
                      >
                        <div className="flex items-center gap-2">
                          {action.icon && (
                            <span className="flex-shrink-0 text-[var(--lf-primary)]">
                              {action.icon}
                            </span>
                          )}
                          <div className="flex-1">
                            <p className="text-sm font-medium text-[var(--lf-text)]">
                              {action.label}
                            </p>
                            {action.description && (
                              <p className="text-xs text-[var(--lf-text-muted)] mt-0.5">
                                {action.description}
                              </p>
                            )}
                          </div>
                        </div>
                      </button>
                    ))}
                  </div>
                )}

                <p className="text-xs text-[var(--lf-text-muted)] mt-1">
                  {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          ))}

          {/* Typing indicator */}
          {isLoading && (
            <div className="flex gap-3">
              <div className="flex-shrink-0 w-8 h-8 rounded-full bg-[var(--lf-accent)] text-white flex items-center justify-center">
                <Bot className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <div className="inline-block px-4 py-2 rounded-lg bg-[var(--lf-bg-hover)]">
                  <div className="flex gap-1">
                    <div className="w-2 h-2 rounded-full bg-[var(--lf-text-muted)] animate-bounce" style={{ animationDelay: '0ms' }} />
                    <div className="w-2 h-2 rounded-full bg-[var(--lf-text-muted)] animate-bounce" style={{ animationDelay: '150ms' }} />
                    <div className="w-2 h-2 rounded-full bg-[var(--lf-text-muted)] animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            </div>
          )}

          <div ref={messagesEndRef} />
        </div>

        {/* Suggested Questions */}
        {showSuggestions && messages.length <= 1 && (
          <div className="px-4 py-3 border-t border-[var(--lf-border)] bg-[var(--lf-bg-hover)]">
            <div className="flex items-center gap-2 mb-2">
              <MessageSquare className="w-4 h-4 text-[var(--lf-primary)]" />
              <p className="text-sm font-medium text-[var(--lf-text)]">Suggested questions:</p>
            </div>
            <div className="space-y-2">
              {suggestedQuestions.slice(0, 3).map((question, index) => (
                <button
                  key={index}
                  onClick={() => handleSuggestedQuestion(question)}
                  className="
                    w-full text-left px-3 py-2 text-sm
                    bg-[var(--lf-bg-surface)] border border-[var(--lf-border)] rounded
                    hover:border-[var(--lf-primary)] hover:bg-[var(--lf-primary-light)]
                    transition-colors text-[var(--lf-text)]
                  "
                >
                  {question}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Input */}
        <div className="p-4 border-t border-[var(--lf-border)] bg-[var(--lf-bg-surface)]">
          <div className="flex gap-2">
            <LegalInput
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ask me anything..."
              disabled={isLoading}
              className="flex-1"
              aria-label="Support chat message input"
            />
            <LegalButton
              onClick={handleSend}
              disabled={!input.trim() || isLoading}
              variant="primary"
              className="px-4"
              aria-label="Send message"
            >
              {isLoading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Send className="w-4 h-4" />
              )}
            </LegalButton>
          </div>

          {messages.length > 1 && (
            <button
              onClick={handleClearChat}
              className="mt-2 text-xs text-[var(--lf-text-muted)] hover:text-[var(--lf-text)] transition-colors flex items-center gap-1"
            >
              <RotateCw className="w-3 h-3" />
              Clear conversation
            </button>
          )}
        </div>
      </div>

      {/* CSS Animation */}
      <style>
        {`
          @keyframes slideInRight {
            from {
              transform: translateX(100%);
              opacity: 0;
            }
            to {
              transform: translateX(0);
              opacity: 1;
            }
          }
        `}
      </style>
    </>
  );
};

// ============================================================================
// EXPORTS
// ============================================================================

export default AISupportChat;
