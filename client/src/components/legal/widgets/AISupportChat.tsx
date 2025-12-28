/**
 * LegalFlow - AI Support Chat Widget
 * Context-aware in-app support that resolves issues without human intervention
 */

import React, { useState, useRef, useEffect } from 'react';
import { X, Send, MessageSquare, Sparkles, HelpCircle, AlertCircle, FileText, ExternalLink } from 'lucide-react';
import { LegalButton } from '../ui/LegalButton';
import { LegalInput } from '../ui/LegalInput';
import { useLocation } from 'react-router-dom';

export interface AIMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  citations?: {
    title: string;
    url: string;
  }[];
  suggestedActions?: {
    label: string;
    action: () => void;
  }[];
}

export interface AISupportChatProps {
  isOpen: boolean;
  onClose: () => void;
}

// Mock AI provider - replace with real API later
class MockAIProvider {
  async sendMessage(message: string, context: any): Promise<AIMessage> {
    // Simulate AI response delay
    await new Promise(resolve => setTimeout(resolve, 1000));

    // Generate contextual response based on current page
    const pageName = context.currentPage.split('/').pop() || 'dashboard';

    let response = '';
    const citations: any[] = [];
    const suggestedActions: any[] = [];

    if (message.toLowerCase().includes('how') || message.toLowerCase().includes('create')) {
      response = `I can help you with ${pageName}. To create a new ${pageName.slice(0, -1)}, click the "Create New" button at the top of the page. Fill in the required fields and click Save.`;
      citations.push({
        title: `${pageName.charAt(0).toUpperCase() + pageName.slice(1)} User Guide`,
        url: '/docs/' + pageName,
      });
    } else if (message.toLowerCase().includes('error') || message.toLowerCase().includes('problem')) {
      response = `I see you're experiencing an issue. First, try refreshing the page. If the problem persists, check your internet connection. The most common issues are related to network connectivity or browser cache.`;
      suggestedActions.push({
        label: 'Clear Browser Cache',
        action: () => console.log('Clear cache action'),
      });
    } else {
      response = `I'm here to help with LegalFlow! I can assist with:\n\n• Navigating the ${pageName} screen\n• Creating and managing records\n• Troubleshooting errors\n• Finding specific features\n\nWhat would you like to know?`;
    }

    return {
      id: `msg-${Date.now()}`,
      role: 'assistant',
      content: response,
      timestamp: new Date(),
      citations: citations.length > 0 ? citations : undefined,
      suggestedActions: suggestedActions.length > 0 ? suggestedActions : undefined,
    };
  }
}

const aiProvider = new MockAIProvider();

export const AISupportChat: React.FC<AISupportChatProps> = ({ isOpen, onClose }) => {
  const location = useLocation();
  const [messages, setMessages] = useState<AIMessage[]>([
    {
      id: 'welcome',
      role: 'system',
      content: 'Welcome to LegalFlow AI Support! I can help you navigate the platform, troubleshoot issues, and answer questions. How can I assist you today?',
      timestamp: new Date(),
    },
  ]);
  const [inputValue, setInputValue] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  // Quick action buttons
  const quickActions = [
    {
      icon: <HelpCircle className="w-4 h-4" />,
      label: 'Explain this screen',
      message: `Explain what I can do on the ${location.pathname} screen.`,
    },
    {
      icon: <Sparkles className="w-4 h-4" />,
      label: 'Help me complete a task',
      message: 'I need help completing a task. What can you help with?',
    },
    {
      icon: <AlertCircle className="w-4 h-4" />,
      label: 'Troubleshoot an error',
      message: "I'm experiencing an error. How can I fix it?",
    },
    {
      icon: <FileText className="w-4 h-4" />,
      label: 'Search docs',
      message: 'I need to find documentation. What are you looking for?',
    },
  ];

  const handleSendMessage = async () => {
    if (!inputValue.trim() || isLoading) return;

    const userMessage: AIMessage = {
      id: `msg-${Date.now()}`,
      role: 'user',
      content: inputValue,
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    setIsLoading(true);

    try {
      // Get context for AI
      const context = {
        currentPage: location.pathname,
        userMessage: inputValue,
      };

      // Get AI response
      const aiResponse = await aiProvider.sendMessage(inputValue, context);
      setMessages(prev => [...prev, aiResponse]);
    } catch (error) {
      const errorMessage: AIMessage = {
        id: `error-${Date.now()}`,
        role: 'assistant',
        content: 'Sorry, I encountered an error. Please try again or contact support if the issue persists.',
        timestamp: new Date(),
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickAction = (message: string) => {
    setInputValue(message);
    handleSendMessage();
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop (mobile only) */}
      <div
        className="fixed inset-0 bg-black/50 lg:hidden"
        style={{ zIndex: 'var(--legal-z-modal-backdrop)' }}
        onClick={onClose}
      />

      {/* Chat Panel */}
      <div
        className="fixed right-0 top-0 h-full w-full sm:w-96 lg:w-[480px] bg-[var(--legal-surface-elevated)] border-l border-[var(--legal-border)] shadow-xl flex flex-col"
        style={{ zIndex: 'var(--legal-z-modal)' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-[var(--legal-border)]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-[var(--legal-primary)] to-[var(--legal-accent)] flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-white" strokeWidth={2} />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-[var(--legal-text-primary)]">AI Support</h2>
              <p className="text-xs text-[var(--legal-text-secondary)]">Always here to help</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-[var(--legal-text-secondary)] hover:text-[var(--legal-text-primary)] hover:bg-[var(--legal-surface-hover)] rounded-lg transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Quick Actions */}
        <div className="p-4 border-b border-[var(--legal-border)] bg-[var(--legal-bg-secondary)]">
          <p className="text-xs font-medium text-[var(--legal-text-secondary)] mb-2">Quick Actions</p>
          <div className="grid grid-cols-2 gap-2">
            {quickActions.map((action, i) => (
              <button
                key={i}
                onClick={() => handleQuickAction(action.message)}
                className="flex items-center gap-2 p-2 text-left text-xs bg-[var(--legal-surface-elevated)] hover:bg-[var(--legal-surface-hover)] border border-[var(--legal-border)] rounded-lg transition-colors"
              >
                {action.icon}
                <span className="text-[var(--legal-text-primary)] font-medium">{action.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.map((message) => (
            <div
              key={message.id}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[80%] rounded-lg p-3 ${
                  message.role === 'user'
                    ? 'bg-[var(--legal-primary)] text-white'
                    : message.role === 'system'
                    ? 'bg-[var(--legal-accent)]/10 border border-[var(--legal-accent)]/30 text-[var(--legal-text-primary)]'
                    : 'bg-[var(--legal-surface-raised)] text-[var(--legal-text-primary)]'
                }`}
              >
                <p className="text-sm whitespace-pre-wrap">{message.content}</p>

                {/* Citations */}
                {message.citations && message.citations.length > 0 && (
                  <div className="mt-3 pt-3 border-t border-[var(--legal-border)] space-y-1">
                    {message.citations.map((citation, i) => (
                      <a
                        key={i}
                        href={citation.url}
                        className="flex items-center gap-1 text-xs text-[var(--legal-primary)] hover:text-[var(--legal-primary-hover)] transition-colors"
                      >
                        <ExternalLink className="w-3 h-3" />
                        {citation.title}
                      </a>
                    ))}
                  </div>
                )}

                {/* Suggested Actions */}
                {message.suggestedActions && message.suggestedActions.length > 0 && (
                  <div className="mt-3 space-y-2">
                    {message.suggestedActions.map((action, i) => (
                      <button
                        key={i}
                        onClick={action.action}
                        className="w-full text-left text-xs px-3 py-2 bg-[var(--legal-primary)]/10 hover:bg-[var(--legal-primary)]/20 rounded border border-[var(--legal-primary)]/30 text-[var(--legal-primary)] font-medium transition-colors"
                      >
                        {action.label}
                      </button>
                    ))}
                  </div>
                )}

                <p className="text-xs text-[var(--legal-text-muted)] mt-2">
                  {message.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </p>
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-[var(--legal-surface-raised)] rounded-lg p-3">
                <div className="flex gap-1">
                  <div className="w-2 h-2 bg-[var(--legal-text-muted)] rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                  <div className="w-2 h-2 bg-[var(--legal-text-muted)] rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                  <div className="w-2 h-2 bg-[var(--legal-text-muted)] rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                </div>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Input */}
        <div className="p-4 border-t border-[var(--legal-border)]">
          <div className="flex gap-2">
            <input
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && handleSendMessage()}
              placeholder="Ask a question..."
              className="flex-1 px-4 py-2 bg-[var(--legal-surface-input)] border border-[var(--legal-border)] rounded-lg text-sm text-[var(--legal-text-primary)] placeholder-[var(--legal-text-muted)] focus:outline-none focus:ring-2 focus:ring-[var(--legal-primary)] transition-all"
              disabled={isLoading}
            />
            <LegalButton
              variant="premium"
              size="sm"
              onClick={handleSendMessage}
              disabled={!inputValue.trim() || isLoading}
              leftIcon={<Send className="w-4 h-4" />}
            >
              Send
            </LegalButton>
          </div>
          <p className="text-xs text-[var(--legal-text-muted)] mt-2">
            AI Support is powered by mock responses. Real AI integration coming soon.
          </p>
        </div>
      </div>
    </>
  );
};
