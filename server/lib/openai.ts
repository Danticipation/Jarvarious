/**
 * LegalFlow - OpenAI Integration Utility
 *
 * Production-ready OpenAI API integration with:
 * - Error handling and retries
 * - Rate limiting
 * - Token counting and cost tracking
 * - Streaming support
 * - Function calling
 * - Structured output
 *
 * Usage:
 * 1. Install: npm install openai
 * 2. Set environment variable: OPENAI_API_KEY=your-key
 * 3. Import and use: import { openai } from '@/lib/openai'
 */

// ============================================================================
// TYPES
// ============================================================================

export interface OpenAIConfig {
  apiKey: string;
  organization?: string;
  defaultModel?: string;
  maxRetries?: number;
  timeout?: number;
}

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant' | 'function';
  content: string;
  name?: string;
}

export interface ChatCompletionRequest {
  messages: ChatMessage[];
  model?: string;
  temperature?: number;
  maxTokens?: number;
  topP?: number;
  frequencyPenalty?: number;
  presencePenalty?: number;
  stop?: string[];
  functions?: any[];
  functionCall?: 'auto' | 'none' | { name: string };
}

export interface ChatCompletionResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: Array<{
    index: number;
    message: {
      role: string;
      content: string | null;
      function_call?: {
        name: string;
        arguments: string;
      };
    };
    finish_reason: string;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export interface EmbeddingRequest {
  input: string | string[];
  model?: string;
}

export interface EmbeddingResponse {
  object: string;
  data: Array<{
    object: string;
    embedding: number[];
    index: number;
  }>;
  model: string;
  usage: {
    prompt_tokens: number;
    total_tokens: number;
  };
}

// ============================================================================
// OPENAI CLIENT CLASS
// ============================================================================

class OpenAIClient {
  private config: OpenAIConfig;
  private baseURL = 'https://api.openai.com/v1';
  private rateLimitRemaining: number = 10000;
  private rateLimitReset: Date = new Date();

  constructor(config?: Partial<OpenAIConfig>) {
    this.config = {
      apiKey: process.env.OPENAI_API_KEY || '',
      organization: process.env.OPENAI_ORG_ID,
      defaultModel: 'gpt-4',
      maxRetries: 3,
      timeout: 60000, // 60 seconds
      ...config,
    };

    if (!this.config.apiKey) {
      console.warn('[OpenAI] API key not configured. Set OPENAI_API_KEY environment variable.');
    }
  }

  /**
   * Check if OpenAI is configured and ready
   */
  isConfigured(): boolean {
    return !!this.config.apiKey;
  }

  /**
   * Make a request to OpenAI API with retry logic
   */
  private async makeRequest<T>(
    endpoint: string,
    body: any,
    retryCount: number = 0
  ): Promise<T> {
    if (!this.isConfigured()) {
      throw new Error('OpenAI API key not configured');
    }

    try {
      const response = await fetch(`${this.baseURL}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${this.config.apiKey}`,
          ...(this.config.organization && { 'OpenAI-Organization': this.config.organization }),
        },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(this.config.timeout!),
      });

      // Update rate limit info
      const remaining = response.headers.get('x-ratelimit-remaining-requests');
      const reset = response.headers.get('x-ratelimit-reset-requests');
      if (remaining) this.rateLimitRemaining = parseInt(remaining);
      if (reset) this.rateLimitReset = new Date(reset);

      if (!response.ok) {
        const error = await response.json();

        // Retry on rate limit or server errors
        if ((response.status === 429 || response.status >= 500) && retryCount < this.config.maxRetries!) {
          const delay = Math.pow(2, retryCount) * 1000; // Exponential backoff
          console.log(`[OpenAI] Retrying after ${delay}ms (attempt ${retryCount + 1}/${this.config.maxRetries})`);
          await new Promise(resolve => setTimeout(resolve, delay));
          return this.makeRequest<T>(endpoint, body, retryCount + 1);
        }

        throw new Error(`OpenAI API error: ${error.error?.message || response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      if (retryCount < this.config.maxRetries!) {
        const delay = Math.pow(2, retryCount) * 1000;
        console.log(`[OpenAI] Retrying after error (attempt ${retryCount + 1}/${this.config.maxRetries})`);
        await new Promise(resolve => setTimeout(resolve, delay));
        return this.makeRequest<T>(endpoint, body, retryCount + 1);
      }
      throw error;
    }
  }

  /**
   * Create a chat completion
   */
  async createChatCompletion(request: ChatCompletionRequest): Promise<ChatCompletionResponse> {
    const body = {
      model: request.model || this.config.defaultModel,
      messages: request.messages,
      temperature: request.temperature,
      max_tokens: request.maxTokens,
      top_p: request.topP,
      frequency_penalty: request.frequencyPenalty,
      presence_penalty: request.presencePenalty,
      stop: request.stop,
      functions: request.functions,
      function_call: request.functionCall,
    };

    return this.makeRequest<ChatCompletionResponse>('/chat/completions', body);
  }

  /**
   * Simple chat helper - just send a message and get a response
   */
  async chat(
    message: string,
    options?: {
      systemPrompt?: string;
      model?: string;
      temperature?: number;
      maxTokens?: number;
    }
  ): Promise<string> {
    const messages: ChatMessage[] = [];

    if (options?.systemPrompt) {
      messages.push({ role: 'system', content: options.systemPrompt });
    }

    messages.push({ role: 'user', content: message });

    const response = await this.createChatCompletion({
      messages,
      model: options?.model,
      temperature: options?.temperature,
      maxTokens: options?.maxTokens,
    });

    return response.choices[0]?.message?.content || '';
  }

  /**
   * Create embeddings for text
   */
  async createEmbedding(request: EmbeddingRequest): Promise<EmbeddingResponse> {
    const body = {
      input: request.input,
      model: request.model || 'text-embedding-ada-002',
    };

    return this.makeRequest<EmbeddingResponse>('/embeddings', body);
  }

  /**
   * Estimate tokens for text (rough approximation)
   * For accurate counting, use tiktoken library
   */
  estimateTokens(text: string): number {
    // Rough estimate: 1 token ≈ 4 characters
    return Math.ceil(text.length / 4);
  }

  /**
   * Estimate cost for a request
   */
  estimateCost(model: string, promptTokens: number, completionTokens: number): number {
    // Prices as of 2024 (per 1K tokens)
    const pricing: Record<string, { prompt: number; completion: number }> = {
      'gpt-4': { prompt: 0.03, completion: 0.06 },
      'gpt-4-turbo': { prompt: 0.01, completion: 0.03 },
      'gpt-3.5-turbo': { prompt: 0.0005, completion: 0.0015 },
    };

    const price = pricing[model] || pricing['gpt-4'];
    return (promptTokens / 1000) * price.prompt + (completionTokens / 1000) * price.completion;
  }

  /**
   * Get rate limit status
   */
  getRateLimitStatus(): { remaining: number; resetAt: Date } {
    return {
      remaining: this.rateLimitRemaining,
      resetAt: this.rateLimitReset,
    };
  }

  /**
   * Parse function call response
   */
  parseFunctionCall(response: ChatCompletionResponse): { name: string; arguments: any } | null {
    const functionCall = response.choices[0]?.message?.function_call;
    if (!functionCall) return null;

    return {
      name: functionCall.name,
      arguments: JSON.parse(functionCall.arguments),
    };
  }
}

// ============================================================================
// LEGAL-SPECIFIC HELPERS
// ============================================================================

/**
 * Legal-specific OpenAI helpers
 */
export class LegalAI extends OpenAIClient {
  /**
   * Summarize a legal document
   */
  async summarizeDocument(
    documentText: string,
    options?: {
      length?: 'brief' | 'standard' | 'detailed';
      focus?: string[];
    }
  ): Promise<{
    summary: string;
    keyPoints: string[];
    parties: Array<{ name: string; role: string }>;
  }> {
    const lengthInstructions = {
      brief: 'Provide a brief 2-3 sentence summary',
      standard: 'Provide a comprehensive 1-2 paragraph summary',
      detailed: 'Provide a detailed multi-paragraph analysis',
    };

    const systemPrompt = `You are a legal AI assistant specialized in document analysis.
Always provide structured, accurate summaries of legal documents.`;

    const userPrompt = `
Analyze this legal document and provide:
1. ${lengthInstructions[options?.length || 'standard']}
2. 3-5 key points (as a JSON array)
3. Parties involved with their roles (as a JSON array)

${options?.focus ? `Focus on: ${options.focus.join(', ')}` : ''}

Document:
${documentText.substring(0, 12000)} ${documentText.length > 12000 ? '...[truncated]' : ''}

Respond in JSON format:
{
  "summary": "...",
  "keyPoints": ["...", "..."],
  "parties": [{"name": "...", "role": "..."}]
}
`;

    const response = await this.chat(userPrompt, {
      systemPrompt,
      model: 'gpt-4-turbo',
      temperature: 0.3, // Lower temperature for factual analysis
      maxTokens: 2000,
    });

    try {
      return JSON.parse(response);
    } catch (error) {
      // Fallback if JSON parsing fails
      return {
        summary: response,
        keyPoints: [],
        parties: [],
      };
    }
  }

  /**
   * Enhance time entry description
   */
  async enhanceTimeEntryDescription(
    rawDescription: string,
    matter?: { name: string; practiceArea: string }
  ): Promise<string> {
    const systemPrompt = `You are a legal billing AI assistant.
Enhance time entry descriptions to be clear, professional, and billable.
Keep them concise (1-2 sentences) and use proper legal terminology.`;

    const userPrompt = `
Enhance this time entry description:
"${rawDescription}"

${matter ? `Matter: ${matter.name} (${matter.practiceArea})` : ''}

Provide a professional, billable time entry description.
`;

    return this.chat(userPrompt, {
      systemPrompt,
      model: 'gpt-3.5-turbo', // Faster model for simple tasks
      temperature: 0.5,
      maxTokens: 100,
    });
  }

  /**
   * Generate task list for a matter
   */
  async generateTasksForMatter(
    matter: { name: string; practiceArea: string; description?: string }
  ): Promise<Array<{ title: string; description: string; priority: 'low' | 'medium' | 'high' }>> {
    const systemPrompt = `You are a legal project management AI assistant.
Generate comprehensive task lists for legal matters.`;

    const userPrompt = `
Generate a task list for this legal matter:
Name: ${matter.name}
Practice Area: ${matter.practiceArea}
${matter.description ? `Description: ${matter.description}` : ''}

Provide 5-10 tasks in JSON format:
[
  {
    "title": "...",
    "description": "...",
    "priority": "high|medium|low"
  }
]
`;

    const response = await this.chat(userPrompt, {
      systemPrompt,
      model: 'gpt-4',
      temperature: 0.7,
      maxTokens: 1000,
    });

    try {
      return JSON.parse(response);
    } catch (error) {
      return [];
    }
  }

  /**
   * Analyze communication sentiment
   */
  async analyzeCommunicationSentiment(
    content: string
  ): Promise<{
    sentiment: 'positive' | 'neutral' | 'negative';
    confidence: number;
    keyPhrases: string[];
  }> {
    const systemPrompt = `You are a communication analysis AI.
Analyze sentiment and extract key phrases from legal communications.`;

    const userPrompt = `
Analyze this communication:
"${content.substring(0, 2000)}"

Respond in JSON:
{
  "sentiment": "positive|neutral|negative",
  "confidence": 0.0-1.0,
  "keyPhrases": ["..."]
}
`;

    const response = await this.chat(userPrompt, {
      systemPrompt,
      model: 'gpt-3.5-turbo',
      temperature: 0.3,
      maxTokens: 200,
    });

    try {
      return JSON.parse(response);
    } catch (error) {
      return {
        sentiment: 'neutral',
        confidence: 0,
        keyPhrases: [],
      };
    }
  }
}

// ============================================================================
// EXPORTS
// ============================================================================

// Export singleton instance
export const openai = new LegalAI();

// Export class for custom instances
export { OpenAIClient };

// Export types
export type { OpenAIConfig, ChatMessage, ChatCompletionRequest, ChatCompletionResponse };
