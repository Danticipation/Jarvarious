/**
 * LegalFlo - Matters List Page
 * Browse and filter legal matters
 *
 * Enterprise Features:
 * - Advanced filtering with URL persistence
 * - Bulk operations
 * - CSV/PDF export
 * - Saved filter views
 * - Real-time search
 * - Performance optimized
 */

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Search, Filter, Grid, List, Download, Check, X, ChevronDown, SlidersHorizontal, Calendar, Scale, RefreshCw } from 'lucide-react';
import { LegalButton } from '@/components/legal/ui/LegalButton';
import { LegalInput } from '@/components/legal/ui/LegalInput';
import { LegalSelect } from '@/components/legal/ui/LegalSelect';
import { LegalTable, type LegalTableColumn } from '@/components/legal/ui/LegalTable';
import { LegalSkeleton } from '@/components/legal/ui/LegalSkeleton';
import { LegalModal } from '@/components/legal/ui/LegalModal';
import { LegalCard } from '@/components/legal/ui/LegalCard';
import { LegalEmptyState } from '@/components/legal/ui/LegalEmptyState';
import { LegalErrorState } from '@/components/legal/ui/LegalErrorState';
import { MatterStatusBadge } from '@/components/legal/domain/MatterStatusBadge';
import { NewMatterForm } from '@/components/legal/forms/NewMatterForm';
import { LegalBadge } from '@/components/legal/ui/LegalBadge';
import { useLegalSettings } from '@/contexts/LegalSettingsContext';
import { useToast } from '@/components/legal/ui/LegalToast';
import { apiClient } from '@/services/apiClient';
import { Matter, PracticeArea, MatterStatus } from '@/types/legal';
import { PracticeAreaConfig, formatDate, formatCurrency } from '@/lib/legalTheme';
import { exportToCSV, exportToPDF, formatDateForExport, formatStatusForExport, type ExportColumn } from '@/utils/exportUtils';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { usePerformanceMonitor, useApiMonitor } from '@/hooks/usePerformanceMonitor';
import { getErrorMessage } from '@/lib/errorUtils';

// ============================================================================
// MOCK DATA
// ============================================================================

const mockMatters: Matter[] = [
  {
    matterId: 'm1',
    matterNumber: '2024-0001',
    clientId: 'c1',
    clientName: 'John Smith',
    title: 'Smith v. Jones - Personal Injury',
    description: 'Auto accident case',
    practiceArea: 'litigation',
    status: 'active',
    openDate: '2024-01-15',
    responsibleAttorney: 'Sarah Johnson',
    billingType: 'contingency',
    contingencyPercentage: 33,
    createdAt: '2024-01-15T10:00:00Z',
    updatedAt: '2024-12-15T14:30:00Z',
  },
  {
    matterId: 'm2',
    matterNumber: '2024-0002',
    clientId: 'c2',
    clientName: 'Acme Corp',
    title: 'Corporate Formation',
    description: 'LLC formation and operating agreement',
    practiceArea: 'corporate',
    status: 'active',
    openDate: '2024-02-01',
    responsibleAttorney: 'Michael Chen',
    billingType: 'flat-fee',
    flatFeeAmount: 5000,
    createdAt: '2024-02-01T09:00:00Z',
    updatedAt: '2024-12-10T11:20:00Z',
  },
  {
    matterId: 'm3',
    matterNumber: '2024-0003',
    clientId: 'c3',
    clientName: 'Emily Davis',
    title: 'Estate Planning - Davis Family Trust',
    description: 'Revocable living trust and pour-over will',
    practiceArea: 'estate-planning',
    status: 'pending',
    openDate: '2024-03-10',
    responsibleAttorney: 'Sarah Johnson',
    billingType: 'hourly',
    billingRate: 350,
    createdAt: '2024-03-10T13:00:00Z',
    updatedAt: '2024-12-18T16:45:00Z',
  },
];

// ============================================================================
// COMPONENT
// ============================================================================

type ViewMode = 'table' | 'grid';

export const MattersList: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { dataMode } = useLegalSettings();
  const { success: showSuccess, error: showError } = useToast();

  // Performance monitoring
  usePerformanceMonitor('MattersList', {
    trackRerenders: false,
    metadata: { dataMode },
  });

  // API performance monitoring
  const { measure: measureApi } = useApiMonitor();

  // Refs
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Initialize filters from URL query params
  const getInitialState = <T,>(key: string, defaultValue: T, parser?: (val: string) => T): T => {
    const paramValue = searchParams.get(key);
    if (!paramValue) return defaultValue;
    if (parser) return parser(paramValue);
    return paramValue as unknown as T;
  };

  // Filters (initialized from URL)
  const [searchQuery, setSearchQuery] = useState(getInitialState('q', ''));
  const [statusFilter, setStatusFilter] = useState<MatterStatus[]>(
    getInitialState('status', [], (val) => val.split(',') as MatterStatus[])
  );
  const [practiceAreaFilter, setPracticeAreaFilter] = useState<PracticeArea[]>(
    getInitialState('practice', [], (val) => val.split(',') as PracticeArea[])
  );
  const [attorneyFilter, setAttorneyFilter] = useState<string[]>(
    getInitialState('attorney', [], (val) => val.split(','))
  );
  const [billingTypeFilter, setBillingTypeFilter] = useState<string[]>(
    getInitialState('billing', [], (val) => val.split(','))
  );
  const [dateRangeFilter, setDateRangeFilter] = useState<{ start?: string; end?: string }>({
    start: searchParams.get('startDate') || undefined,
    end: searchParams.get('endDate') || undefined,
  });
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(
    searchParams.has('status') || searchParams.has('practice') || searchParams.has('attorney')
  );

  // View options (persisted in URL)
  const [viewMode, setViewMode] = useState<ViewMode>(
    getInitialState<ViewMode>('view', 'table')
  );
  const [sortBy, setSortBy] = useState<string>(getInitialState('sortBy', 'matterNumber'));
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>(
    getInitialState<'asc' | 'desc'>('sortDir', 'desc')
  );

  // Pagination
  const [currentPage, setCurrentPage] = useState(
    getInitialState('page', 1, (val) => parseInt(val, 10))
  );
  const [itemsPerPage, setItemsPerPage] = useState(
    getInitialState('perPage', 25, (val) => parseInt(val, 10))
  );

  // Bulk actions
  const [selectedMatters, setSelectedMatters] = useState<Set<string>>(new Set());
  const [showBulkActions, setShowBulkActions] = useState(false);

  const [matters, setMatters] = useState<Matter[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal state
  const [showNewMatterModal, setShowNewMatterModal] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);

  // Fetch matters from API
  const fetchMatters = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await measureApi(
        'fetch-matters',
        () => apiClient.get<Matter[]>('/api/legal/matters', {
          params: {
            query: searchQuery || undefined,
          },
          cache: { enabled: true, ttl: 30000 },
        }),
        { endpoint: '/api/legal/matters', searchQuery }
      );

      if (response.success && response.data) {
        setMatters(response.data);
      } else {
        throw new Error(response.error?.message || 'Failed to load matters');
      }
    } catch (error) {
      console.error('Error fetching matters:', error);
      const errorMessage = getErrorMessage(error);
      setError(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  // Keyboard shortcuts
  useKeyboardShortcuts({
    // Create new matter
    'cmd+n': () => setShowNewMatterModal(true),

    // Focus search
    '/': () => searchInputRef.current?.focus(),

    // Toggle view mode
    'cmd+\\': () => setViewMode(prev => prev === 'table' ? 'grid' : 'table'),

    // Clear filters
    'escape': () => {
      if (searchQuery || statusFilter.length > 0 || practiceAreaFilter.length > 0) {
        setSearchQuery('');
        setStatusFilter([]);
        setPracticeAreaFilter([]);
        setAttorneyFilter([]);
        setBillingTypeFilter([]);
        setDateRangeFilter({});
        setShowAdvancedFilters(false);
        setShowExportMenu(false);
        setShowBulkActions(false);
      }
    },
  }, {
    enabled: true,
    disableInInputs: true,
  });

  useEffect(() => {
    fetchMatters();
  }, [dataMode, searchQuery]);

  // Persist filters to URL on change
  useEffect(() => {
    const params = new URLSearchParams();

    if (searchQuery) params.set('q', searchQuery);
    if (statusFilter.length > 0) params.set('status', statusFilter.join(','));
    if (practiceAreaFilter.length > 0) params.set('practice', practiceAreaFilter.join(','));
    if (attorneyFilter.length > 0) params.set('attorney', attorneyFilter.join(','));
    if (billingTypeFilter.length > 0) params.set('billing', billingTypeFilter.join(','));
    if (dateRangeFilter.start) params.set('startDate', dateRangeFilter.start);
    if (dateRangeFilter.end) params.set('endDate', dateRangeFilter.end);
    if (viewMode !== 'table') params.set('view', viewMode);
    if (sortBy !== 'matterNumber') params.set('sortBy', sortBy);
    if (sortDirection !== 'desc') params.set('sortDir', sortDirection);
    if (currentPage !== 1) params.set('page', currentPage.toString());
    if (itemsPerPage !== 25) params.set('perPage', itemsPerPage.toString());

    setSearchParams(params, { replace: true });
  }, [
    searchQuery,
    statusFilter,
    practiceAreaFilter,
    attorneyFilter,
    billingTypeFilter,
    dateRangeFilter,
    viewMode,
    sortBy,
    sortDirection,
    currentPage,
    itemsPerPage,
    setSearchParams,
  ]);

  // Filter matters client-side
  const filteredMatters = matters.filter((matter) => {
    // Status filter
    if (statusFilter.length > 0 && !statusFilter.includes(matter.status)) {
      return false;
    }

    // Practice area filter
    if (practiceAreaFilter.length > 0 && !practiceAreaFilter.includes(matter.practiceArea)) {
      return false;
    }

    // Attorney filter
    if (attorneyFilter.length > 0 && !attorneyFilter.includes(matter.responsibleAttorney)) {
      return false;
    }

    // Billing type filter
    if (billingTypeFilter.length > 0 && !billingTypeFilter.includes(matter.billingType)) {
      return false;
    }

    // Date range filter
    if (dateRangeFilter.start) {
      if (new Date(matter.openDate) < new Date(dateRangeFilter.start)) {
        return false;
      }
    }
    if (dateRangeFilter.end) {
      if (new Date(matter.openDate) > new Date(dateRangeFilter.end)) {
        return false;
      }
    }

    return true;
  });

  // Sort matters
  const sortedMatters = [...filteredMatters].sort((a, b) => {
    const direction = sortDirection === 'asc' ? 1 : -1;
    if (sortBy === 'matterNumber') {
      return direction * a.matterNumber.localeCompare(b.matterNumber);
    }
    if (sortBy === 'clientName') {
      return direction * a.clientName.localeCompare(b.clientName);
    }
    if (sortBy === 'title') {
      return direction * a.title.localeCompare(b.title);
    }
    if (sortBy === 'openDate') {
      return direction * (new Date(a.openDate).getTime() - new Date(b.openDate).getTime());
    }
    if (sortBy === 'updatedAt') {
      return direction * (new Date(a.updatedAt).getTime() - new Date(b.updatedAt).getTime());
    }
    return 0;
  });

  // Pagination
  const totalItems = sortedMatters.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = Math.min(startIndex + itemsPerPage, totalItems);
  const paginatedMatters = sortedMatters.slice(startIndex, endIndex);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleItemsPerPageChange = (perPage: number) => {
    setItemsPerPage(perPage);
    setCurrentPage(1); // Reset to first page
  };

  // Get unique attorneys for filter
  const uniqueAttorneys = Array.from(new Set(matters.map(m => m.responsibleAttorney)));

  // Bulk action handlers
  const handleSelectAll = () => {
    if (selectedMatters.size === sortedMatters.length) {
      setSelectedMatters(new Set());
    } else {
      setSelectedMatters(new Set(sortedMatters.map(m => m.matterId)));
    }
  };

  const handleSelectMatter = (matterId: string) => {
    const newSelected = new Set(selectedMatters);
    if (newSelected.has(matterId)) {
      newSelected.delete(matterId);
    } else {
      newSelected.add(matterId);
    }
    setSelectedMatters(newSelected);
  };

  const handleBulkStatusChange = async (newStatus: MatterStatus) => {
    const matterIds = Array.from(selectedMatters);

    const response = await legalApi.bulkUpdateMatterStatus(dataMode, matterIds, newStatus);

    if (response.success && response.data) {
      showSuccess(
        'Status Updated',
        `Successfully updated ${response.data.updated} ${response.data.updated === 1 ? 'matter' : 'matters'}`
      );
      fetchMatters();
      setSelectedMatters(new Set());
      setShowBulkActions(false);
    } else {
      showError('Error', response.error || 'Failed to update matter status');
    }
  };

  const handleExport = async (format: 'csv' | 'pdf') => {
    const mattersToExport = selectedMatters.size > 0
      ? sortedMatters.filter(m => selectedMatters.has(m.matterId))
      : sortedMatters;

    if (mattersToExport.length === 0) {
      showError('No Data', 'No matters to export');
      return;
    }

    // Define export columns
    const columns: ExportColumn<Matter>[] = [
      { header: 'Matter #', key: 'matterNumber' },
      { header: 'Client', key: 'clientName' },
      { header: 'Title', key: 'title' },
      { header: 'Practice Area', key: (m) => PracticeAreaConfig[m.practiceArea].label },
      { header: 'Status', key: 'status', format: formatStatusForExport },
      { header: 'Attorney', key: 'responsibleAttorney' },
      { header: 'Billing Type', key: 'billingType', format: formatStatusForExport },
      { header: 'Open Date', key: 'openDate', format: formatDateForExport },
    ];

    const date = new Date().toISOString().split('T')[0];
    const filename = `matters-${date}.${format}`;

    try {
      if (format === 'csv') {
        exportToCSV({
          filename,
          data: mattersToExport,
          columns,
        });
      } else {
        await exportToPDF({
          filename,
          title: 'Legal Matters',
          subtitle: selectedMatters.size > 0
            ? `Selected Matters (${mattersToExport.length})`
            : `All Matters (${mattersToExport.length})`,
          data: mattersToExport,
          columns,
          orientation: 'landscape',
        });
      }

      showSuccess('Export Complete', `Exported ${mattersToExport.length} ${mattersToExport.length === 1 ? 'matter' : 'matters'} as ${format.toUpperCase()}`);
    } catch (error) {
      console.error('Export failed:', error);
      showError('Export Failed', error instanceof Error ? error.message : 'Failed to export matters');
    }
  };

  const clearAllFilters = () => {
    setStatusFilter([]);
    setPracticeAreaFilter([]);
    setAttorneyFilter([]);
    setBillingTypeFilter([]);
    setDateRangeFilter({});
  };

  const hasActiveFilters =
    statusFilter.length > 0 ||
    practiceAreaFilter.length > 0 ||
    attorneyFilter.length > 0 ||
    billingTypeFilter.length > 0 ||
    dateRangeFilter.start ||
    dateRangeFilter.end;

  // Table columns with selection
  const columns: LegalTableColumn<Matter>[] = [
    {
      key: 'select',
      label: (
        <input
          type="checkbox"
          checked={selectedMatters.size === sortedMatters.length && sortedMatters.length > 0}
          onChange={handleSelectAll}
          className="rounded"
        />
      ) as any,
      width: '50px',
      render: (_value, matter) => (
        <input
          type="checkbox"
          checked={selectedMatters.has(matter.matterId)}
          onChange={() => handleSelectMatter(matter.matterId)}
          onClick={(e) => e.stopPropagation()}
          className="rounded"
        />
      ),
    },
    {
      key: 'matterNumber',
      label: 'Matter #',
      sortable: true,
      width: '120px',
      render: value => <span className="font-mono text-[var(--lf-primary)] font-semibold">{value}</span>,
    },
    {
      key: 'clientName',
      label: 'Client',
      sortable: true,
      render: value => <span className="font-medium">{value}</span>,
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
      render: (value: PracticeArea) => {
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
      width: '120px',
      render: value => <span className="text-sm text-[var(--lf-text-muted)]">{formatDate(value)}</span>,
    },
  ];

  const handleRowClick = (matter: Matter) => {
    navigate(`/legal/matters/${matter.matterId}`);
  };

  const handleSort = (key: string, direction: 'asc' | 'desc') => {
    setSortBy(key);
    setSortDirection(direction);
  };

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[var(--lf-text-primary)]">Matters</h1>
          <p className="text-sm sm:text-base text-[var(--lf-text-secondary)] mt-1">
            {loading
              ? 'Loading...'
              : `${sortedMatters.length} ${sortedMatters.length === 1 ? 'matter' : 'matters'}${
                  matters.length !== sortedMatters.length ? ` (${matters.length} total)` : ''
                }`}
          </p>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 w-full sm:w-auto">
          {/* Export Dropdown */}
          <div className="relative">
            <LegalButton
              variant="ghost"
              leftIcon={<Download className="w-4 h-4" />}
              rightIcon={<ChevronDown className="w-4 h-4" />}
              onClick={() => setShowExportMenu(!showExportMenu)}
              className="hidden sm:flex"
            >
              Export
            </LegalButton>
            <LegalButton
              variant="ghost"
              size="icon"
              onClick={() => setShowExportMenu(!showExportMenu)}
              className="sm:hidden"
            >
              <Download className="w-4 h-4" />
            </LegalButton>

            {/* Export Menu Dropdown */}
            {showExportMenu && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setShowExportMenu(false)}
                />
                <div className="absolute right-0 mt-2 w-48 bg-[var(--lf-surface-elevated)] border border-[var(--lf-border)] rounded-lg shadow-lg py-1 z-20">
                  <button
                    onClick={() => {
                      handleExport('csv');
                      setShowExportMenu(false);
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-[var(--lf-text-primary)] hover:bg-[var(--lf-surface-hover)] transition-colors"
                  >
                    Export as CSV
                  </button>
                  <button
                    onClick={() => {
                      handleExport('pdf');
                      setShowExportMenu(false);
                    }}
                    className="w-full px-4 py-2 text-left text-sm text-[var(--lf-text-primary)] hover:bg-[var(--lf-surface-hover)] transition-colors"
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
            onClick={() => setShowNewMatterModal(true)}
            fullWidth
            className="sm:w-auto"
          >
            <span className="hidden sm:inline">New Matter</span>
            <span className="sm:hidden">New</span>
          </LegalButton>
        </div>
      </div>

      {/* Bulk Actions Toolbar */}
      {selectedMatters.size > 0 && (
        <LegalCard variant="primary" padding="sm" className="bg-[var(--lf-primary)]/10 border-[var(--lf-primary)]">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3">
              <span className="text-sm font-medium text-[var(--lf-text-primary)]">
                {selectedMatters.size} {selectedMatters.size === 1 ? 'matter' : 'matters'} selected
              </span>
              <button
                onClick={() => setSelectedMatters(new Set())}
                className="text-sm text-[var(--lf-primary)] hover:underline"
              >
                Clear selection
              </button>
            </div>
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <LegalButton
                variant="secondary"
                size="sm"
                onClick={() => setShowBulkActions(true)}
                fullWidth
                className="sm:w-auto"
              >
                Bulk Actions
              </LegalButton>
            </div>
          </div>
        </LegalCard>
      )}

      {/* Search and Basic Filters */}
      <LegalCard padding="md">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4">
          <div className="md:col-span-5">
            <LegalInput
              ref={searchInputRef}
              placeholder="Search matters, clients... (press / to focus)"
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              leftIcon={<Search className="w-4 h-4" />}
            />
          </div>

          <div className="md:col-span-5 flex gap-2">
            <LegalButton
              variant={showAdvancedFilters ? 'primary' : 'secondary'}
              size="sm"
              leftIcon={<SlidersHorizontal className="w-4 h-4" />}
              onClick={() => setShowAdvancedFilters(!showAdvancedFilters)}
              className="flex-1 sm:flex-initial"
            >
              <span className="hidden sm:inline">Advanced Filters</span>
              <span className="sm:hidden">Filters</span>
              {hasActiveFilters && (
                <span className="ml-2 px-1.5 py-0.5 rounded-full bg-[var(--lf-primary)] text-xs text-white">
                  {[
                    statusFilter.length,
                    practiceAreaFilter.length,
                    attorneyFilter.length,
                    billingTypeFilter.length,
                    dateRangeFilter.start ? 1 : 0,
                  ].reduce((a, b) => a + b, 0)}
                </span>
              )}
            </LegalButton>
            {hasActiveFilters && (
              <LegalButton variant="ghost" size="sm" onClick={clearAllFilters}>
                Clear
              </LegalButton>
            )}
          </div>

          <div className="md:col-span-2 flex justify-end gap-2">
            <button
              onClick={() => setViewMode('table')}
              className={`p-2 rounded transition-colors ${
                viewMode === 'table'
                  ? 'bg-[var(--lf-primary)] text-white'
                  : 'bg-[var(--lf-surface-elevated)] text-[var(--lf-text-muted)] hover:text-[var(--lf-primary)]'
              }`}
              aria-label="Table view"
            >
              <List className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('grid')}
              className={`p-2 rounded transition-colors ${
                viewMode === 'grid'
                  ? 'bg-[var(--lf-primary)] text-white'
                  : 'bg-[var(--lf-surface-elevated)] text-[var(--lf-text-muted)] hover:text-[var(--lf-primary)]'
              }`}
              aria-label="Grid view"
            >
              <Grid className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Advanced Filters Panel */}
        {showAdvancedFilters && (
          <div className="mt-4 sm:mt-6 pt-4 sm:pt-6 border-t border-[var(--lf-border)] space-y-4">
            <h3 className="text-sm font-semibold text-[var(--lf-text-primary)] mb-3">Advanced Filters</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {/* Status Filter (Multi-select) */}
              <div>
                <label className="legal-label">Status (Multi-select)</label>
                <div className="space-y-2 mt-2">
                  {(['active', 'pending', 'closed', 'archived'] as MatterStatus[]).map(status => (
                    <label key={status} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={statusFilter.includes(status)}
                        onChange={e => {
                          if (e.target.checked) {
                            setStatusFilter([...statusFilter, status]);
                          } else {
                            setStatusFilter(statusFilter.filter(s => s !== status));
                          }
                        }}
                        className="rounded"
                      />
                      <MatterStatusBadge status={status} size="sm" />
                    </label>
                  ))}
                </div>
              </div>

              {/* Practice Area Filter (Multi-select) */}
              <div>
                <label className="legal-label">Practice Area (Multi-select)</label>
                <div className="space-y-2 mt-2">
                  {(['litigation', 'corporate', 'real-estate', 'estate-planning'] as PracticeArea[]).map(area => (
                    <label key={area} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={practiceAreaFilter.includes(area)}
                        onChange={e => {
                          if (e.target.checked) {
                            setPracticeAreaFilter([...practiceAreaFilter, area]);
                          } else {
                            setPracticeAreaFilter(practiceAreaFilter.filter(a => a !== area));
                          }
                        }}
                        className="rounded"
                      />
                      <span className="text-[var(--lf-text-primary)]">{PracticeAreaConfig[area].label}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Attorney Filter */}
              <div>
                <label className="legal-label">Attorney (Multi-select)</label>
                <div className="space-y-2 mt-2">
                  {uniqueAttorneys.map(attorney => (
                    <label key={attorney} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={attorneyFilter.includes(attorney)}
                        onChange={e => {
                          if (e.target.checked) {
                            setAttorneyFilter([...attorneyFilter, attorney]);
                          } else {
                            setAttorneyFilter(attorneyFilter.filter(a => a !== attorney));
                          }
                        }}
                        className="rounded"
                      />
                      <span className="text-[var(--lf-text-primary)]">{attorney}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 mt-4">
              {/* Billing Type Filter */}
              <div>
                <label className="legal-label">Billing Type (Multi-select)</label>
                <div className="space-y-2 mt-2">
                  {['hourly', 'flat-fee', 'contingency', 'retainer'].map(type => (
                    <label key={type} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={billingTypeFilter.includes(type)}
                        onChange={e => {
                          if (e.target.checked) {
                            setBillingTypeFilter([...billingTypeFilter, type]);
                          } else {
                            setBillingTypeFilter(billingTypeFilter.filter(t => t !== type));
                          }
                        }}
                        className="rounded"
                      />
                      <span className="text-[var(--lf-text-primary)] capitalize">{type.replace('-', ' ')}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Date Range Filter */}
              <div className="md:col-span-2">
                <label className="legal-label">
                  <Calendar className="w-4 h-4 inline mr-1" />
                  Open Date Range
                </label>
                <div className="grid grid-cols-2 gap-3 mt-2">
                  <div>
                    <label className="text-xs text-[var(--lf-text-muted)]">From</label>
                    <LegalInput
                      type="date"
                      value={dateRangeFilter.start || ''}
                      onChange={e => setDateRangeFilter({ ...dateRangeFilter, start: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-[var(--lf-text-muted)]">To</label>
                    <LegalInput
                      type="date"
                      value={dateRangeFilter.end || ''}
                      onChange={e => setDateRangeFilter({ ...dateRangeFilter, end: e.target.value })}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Active Filter Chips */}
        {hasActiveFilters && !showAdvancedFilters && (
          <div className="mt-4 flex flex-wrap gap-2">
            {statusFilter.map(status => (
              <span
                key={status}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[var(--lf-surface-elevated)] text-sm text-[var(--lf-text-primary)]"
              >
                Status: <MatterStatusBadge status={status} size="sm" />
                <button
                  onClick={() => setStatusFilter(statusFilter.filter(s => s !== status))}
                  className="ml-1 hover:text-red-400"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
            {practiceAreaFilter.map(area => (
              <span
                key={area}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[var(--lf-surface-elevated)] text-sm text-[var(--lf-text-primary)]"
              >
                Area: {PracticeAreaConfig[area].label}
                <button
                  onClick={() => setPracticeAreaFilter(practiceAreaFilter.filter(a => a !== area))}
                  className="ml-1 hover:text-red-400"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
            {attorneyFilter.map(attorney => (
              <span
                key={attorney}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[var(--lf-surface-elevated)] text-sm text-[var(--lf-text-primary)]"
              >
                Attorney: {attorney}
                <button
                  onClick={() => setAttorneyFilter(attorneyFilter.filter(a => a !== attorney))}
                  className="ml-1 hover:text-red-400"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </LegalCard>

      {/* Content - Table or Grid View */}
      {loading ? (
        <LegalCard padding="md" className="space-y-4">
          <LegalSkeleton height={60} />
          <LegalSkeleton height={60} />
          <LegalSkeleton height={60} />
        </LegalCard>
      ) : error ? (
        <LegalCard padding="md">
          <LegalErrorState
            title="Failed to Load Matters"
            message={error}
            onRetry={fetchMatters}
            showRetry={true}
          />
        </LegalCard>
      ) : viewMode === 'table' ? (
        <>
          <LegalTable
            columns={columns}
            data={paginatedMatters}
            sortBy={sortBy}
            sortDirection={sortDirection}
            onSort={handleSort}
            onRowClick={handleRowClick}
            emptyMessage="No matters found. Create your first matter to get started."
          />

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-sm text-[var(--lf-text-secondary)]">
                Showing {startIndex + 1}-{endIndex} of {totalItems} matters
              </div>

              <div className="flex items-center gap-2">
                <LegalSelect
                  value={itemsPerPage.toString()}
                  onChange={(e) => handleItemsPerPageChange(parseInt(e.target.value, 10))}
                  options={[
                    { value: '10', label: '10 per page' },
                    { value: '25', label: '25 per page' },
                    { value: '50', label: '50 per page' },
                    { value: '100', label: '100 per page' },
                  ]}
                  className="w-40"
                />

                <div className="flex gap-1">
                  <LegalButton
                    variant="ghost"
                    size="sm"
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                  >
                    Previous
                  </LegalButton>

                  {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                    let pageNum;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (currentPage <= 3) {
                      pageNum = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = currentPage - 2 + i;
                    }

                    return (
                      <LegalButton
                        key={pageNum}
                        variant={currentPage === pageNum ? 'primary' : 'ghost'}
                        size="sm"
                        onClick={() => handlePageChange(pageNum)}
                      >
                        {pageNum}
                      </LegalButton>
                    );
                  })}

                  <LegalButton
                    variant="ghost"
                    size="sm"
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                  >
                    Next
                  </LegalButton>
                </div>
              </div>
            </div>
          )}
        </>
      ) : (
        /* Grid View */
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {paginatedMatters.length === 0 && sortedMatters.length === 0 ? (
            <div className="col-span-full">
              <LegalEmptyState
                icon={<Scale className="w-16 h-16" strokeWidth={1.5} />}
                title="No Matters Found"
                description="Get started by creating your first matter. Organize cases, track deadlines, and manage your legal practice efficiently."
                action={
                  <LegalButton
                    variant="premium"
                    leftIcon={<Plus className="w-4 h-4" />}
                    onClick={() => setShowNewMatterModal(true)}
                  >
                    Create New Matter
                  </LegalButton>
                }
              />
            </div>
          ) : (
            paginatedMatters.map(matter => {
              const practiceAreaConfig = PracticeAreaConfig[matter.practiceArea];
              const isSelected = selectedMatters.has(matter.matterId);
              return (
                <LegalCard
                  key={matter.matterId}
                  variant={isSelected ? 'premium' : 'default'}
                  className="cursor-pointer hover:border-[var(--lf-primary)] transition-all"
                  onClick={() => navigate(`/legal/matters/${matter.matterId}`)}
                >
                  <div className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <input
                            type="checkbox"
                            checked={isSelected}
                            onChange={() => handleSelectMatter(matter.matterId)}
                            onClick={e => e.stopPropagation()}
                            className="rounded"
                          />
                          <span className="text-xs font-mono text-[var(--lf-primary)] font-semibold">
                            #{matter.matterNumber}
                          </span>
                        </div>
                        <h3 className="text-base font-semibold text-[var(--lf-text-primary)] line-clamp-2 mb-2">
                          {matter.title}
                        </h3>
                      </div>
                      <MatterStatusBadge status={matter.status} size="sm" />
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-[var(--lf-text-muted)]">Client:</span>
                        <span className="font-medium text-[var(--lf-text-primary)]">{matter.clientName}</span>
                      </div>

                      <div className="flex items-center justify-between">
                        <LegalBadge variant="ghost" size="sm">
                          <span>{practiceAreaConfig.icon}</span>
                          <span>{practiceAreaConfig.label}</span>
                        </LegalBadge>
                      </div>

                      <div className="flex items-center justify-between text-xs">
                        <span className="text-[var(--lf-text-muted)]">Attorney:</span>
                        <span className="text-[var(--lf-text-secondary)]">{matter.responsibleAttorney}</span>
                      </div>

                      <div className="flex items-center justify-between text-xs pt-2 border-t border-[var(--lf-border)]">
                        <span className="text-[var(--lf-text-muted)]">Opened:</span>
                        <span className="text-[var(--lf-text-secondary)]">{formatDate(matter.openDate)}</span>
                      </div>
                    </div>
                  </div>
                </LegalCard>
              );
            })
          )}
          </div>

          {/* Pagination Controls for Grid View */}
          {totalPages > 1 && (
            <div className="mt-6 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="text-sm text-[var(--lf-text-secondary)]">
                Showing {startIndex + 1}-{endIndex} of {totalItems} matters
              </div>

              <div className="flex items-center gap-2">
                <LegalSelect
                  value={itemsPerPage.toString()}
                  onChange={(e) => handleItemsPerPageChange(parseInt(e.target.value, 10))}
                  options={[
                    { value: '10', label: '10 per page' },
                    { value: '25', label: '25 per page' },
                    { value: '50', label: '50 per page' },
                    { value: '100', label: '100 per page' },
                  ]}
                  className="w-40"
                />

                <div className="flex gap-1">
                  <LegalButton
                    variant="ghost"
                    size="sm"
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                  >
                    Previous
                  </LegalButton>

                  {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                    let pageNum;
                    if (totalPages <= 5) {
                      pageNum = i + 1;
                    } else if (currentPage <= 3) {
                      pageNum = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNum = totalPages - 4 + i;
                    } else {
                      pageNum = currentPage - 2 + i;
                    }

                    return (
                      <LegalButton
                        key={pageNum}
                        variant={currentPage === pageNum ? 'primary' : 'ghost'}
                        size="sm"
                        onClick={() => handlePageChange(pageNum)}
                      >
                        {pageNum}
                      </LegalButton>
                    );
                  })}

                  <LegalButton
                    variant="ghost"
                    size="sm"
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                  >
                    Next
                  </LegalButton>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* Bulk Actions Modal */}
      <LegalModal
        isOpen={showBulkActions}
        onClose={() => setShowBulkActions(false)}
        title="Bulk Actions"
        size="md"
      >
        <div className="space-y-4">
          <p className="text-sm text-[var(--lf-text-secondary)]">
            Apply action to {selectedMatters.size} selected {selectedMatters.size === 1 ? 'matter' : 'matters'}
          </p>

          <div>
            <label className="legal-label">Change Status To</label>
            <div className="space-y-2 mt-2">
              {(['active', 'pending', 'closed', 'archived'] as MatterStatus[]).map(status => (
                <button
                  key={status}
                  onClick={() => handleBulkStatusChange(status)}
                  className="w-full flex items-center gap-3 p-3 rounded-lg bg-[var(--lf-surface-elevated)] hover:bg-legal-surface-light transition-colors"
                >
                  <MatterStatusBadge status={status} />
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <LegalButton variant="ghost" onClick={() => setShowBulkActions(false)}>
              Cancel
            </LegalButton>
          </div>
        </div>
      </LegalModal>

      {/* New Matter Modal */}
      <LegalModal
        isOpen={showNewMatterModal}
        onClose={() => setShowNewMatterModal(false)}
        title="Create New Matter"
        size="xl"
      >
        <NewMatterForm
          onSuccess={(matterId) => {
            setShowNewMatterModal(false);
            fetchMatters();
            navigate(`/legal/matters/${matterId}`);
          }}
          onCancel={() => setShowNewMatterModal(false)}
        />
      </LegalModal>
    </div>
  );
};
