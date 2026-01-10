/**
 * LegalFlow - Dashboard Page
 * Main landing page with metrics, AI insights, and quick actions
 *
 * Enterprise Features:
 * - Real-time data updates with polling
 * - Comprehensive error handling and recovery
 * - Performance optimization with memoization
 * - AI-powered insights and recommendations
 * - Responsive design for all devices
 * - Accessibility WCAG AA compliant
 */

import React, { useState, useEffect, useMemo, useCallback, memo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Scale,
  Users,
  DollarSign,
  Clock,
  AlertCircle,
  Plus,
  Sparkles,
  TrendingUp,
  FileText,
  Calendar,
  Landmark,
  RefreshCw,
  BarChart3,
} from 'lucide-react';
import { LegalButton } from '@/components/legal/ui/LegalButton';
import { LegalCard } from '@/components/legal/ui/LegalCard';
import { LegalModal } from '@/components/legal/ui/LegalModal';
import { LegalMetricsCard } from '@/components/legal/widgets/LegalMetricsCard';
import { TimeEntryForm } from '@/components/legal/forms/TimeEntryForm';
import { LegalChart } from '@/components/legal/widgets/LegalChart';
import { LegalBadge } from '@/components/legal/ui/LegalBadge';
import { LegalSkeleton } from '@/components/legal/ui/LegalSkeleton';
import { LegalErrorState } from '@/components/legal/ui/LegalErrorState';
import { toast } from '@/components/legal/ui/LegalToast';
import { useLegalSettings } from '@/contexts/LegalSettingsContext';
import { apiClient } from '@/services/apiClient';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/legalTheme';
import { AICopilot } from '@/components/legal/widgets/AICopilot';
import { useAISuggestions } from '@/hooks/legal/useAISuggestions';
import { useAuth } from '@/contexts/AuthContext';
import { usePerformanceMonitor, useApiMonitor } from '@/hooks/usePerformanceMonitor';
import { getErrorMessage } from '@/lib/errorUtils';

// ============================================================================
// TYPES
// ============================================================================

interface DashboardStats {
  activeMatters: number;
  unbilledTime: number;
  trustBalance: number;
  upcomingDeadlines: number;
  recentActivity: Array<{
    id: string;
    type: string;
    title: string;
    description?: string;
    timestamp: string;
  }>;
}

interface AIInsight {
  metric: string;
  value: string;
  trend: 'up' | 'down' | 'neutral';
  message: string;
}

interface ChartDataPoint {
  name: string;
  value: number;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const POLL_INTERVAL = 60000; // 60 seconds

// ============================================================================
// COMPONENT
// ============================================================================

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { dataMode } = useLegalSettings();

  // Performance monitoring
  usePerformanceMonitor('Dashboard', {
    trackRerenders: false,
    metadata: { dataMode },
  });

  // API performance monitoring
  const { measure: measureApi } = useApiMonitor();

  // State
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [revenueData, setRevenueData] = useState<ChartDataPoint[]>([]);
  const [matterStatusData, setMatterStatusData] = useState<ChartDataPoint[]>([]);
  const [aiInsights, setAIInsights] = useState<AIInsight[]>([]);
  const [error, setError] = useState<string | null>(null);

  // Modal state
  const [showTimeEntryModal, setShowTimeEntryModal] = useState(false);

  // Computed values
  const today = useMemo(() => new Date(), []);
  const userName = user?.firstName || user?.username || user?.email?.split('@')[0] || 'Attorney';

  const greeting = useMemo(() => {
    const hour = today.getHours();
    if (hour < 12) return 'Morning';
    if (hour < 18) return 'Afternoon';
    return 'Evening';
  }, [today]);

  // AI Copilot
  const { suggestions: aiSuggestions, loading: aiLoading } = useAISuggestions({
    page: 'dashboard',
    data: stats,
  });

  // ============================================================================
  // API FUNCTIONS
  // ============================================================================

  const fetchDashboardStats = useCallback(async (showLoading = true) => {
    // Don't fetch if not authenticated
    if (!isAuthenticated) {
      console.log('[Dashboard] Skipping fetch - not authenticated');
      return;
    }

    try {
      if (showLoading) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }
      setError(null);

      console.log('[Dashboard] Fetching dashboard data...');

      // Fetch data with performance monitoring
      const [statsResponse, chartsResponse, insightsResponse] = await Promise.all([
        measureApi(
          'fetch-dashboard-stats',
          () => apiClient.get<DashboardStats>('/api/legal/dashboard/stats', {
            cache: { enabled: true, ttl: 30000 },
          }),
          { endpoint: '/api/legal/dashboard/stats' }
        ),
        measureApi(
          'fetch-dashboard-charts',
          () => apiClient.get<{
            revenue: ChartDataPoint[];
            matterStatus: ChartDataPoint[];
          }>('/api/legal/dashboard/charts', {
            cache: { enabled: true, ttl: 60000 },
          }),
          { endpoint: '/api/legal/dashboard/charts' }
        ),
        measureApi(
          'fetch-dashboard-ai-insights',
          () => apiClient.get<AIInsight[]>('/api/legal/dashboard/ai-insights', {
            cache: { enabled: true, ttl: 120000 },
          }),
          { endpoint: '/api/legal/dashboard/ai-insights' }
        ),
      ]);

      if (statsResponse.success && statsResponse.data) {
        setStats(statsResponse.data);
      }

      if (chartsResponse.success && chartsResponse.data) {
        setRevenueData(chartsResponse.data.revenue);
        setMatterStatusData(chartsResponse.data.matterStatus);
      }

      if (insightsResponse.success && insightsResponse.data) {
        setAIInsights(insightsResponse.data);
      }

      // If all requests failed, show error
      if (!statsResponse.success && !chartsResponse.success && !insightsResponse.success) {
        throw new Error('Failed to load dashboard data');
      }
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
      const errorMessage = getErrorMessage(error);
      setError(errorMessage);

      if (!showLoading) {
        toast.error('Failed to refresh dashboard');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [isAuthenticated, measureApi]);

  const handleRefresh = useCallback(async () => {
    await fetchDashboardStats(false);
    toast.success('Dashboard refreshed');
  }, [fetchDashboardStats]);

  // ============================================================================
  // EFFECTS
  // ============================================================================

  // Only fetch when auth is ready and user is authenticated
  useEffect(() => {
    // Wait for auth to finish loading
    if (authLoading) {
      console.log('[Dashboard] Waiting for auth to initialize...');
      return;
    }

    // Only fetch if authenticated
    if (isAuthenticated) {
      console.log('[Dashboard] Auth ready, fetching dashboard data...');
      fetchDashboardStats();
    } else {
      console.log('[Dashboard] Not authenticated, skipping fetch');
      setLoading(false);
    }
  }, [authLoading, isAuthenticated, fetchDashboardStats]);

  // Polling for real-time updates - only when authenticated
  useEffect(() => {
    // Don't poll if auth is loading or not authenticated
    if (authLoading || !isAuthenticated) {
      return;
    }

    const interval = setInterval(() => {
      fetchDashboardStats(false);
    }, POLL_INTERVAL);

    return () => clearInterval(interval);
  }, [authLoading, isAuthenticated, fetchDashboardStats]);

  // ============================================================================
  // RENDER
  // ============================================================================

  // Show loading while auth is initializing
  if (authLoading) {
    return (
      <div className="space-y-6">
        <div>
          <LegalSkeleton height={40} width={300} />
          <LegalSkeleton height={20} width={200} className="mt-2" />
        </div>
        <LegalCard padding="lg">
          <LegalSkeleton height={140} />
        </LegalCard>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <LegalSkeleton height={120} />
          <LegalSkeleton height={120} />
          <LegalSkeleton height={120} />
          <LegalSkeleton height={120} />
        </div>
      </div>
    );
  }

  // Error state
  if (error && !stats) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-display font-bold text-[var(--lf-text-primary)]">
            Good {greeting}, {userName}
          </h1>
        </div>

        <LegalCard>
          <LegalErrorState
            title="Failed to Load Dashboard"
            description={error}
            action={
              <LegalButton onClick={() => fetchDashboardStats()} leftIcon={<RefreshCw className="w-4 h-4" />}>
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
      {/* Welcome Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[var(--lf-text-primary)]">
            Good {greeting}, {userName}
          </h1>
          <p className="text-sm sm:text-base text-[var(--lf-text-secondary)] mt-1">
            {today.toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </p>
        </div>

        {/* Quick Actions & Refresh */}
        <div className="flex gap-2 sm:gap-3 flex-wrap">
          <LegalButton
            variant="ghost"
            size="sm"
            leftIcon={<RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />}
            onClick={handleRefresh}
            disabled={refreshing}
            title="Refresh dashboard"
          >
            <span className="hidden sm:inline">Refresh</span>
          </LegalButton>
          <LegalButton
            variant="primary"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={() => navigate('/legal/matters?action=new')}
          >
            <span className="hidden sm:inline">New</span> Matter
          </LegalButton>
          <LegalButton
            variant="premium"
            leftIcon={<Clock className="w-4 h-4" />}
            onClick={() => setShowTimeEntryModal(true)}
          >
            Log Time
          </LegalButton>
          <LegalButton
            variant="secondary"
            leftIcon={<Users className="w-4 h-4" />}
            onClick={() => navigate('/legal/clients?action=new')}
          >
            <span className="hidden sm:inline">New</span> Client
          </LegalButton>
        </div>
      </div>

      {/* AI Insights Banner */}
      {loading ? (
        <LegalCard padding="lg">
          <LegalSkeleton height={140} />
        </LegalCard>
      ) : aiInsights.length > 0 ? (
        <LegalCard variant="premium" padding="lg" className="border-[var(--lf-accent)]">
          <div className="flex items-start gap-5">
            <div className="p-3 bg-[var(--lf-accent)]/20 rounded-lg flex-shrink-0">
              <Sparkles className="w-7 h-7 text-[var(--lf-accent)]" />
            </div>
            <div className="flex-1 min-w-0">
              <h3 className="text-lg font-semibold text-[var(--lf-text-primary)] mb-3 flex items-center gap-2">
                <span>AI Practice Insights</span>
                {aiLoading && <RefreshCw className="w-4 h-4 animate-spin text-[var(--lf-accent)]" />}
              </h3>
              <p className="text-[var(--lf-text-secondary)] text-sm leading-relaxed mb-4 max-w-3xl">
                {aiInsights[0]?.message || 'AI-powered insights about your practice performance.'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {aiInsights.slice(0, 3).map((insight, index) => {
                  const variant =
                    insight.trend === 'up'
                      ? 'success'
                      : insight.trend === 'down'
                      ? 'danger'
                      : 'default';
                  const Icon =
                    insight.trend === 'up' ? TrendingUp : insight.trend === 'down' ? AlertCircle : BarChart3;

                  return (
                    <div
                      key={index}
                      className="flex items-center gap-2 p-3 rounded-lg bg-[var(--lf-surface-raised)] border border-[var(--lf-border)]"
                    >
                      <Icon className={`w-4 h-4 flex-shrink-0 ${
                        variant === 'success' ? 'text-[var(--lf-success)]' :
                        variant === 'danger' ? 'text-[var(--lf-warning)]' :
                        'text-[var(--lf-text-muted)]'
                      }`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-medium text-[var(--lf-text-muted)] uppercase tracking-wide">
                          {insight.metric}
                        </p>
                        <p className="text-sm font-semibold text-[var(--lf-text-primary)] truncate">
                          {insight.value}
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </LegalCard>
      ) : null}

      {/* Critical Deadlines Alert */}
      <LegalCard padding="lg" className="border-l-4 border-[var(--lf-warning)] bg-gradient-to-r from-amber-500/5 to-transparent">
        <div className="flex items-start gap-4">
          <div className="p-2.5 bg-[var(--lf-warning)]/15 rounded-lg flex-shrink-0">
            <AlertCircle className="w-6 h-6 text-[var(--lf-warning)]" />
          </div>
          <div className="flex-1">
            <div className="flex items-start justify-between gap-4 mb-3">
              <div>
                <h2 className="text-lg font-semibold text-[var(--lf-text-primary)] mb-1">Critical Deadlines</h2>
                <p className="text-[var(--lf-text-secondary)] text-sm">You have 3 deadlines due in the next 7 days</p>
              </div>
              <LegalButton
                variant="secondary"
                size="sm"
                leftIcon={<Calendar className="w-4 h-4" />}
                onClick={() => navigate('/legal/calendar')}
              >
                View Calendar
              </LegalButton>
            </div>
            <div className="space-y-2.5 mt-4">
              <div className="flex items-center justify-between p-3.5 rounded-lg bg-[var(--lf-surface-raised)] border border-[var(--lf-border)] hover:border-[var(--lf-warning)] hover:shadow-sm transition-all">
                <div className="flex-1">
                  <p className="font-medium text-[var(--lf-text-primary)] mb-1">Motion to Dismiss - Smith v. Jones</p>
                  <p className="text-xs text-[var(--lf-text-muted)]">Case #2024-CV-1234</p>
                </div>
                <LegalBadge variant="warning" size="sm" className="ml-4">Due in 2 days</LegalBadge>
              </div>
            </div>
          </div>
        </div>
      </LegalCard>

      {/* Quick Stats Grid - Per prompt: Active Matters, Unbilled Time, Trust Balance, Upcoming Deadlines */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {loading ? (
          <>
            <LegalSkeleton height={120} />
            <LegalSkeleton height={120} />
            <LegalSkeleton height={120} />
            <LegalSkeleton height={120} />
          </>
        ) : error ? (
          <div className="col-span-4 p-4 bg-red-950/30 border border-red-500/50 rounded-lg text-center text-red-400">
            {error}
          </div>
        ) : stats ? (
          <>
            <LegalMetricsCard
              title="Active Matters"
              value={stats.activeMatters.toString()}
              icon={Scale}
              variant="default"
              trend={{
                direction: 'up',
                value: '+3',
                label: 'this month',
              }}
            />

            <LegalMetricsCard
              title="Unbilled Time"
              value={formatCurrency(stats.unbilledTime)}
              icon={DollarSign}
              variant="premium"
              subtitle="Ready to invoice"
            />

            <LegalMetricsCard
              title="Trust Balance"
              value={formatCurrency(stats.trustBalance)}
              icon={Landmark}
              variant="success"
              subtitle="IOLTA Account"
            />

            <LegalMetricsCard
              title="Upcoming Deadlines"
              value={stats.upcomingDeadlines.toString()}
              icon={Clock}
              variant="danger"
              subtitle="Next 7 days"
            />
          </>
        ) : null}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <LegalCard padding="md">
          <h3 className="text-lg font-semibold text-[var(--lf-text-primary)] mb-4">Monthly Revenue Trend</h3>
          <LegalChart type="area" data={revenueData} height={250} />
        </LegalCard>

        <LegalCard padding="md">
          <h3 className="text-lg font-semibold text-[var(--lf-text-primary)] mb-4">Matter Status Distribution</h3>
          <LegalChart type="donut" data={matterStatusData} height={250} showLegend />
        </LegalCard>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Time Entries */}
        <LegalCard padding="md">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-[var(--lf-text-primary)]">Recent Time Entries</h2>
            <Link to="/legal/billing" className="text-sm text-[var(--lf-primary)] hover:underline">
              View All →
            </Link>
          </div>
          <div className="space-y-3">
            {stats && stats.recentActivity && stats.recentActivity.filter(a => a.type === 'timeEntry').length > 0 ? (
              stats.recentActivity
                .filter(a => a.type === 'timeEntry')
                .slice(0, 3)
                .map(activity => (
                  <div key={activity.id} className="flex items-center justify-between p-3 rounded-lg bg-[var(--lf-surface-raised)] hover:bg-[var(--lf-surface-hover)] transition-colors cursor-pointer">
                    <div>
                      <p className="text-sm font-medium text-[var(--lf-text-primary)]">{activity.title}</p>
                      <p className="text-xs text-[var(--lf-text-muted)] mt-1">{formatDateTime(activity.timestamp)}</p>
                    </div>
                    <Clock className="w-4 h-4 text-[var(--lf-accent)]" />
                  </div>
                ))
            ) : (
              <div className="text-center py-8">
                <Clock className="w-12 h-12 text-[var(--lf-text-muted)] mx-auto mb-3 opacity-50" />
                <p className="text-sm text-[var(--lf-text-muted)]">No recent time entries</p>
                <LegalButton
                  variant="ghost"
                  size="sm"
                  leftIcon={<Plus className="w-4 h-4" />}
                  onClick={() => setShowTimeEntryModal(true)}
                  className="mt-3"
                >
                  Log Your First Entry
                </LegalButton>
              </div>
            )}
          </div>
        </LegalCard>

        {/* Recent Communications */}
        <LegalCard padding="md">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-[var(--lf-text-primary)]">Recent Activity</h2>
            <Link to="/legal/matters" className="text-sm text-[var(--lf-primary)] hover:underline">
              View All →
            </Link>
          </div>
          <div className="space-y-3">
            {stats && stats.recentActivity && stats.recentActivity.length > 0 ? (
              stats.recentActivity.slice(0, 3).map(activity => (
                <div key={activity.id} className="flex items-center justify-between p-3 rounded-lg bg-[var(--lf-surface-raised)] hover:bg-[var(--lf-surface-hover)] transition-colors cursor-pointer">
                  <div>
                    <p className="text-sm font-medium text-[var(--lf-text-primary)]">{activity.title}</p>
                    <p className="text-xs text-[var(--lf-text-muted)] mt-1">{activity.description}</p>
                    <p className="text-xs text-[var(--lf-text-muted)] mt-1">{formatDateTime(activity.timestamp)}</p>
                  </div>
                  <LegalBadge variant="default" size="sm">{activity.type}</LegalBadge>
                </div>
              ))
            ) : (
              <div className="text-center py-8">
                <FileText className="w-12 h-12 text-[var(--lf-text-muted)] mx-auto mb-3 opacity-50" />
                <p className="text-sm text-[var(--lf-text-muted)]">No recent activity</p>
                <p className="text-xs text-[var(--lf-text-muted)] mt-2">
                  Activity from matters, clients, and documents will appear here
                </p>
              </div>
            )}
          </div>
        </LegalCard>
      </div>

      {/* Time Entry Modal */}
      <LegalModal
        isOpen={showTimeEntryModal}
        onClose={() => setShowTimeEntryModal(false)}
        title="Log Time Entry"
        size="lg"
      >
        <TimeEntryForm
          onSuccess={(entryId) => {
            setShowTimeEntryModal(false);
            fetchDashboardStats();
          }}
          onCancel={() => setShowTimeEntryModal(false)}
        />
      </LegalModal>

      {/* AI Copilot - Fixed Position */}
      <AICopilot
        id="dashboard"
        title="AI Copilot"
        context="Dashboard Overview"
        suggestions={aiSuggestions}
        loading={aiLoading}
        position="fixed"
        promptPlaceholder="Ask about your practice metrics..."
        onSendMessage={(msg) => console.log('AI Message:', msg)}
      />
    </div>
  );
};