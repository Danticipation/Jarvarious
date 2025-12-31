// ============================================================================
// AI Chat Service - Integrates AI provider with support infrastructure
// ============================================================================

import { AIProvider, createAIProvider, AIMessage } from './aiProvider';
import { SupportAirtableAdapter, createSupportAirtableAdapter } from './supportAirtableAdapter';

// ============================================================================
// AI Chat Service
// ============================================================================

export class AIChatService {
  private aiProvider: AIProvider;
  private airtableAdapter: SupportAirtableAdapter;

  constructor() {
    this.aiProvider = createAIProvider();
    this.airtableAdapter = createSupportAirtableAdapter();
  }

  /**
   * Process chat message and generate AI response with KB citations
   */
  async processChat(messages: any[], context?: any) {
    try {
      // Convert to AI message format
      const conversationHistory: AIMessage[] = messages.map((msg) => ({
        role: msg.role as 'user' | 'assistant',
        content: msg.content,
      }));

      // Search KB for relevant articles based on last user message
      const lastUserMessage = messages.slice().reverse().find((m) => m.role === 'user');
      const kbArticles = lastUserMessage
        ? await this.airtableAdapter.searchArticles(this.extractSearchQuery(lastUserMessage.content))
        : [];

      // Build messages with system prompt and context
      const aiMessages = AIProvider.createSupportMessages(conversationHistory, context);

      // Add KB context if articles found
      if (kbArticles.length > 0) {
        aiMessages[0].content += `\n\nRelevant knowledge base articles:\n${this.formatKBContext(kbArticles)}`;
      }

      // Get AI response
      const aiResponse = await this.aiProvider.chat(aiMessages);

      // Extract actions from response
      const { cleanContent, actions } = AIProvider.extractActions(aiResponse.content);

      // Determine if escalation should be suggested
      const suggestEscalation = this.shouldSuggestEscalation(conversationHistory);

      // Format citations
      const citations = kbArticles.slice(0, 3).map((article) => ({
        id: article.id || article.slug,
        title: article.title,
        excerpt: article.excerpt || article.body.substring(0, 200) + '...',
        slug: article.slug,
        relevance: this.calculateRelevance(article, lastUserMessage?.content || ''),
      }));

      return {
        success: true,
        data: {
          assistantMessage: { content: cleanContent },
          citations,
          actions,
          suggestEscalation,
        },
      };
    } catch (error: any) {
      console.error('AI chat error:', error);
      return {
        success: false,
        error: error.message || 'Failed to process chat',
      };
    }
  }

  /**
   * Create support ticket from chat escalation
   */
  async createTicketFromChat(data: any) {
    try {
      const ticket = await this.airtableAdapter.createTicket({
        status: 'open',
        priority: this.determinePriority(data.title, data.summary),
        userId: data.userId,
        orgId: data.orgId,
        title: data.title,
        summary: data.summary,
        reproductionSteps: data.reproductionSteps,
        expectedBehavior: data.expectedBehavior,
        actualBehavior: data.actualBehavior,
        route: data.route,
        errorCode: data.errorCode,
        transcript: data.transcript ? JSON.stringify(data.transcript) : undefined,
        context: data.context ? JSON.stringify(data.context) : undefined,
        createdAt: new Date().toISOString(),
      });

      return {
        success: true,
        data: {
          ticket,
          ticketId: ticket.id || '',
        },
      };
    } catch (error: any) {
      console.error('Ticket creation error:', error);
      return {
        success: false,
        error: error.message || 'Failed to create ticket',
      };
    }
  }

  /**
   * Search knowledge base
   */
  async searchKB(query: string, limit = 10) {
    try {
      const articles = await this.airtableAdapter.searchArticles(query);

      return {
        success: true,
        data: {
          articles: articles.slice(0, limit),
          total: articles.length,
        },
      };
    } catch (error: any) {
      console.error('KB search error:', error);
      return {
        success: false,
        error: error.message || 'Failed to search knowledge base',
      };
    }
  }

  // ============================================================================
  // Helper Methods
  // ============================================================================

  private extractSearchQuery(text: string): string {
    // Remove common question words and extract key terms
    const stopWords = ['how', 'do', 'i', 'the', 'a', 'an', 'to', 'can', 'what', 'where'];
    const words = text.toLowerCase().split(/\s+/)
      .filter(word => word.length > 3 && !stopWords.includes(word))
      .slice(0, 3);

    return words.join(' ') || text;
  }

  private formatKBContext(articles: any[]): string {
    return articles
      .slice(0, 3)
      .map((article, index) => {
        return `${index + 1}. ${article.title}\n   ${article.excerpt || article.body.substring(0, 150)}...`;
      })
      .join('\n\n');
  }

  private calculateRelevance(article: any, query: string): number {
    const queryLower = query.toLowerCase();
    const titleLower = article.title.toLowerCase();
    let score = 0;

    if (titleLower.includes(queryLower)) score += 0.6;
    if (article.body.toLowerCase().includes(queryLower)) score += 0.4;

    return Math.min(score, 1.0);
  }

  private shouldSuggestEscalation(conversation: AIMessage[]): boolean {
    // Suggest escalation if conversation is long or contains critical keywords
    const criticalKeywords = ['bug', 'broken', 'crash', 'error', 'data loss', 'billing'];
    const lastMessages = conversation.slice(-3).map((m) => m.content.toLowerCase()).join(' ');

    return conversation.length > 6 || criticalKeywords.some((k) => lastMessages.includes(k));
  }

  private determinePriority(title: string, summary: string): 'low' | 'medium' | 'high' | 'critical' {
    const content = `${title} ${summary}`.toLowerCase();
    const criticalKeywords = ['crash', 'data loss', 'cannot access', 'payment failed'];
    const highKeywords = ['broken', 'error', 'bug', 'not working'];

    if (criticalKeywords.some((k) => content.includes(k))) return 'critical';
    if (highKeywords.some((k) => content.includes(k))) return 'high';

    return 'medium';
  }
}

// ============================================================================
// Factory
// ============================================================================

export function createAIChatService(): AIChatService {
  return new AIChatService();
}

export default AIChatService;
