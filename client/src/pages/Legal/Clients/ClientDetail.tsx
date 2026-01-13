/**
 * LegalFlow - Client Detail Page
 * Comprehensive client view with all related data
 */

import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Mail,
  Phone,
  MapPin,
  Plus,
  FileText,
  Calendar,
  DollarSign,
  MessageSquare,
  Building,
  User,
  Edit,
  Shield,
  Clock,
  CheckCircle,
  AlertTriangle,
} from 'lucide-react';
import { LegalButton } from '@/components/legal/ui/LegalButton';
import { LegalCard, LegalCardHeader, LegalCardTitle, LegalCardContent } from '@/components/legal/ui/LegalCard';
import { LegalTabs, LegalTabPanel } from '@/components/legal/ui/LegalTabs';
import { LegalBadge } from '@/components/legal/ui/LegalBadge';
import { LegalTable, type LegalTableColumn } from '@/components/legal/ui/LegalTable';
import { LegalSkeleton } from '@/components/legal/ui/LegalSkeleton';
import { MatterStatusBadge } from '@/components/legal/domain/MatterStatusBadge';
import { useLegalSettings } from '@/contexts/LegalSettingsContext';
import { useToastActions } from '@/components/legal/ui/LegalToast';
import { legalApi } from '@/services/legalApi';
import { Client, Matter, MatterStatus } from '@/types/legal';
import { PracticeAreaConfig, formatCurrency, formatDate, formatDateTime } from '@/lib/legalTheme';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { usePerformanceMonitor, useApiMonitor } from '@/hooks/usePerformanceMonitor';
import { getErrorMessage } from '@/lib/errorUtils';

// ============================================================================
// MOCK DATA
// ============================================================================

const mockClient: Client = {
  clientId: 'c1',
  firstName: 'John',
  lastName: 'Smith',
  clientType: 'individual',
  email: 'john.smith@email.com',
  phone: '(555) 123-4567',
  address: {
    street1: '123 Main Street',
    street2: 'Apt 4B',
    city: 'Los Angeles',
    state: 'CA',
    zip: '90001',
  },
  portalAccess: true,
  trustBalance: 5000,
  activeMattersCount: 2,
  lastContact: '2024-12-15T00:00:00Z',
  conflictStatus: 'clear',
  createdAt: '2024-01-10T00:00:00Z',
  updatedAt: '2024-12-15T00:00:00Z',
};

const mockClientMatters: Matter[] = [
  {
    matterId: 'm1',
    matterNumber: '2024-0001',
    clientId: 'c1',
    clientName: 'John Smith',
    title: 'Smith v. Jones - Personal Injury',
    description: 'Auto accident case involving rear-end collision',
    practiceArea: 'litigation',
    status: 'active',
    openDate: '2024-01-15',
    responsibleAttorney: 'Sarah Johnson',
    originatingAttorney: 'Sarah Johnson',
    billingType: 'contingency',
    contingencyPercentage: 33,
    createdAt: '2024-01-15T10:00:00Z',
    updatedAt: '2024-12-15T14:30:00Z',
  },
  {
    matterId: 'm3',
    matterNumber: '2024-0003',
    clientId: 'c1',
    clientName: 'John Smith',
    title: 'Estate Planning - Smith Family Trust',
    description: 'Revocable living trust and estate planning',
    practiceArea: 'estate-planning',
    status: 'pending',
    openDate: '2024-03-10',
    responsibleAttorney: 'Sarah Johnson',
    originatingAttorney: 'Sarah Johnson',
    billingType: 'hourly',
    billingRate: 350,
    createdAt: '2024-03-10T13:00:00Z',
    updatedAt: '2024-12-18T16:45:00Z',
  },
];

const mockCommunications = [
  {
    id: '1',
    type: 'call',
    direction: 'outbound',
    date: '2024-12-23T14:30:00Z',
    duration: 25,
    subject: 'Case Update Discussion',
    summary: 'Discussed case progress, settlement options, and next steps with client.',
    sentiment: 'positive',
  },
  {
    id: '2',
    type: 'email',
    direction: 'inbound',
    date: '2024-12-20T10:15:00Z',
    subject: 'Question about court date',
    summary: 'Client inquiring about upcoming court appearance. Responded with details.',
    sentiment: 'neutral',
  },
  {
    id: '3',
    type: 'meeting',
    direction: 'outbound',
    date: '2024-12-15T13:00:00Z',
    duration: 60,
    subject: 'Initial Estate Planning Consultation',
    summary: 'Comprehensive consultation covering wills, trusts, and estate planning needs.',
    sentiment: 'positive',
  },
];

const mockInvoices = [
  {
    id: '1',
    invoiceNumber: 'INV-2024-00045',
    date: '2024-11-30',
    dueDate: '2024-12-30',
    status: 'paid',
    total: 3500,
    amountPaid: 3500,
    amountDue: 0,
  },
  {
    id: '2',
    invoiceNumber: 'INV-2024-00067',
    date: '2024-12-15',
    dueDate: '2025-01-14',
    status: 'sent',
    total: 2750,
    amountPaid: 0,
    amountDue: 2750,
  },
];

const mockTrustTransactions = [
  {
    id: '1',
    date: '2024-01-15',
    type: 'deposit',
    description: 'Initial retainer deposit',
    amount: 5000,
    balance: 5000,
  },
  {
    id: '2',
    date: '2024-02-01',
    type: 'withdrawal',
    description: 'Payment for legal services - INV-2024-00010',
    amount: -1500,
    balance: 3500,
  },
  {
    id: '3',
    date: '2024-03-15',
    type: 'deposit',
    description: 'Additional retainer',
    amount: 2000,
    balance: 5500,
  },
];

// ============================================================================
// COMPONENT
// ============================================================================

export const ClientDetail: React.FC = () => {
  const { clientId } = useParams<{ clientId: string }>();
  const navigate = useNavigate();
  const { dataMode } = useLegalSettings();
  const { error: showError } = useToastActions();

  // Performance monitoring
  usePerformanceMonitor('ClientDetail', {
    trackRerenders: false,
    metadata: { clientId, dataMode },
  });

  // API performance monitoring
  const { measure: measureApi } = useApiMonitor();

  const [activeTab, setActiveTab] = useState('overview');
  const [client, setClient] = useState<Client | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Fetch client data
  useEffect(() => {
    const fetchClient = async () => {
      if (!clientId) return;

      setLoading(true);
      setError(null);

      try {
        const response = await measureApi(
          'fetch-client-detail',
          () => legalApi.getClientById(dataMode, clientId),
          { clientId, dataMode }
        );

        if (response.success && response.data) {
          setClient(response.data);
        } else {
          const errorMsg = response.error || 'Failed to load client';
          setError(errorMsg);
          showError('Error', errorMsg);
        }
      } catch (error) {
        const errorMsg = getErrorMessage(error);
        setError(errorMsg);
        showError('Error', errorMsg);
      } finally {
        setLoading(false);
      }
    };

    fetchClient();
  }, [clientId, dataMode, showError, measureApi]);

  // ============================================================================
  // KEYBOARD SHORTCUTS
  // ============================================================================

  useKeyboardShortcuts({
    // Go back to clients list
    'escape': () => navigate('/legal/clients'),

    // Edit client (placeholder - would need modal/form)
    // 'cmd+e': () => console.log('Edit client'),

    // New matter (placeholder - would need modal)
    // 'cmd+n': () => console.log('New matter'),

    // Tab navigation
    '1': () => setActiveTab('overview'),
    '2': () => setActiveTab('matters'),
    '3': () => setActiveTab('documents'),
    '4': () => setActiveTab('communications'),
    '5': () => setActiveTab('billing'),
  }, {
    enabled: true,
    disableInInputs: true,
  });

  const tabs = [
    { id: 'overview', label: 'Overview', icon: <User className="w-4 h-4" /> },
    {
      id: 'matters',
      label: 'Matters',
      icon: <FileText className="w-4 h-4" />,
      badge: mockClientMatters.length,
    },
    { id: 'documents', label: 'Documents', icon: <FileText className="w-4 h-4" /> },
    { id: 'communications', label: 'Communications', icon: <MessageSquare className="w-4 h-4" />, badge: mockCommunications.length },
    { id: 'billing', label: 'Billing & Trust', icon: <DollarSign className="w-4 h-4" /> },
  ];

  // Table columns for matters
  const matterColumns: LegalTableColumn<Matter>[] = [
    {
      key: 'matterNumber',
      label: 'Matter #',
      sortable: true,
      width: '120px',
      render: value => <span className="font-mono text-[var(--lf-primary)] font-semibold">{value}</span>,
    },
    {
      key: 'title',
      label: 'Matter Title',
      sortable: true,
      render: value => <span className="text-[var(--lf-text-primary)]">{value}</span>,
    },
    {
      key: 'practiceArea',
      label: 'Practice Area',
      render: value => {
        const config = PracticeAreaConfig[value];
        return (
          <LegalBadge variant="ghost" size="sm">
            <span>{config.icon}</span>
            <span>{config.label}</span>
          </LegalBadge>
        );
      },
    },
    {
      key: 'status',
      label: 'Status',
      render: (value: MatterStatus) => <MatterStatusBadge status={value} size="sm" />,
    },
    {
      key: 'responsibleAttorney',
      label: 'Attorney',
      render: value => <span className="text-sm">{value}</span>,
    },
    {
      key: 'openDate',
      label: 'Opened',
      sortable: true,
      render: value => <span className="text-sm text-[var(--lf-text-muted)]">{formatDate(value)}</span>,
    },
  ];

  const getConflictBadge = (status: string) => {
    const variants = {
      clear: { variant: 'success' as const, label: 'Clear', icon: <CheckCircle className="w-3 h-3" /> },
      potential: { variant: 'warning' as const, label: 'Potential', icon: <AlertTriangle className="w-3 h-3" /> },
      conflict: { variant: 'danger' as const, label: 'Conflict', icon: <Shield className="w-3 h-3" /> },
    };
    const info = variants[status as keyof typeof variants] || variants.clear;
    return (
      <LegalBadge variant={info.variant} size="sm">
        {info.icon}
        {info.label}
      </LegalBadge>
    );
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <LegalSkeleton height={60} />
        <LegalSkeleton height={400} />
      </div>
    );
  }

  if (error || !client) {
    return (
      <div className="legal-card p-6">
        <div className="p-4 bg-red-950/30 border border-red-500/50 rounded-lg text-center text-red-400">
          {error || 'Client not found'}
        </div>
      </div>
    );
  }

  const clientName =
    client.clientType === 'individual'
      ? `${client.firstName} ${client.lastName}`
      : client.businessName || client.companyName;

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Breadcrumb */}
      <div>
        <button
          onClick={() => navigate('/legal/clients')}
          className="flex items-center gap-2 text-sm text-[var(--lf-text-secondary)] hover:text-[var(--lf-primary)] transition-colors mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Clients
        </button>
      </div>

      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start justify-between gap-4">
        <div className="flex flex-col sm:flex-row items-start gap-4 w-full sm:w-auto">
          <div className="p-3 sm:p-4 rounded-lg bg-[var(--lf-primary)]/20">
            {client.clientType === 'individual' ? (
              <User className="w-6 h-6 sm:w-8 sm:h-8 text-[var(--lf-primary)]" />
            ) : (
              <Building className="w-6 h-6 sm:w-8 sm:h-8 text-[var(--lf-primary)]" />
            )}
          </div>
          <div className="flex-1">
            <h1 className="text-2xl sm:text-3xl font-display font-bold text-[var(--lf-text-primary)]">{clientName}</h1>
            <div className="flex flex-wrap items-center gap-2 sm:gap-3 mt-2">
              <LegalBadge variant={client.clientType === 'individual' ? 'default' : 'premium'} size="sm">
                {client.clientType === 'individual' ? 'Individual' : 'Business'}
              </LegalBadge>
              <LegalBadge variant={client.portalAccess ? 'success' : 'ghost'} size="sm">
                Portal {client.portalAccess ? 'Enabled' : 'Disabled'}
              </LegalBadge>
              {getConflictBadge(client.conflictStatus)}
            </div>
            <p className="text-xs sm:text-sm text-[var(--lf-text-muted)] mt-2">
              Client since {formatDate(client.createdAt)} • Last contact {formatDate(client.lastContact || '')}
            </p>
          </div>
        </div>

        <div className="flex gap-2 sm:gap-3 w-full sm:w-auto">
          <LegalButton
            variant="ghost"
            leftIcon={<Edit className="w-4 h-4" />}
            fullWidth
            className="sm:w-auto"
          >
            <span className="hidden sm:inline">Edit Client</span>
            <span className="sm:hidden">Edit</span>
          </LegalButton>
          <LegalButton
            variant="primary"
            leftIcon={<Plus className="w-4 h-4" />}
            fullWidth
            className="sm:w-auto"
          >
            <span className="hidden sm:inline">New Matter</span>
            <span className="sm:hidden">New</span>
          </LegalButton>
        </div>
      </div>

      {/* Tabs */}
      <LegalTabs tabs={tabs} activeTab={activeTab} onTabChange={setActiveTab}>
        {/* Overview Tab */}
        <LegalTabPanel tabId="overview" activeTab={activeTab}>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-6">
            {/* Main Content */}
            <div className="lg:col-span-2 space-y-6">
              {/* Contact Information */}
              <LegalCard>
                <LegalCardHeader>
                  <LegalCardTitle>Contact Information</LegalCardTitle>
                </LegalCardHeader>
                <LegalCardContent>
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <Mail className="w-5 h-5 text-[var(--lf-primary)]" />
                      <div>
                        <p className="text-xs text-[var(--lf-text-muted)] uppercase tracking-wide">Email</p>
                        <a
                          href={`mailto:${client.email}`}
                          className="text-sm text-[var(--lf-primary)] hover:underline"
                        >
                          {client.email}
                        </a>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <Phone className="w-5 h-5 text-[var(--lf-primary)]" />
                      <div>
                        <p className="text-xs text-[var(--lf-text-muted)] uppercase tracking-wide">Phone</p>
                        <a href={`tel:${client.phone}`} className="text-sm text-[var(--lf-primary)] hover:underline">
                          {client.phone}
                        </a>
                      </div>
                    </div>

                    {client.address && (
                      <div className="flex items-start gap-3">
                        <MapPin className="w-5 h-5 text-[var(--lf-primary)] mt-1" />
                        <div>
                          <p className="text-xs text-[var(--lf-text-muted)] uppercase tracking-wide">Address</p>
                          <p className="text-sm text-[var(--lf-text-primary)]">
                            {client.address.street1}
                            {client.address.street2 && `, ${client.address.street2}`}
                            <br />
                            {client.address.city}, {client.address.state} {client.address.zip}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </LegalCardContent>
              </LegalCard>

              {/* Recent Activity */}
              <LegalCard>
                <LegalCardHeader>
                  <LegalCardTitle>Recent Activity</LegalCardTitle>
                </LegalCardHeader>
                <LegalCardContent>
                  <div className="space-y-3">
                    {mockCommunications.slice(0, 3).map((comm, index) => (
                      <div
                        key={comm.id}
                        className="flex items-start gap-3 p-3 rounded-lg bg-[var(--lf-surface-elevated)] hover:bg-[var(--lf-surface-raised)] transition-colors"
                      >
                        <div className="mt-1">
                          {comm.type === 'call' && <Phone className="w-4 h-4 text-blue-400" />}
                          {comm.type === 'email' && <Mail className="w-4 h-4 text-purple-400" />}
                          {comm.type === 'meeting' && <Calendar className="w-4 h-4 text-amber-400" />}
                        </div>
                        <div className="flex-1">
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-sm font-medium text-[var(--lf-text-primary)]">{comm.subject}</span>
                            <span className="text-xs text-[var(--lf-text-muted)]">{formatDateTime(comm.date)}</span>
                          </div>
                          <p className="text-xs text-[var(--lf-text-secondary)] line-clamp-1">{comm.summary}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </LegalCardContent>
              </LegalCard>
            </div>

            {/* Sidebar */}
            <div className="space-y-6">
              {/* Trust Balance */}
              <LegalCard variant="premium">
                <LegalCardHeader>
                  <div className="flex items-center justify-between">
                    <LegalCardTitle>Trust Balance</LegalCardTitle>
                    <DollarSign className="w-5 h-5 text-[var(--lf-accent)]" />
                  </div>
                </LegalCardHeader>
                <LegalCardContent>
                  <p className="text-4xl font-bold text-[var(--lf-accent)] mb-2">{formatCurrency(client.trustBalance)}</p>
                  <p className="text-xs text-[var(--lf-text-muted)]">Last updated {formatDate(client.updatedAt)}</p>
                  <div className="mt-4 pt-4 border-t border-[var(--lf-border)]">
                    <LegalButton variant="secondary" size="sm" className="w-full">
                      View Transactions
                    </LegalButton>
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
                      <p className="text-xs text-[var(--lf-text-muted)] uppercase tracking-wide">Active Matters</p>
                      <p className="text-2xl font-bold text-[var(--lf-primary)] mt-1">{client.activeMattersCount}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[var(--lf-text-muted)] uppercase tracking-wide">Total Invoices</p>
                      <p className="text-2xl font-bold text-[var(--lf-text-primary)] mt-1">{mockInvoices.length}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[var(--lf-text-muted)] uppercase tracking-wide">Communications</p>
                      <p className="text-2xl font-bold text-[var(--lf-text-primary)] mt-1">{mockCommunications.length}</p>
                    </div>
                    <div>
                      <p className="text-xs text-[var(--lf-text-muted)] uppercase tracking-wide">Client Since</p>
                      <p className="text-sm text-[var(--lf-text-primary)] mt-1">{formatDate(client.createdAt)}</p>
                    </div>
                  </div>
                </LegalCardContent>
              </LegalCard>
            </div>
          </div>
        </LegalTabPanel>

        {/* Matters Tab */}
        <LegalTabPanel tabId="matters" activeTab={activeTab}>
          <LegalCard padding="none">
            <div className="p-4 border-b border-[var(--lf-border)] flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[var(--lf-text-primary)]">Client Matters</h3>
              <LegalButton variant="primary" size="sm" leftIcon={<Plus className="w-4 h-4" />}>
                New Matter
              </LegalButton>
            </div>
            <LegalTable
              columns={matterColumns}
              data={mockClientMatters}
              onRowClick={matter => navigate(`/legal/matters/${matter.matterId}`)}
              emptyMessage="No matters for this client yet."
            />
          </LegalCard>
        </LegalTabPanel>

        {/* Documents Tab */}
        <LegalTabPanel tabId="documents" activeTab={activeTab}>
          <LegalCard>
            <LegalCardContent>
              <div className="text-center py-12">
                <FileText className="w-12 h-12 text-[var(--lf-text-muted)] mx-auto mb-4 opacity-50" />
                <h3 className="text-lg font-semibold text-[var(--lf-text-primary)] mb-2">No Documents</h3>
                <p className="text-sm text-[var(--lf-text-muted)] mb-4">
                  Documents related to this client will appear here
                </p>
                <LegalButton variant="primary" leftIcon={<Plus className="w-4 h-4" />}>
                  Upload Document
                </LegalButton>
              </div>
            </LegalCardContent>
          </LegalCard>
        </LegalTabPanel>

        {/* Communications Tab */}
        <LegalTabPanel tabId="communications" activeTab={activeTab}>
          <LegalCard padding="none">
            <div className="p-4 border-b border-[var(--lf-border)] flex items-center justify-between">
              <h3 className="text-lg font-semibold text-[var(--lf-text-primary)]">Communication History</h3>
              <LegalButton variant="primary" size="sm" leftIcon={<Plus className="w-4 h-4" />}>
                Log Communication
              </LegalButton>
            </div>
            <div className="p-4">
              <div className="space-y-3">
                {mockCommunications.map(comm => (
                  <div
                    key={comm.id}
                    className="p-4 rounded-lg bg-[var(--lf-surface-elevated)] hover:bg-[var(--lf-surface-raised)] transition-colors cursor-pointer"
                  >
                    <div className="flex items-start gap-3">
                      <div className="mt-1">
                        {comm.type === 'call' && <Phone className="w-5 h-5 text-blue-400" />}
                        {comm.type === 'email' && <Mail className="w-5 h-5 text-purple-400" />}
                        {comm.type === 'meeting' && <Calendar className="w-5 h-5 text-amber-400" />}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-start justify-between mb-2">
                          <div>
                            <h4 className="text-sm font-semibold text-[var(--lf-text-primary)]">{comm.subject}</h4>
                            <p className="text-xs text-[var(--lf-text-muted)] mt-0.5">
                              {formatDateTime(comm.date)}
                              {comm.duration && ` • ${comm.duration} min`}
                            </p>
                          </div>
                          <LegalBadge
                            variant={
                              comm.sentiment === 'positive'
                                ? 'success'
                                : comm.sentiment === 'negative'
                                ? 'danger'
                                : 'default'
                            }
                            size="sm"
                          >
                            {comm.sentiment === 'positive' ? '😊' : comm.sentiment === 'negative' ? '😟' : '😐'}{' '}
                            {comm.sentiment}
                          </LegalBadge>
                        </div>
                        <p className="text-sm text-[var(--lf-text-secondary)]">{comm.summary}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </LegalCard>
        </LegalTabPanel>

        {/* Billing & Trust Tab */}
        <LegalTabPanel tabId="billing" activeTab={activeTab}>
          <div className="space-y-6">
            {/* Trust Transactions */}
            <LegalCard padding="none">
              <div className="p-4 border-b border-[var(--lf-border)]">
                <h3 className="text-lg font-semibold text-[var(--lf-text-primary)]">Trust Account Transactions</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-[var(--lf-surface-elevated)]">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-[var(--lf-text-muted)] uppercase tracking-wide">
                        Date
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-[var(--lf-text-muted)] uppercase tracking-wide">
                        Description
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-[var(--lf-text-muted)] uppercase tracking-wide">
                        Amount
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-[var(--lf-text-muted)] uppercase tracking-wide">
                        Balance
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-legal-border">
                    {mockTrustTransactions.map(transaction => (
                      <tr key={transaction.id} className="hover:bg-[var(--lf-surface-elevated)] transition-colors">
                        <td className="px-4 py-3 text-sm text-[var(--lf-text-primary)]">
                          {formatDate(transaction.date)}
                        </td>
                        <td className="px-4 py-3 text-sm text-[var(--lf-text-primary)]">{transaction.description}</td>
                        <td
                          className={`px-4 py-3 text-sm font-mono text-right ${
                            transaction.type === 'deposit' ? 'text-green-400' : 'text-red-400'
                          }`}
                        >
                          {transaction.type === 'deposit' ? '+' : ''}
                          {formatCurrency(transaction.amount)}
                        </td>
                        <td className="px-4 py-3 text-sm font-mono font-semibold text-right text-[var(--lf-accent)]">
                          {formatCurrency(transaction.balance)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </LegalCard>

            {/* Invoices */}
            <LegalCard padding="none">
              <div className="p-4 border-b border-[var(--lf-border)]">
                <h3 className="text-lg font-semibold text-[var(--lf-text-primary)]">Invoices</h3>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-[var(--lf-surface-elevated)]">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-[var(--lf-text-muted)] uppercase tracking-wide">
                        Invoice #
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-[var(--lf-text-muted)] uppercase tracking-wide">
                        Date
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-[var(--lf-text-muted)] uppercase tracking-wide">
                        Due Date
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-[var(--lf-text-muted)] uppercase tracking-wide">
                        Total
                      </th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-[var(--lf-text-muted)] uppercase tracking-wide">
                        Amount Due
                      </th>
                      <th className="px-4 py-3 text-center text-xs font-medium text-[var(--lf-text-muted)] uppercase tracking-wide">
                        Status
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-legal-border">
                    {mockInvoices.map(invoice => (
                      <tr key={invoice.id} className="hover:bg-[var(--lf-surface-elevated)] transition-colors">
                        <td className="px-4 py-3 text-sm font-mono text-[var(--lf-primary)] font-semibold">
                          {invoice.invoiceNumber}
                        </td>
                        <td className="px-4 py-3 text-sm text-[var(--lf-text-primary)]">{formatDate(invoice.date)}</td>
                        <td className="px-4 py-3 text-sm text-[var(--lf-text-secondary)]">
                          {formatDate(invoice.dueDate)}
                        </td>
                        <td className="px-4 py-3 text-sm font-mono text-right text-[var(--lf-text-primary)]">
                          {formatCurrency(invoice.total)}
                        </td>
                        <td
                          className={`px-4 py-3 text-sm font-mono font-semibold text-right ${
                            invoice.amountDue > 0 ? 'text-amber-400' : 'text-green-400'
                          }`}
                        >
                          {formatCurrency(invoice.amountDue)}
                        </td>
                        <td className="px-4 py-3 text-center">
                          <LegalBadge
                            variant={invoice.status === 'paid' ? 'success' : invoice.status === 'sent' ? 'primary' : 'default'}
                            size="sm"
                          >
                            {invoice.status === 'paid' && <CheckCircle className="w-3 h-3" />}
                            {invoice.status}
                          </LegalBadge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </LegalCard>
          </div>
        </LegalTabPanel>
      </LegalTabs>
    </div>
  );
};
