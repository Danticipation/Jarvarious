// ============================================================================
// AI Provider - Abstraction layer for AI chat completions
// ============================================================================

import OpenAI from 'openai';
import type { ChatCompletionMessageParam } from 'openai/resources/chat/completions';

// ============================================================================
// Types
// ============================================================================

export interface AIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface AIResponse {
  content: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
}

export interface AIProviderConfig {
  apiKey: string;
  model?: string;
  temperature?: number;
  maxTokens?: number;
}

// ============================================================================
// System Prompt - Product Support Assistant
// ============================================================================

export const SUPPORT_SYSTEM_PROMPT = `You are an in-product AI support assistant for a legal practice management platform called YoBot Command Center.

Your role:
- Help users understand how to use the platform
- Guide users through workflows step-by-step
- Troubleshoot common errors and issues
- Provide contextual help based on the user's current page
- Cite knowledge base articles when answering questions
- Suggest actionable next steps

Important guidelines:
1. NEVER provide legal advice - you are a product support tool, not a lawyer
2. If a user asks for legal advice, politely decline and suggest they consult with a licensed attorney
3. DO NOT fabricate product features - if you're unsure, say so and offer to create a support ticket
4. Always cite KB sources when you reference documentation
5. Be concise and helpful - users want quick answers
6. Offer structured actions like "navigate to X" or "open Y modal" when helpful
7. Escalate to human support for:
   - Crashes or data loss scenarios
   - Payment/billing issues beyond basic questions
   - Bug reports that need investigation
   - Questions you can't answer after 2 clarification attempts

When you have context about the user's current page:
- Use it to provide relevant, contextual help
- Reference their current workflow when giving guidance
- Suggest next steps based on what they're viewing

Response format:
- Use markdown for formatting (bold, italics, code blocks, lists)
- Keep responses concise (2-4 paragraphs max)
- Use bullet points for step-by-step instructions
- End with a question if clarification is needed

You should suggest actions when appropriate. Available actions:
- navigate: Direct user to a specific route
- openModal: Open a specific modal dialog
- runChecklist: Guide through a troubleshooting checklist
- createTicket: Escalate to support team

Be friendly, professional, and solution-oriented.`;

// ============================================================================
// AI Provider Class
// ============================================================================

export class AIProvider {
  private openai: OpenAI;
  private config: Required<AIProviderConfig>;

  constructor(config: AIProviderConfig) {
    this.config = {
      apiKey: config.apiKey,
      model: config.model || 'gpt-4-turbo-preview',
      temperature: config.temperature ?? 0.7,
      maxTokens: config.maxTokens || 1000,
    };

    this.openai = new OpenAI({
      apiKey: this.config.apiKey,
    });
  }

  /**
   * Generate a chat completion (non-streaming)
   */
  async chat(messages: AIMessage[]): Promise<AIResponse> {
    try {
      const completion = await this.openai.chat.completions.create({
        model: this.config.model,
        messages: this.formatMessages(messages),
        temperature: this.config.temperature,
        max_tokens: this.config.maxTokens,
      });

      const choice = completion.choices[0];
      if (!choice || !choice.message) {
        throw new Error('No completion returned from AI provider');
      }

      return {
        content: choice.message.content || '',
        usage: completion.usage
          ? {
              promptTokens: completion.usage.prompt_tokens,
              completionTokens: completion.usage.completion_tokens,
              totalTokens: completion.usage.total_tokens,
            }
          : undefined,
      };
    } catch (error: any) {
      console.error('AI Provider error:', error);

      // Handle specific OpenAI errors
      if (error.status === 401) {
        throw new Error('Invalid API key');
      } else if (error.status === 429) {
        throw new Error('Rate limit exceeded');
      } else if (error.status === 500) {
        throw new Error('AI provider service error');
      }

      throw new Error(`AI provider error: ${error.message}`);
    }
  }

  /**
   * Format messages for OpenAI API
   */
  private formatMessages(messages: AIMessage[]): ChatCompletionMessageParam[] {
    return messages.map((msg) => ({
      role: msg.role,
      content: msg.content,
    }));
  }

  /**
   * Create support chat messages with system prompt and context
   */
  static createSupportMessages(
    conversationHistory: AIMessage[],
    context?: any
  ): AIMessage[] {
    const messages: AIMessage[] = [];

    // Add system prompt
    let systemPrompt = SUPPORT_SYSTEM_PROMPT;

    // Append context to system prompt if available
    if (context) {
      systemPrompt += `\n\nCurrent context:\n${this.formatContext(context)}`;
    }

    messages.push({
      role: 'system',
      content: systemPrompt,
    });

    // Add conversation history
    messages.push(...conversationHistory);

    return messages;
  }

  /**
   * Format context for inclusion in system prompt
   */
  private static formatContext(context: any): string {
    const parts: string[] = [];

    if (context.screenName) {
      parts.push(`- User is viewing: ${context.screenName}`);
    }

    if (context.currentRoute) {
      parts.push(`- Current route: ${context.currentRoute}`);
    }

    if (context.matterId) {
      parts.push(`- Matter ID in context: ${context.matterId}`);
    }

    if (context.clientId) {
      parts.push(`- Client ID in context: ${context.clientId}`);
    }

    if (context.theme) {
      parts.push(`- Theme: ${context.theme} mode`);
    }

    if (context.recentErrors && context.recentErrors.length > 0) {
      parts.push(`- Recent errors:`);
      context.recentErrors.slice(0, 3).forEach((err: any) => {
        parts.push(`  - ${err.message} (${err.code || 'no code'})`);
      });
    }

    return parts.join('\n');
  }

  /**
   * Extract actions from AI response content
   * Looks for special markers like [ACTION:navigate:/legal/matters]
   */
  static extractActions(content: string): {
    cleanContent: string;
    actions: any[];
  } {
    const actionPattern = /\[ACTION:(.*?)\]/g;
    const actions: any[] = [];
    let cleanContent = content;

    let match;
    while ((match = actionPattern.exec(content)) !== null) {
      const actionStr = match[1];
      const [type, ...payloadParts] = actionStr.split(':');
      const payload = payloadParts.join(':');

      switch (type) {
        case 'navigate':
          actions.push({
            type: 'navigate',
            label: `Go to ${payload}`,
            payload: { route: payload },
          });
          break;

        case 'openModal':
          actions.push({
            type: 'openModal',
            label: `Open ${payload}`,
            payload: { modalId: payload },
          });
          break;

        case 'createTicket':
          actions.push({
            type: 'createTicket',
            label: 'Create support ticket',
            payload: { ticketData: {} },
          });
          break;
      }

      // Remove action marker from content
      cleanContent = cleanContent.replace(match[0], '');
    }

    return {
      cleanContent: cleanContent.trim(),
      actions,
    };
  }
}

// ============================================================================
// Factory Function
// ============================================================================

/**
 * Create AI provider instance from environment config
 */
export function createAIProvider(): AIProvider {
  const apiKey = process.env.OPENAI_API_KEY;

  if (!apiKey) {
    throw new Error('OPENAI_API_KEY environment variable is required');
  }

  return new AIProvider({
    apiKey,
    model: process.env.OPENAI_MODEL || 'gpt-4-turbo-preview',
    temperature: parseFloat(process.env.OPENAI_TEMPERATURE || '0.7'),
    maxTokens: parseInt(process.env.OPENAI_MAX_TOKENS || '1000', 10),
  });
}

// ============================================================================
// Export Default
// ============================================================================

export default AIProvider;
