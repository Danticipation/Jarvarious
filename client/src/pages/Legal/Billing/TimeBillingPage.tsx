/**
 * LegalFlo - Time & Billing Page
 * Time tracking, time entries, and invoice management
 * Full CRUD operations with invoice generation and payment tracking
 *
 * Enterprise Features:
 * - Backend API integration with caching
 * - Real-time time tracking
 * - Invoice generation and management
 * - Performance optimized with memoization
 * - Comprehensive error handling
 */

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Clock,
  Plus,
  DollarSign,
  FileText,
  Download,
  Send,
  Edit,
  Trash2,
  Filter,
  Search,
  CheckSquare,
  Square,
  Calendar,
  User,
  CreditCard,
  Eye,
  Printer,
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { format, subDays, startOfMonth, endOfMonth } from 'date-fns';
import { LegalButton } from '@/components/legal/ui/LegalButton';
import { LegalCard } from '@/components/legal/ui/LegalCard';
import { LegalInput } from '@/components/legal/ui/LegalInput';
import { LegalTextarea } from '@/components/legal/ui/LegalTextarea';
import { LegalSelect } from '@/components/legal/ui/LegalSelect';
import { LegalTable, LegalTableColumn } from '@/components/legal/ui/LegalTable';
import { LegalBadge } from '@/components/legal/ui/LegalBadge';
import { LegalMetricsCard } from '@/components/legal/widgets/LegalMetricsCard';
import { TimerWidget } from '@/components/legal/widgets/TimerWidget';
import { LegalModal } from '@/components/legal/ui/LegalModal';
import { LegalSkeleton } from '@/components/legal/ui/LegalSkeleton';
import { LegalCheckbox } from '@/components/legal/ui/LegalCheckbox';
import { LegalErrorState } from '@/components/legal/ui/LegalErrorState';
import { TimeEntry, Invoice, InvoiceStatus } from '@/types/legal';
import { formatCurrency, formatHours, formatDate, formatDateTime } from '@/lib/legalTheme';
import { apiClient } from '@/services/apiClient';
import { useLegalSettings } from '@/contexts/LegalSettingsContext';
import { toast } from '@/components/legal/ui/LegalToast';
import { cn } from '@/lib/utils';
import { exportToCSV, exportToPDF, formatDateForExport, formatCurrencyForExport, formatStatusForExport, type ExportColumn } from '@/utils/exportUtils';
import { ChevronDown } from 'lucide-react';

// ============================================================================
// TYPES
// ============================================================================

interface TimeEntryFormData {
  matterId?: string;
  date: string;
  hours: number;
  description: string;
  billable: boolean;
  billingRate: number;
}

interface InvoiceFormData {
  clientId?: string;
  matterId?: string;
  issueDate: string;
  dueDate: string;
  notes?: string;
  selectedEntries: string[];
}

interface PaymentFormData {
  amount: number;
  paymentDate: string;
  paymentMethod: string;
  reference?: string;
  notes?: string;
}

interface TimeFilters {
  startDate?: string;
  endDate?: string;
  matterId?: string;
  attorney?: string;
  invoiced?: boolean;
}

interface InvoiceFilters {
  status?: InvoiceStatus;
  clientId?: string;
  startDate?: string;
  endDate?: string;
}

// ============================================================================
// MOCK DATA (with current dates)
// ============================================================================

const generateMockTimeEntries = (): TimeEntry[] => {
  const today = new Date();
  const yesterday = subDays(today, 1);
  const twoDaysAgo = subDays(today, 2);
  const threeDaysAgo = subDays(today, 3);
  const weekAgo = subDays(today, 7);

  return [
    {
      entryId: 't1',
      matterId: 'm1',
      matterNumber: '2024-0001',
      attorney: 'Sarah Johnson',
      date: format(today, 'yyyy-MM-dd'),
      hours: 2.5,
      description: 'Research case law for motion to dismiss',
      billable: true,
      billingRate: 350,
      amount: 875,
      invoiced: false,
      createdAt: new Date().toISOString(),
    },
    {
      entryId: 't2',
      matterId: 'm2',
      matterNumber: '2024-0002',
      attorney: 'Michael Chen',
      date: format(yesterday, 'yyyy-MM-dd'),
      hours: 1.5,
      description: 'Client consultation - Operating agreement review',
      billable: true,
      billingRate: 300,
      amount: 450,
      invoiced: false,
      createdAt: subDays(new Date(), 1).toISOString(),
    },
    {
      entryId: 't3',
      matterId: 'm1',
      matterNumber: '2024-0001',
      attorney: 'Sarah Johnson',
      date: format(twoDaysAgo, 'yyyy-MM-dd'),
      hours: 3.0,
      description: 'Draft motion to dismiss',
      billable: true,
      billingRate: 350,
      amount: 1050,
      invoiced: true,
      invoiceId: 'inv1',
      createdAt: subDays(new Date(), 2).toISOString(),
    },
    {
      entryId: 't4',
      matterId: 'm1',
      matterNumber: '2024-0001',
      attorney: 'Emily Davis',
      date: format(threeDaysAgo, 'yyyy-MM-dd'),
      hours: 4.5,
      description: 'Discovery document review',
      billable: true,
      billingRate: 275,
      amount: 1237.50,
      invoiced: false,
      createdAt: subDays(new Date(), 3).toISOString(),
    },
    {
      entryId: 't5',
      matterId: 'm3',
      matterNumber: '2024-0003',
      attorney: 'Michael Chen',
      date: format(weekAgo, 'yyyy-MM-dd'),
      hours: 1.0,
      description: 'Internal team meeting - case strategy',
      billable: false,
      billingRate: 300,
      amount: 0,
      invoiced: false,
      createdAt: subDays(new Date(), 7).toISOString(),
    },
  ];
};

const generateMockInvoices = (): Invoice[] => {
  const today = new Date();

  return [
    {
      invoiceId: 'inv1',
      invoiceNumber: 'INV-2024-00001',
      clientId: 'c1',
      clientName: 'John Smith',
      matterId: 'm1',
      matterNumber: '2024-0001',
      status: 'sent',
      issueDate: format(subDays(today, 10), 'yyyy-MM-dd'),
      dueDate: format(subDays(today, -20), 'yyyy-MM-dd'),
      lineItems: [
        {
          lineItemId: 'li1',
          description: 'Legal services - December',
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
      issueDate: format(subDays(today, 30), 'yyyy-MM-dd'),
      dueDate: format(subDays(today, 0), 'yyyy-MM-dd'),
      paidDate: format(subDays(today, 5), 'yyyy-MM-dd'),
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
    {
      invoiceId: 'inv3',
      invoiceNumber: 'INV-2024-00003',
      clientId: 'c1',
      clientName: 'John Smith',
      matterId: 'm1',
      matterNumber: '2024-0001',
      status: 'overdue',
      issueDate: format(subDays(today, 45), 'yyyy-MM-dd'),
      dueDate: format(subDays(today, 15), 'yyyy-MM-dd'),
      lineItems: [
        {
          lineItemId: 'li3',
          description: 'Legal services - November',
          hours: 8,
          rate: 350,
          amount: 2800,
        },
      ],
      subtotal: 2800,
      tax: 0,
      total: 2800,
      amountPaid: 1000,
      balance: 1800,
    },
  ];
};

// ============================================================================
// COMPONENT
// ============================================================================

export const TimeBillingPage: React.FC = () => {
  const { dataMode } = useLegalSettings();

  // State
  const [activeTab, setActiveTab] = useState<'time' | 'invoices'>('time');
  const [showTimer, setShowTimer] = useState(true);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Data
  const [timeEntries, setTimeEntries] = useState<TimeEntry[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);

  // Filters
  const [timeFilters, setTimeFilters] = useState<TimeFilters>({});
  const [invoiceFilters, setInvoiceFilters] = useState<InvoiceFilters>({});
  const [timeSearchQuery, setTimeSearchQuery] = useState('');
  const [invoiceSearchQuery, setInvoiceSearchQuery] = useState('');

  // Modals
  const [newTimeEntryModalOpen, setNewTimeEntryModalOpen] = useState(false);
  const [newInvoiceModalOpen, setNewInvoiceModalOpen] = useState(false);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [timeFilterModalOpen, setTimeFilterModalOpen] = useState(false);
  const [invoiceFilterModalOpen, setInvoiceFilterModalOpen] = useState(false);

  // Selection
  const [selectedTimeEntries, setSelectedTimeEntries] = useState<Set<string>>(new Set());

  // Export dropdowns
  const [showTimeEntriesExportMenu, setShowTimeEntriesExportMenu] = useState(false);
  const [showInvoicesExportMenu, setShowInvoicesExportMenu] = useState(false);

  // Forms
  const [timeEntryForm, setTimeEntryForm] = useState<TimeEntryFormData>({
    date: format(new Date(), 'yyyy-MM-dd'),
    hours: 1,
    description: '',
    billable: true,
    billingRate: 350,
  });

  const [invoiceForm, setInvoiceForm] = useState<InvoiceFormData>({
    issueDate: format(new Date(), 'yyyy-MM-dd'),
    dueDate: format(subDays(new Date(), -30), 'yyyy-MM-dd'),
    selectedEntries: [],
  });

  const [paymentForm, setPaymentForm] = useState<PaymentFormData>({
    amount: 0,
    paymentDate: format(new Date(), 'yyyy-MM-dd'),
    paymentMethod: 'check',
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

      const [timeResponse, invoiceResponse] = await Promise.all([
        apiClient.get<TimeEntry[]>('/api/legal/billing/time-entries', {
          params: { dataMode },
          cache: { enabled: true, ttl: 30000 },
        }),
        apiClient.get<Invoice[]>('/api/legal/billing/invoices', {
          params: { dataMode },
          cache: { enabled: true, ttl: 30000 },
        }),
      ]);

      if (timeResponse.success && timeResponse.data) {
        setTimeEntries(timeResponse.data);
      } else {
        throw new Error(timeResponse.error?.message || 'Failed to load time entries');
      }

      if (invoiceResponse.success && invoiceResponse.data) {
        setInvoices(invoiceResponse.data);
      } else {
        throw new Error(invoiceResponse.error?.message || 'Failed to load invoices');
      }
    } catch (err: any) {
      console.error('Error fetching billing data:', err);
      setError(err.message || 'Failed to load billing data');

      if (!showLoading) {
        toast.error('Failed to refresh billing data');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [dataMode]);

  const handleRefresh = useCallback(async () => {
    await fetchData(false);
    toast.success('Billing data refreshed');
  }, [fetchData]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // ============================================================================
  // COMPUTED VALUES (Memoized for performance)
  // ============================================================================

  const filteredTimeEntries = useMemo(() => {
    let filtered = [...timeEntries];

    // Date range filter
    if (timeFilters.startDate) {
      filtered = filtered.filter(e => e.date >= timeFilters.startDate!);
    }
    if (timeFilters.endDate) {
      filtered = filtered.filter(e => e.date <= timeFilters.endDate!);
    }

    // Matter filter
    if (timeFilters.matterId) {
      filtered = filtered.filter(e => e.matterId === timeFilters.matterId);
    }

    // Attorney filter
    if (timeFilters.attorney) {
      filtered = filtered.filter(e => e.attorney === timeFilters.attorney);
    }

    // Invoiced filter
    if (timeFilters.invoiced !== undefined) {
      filtered = filtered.filter(e => e.invoiced === timeFilters.invoiced);
    }

    // Search filter
    if (timeSearchQuery.trim()) {
      const query = timeSearchQuery.toLowerCase();
      filtered = filtered.filter(e =>
        e.description.toLowerCase().includes(query) ||
        e.matterNumber?.toLowerCase().includes(query) ||
        e.attorney?.toLowerCase().includes(query)
      );
    }

    return filtered;
  }, [timeEntries, timeFilters, timeSearchQuery]);

  const filteredInvoices = useMemo(() => {
    let filtered = [...invoices];

    // Status filter
    if (invoiceFilters.status) {
      filtered = filtered.filter(inv => inv.status === invoiceFilters.status);
    }

    // Client filter
    if (invoiceFilters.clientId) {
      filtered = filtered.filter(inv => inv.clientId === invoiceFilters.clientId);
    }

    // Date range filter
    if (invoiceFilters.startDate) {
      filtered = filtered.filter(inv => inv.issueDate >= invoiceFilters.startDate!);
    }
    if (invoiceFilters.endDate) {
      filtered = filtered.filter(inv => inv.issueDate <= invoiceFilters.endDate!);
    }

    // Search filter
    if (invoiceSearchQuery.trim()) {
      const query = invoiceSearchQuery.toLowerCase();
      filtered = filtered.filter(inv =>
        inv.invoiceNumber.toLowerCase().includes(query) ||
        inv.clientName.toLowerCase().includes(query) ||
        inv.matterNumber?.toLowerCase().includes(query)
      );
    }

    return filtered;
  }, [invoices, invoiceFilters, invoiceSearchQuery]);

  // ============================================================================
  // TIME ENTRY OPERATIONS
  // ============================================================================

  const handleCreateTimeEntry = useCallback(async () => {
    if (!timeEntryForm.description.trim()) {
      toast.error('Please enter a description');
      return;
    }

    try {
      const amount = timeEntryForm.billable ? timeEntryForm.hours * timeEntryForm.billingRate : 0;
      const response = await apiClient.post<TimeEntry>('/api/legal/billing/time-entries', {
        ...timeEntryForm,
        amount,
      });

      if (response.success && response.data) {
        setTimeEntries((prev) => [response.data!, ...prev]);
        toast.success('Time entry created successfully');
        setNewTimeEntryModalOpen(false);
        resetTimeEntryForm();
        fetchData(false);
      } else {
        throw new Error(response.error?.message || 'Failed to create time entry');
      }
    } catch (err: any) {
      console.error('Error creating time entry:', err);
      toast.error(err.message || 'Failed to create time entry');
    }
  }, [timeEntryForm, fetchData]);

  const handleDeleteTimeEntry = useCallback(async (entryId: string) => {
    if (!confirm('Are you sure you want to delete this time entry?')) return;

    try {
      const response = await apiClient.delete(`/api/legal/billing/time-entries/${entryId}`);

      if (response.success) {
        setTimeEntries((prev) => prev.filter((e) => e.entryId !== entryId));
        toast.success('Time entry deleted successfully');
      } else {
        throw new Error(response.error?.message || 'Failed to delete time entry');
      }
    } catch (err: any) {
      console.error('Error deleting time entry:', err);
      toast.error(err.message || 'Failed to delete time entry');
    }
  }, []);

  const handleTimerSave = useCallback(async (entry: { matterId: string; hours: number; description: string }) => {
    try {
      const amount = entry.hours * 350; // Default rate
      const response = await apiClient.post<TimeEntry>('/api/legal/billing/time-entries', {
        ...entry,
        date: format(new Date(), 'yyyy-MM-dd'),
        billable: true,
        billingRate: 350,
        amount,
      });

      if (response.success && response.data) {
        setTimeEntries((prev) => [response.data!, ...prev]);
        toast.success('Time entry saved from timer');
        fetchData(false);
      } else {
        throw new Error(response.error?.message || 'Failed to save time entry');
      }
    } catch (err: any) {
      console.error('Error saving time entry:', err);
      toast.error(err.message || 'Failed to save time entry');
    }
  }, [fetchData]);

  const resetTimeEntryForm = useCallback(() => {
    setTimeEntryForm({
      date: format(new Date(), 'yyyy-MM-dd'),
      hours: 1,
      description: '',
      billable: true,
      billingRate: 350,
    });
  }, []);

  // ============================================================================
  // INVOICE OPERATIONS
  // ============================================================================

  const handleCreateInvoice = useCallback(async () => {
    const entriesToInvoice = Array.from(selectedTimeEntries).map(id =>
      timeEntries.find(e => e.entryId === id)
    ).filter(Boolean) as TimeEntry[];

    if (entriesToInvoice.length === 0) {
      toast.error('Please select time entries to invoice');
      return;
    }

    try {
      const subtotal = entriesToInvoice.reduce((sum, e) => sum + e.amount, 0);
      const lineItems = entriesToInvoice.map(e => ({
        lineItemId: `li${Date.now()}_${e.entryId}`,
        description: e.description,
        hours: e.hours,
        rate: e.billingRate,
        amount: e.amount,
      }));

      const invoiceData = {
        ...invoiceForm,
        clientId: invoiceForm.clientId || entriesToInvoice[0].matterId || '',
        matterId: invoiceForm.matterId || entriesToInvoice[0].matterId,
        lineItems,
        subtotal,
        tax: 0,
        total: subtotal,
        selectedEntryIds: Array.from(selectedTimeEntries),
      };

      const response = await apiClient.post<Invoice>('/api/legal/billing/invoices', invoiceData);

      if (response.success && response.data) {
        setInvoices((prev) => [response.data!, ...prev]);
        // Mark time entries as invoiced
        setTimeEntries((prev) => prev.map(e =>
          selectedTimeEntries.has(e.entryId) ? { ...e, invoiced: true, invoiceId: response.data!.invoiceId } : e
        ));
        toast.success('Invoice created successfully');
        setNewInvoiceModalOpen(false);
        setSelectedTimeEntries(new Set());
        fetchData(false);
      } else {
        throw new Error(response.error?.message || 'Failed to create invoice');
      }
    } catch (err: any) {
      console.error('Error creating invoice:', err);
      toast.error(err.message || 'Failed to create invoice');
    }
  }, [selectedTimeEntries, timeEntries, invoiceForm, fetchData]);

  const handleRecordPayment = useCallback(async () => {
    if (!selectedInvoice) return;

    if (paymentForm.amount <= 0 || paymentForm.amount > selectedInvoice.balance) {
      toast.error('Invalid payment amount');
      return;
    }

    try {
      const response = await apiClient.post(`/api/legal/billing/invoices/${selectedInvoice.invoiceId}/payment`, paymentForm);

      if (response.success) {
        const newAmountPaid = selectedInvoice.amountPaid + paymentForm.amount;
        const newBalance = selectedInvoice.balance - paymentForm.amount;
        const newStatus: InvoiceStatus = newBalance === 0 ? 'paid' : selectedInvoice.status;

        setInvoices((prev) => prev.map(inv =>
          inv.invoiceId === selectedInvoice.invoiceId
            ? { ...inv, amountPaid: newAmountPaid, balance: newBalance, status: newStatus, paidDate: newBalance === 0 ? paymentForm.paymentDate : undefined }
            : inv
        ));

        toast.success(`Payment of ${formatCurrency(paymentForm.amount)} recorded successfully`);
        setPaymentModalOpen(false);
        setSelectedInvoice(null);
        setPaymentForm({
          amount: 0,
          paymentDate: format(new Date(), 'yyyy-MM-dd'),
          paymentMethod: 'check',
        });
        fetchData(false);
      } else {
        throw new Error(response.error?.message || 'Failed to record payment');
      }
    } catch (err: any) {
      console.error('Error recording payment:', err);
      toast.error(err.message || 'Failed to record payment');
    }
  }, [selectedInvoice, paymentForm, fetchData]);

  const handleSendInvoice = useCallback(async (invoice: Invoice) => {
    try {
      const response = await apiClient.post(`/api/legal/billing/invoices/${invoice.invoiceId}/send`);

      if (response.success) {
        setInvoices((prev) => prev.map(inv =>
          inv.invoiceId === invoice.invoiceId ? { ...inv, status: 'sent' } : inv
        ));
        toast.success(`Invoice ${invoice.invoiceNumber} sent successfully`);
      } else {
        throw new Error(response.error?.message || 'Failed to send invoice');
      }
    } catch (err: any) {
      console.error('Error sending invoice:', err);
      toast.error(err.message || 'Failed to send invoice');
    }
  }, []);

  const handleDownloadInvoice = useCallback((invoice: Invoice) => {
    toast.info(`Downloading invoice ${invoice.invoiceNumber}...`);
    // In production, this would generate and download a PDF
  }, []);

  // ============================================================================
  // EXPORT HANDLERS
  // ============================================================================

  const handleExportTimeEntries = useCallback(async (format: 'csv' | 'pdf') => {
    if (filteredTimeEntries.length === 0) {
      toast.error('No time entries to export');
      return;
    }

    const columns: ExportColumn<TimeEntry>[] = [
      { header: 'Date', key: 'date', format: formatDateForExport },
      { header: 'Matter #', key: 'matterNumber' },
      { header: 'Description', key: 'description' },
      { header: 'Attorney', key: 'attorney' },
      { header: 'Hours', key: 'hours', format: (val) => String(val) },
      { header: 'Amount', key: 'amount', format: formatCurrencyForExport },
      { header: 'Status', key: (e) => e.invoiced ? 'Invoiced' : 'Unbilled' },
    ];

    const date = new Date().toISOString().split('T')[0];
    const filename = `time-entries-${date}.${format}`;

    try {
      if (format === 'csv') {
        exportToCSV({ filename, data: filteredTimeEntries, columns });
      } else {
        await exportToPDF({
          filename,
          title: 'Time Entries',
          subtitle: `All Time Entries (${filteredTimeEntries.length})`,
          data: filteredTimeEntries,
          columns,
          orientation: 'landscape',
        });
      }
      toast.success(`Exported ${filteredTimeEntries.length} time entries as ${format.toUpperCase()}`);
    } catch (error: any) {
      console.error('Error exporting time entries:', error);
      toast.error(error.message || 'Failed to export time entries');
    }
  }, [filteredTimeEntries]);

  const handleExportInvoices = useCallback(async (format: 'csv' | 'pdf') => {
    if (filteredInvoices.length === 0) {
      toast.error('No invoices to export');
      return;
    }

    const columns: ExportColumn<Invoice>[] = [
      { header: 'Invoice #', key: 'invoiceNumber' },
      { header: 'Client', key: 'clientName' },
      { header: 'Issue Date', key: 'issueDate', format: formatDateForExport },
      { header: 'Due Date', key: 'dueDate', format: formatDateForExport },
      { header: 'Total', key: 'total', format: formatCurrencyForExport },
      { header: 'Balance', key: 'balance', format: formatCurrencyForExport },
      { header: 'Status', key: 'status', format: formatStatusForExport },
    ];

    const date = new Date().toISOString().split('T')[0];
    const filename = `invoices-${date}.${format}`;

    try {
      if (format === 'csv') {
        exportToCSV({ filename, data: filteredInvoices, columns });
      } else {
        await exportToPDF({
          filename,
          title: 'Invoices',
          subtitle: `All Invoices (${filteredInvoices.length})`,
          data: filteredInvoices,
          columns,
          orientation: 'landscape',
        });
      }
      toast.success(`Exported ${filteredInvoices.length} invoices as ${format.toUpperCase()}`);
    } catch (error: any) {
      console.error('Error exporting invoices:', error);
      toast.error(error.message || 'Failed to export invoices');
    }
  }, [filteredInvoices]);

  // ============================================================================
  // SELECTION HANDLERS
  // ============================================================================

  const toggleTimeEntrySelection = useCallback((entryId: string) => {
    const newSelection = new Set(selectedTimeEntries);
    if (newSelection.has(entryId)) {
      newSelection.delete(entryId);
    } else {
      newSelection.add(entryId);
    }
    setSelectedTimeEntries(newSelection);
  }, [selectedTimeEntries]);

  const toggleAllTimeEntries = useCallback(() => {
    if (selectedTimeEntries.size === filteredTimeEntries.filter(e => !e.invoiced).length) {
      setSelectedTimeEntries(new Set());
    } else {
      setSelectedTimeEntries(new Set(filteredTimeEntries.filter(e => !e.invoiced).map(e => e.entryId)));
    }
  }, [selectedTimeEntries, filteredTimeEntries]);

  // ============================================================================
  // COMPUTED VALUES (Memoized for performance)
  // ============================================================================

  const unbilledEntries = useMemo(() => timeEntries.filter(e => !e.invoiced && e.billable), [timeEntries]);
  const unbilledAmount = useMemo(() => unbilledEntries.reduce((sum, e) => sum + e.amount, 0), [unbilledEntries]);
  const unbilledHours = useMemo(() => unbilledEntries.reduce((sum, e) => sum + e.hours, 0), [unbilledEntries]);

  const totalInvoiced = useMemo(() => invoices.reduce((sum, inv) => sum + inv.total, 0), [invoices]);
  const totalPaid = useMemo(() => invoices.reduce((sum, inv) => sum + inv.amountPaid, 0), [invoices]);
  const totalOutstanding = useMemo(() => totalInvoiced - totalPaid, [totalInvoiced, totalPaid]);

  const selectedEntriesTotal = useMemo(() => {
    return Array.from(selectedTimeEntries)
      .map(id => timeEntries.find(e => e.entryId === id))
      .filter(Boolean)
      .reduce((sum, e) => sum + e!.amount, 0);
  }, [selectedTimeEntries, timeEntries]);

  const selectedEntriesHours = useMemo(() => {
    return Array.from(selectedTimeEntries)
      .map(id => timeEntries.find(e => e.entryId === id))
      .filter(Boolean)
      .reduce((sum, e) => sum + e!.hours, 0);
  }, [selectedTimeEntries, timeEntries]);

  // ============================================================================
  // TABLE COLUMNS
  // ============================================================================

  const timeEntryColumns: LegalTableColumn<TimeEntry>[] = [
    {
      key: 'select',
      label: '',
      width: '40px',
      render: (_value, entry) => (
        entry.invoiced ? null : (
          <div onClick={(e) => e.stopPropagation()}>
            <LegalCheckbox
              checked={selectedTimeEntries.has(entry.entryId)}
              onChange={() => toggleTimeEntrySelection(entry.entryId)}
            />
          </div>
        )
      ),
    },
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
      render: value => <span className="font-mono text-[var(--legal-primary)]">{value}</span>,
    },
    {
      key: 'description',
      label: 'Description',
    },
    {
      key: 'attorney',
      label: 'Attorney',
      width: '150px',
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
      render: value => <span className="font-semibold text-[var(--legal-accent)]">{formatCurrency(value)}</span>,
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
    {
      key: 'actions',
      label: '',
      width: '80px',
      render: (_value, entry) => (
        !entry.invoiced ? (
          <div className="flex gap-1">
            <LegalButton
              variant="ghost"
              size="icon-sm"
              onClick={(e) => {
                e.stopPropagation();
                handleDeleteTimeEntry(entry.entryId);
              }}
            >
              <Trash2 className="w-4 h-4" />
            </LegalButton>
          </div>
        ) : null
      ),
    },
  ];

  const invoiceColumns: LegalTableColumn<Invoice>[] = [
    {
      key: 'invoiceNumber',
      label: 'Invoice #',
      width: '150px',
      render: value => <span className="font-mono text-[var(--legal-primary)]">{value}</span>,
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
      render: value => <span className="font-semibold text-[var(--legal-accent)]">{formatCurrency(value)}</span>,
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
    {
      key: 'actions',
      label: '',
      width: '120px',
      render: (_value, invoice) => (
        <div className="flex gap-1">
          <LegalButton
            variant="ghost"
            size="icon-sm"
            onClick={(e) => {
              e.stopPropagation();
              setSelectedInvoice(invoice);
            }}
            title="View details"
          >
            <Eye className="w-4 h-4" />
          </LegalButton>
          <LegalButton
            variant="ghost"
            size="icon-sm"
            onClick={(e) => {
              e.stopPropagation();
              handleDownloadInvoice(invoice);
            }}
            title="Download PDF"
          >
            <Download className="w-4 h-4" />
          </LegalButton>
          {invoice.status === 'draft' && (
            <LegalButton
              variant="ghost"
              size="icon-sm"
              onClick={(e) => {
                e.stopPropagation();
                handleSendInvoice(invoice);
              }}
              title="Send invoice"
            >
              <Send className="w-4 h-4" />
            </LegalButton>
          )}
        </div>
      ),
    },
  ];

  // ============================================================================
  // RENDER
  // ============================================================================

  // Error state
  if (error && timeEntries.length === 0 && invoices.length === 0 && !loading) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[var(--legal-text-primary)]">
            Time & Billing
          </h1>
        </div>

        <LegalCard>
          <LegalErrorState
            title="Failed to Load Billing Data"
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
        <div className="grid grid-cols-4 gap-6">
          <LegalSkeleton height={120} />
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
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[var(--legal-text-primary)]">Time & Billing</h1>
          <p className="text-sm sm:text-base text-[var(--legal-text-secondary)] mt-1">Track time and manage invoices</p>
        </div>

        <div className="flex flex-wrap gap-2 sm:gap-3 w-full sm:w-auto">
          <LegalButton
            variant="ghost"
            size="sm"
            leftIcon={<RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />}
            onClick={handleRefresh}
            disabled={refreshing}
            title="Refresh billing data"
          >
            <span className="hidden sm:inline">Refresh</span>
          </LegalButton>
          <LegalButton
            variant="secondary"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={() => setNewTimeEntryModalOpen(true)}
          >
            Manual Entry
          </LegalButton>
          <LegalButton
            variant="secondary"
            leftIcon={<Clock className="w-4 h-4" />}
            onClick={() => setShowTimer(!showTimer)}
          >
            {showTimer ? 'Hide' : 'Show'} Timer
          </LegalButton>
          <LegalButton
            variant="premium"
            leftIcon={<FileText className="w-4 h-4" />}
            onClick={() => setNewInvoiceModalOpen(true)}
            disabled={selectedTimeEntries.size === 0}
          >
            New Invoice {selectedTimeEntries.size > 0 && `(${selectedTimeEntries.size})`}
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
          subtitle={`${invoices.length} invoices`}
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
      <div className="flex items-center justify-between border-b-2 border-[var(--legal-border)]">
        <div className="flex gap-1">
          <button
            onClick={() => setActiveTab('time')}
            className={cn(
              'px-5 py-3 font-semibold text-sm transition-all relative',
              activeTab === 'time'
                ? 'text-[var(--legal-primary)]'
                : 'text-[var(--legal-text-muted)] hover:text-[var(--legal-text-primary)] hover:bg-[var(--legal-surface-hover)]',
              'rounded-t-lg'
            )}
          >
            Time Entries ({filteredTimeEntries.length})
            {activeTab === 'time' && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[var(--legal-primary)]" />
            )}
          </button>

          <button
            onClick={() => setActiveTab('invoices')}
            className={cn(
              'px-5 py-3 font-semibold text-sm transition-all relative',
              activeTab === 'invoices'
                ? 'text-[var(--legal-primary)]'
                : 'text-[var(--legal-text-muted)] hover:text-[var(--legal-text-primary)] hover:bg-[var(--legal-surface-hover)]',
              'rounded-t-lg'
            )}
          >
            Invoices ({filteredInvoices.length})
            {activeTab === 'invoices' && (
              <div className="absolute bottom-0 left-0 right-0 h-0.5 bg-[var(--legal-primary)]" />
            )}
          </button>
        </div>

        {activeTab === 'time' && selectedTimeEntries.size > 0 && (
          <div className="flex items-center gap-3 pb-2">
            <span className="text-sm text-[var(--legal-text-muted)]">
              {selectedTimeEntries.size} selected • {formatHours(selectedEntriesHours)} • {formatCurrency(selectedEntriesTotal)}
            </span>
            <LegalButton
              variant="primary"
              size="sm"
              leftIcon={<FileText className="w-4 h-4" />}
              onClick={() => setNewInvoiceModalOpen(true)}
            >
              Create Invoice
            </LegalButton>
          </div>
        )}
      </div>

      {/* Time Entries Tab */}
      {activeTab === 'time' && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--legal-text-muted)]" />
              <LegalInput
                placeholder="Search time entries..."
                value={timeSearchQuery}
                onChange={e => setTimeSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            <LegalButton
              variant="secondary"
              leftIcon={<Filter className="w-4 h-4" />}
              onClick={() => setTimeFilterModalOpen(true)}
            >
              Filter
              {Object.keys(timeFilters).filter(k => timeFilters[k as keyof TimeFilters]).length > 0 && (
                <LegalBadge variant="primary" size="sm" className="ml-2">
                  {Object.keys(timeFilters).filter(k => timeFilters[k as keyof TimeFilters]).length}
                </LegalBadge>
              )}
            </LegalButton>

            {unbilledEntries.length > 0 && (
              <LegalButton
                variant="ghost"
                onClick={toggleAllTimeEntries}
              >
                {selectedTimeEntries.size === filteredTimeEntries.filter(e => !e.invoiced).length ? 'Deselect All' : 'Select All Unbilled'}
              </LegalButton>
            )}

            {/* Export Button */}
            <div className="relative">
              <LegalButton
                variant="ghost"
                leftIcon={<Download className="w-4 h-4" />}
                rightIcon={<ChevronDown className="w-4 h-4" />}
                onClick={() => setShowTimeEntriesExportMenu(!showTimeEntriesExportMenu)}
              >
                Export
              </LegalButton>

              {showTimeEntriesExportMenu && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowTimeEntriesExportMenu(false)}
                  />
                  <div className="absolute right-0 mt-2 w-48 bg-[var(--legal-surface-elevated)] border border-[var(--legal-border)] rounded-lg shadow-lg py-2 z-20">
                    <button
                      onClick={() => {
                        handleExportTimeEntries('csv');
                        setShowTimeEntriesExportMenu(false);
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-[var(--legal-text-primary)] hover:bg-[var(--legal-surface-hover)] transition-colors"
                    >
                      Export as CSV
                    </button>
                    <button
                      onClick={() => {
                        handleExportTimeEntries('pdf');
                        setShowTimeEntriesExportMenu(false);
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-[var(--legal-text-primary)] hover:bg-[var(--legal-surface-hover)] transition-colors"
                    >
                      Export as PDF
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          <LegalTable
            columns={timeEntryColumns}
            data={filteredTimeEntries}
            sortBy="date"
            sortDirection="desc"
            emptyMessage="No time entries found. Start the timer or add a manual entry."
          />
        </div>
      )}

      {/* Invoices Tab */}
      {activeTab === 'invoices' && (
        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--legal-text-muted)]" />
              <LegalInput
                placeholder="Search invoices..."
                value={invoiceSearchQuery}
                onChange={e => setInvoiceSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>

            <LegalButton
              variant="secondary"
              leftIcon={<Filter className="w-4 h-4" />}
              onClick={() => setInvoiceFilterModalOpen(true)}
            >
              Filter
              {Object.keys(invoiceFilters).filter(k => invoiceFilters[k as keyof InvoiceFilters]).length > 0 && (
                <LegalBadge variant="primary" size="sm" className="ml-2">
                  {Object.keys(invoiceFilters).filter(k => invoiceFilters[k as keyof InvoiceFilters]).length}
                </LegalBadge>
              )}
            </LegalButton>

            {/* Export Button */}
            <div className="relative">
              <LegalButton
                variant="ghost"
                leftIcon={<Download className="w-4 h-4" />}
                rightIcon={<ChevronDown className="w-4 h-4" />}
                onClick={() => setShowInvoicesExportMenu(!showInvoicesExportMenu)}
              >
                Export
              </LegalButton>

              {showInvoicesExportMenu && (
                <>
                  <div
                    className="fixed inset-0 z-10"
                    onClick={() => setShowInvoicesExportMenu(false)}
                  />
                  <div className="absolute right-0 mt-2 w-48 bg-[var(--legal-surface-elevated)] border border-[var(--legal-border)] rounded-lg shadow-lg py-2 z-20">
                    <button
                      onClick={() => {
                        handleExportInvoices('csv');
                        setShowInvoicesExportMenu(false);
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-[var(--legal-text-primary)] hover:bg-[var(--legal-surface-hover)] transition-colors"
                    >
                      Export as CSV
                    </button>
                    <button
                      onClick={() => {
                        handleExportInvoices('pdf');
                        setShowInvoicesExportMenu(false);
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-[var(--legal-text-primary)] hover:bg-[var(--legal-surface-hover)] transition-colors"
                    >
                      Export as PDF
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>

          <LegalTable
            columns={invoiceColumns}
            data={filteredInvoices}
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
            { matterId: 'm3', matterNumber: '2024-0003', title: 'Estate Planning - Doe' },
          ]}
          defaultPosition={{ x: window.innerWidth - 420, y: 100 }}
          onSave={handleTimerSave}
        />
      )}

      {/* Manual Time Entry Modal */}
      <LegalModal
        isOpen={newTimeEntryModalOpen}
        onClose={() => {
          setNewTimeEntryModalOpen(false);
          resetTimeEntryForm();
        }}
        title="Add Time Entry"
        size="lg"
      >
        <div className="space-y-4">
          <div>
            <label className="legal-label">Matter</label>
            <LegalSelect
              value={timeEntryForm.matterId || ''}
              onChange={e => setTimeEntryForm({ ...timeEntryForm, matterId: e.target.value })}
              options={[
                { value: '', label: 'Select matter...' },
                { value: 'm1', label: '2024-0001 - Smith v. Jones' },
                { value: 'm2', label: '2024-0002 - Acme Corp Formation' },
                { value: 'm3', label: '2024-0003 - Estate Planning - Doe' },
              ]}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="legal-label">Date *</label>
              <LegalInput
                type="date"
                value={timeEntryForm.date}
                onChange={e => setTimeEntryForm({ ...timeEntryForm, date: e.target.value })}
              />
            </div>

            <div>
              <label className="legal-label">Hours *</label>
              <LegalInput
                type="number"
                step="0.25"
                min="0"
                value={timeEntryForm.hours}
                onChange={e => setTimeEntryForm({ ...timeEntryForm, hours: parseFloat(e.target.value) || 0 })}
              />
            </div>
          </div>

          <div>
            <label className="legal-label">Description *</label>
            <LegalTextarea
              placeholder="Describe the work performed..."
              value={timeEntryForm.description}
              onChange={e => setTimeEntryForm({ ...timeEntryForm, description: e.target.value })}
              rows={4}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="legal-label">Billing Rate</label>
              <LegalInput
                type="number"
                step="1"
                min="0"
                value={timeEntryForm.billingRate}
                onChange={e => setTimeEntryForm({ ...timeEntryForm, billingRate: parseFloat(e.target.value) || 0 })}
                disabled={!timeEntryForm.billable}
              />
            </div>

            <div className="flex items-end">
              <LegalCheckbox
                label="Billable"
                checked={timeEntryForm.billable}
                onChange={e => setTimeEntryForm({ ...timeEntryForm, billable: e.target.checked })}
              />
            </div>
          </div>

          {timeEntryForm.billable && (
            <LegalCard padding="sm" variant="ghost">
              <div className="flex justify-between text-sm">
                <span className="text-[var(--legal-text-muted)]">Amount:</span>
                <span className="text-[var(--legal-accent)] font-bold text-lg">
                  {formatCurrency(timeEntryForm.hours * timeEntryForm.billingRate)}
                </span>
              </div>
            </LegalCard>
          )}

          <div className="flex gap-3 pt-4">
            <LegalButton
              variant="ghost"
              onClick={() => {
                setNewTimeEntryModalOpen(false);
                resetTimeEntryForm();
              }}
              fullWidth
            >
              Cancel
            </LegalButton>
            <LegalButton variant="primary" onClick={handleCreateTimeEntry} fullWidth>
              Add Entry
            </LegalButton>
          </div>
        </div>
      </LegalModal>

      {/* New Invoice Modal */}
      <LegalModal
        isOpen={newInvoiceModalOpen}
        onClose={() => {
          setNewInvoiceModalOpen(false);
          setSelectedTimeEntries(new Set());
        }}
        title="Create Invoice"
        size="lg"
      >
        <div className="space-y-6">
          <div className="text-center py-4">
            <FileText className="w-16 h-16 mx-auto mb-4 text-[var(--legal-accent)]" />
            <h3 className="text-xl font-semibold text-[var(--legal-text-primary)] mb-2">Generate Invoice</h3>
            <p className="text-[var(--legal-text-secondary)]">
              {selectedTimeEntries.size} time {selectedTimeEntries.size === 1 ? 'entry' : 'entries'} selected
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="legal-label">Issue Date *</label>
              <LegalInput
                type="date"
                value={invoiceForm.issueDate}
                onChange={e => setInvoiceForm({ ...invoiceForm, issueDate: e.target.value })}
              />
            </div>

            <div>
              <label className="legal-label">Due Date *</label>
              <LegalInput
                type="date"
                value={invoiceForm.dueDate}
                onChange={e => setInvoiceForm({ ...invoiceForm, dueDate: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="legal-label">Notes</label>
            <LegalTextarea
              placeholder="Add notes to appear on the invoice..."
              value={invoiceForm.notes || ''}
              onChange={e => setInvoiceForm({ ...invoiceForm, notes: e.target.value })}
              rows={3}
            />
          </div>

          <LegalCard padding="md" variant="ghost">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-[var(--legal-text-muted)]">Selected Entries:</span>
                <span className="text-[var(--legal-text-primary)] font-medium">{selectedTimeEntries.size}</span>
              </div>
              <div className="flex justify-between text-sm">
                <span className="text-[var(--legal-text-muted)]">Total Hours:</span>
                <span className="text-[var(--legal-text-primary)] font-medium">{formatHours(selectedEntriesHours)}</span>
              </div>
              <div className="flex justify-between border-t border-[var(--legal-border)] pt-2">
                <span className="text-[var(--legal-text-primary)] font-semibold">Total Amount:</span>
                <span className="text-[var(--legal-accent)] font-bold text-lg">{formatCurrency(selectedEntriesTotal)}</span>
              </div>
            </div>
          </LegalCard>

          <div className="flex gap-3">
            <LegalButton
              variant="ghost"
              onClick={() => {
                setNewInvoiceModalOpen(false);
                setSelectedTimeEntries(new Set());
              }}
              fullWidth
            >
              Cancel
            </LegalButton>
            <LegalButton variant="premium" leftIcon={<Send className="w-4 h-4" />} onClick={handleCreateInvoice} fullWidth>
              Generate Invoice
            </LegalButton>
          </div>
        </div>
      </LegalModal>

      {/* Invoice Detail Modal */}
      <LegalModal
        isOpen={!!selectedInvoice}
        onClose={() => setSelectedInvoice(null)}
        title={selectedInvoice?.invoiceNumber || ''}
        size="lg"
      >
        {selectedInvoice && (
          <div className="space-y-6">
            {/* Invoice Header */}
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-2xl font-bold text-[var(--legal-text-primary)] mb-2">{selectedInvoice.clientName}</h3>
                <p className="text-[var(--legal-text-muted)] text-sm">
                  Matter: <span className="font-mono text-[var(--legal-primary)]">{selectedInvoice.matterNumber}</span>
                </p>
              </div>
              <LegalBadge
                variant={
                  selectedInvoice.status === 'paid' ? 'success' :
                  selectedInvoice.status === 'overdue' ? 'danger' : 'pending'
                }
              >
                {selectedInvoice.status.charAt(0).toUpperCase() + selectedInvoice.status.slice(1)}
              </LegalBadge>
            </div>

            {/* Invoice Dates */}
            <div className="grid grid-cols-3 gap-4 bg-[var(--legal-surface-elevated)] p-4 rounded-lg">
              <div>
                <p className="text-[var(--legal-text-muted)] text-xs mb-1">Issue Date</p>
                <p className="text-[var(--legal-text-primary)] font-medium">{formatDate(selectedInvoice.issueDate)}</p>
              </div>
              <div>
                <p className="text-[var(--legal-text-muted)] text-xs mb-1">Due Date</p>
                <p className="text-[var(--legal-text-primary)] font-medium">{formatDate(selectedInvoice.dueDate)}</p>
              </div>
              {selectedInvoice.paidDate && (
                <div>
                  <p className="text-[var(--legal-text-muted)] text-xs mb-1">Paid Date</p>
                  <p className="text-[var(--legal-text-primary)] font-medium">{formatDate(selectedInvoice.paidDate)}</p>
                </div>
              )}
            </div>

            {/* Line Items */}
            <div>
              <h4 className="text-[var(--legal-text-primary)] font-semibold mb-3">Line Items</h4>
              <div className="border border-[var(--legal-border)] rounded-lg overflow-hidden">
                <table className="w-full">
                  <thead className="bg-[var(--legal-surface-elevated)]">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-[var(--legal-text-muted)] uppercase">Description</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-[var(--legal-text-muted)] uppercase">Hours</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-[var(--legal-text-muted)] uppercase">Rate</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-[var(--legal-text-muted)] uppercase">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-legal-border">
                    {selectedInvoice.lineItems.map(item => (
                      <tr key={item.lineItemId}>
                        <td className="px-4 py-3 text-sm text-[var(--legal-text-primary)]">{item.description}</td>
                        <td className="px-4 py-3 text-sm text-[var(--legal-text-primary)] text-right">
                          {item.hours ? formatHours(item.hours) : '-'}
                        </td>
                        <td className="px-4 py-3 text-sm text-[var(--legal-text-primary)] text-right">
                          {item.rate ? formatCurrency(item.rate) : '-'}
                        </td>
                        <td className="px-4 py-3 text-sm font-medium text-[var(--legal-text-primary)] text-right">
                          {formatCurrency(item.amount)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Invoice Totals */}
            <div className="bg-[var(--legal-surface-elevated)] p-4 rounded-lg space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-[var(--legal-text-muted)]">Subtotal:</span>
                <span className="text-[var(--legal-text-primary)] font-medium">{formatCurrency(selectedInvoice.subtotal)}</span>
              </div>
              {selectedInvoice.tax > 0 && (
                <div className="flex justify-between text-sm">
                  <span className="text-[var(--legal-text-muted)]">Tax:</span>
                  <span className="text-[var(--legal-text-primary)] font-medium">{formatCurrency(selectedInvoice.tax)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-[var(--legal-border)] pt-2">
                <span className="text-[var(--legal-text-primary)] font-semibold">Total:</span>
                <span className="text-[var(--legal-accent)] font-bold text-xl">{formatCurrency(selectedInvoice.total)}</span>
              </div>
              {selectedInvoice.amountPaid > 0 && (
                <>
                  <div className="flex justify-between text-sm">
                    <span className="text-[var(--legal-text-muted)]">Amount Paid:</span>
                    <span className="text-green-400 font-medium">-{formatCurrency(selectedInvoice.amountPaid)}</span>
                  </div>
                  <div className="flex justify-between border-t border-[var(--legal-border)] pt-2">
                    <span className="text-[var(--legal-text-primary)] font-semibold">Balance Due:</span>
                    <span className="text-[var(--legal-accent)] font-bold text-xl">{formatCurrency(selectedInvoice.balance)}</span>
                  </div>
                </>
              )}
            </div>

            {/* Actions */}
            <div className="flex gap-3">
              {selectedInvoice.balance > 0 && (
                <LegalButton
                  variant="primary"
                  leftIcon={<CreditCard className="w-4 h-4" />}
                  onClick={() => {
                    setPaymentForm({ ...paymentForm, amount: selectedInvoice.balance });
                    setPaymentModalOpen(true);
                  }}
                  fullWidth
                >
                  Record Payment
                </LegalButton>
              )}
              <LegalButton
                variant="secondary"
                leftIcon={<Download className="w-4 h-4" />}
                onClick={() => handleDownloadInvoice(selectedInvoice)}
                fullWidth
              >
                Download PDF
              </LegalButton>
              {selectedInvoice.status === 'draft' && (
                <LegalButton
                  variant="secondary"
                  leftIcon={<Send className="w-4 h-4" />}
                  onClick={() => {
                    handleSendInvoice(selectedInvoice);
                    setSelectedInvoice(null);
                  }}
                  fullWidth
                >
                  Send Invoice
                </LegalButton>
              )}
            </div>
          </div>
        )}
      </LegalModal>

      {/* Record Payment Modal */}
      <LegalModal
        isOpen={paymentModalOpen}
        onClose={() => {
          setPaymentModalOpen(false);
          setPaymentForm({
            amount: 0,
            paymentDate: format(new Date(), 'yyyy-MM-dd'),
            paymentMethod: 'check',
          });
        }}
        title="Record Payment"
        size="md"
      >
        <div className="space-y-4">
          <div className="text-center py-4">
            <CreditCard className="w-16 h-16 mx-auto mb-4 text-[var(--legal-primary)]" />
            <h3 className="text-xl font-semibold text-[var(--legal-text-primary)] mb-2">
              {selectedInvoice?.invoiceNumber}
            </h3>
            <p className="text-[var(--legal-text-muted)] text-sm">
              Balance: <span className="text-[var(--legal-accent)] font-bold">{formatCurrency(selectedInvoice?.balance || 0)}</span>
            </p>
          </div>

          <div>
            <label className="legal-label">Payment Amount *</label>
            <LegalInput
              type="number"
              step="0.01"
              min="0"
              max={selectedInvoice?.balance || 0}
              value={paymentForm.amount}
              onChange={e => setPaymentForm({ ...paymentForm, amount: parseFloat(e.target.value) || 0 })}
            />
          </div>

          <div>
            <label className="legal-label">Payment Date *</label>
            <LegalInput
              type="date"
              value={paymentForm.paymentDate}
              onChange={e => setPaymentForm({ ...paymentForm, paymentDate: e.target.value })}
            />
          </div>

          <div>
            <label className="legal-label">Payment Method *</label>
            <LegalSelect
              value={paymentForm.paymentMethod}
              onChange={e => setPaymentForm({ ...paymentForm, paymentMethod: e.target.value })}
              options={[
                { value: 'check', label: 'Check' },
                { value: 'credit-card', label: 'Credit Card' },
                { value: 'wire', label: 'Wire Transfer' },
                { value: 'ach', label: 'ACH' },
                { value: 'cash', label: 'Cash' },
              ]}
            />
          </div>

          <div>
            <label className="legal-label">Reference / Check #</label>
            <LegalInput
              placeholder="Optional reference number"
              value={paymentForm.reference || ''}
              onChange={e => setPaymentForm({ ...paymentForm, reference: e.target.value })}
            />
          </div>

          <div>
            <label className="legal-label">Notes</label>
            <LegalTextarea
              placeholder="Payment notes..."
              value={paymentForm.notes || ''}
              onChange={e => setPaymentForm({ ...paymentForm, notes: e.target.value })}
              rows={3}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <LegalButton
              variant="ghost"
              onClick={() => {
                setPaymentModalOpen(false);
                setPaymentForm({
                  amount: 0,
                  paymentDate: format(new Date(), 'yyyy-MM-dd'),
                  paymentMethod: 'check',
                });
              }}
              fullWidth
            >
              Cancel
            </LegalButton>
            <LegalButton variant="primary" onClick={handleRecordPayment} fullWidth>
              Record Payment
            </LegalButton>
          </div>
        </div>
      </LegalModal>

      {/* Time Filter Modal */}
      <LegalModal
        isOpen={timeFilterModalOpen}
        onClose={() => setTimeFilterModalOpen(false)}
        title="Filter Time Entries"
        size="md"
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="legal-label">Start Date</label>
              <LegalInput
                type="date"
                value={timeFilters.startDate || ''}
                onChange={e => setTimeFilters({ ...timeFilters, startDate: e.target.value })}
              />
            </div>

            <div>
              <label className="legal-label">End Date</label>
              <LegalInput
                type="date"
                value={timeFilters.endDate || ''}
                onChange={e => setTimeFilters({ ...timeFilters, endDate: e.target.value })}
              />
            </div>
          </div>

          <div>
            <label className="legal-label">Matter</label>
            <LegalSelect
              value={timeFilters.matterId || ''}
              onChange={e => setTimeFilters({ ...timeFilters, matterId: e.target.value })}
              options={[
                { value: '', label: 'All Matters' },
                { value: 'm1', label: '2024-0001 - Smith v. Jones' },
                { value: 'm2', label: '2024-0002 - Acme Corp Formation' },
              ]}
            />
          </div>

          <div>
            <label className="legal-label">Status</label>
            <LegalSelect
              value={timeFilters.invoiced === undefined ? '' : timeFilters.invoiced ? 'invoiced' : 'unbilled'}
              onChange={e => setTimeFilters({ ...timeFilters, invoiced: e.target.value === '' ? undefined : e.target.value === 'invoiced' })}
              options={[
                { value: '', label: 'All Statuses' },
                { value: 'unbilled', label: 'Unbilled Only' },
                { value: 'invoiced', label: 'Invoiced Only' },
              ]}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <LegalButton
              variant="ghost"
              onClick={() => {
                setTimeFilters({});
                setTimeSearchQuery('');
                setTimeFilterModalOpen(false);
              }}
              fullWidth
            >
              Clear Filters
            </LegalButton>
            <LegalButton variant="primary" onClick={() => setTimeFilterModalOpen(false)} fullWidth>
              Apply
            </LegalButton>
          </div>
        </div>
      </LegalModal>

      {/* Invoice Filter Modal */}
      <LegalModal
        isOpen={invoiceFilterModalOpen}
        onClose={() => setInvoiceFilterModalOpen(false)}
        title="Filter Invoices"
        size="md"
      >
        <div className="space-y-4">
          <div>
            <label className="legal-label">Status</label>
            <LegalSelect
              value={invoiceFilters.status || ''}
              onChange={e => setInvoiceFilters({ ...invoiceFilters, status: e.target.value as InvoiceStatus || undefined })}
              options={[
                { value: '', label: 'All Statuses' },
                { value: 'draft', label: 'Draft' },
                { value: 'sent', label: 'Sent' },
                { value: 'viewed', label: 'Viewed' },
                { value: 'paid', label: 'Paid' },
                { value: 'overdue', label: 'Overdue' },
              ]}
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="legal-label">Start Date</label>
              <LegalInput
                type="date"
                value={invoiceFilters.startDate || ''}
                onChange={e => setInvoiceFilters({ ...invoiceFilters, startDate: e.target.value })}
              />
            </div>

            <div>
              <label className="legal-label">End Date</label>
              <LegalInput
                type="date"
                value={invoiceFilters.endDate || ''}
                onChange={e => setInvoiceFilters({ ...invoiceFilters, endDate: e.target.value })}
              />
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <LegalButton
              variant="ghost"
              onClick={() => {
                setInvoiceFilters({});
                setInvoiceSearchQuery('');
                setInvoiceFilterModalOpen(false);
              }}
              fullWidth
            >
              Clear Filters
            </LegalButton>
            <LegalButton variant="primary" onClick={() => setInvoiceFilterModalOpen(false)} fullWidth>
              Apply
            </LegalButton>
          </div>
        </div>
      </LegalModal>
    </div>
  );
};
