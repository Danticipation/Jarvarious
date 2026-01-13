/**
 * LegalFlow - Communications Management Page
 * Enterprise communication logging and tracking with AI analysis
 *
 * Features:
 * - Email, call, SMS, meeting, and note logging
 * - AI transcription and sentiment analysis
 * - Auto-linking to matters and clients
 * - Search and advanced filtering
 * - Bulk operations and export
 * - Real-time sync with email/calendar providers
 */

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  Filter,
  Download,
  RefreshCw,
  Mail,
  Phone,
  MessageSquare,
  Video,
  FileText,
  Calendar,
  X,
  SlidersHorizontal,
  Sparkles,
  TrendingUp,
  User,
  Link as LinkIcon,
  Check,
  ChevronDown,
  Clock,
  Smile,
  Frown,
  Meh,
  AlertCircle,
} from 'lucide-react';
import { LegalButton } from '@/components/legal/ui/LegalButton';
import { LegalInput } from '@/components/legal/ui/LegalInput';
import { LegalSelect } from '@/components/legal/ui/LegalSelect';
import { LegalCard } from '@/components/legal/ui/LegalCard';
import { LegalTable, type LegalTableColumn } from '@/components/legal/ui/LegalTable';
import { LegalBadge } from '@/components/legal/ui/LegalBadge';
import { LegalModal } from '@/components/legal/ui/LegalModal';
import { LegalSkeleton } from '@/components/legal/ui/LegalSkeleton';
import { LegalEmptyState } from '@/components/legal/ui/LegalEmptyState';
import { LegalErrorState } from '@/components/legal/ui/LegalErrorState';
import { LegalTextarea } from '@/components/legal/ui/LegalTextarea';
import { LegalCheckbox } from '@/components/legal/ui/LegalCheckbox';
import { LegalMetricsCard } from '@/components/legal/widgets/LegalMetricsCard';
import { toast } from '@/components/legal/ui/LegalToast';
import { apiClient } from '@/services/apiClient';
import { formatDate, formatDateTime } from '@/lib/legalTheme';
import { exportToCSV, exportToPDF } from '@/utils/exportUtils';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { usePerformanceMonitor, useApiMonitor } from '@/hooks/usePerformanceMonitor';
import { getErrorMessage } from '@/lib/errorUtils';

// ============================================================================
// TYPES
// ============================================================================

type CommunicationType = 'email' | 'call' | 'sms' | 'meeting' | 'note';
type CommunicationDirection = 'inbound' | 'outbound';
type SentimentType = 'positive' | 'neutral' | 'negative' | null;

interface Communication {
  id: string;
  type: CommunicationType;
  direction: CommunicationDirection;
  subject: string;
  body: string;
  from: string;
  to: string[];
  cc?: string[];
  bcc?: string[];
  matterId?: string;
  matterName?: string;
  clientId?: string;
  clientName?: string;
  externalContactId?: string;
  contactName?: string;
  communicatedAt: string;
  duration?: number; // For calls/meetings in seconds
  recordingUrl?: string; // For calls/meetings
  aiTranscript?: string;
  aiSummary?: string;
  aiSentiment?: SentimentType;
  aiActionItems?: string[];
  linkedDocumentIds?: string[];
  metadata?: Record<string, any>;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

interface CommunicationStats {
  totalCommunications: number;
  emailCount: number;
  callCount: number;
  smsCount: number;
  meetingCount: number;
  averageResponseTime: number; // in hours
  sentimentBreakdown: {
    positive: number;
    neutral: number;
    negative: number;
  };
}

interface NewCommunicationFormData {
  type: CommunicationType;
  direction: CommunicationDirection;
  subject: string;
  body: string;
  from: string;
  to: string;
  matterId?: string;
  clientId?: string;
  communicatedAt: string;
  duration?: number;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const COMM_TYPE_OPTIONS = [
  { value: 'email', label: 'Email', icon: Mail },
  { value: 'call', label: 'Phone Call', icon: Phone },
  { value: 'sms', label: 'Text Message', icon: MessageSquare },
  { value: 'meeting', label: 'Meeting', icon: Video },
  { value: 'note', label: 'Note', icon: FileText },
];

const DIRECTION_OPTIONS = [
  { value: 'inbound', label: 'Inbound' },
  { value: 'outbound', label: 'Outbound' },
];

const SENTIMENT_OPTIONS = [
  { value: 'positive', label: 'Positive', icon: Smile, color: 'success' },
  { value: 'neutral', label: 'Neutral', icon: Meh, color: 'default' },
  { value: 'negative', label: 'Negative', icon: Frown, color: 'danger' },
];

// ============================================================================
// COMPONENT
// ============================================================================

export const CommunicationsList: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  // Performance monitoring
  usePerformanceMonitor('CommunicationsList', {
    trackRerenders: false,
  });

  // API performance monitoring
  const { measure: measureApi } = useApiMonitor();

  // Data state
  const [communications, setCommunications] = useState<Communication[]>([]);
  const [stats, setStats] = useState<CommunicationStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<CommunicationType[]>([]);
  const [directionFilter, setDirectionFilter] = useState<CommunicationDirection | ''>('');
  const [sentimentFilter, setSentimentFilter] = useState<SentimentType[]>([]);
  const [matterIdFilter, setMatterIdFilter] = useState('');
  const [clientIdFilter, setClientIdFilter] = useState('');
  const [dateRangeStart, setDateRangeStart] = useState('');
  const [dateRangeEnd, setDateRangeEnd] = useState('');
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  // View state
  const [sortBy, setSortBy] = useState<string>('communicatedAt');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [selectedCommunications, setSelectedCommunications] = useState<Set<string>>(new Set());

  // Modal state
  const [showNewCommModal, setShowNewCommModal] = useState(false);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [selectedComm, setSelectedComm] = useState<Communication | null>(null);
  const [showExportMenu, setShowExportMenu] = useState(false);

  // Form state
  const [formData, setFormData] = useState<NewCommunicationFormData>({
    type: 'email',
    direction: 'outbound',
    subject: '',
    body: '',
    from: '',
    to: '',
    communicatedAt: new Date().toISOString().slice(0, 16),
  });

  // Refs
  const searchInputRef = useRef<HTMLInputElement>(null);

  // ============================================================================
  // KEYBOARD SHORTCUTS
  // ============================================================================

  useKeyboardShortcuts({
    // Create new communication
    'cmd+n': () => setShowNewCommModal(true),

    // Focus search
    '/': () => searchInputRef.current?.focus(),

    // Refresh data
    'cmd+r': () => handleRefresh(),

    // Clear filters
    'escape': () => {
      if (searchQuery || typeFilter.length > 0 || showAdvancedFilters) {
        setSearchQuery('');
        setTypeFilter([]);
        setDirectionFilter('');
        setSentimentFilter([]);
        setMatterIdFilter('');
        setClientIdFilter('');
        setDateRangeStart('');
        setDateRangeEnd('');
        setShowAdvancedFilters(false);
        setShowExportMenu(false);
      }
    },
  }, {
    enabled: true,
    disableInInputs: true,
  });

  // ============================================================================
  // API FUNCTIONS
  // ============================================================================

  const fetchCommunications = useCallback(async (showLoading = true) => {
    try {
      if (showLoading) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }
      setError(null);

      const params: Record<string, any> = {};
      if (searchQuery) params.query = searchQuery;
      if (typeFilter.length > 0) params.type = typeFilter.join(',');
      if (directionFilter) params.direction = directionFilter;
      if (sentimentFilter.length > 0) params.sentiment = sentimentFilter.join(',');
      if (matterIdFilter) params.matterId = matterIdFilter;
      if (clientIdFilter) params.clientId = clientIdFilter;
      if (dateRangeStart) params.startDate = dateRangeStart;
      if (dateRangeEnd) params.endDate = dateRangeEnd;
      if (sortBy) params.sortBy = sortBy;
      if (sortDirection) params.sortDirection = sortDirection;

      const response = await measureApi(
        'fetch-communications',
        () => apiClient.get<Communication[]>('/api/legal/communications', {
          params,
          cache: { enabled: true, ttl: 30000 },
        }),
        { endpoint: '/api/legal/communications', searchQuery, typeFilter: typeFilter.join(',') }
      );

      if (response.success && response.data) {
        setCommunications(response.data);
      } else {
        throw new Error(response.error?.message || 'Failed to load communications');
      }
    } catch (error) {
      console.error('Error fetching communications:', error);
      const errorMessage = getErrorMessage(error);
      setError(errorMessage);
      if (!showLoading) {
        toast.error('Failed to refresh communications');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [searchQuery, typeFilter, directionFilter, sentimentFilter, matterIdFilter, clientIdFilter, dateRangeStart, dateRangeEnd, sortBy, sortDirection, measureApi]);

  const fetchStats = useCallback(async () => {
    try {
      const response = await apiClient.get<CommunicationStats>('/api/legal/communications/stats', {
        cache: { enabled: true, ttl: 60000 },
      });

      if (response.success && response.data) {
        setStats(response.data);
      }
    } catch (error) {
      console.error('Error fetching communication stats:', error);
    }
  }, []);

  const createCommunication = async () => {
    try {
      const response = await apiClient.post('/api/legal/communications', formData);

      if (response.success) {
        toast.success('Communication logged successfully');
        setShowNewCommModal(false);
        resetForm();
        fetchCommunications();
        fetchStats();
      } else {
        throw new Error(response.error?.message || 'Failed to log communication');
      }
    } catch (error) {
      console.error('Error creating communication:', error);
      const errorMessage = getErrorMessage(error);
      toast.error(errorMessage);
    }
  };

  const analyzeCommunication = async (commId: string) => {
    try {
      const response = await apiClient.post(`/api/legal/communications/${commId}/analyze`);

      if (response.success) {
        toast.success('AI analysis started');
        fetchCommunications();
      } else {
        throw new Error(response.error?.message || 'Failed to analyze communication');
      }
    } catch (error) {
      console.error('Error analyzing communication:', error);
      const errorMessage = getErrorMessage(error);
      toast.error(errorMessage);
    }
  };

  const syncEmails = async () => {
    try {
      setRefreshing(true);
      const response = await apiClient.post('/api/legal/communications/sync/email');

      if (response.success) {
        toast.success('Email sync completed');
        fetchCommunications();
        fetchStats();
      } else {
        throw new Error(response.error?.message || 'Failed to sync emails');
      }
    } catch (error) {
      console.error('Error syncing emails:', error);
      const errorMessage = getErrorMessage(error);
      toast.error(errorMessage);
    } finally {
      setRefreshing(false);
    }
  };

  const deleteCommunication = async (commId: string) => {
    if (!confirm('Are you sure you want to delete this communication?')) return;

    try {
      const response = await apiClient.delete(`/api/legal/communications/${commId}`);

      if (response.success) {
        toast.success('Communication deleted');
        fetchCommunications();
        fetchStats();
        setShowDetailModal(false);
      } else {
        throw new Error(response.error?.message || 'Failed to delete communication');
      }
    } catch (error) {
      console.error('Error deleting communication:', error);
      const errorMessage = getErrorMessage(error);
      toast.error(errorMessage);
    }
  };

  // ============================================================================
  // HELPER FUNCTIONS
  // ============================================================================

  const resetForm = () => {
    setFormData({
      type: 'email',
      direction: 'outbound',
      subject: '',
      body: '',
      from: '',
      to: '',
      communicatedAt: new Date().toISOString().slice(0, 16),
    });
  };

  const handleRefresh = useCallback(async () => {
    await Promise.all([fetchCommunications(false), fetchStats()]);
    toast.success('Communications refreshed');
  }, [fetchCommunications, fetchStats]);

  const handleExportCSV = () => {
    exportToCSV(
      communications.map(c => ({
        ID: c.id,
        Type: c.type,
        Direction: c.direction,
        Subject: c.subject,
        From: c.from,
        To: c.to.join(', '),
        Matter: c.matterName || '',
        Client: c.clientName || '',
        Date: formatDateTime(c.communicatedAt),
        Sentiment: c.aiSentiment || 'N/A',
        Summary: c.aiSummary || '',
      })),
      `communications_${new Date().toISOString().slice(0, 10)}.csv`
    );
    toast.success('Communications exported to CSV');
  };

  const handleExportPDF = () => {
    exportToPDF(
      communications.map(c => ({
        Type: c.type,
        Subject: c.subject,
        From: c.from,
        Date: formatDate(c.communicatedAt),
        Matter: c.matterName || 'N/A',
        Sentiment: c.aiSentiment || 'N/A',
      })),
      `communications_${new Date().toISOString().slice(0, 10)}.pdf`,
      'Communications Log'
    );
    toast.success('Communications exported to PDF');
  };

  const getSentimentIcon = (sentiment: SentimentType) => {
    if (!sentiment) return null;
    const config = SENTIMENT_OPTIONS.find(s => s.value === sentiment);
    if (!config) return null;
    const Icon = config.icon;
    return <Icon className="w-4 h-4" />;
  };

  const getSentimentColor = (sentiment: SentimentType): string => {
    if (!sentiment) return 'default';
    return SENTIMENT_OPTIONS.find(s => s.value === sentiment)?.color || 'default';
  };

  const getTypeIcon = (type: CommunicationType) => {
    const config = COMM_TYPE_OPTIONS.find(t => t.value === type);
    if (!config) return Mail;
    return config.icon;
  };

  const formatDuration = (seconds?: number): string => {
    if (!seconds) return '';
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}m ${remainingSeconds}s`;
  };

  // ============================================================================
  // EFFECTS
  // ============================================================================

  useEffect(() => {
    fetchCommunications();
    fetchStats();
  }, [fetchCommunications, fetchStats]);

  // Handle URL params for creating new communication
  useEffect(() => {
    const action = searchParams.get('action');
    if (action === 'new') {
      setShowNewCommModal(true);
    }
  }, [searchParams]);

  // ============================================================================
  // TABLE CONFIGURATION
  // ============================================================================

  const columns: LegalTableColumn<Communication>[] = useMemo(() => [
    {
      key: 'type',
      header: 'Type',
      render: (comm) => {
        const Icon = getTypeIcon(comm.type);
        return (
          <div className="flex items-center gap-2">
            <Icon className="w-4 h-4 text-[var(--lf-primary)]" />
            <span className="capitalize">{comm.type}</span>
          </div>
        );
      },
    },
    {
      key: 'subject',
      header: 'Subject',
      render: (comm) => (
        <div className="max-w-xs">
          <p className="font-medium text-[var(--lf-text-primary)] truncate">{comm.subject}</p>
          {comm.aiSummary && (
            <p className="text-xs text-[var(--lf-text-muted)] mt-1 line-clamp-2">{comm.aiSummary}</p>
          )}
        </div>
      ),
    },
    {
      key: 'participants',
      header: 'Participants',
      render: (comm) => (
        <div className="text-sm">
          <p className="text-[var(--lf-text-secondary)]">
            <span className="font-medium">{comm.direction === 'inbound' ? 'From:' : 'To:'}</span>{' '}
            {comm.direction === 'inbound' ? comm.from : comm.to.join(', ')}
          </p>
          {comm.contactName && (
            <p className="text-xs text-[var(--lf-text-muted)] mt-1">{comm.contactName}</p>
          )}
        </div>
      ),
    },
    {
      key: 'matter',
      header: 'Matter/Client',
      render: (comm) => (
        <div className="text-sm">
          {comm.matterName ? (
            <div
              className="text-[var(--lf-primary)] hover:underline cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/legal/matters/${comm.matterId}`);
              }}
            >
              {comm.matterName}
            </div>
          ) : comm.clientName ? (
            <div
              className="text-[var(--lf-primary)] hover:underline cursor-pointer"
              onClick={(e) => {
                e.stopPropagation();
                navigate(`/legal/clients/${comm.clientId}`);
              }}
            >
              {comm.clientName}
            </div>
          ) : (
            <span className="text-[var(--lf-text-muted)]">Not linked</span>
          )}
        </div>
      ),
    },
    {
      key: 'sentiment',
      header: 'Sentiment',
      render: (comm) => {
        if (!comm.aiSentiment) {
          return <span className="text-xs text-[var(--lf-text-muted)]">-</span>;
        }
        return (
          <LegalBadge
            variant={getSentimentColor(comm.aiSentiment) as any}
            size="sm"
            leftIcon={getSentimentIcon(comm.aiSentiment)}
          >
            {comm.aiSentiment}
          </LegalBadge>
        );
      },
    },
    {
      key: 'communicatedAt',
      header: 'Date',
      render: (comm) => (
        <div className="text-sm">
          <p className="text-[var(--lf-text-secondary)]">{formatDate(comm.communicatedAt)}</p>
          <p className="text-xs text-[var(--lf-text-muted)]">
            {new Date(comm.communicatedAt).toLocaleTimeString('en-US', {
              hour: '2-digit',
              minute: '2-digit',
            })}
          </p>
          {comm.duration && (
            <p className="text-xs text-[var(--lf-accent)] mt-1">{formatDuration(comm.duration)}</p>
          )}
        </div>
      ),
    },
    {
      key: 'ai',
      header: 'AI',
      render: (comm) => (
        <div className="flex gap-1">
          {comm.aiTranscript && (
            <LegalBadge variant="premium" size="sm" leftIcon={<FileText className="w-3 h-3" />}>
              Transcript
            </LegalBadge>
          )}
          {comm.aiActionItems && comm.aiActionItems.length > 0 && (
            <LegalBadge variant="warning" size="sm" leftIcon={<Check className="w-3 h-3" />}>
              {comm.aiActionItems.length} Actions
            </LegalBadge>
          )}
        </div>
      ),
    },
  ], [navigate]);

  // ============================================================================
  // RENDER
  // ============================================================================

  if (error && !communications.length) {
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-display font-bold text-[var(--lf-text-primary)]">
            Communications
          </h1>
        </div>
        <LegalCard>
          <LegalErrorState
            title="Failed to Load Communications"
            description={error}
            action={
              <LegalButton onClick={() => fetchCommunications()} leftIcon={<RefreshCw className="w-4 h-4" />}>
                Try Again
              </LegalButton>
            }
          />
        </LegalCard>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[var(--lf-text-primary)]">
            Communications
          </h1>
          <p className="text-sm text-[var(--lf-text-secondary)] mt-1">
            Track emails, calls, messages, and meetings
          </p>
        </div>

        <div className="flex gap-2 flex-wrap">
          <LegalButton
            variant="ghost"
            size="sm"
            leftIcon={<RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />}
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <span className="hidden sm:inline">Refresh</span>
          </LegalButton>
          <LegalButton
            variant="secondary"
            leftIcon={<Mail className="w-4 h-4" />}
            onClick={syncEmails}
          >
            Sync Email
          </LegalButton>
          <LegalButton
            variant="primary"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={() => setShowNewCommModal(true)}
          >
            Log Communication
          </LegalButton>
        </div>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <LegalMetricsCard
            title="Total Communications"
            value={stats.totalCommunications.toString()}
            icon={MessageSquare}
            variant="default"
          />
          <LegalMetricsCard
            title="Emails"
            value={stats.emailCount.toString()}
            icon={Mail}
            variant="primary"
          />
          <LegalMetricsCard
            title="Calls"
            value={stats.callCount.toString()}
            icon={Phone}
            variant="success"
          />
          <LegalMetricsCard
            title="Avg Response Time"
            value={`${stats.averageResponseTime.toFixed(1)}h`}
            icon={Clock}
            variant="premium"
          />
        </div>
      )}

      {/* Search and Filters */}
      <LegalCard padding="md">
        <div className="space-y-4">
          <div className="flex gap-3 flex-wrap">
            <div className="flex-1 min-w-[200px]">
              <LegalInput
                ref={searchInputRef}
                type="search"
                placeholder="Search communications... (press / to focus)"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                leftIcon={<Search className="w-4 h-4" />}
                rightIcon={
                  searchQuery ? (
                    <button
                      onClick={() => setSearchQuery('')}
                      className="hover:text-[var(--lf-text-primary)]"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  ) : undefined
                }
              />
            </div>

            <LegalButton
              variant="ghost"
              leftIcon={<SlidersHorizontal className="w-4 h-4" />}
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
            >
              Filters
              {(typeFilter.length > 0 || directionFilter || sentimentFilter.length > 0) && (
                <LegalBadge variant="primary" size="sm" className="ml-2">
                  {typeFilter.length + (directionFilter ? 1 : 0) + sentimentFilter.length}
                </LegalBadge>
              )}
            </LegalButton>

            <div className="relative">
              <LegalButton
                variant="ghost"
                leftIcon={<Download className="w-4 h-4" />}
                rightIcon={<ChevronDown className="w-4 h-4" />}
                onClick={() => setShowExportMenu(!showExportMenu)}
              >
                Export
              </LegalButton>
              {showExportMenu && (
                <div className="absolute right-0 mt-2 w-48 bg-[var(--lf-bg-surface)] border border-[var(--lf-border)] rounded-lg shadow-lg py-2 z-10">
                  <button
                    onClick={handleExportCSV}
                    className="w-full px-4 py-2 text-left hover:bg-[var(--lf-surface-hover)] text-sm"
                  >
                    Export as CSV
                  </button>
                  <button
                    onClick={handleExportPDF}
                    className="w-full px-4 py-2 text-left hover:bg-[var(--lf-surface-hover)] text-sm"
                  >
                    Export as PDF
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Advanced Filters */}
          {showAdvancedFilters && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 pt-4 border-t border-[var(--lf-border)]">
              <div>
                <label className="block text-xs font-medium text-[var(--lf-text-secondary)] mb-2">
                  Type
                </label>
                <div className="space-y-2">
                  {COMM_TYPE_OPTIONS.map(option => (
                    <LegalCheckbox
                      key={option.value}
                      label={option.label}
                      checked={typeFilter.includes(option.value as CommunicationType)}
                      onChange={(checked) => {
                        if (checked) {
                          setTypeFilter([...typeFilter, option.value as CommunicationType]);
                        } else {
                          setTypeFilter(typeFilter.filter(t => t !== option.value));
                        }
                      }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--lf-text-secondary)] mb-2">
                  Direction
                </label>
                <LegalSelect
                  value={directionFilter}
                  onChange={(e) => setDirectionFilter(e.target.value as CommunicationDirection | '')}
                >
                  <option value="">All</option>
                  {DIRECTION_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </LegalSelect>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--lf-text-secondary)] mb-2">
                  Sentiment
                </label>
                <div className="space-y-2">
                  {SENTIMENT_OPTIONS.map(option => (
                    <LegalCheckbox
                      key={option.value}
                      label={option.label}
                      checked={sentimentFilter.includes(option.value as SentimentType)}
                      onChange={(checked) => {
                        if (checked) {
                          setSentimentFilter([...sentimentFilter, option.value as SentimentType]);
                        } else {
                          setSentimentFilter(sentimentFilter.filter(s => s !== option.value));
                        }
                      }}
                    />
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--lf-text-secondary)] mb-2">
                  Date Range
                </label>
                <div className="space-y-2">
                  <LegalInput
                    type="date"
                    value={dateRangeStart}
                    onChange={(e) => setDateRangeStart(e.target.value)}
                    placeholder="Start date"
                  />
                  <LegalInput
                    type="date"
                    value={dateRangeEnd}
                    onChange={(e) => setDateRangeEnd(e.target.value)}
                    placeholder="End date"
                  />
                </div>
              </div>
            </div>
          )}
        </div>
      </LegalCard>

      {/* Communications Table */}
      <LegalCard padding="none">
        {loading ? (
          <div className="p-6 space-y-4">
            <LegalSkeleton height={60} />
            <LegalSkeleton height={60} />
            <LegalSkeleton height={60} />
          </div>
        ) : communications.length === 0 ? (
          <LegalEmptyState
            icon={MessageSquare}
            title="No Communications"
            description="Start logging communications to track your client interactions"
            action={
              <LegalButton
                variant="primary"
                leftIcon={<Plus className="w-4 h-4" />}
                onClick={() => setShowNewCommModal(true)}
              >
                Log First Communication
              </LegalButton>
            }
          />
        ) : (
          <LegalTable
            columns={columns}
            data={communications}
            onRowClick={(comm) => {
              setSelectedComm(comm);
              setShowDetailModal(true);
            }}
            sortable
            hoverable
            striped
          />
        )}
      </LegalCard>

      {/* New Communication Modal */}
      <LegalModal
        isOpen={showNewCommModal}
        onClose={() => {
          setShowNewCommModal(false);
          resetForm();
        }}
        title="Log Communication"
        size="lg"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[var(--lf-text-secondary)] mb-2">
                Type *
              </label>
              <LegalSelect
                value={formData.type}
                onChange={(e) => setFormData({ ...formData, type: e.target.value as CommunicationType })}
                required
              >
                {COMM_TYPE_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </LegalSelect>
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--lf-text-secondary)] mb-2">
                Direction *
              </label>
              <LegalSelect
                value={formData.direction}
                onChange={(e) => setFormData({ ...formData, direction: e.target.value as CommunicationDirection })}
                required
              >
                {DIRECTION_OPTIONS.map(opt => (
                  <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
              </LegalSelect>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--lf-text-secondary)] mb-2">
              Subject *
            </label>
            <LegalInput
              value={formData.subject}
              onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
              placeholder="Brief subject line"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--lf-text-secondary)] mb-2">
              Body *
            </label>
            <LegalTextarea
              value={formData.body}
              onChange={(e) => setFormData({ ...formData, body: e.target.value })}
              placeholder="Communication details..."
              rows={4}
              required
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[var(--lf-text-secondary)] mb-2">
                From *
              </label>
              <LegalInput
                value={formData.from}
                onChange={(e) => setFormData({ ...formData, from: e.target.value })}
                placeholder="sender@example.com"
                type="email"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-[var(--lf-text-secondary)] mb-2">
                To *
              </label>
              <LegalInput
                value={formData.to}
                onChange={(e) => setFormData({ ...formData, to: e.target.value })}
                placeholder="recipient@example.com"
                type="email"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-[var(--lf-text-secondary)] mb-2">
              Date & Time *
            </label>
            <LegalInput
              type="datetime-local"
              value={formData.communicatedAt}
              onChange={(e) => setFormData({ ...formData, communicatedAt: e.target.value })}
              required
            />
          </div>

          {(formData.type === 'call' || formData.type === 'meeting') && (
            <div>
              <label className="block text-sm font-medium text-[var(--lf-text-secondary)] mb-2">
                Duration (seconds)
              </label>
              <LegalInput
                type="number"
                value={formData.duration || ''}
                onChange={(e) => setFormData({ ...formData, duration: parseInt(e.target.value) || undefined })}
                placeholder="300"
              />
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <LegalButton
              variant="ghost"
              onClick={() => {
                setShowNewCommModal(false);
                resetForm();
              }}
              className="flex-1"
            >
              Cancel
            </LegalButton>
            <LegalButton
              variant="primary"
              onClick={createCommunication}
              className="flex-1"
            >
              Log Communication
            </LegalButton>
          </div>
        </div>
      </LegalModal>

      {/* Detail Modal */}
      {selectedComm && (
        <LegalModal
          isOpen={showDetailModal}
          onClose={() => {
            setShowDetailModal(false);
            setSelectedComm(null);
          }}
          title="Communication Details"
          size="lg"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                {React.createElement(getTypeIcon(selectedComm.type), {
                  className: 'w-6 h-6 text-[var(--lf-primary)]'
                })}
                <div>
                  <p className="font-medium text-[var(--lf-text-primary)]">{selectedComm.subject}</p>
                  <p className="text-xs text-[var(--lf-text-muted)]">
                    {formatDateTime(selectedComm.communicatedAt)}
                  </p>
                </div>
              </div>
              {selectedComm.aiSentiment && (
                <LegalBadge variant={getSentimentColor(selectedComm.aiSentiment) as any}>
                  {selectedComm.aiSentiment}
                </LegalBadge>
              )}
            </div>

            <div className="border-t border-[var(--lf-border)] pt-4">
              <p className="text-sm text-[var(--lf-text-secondary)] whitespace-pre-wrap">
                {selectedComm.body}
              </p>
            </div>

            {selectedComm.aiSummary && (
              <div className="border-t border-[var(--lf-border)] pt-4">
                <div className="flex items-center gap-2 mb-2">
                  <Sparkles className="w-4 h-4 text-[var(--lf-accent)]" />
                  <p className="text-sm font-medium text-[var(--lf-text-primary)]">AI Summary</p>
                </div>
                <p className="text-sm text-[var(--lf-text-secondary)]">{selectedComm.aiSummary}</p>
              </div>
            )}

            {selectedComm.aiActionItems && selectedComm.aiActionItems.length > 0 && (
              <div className="border-t border-[var(--lf-border)] pt-4">
                <p className="text-sm font-medium text-[var(--lf-text-primary)] mb-2">Action Items</p>
                <ul className="space-y-2">
                  {selectedComm.aiActionItems.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-[var(--lf-success)] mt-0.5" />
                      <span className="text-sm text-[var(--lf-text-secondary)]">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex gap-3 pt-4 border-t border-[var(--lf-border)]">
              <LegalButton
                variant="secondary"
                leftIcon={<Sparkles className="w-4 h-4" />}
                onClick={() => analyzeCommunication(selectedComm.id)}
                className="flex-1"
              >
                Analyze with AI
              </LegalButton>
              <LegalButton
                variant="danger"
                onClick={() => deleteCommunication(selectedComm.id)}
              >
                Delete
              </LegalButton>
            </div>
          </div>
        </LegalModal>
      )}
    </div>
  );
};

export default CommunicationsList;
