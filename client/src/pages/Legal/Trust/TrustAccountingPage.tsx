/**
 * LegalBot.ai - Trust Accounting Page
 * IOLTA compliance, trust ledger, and reconciliation
 */

import React, { useState } from 'react';
import { DollarSign, TrendingUp, TrendingDown, Plus, Download, CheckCircle, AlertCircle } from 'lucide-react';
import { LegalButton } from '@/components/legal/ui/LegalButton';
import { LegalCard } from '@/components/legal/ui/LegalCard';
import { LegalMetricsCard } from '@/components/legal/widgets/LegalMetricsCard';
import { LegalTable, LegalTableColumn } from '@/components/legal/ui/LegalTable';
import { LegalBadge } from '@/components/legal/ui/LegalBadge';
import { LegalModal } from '@/components/legal/ui/LegalModal';
import { LegalSelect } from '@/components/legal/ui/LegalSelect';
import { LegalInput } from '@/components/legal/ui/LegalInput';
import { TrustTransaction } from '@/types/legal';
import { formatCurrency, formatDate } from '@/lib/legalTheme';

// ============================================================================
// MOCK DATA
// ============================================================================

const mockTransactions: TrustTransaction[] = [
  {
    transactionId: 'tt1',
    accountId: 'ta1',
    clientId: 'c1',
    clientName: 'John Smith',
    matterId: 'm1',
    type: 'deposit',
    amount: 5000,
    balance: 5000,
    date: '2024-12-15',
    description: 'Retainer deposit',
    referenceNumber: 'CHK-12345',
    createdBy: 'Sarah Johnson',
    createdAt: '2024-12-15T10:00:00Z',
  },
  {
    transactionId: 'tt2',
    accountId: 'ta1',
    clientId: 'c1',
    clientName: 'John Smith',
    matterId: 'm1',
    type: 'withdrawal',
    amount: 875,
    balance: 4125,
    date: '2024-12-20',
    description: 'Fees for legal services - Invoice INV-2024-00001',
    createdBy: 'Sarah Johnson',
    createdAt: '2024-12-20T14:00:00Z',
  },
];

const totalTrustBalance = 15450;
const clientAccountsCount = 8;
const complianceStatus: 'compliant' | 'warning' | 'non-compliant' = 'compliant';

// ============================================================================
// COMPONENT
// ============================================================================

export const TrustAccountingPage: React.FC = () => {
  const [newTransactionModalOpen, setNewTransactionModalOpen] = useState(false);

  const transactionColumns: LegalTableColumn<TrustTransaction>[] = [
    {
      key: 'date',
      label: 'Date',
      sortable: true,
      width: '120px',
      render: value => formatDate(value),
    },
    {
      key: 'clientName',
      label: 'Client',
    },
    {
      key: 'description',
      label: 'Description',
    },
    {
      key: 'type',
      label: 'Type',
      width: '120px',
      render: value =>
        value === 'deposit' ? (
          <LegalBadge variant="success" size="sm">
            <TrendingUp className="w-3 h-3" />
            Deposit
          </LegalBadge>
        ) : (
          <LegalBadge variant="danger" size="sm">
            <TrendingDown className="w-3 h-3" />
            Withdrawal
          </LegalBadge>
        ),
    },
    {
      key: 'amount',
      label: 'Amount',
      width: '120px',
      render: (value, row) => (
        <span className={row.type === 'deposit' ? 'text-legal-status-active' : 'text-legal-status-urgent'}>
          {row.type === 'deposit' ? '+' : '-'}
          {formatCurrency(value)}
        </span>
      ),
    },
    {
      key: 'balance',
      label: 'Balance',
      width: '120px',
      render: value => <span className="font-semibold">{formatCurrency(value)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold text-legal-text-primary">Trust Accounting</h1>
          <p className="text-legal-text-secondary mt-1">IOLTA compliance and trust ledger management</p>
        </div>

        <div className="flex gap-3">
          <LegalButton variant="secondary" leftIcon={<Download className="w-4 h-4" />}>
            Reconcile
          </LegalButton>
          <LegalButton variant="primary" leftIcon={<Plus className="w-4 h-4" />} onClick={() => setNewTransactionModalOpen(true)}>
            New Transaction
          </LegalButton>
        </div>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <LegalMetricsCard
          title="Total Trust Balance"
          value={formatCurrency(totalTrustBalance)}
          icon={DollarSign}
          variant="premium"
          subtitle={`${clientAccountsCount} client accounts`}
        />

        <LegalMetricsCard
          title="Transactions This Month"
          value={mockTransactions.length.toString()}
          icon={TrendingUp}
          variant="default"
          trend={{
            direction: 'up',
            value: '+12%',
            label: 'vs last month',
          }}
        />

        <LegalMetricsCard
          title="Compliance Status"
          value={complianceStatus === 'compliant' ? 'Compliant' : 'Warning'}
          icon={complianceStatus === 'compliant' ? CheckCircle : AlertCircle}
          variant={complianceStatus === 'compliant' ? 'success' : 'danger'}
          subtitle="IOLTA requirements met"
        />
      </div>

      {/* Compliance Alert */}
      {complianceStatus === 'compliant' && (
        <LegalCard variant="success" padding="md">
          <div className="flex items-center gap-3">
            <CheckCircle className="w-6 h-6 text-legal-status-active" />
            <div>
              <h3 className="text-legal-text-primary font-semibold">Trust Account Compliant</h3>
              <p className="text-legal-text-secondary text-sm">
                All IOLTA requirements met. Last reconciliation: {formatDate('2024-12-15')}
              </p>
            </div>
          </div>
        </LegalCard>
      )}

      {/* Transaction Ledger */}
      <LegalCard padding="md">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-legal-text-primary">Transaction Ledger</h2>

          <div className="flex gap-2">
            <LegalSelect
              options={[
                { value: 'all', label: 'All Clients' },
                { value: 'c1', label: 'John Smith' },
                { value: 'c2', label: 'Acme Corp' },
              ]}
              className="w-48"
            />

            <LegalButton variant="ghost" leftIcon={<Download className="w-4 h-4" />}>
              Export
            </LegalButton>
          </div>
        </div>

        <LegalTable
          columns={transactionColumns}
          data={mockTransactions}
          sortBy="date"
          sortDirection="desc"
          emptyMessage="No transactions found."
        />
      </LegalCard>

      {/* Client Balances */}
      <LegalCard padding="md">
        <h2 className="text-xl font-semibold text-legal-text-primary mb-4">Client Balances</h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { client: 'John Smith', balance: 4125 },
            { client: 'Acme Corp', balance: 8500 },
            { client: 'Jane Doe', balance: 2825 },
          ].map((item, index) => (
            <div key={index} className="p-4 bg-legal-surface-elevated rounded-lg border border-legal-border">
              <p className="text-legal-text-secondary text-sm mb-1">{item.client}</p>
              <p className="text-2xl font-bold text-legal-gold">{formatCurrency(item.balance)}</p>
            </div>
          ))}
        </div>
      </LegalCard>

      {/* New Transaction Modal */}
      <LegalModal
        isOpen={newTransactionModalOpen}
        onClose={() => setNewTransactionModalOpen(false)}
        title="Record Trust Transaction"
        size="lg"
      >
        <div className="space-y-4">
          <div>
            <label className="legal-label">Transaction Type</label>
            <LegalSelect
              options={[
                { value: 'deposit', label: 'Deposit' },
                { value: 'withdrawal', label: 'Withdrawal' },
                { value: 'transfer', label: 'Transfer' },
              ]}
            />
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
            <label className="legal-label">Amount</label>
            <LegalInput type="number" placeholder="0.00" step="0.01" leftIcon={<DollarSign className="w-4 h-4" />} />
          </div>

          <div>
            <label className="legal-label">Description</label>
            <LegalInput placeholder="Transaction description" />
          </div>

          <div>
            <label className="legal-label">Reference Number (Optional)</label>
            <LegalInput placeholder="Check #, Wire ref, etc." />
          </div>

          <div className="flex gap-3">
            <LegalButton variant="ghost" onClick={() => setNewTransactionModalOpen(false)} fullWidth>
              Cancel
            </LegalButton>
            <LegalButton variant="primary" fullWidth>
              Record Transaction
            </LegalButton>
          </div>
        </div>
      </LegalModal>
    </div>
  );
};
