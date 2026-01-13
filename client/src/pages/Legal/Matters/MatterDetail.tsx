/**
 * LegalFlo - Matter Detail Page
 * Detailed view of a single matter with tabs
 */

import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Plus, Clock, FileText, Calendar, DollarSign, MessageSquare, StickyNote } from 'lucide-react';
import { LegalButton } from '@/components/legal/ui/LegalButton';
import { LegalCard, LegalCardHeader, LegalCardTitle, LegalCardContent } from '@/components/legal/ui/LegalCard';
import { LegalTabs, LegalTabPanel } from '@/components/legal/ui/LegalTabs';
import { MatterStatusBadge } from '@/components/legal/domain/MatterStatusBadge';
import { MatterWorkflow } from '@/components/legal/domain/MatterWorkflow';
import { DeadlineIndicator } from '@/components/legal/domain/DeadlineIndicator';
import { LegalBadge } from '@/components/legal/ui/LegalBadge';
import { LegalEmptyState } from '@/components/legal/ui/LegalEmptyState';
import { Matter, MatterStatus } from '@/types/legal';
import { formatDate, formatCurrency, PracticeAreaConfig } from '@/lib/legalTheme';
import { useLegalSettings } from '@/contexts/LegalSettingsContext';
import { useToastActions } from '@/components/legal/ui/LegalToast';
import { legalApi } from '@/services/legalApi';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { usePerformanceMonitor, useApiMonitor } from '@/hooks/usePerformanceMonitor';
import { getErrorMessage } from '@/lib/errorUtils';

// Tab Components
import { DocumentsTab } from '@/components/legal/matter-tabs/DocumentsTab';
import { TimeEntriesTab } from '@/components/legal/matter-tabs/TimeEntriesTab';
import { BillingTab } from '@/components/legal/matter-tabs/BillingTab';
import { DeadlinesTab } from '@/components/legal/matter-tabs/DeadlinesTab';
import { CommunicationsTab } from '@/components/legal/matter-tabs/CommunicationsTab';
import { NotesTab } from '@/components/legal/matter-tabs/NotesTab';

// ============================================================================
// MOCK DATA
// ============================================================================

const mockMatter: Matter = {
  matterId: 'm1',
  matterNumber: '2024-0001',
  clientId: 'c1',
  clientName: 'John Smith',
  title: 'Smith v. Jones - Personal Injury',
  description:
    'Auto accident case involving rear-end collision on I-95. Client sustained back injuries requiring ongoing medical treatment.',
  practiceArea: 'litigation',
  status: 'active',
  openDate: '2024-01-15',
  responsibleAttorney: 'Sarah Johnson',
  originatingAttorney: 'Sarah Johnson',
  billingType: 'contingency',
  contingencyPercentage: 33,
  relatedParties: [
    { partyId: 'p1', name: 'Michael Jones', role: 'Defendant' },
    { partyId: 'p2', name: 'Dr. Emily Williams', role: 'Expert Witness' },
  ],
  courtInfo: {
    courtName: 'Superior Court of California, Los Angeles County',
    caseNumber: 'BC-2024-123456',
    judge: 'Hon. Robert Martinez',
  },
  createdAt: '2024-01-15T10:00:00Z',
  updatedAt: '2024-12-15T14:30:00Z',
};

const mockDeadlines = [
  { id: '1', title: 'File Answer to Complaint', date: '2025-01-05', type: 'court-filing' },
  { id: '2', title: 'Complete Discovery Requests', date: '2025-01-15', type: 'discovery' },
  { id: '3', title: 'Motion for Summary Judgment Due', date: '2025-02-01', type: 'court-filing' },
];

// ============================================================================
// COMPONENT
// ============================================================================

export const MatterDetail: React.FC = () => {
  const { matterId } = useParams<{ matterId: string }>();
  const navigate = useNavigate();
  const { dataMode } = useLegalSettings();
  const { success: showSuccess, error: showError } = useToastActions();

  // Performance monitoring
  usePerformanceMonitor('MatterDetail', {
    trackRerenders: false,
    metadata: { matterId, dataMode },
  });

  // API performance monitoring
  const { measure: measureApi } = useApiMonitor();

  const [activeTab, setActiveTab] = useState('overview');
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [currentMatter, setCurrentMatter] = useState<Matter>(mockMatter);

  const tabs = [
    { id: 'overview', label: 'Overview', icon: <FileText className="w-4 h-4" /> },
    { id: 'documents', label: 'Documents', icon: <FileText className="w-4 h-4" />, badge: 12 },
    { id: 'time', label: 'Time Entries', icon: <Clock className="w-4 h-4" />, badge: 8 },
    { id: 'billing', label: 'Billing', icon: <DollarSign className="w-4 h-4" /> },
    { id: 'deadlines', label: 'Deadlines', icon: <Calendar className="w-4 h-4" />, badge: 3 },
    { id: 'communications', label: 'Communications', icon: <MessageSquare className="w-4 h-4" /> },
    { id: 'notes', label: 'Notes', icon: <StickyNote className="w-4 h-4" />, badge: 5 },
  ];

  const practiceAreaConfig = PracticeAreaConfig[currentMatter.practiceArea];

  // ============================================================================
  // KEYBOARD SHORTCUTS
  // ============================================================================

  useKeyboardShortcuts({
    // Go back to matters list
    'escape': () => navigate('/legal/matters'),

    // Tab navigation (7 tabs total)
    '1': () => setActiveTab('overview'),
    '2': () => setActiveTab('documents'),
    '3': () => setActiveTab('time'),
    '4': () => setActiveTab('billing'),
    '5': () => setActiveTab('deadlines'),
    '6': () => setActiveTab('communications'),
    '7': () => setActiveTab('notes'),
  }, {
    enabled: true,
    disableInInputs: true,
  });

  const handleStatusChange = async (newStatus: MatterStatus) => {
    if (!matterId) return;

    setIsUpdatingStatus(true);

    try {
      const response = await measureApi(
        'update-matter-status',
        () => legalApi.updateMatterStatus(dataMode, matterId, newStatus),
        { matterId, newStatus }
      );

      if (response.success && response.data) {
        // Update local state with new status
        setCurrentMatter(prev => ({
          ...prev,
          status: newStatus,
          updatedAt: new Date().toISOString(),
        }));

        showSuccess(
          'Status Updated',
          `Matter status changed to ${newStatus}`
        );
      } else {
        showError('Error', response.error || 'Failed to update matter status');
      }
    } catch (error) {
      const errorMessage = getErrorMessage(error);
      showError('Error', errorMessage);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Breadcrumb */}
      <div>
        <button
          onClick={() => navigate('/legal/matters')}
          className="flex items-center gap-2 text-sm text-[var(--lf-text-secondary)] hover:text-[var(--lf-primary)] transition-colors mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Matters
        </button>
      </div>

      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex-1">
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-3xl font-display font-bold text-[var(--lf-text-primary)]">{currentMatter.title}</h1>
            <MatterStatusBadge status={currentMatter.status} />
          </div>

          <div className="flex items-center gap-4 text-sm text-[var(--lf-text-secondary)]">
            <span className="font-mono text-[var(--lf-primary)]">#{currentMatter.matterNumber}</span>
            <span>•</span>
            <span>Client: {currentMatter.clientName}</span>
            <span>•</span>
            <span>Opened {formatDate(currentMatter.openDate)}</span>
          </div>
        </div>

        <div className="flex gap-3">
          <LegalButton variant="ghost" leftIcon={<Clock className="w-4 h-4" />}>
            Log Time
          </LegalButton>
          <LegalButton variant="ghost" leftIcon={<FileText className="w-4 h-4" />}>
            Add Document
          </LegalButton>
          <LegalButton variant="primary" leftIcon={<Plus className="w-4 h-4" />}>
            Quick Action
          </LegalButton>
        </div>
      </div>

      {/* Tabs */}
      <LegalTabs tabs={tabs} activeTab={activeTab} onTabChange={setActiveTab}>
        {/* Overview Tab */}
        <LegalTabPanel tabId="overview" activeTab={activeTab}>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Matter Details */}
              <LegalCard>
                <LegalCardHeader>
                  <LegalCardTitle>Matter Details</LegalCardTitle>
                </LegalCardHeader>
                <LegalCardContent>
                  <div className="space-y-4">
                    <div>
                      <label className="text-xs text-[var(--lf-text-muted)] uppercase tracking-wide">Description</label>
                      <p className="text-sm text-[var(--lf-text-primary)] mt-1 legal-content">{currentMatter.description}</p>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs text-[var(--lf-text-muted)] uppercase tracking-wide">Practice Area</label>
                        <div className="mt-1">
                          <LegalBadge variant="ghost">
                            <span>{practiceAreaConfig.icon}</span>
                            <span>{practiceAreaConfig.label}</span>
                          </LegalBadge>
                        </div>
                      </div>

                      <div>
                        <label className="text-xs text-[var(--lf-text-muted)] uppercase tracking-wide">Billing Type</label>
                        <p className="text-sm text-[var(--lf-text-primary)] mt-1">
                          {currentMatter.billingType === 'contingency' &&
                            `Contingency (${currentMatter.contingencyPercentage}%)`}
                          {currentMatter.billingType === 'hourly' &&
                            `Hourly (${formatCurrency(currentMatter.billingRate || 0)}/hr)`}
                          {currentMatter.billingType === 'flat-fee' &&
                            `Flat Fee (${formatCurrency(currentMatter.flatFeeAmount || 0)})`}
                        </p>
                      </div>

                      <div>
                        <label className="text-xs text-[var(--lf-text-muted)] uppercase tracking-wide">
                          Responsible Attorney
                        </label>
                        <p className="text-sm text-[var(--lf-text-primary)] mt-1">{currentMatter.responsibleAttorney}</p>
                      </div>

                      <div>
                        <label className="text-xs text-[var(--lf-text-muted)] uppercase tracking-wide">
                          Originating Attorney
                        </label>
                        <p className="text-sm text-[var(--lf-text-primary)] mt-1">{currentMatter.originatingAttorney}</p>
                      </div>
                    </div>
                  </div>
                </LegalCardContent>
              </LegalCard>

              {/* Matter Workflow */}
              <LegalCard>
                <LegalCardContent>
                  <MatterWorkflow
                    currentStatus={currentMatter.status}
                    onStatusChange={handleStatusChange}
                    disabled={isUpdatingStatus}
                  />
                </LegalCardContent>
              </LegalCard>

              {/* Court Information */}
              {currentMatter.courtInfo && (
                <LegalCard>
                  <LegalCardHeader>
                    <LegalCardTitle>Court Information</LegalCardTitle>
                  </LegalCardHeader>
                  <LegalCardContent>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="text-xs text-[var(--lf-text-muted)] uppercase tracking-wide">Court</label>
                        <p className="text-sm text-[var(--lf-text-primary)] mt-1">{currentMatter.courtInfo.courtName}</p>
                      </div>

                      <div>
                        <label className="text-xs text-[var(--lf-text-muted)] uppercase tracking-wide">Case Number</label>
                        <p className="text-sm font-mono text-[var(--lf-primary)] mt-1">{currentMatter.courtInfo.caseNumber}</p>
                      </div>

                      <div>
                        <label className="text-xs text-[var(--lf-text-muted)] uppercase tracking-wide">Judge</label>
                        <p className="text-sm text-[var(--lf-text-primary)] mt-1">{currentMatter.courtInfo.judge}</p>
                      </div>
                    </div>
                  </LegalCardContent>
                </LegalCard>
              )}

              {/* Related Parties */}
              {currentMatter.relatedParties && currentMatter.relatedParties.length > 0 && (
                <LegalCard>
                  <LegalCardHeader>
                    <LegalCardTitle>Related Parties</LegalCardTitle>
                  </LegalCardHeader>
                  <LegalCardContent>
                    <div className="space-y-3">
                      {currentMatter.relatedParties.map(party => (
                        <div
                          key={party.partyId}
                          className="flex items-center justify-between p-3 rounded-lg bg-[var(--lf-surface-raised)]"
                        >
                          <div>
                            <p className="text-sm font-medium text-[var(--lf-text-primary)]">{party.name}</p>
                            <p className="text-xs text-[var(--lf-text-muted)] mt-0.5">{party.role}</p>
                          </div>
                          {party.contactInfo && (
                            <p className="text-xs text-[var(--lf-text-secondary)]">{party.contactInfo}</p>
                          )}
                        </div>
                      ))}
                    </div>
                  </LegalCardContent>
                </LegalCard>
              )}
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Upcoming Deadlines */}
              <LegalCard variant="premium">
                <LegalCardHeader>
                  <LegalCardTitle>Upcoming Deadlines</LegalCardTitle>
                </LegalCardHeader>
                <LegalCardContent>
                  <div className="space-y-2">
                    {mockDeadlines.map(deadline => (
                      <DeadlineIndicator key={deadline.id} deadline={deadline.date} title={deadline.title} />
                    ))}
                  </div>
                </LegalCardContent>
              </LegalCard>

              {/* Quick Stats */}
              <LegalCard>
                <LegalCardHeader>
                  <LegalCardTitle>Quick Stats</LegalCardTitle>
                </LegalCardHeader>
                <LegalCardContent>
                  <div className="space-y-4">
                    <div>
                      <p className="text-xs text-[var(--lf-text-muted)] uppercase tracking-wide">Total Time Logged</p>
                      <p className="text-2xl font-bold text-[var(--lf-text-primary)] mt-1">45.5 hrs</p>
                    </div>

                    <div>
                      <p className="text-xs text-[var(--lf-text-muted)] uppercase tracking-wide">Unbilled Amount</p>
                      <p className="text-2xl font-bold text-[var(--lf-accent)] mt-1">{formatCurrency(15925)}</p>
                    </div>

                    <div>
                      <p className="text-xs text-[var(--lf-text-muted)] uppercase tracking-wide">Documents</p>
                      <p className="text-2xl font-bold text-[var(--lf-text-primary)] mt-1">12</p>
                    </div>
                  </div>
                </LegalCardContent>
              </LegalCard>
            </div>
          </div>
        </LegalTabPanel>

        {/* Documents Tab */}
        <LegalTabPanel tabId="documents" activeTab={activeTab}>
          <DocumentsTab />
        </LegalTabPanel>

        {/* Time Entries Tab */}
        <LegalTabPanel tabId="time" activeTab={activeTab}>
          <TimeEntriesTab />
        </LegalTabPanel>

        {/* Billing Tab */}
        <LegalTabPanel tabId="billing" activeTab={activeTab}>
          <BillingTab />
        </LegalTabPanel>

        {/* Deadlines Tab */}
        <LegalTabPanel tabId="deadlines" activeTab={activeTab}>
          <DeadlinesTab />
        </LegalTabPanel>

        {/* Communications Tab */}
        <LegalTabPanel tabId="communications" activeTab={activeTab}>
          <CommunicationsTab />
        </LegalTabPanel>

        {/* Notes Tab */}
        <LegalTabPanel tabId="notes" activeTab={activeTab}>
          <NotesTab />
        </LegalTabPanel>
      </LegalTabs>
    </div>
  );
};
