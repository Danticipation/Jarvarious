/**
 * LegalFlo - Reports Page
 * Analytics, insights, and custom reports with comprehensive data visualization
 * Financial reports, productivity metrics, and client analytics
 */

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import {
  BarChart3,
  Download,
  Calendar,
  TrendingUp,
  Users,
  DollarSign,
  FileText,
  Filter,
  Clock,
  AlertCircle,
  Target,
  PieChart,
  Activity,
  ChevronDown,
  Plus,
  RefreshCw
} from 'lucide-react';
import { format, subMonths, startOfMonth, endOfMonth, subDays } from 'date-fns';
import { LegalButton } from '@/components/legal/ui/LegalButton';
import { LegalCard } from '@/components/legal/ui/LegalCard';
import { LegalMetricsCard } from '@/components/legal/widgets/LegalMetricsCard';
import { LegalChart } from '@/components/legal/widgets/LegalChart';
import { LegalProgressRing } from '@/components/legal/widgets/LegalProgressRing';
import { LegalSelect } from '@/components/legal/ui/LegalSelect';
import { LegalInput } from '@/components/legal/ui/LegalInput';
import { LegalTabs } from '@/components/legal/ui/LegalTabs';
import { LegalTable, LegalTableColumn } from '@/components/legal/ui/LegalTable';
import { LegalBadge } from '@/components/legal/ui/LegalBadge';
import { LegalSkeleton } from '@/components/legal/ui/LegalSkeleton';
import { LegalErrorState } from '@/components/legal/ui/LegalErrorState';
import { formatCurrency, formatHours, formatDate } from '@/lib/legalTheme';
import { apiClient } from '@/services/apiClient';
import { useLegalSettings } from '@/contexts/LegalSettingsContext';
import { toast } from '@/components/legal/ui/LegalToast';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { usePerformanceMonitor, useApiMonitor } from '@/hooks/usePerformanceMonitor';
import { getErrorMessage } from '@/lib/errorUtils';
import { exportToCSV, exportToPDF, formatDateForExport, formatCurrencyForExport, formatStatusForExport, type ExportColumn } from '@/utils/exportUtils';
import { ReportBuilderModal, type ReportConfig } from '@/components/legal/widgets/ReportBuilderModal';
import { CustomReportRenderer } from '@/components/legal/widgets/CustomReportRenderer';
import { TemplateLibraryModal } from '@/components/legal/widgets/TemplateLibraryModal';

// ============================================================================
// TYPES
// ============================================================================

interface DateRange {
  startDate: string;
  endDate: string;
}

interface RevenueMetrics {
  totalRevenue: number;
  totalInvoiced: number;
  totalCollected: number;
  outstandingAR: number;
  averageInvoiceAmount: number;
  averageDaysToPayment: number;
}

interface ProductivityMetrics {
  totalHours: number;
  billableHours: number;
  nonBillableHours: number;
  averageHourlyRate: number;
  utilizationRate: number;
  realization_rate: number;
}

interface MatterPerformance {
  matterId: string;
  matterNumber: string;
  matterTitle: string;
  revenue: number;
  hours: number;
  profitMargin: number;
  status: string;
}

// ============================================================================
// MOCK DATA GENERATORS
// ============================================================================

const generateMonthlyRevenueData = () => {
  const months = [];
  for (let i = 11; i >= 0; i--) {
    const date = subMonths(new Date(), i);
    const baseRevenue = 45000 + (11 - i) * 3500;
    const variance = Math.random() * 10000 - 5000;
    months.push({
      name: format(date, 'MMM'),
      revenue: Math.round(baseRevenue + variance),
      expenses: Math.round((baseRevenue + variance) * 0.35),
      profit: Math.round((baseRevenue + variance) * 0.65),
    });
  }
  return months;
};

const generatePracticeAreaData = () => [
  { name: 'Litigation', value: 45, revenue: 356000, matters: 18 },
  { name: 'Corporate', value: 25, revenue: 198000, matters: 12 },
  { name: 'Real Estate', value: 15, revenue: 118800, matters: 8 },
  { name: 'Family Law', value: 10, revenue: 79200, matters: 6 },
  { name: 'Estate Planning', value: 5, revenue: 39600, matters: 4 },
];

const generateBillableVsNonBillable = () => {
  const data = [];
  for (let i = 5; i >= 0; i--) {
    const date = subMonths(new Date(), i);
    data.push({
      name: format(date, 'MMM'),
      billable: Math.round(120 + i * 5 + Math.random() * 20),
      nonBillable: Math.round(25 + Math.random() * 10),
    });
  }
  return data;
};

const generateAttorneyPerformance = () => [
  {
    attorney: 'Sarah Johnson',
    hours: 165,
    billableHours: 142,
    revenue: 49700,
    utilizationRate: 86,
    averageRate: 350,
  },
  {
    attorney: 'Michael Chen',
    hours: 158,
    billableHours: 135,
    revenue: 40500,
    utilizationRate: 85,
    averageRate: 300,
  },
  {
    attorney: 'Emily Davis',
    hours: 145,
    billableHours: 118,
    revenue: 32450,
    utilizationRate: 81,
    averageRate: 275,
  },
  {
    attorney: 'Robert Martinez',
    hours: 152,
    billableHours: 128,
    revenue: 35840,
    utilizationRate: 84,
    averageRate: 280,
  },
];

const generateClientMetrics = () => [
  {
    clientId: 'c1',
    clientName: 'Acme Corporation',
    totalRevenue: 125000,
    activeMatters: 5,
    lastActivity: format(subDays(new Date(), 2), 'yyyy-MM-dd'),
    totalHours: 357,
    averageRate: 350,
  },
  {
    clientId: 'c2',
    clientName: 'TechStart Inc',
    totalRevenue: 95000,
    activeMatters: 3,
    lastActivity: format(subDays(new Date(), 5), 'yyyy-MM-dd'),
    totalHours: 285,
    averageRate: 333,
  },
  {
    clientId: 'c3',
    clientName: 'Smith Family Trust',
    totalRevenue: 42000,
    activeMatters: 2,
    lastActivity: format(subDays(new Date(), 1), 'yyyy-MM-dd'),
    totalHours: 140,
    averageRate: 300,
  },
];

const generateTopMatters = (): MatterPerformance[] => [
  {
    matterId: 'm1',
    matterNumber: '2024-0015',
    matterTitle: 'Johnson v. Corp',
    revenue: 52000,
    hours: 145,
    profitMargin: 42,
    status: 'active',
  },
  {
    matterId: 'm2',
    matterNumber: '2024-0022',
    matterTitle: 'Estate Planning - Smith',
    revenue: 35000,
    hours: 95,
    profitMargin: 38,
    status: 'active',
  },
  {
    matterId: 'm3',
    matterNumber: '2024-0018',
    matterTitle: 'Real Estate Closing',
    revenue: 28000,
    hours: 72,
    profitMargin: 35,
    status: 'closed',
  },
  {
    matterId: 'm4',
    matterNumber: '2024-0031',
    matterTitle: 'Corporate Formation',
    revenue: 24500,
    hours: 68,
    profitMargin: 33,
    status: 'active',
  },
];

const generateCollectionAnalysis = () => [
  { ageRange: '0-30 days', amount: 45000, percentage: 35, count: 12 },
  { ageRange: '31-60 days', amount: 32000, percentage: 25, count: 8 },
  { ageRange: '61-90 days', amount: 25000, percentage: 19, count: 6 },
  { ageRange: '90+ days', amount: 27000, percentage: 21, count: 7 },
];

// ============================================================================
// COMPONENT
// ============================================================================

export const ReportsPage: React.FC = () => {
  const { dataMode } = useLegalSettings();

  // Performance monitoring
  usePerformanceMonitor('ReportsPage', {
    trackRerenders: false,
    metadata: { dataMode },
  });

  // API performance monitoring
  const { measure: measureApi } = useApiMonitor();

  // State
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<string>('overview');
  const [dateRange, setDateRange] = useState('year');
  const [customDateRange, setCustomDateRange] = useState<DateRange>({
    startDate: format(startOfMonth(new Date()), 'yyyy-MM-dd'),
    endDate: format(endOfMonth(new Date()), 'yyyy-MM-dd'),
  });
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showReportBuilder, setShowReportBuilder] = useState(false);
  const [showTemplateLibrary, setShowTemplateLibrary] = useState(false);
  const [templateToLoad, setTemplateToLoad] = useState<ReportConfig | undefined>();
  const [customReport, setCustomReport] = useState<{ config: ReportConfig; data: any[] } | null>(null);

  // Data
  const [monthlyRevenueData] = useState(generateMonthlyRevenueData());
  const [practiceAreaData] = useState(generatePracticeAreaData());
  const [billableData] = useState(generateBillableVsNonBillable());
  const [attorneyPerformance] = useState(generateAttorneyPerformance());
  const [clientMetrics] = useState(generateClientMetrics());
  const [topMatters] = useState(generateTopMatters());
  const [collectionAnalysis] = useState(generateCollectionAnalysis());

  // Metrics
  const [revenueMetrics, setRevenueMetrics] = useState<RevenueMetrics>({
    totalRevenue: 793000,
    totalInvoiced: 856000,
    totalCollected: 698000,
    outstandingAR: 129000,
    averageInvoiceAmount: 4280,
    averageDaysToPayment: 42,
  });

  const [productivityMetrics, setProductivityMetrics] = useState<ProductivityMetrics>({
    totalHours: 1520,
    billableHours: 1243,
    nonBillableHours: 277,
    averageHourlyRate: 318,
    utilizationRate: 82,
    realization_rate: 92,
  });

  // ============================================================================
  // KEYBOARD SHORTCUTS
  // ============================================================================

  useKeyboardShortcuts({
    // Refresh reports
    'cmd+r': () => handleRefresh(),

    // Tab navigation
    '1': () => setActiveTab('overview'),
    '2': () => setActiveTab('financial'),
    '3': () => setActiveTab('productivity'),
    '4': () => setActiveTab('clients'),
    '5': () => setActiveTab('matters'),

    // Open report builder
    'cmd+n': () => setShowReportBuilder(true),

    // Close modals
    'escape': () => {
      if (showReportBuilder) setShowReportBuilder(false);
      if (showTemplateLibrary) setShowTemplateLibrary(false);
      if (showExportMenu) setShowExportMenu(false);
    },
  }, {
    enabled: true,
    disableInInputs: true,
  });

  // ============================================================================
  // DATA FETCHING
  // ============================================================================

  const fetchReportData = useCallback(async (showLoading = true) => {
    try {
      if (showLoading) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }
      setError(null);

      // In production, this would fetch from API based on date range
      const response = await measureApi(
        'fetch-report-data',
        () => apiClient.get<any>('/api/legal/reports/data', {
          params: {
            dataMode,
            reportType: 'financial',
            startDate: customDateRange.startDate,
            endDate: customDateRange.endDate,
          },
          cache: { enabled: true, ttl: 30000 },
        }),
        { dataMode, dateRange: customDateRange }
      );

      if (!response.success) {
        throw new Error(response.error?.message || 'Failed to load report data');
      }

      // For now, using mock data - API integration pending
      // When API is ready, we would update state with response.data
    } catch (error) {
      console.error('Error fetching report data:', error);
      const errorMessage = getErrorMessage(error);
      setError(errorMessage);

      if (!showLoading) {
        toast.error('Failed to refresh report data');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [dataMode, customDateRange, measureApi]);

  const handleRefresh = useCallback(() => {
    fetchReportData(false);
  }, [fetchReportData]);

  useEffect(() => {
    fetchReportData();
  }, [fetchReportData]);

  const handleGenerateCustomReport = useCallback((config: ReportConfig) => {
    toast.info('Generating custom report...');

    // Generate mock data based on data source
    let mockData: any[] = [];

    switch (config.dataSource) {
      case 'matters':
        mockData = Array.from({ length: 25 }, (_, i) => ({
          matterNumber: `2024-${String(i + 1).padStart(4, '0')}`,
          title: ['Smith v. Jones', 'Estate Planning', 'Real Estate Closing', 'Corporate Formation', 'Litigation Matter'][i % 5],
          clientName: ['Acme Corp', 'TechStart Inc', 'Smith Family', 'Johnson LLC', 'Williams Trust'][i % 5],
          practiceArea: ['Litigation', 'Estate Planning', 'Real Estate', 'Corporate', 'Family Law'][i % 5],
          status: i % 3 === 0 ? 'active' : i % 3 === 1 ? 'closed' : 'pending',
          openDate: format(subDays(new Date(), Math.random() * 365), 'yyyy-MM-dd'),
          closeDate: i % 3 === 1 ? format(subDays(new Date(), Math.random() * 180), 'yyyy-MM-dd') : null,
          billingType: i % 2 === 0 ? 'Hourly' : 'Flat Fee',
          totalBilled: Math.round(15000 + Math.random() * 50000),
        }));
        break;

      case 'clients':
        mockData = clientMetrics.map((c, i) => ({
          ...c,
          type: i % 2 === 0 ? 'Corporate' : 'Individual',
          status: 'Active',
          email: c.clientName.toLowerCase().replace(/\s+/g, '') + '@example.com',
          phone: `(555) ${String(Math.floor(Math.random() * 900) + 100)}-${String(Math.floor(Math.random() * 9000) + 1000)}`,
        }));
        break;

      case 'timeEntries':
        mockData = Array.from({ length: 30 }, (_, i) => ({
          date: format(subDays(new Date(), i), 'yyyy-MM-dd'),
          matterNumber: `2024-${String(Math.floor(Math.random() * 50) + 1).padStart(4, '0')}`,
          attorney: ['Sarah Johnson', 'Michael Chen', 'Emily Davis', 'Robert Martinez'][i % 4],
          description: ['Legal research', 'Client meeting', 'Document review', 'Court appearance', 'Drafting'][i % 5],
          hours: Math.round((Math.random() * 8 + 1) * 10) / 10,
          rate: [350, 300, 275, 280][i % 4],
          amount: Math.round((Math.random() * 8 + 1) * [350, 300, 275, 280][i % 4]),
          invoiced: i % 3 !== 0,
        }));
        break;

      case 'invoices':
        mockData = Array.from({ length: 15 }, (_, i) => ({
          invoiceNumber: `INV-2024-${String(i + 1).padStart(4, '0')}`,
          clientName: ['Acme Corp', 'TechStart Inc', 'Smith Family', 'Johnson LLC'][i % 4],
          issueDate: format(subDays(new Date(), i * 7), 'yyyy-MM-dd'),
          dueDate: format(subDays(new Date(), i * 7 - 30), 'yyyy-MM-dd'),
          total: Math.round(5000 + Math.random() * 20000),
          balance: i % 3 === 0 ? Math.round(Math.random() * 5000) : 0,
          status: i % 3 === 0 ? 'Pending' : i % 3 === 1 ? 'Paid' : 'Overdue',
        }));
        break;

      case 'trust':
        mockData = Array.from({ length: 20 }, (_, i) => ({
          date: format(subDays(new Date(), i * 2), 'yyyy-MM-dd'),
          clientName: ['Acme Corp', 'Smith Family', 'Johnson LLC'][i % 3],
          description: i % 2 === 0 ? 'Trust deposit' : 'Trust withdrawal',
          referenceNumber: `TR-${String(i + 1000).padStart(5, '0')}`,
          type: i % 2 === 0 ? 'Deposit' : 'Withdrawal',
          amount: Math.round(1000 + Math.random() * 10000),
          balance: Math.round(50000 - i * 1000),
        }));
        break;

      case 'attorneys':
        mockData = attorneyPerformance;
        break;

      default:
        mockData = [];
    }

    // Store the generated report
    setCustomReport({ config, data: mockData });
    setShowReportBuilder(false);
    setActiveTab('custom');

    toast.success(`Custom report generated with ${mockData.length} records!`);
  }, [clientMetrics, attorneyPerformance]);

  const handleSelectTemplate = useCallback((config: ReportConfig) => {
    setTemplateToLoad(config);
    setShowTemplateLibrary(false);
    setShowReportBuilder(true);
  }, []);

  const handleExportReport = useCallback(async (format: 'csv' | 'pdf') => {
    const date = new Date().toISOString().split('T')[0];

    try {
      if (activeTab === 'overview') {
        // Export top performing matters
        if (topMatters.length === 0) {
          toast.error('No data to export');
          return;
        }

        const columns: ExportColumn<MatterPerformance>[] = [
          { header: 'Matter #', key: 'matterNumber' },
          { header: 'Matter Title', key: 'matterTitle' },
          { header: 'Revenue', key: 'revenue', format: formatCurrencyForExport },
          { header: 'Hours', key: 'hours', format: (val) => String(val) },
          { header: 'Effective Rate', key: (m) => m.revenue / m.hours, format: formatCurrencyForExport },
          { header: 'Profit Margin', key: 'profitMargin', format: (val) => `${val}%` },
          { header: 'Status', key: 'status', format: formatStatusForExport },
        ];

        const filename = `top-matters-${date}.${format}`;

        if (format === 'csv') {
          exportToCSV({ filename, data: topMatters, columns });
        } else {
          await exportToPDF({
            filename,
            title: 'Top Performing Matters',
            subtitle: `Overview Report (${topMatters.length} matters)`,
            data: topMatters,
            columns,
            orientation: 'landscape',
          });
        }

        toast.success(`Exported ${topMatters.length} top performing matters as ${format.toUpperCase()}`);

      } else if (activeTab === 'financial') {
        // Export monthly revenue data
        if (monthlyRevenueData.length === 0) {
          toast.error('No data to export');
          return;
        }

        const columns: ExportColumn<typeof monthlyRevenueData[0]>[] = [
          { header: 'Month', key: 'name' },
          { header: 'Revenue', key: 'revenue', format: formatCurrencyForExport },
          { header: 'Expenses', key: 'expenses', format: formatCurrencyForExport },
          { header: 'Profit', key: 'profit', format: formatCurrencyForExport },
          { header: 'Profit Margin', key: (row) => (row.profit / row.revenue) * 100, format: (val) => `${val.toFixed(1)}%` },
        ];

        const filename = `financial-report-${date}.${format}`;

        if (format === 'csv') {
          exportToCSV({ filename, data: monthlyRevenueData, columns });
        } else {
          await exportToPDF({
            filename,
            title: 'Financial Report',
            subtitle: 'Revenue & Profit Analysis (12 Months)',
            data: monthlyRevenueData,
            columns,
            orientation: 'landscape',
          });
        }

        toast.success(`Exported financial report as ${format.toUpperCase()}`);

      } else if (activeTab === 'productivity') {
        // Export attorney performance
        if (attorneyPerformance.length === 0) {
          toast.error('No data to export');
          return;
        }

        const columns: ExportColumn<typeof attorneyPerformance[0]>[] = [
          { header: 'Attorney', key: 'attorney' },
          { header: 'Total Hours', key: 'hours', format: (val) => String(val) },
          { header: 'Billable Hours', key: 'billableHours', format: (val) => String(val) },
          { header: 'Utilization Rate', key: 'utilizationRate', format: (val) => `${val}%` },
          { header: 'Average Rate', key: 'averageRate', format: formatCurrencyForExport },
          { header: 'Revenue', key: 'revenue', format: formatCurrencyForExport },
        ];

        const filename = `attorney-performance-${date}.${format}`;

        if (format === 'csv') {
          exportToCSV({ filename, data: attorneyPerformance, columns });
        } else {
          await exportToPDF({
            filename,
            title: 'Attorney Performance Report',
            subtitle: `Productivity Metrics (${attorneyPerformance.length} attorneys)`,
            data: attorneyPerformance,
            columns,
            orientation: 'landscape',
          });
        }

        toast.success(`Exported attorney performance as ${format.toUpperCase()}`);

      } else if (activeTab === 'clients') {
        // Export client metrics
        if (clientMetrics.length === 0) {
          toast.error('No data to export');
          return;
        }

        const columns: ExportColumn<typeof clientMetrics[0]>[] = [
          { header: 'Client', key: 'clientName' },
          { header: 'Active Matters', key: 'activeMatters', format: (val) => String(val) },
          { header: 'Total Hours', key: 'totalHours', format: (val) => String(val) },
          { header: 'Average Rate', key: 'averageRate', format: formatCurrencyForExport },
          { header: 'Total Revenue', key: 'totalRevenue', format: formatCurrencyForExport },
          { header: 'Last Activity', key: 'lastActivity', format: formatDateForExport },
        ];

        const filename = `client-performance-${date}.${format}`;

        if (format === 'csv') {
          exportToCSV({ filename, data: clientMetrics, columns });
        } else {
          await exportToPDF({
            filename,
            title: 'Client Performance Report',
            subtitle: `Client Metrics (${clientMetrics.length} clients)`,
            data: clientMetrics,
            columns,
            orientation: 'landscape',
          });
        }

        toast.success(`Exported client performance as ${format.toUpperCase()}`);
      }

      setShowExportMenu(false);
    } catch (error: any) {
      toast.error(error.message || 'Failed to export report');
    }
  }, [activeTab, topMatters, monthlyRevenueData, attorneyPerformance, clientMetrics]);

  // ============================================================================
  // TABLE COLUMNS
  // ============================================================================

  const attorneyColumns: LegalTableColumn<typeof attorneyPerformance[0]>[] = [
    {
      key: 'attorney',
      label: 'Attorney',
      render: value => <span className="font-medium text-[var(--lf-text-primary)]">{value}</span>,
    },
    {
      key: 'hours',
      label: 'Total Hours',
      width: '120px',
      render: value => formatHours(value),
    },
    {
      key: 'billableHours',
      label: 'Billable',
      width: '120px',
      render: value => formatHours(value),
    },
    {
      key: 'utilizationRate',
      label: 'Utilization',
      width: '120px',
      render: value => `${value}%`,
    },
    {
      key: 'averageRate',
      label: 'Avg Rate',
      width: '120px',
      render: value => formatCurrency(value),
    },
    {
      key: 'revenue',
      label: 'Revenue',
      width: '140px',
      render: value => <span className="font-semibold text-[var(--lf-accent)]">{formatCurrency(value)}</span>,
    },
  ];

  const clientColumns: LegalTableColumn<typeof clientMetrics[0]>[] = [
    {
      key: 'clientName',
      label: 'Client',
      render: value => <span className="font-medium text-[var(--lf-text-primary)]">{value}</span>,
    },
    {
      key: 'activeMatters',
      label: 'Active Matters',
      width: '140px',
    },
    {
      key: 'totalHours',
      label: 'Total Hours',
      width: '120px',
      render: value => formatHours(value),
    },
    {
      key: 'averageRate',
      label: 'Avg Rate',
      width: '120px',
      render: value => formatCurrency(value),
    },
    {
      key: 'totalRevenue',
      label: 'Total Revenue',
      width: '140px',
      render: value => <span className="font-semibold text-[var(--lf-accent)]">{formatCurrency(value)}</span>,
    },
    {
      key: 'lastActivity',
      label: 'Last Activity',
      width: '120px',
      render: value => formatDate(value),
    },
  ];

  // ============================================================================
  // RENDER
  // ============================================================================

  if (error) {
    return (
      <LegalErrorState
        title="Failed to load reports"
        message={error}
        onRetry={() => fetchReportData()}
      />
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
        <div className="grid grid-cols-2 gap-6">
          <LegalSkeleton height={350} />
          <LegalSkeleton height={350} />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-display font-bold text-[var(--lf-text-primary)]">Reports & Analytics</h1>
            <p className="text-sm sm:text-base text-[var(--lf-text-secondary)] mt-1">Practice insights and performance metrics</p>
          </div>
          <LegalButton
            variant="ghost"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
            className="mt-1"
            aria-label="Refresh reports"
          >
            <RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />
          </LegalButton>
        </div>

        <div className="flex flex-wrap gap-2 sm:gap-3 w-full sm:w-auto">
          <LegalButton
            variant="primary"
            leftIcon={<Plus className="w-4 h-4" />}
            onClick={() => setShowReportBuilder(true)}
          >
            <span className="hidden sm:inline">Build Custom Report</span>
            <span className="sm:hidden">Custom Report</span>
          </LegalButton>

          <LegalButton
            variant="secondary"
            leftIcon={<FileText className="w-4 h-4" />}
            onClick={() => setShowTemplateLibrary(true)}
          >
            <span className="hidden sm:inline">Load Template</span>
            <span className="sm:hidden">Template</span>
          </LegalButton>

          <LegalSelect
            value={dateRange}
            onChange={e => setDateRange(e.target.value)}
            options={[
              { value: 'month', label: 'This Month' },
              { value: 'quarter', label: 'This Quarter' },
              { value: 'year', label: 'This Year' },
              { value: 'custom', label: 'Custom Range' },
            ]}
            className="w-40"
          />

          {dateRange === 'custom' && (
            <>
              <LegalInput
                type="date"
                value={customDateRange.startDate}
                onChange={e => setCustomDateRange({ ...customDateRange, startDate: e.target.value })}
                className="w-40"
              />
              <LegalInput
                type="date"
                value={customDateRange.endDate}
                onChange={e => setCustomDateRange({ ...customDateRange, endDate: e.target.value })}
                className="w-40"
              />
            </>
          )}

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
                <div className="fixed inset-0 z-10" onClick={() => setShowExportMenu(false)} />
                <div className="absolute right-0 mt-2 w-48 bg-[var(--lf-surface-elevated)] border border-[var(--lf-border)] rounded-lg shadow-lg py-2 z-20">
                  <button
                    onClick={() => handleExportReport('csv')}
                    className="w-full px-4 py-2 text-left text-[var(--lf-text-primary)] hover:bg-[var(--lf-hover)] transition-colors flex items-center gap-2"
                  >
                    <Download className="w-4 h-4" />
                    Export as CSV
                  </button>
                  <button
                    onClick={() => handleExportReport('pdf')}
                    className="w-full px-4 py-2 text-left text-[var(--lf-text-primary)] hover:bg-[var(--lf-hover)] transition-colors flex items-center gap-2"
                  >
                    <FileText className="w-4 h-4" />
                    Export as PDF
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Template Library Modal */}
      <TemplateLibraryModal
        open={showTemplateLibrary}
        onClose={() => setShowTemplateLibrary(false)}
        onSelectTemplate={handleSelectTemplate}
      />

      {/* Report Builder Modal */}
      <ReportBuilderModal
        open={showReportBuilder}
        onClose={() => {
          setShowReportBuilder(false);
          setTemplateToLoad(undefined);
        }}
        onGenerate={handleGenerateCustomReport}
        initialConfig={templateToLoad}
      />

      {/* Tabs */}
      <LegalTabs
        activeTab={activeTab}
        onTabChange={setActiveTab}
        tabs={[
          { id: 'overview', label: 'Overview', icon: <BarChart3 className="w-4 h-4" /> },
          { id: 'financial', label: 'Financial', icon: <DollarSign className="w-4 h-4" /> },
          { id: 'productivity', label: 'Productivity', icon: <Clock className="w-4 h-4" /> },
          { id: 'clients', label: 'Clients', icon: <Users className="w-4 h-4" /> },
          ...(customReport ? [{ id: 'custom', label: 'Custom Report', icon: <FileText className="w-4 h-4" /> }] : []),
        ]}
      />

      {/* Overview Tab */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Key Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <LegalMetricsCard
              title="Total Revenue"
              value={formatCurrency(revenueMetrics.totalRevenue)}
              icon={DollarSign}
              variant="premium"
              trend={{
                direction: 'up',
                value: '+15%',
                label: 'vs last year',
              }}
            />

            <LegalMetricsCard
              title="Billable Hours"
              value={formatHours(productivityMetrics.billableHours)}
              icon={Clock}
              variant="default"
              trend={{
                direction: 'up',
                value: '+12%',
                label: 'vs last month',
              }}
            />

            <LegalMetricsCard
              title="Utilization Rate"
              value={`${productivityMetrics.utilizationRate}%`}
              icon={Target}
              variant="success"
              subtitle="Target: 80%"
            />

            <LegalMetricsCard
              title="Collection Rate"
              value={`${Math.round((revenueMetrics.totalCollected / revenueMetrics.totalInvoiced) * 100)}%`}
              icon={TrendingUp}
              variant="default"
              subtitle="Of invoiced amounts"
            />
          </div>

          {/* Charts Row 1 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Monthly Revenue Trend */}
            <LegalCard padding="md">
              <h3 className="text-lg font-semibold text-[var(--lf-text-primary)] mb-4">Revenue Trend (12 Months)</h3>
              <LegalChart
                type="area"
                data={monthlyRevenueData}
                dataKeys={['revenue']}
                height={300}
              />
            </LegalCard>

            {/* Practice Area Distribution */}
            <LegalCard padding="md">
              <h3 className="text-lg font-semibold text-[var(--lf-text-primary)] mb-4">Revenue by Practice Area</h3>
              <LegalChart type="donut" data={practiceAreaData} height={300} showLegend />
            </LegalCard>
          </div>

          {/* Top Performing Matters */}
          <LegalCard padding="md">
            <h3 className="text-lg font-semibold text-[var(--lf-text-primary)] mb-4">Top Performing Matters</h3>

            <div className="space-y-3">
              {topMatters.map((matter) => (
                <div
                  key={matter.matterId}
                  className="p-4 bg-[var(--lf-surface-elevated)] rounded-lg border border-[var(--lf-border)] hover:border-[var(--lf-primary)] transition-colors"
                >
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-3">
                      <h4 className="text-[var(--lf-text-primary)] font-medium">
                        {matter.matterNumber} - {matter.matterTitle}
                      </h4>
                      <LegalBadge variant={matter.status === 'active' ? 'success' : 'default'} size="sm">
                        {matter.status}
                      </LegalBadge>
                    </div>
                    <span className="text-[var(--lf-accent)] font-bold text-lg">{formatCurrency(matter.revenue)}</span>
                  </div>

                  <div className="flex items-center gap-4 text-sm text-[var(--lf-text-muted)] mb-3">
                    <span>{formatHours(matter.hours)}</span>
                    <span>•</span>
                    <span>{matter.profitMargin}% profit margin</span>
                    <span>•</span>
                    <span>{formatCurrency(matter.revenue / matter.hours)}/hr effective rate</span>
                  </div>

                  <div className="legal-progress">
                    <div
                      className="legal-progress-bar legal-progress-bar-gold"
                      style={{ width: `${matter.profitMargin}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </LegalCard>
        </div>
      )}

      {/* Financial Tab */}
      {activeTab === 'financial' && (
        <div className="space-y-6">
          {/* Financial Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <LegalMetricsCard
              title="Total Invoiced"
              value={formatCurrency(revenueMetrics.totalInvoiced)}
              icon={FileText}
              variant="default"
            />

            <LegalMetricsCard
              title="Total Collected"
              value={formatCurrency(revenueMetrics.totalCollected)}
              icon={DollarSign}
              variant="success"
            />

            <LegalMetricsCard
              title="Outstanding A/R"
              value={formatCurrency(revenueMetrics.outstandingAR)}
              icon={AlertCircle}
              variant="danger"
            />

            <LegalMetricsCard
              title="Avg Days to Payment"
              value={`${revenueMetrics.averageDaysToPayment} days`}
              icon={Calendar}
              variant="default"
            />
          </div>

          {/* Revenue & Profit Chart */}
          <LegalCard padding="md">
            <h3 className="text-lg font-semibold text-[var(--lf-text-primary)] mb-4">Revenue & Profit Analysis</h3>
            <LegalChart
              type="bar"
              data={monthlyRevenueData}
              dataKeys={['revenue', 'expenses', 'profit']}
              height={350}
              showLegend
            />
          </LegalCard>

          {/* Accounts Receivable Aging */}
          <LegalCard padding="md">
            <h3 className="text-lg font-semibold text-[var(--lf-text-primary)] mb-4">Accounts Receivable Aging</h3>

            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              {collectionAnalysis.map((item, index) => (
                <div
                  key={index}
                  className="p-4 bg-[var(--lf-surface-elevated)] rounded-lg border border-[var(--lf-border)]"
                >
                  <p className="text-[var(--lf-text-muted)] text-sm mb-1">{item.ageRange}</p>
                  <p className="text-2xl font-bold text-[var(--lf-text-primary)] mb-1">
                    {formatCurrency(item.amount)}
                  </p>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-[var(--lf-text-muted)]">{item.count} invoices</span>
                    <span className="text-[var(--lf-accent)] font-semibold">{item.percentage}%</span>
                  </div>
                </div>
              ))}
            </div>

            <LegalChart
              type="donut"
              data={collectionAnalysis.map(item => ({ name: item.ageRange, value: item.amount }))}
              height={300}
              showLegend
            />
          </LegalCard>
        </div>
      )}

      {/* Productivity Tab */}
      {activeTab === 'productivity' && (
        <div className="space-y-6">
          {/* Productivity Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <LegalMetricsCard
              title="Total Hours"
              value={formatHours(productivityMetrics.totalHours)}
              icon={Clock}
              variant="default"
            />

            <LegalMetricsCard
              title="Billable Hours"
              value={formatHours(productivityMetrics.billableHours)}
              icon={Target}
              variant="success"
              subtitle={`${productivityMetrics.utilizationRate}% utilization`}
            />

            <LegalMetricsCard
              title="Avg Hourly Rate"
              value={formatCurrency(productivityMetrics.averageHourlyRate)}
              icon={DollarSign}
              variant="premium"
            />

            <LegalMetricsCard
              title="Realization Rate"
              value={`${productivityMetrics.realization_rate}%`}
              icon={TrendingUp}
              variant="default"
              subtitle="Billed vs standard rates"
            />
          </div>

          {/* Billable vs Non-Billable */}
          <LegalCard padding="md">
            <h3 className="text-lg font-semibold text-[var(--lf-text-primary)] mb-4">Billable vs Non-Billable Hours (6 Months)</h3>
            <LegalChart
              type="bar"
              data={billableData}
              dataKeys={['billable', 'nonBillable']}
              height={350}
              showLegend
            />
          </LegalCard>

          {/* Attorney Performance */}
          <LegalCard padding="md">
            <h3 className="text-lg font-semibold text-[var(--lf-text-primary)] mb-4">Attorney Performance</h3>
            <LegalTable
              columns={attorneyColumns}
              data={attorneyPerformance}
              sortBy="revenue"
              sortDirection="desc"
            />
          </LegalCard>

          {/* Performance Rings */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-6">
            <LegalCard padding="md">
              <h3 className="text-lg font-semibold text-[var(--lf-text-primary)] mb-4 text-center">
                Utilization Rate
              </h3>
              <div className="flex justify-center">
                <LegalProgressRing
                  percentage={productivityMetrics.utilizationRate}
                  size={180}
                  color="primary"
                  label={`${productivityMetrics.utilizationRate}%`}
                />
              </div>
              <p className="text-[var(--lf-text-muted)] text-sm text-center mt-4">
                Target: 80% | Current: {productivityMetrics.utilizationRate}%
              </p>
            </LegalCard>

            <LegalCard padding="md">
              <h3 className="text-lg font-semibold text-[var(--lf-text-primary)] mb-4 text-center">
                Realization Rate
              </h3>
              <div className="flex justify-center">
                <LegalProgressRing
                  percentage={productivityMetrics.realization_rate}
                  size={180}
                  color="gold"
                  label={`${productivityMetrics.realization_rate}%`}
                />
              </div>
              <p className="text-[var(--lf-text-muted)] text-sm text-center mt-4">
                Billed vs Standard Rates
              </p>
            </LegalCard>

            <LegalCard padding="md">
              <h3 className="text-lg font-semibold text-[var(--lf-text-primary)] mb-4 text-center">
                Collection Rate
              </h3>
              <div className="flex justify-center">
                <LegalProgressRing
                  percentage={Math.round((revenueMetrics.totalCollected / revenueMetrics.totalInvoiced) * 100)}
                  size={180}
                  color="success"
                  label={`${Math.round((revenueMetrics.totalCollected / revenueMetrics.totalInvoiced) * 100)}%`}
                />
              </div>
              <p className="text-[var(--lf-text-muted)] text-sm text-center mt-4">
                Of Invoiced Amounts
              </p>
            </LegalCard>
          </div>
        </div>
      )}

      {/* Clients Tab */}
      {activeTab === 'clients' && (
        <div className="space-y-6">
          {/* Client Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            <LegalMetricsCard
              title="Total Clients"
              value={clientMetrics.length.toString()}
              icon={Users}
              variant="default"
            />

            <LegalMetricsCard
              title="Active Clients"
              value={clientMetrics.length.toString()}
              icon={Activity}
              variant="success"
            />

            <LegalMetricsCard
              title="Avg Revenue/Client"
              value={formatCurrency(
                clientMetrics.reduce((sum, c) => sum + c.totalRevenue, 0) / clientMetrics.length
              )}
              icon={DollarSign}
              variant="premium"
            />

            <LegalMetricsCard
              title="Avg Matters/Client"
              value={(clientMetrics.reduce((sum, c) => sum + c.activeMatters, 0) / clientMetrics.length).toFixed(1)}
              icon={FileText}
              variant="default"
            />
          </div>

          {/* Client Revenue Distribution */}
          <LegalCard padding="md">
            <h3 className="text-lg font-semibold text-[var(--lf-text-primary)] mb-4">Revenue by Client</h3>
            <LegalChart
              type="donut"
              data={clientMetrics.map(c => ({ name: c.clientName, value: c.totalRevenue }))}
              height={350}
              showLegend
            />
          </LegalCard>

          {/* Client Performance Table */}
          <LegalCard padding="md">
            <h3 className="text-lg font-semibold text-[var(--lf-text-primary)] mb-4">Client Performance</h3>
            <LegalTable
              columns={clientColumns}
              data={clientMetrics}
              sortBy="totalRevenue"
              sortDirection="desc"
            />
          </LegalCard>
        </div>
      )}

      {/* Custom Report Tab */}
      {activeTab === 'custom' && customReport && (
        <CustomReportRenderer
          config={customReport.config}
          data={customReport.data}
          onClose={() => {
            setCustomReport(null);
            setActiveTab('overview');
          }}
        />
      )}
    </div>
  );
};
