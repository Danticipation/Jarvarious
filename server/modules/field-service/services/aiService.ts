// Field Service Module - AI Service
// Handles AI-powered features: job recommendations, dispatch optimization, estimate generation

import type { AIJobRecommendation, AIDispatchSuggestion, Technician, Job, ServiceResponse } from '../types';

// Note: OpenAI integration would go here. For now, providing structured AI-like responses
// TODO: Install openai package and implement actual AI calls when API key is available

// ============================================================================
// AI SERVICE CLASS
// ============================================================================

class AIService {
  private openaiAvailable: boolean = false;

  constructor() {
    this.openaiAvailable = Boolean(process.env.OPENAI_API_KEY);
    if (!this.openaiAvailable) {
      console.warn('⚠️  OPENAI_API_KEY not set. AI features will use rule-based fallbacks.');
    }
  }

  /**
   * Get AI-powered job recommendations
   */
  async getJobRecommendations(input: {
    jobType: string;
    trade: string;
    customerReportedIssue?: string;
    equipmentInfo?: any;
  }): Promise<
    ServiceResponse<{
      recommendations: AIJobRecommendation[];
      upsellSuggestions: string[];
      estimatedComplexity: 'low' | 'medium' | 'high';
      estimatedTimeMinutes: number;
    }>
  > {
    try {
      // If OpenAI is available, use it for enhanced recommendations
      if (this.openaiAvailable) {
        return await this.getAIJobRecommendations(input);
      }

      // Fallback: Rule-based recommendations
      return this.getRuleBasedJobRecommendations(input);
    } catch (error: any) {
      console.error('Error getting job recommendations:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Rule-based job recommendations (fallback when OpenAI not available)
   */
  private getRuleBasedJobRecommendations(input: {
    jobType: string;
    trade: string;
    customerReportedIssue?: string;
    equipmentInfo?: any;
  }): ServiceResponse<{
    recommendations: AIJobRecommendation[];
    upsellSuggestions: string[];
    estimatedComplexity: 'low' | 'medium' | 'high';
    estimatedTimeMinutes: number;
  }> {
    const recommendations: AIJobRecommendation[] = [];
    const upsellSuggestions: string[] = [];
    let estimatedComplexity: 'low' | 'medium' | 'high' = 'medium';
    let estimatedTimeMinutes = 60;

    // Diagnosis recommendations based on trade and issue
    if (input.trade === 'hvac') {
      recommendations.push({
        type: 'diagnosis',
        content: 'Check air filter, refrigerant levels, and thermostat calibration',
        priority: 1,
      });

      recommendations.push({
        type: 'parts',
        content: 'Recommended parts: Air filter, refrigerant (if needed), capacitor (common failure)',
        priority: 2,
      });

      recommendations.push({
        type: 'safety',
        content: 'Verify electrical connections and check for gas leaks if applicable',
        priority: 1,
      });

      upsellSuggestions.push('Service agreement for annual maintenance');
      upsellSuggestions.push('Air quality improvement system');
      upsellSuggestions.push('Smart thermostat upgrade');

      if (input.jobType === 'installation') {
        estimatedComplexity = 'high';
        estimatedTimeMinutes = 240;
      } else if (input.jobType === 'repair') {
        estimatedComplexity = 'medium';
        estimatedTimeMinutes = 90;
      }
    } else if (input.trade === 'plumbing') {
      recommendations.push({
        type: 'diagnosis',
        content: 'Check for leaks, water pressure, and drain flow',
        priority: 1,
      });

      recommendations.push({
        type: 'parts',
        content: 'Common parts: Washers, O-rings, pipe fittings, supply lines',
        priority: 2,
      });

      recommendations.push({
        type: 'safety',
        content: 'Turn off water supply before starting work',
        priority: 1,
      });

      upsellSuggestions.push('Water heater inspection');
      upsellSuggestions.push('Whole-house water filtration');
      upsellSuggestions.push('Tankless water heater upgrade');

      estimatedTimeMinutes = 75;
    } else if (input.trade === 'electrical') {
      recommendations.push({
        type: 'diagnosis',
        content: 'Check circuit breaker, wiring connections, and voltage levels',
        priority: 1,
      });

      recommendations.push({
        type: 'parts',
        content: 'Common parts: Outlets, switches, circuit breakers, wire nuts',
        priority: 2,
      });

      recommendations.push({
        type: 'safety',
        content: 'CRITICAL: Turn off power at breaker before working. Use voltage tester.',
        priority: 1,
      });

      upsellSuggestions.push('Whole-house surge protection');
      upsellSuggestions.push('Panel upgrade for increased capacity');
      upsellSuggestions.push('EV charger installation');

      estimatedComplexity = 'high';
      estimatedTimeMinutes = 90;
    }

    // Adjust based on equipment age if provided
    if (input.equipmentInfo?.['Age Years']) {
      const age = input.equipmentInfo['Age Years'];
      if (age > 15) {
        recommendations.push({
          type: 'upsell',
          content: `Equipment is ${age} years old. Consider replacement for improved efficiency and reliability.`,
          priority: 2,
        });
        upsellSuggestions.push('Equipment replacement quote');
      }
    }

    return {
      success: true,
      data: {
        recommendations,
        upsellSuggestions,
        estimatedComplexity,
        estimatedTimeMinutes,
      },
    };
  }

  /**
   * OpenAI-powered job recommendations
   */
  private async getAIJobRecommendations(input: {
    jobType: string;
    trade: string;
    customerReportedIssue?: string;
    equipmentInfo?: any;
  }): Promise<
    ServiceResponse<{
      recommendations: AIJobRecommendation[];
      upsellSuggestions: string[];
      estimatedComplexity: 'low' | 'medium' | 'high';
      estimatedTimeMinutes: number;
    }>
  > {
    try {
      // TODO: Implement OpenAI API call when package is installed
      // const OpenAI = require('openai');
      // const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

      // For now, return rule-based recommendations
      return this.getRuleBasedJobRecommendations(input);

      /* Example OpenAI implementation:
      const prompt = `
Job Type: ${input.jobType}
Trade: ${input.trade}
Customer Issue: ${input.customerReportedIssue || 'Not specified'}
Equipment: ${input.equipmentInfo ? JSON.stringify(input.equipmentInfo) : 'None'}

Provide:
1. Likely diagnosis/root causes
2. Recommended parts to bring
3. Safety considerations
4. Potential upsell opportunities
5. Estimated complexity (low/medium/high)
6. Estimated time in minutes

Respond in JSON format.
      `;

      const response = await openai.chat.completions.create({
        model: 'gpt-4-turbo-preview',
        messages: [
          {
            role: 'system',
            content: 'You are an expert HVAC/Plumbing/Electrical technician advisor.',
          },
          { role: 'user', content: prompt },
        ],
        temperature: 0.3,
        response_format: { type: 'json_object' },
      });

      const result = JSON.parse(response.choices[0]?.message?.content || '{}');
      return { success: true, data: result };
      */
    } catch (error: any) {
      console.error('Error with OpenAI API:', error);
      // Fallback to rule-based
      return this.getRuleBasedJobRecommendations(input);
    }
  }

  /**
   * Score technicians for optimal job assignment
   */
  async scoreTechniciansForJob(job: Job, technicians: Technician[]): Promise<AIDispatchSuggestion[]> {
    const suggestions: AIDispatchSuggestion[] = [];

    for (const tech of technicians) {
      let score = 0;
      const reasons: string[] = [];

      // Trade match (0-30 points)
      const trades = tech['Trades'] || [];
      if (trades.includes(job['Trade'])) {
        score += 30;
        reasons.push(`Certified in ${job['Trade']}`);
      }

      // Skill level (0-20 points)
      const skillPoints: Record<string, number> = {
        master: 20,
        senior: 15,
        journeyman: 10,
        apprentice: 5,
      };
      const skillScore = skillPoints[tech['Skill Level']] || 0;
      score += skillScore;
      if (tech['Skill Level'] === 'master' || tech['Skill Level'] === 'senior') {
        reasons.push(`${tech['Skill Level'].charAt(0).toUpperCase() + tech['Skill Level'].slice(1)} level`);
      }

      // Availability (0-25 points)
      if (tech['Status'] === 'available') {
        score += 25;
        reasons.push('Currently available');
      } else if (tech['Status'] === 'on_job') {
        score += 10;
        reasons.push('On another job');
      } else if (tech['Status'] === 'en_route') {
        score += 15;
        reasons.push('En route to job');
      }

      // Rating (0-15 points)
      const rating = tech['Avg Rating'] || 0;
      score += Math.round((rating / 5) * 15);
      if (rating >= 4.5) {
        reasons.push(`Excellent rating (${rating.toFixed(1)}⭐)`);
      } else if (rating >= 4.0) {
        reasons.push(`Good rating (${rating.toFixed(1)}⭐)`);
      }

      // Low callback rate (0-10 points)
      const callbackRate = tech['Callback Rate Percent'] || 0;
      if (callbackRate < 5) {
        score += 10;
        reasons.push('Low callback rate');
      } else if (callbackRate < 10) {
        score += 5;
      }

      // Priority jobs for experienced techs
      if (job['Priority'] === 'emergency' || job['Priority'] === 'high') {
        if (tech['Skill Level'] === 'master' || tech['Skill Level'] === 'senior') {
          score += 5;
          reasons.push('Experienced tech for priority job');
        }
      }

      suggestions.push({
        technicianId: tech.id,
        technicianName: `${tech['First Name']} ${tech['Last Name']}`,
        score,
        reasons,
        // TODO: Add distance/travel time when GPS service is fully implemented
      });
    }

    // Sort by score (highest first)
    suggestions.sort((a, b) => b.score - a.score);

    return suggestions;
  }

  /**
   * Generate estimate with AI
   */
  async generateEstimate(input: {
    customerIssue: string;
    trade: string;
    equipmentInfo?: any;
    customerBudget?: number;
  }): Promise<
    ServiceResponse<{
      estimatedCost: number;
      breakdown: Array<{ item: string; quantity: number; unitPrice: number }>;
      notes: string;
    }>
  > {
    try {
      // Rule-based estimate generation
      const breakdown: Array<{ item: string; quantity: number; unitPrice: number }> = [];
      let estimatedCost = 0;

      if (input.trade === 'hvac') {
        breakdown.push({ item: 'Diagnostic Fee', quantity: 1, unitPrice: 89 });
        breakdown.push({ item: 'Labor (1 hour)', quantity: 1, unitPrice: 125 });
        breakdown.push({ item: 'Parts & Materials', quantity: 1, unitPrice: 150 });
        estimatedCost = breakdown.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
      } else if (input.trade === 'plumbing') {
        breakdown.push({ item: 'Service Call', quantity: 1, unitPrice: 79 });
        breakdown.push({ item: 'Labor', quantity: 1, unitPrice: 110 });
        breakdown.push({ item: 'Parts', quantity: 1, unitPrice: 75 });
        estimatedCost = breakdown.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
      } else if (input.trade === 'electrical') {
        breakdown.push({ item: 'Diagnostic Fee', quantity: 1, unitPrice: 99 });
        breakdown.push({ item: 'Labor', quantity: 1, unitPrice: 135 });
        breakdown.push({ item: 'Materials', quantity: 1, unitPrice: 100 });
        estimatedCost = breakdown.reduce((sum, item) => sum + item.quantity * item.unitPrice, 0);
      }

      const notes = `Estimate based on typical ${input.trade} service call. Actual cost may vary based on findings during service.`;

      return {
        success: true,
        data: {
          estimatedCost,
          breakdown,
          notes,
        },
      };
    } catch (error: any) {
      console.error('Error generating estimate:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Generate personalized customer message
   */
  async generateCustomerMessage(
    messageType: 'booking_confirmation' | 'en_route' | 'completed' | 'review_request',
    context: {
      customerName: string;
      technicianName?: string;
      jobDate?: string;
      jobTime?: string;
      estimatedArrival?: string;
    }
  ): Promise<ServiceResponse<string>> {
    try {
      let message = '';

      switch (messageType) {
        case 'booking_confirmation':
          message = `Hi ${context.customerName}! Your service appointment is confirmed for ${context.jobDate} at ${context.jobTime}. Your technician ${context.technicianName} will arrive during your scheduled window. We'll send you updates as we get closer. Reply STOP to opt out.`;
          break;

        case 'en_route':
          message = `${context.customerName}, your technician ${context.technicianName} is on the way! Estimated arrival: ${context.estimatedArrival}. You can track their location in real-time via your customer portal.`;
          break;

        case 'completed':
          message = `Thank you ${context.customerName}! Your service is complete. ${context.technicianName} has finished the work and left detailed notes in your account. If you have any questions, please call us anytime.`;
          break;

        case 'review_request':
          message = `Hi ${context.customerName}! We hope you're satisfied with the service ${context.technicianName} provided. Would you mind sharing your experience? Your feedback helps us improve. [Review Link]`;
          break;

        default:
          message = `Hi ${context.customerName}, this is a message from your service provider.`;
      }

      return { success: true, data: message };
    } catch (error: any) {
      console.error('Error generating customer message:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Analyze call transcript and extract job information
   */
  async analyzeCallTranscript(transcript: string): Promise<
    ServiceResponse<{
      customerIssue: string;
      urgency: 'emergency' | 'high' | 'medium' | 'low';
      suggestedTrade: string;
      equipment?: string;
      preferredDate?: string;
      customerSentiment: 'positive' | 'neutral' | 'negative';
    }>
  > {
    try {
      // Simple keyword-based analysis (can be enhanced with OpenAI)
      const lowerTranscript = transcript.toLowerCase();

      let suggestedTrade = 'general';
      if (
        lowerTranscript.includes('hvac') ||
        lowerTranscript.includes('air condition') ||
        lowerTranscript.includes('furnace') ||
        lowerTranscript.includes('heat')
      ) {
        suggestedTrade = 'hvac';
      } else if (
        lowerTranscript.includes('plumb') ||
        lowerTranscript.includes('leak') ||
        lowerTranscript.includes('water') ||
        lowerTranscript.includes('drain')
      ) {
        suggestedTrade = 'plumbing';
      } else if (
        lowerTranscript.includes('electric') ||
        lowerTranscript.includes('outlet') ||
        lowerTranscript.includes('breaker') ||
        lowerTranscript.includes('wiring')
      ) {
        suggestedTrade = 'electrical';
      }

      let urgency: 'emergency' | 'high' | 'medium' | 'low' = 'medium';
      if (
        lowerTranscript.includes('emergency') ||
        lowerTranscript.includes('urgent') ||
        lowerTranscript.includes('asap') ||
        lowerTranscript.includes('flooding')
      ) {
        urgency = 'emergency';
      } else if (lowerTranscript.includes('soon') || lowerTranscript.includes('today')) {
        urgency = 'high';
      }

      let customerSentiment: 'positive' | 'neutral' | 'negative' = 'neutral';
      if (
        lowerTranscript.includes('thank') ||
        lowerTranscript.includes('great') ||
        lowerTranscript.includes('appreciate')
      ) {
        customerSentiment = 'positive';
      } else if (
        lowerTranscript.includes('angry') ||
        lowerTranscript.includes('frustrated') ||
        lowerTranscript.includes('upset')
      ) {
        customerSentiment = 'negative';
      }

      return {
        success: true,
        data: {
          customerIssue: transcript.substring(0, 500), // First 500 chars as summary
          urgency,
          suggestedTrade,
          customerSentiment,
        },
      };
    } catch (error: any) {
      console.error('Error analyzing call transcript:', error);
      return { success: false, error: error.message };
    }
  }
}

// ============================================================================
// SINGLETON EXPORT
// ============================================================================

export const aiService = new AIService();
export default aiService;
