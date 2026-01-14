/**
 * Command Center Integration Service for TradeFlo
 *
 * This service bridges TradeFlo with existing Command Center features:
 * - Lead Management (scraping, scoring, routing, nurturing)
 * - Voice POAi (inbound/outbound calling, AI receptionist)
 * - Email & SMS Campaigns (automated communications)
 * - KPI Reporting & Analytics (unified dashboards)
 *
 * Strategy: REUSE Command Center's proven features instead of rebuilding
 */

import { db } from '../../db/index.js';
import {
  // TradeFlo tables
  leads as tradeFloLeads,
  customers as tradeFloCustomers,
  jobs as tradeFloJobs,
  estimates as tradeFloEstimates,
  communications as tradefloCommRecord,
  // Command Center tables (assuming they exist in schema)
} from '../../db/schema/tradeflo.js';
import { eq, and, desc } from 'drizzle-orm';

// ============================================================================
// TYPES & INTERFACES
// ============================================================================

interface TradeFloLead {
  id: string;
  companyId: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  source: string;
  sourceDetails?: string;
  tradeType?: string;
  jobType?: string;
  description?: string;
  urgency?: 'low' | 'normal' | 'high' | 'emergency';
  estimatedValue?: number;
  addressLine1?: string;
  city?: string;
  state?: string;
  zipCode?: string;
}

interface CommandCenterLead {
  id: string;
  source: string;
  contactInfo: {
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
  };
  metadata: Record<string, any>;
  score?: number;
  status?: string;
  createdAt: Date;
}

interface LeadScore {
  score: number; // 0-100
  breakdown: {
    urgency: number;
    value: number;
    location: number;
    customerType: number;
  };
  recommendation: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
}

interface InboundCall {
  callSid: string;
  from: string;
  to: string;
  companyId: string;
  timestamp: Date;
}

interface CallOutcome {
  callSid: string;
  handled: boolean;
  intent?: string;
  jobCreated?: boolean;
  jobId?: string;
  customerCreated?: boolean;
  customerId?: string;
  transcript?: string;
  duration?: number;
  outcome: 'job_booked' | 'estimate_scheduled' | 'info_provided' | 'escalated' | 'voicemail' | 'abandoned';
}

interface OutboundCallParams {
  companyId: string;
  customerId: string;
  purpose: 'reminder' | 'follow_up' | 'confirmation' | 'win_back' | 'review_request';
  scheduledTime?: Date;
  metadata?: Record<string, any>;
}

interface Call {
  id: string;
  sid?: string;
  status: 'initiated' | 'ringing' | 'in_progress' | 'completed' | 'failed';
  startedAt?: Date;
  endedAt?: Date;
  duration?: number;
}

interface CallAnalysis {
  callId: string;
  transcript: string;
  sentiment: 'positive' | 'neutral' | 'negative';
  sentimentScore: number;
  keyTopics: string[];
  actionItems: Array<{
    type: string;
    description: string;
    priority: string;
  }>;
  coachingInsights?: Array<{
    type: string;
    message: string;
    suggestedAction: string;
  }>;
}

interface CommunicationParams {
  companyId: string;
  customerId: string;
  type: 'email' | 'sms';
  template?: string;
  subject?: string;
  body: string;
  variables?: Record<string, string>;
  attachments?: string[];
}

interface SequenceParams {
  companyId: string;
  customerId: string;
  sequenceType: 'estimate_follow_up' | 'job_confirmation' | 'post_job' | 'win_back' | 'nurture';
  trigger: string;
  metadata?: Record<string, any>;
}

interface Sequence {
  id: string;
  status: 'active' | 'paused' | 'completed';
  steps: Array<{
    day: number;
    action: string;
    status: string;
  }>;
}

interface TradeFloMetrics {
  date: Date;
  jobsCompleted: number;
  revenue: number;
  newCustomers: number;
  estimatesSent: number;
  estimatesApproved: number;
  conversionRate: number;
  averageTicket: number;
  technicianUtilization: number;
  customerSatisfaction: number;
}

interface DashboardData {
  tradeflo: {
    jobs: {
      today: number;
      thisWeek: number;
      thisMonth: number;
    };
    revenue: {
      today: number;
      thisWeek: number;
      thisMonth: number;
    };
    technicians: {
      active: number;
      utilization: number;
    };
  };
  commandCenter: {
    leads: {
      today: number;
      thisWeek: number;
      score: number;
    };
    calls: {
      total: number;
      aiHandled: number;
      handledPercentage: number;
    };
    campaigns: {
      active: number;
      performance: any;
    };
  };
  unified: {
    conversionRate: number;
    customerLifetimeValue: number;
    revenuePerLead: number;
  };
}

interface AIInsight {
  type: 'opportunity' | 'warning' | 'recommendation' | 'trend';
  title: string;
  description: string;
  impact: 'low' | 'medium' | 'high';
  suggestedAction?: string;
  data?: any;
}

interface WorkflowDefinition {
  id: string;
  name: string;
  trigger: {
    type: 'event' | 'schedule' | 'manual';
    event?: string;
    schedule?: string;
  };
  conditions?: Array<{
    field: string;
    operator: string;
    value: any;
  }>;
  actions: Array<{
    type: string;
    params: Record<string, any>;
  }>;
}

// ============================================================================
// COMMAND CENTER INTEGRATION SERVICE
// ============================================================================

class CommandCenterIntegrationService {

  // ══════════════════════════════════════════════════════════════════════
  // LEAD MANAGEMENT INTEGRATION
  // ══════════════════════════════════════════════════════════════════════

  /**
   * Push TradeFlo lead to Command Center lead engine
   * Command Center will score, route, and start nurture sequence
   */
  async pushLeadToCommandCenter(lead: TradeFloLead): Promise<CommandCenterLead> {
    try {
      // TODO: Integrate with Command Center lead API
      // POST /api/command-center/leads
      //
      // Command Center will:
      // 1. Score the lead using AI (urgency + value + location + customer type)
      // 2. Route to appropriate sales agent based on rules
      // 3. Start automated follow-up sequence
      // 4. Track in unified dashboard

      // For now, return mock response
      const ccLead: CommandCenterLead = {
        id: `cc_lead_${Date.now()}`,
        source: lead.source,
        contactInfo: {
          firstName: lead.firstName,
          lastName: lead.lastName,
          email: lead.email,
          phone: lead.phone,
        },
        metadata: {
          tradeType: lead.tradeType,
          jobType: lead.jobType,
          description: lead.description,
          estimatedValue: lead.estimatedValue,
        },
        score: 85, // Will be calculated by Command Center
        status: 'new',
        createdAt: new Date(),
      };

      console.log('TradeFlo lead pushed to Command Center:', ccLead.id);
      return ccLead;

    } catch (error) {
      console.error('Error pushing lead to Command Center:', error);
      throw new Error('Failed to sync lead with Command Center');
    }
  }

  /**
   * Get Command Center AI lead score for TradeFlo lead
   */
  async getLeadScore(leadId: string): Promise<LeadScore> {
    try {
      // TODO: Call Command Center lead scoring API
      // GET /api/command-center/leads/:id/score
      //
      // Command Center AI analyzes:
      // - Urgency (emergency = high score)
      // - Estimated job value (higher = higher score)
      // - Location (in service area = higher score)
      // - Customer type (repeat customer = higher score)

      // Mock response
      const score: LeadScore = {
        score: 88,
        breakdown: {
          urgency: 90,  // High urgency
          value: 85,    // $5000+ job
          location: 90, // In prime service area
          customerType: 85, // New but high-value zip code
        },
        recommendation: 'High-priority lead. Respond within 15 minutes for best conversion.',
        priority: 'high'
      };

      return score;

    } catch (error) {
      console.error('Error getting lead score from Command Center:', error);
      throw new Error('Failed to get lead score');
    }
  }

  /**
   * Sync lead status bidirectionally between TradeFlo and Command Center
   */
  async syncLeadStatus(leadId: string, status: string, direction: 'to_cc' | 'from_cc' = 'to_cc'): Promise<void> {
    try {
      if (direction === 'to_cc') {
        // TradeFlo → Command Center
        // TODO: PATCH /api/command-center/leads/:id
        console.log(`Syncing TradeFlo lead ${leadId} status to Command Center: ${status}`);
      } else {
        // Command Center → TradeFlo
        // Update TradeFlo lead status from Command Center webhook
        await db
          .update(tradeFloLeads)
          .set({ status: status as any, updatedAt: new Date() })
          .where(eq(tradeFloLeads.id, leadId));
        console.log(`Updated TradeFlo lead ${leadId} from Command Center: ${status}`);
      }
    } catch (error) {
      console.error('Error syncing lead status:', error);
      throw new Error('Failed to sync lead status');
    }
  }

  // ══════════════════════════════════════════════════════════════════════
  // VOICE POAi INTEGRATION
  // ══════════════════════════════════════════════════════════════════════

  /**
   * Route inbound call to Command Center's Voice POAi
   * POAi will handle call, extract info, and create TradeFlo job
   */
  async routeCallToVoicePOAi(call: InboundCall): Promise<CallOutcome> {
    try {
      // TODO: Integrate with Command Center Voice POAi
      // POST /api/command-center/voice/handle-call
      //
      // Voice POAi workflow:
      // 1. Answer call within 2 seconds
      // 2. Greet customer with company name
      // 3. Ask "What service do you need today?"
      // 4. Classify intent (schedule_job, get_quote, emergency, info, complaint)
      // 5. Extract customer info (name, phone, address)
      // 6. Extract job details (job type, urgency, description)
      // 7. Check technician availability
      // 8. Offer appointment times
      // 9. Confirm booking
      // 10. Create TradeFlo job record
      // 11. Send confirmation SMS/email
      // 12. Return outcome to TradeFlo

      // Mock outcome
      const outcome: CallOutcome = {
        callSid: call.callSid,
        handled: true,
        intent: 'schedule_job',
        jobCreated: true,
        jobId: `job_${Date.now()}`,
        customerCreated: true,
        customerId: `cust_${Date.now()}`,
        transcript: '...',
        duration: 180, // seconds
        outcome: 'job_booked'
      };

      console.log('Call routed to Voice POAi, outcome:', outcome.outcome);
      return outcome;

    } catch (error) {
      console.error('Error routing call to Voice POAi:', error);
      throw new Error('Failed to route call to Voice POAi');
    }
  }

  /**
   * Initiate outbound call via Command Center's calling engine
   */
  async initiateOutboundCall(params: OutboundCallParams): Promise<Call> {
    try {
      // TODO: Integrate with Command Center outbound calling
      // POST /api/command-center/voice/outbound-call
      //
      // Use cases:
      // - Appointment reminders (1 day before)
      // - Follow-up calls (after estimate sent)
      // - Confirmation calls (before job)
      // - Win-back calls (inactive customers)
      // - Review requests (after job complete)

      const call: Call = {
        id: `call_${Date.now()}`,
        sid: `CA${Math.random().toString(36).substring(2, 15)}`,
        status: 'initiated',
        startedAt: new Date(),
      };

      console.log('Outbound call initiated:', call.id, 'Purpose:', params.purpose);
      return call;

    } catch (error) {
      console.error('Error initiating outbound call:', error);
      throw new Error('Failed to initiate outbound call');
    }
  }

  /**
   * Get call transcript and AI analysis from Command Center
   */
  async getCallAnalysis(callId: string): Promise<CallAnalysis> {
    try {
      // TODO: Integrate with Command Center call analytics
      // GET /api/command-center/voice/calls/:id/analysis
      //
      // Command Center provides:
      // - Full transcript (Whisper/Deepgram)
      // - Sentiment analysis (positive/neutral/negative)
      // - Key topics extracted
      // - Action items identified
      // - Coaching insights for improvement

      const analysis: CallAnalysis = {
        callId,
        transcript: '...',
        sentiment: 'positive',
        sentimentScore: 0.82,
        keyTopics: ['hvac repair', 'ac not cooling', 'same-day service'],
        actionItems: [
          {
            type: 'schedule_job',
            description: 'Schedule AC repair for tomorrow 2pm',
            priority: 'high'
          }
        ],
        coachingInsights: [
          {
            type: 'upsell_opportunity',
            message: 'Customer mentioned AC is 10 years old',
            suggestedAction: 'Recommend maintenance plan to prevent future issues'
          }
        ]
      };

      return analysis;

    } catch (error) {
      console.error('Error getting call analysis:', error);
      throw new Error('Failed to get call analysis');
    }
  }

  // ══════════════════════════════════════════════════════════════════════
  // EMAIL & SMS CAMPAIGNS
  // ══════════════════════════════════════════════════════════════════════

  /**
   * Send customer communication via Command Center
   */
  async sendCommunication(params: CommunicationParams): Promise<void> {
    try {
      // TODO: Integrate with Command Center communications API
      // POST /api/command-center/communications/send
      //
      // Command Center handles:
      // - Template processing (variable substitution)
      // - Sending via SendGrid (email) or Twilio (SMS)
      // - Tracking opens/clicks
      // - Logging to communications history
      // - Retry logic for failures

      console.log(`Sending ${params.type} to customer ${params.customerId}`);

    } catch (error) {
      console.error('Error sending communication:', error);
      throw new Error('Failed to send communication');
    }
  }

  /**
   * Create automated follow-up sequence via Command Center
   */
  async createFollowUpSequence(params: SequenceParams): Promise<Sequence> {
    try {
      // TODO: Integrate with Command Center automation engine
      // POST /api/command-center/automations/sequences
      //
      // Example sequences:
      //
      // ESTIMATE FOLLOW-UP:
      // Day 0: Estimate sent
      // Day 3: "Have you had a chance to review?"
      // Day 7: "Limited time 10% discount"
      // Day 14: "Last chance - expires tomorrow"
      //
      // JOB CONFIRMATION:
      // Day -1: "Your appointment is tomorrow at 2pm"
      // Hour -2: "Technician is on the way!"
      //
      // POST-JOB:
      // Hour +1: "How did we do? Leave a review"
      // Day +7: "Need anything else?"
      // Day +90: "Time for maintenance?"

      const sequence: Sequence = {
        id: `seq_${Date.now()}`,
        status: 'active',
        steps: []
      };

      console.log(`Created ${params.sequenceType} sequence for customer ${params.customerId}`);
      return sequence;

    } catch (error) {
      console.error('Error creating follow-up sequence:', error);
      throw new Error('Failed to create follow-up sequence');
    }
  }

  /**
   * Trigger review request campaign via Command Center
   */
  async triggerReviewRequest(jobId: string): Promise<void> {
    try {
      // TODO: Integrate with Command Center review request automation
      // POST /api/command-center/reviews/request
      //
      // Command Center sends:
      // - Email with review links (Google, Yelp, Facebook)
      // - SMS with quick star rating
      // - Reminder after 3 days if no response
      // - Thank you message if review received

      console.log(`Review request triggered for job ${jobId}`);

    } catch (error) {
      console.error('Error triggering review request:', error);
      throw new Error('Failed to trigger review request');
    }
  }

  // ══════════════════════════════════════════════════════════════════════
  // KPI & ANALYTICS INTEGRATION
  // ══════════════════════════════════════════════════════════════════════

  /**
   * Push TradeFlo metrics to Command Center KPI system
   */
  async pushMetricsToKPISystem(metrics: TradeFloMetrics): Promise<void> {
    try {
      // TODO: Integrate with Command Center KPI API
      // POST /api/command-center/kpis/tradeflo
      //
      // Command Center KPI system will:
      // - Display in unified dashboard
      // - Calculate trends (day over day, week over week)
      // - Generate alerts (revenue drop, low conversion, etc.)
      // - Include in forecasting models

      console.log('Metrics pushed to Command Center KPI system:', metrics.date);

    } catch (error) {
      console.error('Error pushing metrics to KPI system:', error);
      throw new Error('Failed to push metrics to KPI system');
    }
  }

  /**
   * Get unified dashboard data (TradeFlo + Command Center)
   */
  async getUnifiedDashboard(companyId: string): Promise<DashboardData> {
    try {
      // TODO: Integrate with Command Center dashboard API
      // GET /api/command-center/dashboard/unified?company_id=...
      //
      // Returns combined metrics from:
      // - TradeFlo (jobs, revenue, technicians)
      // - Command Center (leads, calls, campaigns)
      // - Calculated (conversion rates, LTV, revenue per lead)

      const dashboard: DashboardData = {
        tradeflo: {
          jobs: {
            today: 8,
            thisWeek: 42,
            thisMonth: 165
          },
          revenue: {
            today: 12450,
            thisWeek: 58230,
            thisMonth: 245600
          },
          technicians: {
            active: 6,
            utilization: 82 // percentage
          }
        },
        commandCenter: {
          leads: {
            today: 15,
            thisWeek: 89,
            score: 78 // average score
          },
          calls: {
            total: 23,
            aiHandled: 17,
            handledPercentage: 74
          },
          campaigns: {
            active: 5,
            performance: {}
          }
        },
        unified: {
          conversionRate: 32, // leads to jobs percentage
          customerLifetimeValue: 3250,
          revenuePerLead: 850
        }
      };

      return dashboard;

    } catch (error) {
      console.error('Error getting unified dashboard:', error);
      throw new Error('Failed to get unified dashboard');
    }
  }

  /**
   * Get AI-powered business insights from Command Center
   */
  async getBusinessInsights(companyId: string): Promise<AIInsight[]> {
    try {
      // TODO: Integrate with Command Center AI insights API
      // GET /api/command-center/insights?company_id=...
      //
      // Command Center AI analyzes:
      // - TradeFlo job patterns (peak times, popular services)
      // - Lead conversion trends (what converts best)
      // - Revenue forecasting (predict next month)
      // - Optimization opportunities (improve efficiency)

      const insights: AIInsight[] = [
        {
          type: 'opportunity',
          title: 'High demand for HVAC maintenance',
          description: 'HVAC maintenance requests up 45% this month. Consider promotional campaign.',
          impact: 'high',
          suggestedAction: 'Launch "Spring AC Tune-Up" email campaign with $50 discount'
        },
        {
          type: 'warning',
          title: 'Lead response time increasing',
          description: 'Average lead response time: 38 minutes (target: <15 minutes)',
          impact: 'medium',
          suggestedAction: 'Enable AI auto-scheduling to respond instantly'
        },
        {
          type: 'trend',
          title: 'Revenue forecast positive',
          description: 'Based on current trends, projected revenue next month: $285,000 (+16%)',
          impact: 'high',
          data: { projected: 285000, current: 245600, growth: 0.16 }
        }
      ];

      return insights;

    } catch (error) {
      console.error('Error getting business insights:', error);
      throw new Error('Failed to get business insights');
    }
  }

  // ══════════════════════════════════════════════════════════════════════
  // AUTOMATION WORKFLOWS
  // ══════════════════════════════════════════════════════════════════════

  /**
   * Register TradeFlo webhook with Command Center automation
   */
  async registerWebhook(event: string, webhookUrl: string, companyId: string): Promise<void> {
    try {
      // TODO: Register webhook with Command Center
      // POST /api/command-center/webhooks
      //
      // Command Center can trigger TradeFlo actions when:
      // - Lead scored → Create estimate
      // - Call completed → Create job
      // - Email clicked → Flag customer as interested
      // - Payment received → Send thank you + review request

      console.log(`Registered webhook for ${event}: ${webhookUrl}`);

    } catch (error) {
      console.error('Error registering webhook:', error);
      throw new Error('Failed to register webhook');
    }
  }

  /**
   * Execute cross-platform automation workflow
   */
  async executeAutomation(workflow: WorkflowDefinition, companyId: string): Promise<void> {
    try {
      // TODO: Integrate with Command Center automation engine
      // POST /api/command-center/automations/execute
      //
      // Example workflows:
      //
      // "When TradeFlo job completed"
      // → Command Center sends invoice email
      // → Command Center requests review
      // → Command Center adds to nurture campaign
      //
      // "When Command Center lead scored high"
      // → TradeFlo creates estimate
      // → TradeFlo assigns to sales rep
      // → Command Center starts follow-up sequence

      console.log(`Executing automation workflow: ${workflow.name}`);

    } catch (error) {
      console.error('Error executing automation:', error);
      throw new Error('Failed to execute automation');
    }
  }
}

// ============================================================================
// SINGLETON EXPORT
// ============================================================================

export const commandCenterIntegration = new CommandCenterIntegrationService();
export default commandCenterIntegration;
