/**
 * LegalBot.ai - Time & Billing Page
 * Time tracking, time entries, and invoice management
 */

import React, { useState } from 'react';
import { Clock, Plus, DollarSign, FileText, Download, Send } from 'lucide-react';
import { LegalButton } from '@/components/legal/ui/LegalButton';
import { LegalCard } from '@/components/legal/ui/LegalCard';
import { LegalInput } from '@/components/legal/ui/LegalInput';
import { LegalSelect } from '@/components/legal/ui/LegalSelect';
import { LegalTable, LegalTableColumn } from '@/components/legal/ui/LegalTable';
import { LegalBadge } from '@/components/legal/ui/LegalBadge';
import { LegalMetricsCard } from '@/components/legal/widgets/LegalMetricsCard';
import { TimerWidget } from '@/components/legal/widgets/TimerWidget';
import { LegalModal } from '@/components/legal/ui/LegalModal';
import { TimeEntry, Invoice, InvoiceStatus } from '@/types/legal';
import { formatCurrency, formatHours, formatDate } from '@/lib/legalTheme';

// ============================================================================
// MOCK DATA
// ============================================================================

const mockTimeEntries: TimeEntry[] = [
  {
    entryId: 't1',
    matterId: 'm1',
    matterNumber: '2024-0001',
    attorney: 'Sarah Johnson',
    date: '2024-12-20',
    hours: 2.5,
    description: 'Research case law for motion to dismiss',
    billable: true,
    billingRate: 350,
    amount: 875,
    invoiced: false,
    createdAt: '2024-12-20T10:00:00Z',
  },
  {
    entryId: 't2',
    matterId: 'm2',
    matterNumber: '2024-0002',
    attorney: 'Michael Chen',
    date: '2024-12-19',
    hours: 1.5,
    description: 'Client consultation - Operating agreement review',
    billable: true,
    billingRate: 300,
    amount: 450,
    invoiced: false,
    createdAt: '2024-12-19T14:00:00Z',
  },
  {
    entryId: 't3',
    matterId: 'm1',
    matterNumber: '2024-0001',
    attorney: 'Sarah Johnson',
    date: '2024-12-18',
    hours: 3.0,
    description: 'Draft motion to dismiss',
    billable: true,
    billingRate: 350,
    amount: 1050,
    invoiced: true,
    invoiceId: 'inv1',
    createdAt: '2024-12-18T09:00:00Z',
  },
];

const mockInvoices: Invoice[] = [
  {
    invoiceId: 'inv1',
    invoiceNumber: 'INV-2024-00001',
    clientId: 'c1',
    clientName: 'John Smith',
    matterId: 'm1',
    matterNumber: '2024-0001',
    status: 'sent',
    issueDate: '2024-12-15',
    dueDate: '2025-01-15',
    lineItems: [
      {
        lineItemId: 'li1',
        description: 'Legal services',
        hours: 10,
        rate: 350,
        amount: 3500,
      },
    ],
    subtotal: 3500,
    tax: 0,
    total: 3500,
    amountPaid: 0,
    balance: 3500,
  },
  {
    invoiceId: 'inv2',
    invoiceNumber: 'INV-2024-00002',
    clientId: 'c2',
    clientName: 'Acme Corp',
    matterId: 'm2',
    matterNumber: '2024-0002',
    status: 'paid',
    issueDate: '2024-12-01',
    dueDate: '2025-01-01',
    paidDate: '2024-12-10',
    lineItems: [
      {
        lineItemId: 'li2',
        description: 'Corporate formation services',
        amount: 5000,
      },
    ],
    subtotal: 5000,
    tax: 0,
    total: 5000,
    amountPaid: 5000,
    balance: 0,
  },
];

// ============================================================================
// COMPONENT
// ============================================================================

export const TimeBillingPage: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'time' | 'invoices'>('time');
  const [showTimer, setShowTimer] = useState(true);
  const [newInvoiceModalOpen, setNewInvoiceModalOpen] = useState(false);

  const unbilledEntries = mockTimeEntries.filter(e => !e.invoiced);
  const unbilledAmount = unbilledEntries.reduce((sum, e) => sum + e.amount, 0);
  const unbilledHours = unbilledEntries.reduce((sum, e) => sum + e.hours, 0);

  const totalInvoiced = mockInvoices.reduce((sum, inv) => sum + inv.total, 0);
  const totalPaid = mockInvoices.reduce((sum, inv) => sum + inv.amountPaid, 0);
  const totalOutstanding = totalInvoiced - totalPaid;

  // Time Entries Table
  const timeEntryColumns: LegalTableColumn<TimeEntry>[] = [
    {
      key: 'date',
      label: 'Date',
      sortable: true,
      width: '120px',
      render: value => formatDate(value),
    },
    {
      key: 'matterNumber',
      label: 'Matter',
      render: value => <span className="font-mono text-legal-primary">{value}</span>,
    },
    {
      key: 'description',
      label: 'Description',
    },
    {
      key: 'attorney',
      label: 'Attorney',
    },
    {
      key: 'hours',
      label: 'Hours',
      width: '100px',
      render: value => formatHours(value),
    },
    {
      key: 'amount',
      label: 'Amount',
      width: '120px',
      render: value => <span className="font-semibold text-legal-gold">{formatCurrency(value)}</span>,
    },
    {
      key: 'invoiced',
      label: 'Status',
      width: '120px',
      render: value =>
        value ? (
          <LegalBadge variant="success" size="sm">
            Invoiced
          </LegalBadge>
        ) : (
          <LegalBadge variant="pending" size="sm">
            Unbilled
          </LegalBadge>
        ),
    },
  ];

  // Invoices Table
  const invoiceColumns: LegalTableColumn<Invoice>[] = [
    {
      key: 'invoiceNumber',
      label: 'Invoice #',
      width: '150px',
      render: value => <span className="font-mono text-legal-primary">{value}</span>,
    },
    {
      key: 'clientName',
      label: 'Client',
    },
    {
      key: 'issueDate',
      label: 'Issue Date',
      sortable: true,
      width: '120px',
      render: value => formatDate(value),
    },
    {
      key: 'dueDate',
      label: 'Due Date',
      sortable: true,
      width: '120px',
      render: value => formatDate(value),
    },
    {
      key: 'total',
      label: 'Total',
      width: '120px',
      render: value => <span className="font-semibold">{formatCurrency(value)}</span>,
    },
    {
      key: 'balance',
      label: 'Balance',
      width: '120px',
      render: value => <span className="font-semibold text-legal-gold">{formatCurrency(value)}</span>,
    },
    {
      key: 'status',
      label: 'Status',
      width: '120px',
      render: (value: InvoiceStatus) => {
        const variants: Record<InvoiceStatus, any> = {
          draft: 'ghost',
          sent: 'pending',
          viewed: 'pending',
          paid: 'success',
          overdue: 'danger',
          cancelled: 'ghost',
        };
        return (
          <LegalBadge variant={variants[value]} size="sm">
            {value.charAt(0).toUpperCase() + value.slice(1)}
          </LegalBadge>
        );
      },
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold text-legal-text-primary">Time & Billing</h1>
          <p className="text-legal-text-secondary mt-1">Track time and manage invoices</p>
        </div>

        <div className="flex gap-3">
          <LegalButton variant="secondary" leftIcon={<Clock className="w-4 h-4" />} onClick={() => setShowTimer(!showTimer)}>
            {showTimer ? 'Hide' : 'Show'} Timer
          </LegalButton>
          <LegalButton variant="premium" leftIcon={<FileText className="w-4 h-4" />} onClick={() => setNewInvoiceModalOpen(true)}>
            New Invoice
          </LegalButton>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <LegalMetricsCard
          title="Unbilled Hours"
          value={formatHours(unbilledHours)}
          icon={Clock}
          variant="default"
          subtitle={`${unbilledEntries.length} entries`}
        />

        <LegalMetricsCard
          title="Unbilled Amount"
          value={formatCurrency(unbilledAmount)}
          icon={DollarSign}
          variant="premium"
          subtitle="Ready to invoice"
        />

        <LegalMetricsCard
          title="Total Invoiced"
          value={formatCurrency(totalInvoiced)}
          icon={FileText}
          variant="default"
          subtitle={`${mockInvoices.length} invoices`}
        />

        <LegalMetricsCard
          title="Outstanding"
          value={formatCurrency(totalOutstanding)}
          icon={DollarSign}
          variant="danger"
          subtitle="Accounts receivable"
        />
      </div>

      {/* Tabs */}
      <div className="flex gap-2 border-b border-legal-border">
        <button
          onClick={() => setActiveTab('time')}
          className={`px-4 py-2 font-semibold transition-colors ${
            activeTab === 'time'
              ? 'text-legal-primary border-b-2 border-legal-primary'
              : 'text-legal-text-muted hover:text-legal-text-primary'
          }`}
        >
          Time Entries ({mockTimeEntries.length})
        </button>

        <button
          onClick={() => setActiveTab('invoices')}
          className={`px-4 py-2 font-semibold transition-colors ${
            activeTab === 'invoices'
              ? 'text-legal-primary border-b-2 border-legal-primary'
              : 'text-legal-text-muted hover:text-legal-text-primary'
          }`}
        >
          Invoices ({mockInvoices.length})
        </button>
      </div>

      {/* Time Entries Tab */}
      {activeTab === 'time' && (
        <LegalTable
          columns={timeEntryColumns}
          data={mockTimeEntries}
          sortBy="date"
          sortDirection="desc"
          emptyMessage="No time entries found. Start the timer to track your work."
        />
      )}

      {/* Invoices Tab */}
      {activeTab === 'invoices' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <LegalButton variant="ghost" leftIcon={<Download className="w-4 h-4" />}>
              Export All
            </LegalButton>
          </div>

          <LegalTable
            columns={invoiceColumns}
            data={mockInvoices}
            sortBy="issueDate"
            sortDirection="desc"
            emptyMessage="No invoices found. Create your first invoice to get started."
          />
        </div>
      )}

      {/* Timer Widget */}
      {showTimer && (
        <TimerWidget
          matters={[
            { matterId: 'm1', matterNumber: '2024-0001', title: 'Smith v. Jones' },
            { matterId: 'm2', matterNumber: '2024-0002', title: 'Acme Corp Formation' },
          ]}
          defaultPosition={{ x: window.innerWidth - 420, y: 100 }}
        />
      )}

      {/* New Invoice Modal */}
      <LegalModal
        isOpen={newInvoiceModalOpen}
        onClose={() => setNewInvoiceModalOpen(false)}
        title="Create Invoice"
        size="lg"
      >
        <div className="space-y-6">
          <div className="text-center py-8">
            <FileText className="w-16 h-16 mx-auto mb-4 text-legal-gold" />
            <h3 className="text-xl font-semibold text-legal-text-primary mb-2">Generate Invoice</h3>
            <p className="text-legal-text-secondary">
              Select unbilled time entries to include in this invoice
            </p>
          </div>

          <div>
            <label className="legal-label">Client</label>
            <LegalSelect
              options={[
                { value: '', label: 'Select client...' },
                { value: 'c1', label: 'John Smith' },
                { value: 'c2', label: 'Acme Corp' },
              ]}
            />
          </div>

          <div>
            <label className="legal-label">Matter (Optional)</label>
            <LegalSelect
              options={[
                { value: '', label: 'All matters' },
                { value: 'm1', label: '2024-0001 - Smith v. Jones' },
                { value: 'm2', label: '2024-0002 - Acme Corp Formation' },
              ]}
            />
          </div>

          <LegalCard padding="md" variant="ghost">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-legal-text-muted">Unbilled Entries:</span>
                <span className="text-legal-text-primary font-medium">{unbilledEntries.length}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-legal-text-muted">Total Hours:</span>
                <span className="text-legal-text-primary font-medium">{formatHours(unbilledHours)}</span>
              </div>
              <div className="flex justify-between border-t border-legal-border pt-2">
                <span className="text-legal-text-primary font-semibold">Total Amount:</span>
                <span className="text-legal-gold font-bold text-lg">{formatCurrency(unbilledAmount)}</span>
              </div>
            </div>
          </LegalCard>

          <div className="flex gap-3">
            <LegalButton variant="ghost" onClick={() => setNewInvoiceModalOpen(false)} fullWidth>
              Cancel
            </LegalButton>
            <LegalButton variant="premium" leftIcon={<Send className="w-4 h-4" />} fullWidth>
              Generate & Send
            </LegalButton>
          </div>
        </div>
      </LegalModal>
    </div>
  );
};
