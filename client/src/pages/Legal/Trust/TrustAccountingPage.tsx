/**
 * LegalFlo - Trust Accounting Page
 * IOLTA compliance, trust ledger, and three-way reconciliation
 * Full transaction management with audit trail and compliance reporting
 *
 * Enterprise Features:
 * - Backend API integration with caching
 * - Real-time trust ledger management
 * - IOLTA compliance tracking
 * - Performance optimized with memoization
 * - Comprehensive error handling
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Plus,
  Download,
  CheckCircle,
  AlertCircle,
  Filter,
  Search,
  Eye,
  Edit,
  XCircle,
  FileText,
  Calendar,
  ArrowLeftRight,
  Upload,
  RefreshCw
} from 'lucide-react';
import { format, subDays, startOfMonth, endOfMonth, subMonths } from 'date-fns';
import { LegalButton } from '@/components/legal/ui/LegalButton';
import { LegalCard } from '@/components/legal/ui/LegalCard';
import { LegalMetricsCard } from '@/components/legal/widgets/LegalMetricsCard';
import { LegalTable, LegalTableColumn } from '@/components/legal/ui/LegalTable';
import { LegalBadge } from '@/components/legal/ui/LegalBadge';
import { LegalModal } from '@/components/legal/ui/LegalModal';
import { LegalSelect } from '@/components/legal/ui/LegalSelect';
import { LegalInput } from '@/components/legal/ui/LegalInput';
import { LegalTextarea } from '@/components/legal/ui/LegalTextarea';
import { LegalSkeleton } from '@/components/legal/ui/LegalSkeleton';
import { LegalTabs } from '@/components/legal/ui/LegalTabs';
import { LegalErrorState } from '@/components/legal/ui/LegalErrorState';
import { TrustTransaction } from '@/types/legal';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/legalTheme';
import { apiClient } from '@/services/apiClient';
import { useLegalSettings } from '@/contexts/LegalSettingsContext';
import { toast } from '@/components/legal/ui/LegalToast';
import { cn } from '@/lib/utils';
import { exportToCSV, exportToPDF, formatDateForExport, formatCurrencyForExport, formatStatusForExport, type ExportColumn } from '@/utils/exportUtils';
import { ChevronDown } from 'lucide-react';

// ============================================================================
// TYPES
// ============================================================================

interface TransactionFormData {
  type: 'deposit' | 'withdrawal' | 'transfer';
  clientId: string;
  amount: number;
  date: string;
  description: string;
  referenceNumber?: string;
  transferToClientId?: string;
}

interface ReconciliationData {
  bankStatementBalance: number;
  bookBalance: number;
  clientLedgerTotal: number;
  lastReconciledDate: string;
  unreconciledTransactions: number;
}

interface ClientBalance {
  clientId: string;
  clientName: string;
  balance: number;
  lastActivity: string;
}

interface TransactionFilters {
  startDate?: string;
  endDate?: string;
  clientId?: string;
  type?: string;
}

// ============================================================================
// MOCK DATA (with current dates)
// ============================================================================

const generateMockTransactions = (): TrustTransaction[] => {
  const today = new Date();
  let runningBalance = 0;

  const transactions = [
    {
      transactionId: 'tt1',
      accountId: 'ta1',
      clientId: 'c1',
      clientName: 'John Smith',
      matterId: 'm1',
      type: 'deposit' as const,
      amount: 5000,
      date: format(subDays(today, 15), 'yyyy-MM-dd'),
      description: 'Retainer deposit',
      referenceNumber: 'CHK-12345',
      createdBy: 'Sarah Johnson',
      createdAt: subDays(new Date(), 15).toISOString(),
    },
    {
      transactionId: 'tt2',
      accountId: 'ta1',
      clientId: 'c1',
      clientName: 'John Smith',
      matterId: 'm1',
      type: 'withdrawal' as const,
      amount: 875,
      date: format(subDays(today, 10), 'yyyy-MM-dd'),
      description: 'Fees for legal services - Invoice INV-2024-00001',
      createdBy: 'Sarah Johnson',
      createdAt: subDays(new Date(), 10).toISOString(),
    },
    {
      transactionId: 'tt3',
      accountId: 'ta1',
      clientId: 'c2',
      clientName: 'Acme Corp',
      matterId: 'm2',
      type: 'deposit' as const,
      amount: 10000,
      date: format(subDays(today, 8), 'yyyy-MM-dd'),
      description: 'Settlement funds',
      referenceNumber: 'WIRE-78901',
      createdBy: 'Michael Chen',
      createdAt: subDays(new Date(), 8).toISOString(),
    },
    {
      transactionId: 'tt4',
      accountId: 'ta1',
      clientId: 'c2',
      clientName: 'Acme Corp',
      matterId: 'm2',
      type: 'withdrawal' as const,
      amount: 1500,
      date: format(subDays(today, 5), 'yyyy-MM-dd'),
      description: 'Court filing fees',
      createdBy: 'Michael Chen',
      createdAt: subDays(new Date(), 5).toISOString(),
    },
    {
      transactionId: 'tt5',
      accountId: 'ta1',
      clientId: 'c3',
      clientName: 'Jane Doe',
      matterId: 'm3',
      type: 'deposit' as const,
      amount: 3000,
      date: format(subDays(today, 3), 'yyyy-MM-dd'),
      description: 'Estate planning retainer',
      referenceNumber: 'CHK-45678',
      createdBy: 'Emily Davis',
      createdAt: subDays(new Date(), 3).toISOString(),
    },
    {
      transactionId: 'tt6',
      accountId: 'ta1',
      clientId: 'c3',
      clientName: 'Jane Doe',
      matterId: 'm3',
      type: 'withdrawal' as const,
      amount: 175,
      date: format(subDays(today, 1), 'yyyy-MM-dd'),
      description: 'Document preparation fees',
      createdBy: 'Emily Davis',
      createdAt: subDays(new Date(), 1).toISOString(),
    },
  ];

  // Calculate running balance
  return transactions.map(tx => {
    if (tx.type === 'deposit') {
      runningBalance += tx.amount;
    } else {
      runningBalance -= tx.amount;
    }
    return { ...tx, balance: runningBalance };
  });
};

const calculateClientBalances = (transactions: TrustTransaction[]): ClientBalance[] => {
  const balances = new Map<string, { balance: number; lastActivity: string; clientName: string }>();

  transactions.forEach(tx => {
    const current = balances.get(tx.clientId) || { balance: 0, lastActivity: tx.date, clientName: tx.clientName };

    if (tx.type === 'deposit') {
      current.balance += tx.amount;
    } else {
      current.balance -= tx.amount;
    }

    if (new Date(tx.date) > new Date(current.lastActivity)) {
      current.lastActivity = tx.date;
    }

    balances.set(tx.clientId, current);
  });

  return Array.from(balances.entries()).map(([clientId, data]) => ({
    clientId,
    clientName: data.clientName,
    balance: data.balance,
    lastActivity: data.lastActivity,
  }));
};

// ============================================================================
// COMPONENT
// ============================================================================

export const TrustAccountingPage: React.FC = () => {
  const { dataMode } = useLegalSettings();

  // State
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>('ledger');

  // Data
  const [transactions, setTransactions] = useState<TrustTransaction[]>([]);

  // Filters
  const [filters, setFilters] = useState<TransactionFilters>({});
  const [searchQuery, setSearchQuery] = useState('');

  // Modals
  const [newTransactionModalOpen, setNewTransactionModalOpen] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<TrustTransaction | null>(null);
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [reconciliationModalOpen, setReconciliationModalOpen] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);

  // Forms
  const [transactionForm, setTransactionForm] = useState<TransactionFormData>({
    type: 'deposit',
    clientId: '',
    amount: 0,
    date: format(new Date(), 'yyyy-MM-dd'),
    description: '',
    referenceNumber: '',
  });

  const [reconciliation, setReconciliation] = useState<ReconciliationData>({
    bankStatementBalance: 15450,
    bookBalance: 15450,
    clientLedgerTotal: 15450,
    lastReconciledDate: format(subDays(new Date(), 30), 'yyyy-MM-dd'),
    unreconciledTransactions: 0,
  });

  // ============================================================================
  // DATA FETCHING
  // ============================================================================

  const fetchData = useCallback(async (showLoading = true) => {
    try {
      if (showLoading) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }
      setError(null);

      const response = await apiClient.get<TrustTransaction[]>('/api/legal/trust/transactions', {
        params: { dataMode },
        cache: { enabled: true, ttl: 30000 },
      });

      if (response.success && response.data) {
        setTransactions(response.data);
      } else {
        throw new Error(response.error?.message || 'Failed to load trust transactions');
      }
    } catch (err: any) {
      console.error('Error fetching trust transactions:', err);
      setError(err.message || 'Failed to load trust transactions');

      if (!showLoading) {
        toast.error('Failed to refresh trust transactions');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [dataMode]);

  const handleRefresh = useCallback(async () => {
    await fetchData(false);
    toast.success('Trust data refreshed');
  }, [fetchData]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // ============================================================================
  // COMPUTED VALUES (Memoized for performance)
  // ============================================================================

  const filteredTransactions = useMemo(() => {
    let filtered = [...transactions];

    // Date range filter
    if (filters.startDate) {
      filtered = filtered.filter(tx => tx.date >= filters.startDate!);
    }
    if (filters.endDate) {
      filtered = filtered.filter(tx => tx.date <= filters.endDate!);
    }

    // Client filter
    if (filters.clientId) {
      filtered = filtered.filter(tx => tx.clientId === filters.clientId);
    }

    // Type filter
    if (filters.type) {
      filtered = filtered.filter(tx => tx.type === filters.type);
    }

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filtered = filtered.filter(tx =>
        tx.description.toLowerCase().includes(query) ||
        tx.clientName.toLowerCase().includes(query) ||
        tx.referenceNumber?.toLowerCase().includes(query)
      );
    }

    return filtered;
  }, [transactions, filters, searchQuery]);

  const clientBalances = useMemo(() => {
    return transactions.length > 0 ? calculateClientBalances(transactions) : [];
  }, [transactions]);

  // ============================================================================
  // TRANSACTION OPERATIONS
  // ============================================================================

  const handleCreateTransaction = useCallback(async () => {
    if (!transactionForm.clientId || transactionForm.amount <= 0) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      const response = await apiClient.post<TrustTransaction>('/api/legal/trust/transactions', transactionForm);

      if (response.success && response.data) {
        setTransactions((prev) => [...prev, response.data!]);
        toast.success('Transaction recorded successfully');
        setNewTransactionModalOpen(false);
        resetTransactionForm();
        fetchData(false);
      } else {
        throw new Error(response.error?.message || 'Failed to record transaction');
      }
    } catch (err: any) {
      console.error('Error creating transaction:', err);
      toast.error(err.message || 'Failed to record transaction');
    }
  }, [transactionForm, fetchData]);

  const resetTransactionForm = useCallback(() => {
    setTransactionForm({
      type: 'deposit',
      clientId: '',
      amount: 0,
      date: format(new Date(), 'yyyy-MM-dd'),
      description: '',
      referenceNumber: '',
    });
  }, []);

  const handleVoidTransaction = useCallback(async (transactionId: string) => {
    if (!confirm('Are you sure you want to void this transaction? This action cannot be undone.')) return;

    try {
      const response = await apiClient.post(`/api/legal/trust/transactions/${transactionId}/void`);

      if (response.success) {
        setTransactions((prev) => prev.filter((tx) => tx.transactionId !== transactionId));
        toast.success('Transaction voided successfully');
        setSelectedTransaction(null);
      } else {
        throw new Error(response.error?.message || 'Failed to void transaction');
      }
    } catch (err: any) {
      console.error('Error voiding transaction:', err);
      toast.error(err.message || 'Failed to void transaction');
    }
  }, []);

  // ============================================================================
  // RECONCILIATION
  // ============================================================================

  const handleStartReconciliation = useCallback(() => {
    setReconciliationModalOpen(true);
  }, []);

  const handleCompleteReconciliation = useCallback(() => {
    const isBalanced =
      reconciliation.bankStatementBalance === reconciliation.bookBalance &&
      reconciliation.bookBalance === reconciliation.clientLedgerTotal;

    if (isBalanced) {
      setReconciliation({
        ...reconciliation,
        lastReconciledDate: format(new Date(), 'yyyy-MM-dd'),
        unreconciledTransactions: 0,
      });
      toast.success('Reconciliation completed successfully');
      setReconciliationModalOpen(false);
    } else {
      toast.error('Balances do not match. Please review before completing reconciliation.');
    }
  }, [reconciliation]);

  // ============================================================================
  // EXPORT HANDLER
  // ============================================================================

  const handleExportTransactions = useCallback(async (format: 'csv' | 'pdf') => {
    if (filteredTransactions.length === 0) {
      toast.error('No transactions to export');
      return;
    }

    const columns: ExportColumn<TrustTransaction>[] = [
      { header: 'Date', key: 'date', format: formatDateForExport },
      { header: 'Client', key: 'clientName' },
      { header: 'Description', key: 'description' },
      { header: 'Reference', key: (tx) => tx.referenceNumber || '-' },
      { header: 'Type', key: 'type', format: formatStatusForExport },
      { header: 'Amount', key: 'amount', format: formatCurrencyForExport },
      { header: 'Balance', key: 'balance', format: formatCurrencyForExport },
    ];

    const date = new Date().toISOString().split('T')[0];
    const filename = `trust-transactions-${date}.${format}`;

    try {
      if (format === 'csv') {
        exportToCSV({ filename, data: filteredTransactions, columns });
      } else {
        await exportToPDF({
          filename,
          title: 'Trust Account Transactions',
          subtitle: `All Transactions (${filteredTransactions.length})`,
          data: filteredTransactions,
          columns,
          orientation: 'landscape',
        });
      }
      toast.success(`Exported ${filteredTransactions.length} transactions as ${format.toUpperCase()}`);
    } catch (error: any) {
      console.error('Error exporting transactions:', error);
      toast.error(error.message || 'Failed to export transactions');
    }
  }, [filteredTransactions]);

  // ============================================================================
  // COMPUTED METRICS (Memoized for performance)
  // ============================================================================

  const totalTrustBalance = useMemo(() => {
    return transactions.length > 0 ? (transactions[transactions.length - 1].balance || 0) : 0;
  }, [transactions]);

  const totalDeposits = useMemo(() => {
    return transactions.filter(tx => tx.type === 'deposit').reduce((sum, tx) => sum + tx.amount, 0);
  }, [transactions]);

  const totalWithdrawals = useMemo(() => {
    return transactions.filter(tx => tx.type === 'withdrawal').reduce((sum, tx) => sum + tx.amount, 0);
  }, [transactions]);

  const clientAccountsCount = useMemo(() => clientBalances.length, [clientBalances]);

  const complianceStatus = useMemo((): 'compliant' | 'warning' | 'non-compliant' => {
    return totalTrustBalance === clientBalances.reduce((sum, cb) => sum + cb.balance, 0)
      ? 'compliant'
      : 'warning';
  }, [totalTrustBalance, clientBalances]);

  const monthToDateTransactions = useMemo(() => {
    return transactions.filter(tx => {
      const txDate = new Date(tx.date);
      const monthStart = startOfMonth(new Date());
      return txDate >= monthStart;
    });
  }, [transactions]);

  // ============================================================================
  // TABLE COLUMNS
  // ============================================================================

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
      width: '180px',
    },
    {
      key: 'description',
      label: 'Description',
    },
    {
      key: 'referenceNumber',
      label: 'Reference',
      width: '130px',
      render: value => value || '-',
    },
    {
      key: 'type',
      label: 'Type',
      width: '120px',
      render: value =>
        value === 'deposit' ? (
          <LegalBadge variant="success" size="sm">
            <TrendingUp className="w-3 h-3 mr-1" />
            Deposit
          </LegalBadge>
        ) : (
          <LegalBadge variant="danger" size="sm">
            <TrendingDown className="w-3 h-3 mr-1" />
            Withdrawal
          </LegalBadge>
        ),
    },
    {
      key: 'amount',
      label: 'Amount',
      width: '120px',
      render: (value, row) => (
        <span className={cn(
          'font-mono font-semibold',
          row.type === 'deposit' ? 'text-green-400' : 'text-red-400'
        )}>
          {row.type === 'deposit' ? '+' : '-'}
          {formatCurrency(value)}
        </span>
      ),
    },
    {
      key: 'balance',
      label: 'Balance',
      width: '140px',
      render: value => (
        <span className="font-mono font-bold text-[var(--legal-accent)]">
          {formatCurrency(value || 0)}
        </span>
      ),
    },
    {
      key: 'actions',
      label: '',
      width: '80px',
      render: (_value, transaction) => (
        <div className="flex gap-1">
          <LegalButton
            variant="ghost"
            size="icon-sm"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedTransaction(transaction);
            }}
            title="View details"
          >
            <Eye className="w-4 h-4" />
          </LegalButton>
        </div>
      ),
    },
  ];

  // ============================================================================
  // RENDER
  // ============================================================================

  // Error state
  if (error && transactions.length === 0 && !loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[var(--legal-text-primary)]">
            Trust Accounting
          </h1>
        </div>

        <LegalCard>
          <LegalErrorState
            title="Failed to Load Trust Data"
            description={error}
            action={
              <LegalButton onClick={() => fetchData()} leftIcon={<RefreshCw className="w-4 h-4" />}>
                Try Again
              </LegalButton>
            }
          />
        </LegalCard>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="space-y-6">
        <LegalSkeleton height={60} />
        <div className="grid grid-cols-3 gap-6">
          <LegalSkeleton height={120} />
          <LegalSkeleton height={120} />
          <LegalSkeleton height={120} />
        </div>
        <LegalSkeleton height={400} />
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[var(--legal-text-primary)]">Trust Accounting</h1>
          <p className="text-sm sm:text-base text-[var(--legal-text-secondary)] mt-1">IOLTA compliance and trust ledger management</p>
        </div>

        <div className="flex flex-wrap gap-2 sm:gap-3 w-full sm:w-auto">
          <LegalButton
            variant="ghost"
            size="sm"
            leftIcon={<RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />}
            onClick={handleRefresh}
            disabled={refreshing}
            title="Refresh trust data"
          >
            <span className="hidden sm:inline">Refresh</span>
          </LegalButton>
          <LegalButton
            variant="secondary"
            leftIcon={<ArrowLeftRight className="w-4 h-4" />}
            onClick={handleStartReconciliation}
          >
            Reconcile
          </LegalButton>
          {/* Export Button */}
          <div className="relative">
            <LegalButton
              variant="secondary"
              leftIcon={<Download className="w-4 h-4" />}
              rightIcon={<ChevronDown className="w-4 h-4" />}
              onClick={() => setShowExportMenu(!showExportMenu)}
            >
              Export
            </LegalButton>

            {showExportMenu && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setShowExportMenu(false)}
                />
                <div className="absolute right-0 mt-2 w-48 bg-[var(--legal-surface-elevated)] border border-[var(--legal-border)] rounded-lg shadow-lg py-2 z-20">
                  <button
                    onClick={() => {
                      handleExportTransactions('csv');
                      setShowExportMenu(false);
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-[var(--legal-text-primary)] hover:bg-[var(--legal-surface-hover)] transition-colors"
                  >
                    Export as CSV
                  </button>
                  <button
                    onClick={() => {
                      handleExportTransactions('pdf');
                      setShowExportMenu(false);
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-[var(--legal-text-primary)] hover:bg-[var(--legal-surface-hover)] transition-colors"
                  >
                    Export as PDF
                  </button>
                </div>
              </>
            )}
          </div>
          <LegalButton
            variant="primary"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={() => setNewTransactionModalOpen(true)}
          >
            New Transaction
          </LegalButton>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div className="p-4 bg-[var(--legal-error)]/10 border border-[var(--legal-error)]/30 rounded-lg text-[var(--legal-error)] flex items-start gap-3">
          <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-medium">{error}</p>
            <button
              onClick={() => fetchData()}
              className="text-sm underline hover:no-underline mt-1"
            >
              Try again
            </button>
          </div>
        </div>
      )}

      {/* Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <LegalMetricsCard
          title="Total Trust Balance"
          value={formatCurrency(totalTrustBalance)}
          icon={DollarSign}
          variant="premium"
          subtitle={`${clientAccountsCount} client accounts`}
        />

        <LegalMetricsCard
          title="Deposits (MTD)"
          value={formatCurrency(totalDeposits)}
          icon={TrendingUp}
          variant="success"
          subtitle={`${monthToDateTransactions.filter(tx => tx.type === 'deposit').length} transactions`}
        />

        <LegalMetricsCard
          title="Withdrawals (MTD)"
          value={formatCurrency(totalWithdrawals)}
          icon={TrendingDown}
          variant="default"
          subtitle={`${monthToDateTransactions.filter(tx => tx.type === 'withdrawal').length} transactions`}
        />

        <LegalMetricsCard
          title="Compliance Status"
          value={complianceStatus === 'compliant' ? 'Compliant' : 'Warning'}
          icon={complianceStatus === 'compliant' ? CheckCircle : AlertCircle}
          variant={complianceStatus === 'compliant' ? 'success' : 'danger'}
          subtitle={complianceStatus === 'compliant' ? 'IOLTA requirements met' : 'Review required'}
        />
      </div>

      {/* Compliance Alert */}
      {complianceStatus === 'compliant' ? (
        <LegalCard padding="lg" className="border-l-4 border-[var(--legal-success)] bg-gradient-to-r from-green-500/5 to-transparent">
          <div className="flex items-start gap-5">
            <div className="p-3 bg-[var(--legal-success)]/15 rounded-lg flex-shrink-0">
              <CheckCircle className="w-7 h-7 text-[var(--legal-success)]" />
            </div>
            <div className="flex-1">
              <div className="flex items-start justify-between gap-6 mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-[var(--legal-text-primary)] mb-1">Trust Account Compliant</h3>
                  <p className="text-[var(--legal-text-secondary)] text-sm">
                    All IOLTA requirements met. Last reconciliation: {formatDate(reconciliation.lastReconciledDate)}
                  </p>
                </div>
                <LegalBadge variant="success" size="sm" className="flex-shrink-0">
                  <CheckCircle className="w-3 h-3 mr-1" />
                  Verified
                </LegalBadge>
              </div>
              <div className="grid grid-cols-2 gap-6">
                <div className="p-4 rounded-lg bg-[var(--legal-surface-raised)] border border-[var(--legal-border)]">
                  <p className="text-xs font-medium text-[var(--legal-text-muted)] uppercase tracking-wide mb-2">Book Balance</p>
                  <p className="text-2xl font-bold text-[var(--legal-success)]">{formatCurrency(totalTrustBalance)}</p>
                </div>
                <div className="p-4 rounded-lg bg-[var(--legal-surface-raised)] border border-[var(--legal-border)]">
                  <p className="text-xs font-medium text-[var(--legal-text-muted)] uppercase tracking-wide mb-2">Client Ledger</p>
                  <p className="text-2xl font-bold text-[var(--legal-success)]">
                    {formatCurrency(clientBalances.reduce((sum, cb) => sum + cb.balance, 0))}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </LegalCard>
      ) : (
        <LegalCard padding="lg" className="border-l-4 border-[var(--legal-error)] bg-gradient-to-r from-red-500/5 to-transparent">
          <div className="flex items-start gap-5">
            <div className="p-3 bg-[var(--legal-error)]/15 rounded-lg flex-shrink-0">
              <AlertCircle className="w-7 h-7 text-[var(--legal-error)]" />
            </div>
            <div className="flex-1">
              <div className="flex items-start justify-between gap-6 mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-[var(--legal-text-primary)] mb-1">Balance Discrepancy Detected</h3>
                  <p className="text-[var(--legal-text-secondary)] text-sm">
                    Book balance does not match client ledger total. Please review and reconcile.
                  </p>
                </div>
                <LegalButton variant="danger" size="sm" onClick={handleStartReconciliation} leftIcon={<RefreshCw className="w-4 h-4" />}>
                  Reconcile Now
                </LegalButton>
              </div>
              <div className="p-4 rounded-lg bg-[var(--legal-error)]/10 border border-[var(--legal-error)]/30">
                <p className="text-xs font-medium text-[var(--legal-text-muted)] uppercase tracking-wide mb-2">Difference</p>
                <p className="text-2xl font-bold text-[var(--legal-error)]">
                  {formatCurrency(Math.abs(totalTrustBalance - clientBalances.reduce((sum, cb) => sum + cb.balance, 0)))}
                </p>
              </div>
            </div>
          </div>
        </LegalCard>
      )}

      {/* Tabs */}
      <LegalTabs
        activeTab={activeTab}
        onTabChange={setActiveTab}
        tabs={[
          { id: 'ledger', label: 'Transaction Ledger', icon: <FileText className="w-4 h-4" />, badge: filteredTransactions.length },
          { id: 'balances', label: 'Client Balances', icon: <DollarSign className="w-4 h-4" />, badge: clientBalances.length },
          { id: 'reconciliation', label: 'Reconciliation', icon: <CheckCircle className="w-4 h-4" /> },
        ]}
      />

      {/* Transaction Ledger Tab */}
      {activeTab === 'ledger' && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--legal-text-muted)]" />
              <LegalInput
                placeholder="Search transactions..."
                value={searchQuery}
                onChange={e => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            <LegalButton
              variant="secondary"
              leftIcon={<Filter className="w-4 h-4" />}
              onClick={() => setFilterModalOpen(true)}
            >
              Filter
              {Object.keys(filters).filter(k => filters[k as keyof TransactionFilters]).length > 0 && (
                <LegalBadge variant="primary" size="sm" className="ml-2">
                  {Object.keys(filters).filter(k => filters[k as keyof TransactionFilters]).length}
                </LegalBadge>
              )}
            </LegalButton>

            <LegalButton variant="ghost" leftIcon={<Download className="w-4 h-4" />}>
              Export
            </LegalButton>
          </div>

          <LegalTable
            columns={transactionColumns}
            data={filteredTransactions}
            sortBy="date"
            sortDirection="desc"
            emptyMessage="No transactions found."
          />
        </div>
      )}

      {/* Client Balances Tab */}
      {activeTab === 'balances' && (
        <div className="space-y-4">
          <LegalCard padding="md">
            <h2 className="text-xl font-semibold text-[var(--legal-text-primary)] mb-4">Client Trust Balances</h2>

            {clientBalances.length === 0 ? (
              <div className="text-center py-8 text-[var(--legal-text-muted)]">
                No client balances to display
              </div>
            ) : (
              <div className="space-y-3">
                {clientBalances.map((client) => (
                  <div
                    key={client.clientId}
                    className="p-4 bg-[var(--legal-surface-elevated)] rounded-lg border border-[var(--legal-border)] hover:border-[var(--legal-primary)] transition-colors"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1">
                        <h3 className="text-[var(--legal-text-primary)] font-semibold mb-1">{client.clientName}</h3>
                        <p className="text-[var(--legal-text-muted)] text-sm">
                          Last activity: {formatDate(client.lastActivity)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm text-[var(--legal-text-muted)] mb-1">Balance</p>
                        <p className="text-2xl font-bold text-[var(--legal-accent)]">{formatCurrency(client.balance)}</p>
                      </div>
                      <div className="ml-4">
                        <LegalButton
                          variant="ghost"
                          size="sm"
                          onClick={() => setFilters({ ...filters, clientId: client.clientId })}
                        >
                          View Ledger
                        </LegalButton>
                      </div>
                    </div>
                  </div>
                ))}

                <div className="mt-6 p-4 bg-[var(--legal-surface-elevated)] rounded-lg border-2 border-legal-gold">
                  <div className="flex items-center justify-between">
                    <h3 className="text-[var(--legal-text-primary)] font-bold text-lg">Total Client Balances</h3>
                    <p className="text-3xl font-bold text-[var(--legal-accent)]">
                      {formatCurrency(clientBalances.reduce((sum, cb) => sum + cb.balance, 0))}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </LegalCard>
        </div>
      )}

      {/* Reconciliation Tab */}
      {activeTab === 'reconciliation' && (
        <div className="space-y-6">
          <LegalCard padding="md">
            <h2 className="text-xl font-semibold text-[var(--legal-text-primary)] mb-4">Three-Way Reconciliation</h2>

            <div className="grid grid-cols-3 gap-6 mb-6">
              <div className="text-center p-6 bg-[var(--legal-surface-elevated)] rounded-lg border border-[var(--legal-border)]">
                <p className="text-[var(--legal-text-muted)] text-sm mb-2">Bank Statement Balance</p>
                <p className="text-3xl font-bold text-[var(--legal-text-primary)] mb-1">
                  {formatCurrency(reconciliation.bankStatementBalance)}
                </p>
                <LegalButton variant="ghost" size="sm" leftIcon={<Upload className="w-3 h-3" />}>
                  Upload Statement
                </LegalButton>
              </div>

              <div className="text-center p-6 bg-[var(--legal-surface-elevated)] rounded-lg border border-[var(--legal-border)]">
                <p className="text-[var(--legal-text-muted)] text-sm mb-2">Book Balance (Ledger)</p>
                <p className="text-3xl font-bold text-[var(--legal-text-primary)] mb-1">
                  {formatCurrency(reconciliation.bookBalance)}
                </p>
                <p className="text-xs text-[var(--legal-text-muted)]">Calculated from transactions</p>
              </div>

              <div className="text-center p-6 bg-[var(--legal-surface-elevated)] rounded-lg border border-[var(--legal-border)]">
                <p className="text-[var(--legal-text-muted)] text-sm mb-2">Client Ledger Total</p>
                <p className="text-3xl font-bold text-[var(--legal-text-primary)] mb-1">
                  {formatCurrency(reconciliation.clientLedgerTotal)}
                </p>
                <p className="text-xs text-[var(--legal-text-muted)]">Sum of client balances</p>
              </div>
            </div>

            {reconciliation.bankStatementBalance === reconciliation.bookBalance &&
             reconciliation.bookBalance === reconciliation.clientLedgerTotal ? (
              <div className="p-4 bg-green-950/30 border border-green-500/50 rounded-lg flex items-center gap-3">
                <CheckCircle className="w-6 h-6 text-green-400" />
                <div>
                  <h3 className="text-[var(--legal-text-primary)] font-semibold">Balances Match</h3>
                  <p className="text-[var(--legal-text-secondary)] text-sm">
                    All three balances are in agreement. Trust account is properly reconciled.
                  </p>
                </div>
              </div>
            ) : (
              <div className="p-4 bg-red-950/30 border border-red-500/50 rounded-lg flex items-center gap-3">
                <AlertCircle className="w-6 h-6 text-red-400" />
                <div className="flex-1">
                  <h3 className="text-[var(--legal-text-primary)] font-semibold">Balances Do Not Match</h3>
                  <p className="text-[var(--legal-text-secondary)] text-sm">
                    Please review transactions and client balances to identify discrepancies.
                  </p>
                </div>
                <LegalButton variant="danger" onClick={handleStartReconciliation}>
                  Start Reconciliation
                </LegalButton>
              </div>
            )}
          </LegalCard>

          <LegalCard padding="md">
            <h3 className="text-lg font-semibold text-[var(--legal-text-primary)] mb-4">Reconciliation History</h3>

            <div className="space-y-3">
              <div className="p-4 bg-[var(--legal-surface-elevated)] rounded-lg border border-[var(--legal-border)]">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-[var(--legal-text-primary)] font-medium">
                      {formatDate(reconciliation.lastReconciledDate)}
                    </h4>
                    <p className="text-[var(--legal-text-muted)] text-sm">Last successful reconciliation</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-[var(--legal-text-muted)]">Balance</p>
                    <p className="text-lg font-semibold text-[var(--legal-accent)]">
                      {formatCurrency(totalTrustBalance)}
                    </p>
                  </div>
                  <LegalButton variant="ghost" size="sm">
                    View Report
                  </LegalButton>
                </div>
              </div>
            </div>
          </LegalCard>
        </div>
      )}

      {/* New Transaction Modal */}
      <LegalModal
        isOpen={newTransactionModalOpen}
        onClose={() => {
          setNewTransactionModalOpen(false);
          resetTransactionForm();
        }}
        title="Record Trust Transaction"
        size="lg"
      >
        <div className="space-y-4">
          <div>
            <label className="legal-label">Transaction Type *</label>
            <LegalSelect
              value={transactionForm.type}
              onChange={e => setTransactionForm({ ...transactionForm, type: e.target.value as 'deposit' | 'withdrawal' | 'transfer' })}
              options={[
                { value: 'deposit', label: '💰 Deposit' },
                { value: 'withdrawal', label: '💸 Withdrawal' },
                { value: 'transfer', label: '🔄 Transfer' },
              ]}
            />
          </div>

          <div>
            <label className="legal-label">Client *</label>
            <LegalSelect
              value={transactionForm.clientId}
              onChange={e => setTransactionForm({ ...transactionForm, clientId: e.target.value })}
              options={[
                { value: '', label: 'Select client...' },
                ...clientBalances.map(cb => ({ value: cb.clientId, label: cb.clientName })),
              ]}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="legal-label">Date *</label>
              <LegalInput
                type="date"
                value={transactionForm.date}
                onChange={e => setTransactionForm({ ...transactionForm, date: e.target.value })}
              />
            </div>

            <div>
              <label className="legal-label">Amount *</label>
              <LegalInput
                type="number"
                step="0.01"
                min="0"
                value={transactionForm.amount || ''}
                onChange={e => setTransactionForm({ ...transactionForm, amount: parseFloat(e.target.value) || 0 })}
              />
            </div>
          </div>

          <div>
            <label className="legal-label">Description *</label>
            <LegalTextarea
              placeholder="Transaction description..."
              value={transactionForm.description}
              onChange={e => setTransactionForm({ ...transactionForm, description: e.target.value })}
              rows={3}
            />
          </div>

          <div>
            <label className="legal-label">Reference Number</label>
            <LegalInput
              placeholder="Check #, Wire ref, etc."
              value={transactionForm.referenceNumber || ''}
              onChange={e => setTransactionForm({ ...transactionForm, referenceNumber: e.target.value })}
            />
          </div>

          {transactionForm.clientId && (
            <LegalCard padding="sm" variant="ghost">
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-[var(--legal-text-muted)]">Current Balance:</span>
                  <span className="text-[var(--legal-text-primary)] font-medium">
                    {formatCurrency(clientBalances.find(cb => cb.clientId === transactionForm.clientId)?.balance || 0)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-[var(--legal-text-muted)]">Transaction Amount:</span>
                  <span className={cn(
                    'font-medium',
                    transactionForm.type === 'deposit' ? 'text-green-400' : 'text-red-400'
                  )}>
                    {transactionForm.type === 'deposit' ? '+' : '-'}{formatCurrency(transactionForm.amount)}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[var(--legal-border)] pt-2">
                  <span className="text-[var(--legal-text-primary)] font-semibold">New Balance:</span>
                  <span className="text-[var(--legal-accent)] font-bold">
                    {formatCurrency(
                      (clientBalances.find(cb => cb.clientId === transactionForm.clientId)?.balance || 0) +
                      (transactionForm.type === 'deposit' ? transactionForm.amount : -transactionForm.amount)
                    )}
                  </span>
                </div>
              </div>
            </LegalCard>
          )}

          <div className="flex gap-3 pt-4">
            <LegalButton
              variant="ghost"
              onClick={() => {
                setNewTransactionModalOpen(false);
                resetTransactionForm();
              }}
              fullWidth
            >
              Cancel
            </LegalButton>
            <LegalButton variant="primary" onClick={handleCreateTransaction} fullWidth>
              Record Transaction
            </LegalButton>
          </div>
        </div>
      </LegalModal>

      {/* Transaction Detail Modal */}
      <LegalModal
        isOpen={!!selectedTransaction}
        onClose={() => setSelectedTransaction(null)}
        title="Transaction Details"
        size="md"
      >
        {selectedTransaction && (
          <div className="space-y-4">
            <div className="flex items-center justify-between mb-4">
              <LegalBadge
                variant={selectedTransaction.type === 'deposit' ? 'success' : 'danger'}
              >
                {selectedTransaction.type === 'deposit' ? 'Deposit' : 'Withdrawal'}
              </LegalBadge>
              <span className="text-3xl font-bold text-[var(--legal-accent)]">
                {selectedTransaction.type === 'deposit' ? '+' : '-'}
                {formatCurrency(selectedTransaction.amount)}
              </span>
            </div>

            <div className="space-y-3 bg-[var(--legal-surface-elevated)] p-4 rounded-lg">
              <div className="flex justify-between text-sm">
                <span className="text-[var(--legal-text-muted)]">Transaction ID:</span>
                <span className="text-[var(--legal-text-primary)] font-mono">{selectedTransaction.transactionId}</span>
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-[var(--legal-text-muted)]">Date:</span>
                <span className="text-[var(--legal-text-primary)]">{formatDate(selectedTransaction.date)}</span>
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-[var(--legal-text-muted)]">Client:</span>
                <span className="text-[var(--legal-text-primary)]">{selectedTransaction.clientName}</span>
              </div>

              {selectedTransaction.referenceNumber && (
                <div className="flex justify-between text-sm">
                  <span className="text-[var(--legal-text-muted)]">Reference:</span>
                  <span className="text-[var(--legal-text-primary)] font-mono">{selectedTransaction.referenceNumber}</span>
                </div>
              )}

              <div className="flex justify-between text-sm">
                <span className="text-[var(--legal-text-muted)]">Description:</span>
                <span className="text-[var(--legal-text-primary)] text-right">{selectedTransaction.description}</span>
              </div>

              <div className="flex justify-between text-sm border-t border-[var(--legal-border)] pt-3">
                <span className="text-[var(--legal-text-muted)]">Balance After:</span>
                <span className="text-[var(--legal-accent)] font-bold">{formatCurrency(selectedTransaction.balance || 0)}</span>
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-[var(--legal-text-muted)]">Created By:</span>
                <span className="text-[var(--legal-text-primary)]">{selectedTransaction.createdBy}</span>
              </div>

              <div className="flex justify-between text-sm">
                <span className="text-[var(--legal-text-muted)]">Created At:</span>
                <span className="text-[var(--legal-text-primary)]">{formatDateTime(selectedTransaction.createdAt)}</span>
              </div>
            </div>

            <div className="flex gap-3 pt-4">
              <LegalButton
                variant="danger"
                leftIcon={<XCircle className="w-4 h-4" />}
                onClick={() => handleVoidTransaction(selectedTransaction.transactionId)}
                fullWidth
              >
                Void Transaction
              </LegalButton>
              <LegalButton
                variant="secondary"
                leftIcon={<Download className="w-4 h-4" />}
                fullWidth
              >
                Download Receipt
              </LegalButton>
            </div>
          </div>
        )}
      </LegalModal>

      {/* Filter Modal */}
      <LegalModal
        isOpen={filterModalOpen}
        onClose={() => setFilterModalOpen(false)}
        title="Filter Transactions"
        size="md"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="legal-label">Start Date</label>
              <LegalInput
                type="date"
                value={filters.startDate || ''}
                onChange={e => setFilters({ ...filters, startDate: e.target.value })}
              />
            </div>

            <div>
              <label className="legal-label">End Date</label>
              <LegalInput
                type="date"
                value={filters.endDate || ''}
                onChange={e => setFilters({ ...filters, endDate: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="legal-label">Client</label>
            <LegalSelect
              value={filters.clientId || ''}
              onChange={e => setFilters({ ...filters, clientId: e.target.value })}
              options={[
                { value: '', label: 'All Clients' },
                ...clientBalances.map(cb => ({ value: cb.clientId, label: cb.clientName })),
              ]}
            />
          </div>

          <div>
            <label className="legal-label">Transaction Type</label>
            <LegalSelect
              value={filters.type || ''}
              onChange={e => setFilters({ ...filters, type: e.target.value })}
              options={[
                { value: '', label: 'All Types' },
                { value: 'deposit', label: 'Deposits Only' },
                { value: 'withdrawal', label: 'Withdrawals Only' },
              ]}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <LegalButton
              variant="ghost"
              onClick={() => {
                setFilters({});
                setSearchQuery('');
                setFilterModalOpen(false);
              }}
              fullWidth
            >
              Clear Filters
            </LegalButton>
            <LegalButton variant="primary" onClick={() => setFilterModalOpen(false)} fullWidth>
              Apply
            </LegalButton>
          </div>
        </div>
      </LegalModal>

      {/* Reconciliation Modal */}
      <LegalModal
        isOpen={reconciliationModalOpen}
        onClose={() => setReconciliationModalOpen(false)}
        title="Trust Account Reconciliation"
        size="lg"
      >
        <div className="space-y-6">
          <div className="text-center">
            <RefreshCw className="w-16 h-16 mx-auto mb-4 text-[var(--legal-primary)]" />
            <h3 className="text-xl font-semibold text-[var(--legal-text-primary)] mb-2">Three-Way Reconciliation</h3>
            <p className="text-[var(--legal-text-muted)]">
              Verify that bank statement, book balance, and client ledger all match
            </p>
          </div>

          <div className="grid grid-cols-3 gap-4">
            <div className="text-center p-4 bg-[var(--legal-surface-elevated)] rounded-lg border border-[var(--legal-border)]">
              <p className="text-[var(--legal-text-muted)] text-xs mb-2">Bank Statement</p>
              <LegalInput
                type="number"
                step="0.01"
                value={reconciliation.bankStatementBalance}
                onChange={e => setReconciliation({ ...reconciliation, bankStatementBalance: parseFloat(e.target.value) || 0 })}
                className="text-center font-bold"
              />
            </div>

            <div className="text-center p-4 bg-[var(--legal-surface-elevated)] rounded-lg border border-[var(--legal-border)]">
              <p className="text-[var(--legal-text-muted)] text-xs mb-2">Book Balance</p>
              <p className="text-2xl font-bold text-[var(--legal-text-primary)]">
                {formatCurrency(totalTrustBalance)}
              </p>
            </div>

            <div className="text-center p-4 bg-[var(--legal-surface-elevated)] rounded-lg border border-[var(--legal-border)]">
              <p className="text-[var(--legal-text-muted)] text-xs mb-2">Client Ledger</p>
              <p className="text-2xl font-bold text-[var(--legal-text-primary)]">
                {formatCurrency(clientBalances.reduce((sum, cb) => sum + cb.balance, 0))}
              </p>
            </div>
          </div>

          {reconciliation.bankStatementBalance === totalTrustBalance &&
           totalTrustBalance === clientBalances.reduce((sum, cb) => sum + cb.balance, 0) ? (
            <div className="p-4 bg-green-950/30 border border-green-500/50 rounded-lg flex items-center gap-3">
              <CheckCircle className="w-6 h-6 text-green-400" />
              <div>
                <h4 className="text-[var(--legal-text-primary)] font-semibold">Ready to Complete</h4>
                <p className="text-[var(--legal-text-secondary)] text-sm">All balances match. You can complete this reconciliation.</p>
              </div>
            </div>
          ) : (
            <div className="p-4 bg-red-950/30 border border-red-500/50 rounded-lg flex items-center gap-3">
              <AlertCircle className="w-6 h-6 text-red-400" />
              <div>
                <h4 className="text-[var(--legal-text-primary)] font-semibold">Balances Do Not Match</h4>
                <p className="text-[var(--legal-text-secondary)] text-sm">
                  Difference: {formatCurrency(Math.abs(reconciliation.bankStatementBalance - totalTrustBalance))}
                </p>
              </div>
            </div>
          )}

          <div className="flex gap-3">
            <LegalButton
              variant="ghost"
              onClick={() => setReconciliationModalOpen(false)}
              fullWidth
            >
              Cancel
            </LegalButton>
            <LegalButton
              variant="primary"
              onClick={handleCompleteReconciliation}
              disabled={reconciliation.bankStatementBalance !== totalTrustBalance}
              fullWidth
            >
              Complete Reconciliation
            </LegalButton>
          </div>
        </div>
      </LegalModal>
    </div>
  );
};
