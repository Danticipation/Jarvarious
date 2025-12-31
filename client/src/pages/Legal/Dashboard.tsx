/**
 * LegalFlow - Dashboard Page
 * Main landing page with metrics, AI insights, and quick actions
 */

import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Scale, Users, DollarSign, Clock, AlertCircle, Plus, Sparkles, TrendingUp, FileText, Calendar, Landmark } from 'lucide-react';
import { LegalButton } from '@/components/legal/ui/LegalButton';
import { LegalCard } from '@/components/legal/ui/LegalCard';
import { LegalModal } from '@/components/legal/ui/LegalModal';
import { LegalMetricsCard } from '@/components/legal/widgets/LegalMetricsCard';
import { TimeEntryForm } from '@/components/legal/forms/TimeEntryForm';
import { LegalChart } from '@/components/legal/widgets/LegalChart';
import { LegalBadge } from '@/components/legal/ui/LegalBadge';
import { LegalSkeleton } from '@/components/legal/ui/LegalSkeleton';
import { useLegalSettings } from '@/contexts/LegalSettingsContext';
import { legalApi, DashboardStats } from '@/services/legalApi';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/legalTheme';
import { AICopilot } from '@/components/legal/widgets/AICopilot';
import { useAISuggestions } from '@/hooks/legal/useAISuggestions';
import '@/styles/legal.css';

// Mock data for charts
const revenueData = [
  { name: 'Oct', value: 42000 },
  { name: 'Nov', value: 48000 },
  { name: 'Dec', value: 55000 },
];

const matterStatusData = [
  { name: 'Active', value: 24 },
  { name: 'Pending', value: 8 },
  { name: 'Closed', value: 16 },
];

// ============================================================================
// COMPONENT
// ============================================================================

export const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { dataMode } = useLegalSettings();
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Modal state
  const [showTimeEntryModal, setShowTimeEntryModal] = useState(false);

  const today = new Date();
  const userName = 'Attorney'; // Could be fetched from user context

  // AI Copilot
  const { suggestions: aiSuggestions, loading: aiLoading } = useAISuggestions({
    page: 'dashboard',
    data: stats,
  });

  // Fetch dashboard stats from API
  const fetchDashboardStats = async () => {
    setLoading(true);
    setError(null);

    const response = await legalApi.getDashboardStats(dataMode);

    if (response.success && response.data) {
      setStats(response.data);
    } else {
      setError(response.error || 'Failed to load dashboard data');
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchDashboardStats();
  }, [dataMode]);

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold text-[var(--legal-text-primary)]">
            Good {today.getHours() < 12 ? 'Morning' : today.getHours() < 18 ? 'Afternoon' : 'Evening'}, {userName}
          </h1>
          <p className="text-[var(--legal-text-secondary)] mt-1">
            {today.toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </p>
        </div>

        {/* Quick Actions - Per prompt: New Matter, Log Time, New Client */}
        <div className="flex gap-3">
          <LegalButton
            variant="primary"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={() => navigate('/legal/matters?action=new')}
          >
            New Matter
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
            New Client
          </LegalButton>
        </div>
      </div>

      {/* AI Insights Banner */}
      <LegalCard variant="premium" padding="md" className="border-[var(--legal-accent)]">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-[var(--legal-accent)]/20 rounded-lg">
            <Sparkles className="w-8 h-8 text-[var(--legal-accent)]" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-semibold text-[var(--legal-text-primary)] mb-2 flex items-center gap-2">
              AI Practice Insights
            </h3>
            <p className="text-[var(--legal-text-secondary)] text-sm mb-3">
              Your practice is performing 15% above target this month. Review time is trending down, and client satisfaction scores are at an all-time high.
            </p>
            <div className="flex gap-3">
              <LegalBadge variant="success" size="sm">
                <TrendingUp className="w-3 h-3" />
                Revenue +15%
              </LegalBadge>
              <LegalBadge variant="primary" size="sm">
                <Users className="w-3 h-3" />
                Client NPS: 92
              </LegalBadge>
              <LegalBadge variant="premium" size="sm">
                <Clock className="w-3 h-3" />
                Efficiency +8%
              </LegalBadge>
            </div>
          </div>
        </div>
      </LegalCard>

      {/* Critical Deadlines Alert */}
      <LegalCard variant="danger" padding="md">
        <div className="flex items-start gap-4">
          <AlertCircle className="w-6 h-6 text-[var(--legal-error)] flex-shrink-0 mt-1" />
          <div className="flex-1">
            <h2 className="text-lg font-semibold text-[var(--legal-text-primary)] mb-2">Critical Deadlines</h2>
            <p className="text-[var(--legal-text-secondary)] text-sm mb-3">You have 3 deadlines due in the next 7 days</p>
            <div className="space-y-2">
              <div className="flex items-center justify-between p-3 rounded-lg bg-[var(--legal-error)]/10 border-l-4 border-[var(--legal-error)]">
                <span className="font-medium text-[var(--legal-text-primary)]">Motion to Dismiss - Smith v. Jones</span>
                <LegalBadge variant="urgent" size="sm">Due in 2 days</LegalBadge>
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
          <h3 className="text-lg font-semibold text-[var(--legal-text-primary)] mb-4">Monthly Revenue Trend</h3>
          <LegalChart type="area" data={revenueData} height={250} />
        </LegalCard>

        <LegalCard padding="md">
          <h3 className="text-lg font-semibold text-[var(--legal-text-primary)] mb-4">Matter Status Distribution</h3>
          <LegalChart type="donut" data={matterStatusData} height={250} showLegend />
        </LegalCard>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Time Entries */}
        <LegalCard padding="md">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-semibold text-[var(--legal-text-primary)]">Recent Time Entries</h2>
            <Link to="/legal/billing" className="text-sm text-[var(--legal-primary)] hover:underline">
              View All →
            </Link>
          </div>
          <div className="space-y-3">
            {stats && stats.recentActivity && stats.recentActivity.filter(a => a.type === 'timeEntry').length > 0 ? (
              stats.recentActivity
                .filter(a => a.type === 'timeEntry')
                .slice(0, 3)
                .map(activity => (
                  <div key={activity.id} className="flex items-center justify-between p-3 rounded-lg bg-[var(--legal-surface-raised)] hover:bg-[var(--legal-surface-hover)] transition-colors cursor-pointer">
                    <div>
                      <p className="text-sm font-medium text-[var(--legal-text-primary)]">{activity.title}</p>
                      <p className="text-xs text-[var(--legal-text-muted)] mt-1">{formatDateTime(activity.timestamp)}</p>
                    </div>
                    <Clock className="w-4 h-4 text-[var(--legal-accent)]" />
                  </div>
                ))
            ) : (
              <div className="text-center py-8">
                <Clock className="w-12 h-12 text-[var(--legal-text-muted)] mx-auto mb-3 opacity-50" />
                <p className="text-sm text-[var(--legal-text-muted)]">No recent time entries</p>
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
            <h2 className="text-xl font-semibold text-[var(--legal-text-primary)]">Recent Activity</h2>
            <Link to="/legal/matters" className="text-sm text-[var(--legal-primary)] hover:underline">
              View All →
            </Link>
          </div>
          <div className="space-y-3">
            {stats && stats.recentActivity && stats.recentActivity.length > 0 ? (
              stats.recentActivity.slice(0, 3).map(activity => (
                <div key={activity.id} className="flex items-center justify-between p-3 rounded-lg bg-[var(--legal-surface-raised)] hover:bg-[var(--legal-surface-hover)] transition-colors cursor-pointer">
                  <div>
                    <p className="text-sm font-medium text-[var(--legal-text-primary)]">{activity.title}</p>
                    <p className="text-xs text-[var(--legal-text-muted)] mt-1">{activity.description}</p>
                    <p className="text-xs text-[var(--legal-text-muted)] mt-1">{formatDateTime(activity.timestamp)}</p>
                  </div>
                  <LegalBadge variant="default" size="sm">{activity.type}</LegalBadge>
                </div>
              ))
            ) : (
              <div className="text-center py-8">
                <FileText className="w-12 h-12 text-[var(--legal-text-muted)] mx-auto mb-3 opacity-50" />
                <p className="text-sm text-[var(--legal-text-muted)]">No recent activity</p>
                <p className="text-xs text-[var(--legal-text-muted)] mt-2">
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
