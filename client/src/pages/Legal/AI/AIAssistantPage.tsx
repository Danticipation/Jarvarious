/**
 * LegalFlow - AI Assistant Central Hub
 * Unified interface for all AI-powered legal features
 *
 * Features:
 * - Document summarization and analysis
 * - Contract review and risk assessment
 * - Legal research and case law search
 * - Citation verification
 * - Strategy generation
 * - Outcome prediction
 * - Deposition/trial prep assistance
 * - Conversational AI assistant
 */

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Sparkles,
  FileText,
  Scale,
  BookOpen,
  TrendingUp,
  MessageSquare,
  Upload,
  Download,
  Check,
  X,
  AlertCircle,
  Search,
  Loader,
  Send,
  Mic,
  Copy,
  ThumbsUp,
  ThumbsDown,
  BarChart3,
  Target,
  Briefcase,
  GraduationCap,
  FileCheck,
  Brain,
} from 'lucide-react';
import { LegalButton } from '@/components/legal/ui/LegalButton';
import { LegalInput } from '@/components/legal/ui/LegalInput';
import { LegalSelect } from '@/components/legal/ui/LegalSelect';
import { LegalCard } from '@/components/legal/ui/LegalCard';
import { LegalBadge } from '@/components/legal/ui/LegalBadge';
import { LegalModal } from '@/components/legal/ui/LegalModal';
import { LegalSkeleton } from '@/components/legal/ui/LegalSkeleton';
import { LegalEmptyState } from '@/components/legal/ui/LegalEmptyState';
import { LegalErrorState } from '@/components/legal/ui/LegalErrorState';
import { LegalTextarea } from '@/components/legal/ui/LegalTextarea';
import { LegalTabs } from '@/components/legal/ui/LegalTabs';
import { LegalMetricsCard } from '@/components/legal/widgets/LegalMetricsCard';
import { toast } from '@/components/legal/ui/LegalToast';
import { apiClient } from '@/services/apiClient';
import { formatDate, formatDateTime } from '@/lib/legalTheme';
import { useSimpleVoiceRecognition } from '@/hooks/legal/useVoiceRecognition';

// ============================================================================
// TYPES
// ============================================================================

type AIFeature =
  | 'document-summary'
  | 'contract-review'
  | 'legal-research'
  | 'citation-check'
  | 'strategy-gen'
  | 'outcome-predict'
  | 'chat';

interface AITask {
  id: string;
  type: AIFeature;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  input: any;
  output?: any;
  error?: string;
  createdAt: string;
  completedAt?: string;
}

interface DocumentSummaryRequest {
  documentId?: string;
  text?: string;
  summaryLength?: 'short' | 'medium' | 'detailed';
}

interface DocumentSummaryResponse {
  summary: string;
  keyPoints: string[];
  parties: string[];
  dates: string[];
  amounts: string[];
}

interface ContractReviewRequest {
  documentId?: string;
  text?: string;
}

interface ContractReviewResponse {
  riskScore: number;
  risks: Array<{
    severity: 'low' | 'medium' | 'high' | 'critical';
    category: string;
    description: string;
    suggestion: string;
  }>;
  unusualClauses: string[];
  missingClauses: string[];
  recommendations: string[];
}

interface LegalResearchRequest {
  query: string;
  jurisdiction?: string;
  practiceArea?: string;
  maxResults?: number;
}

interface LegalResearchResponse {
  cases: Array<{
    citation: string;
    title: string;
    court: string;
    date: string;
    relevanceScore: number;
    summary: string;
    keyHoldings: string[];
  }>;
  statutes: Array<{
    citation: string;
    title: string;
    text: string;
  }>;
  secondarySources: Array<{
    title: string;
    author: string;
    summary: string;
  }>;
}

interface CitationCheckRequest {
  citations: string[];
}

interface CitationCheckResponse {
  results: Array<{
    citation: string;
    valid: boolean;
    status: 'good law' | 'distinguished' | 'overruled' | 'questioned';
    notes: string;
  }>;
}

interface StrategyRequest {
  matterId: string;
  objective: string;
}

interface StrategyResponse {
  strategies: Array<{
    title: string;
    description: string;
    pros: string[];
    cons: string[];
    estimatedCost: string;
    timeline: string;
    successProbability: number;
  }>;
  recommendations: string;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  liked?: boolean;
  disliked?: boolean;
}

interface AIStats {
  totalTasks: number;
  completedTasks: number;
  averageProcessingTime: number;
  accuracyScore: number;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const AI_FEATURES = [
  {
    id: 'document-summary' as AIFeature,
    title: 'Document Summarization',
    description: 'Generate concise summaries of legal documents',
    icon: FileText,
    color: 'primary',
  },
  {
    id: 'contract-review' as AIFeature,
    title: 'Contract Review',
    description: 'Identify risks and unusual clauses in contracts',
    icon: FileCheck,
    color: 'warning',
  },
  {
    id: 'legal-research' as AIFeature,
    title: 'Legal Research',
    description: 'Search case law, statutes, and secondary sources',
    icon: BookOpen,
    color: 'success',
  },
  {
    id: 'citation-check' as AIFeature,
    title: 'Citation Verification',
    description: 'Verify legal citations and check if law is still good',
    icon: Check,
    color: 'premium',
  },
  {
    id: 'strategy-gen' as AIFeature,
    title: 'Strategy Generation',
    description: 'Generate case strategies with pros/cons analysis',
    icon: Target,
    color: 'accent',
  },
  {
    id: 'outcome-predict' as AIFeature,
    title: 'Outcome Prediction',
    description: 'Predict case outcomes based on similar cases',
    icon: TrendingUp,
    color: 'danger',
  },
  {
    id: 'chat' as AIFeature,
    title: 'AI Assistant',
    description: 'Chat with AI for legal questions and drafting',
    icon: MessageSquare,
    color: 'default',
  },
];

// ============================================================================
// COMPONENT
// ============================================================================

export const AIAssistantPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const chatEndRef = useRef<HTMLDivElement>(null);

  // State
  const [activeFeature, setActiveFeature] = useState<AIFeature>('chat');
  const [tasks, setTasks] = useState<AITask[]>([]);
  const [stats, setStats] = useState<AIStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Chat state
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState('');
  const [chatLoading, setChatLoading] = useState(false);

  // Voice recognition for chat
  const voiceChat = useSimpleVoiceRecognition();

  // Document Summary state
  const [summaryText, setSummaryText] = useState('');
  const [summaryLength, setSummaryLength] = useState<'short' | 'medium' | 'detailed'>('medium');
  const [summaryResult, setSummaryResult] = useState<DocumentSummaryResponse | null>(null);

  // Contract Review state
  const [contractText, setContractText] = useState('');
  const [reviewResult, setReviewResult] = useState<ContractReviewResponse | null>(null);

  // Legal Research state
  const [researchQuery, setResearchQuery] = useState('');
  const [researchJurisdiction, setResearchJurisdiction] = useState('');
  const [researchResults, setResearchResults] = useState<LegalResearchResponse | null>(null);

  // Citation Check state
  const [citationsToCheck, setCitationsToCheck] = useState('');
  const [citationResults, setCitationCheckResponse] = useState<CitationCheckResponse | null>(null);

  // Strategy Generation state
  const [strategyMatterId, setStrategyMatterId] = useState('');
  const [strategyObjective, setStrategyObjective] = useState('');
  const [strategyResult, setStrategyResponse] = useState<StrategyResponse | null>(null);

  // ============================================================================
  // API FUNCTIONS
  // ============================================================================

  const fetchStats = useCallback(async () => {
    try {
      const response = await apiClient.get<AIStats>('/api/legal/ai/stats', {
        cache: { enabled: true, ttl: 60000 },
      });

      if (response.success && response.data) {
        setStats(response.data);
      }
    } catch (err: any) {
      console.error('Error fetching AI stats:', err);
    }
  }, []);

  const summarizeDocument = async () => {
    if (!summaryText.trim()) {
      toast.error('Please enter text to summarize');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const response = await apiClient.post<DocumentSummaryResponse>('/api/legal/ai/summarize', {
        text: summaryText,
        summaryLength,
      });

      if (response.success && response.data) {
        setSummaryResult(response.data);
        toast.success('Document summarized successfully');
      } else {
        throw new Error(response.error?.message || 'Failed to summarize document');
      }
    } catch (err: any) {
      console.error('Error summarizing document:', err);
      setError(err.message || 'Failed to summarize document');
      toast.error(err.message || 'Failed to summarize document');
    } finally {
      setLoading(false);
    }
  };

  const reviewContract = async () => {
    if (!contractText.trim()) {
      toast.error('Please enter contract text to review');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const response = await apiClient.post<ContractReviewResponse>('/api/legal/ai/review-contract', {
        text: contractText,
      });

      if (response.success && response.data) {
        setReviewResult(response.data);
        toast.success('Contract reviewed successfully');
      } else {
        throw new Error(response.error?.message || 'Failed to review contract');
      }
    } catch (err: any) {
      console.error('Error reviewing contract:', err);
      setError(err.message || 'Failed to review contract');
      toast.error(err.message || 'Failed to review contract');
    } finally {
      setLoading(false);
    }
  };

  const performLegalResearch = async () => {
    if (!researchQuery.trim()) {
      toast.error('Please enter a research query');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const response = await apiClient.post<LegalResearchResponse>('/api/legal/ai/legal-research', {
        query: researchQuery,
        jurisdiction: researchJurisdiction || undefined,
        maxResults: 10,
      });

      if (response.success && response.data) {
        setResearchResults(response.data);
        toast.success('Research completed');
      } else {
        throw new Error(response.error?.message || 'Failed to perform legal research');
      }
    } catch (err: any) {
      console.error('Error performing legal research:', err);
      setError(err.message || 'Failed to perform legal research');
      toast.error(err.message || 'Failed to perform legal research');
    } finally {
      setLoading(false);
    }
  };

  const checkCitations = async () => {
    if (!citationsToCheck.trim()) {
      toast.error('Please enter citations to check');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const citations = citationsToCheck.split('\n').filter(c => c.trim());

      const response = await apiClient.post<CitationCheckResponse>('/api/legal/ai/verify-citations', {
        citations,
      });

      if (response.success && response.data) {
        setCitationCheckResponse(response.data);
        toast.success('Citations verified');
      } else {
        throw new Error(response.error?.message || 'Failed to verify citations');
      }
    } catch (err: any) {
      console.error('Error checking citations:', err);
      setError(err.message || 'Failed to verify citations');
      toast.error(err.message || 'Failed to verify citations');
    } finally {
      setLoading(false);
    }
  };

  const generateStrategy = async () => {
    if (!strategyMatterId || !strategyObjective.trim()) {
      toast.error('Please provide matter ID and objective');
      return;
    }

    try {
      setLoading(true);
      setError(null);

      const response = await apiClient.post<StrategyResponse>(`/api/legal/ai/generate-strategy/${strategyMatterId}`, {
        objective: strategyObjective,
      });

      if (response.success && response.data) {
        setStrategyResponse(response.data);
        toast.success('Strategy generated successfully');
      } else {
        throw new Error(response.error?.message || 'Failed to generate strategy');
      }
    } catch (err: any) {
      console.error('Error generating strategy:', err);
      setError(err.message || 'Failed to generate strategy');
      toast.error(err.message || 'Failed to generate strategy');
    } finally {
      setLoading(false);
    }
  };

  const sendChatMessage = async () => {
    if (!chatInput.trim()) return;

    const userMessage: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: chatInput,
      timestamp: new Date().toISOString(),
    };

    setChatMessages(prev => [...prev, userMessage]);
    setChatInput('');
    setChatLoading(true);

    try {
      const response = await apiClient.post<{ response: string }>('/api/legal/ai/chat', {
        message: chatInput,
        history: chatMessages.slice(-10), // Last 10 messages for context
      });

      if (response.success && response.data) {
        const assistantMessage: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: response.data.response,
          timestamp: new Date().toISOString(),
        };
        setChatMessages(prev => [...prev, assistantMessage]);
      } else {
        throw new Error(response.error?.message || 'Failed to get AI response');
      }
    } catch (err: any) {
      console.error('Error sending chat message:', err);
      toast.error(err.message || 'Failed to get AI response');
    } finally {
      setChatLoading(false);
    }
  };

  const handleChatKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      sendChatMessage();
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success('Copied to clipboard');
  };

  const rateMessage = async (messageId: string, liked: boolean) => {
    setChatMessages(prev => prev.map(msg =>
      msg.id === messageId ? { ...msg, liked, disliked: !liked } : msg
    ));
    toast.success(liked ? 'Feedback recorded' : 'Feedback recorded');
  };

  const handleVoiceInput = () => {
    if (voiceChat.isListening) {
      voiceChat.stop();
    } else {
      voiceChat.start();
    }
  };

  // Auto-update chat input when voice transcript changes
  useEffect(() => {
    if (voiceChat.transcript) {
      setChatInput(prev => prev + ' ' + voiceChat.transcript);
      voiceChat.clearTranscript();
    }
  }, [voiceChat.transcript]);

  // ============================================================================
  // EFFECTS
  // ============================================================================

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  useEffect(() => {
    if (chatEndRef.current) {
      chatEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [chatMessages]);

  // Handle URL params
  useEffect(() => {
    const feature = searchParams.get('feature') as AIFeature;
    if (feature && AI_FEATURES.find(f => f.id === feature)) {
      setActiveFeature(feature);
    }
  }, [searchParams]);

  // ============================================================================
  // RENDER HELPERS
  // ============================================================================

  const renderFeatureContent = () => {
    switch (activeFeature) {
      case 'document-summary':
        return (
          <div className="space-y-6">
            <LegalCard padding="md">
              <h3 className="text-lg font-semibold text-[var(--lf-text-primary)] mb-4">
                Document Summarization
              </h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--lf-text-secondary)] mb-2">
                    Document Text
                  </label>
                  <LegalTextarea
                    value={summaryText}
                    onChange={(e) => setSummaryText(e.target.value)}
                    placeholder="Paste your document text here..."
                    rows={10}
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[var(--lf-text-secondary)] mb-2">
                    Summary Length
                  </label>
                  <LegalSelect
                    value={summaryLength}
                    onChange={(e) => setSummaryLength(e.target.value as any)}
                  >
                    <option value="short">Short (1-2 paragraphs)</option>
                    <option value="medium">Medium (3-5 paragraphs)</option>
                    <option value="detailed">Detailed (comprehensive)</option>
                  </LegalSelect>
                </div>

                <LegalButton
                  variant="primary"
                  onClick={summarizeDocument}
                  disabled={loading || !summaryText.trim()}
                  leftIcon={loading ? <Loader className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                >
                  Generate Summary
                </LegalButton>
              </div>
            </LegalCard>

            {summaryResult && (
              <LegalCard padding="md">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-lg font-semibold text-[var(--lf-text-primary)]">Summary</h3>
                  <LegalButton
                    variant="ghost"
                    size="sm"
                    leftIcon={<Copy className="w-4 h-4" />}
                    onClick={() => copyToClipboard(summaryResult.summary)}
                  >
                    Copy
                  </LegalButton>
                </div>

                <div className="space-y-4">
                  <p className="text-[var(--lf-text-secondary)] leading-relaxed">
                    {summaryResult.summary}
                  </p>

                  {summaryResult.keyPoints.length > 0 && (
                    <div>
                      <h4 className="font-medium text-[var(--lf-text-primary)] mb-2">Key Points</h4>
                      <ul className="list-disc list-inside space-y-1 text-sm text-[var(--lf-text-secondary)]">
                        {summaryResult.keyPoints.map((point, idx) => (
                          <li key={idx}>{point}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    {summaryResult.parties.length > 0 && (
                      <div>
                        <h4 className="font-medium text-[var(--lf-text-primary)] mb-2 text-sm">Parties</h4>
                        <div className="flex flex-wrap gap-1">
                          {summaryResult.parties.map((party, idx) => (
                            <LegalBadge key={idx} variant="default" size="sm">{party}</LegalBadge>
                          ))}
                        </div>
                      </div>
                    )}

                    {summaryResult.dates.length > 0 && (
                      <div>
                        <h4 className="font-medium text-[var(--lf-text-primary)] mb-2 text-sm">Important Dates</h4>
                        <div className="flex flex-wrap gap-1">
                          {summaryResult.dates.map((date, idx) => (
                            <LegalBadge key={idx} variant="primary" size="sm">{date}</LegalBadge>
                          ))}
                        </div>
                      </div>
                    )}

                    {summaryResult.amounts.length > 0 && (
                      <div>
                        <h4 className="font-medium text-[var(--lf-text-primary)] mb-2 text-sm">Amounts</h4>
                        <div className="flex flex-wrap gap-1">
                          {summaryResult.amounts.map((amount, idx) => (
                            <LegalBadge key={idx} variant="success" size="sm">{amount}</LegalBadge>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </LegalCard>
            )}
          </div>
        );

      case 'contract-review':
        return (
          <div className="space-y-6">
            <LegalCard padding="md">
              <h3 className="text-lg font-semibold text-[var(--lf-text-primary)] mb-4">
                Contract Review
              </h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--lf-text-secondary)] mb-2">
                    Contract Text
                  </label>
                  <LegalTextarea
                    value={contractText}
                    onChange={(e) => setContractText(e.target.value)}
                    placeholder="Paste your contract text here..."
                    rows={10}
                  />
                </div>

                <LegalButton
                  variant="primary"
                  onClick={reviewContract}
                  disabled={loading || !contractText.trim()}
                  leftIcon={loading ? <Loader className="w-4 h-4 animate-spin" /> : <FileCheck className="w-4 h-4" />}
                >
                  Review Contract
                </LegalButton>
              </div>
            </LegalCard>

            {reviewResult && (
              <div className="space-y-6">
                {/* Risk Score */}
                <LegalCard padding="md">
                  <div className="flex items-center justify-between mb-4">
                    <h3 className="text-lg font-semibold text-[var(--lf-text-primary)]">Risk Assessment</h3>
                    <LegalBadge
                      variant={reviewResult.riskScore >= 75 ? 'danger' : reviewResult.riskScore >= 50 ? 'warning' : 'success'}
                      size="lg"
                    >
                      Risk Score: {reviewResult.riskScore}/100
                    </LegalBadge>
                  </div>

                  <div className="w-full bg-[var(--lf-surface-raised)] rounded-full h-4 mb-4">
                    <div
                      className={`h-4 rounded-full ${
                        reviewResult.riskScore >= 75 ? 'bg-[var(--lf-danger)]' :
                        reviewResult.riskScore >= 50 ? 'bg-[var(--lf-warning)]' :
                        'bg-[var(--lf-success)]'
                      }`}
                      style={{ width: `${reviewResult.riskScore}%` }}
                    />
                  </div>
                </LegalCard>

                {/* Risks */}
                {reviewResult.risks.length > 0 && (
                  <LegalCard padding="md">
                    <h3 className="text-lg font-semibold text-[var(--lf-text-primary)] mb-4">
                      Identified Risks
                    </h3>
                    <div className="space-y-4">
                      {reviewResult.risks.map((risk, idx) => (
                        <div
                          key={idx}
                          className="p-4 border-l-4 rounded bg-[var(--lf-surface-raised)]"
                          style={{
                            borderColor:
                              risk.severity === 'critical' ? 'var(--lf-danger)' :
                              risk.severity === 'high' ? 'var(--lf-warning)' :
                              risk.severity === 'medium' ? 'var(--lf-primary)' :
                              'var(--lf-text-muted)'
                          }}
                        >
                          <div className="flex items-start justify-between mb-2">
                            <h4 className="font-medium text-[var(--lf-text-primary)]">{risk.category}</h4>
                            <LegalBadge
                              variant={
                                risk.severity === 'critical' ? 'danger' :
                                risk.severity === 'high' ? 'warning' :
                                risk.severity === 'medium' ? 'primary' :
                                'default'
                              }
                              size="sm"
                            >
                              {risk.severity}
                            </LegalBadge>
                          </div>
                          <p className="text-sm text-[var(--lf-text-secondary)] mb-2">{risk.description}</p>
                          <div className="text-xs text-[var(--lf-accent)]">
                            <strong>Suggestion:</strong> {risk.suggestion}
                          </div>
                        </div>
                      ))}
                    </div>
                  </LegalCard>
                )}

                {/* Missing/Unusual Clauses */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {reviewResult.unusualClauses.length > 0 && (
                    <LegalCard padding="md">
                      <h3 className="text-lg font-semibold text-[var(--lf-text-primary)] mb-4">
                        Unusual Clauses
                      </h3>
                      <ul className="space-y-2">
                        {reviewResult.unusualClauses.map((clause, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-sm text-[var(--lf-text-secondary)]">
                            <AlertCircle className="w-4 h-4 text-[var(--lf-warning)] mt-0.5" />
                            {clause}
                          </li>
                        ))}
                      </ul>
                    </LegalCard>
                  )}

                  {reviewResult.missingClauses.length > 0 && (
                    <LegalCard padding="md">
                      <h3 className="text-lg font-semibold text-[var(--lf-text-primary)] mb-4">
                        Missing Clauses
                      </h3>
                      <ul className="space-y-2">
                        {reviewResult.missingClauses.map((clause, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-sm text-[var(--lf-text-secondary)]">
                            <X className="w-4 h-4 text-[var(--lf-danger)] mt-0.5" />
                            {clause}
                          </li>
                        ))}
                      </ul>
                    </LegalCard>
                  )}
                </div>
              </div>
            )}
          </div>
        );

      case 'legal-research':
        return (
          <div className="space-y-6">
            <LegalCard padding="md">
              <h3 className="text-lg font-semibold text-[var(--lf-text-primary)] mb-4">
                Legal Research
              </h3>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-[var(--lf-text-secondary)] mb-2">
                    Research Query
                  </label>
                  <LegalInput
                    value={researchQuery}
                    onChange={(e) => setResearchQuery(e.target.value)}
                    placeholder="e.g., Fourth Amendment search and seizure automobile exception"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-[var(--lf-text-secondary)] mb-2">
                    Jurisdiction (optional)
                  </label>
                  <LegalInput
                    value={researchJurisdiction}
                    onChange={(e) => setResearchJurisdiction(e.target.value)}
                    placeholder="e.g., California, 9th Circuit"
                  />
                </div>

                <LegalButton
                  variant="primary"
                  onClick={performLegalResearch}
                  disabled={loading || !researchQuery.trim()}
                  leftIcon={loading ? <Loader className="w-4 h-4 animate-spin" /> : <BookOpen className="w-4 h-4" />}
                >
                  Search
                </LegalButton>
              </div>
            </LegalCard>

            {researchResults && (
              <div className="space-y-6">
                {/* Cases */}
                {researchResults.cases.length > 0 && (
                  <LegalCard padding="md">
                    <h3 className="text-lg font-semibold text-[var(--lf-text-primary)] mb-4">
                      Relevant Cases ({researchResults.cases.length})
                    </h3>
                    <div className="space-y-4">
                      {researchResults.cases.map((case_, idx) => (
                        <div key={idx} className="p-4 border border-[var(--lf-border)] rounded-lg">
                          <div className="flex items-start justify-between mb-2">
                            <h4 className="font-medium text-[var(--lf-text-primary)]">{case_.title}</h4>
                            <LegalBadge variant="success" size="sm">
                              {(case_.relevanceScore * 100).toFixed(0)}% relevant
                            </LegalBadge>
                          </div>
                          <p className="text-sm text-[var(--lf-accent)] mb-2">{case_.citation}</p>
                          <p className="text-xs text-[var(--lf-text-muted)] mb-3">
                            {case_.court} • {formatDate(case_.date)}
                          </p>
                          <p className="text-sm text-[var(--lf-text-secondary)] mb-3">{case_.summary}</p>
                          {case_.keyHoldings.length > 0 && (
                            <div>
                              <p className="text-xs font-medium text-[var(--lf-text-primary)] mb-1">Key Holdings:</p>
                              <ul className="list-disc list-inside space-y-1">
                                {case_.keyHoldings.map((holding, hIdx) => (
                                  <li key={hIdx} className="text-xs text-[var(--lf-text-secondary)]">{holding}</li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  </LegalCard>
                )}

                {/* Statutes */}
                {researchResults.statutes.length > 0 && (
                  <LegalCard padding="md">
                    <h3 className="text-lg font-semibold text-[var(--lf-text-primary)] mb-4">
                      Relevant Statutes ({researchResults.statutes.length})
                    </h3>
                    <div className="space-y-3">
                      {researchResults.statutes.map((statute, idx) => (
                        <div key={idx} className="p-3 border border-[var(--lf-border)] rounded-lg">
                          <p className="font-medium text-[var(--lf-text-primary)] mb-1">{statute.title}</p>
                          <p className="text-sm text-[var(--lf-accent)] mb-2">{statute.citation}</p>
                          <p className="text-sm text-[var(--lf-text-secondary)]">{statute.text}</p>
                        </div>
                      ))}
                    </div>
                  </LegalCard>
                )}
              </div>
            )}
          </div>
        );

      case 'chat':
        return (
          <div className="space-y-6">
            <LegalCard padding="none" className="h-[600px] flex flex-col">
              {/* Chat Messages */}
              <div className="flex-1 overflow-y-auto p-6 space-y-4">
                {chatMessages.length === 0 ? (
                  <LegalEmptyState
                    icon={MessageSquare}
                    title="Start a Conversation"
                    description="Ask me anything about law, cases, contracts, or strategy"
                  />
                ) : (
                  <>
                    {chatMessages.map((message) => (
                      <div
                        key={message.id}
                        className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-[80%] rounded-lg p-4 ${
                            message.role === 'user'
                              ? 'bg-[var(--lf-primary)] text-white'
                              : 'bg-[var(--lf-surface-raised)] text-[var(--lf-text-primary)]'
                          }`}
                        >
                          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <p className={`text-xs ${message.role === 'user' ? 'text-white/70' : 'text-[var(--lf-text-muted)]'}`}>
                              {new Date(message.timestamp).toLocaleTimeString('en-US', {
                                hour: '2-digit',
                                minute: '2-digit',
                              })}
                            </p>
                            {message.role === 'assistant' && (
                              <div className="flex gap-1 ml-auto">
                                <button
                                  onClick={() => rateMessage(message.id, true)}
                                  className={`p-1 rounded hover:bg-[var(--lf-surface-hover)] ${
                                    message.liked ? 'text-[var(--lf-success)]' : 'text-[var(--lf-text-muted)]'
                                  }`}
                                >
                                  <ThumbsUp className="w-3 h-3" />
                                </button>
                                <button
                                  onClick={() => rateMessage(message.id, false)}
                                  className={`p-1 rounded hover:bg-[var(--lf-surface-hover)] ${
                                    message.disliked ? 'text-[var(--lf-danger)]' : 'text-[var(--lf-text-muted)]'
                                  }`}
                                >
                                  <ThumbsDown className="w-3 h-3" />
                                </button>
                                <button
                                  onClick={() => copyToClipboard(message.content)}
                                  className="p-1 rounded hover:bg-[var(--lf-surface-hover)] text-[var(--lf-text-muted)]"
                                >
                                  <Copy className="w-3 h-3" />
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ))}
                    {chatLoading && (
                      <div className="flex justify-start">
                        <div className="max-w-[80%] rounded-lg p-4 bg-[var(--lf-surface-raised)]">
                          <Loader className="w-5 h-5 animate-spin text-[var(--lf-primary)]" />
                        </div>
                      </div>
                    )}
                    <div ref={chatEndRef} />
                  </>
                )}
              </div>

              {/* Chat Input */}
              <div className="border-t border-[var(--lf-border)] p-4">
                {voiceChat.error && (
                  <div className="mb-2 p-2 bg-red-500/10 border border-red-500/30 rounded text-xs text-red-500">
                    {voiceChat.error}
                  </div>
                )}
                <div className="flex gap-2">
                  <div className="flex-1">
                    <LegalTextarea
                      value={chatInput + (voiceChat.isListening ? voiceChat.interimTranscript : '')}
                      onChange={(e) => setChatInput(e.target.value)}
                      onKeyDown={handleChatKeyPress}
                      placeholder={voiceChat.isListening ? "Listening... Speak now." : "Ask a legal question... (or use voice input)"}
                      rows={2}
                      className="w-full"
                    />
                    {voiceChat.isListening && (
                      <div className="text-xs text-[var(--lf-accent)] mt-1 flex items-center gap-1">
                        <span className="inline-block w-2 h-2 bg-red-500 rounded-full animate-pulse" />
                        Recording... Click the mic button to stop
                      </div>
                    )}
                  </div>
                  <div className="flex flex-col gap-2">
                    <LegalButton
                      variant="primary"
                      onClick={sendChatMessage}
                      disabled={chatLoading || !chatInput.trim()}
                      leftIcon={<Send className="w-4 h-4" />}
                    >
                      Send
                    </LegalButton>
                    <LegalButton
                      variant={voiceChat.isListening ? "danger" : "ghost"}
                      size="sm"
                      leftIcon={<Mic className={`w-4 h-4 ${voiceChat.isListening ? 'animate-pulse' : ''}`} />}
                      onClick={handleVoiceInput}
                      disabled={!voiceChat.isSupported}
                      title={voiceChat.isSupported ? (voiceChat.isListening ? "Stop recording" : "Start voice input") : "Voice not supported"}
                    >
                      {voiceChat.isListening ? "Stop" : "Voice"}
                    </LegalButton>
                  </div>
                </div>
              </div>
            </LegalCard>
          </div>
        );

      default:
        return (
          <LegalEmptyState
            icon={Sparkles}
            title="Select a Feature"
            description="Choose an AI feature from the list to get started"
          />
        );
    }
  };

  // ============================================================================
  // RENDER
  // ============================================================================

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[var(--lf-text-primary)] flex items-center gap-3">
            <Sparkles className="w-8 h-8 text-[var(--lf-accent)]" />
            AI Assistant
          </h1>
          <p className="text-sm text-[var(--lf-text-secondary)] mt-1">
            Powered by advanced AI to streamline your legal work
          </p>
        </div>
      </div>

      {/* Stats */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <LegalMetricsCard
            title="Total AI Tasks"
            value={stats.totalTasks.toString()}
            icon={Brain}
            variant="default"
          />
          <LegalMetricsCard
            title="Completed"
            value={stats.completedTasks.toString()}
            icon={Check}
            variant="success"
          />
          <LegalMetricsCard
            title="Avg Processing Time"
            value={`${stats.averageProcessingTime.toFixed(1)}s`}
            icon={TrendingUp}
            variant="primary"
          />
          <LegalMetricsCard
            title="Accuracy Score"
            value={`${stats.accuracyScore.toFixed(0)}%`}
            icon={Target}
            variant="premium"
          />
        </div>
      )}

      {/* AI Features Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {AI_FEATURES.map((feature) => {
          const Icon = feature.icon;
          const isActive = activeFeature === feature.id;

          return (
            <LegalCard
              key={feature.id}
              padding="md"
              className={`cursor-pointer transition-all ${
                isActive
                  ? 'border-[var(--lf-primary)] shadow-lg'
                  : 'hover:border-[var(--lf-primary)] hover:shadow-md'
              }`}
              onClick={() => setActiveFeature(feature.id)}
            >
              <div className="flex items-start gap-3">
                <div className={`p-2 rounded-lg bg-[var(--lf-${feature.color})]/10`}>
                  <Icon className={`w-6 h-6 text-[var(--lf-${feature.color})]`} />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-[var(--lf-text-primary)] mb-1 text-sm">
                    {feature.title}
                  </h3>
                  <p className="text-xs text-[var(--lf-text-muted)] line-clamp-2">
                    {feature.description}
                  </p>
                </div>
              </div>
            </LegalCard>
          );
        })}
      </div>

      {/* Active Feature Content */}
      {renderFeatureContent()}
    </div>
  );
};

export default AIAssistantPage;
