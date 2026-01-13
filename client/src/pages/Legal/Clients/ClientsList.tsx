/**
 * LegalFlo - Clients List Page
 * Browse and manage clients with full API integration
 *
 * Enterprise Features:
 * - Advanced filtering with conflict checking
 * - Bulk operations
 * - CSV/PDF export
 * - Real-time search
 * - Performance optimized
 * - Comprehensive error handling
 */

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Users, Filter, Grid, List, Download, X, SlidersHorizontal, Mail, Phone, Calendar, DollarSign, FileText, Check, ChevronDown, RefreshCw } from 'lucide-react';
import { LegalButton } from '@/components/legal/ui/LegalButton';
import { LegalInput } from '@/components/legal/ui/LegalInput';
import { LegalSelect } from '@/components/legal/ui/LegalSelect';
import { LegalTable, type LegalTableColumn } from '@/components/legal/ui/LegalTable';
import { LegalBadge } from '@/components/legal/ui/LegalBadge';
import { LegalCard } from '@/components/legal/ui/LegalCard';
import { LegalModal } from '@/components/legal/ui/LegalModal';
import { LegalSkeleton } from '@/components/legal/ui/LegalSkeleton';
import { LegalEmptyState } from '@/components/legal/ui/LegalEmptyState';
import { LegalErrorState } from '@/components/legal/ui/LegalErrorState';
import { NewClientForm } from '@/components/legal/forms/NewClientForm';
import { useLegalSettings } from '@/contexts/LegalSettingsContext';
import { toast } from '@/components/legal/ui/LegalToast';
import { apiClient } from '@/services/apiClient';
import { Client, ClientType } from '@/types/legal';
import { formatDate, formatCurrency } from '@/lib/legalTheme';
import { exportToCSV, exportToPDF, formatDateForExport, formatCurrencyForExport, formatStatusForExport, type ExportColumn } from '@/utils/exportUtils';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { usePerformanceMonitor, useApiMonitor } from '@/hooks/usePerformanceMonitor';
import { getErrorMessage } from '@/lib/errorUtils';

type ViewMode = 'table' | 'grid';
type ConflictStatus = 'clear' | 'potential' | 'conflict';

export const ClientsList: React.FC = () => {
  const navigate = useNavigate();
  const { dataMode } = useLegalSettings();

  // Performance monitoring
  usePerformanceMonitor('ClientsList', {
    trackRerenders: false,
    metadata: { dataMode },
  });

  // API performance monitoring
  const { measure: measureApi } = useApiMonitor();

  // Refs
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Data state
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Search and basic filters
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<ClientType[]>([]);

  // Advanced filters
  const [portalAccessFilter, setPortalAccessFilter] = useState<'all' | 'enabled' | 'disabled'>('all');
  const [conflictStatusFilter, setConflictStatusFilter] = useState<ConflictStatus[]>([]);
  const [activeMattersMin, setActiveMattersMin] = useState<string>('');
  const [activeMattersMax, setActiveMattersMax] = useState<string>('');
  const [trustBalanceMin, setTrustBalanceMin] = useState<string>('');
  const [trustBalanceMax, setTrustBalanceMax] = useState<string>('');
  const [lastContactRange, setLastContactRange] = useState<{ start?: string; end?: string }>({});
  const [showAdvancedFilters, setShowAdvancedFilters] = useState(false);

  // View and sorting
  const [viewMode, setViewMode] = useState<ViewMode>('table');
  const [sortBy, setSortBy] = useState<string>('lastName');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('asc');

  // Bulk selection
  const [selectedClients, setSelectedClients] = useState<Set<string>>(new Set());
  const [showBulkActions, setShowBulkActions] = useState(false);

  // Modal state
  const [showNewClientModal, setShowNewClientModal] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);

  // ============================================================================
  // API FUNCTIONS
  // ============================================================================

  const fetchClients = useCallback(async (showLoading = true) => {
    try {
      if (showLoading) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }
      setError(null);

      const response = await measureApi(
        'fetch-clients',
        () => apiClient.get<Client[]>('/api/legal/clients', {
          params: {
            query: searchQuery || undefined,
          },
          cache: { enabled: true, ttl: 30000 },
        }),
        { endpoint: '/api/legal/clients', searchQuery }
      );

      if (response.success && response.data) {
        setClients(response.data);
      } else {
        throw new Error(response.error?.message || 'Failed to load clients');
      }
    } catch (error) {
      console.error('Error fetching clients:', error);
      const errorMessage = getErrorMessage(error);
      setError(errorMessage);

      if (!showLoading) {
        toast.error('Failed to refresh clients');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [searchQuery, measureApi]);

  const handleRefresh = useCallback(async () => {
    await fetchClients(false);
    toast.success('Clients refreshed');
  }, [fetchClients]);

  useEffect(() => {
    fetchClients();
  }, [fetchClients]);

  // ============================================================================
  // KEYBOARD SHORTCUTS
  // ============================================================================

  useKeyboardShortcuts({
    // Create new client
    'cmd+n': () => setShowNewClientModal(true),

    // Focus search
    '/': () => searchInputRef.current?.focus(),

    // Refresh data
    'cmd+r': () => handleRefresh(),

    // Toggle view mode
    'cmd+\\': () => setViewMode(prev => prev === 'table' ? 'grid' : 'table'),

    // Clear filters
    'escape': () => {
      if (searchQuery || typeFilter.length > 0 || showAdvancedFilters) {
        setSearchQuery('');
        setTypeFilter([]);
        setPortalAccessFilter('all');
        setConflictStatusFilter([]);
        setActiveMattersMin('');
        setActiveMattersMax('');
        setTrustBalanceMin('');
        setTrustBalanceMax('');
        setLastContactRange({});
        setShowAdvancedFilters(false);
        setShowExportMenu(false);
        setShowBulkActions(false);
      }
    },
  }, {
    enabled: true,
    disableInInputs: true,
  });

  // ============================================================================
  // COMPUTED VALUES (Memoized for performance)
  // ============================================================================

  // Filter clients
  const filteredClients = useMemo(() => {
    return clients.filter((client) => {
      // Search
      const matchesSearch =
        searchQuery === '' ||
        client.lastName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        client.firstName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        client.businessName?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        client.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        client.phone?.toLowerCase().includes(searchQuery.toLowerCase());

      // Type filter
      if (typeFilter.length > 0 && !typeFilter.includes(client.clientType)) {
        return false;
      }

      // Portal access filter
      if (portalAccessFilter === 'enabled' && !client.portalAccess) {
        return false;
      }
      if (portalAccessFilter === 'disabled' && client.portalAccess) {
        return false;
      }

      // Conflict status filter
      if (conflictStatusFilter.length > 0 && !conflictStatusFilter.includes(client.conflictStatus)) {
        return false;
      }

      // Active matters range
      if (activeMattersMin && client.activeMattersCount < parseInt(activeMattersMin)) {
        return false;
      }
      if (activeMattersMax && client.activeMattersCount > parseInt(activeMattersMax)) {
        return false;
      }

      // Trust balance range
      if (trustBalanceMin && client.trustBalance < parseFloat(trustBalanceMin)) {
        return false;
      }
      if (trustBalanceMax && client.trustBalance > parseFloat(trustBalanceMax)) {
        return false;
      }

      // Last contact date range
      if (lastContactRange.start && client.lastContact) {
        if (new Date(client.lastContact) < new Date(lastContactRange.start)) {
          return false;
        }
      }
      if (lastContactRange.end && client.lastContact) {
        if (new Date(client.lastContact) > new Date(lastContactRange.end)) {
          return false;
        }
      }

      return matchesSearch;
    });
  }, [
    clients,
    searchQuery,
    typeFilter,
    portalAccessFilter,
    conflictStatusFilter,
    activeMattersMin,
    activeMattersMax,
    trustBalanceMin,
    trustBalanceMax,
    lastContactRange,
  ]);

  // Sort clients
  const sortedClients = useMemo(() => {
    return [...filteredClients].sort((a, b) => {
      const direction = sortDirection === 'asc' ? 1 : -1;

      if (sortBy === 'lastName') {
        const aName = a.clientType === 'individual' ? a.lastName || '' : a.businessName || '';
        const bName = b.clientType === 'individual' ? b.lastName || '' : b.businessName || '';
        return direction * aName.localeCompare(bName);
      }
      if (sortBy === 'activeMattersCount') {
        return direction * (a.activeMattersCount - b.activeMattersCount);
      }
      if (sortBy === 'trustBalance') {
        return direction * (a.trustBalance - b.trustBalance);
      }
      if (sortBy === 'lastContact') {
        if (!a.lastContact) return 1;
        if (!b.lastContact) return -1;
        return direction * (new Date(a.lastContact).getTime() - new Date(b.lastContact).getTime());
      }
      if (sortBy === 'createdAt') {
        return direction * (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
      }

      return 0;
    });
  }, [filteredClients, sortBy, sortDirection]);

  // ============================================================================
  // HANDLERS
  // ============================================================================

  // Bulk selection handlers
  const handleSelectAll = () => {
    if (selectedClients.size === sortedClients.length) {
      setSelectedClients(new Set());
    } else {
      setSelectedClients(new Set(sortedClients.map(c => c.clientId)));
    }
  };

  const handleSelectClient = (clientId: string) => {
    const newSelected = new Set(selectedClients);
    if (newSelected.has(clientId)) {
      newSelected.delete(clientId);
    } else {
      newSelected.add(clientId);
    }
    setSelectedClients(newSelected);
  };

  const handleExport = useCallback(async (format: 'csv' | 'pdf') => {
    const clientsToExport = selectedClients.size > 0
      ? sortedClients.filter(c => selectedClients.has(c.clientId))
      : sortedClients;

    if (clientsToExport.length === 0) {
      toast.error('No clients to export');
      return;
    }

    // Define export columns
    const columns: ExportColumn<Client>[] = [
      { header: 'Client ID', key: 'clientId' },
      { header: 'Name', key: (c) => `${c.firstName} ${c.lastName}` },
      { header: 'Type', key: 'type', format: formatStatusForExport },
      { header: 'Email', key: 'email' },
      { header: 'Phone', key: 'phone' },
      { header: 'Active Matters', key: 'activeMattersCount' },
      { header: 'Total Billed', key: 'totalBilled', format: formatCurrencyForExport },
      { header: 'Trust Balance', key: 'trustBalance', format: formatCurrencyForExport },
      { header: 'Last Contact', key: 'lastContact', format: formatDateForExport },
    ];

    const date = new Date().toISOString().split('T')[0];
    const filename = `clients-${date}.${format}`;

    try {
      if (format === 'csv') {
        exportToCSV({
          filename,
          data: clientsToExport,
          columns,
        });
      } else {
        await exportToPDF({
          filename,
          title: 'Client Directory',
          subtitle: selectedClients.size > 0
            ? `Selected Clients (${clientsToExport.length})`
            : `All Clients (${clientsToExport.length})`,
          data: clientsToExport,
          columns,
          orientation: 'landscape',
        });
      }

      toast.success('Export Complete', `Exported ${clientsToExport.length} ${clientsToExport.length === 1 ? 'client' : 'clients'} as ${format.toUpperCase()}`);
    } catch (error) {
      console.error('Export failed:', error);
      toast.error('Export Failed', error instanceof Error ? error.message : 'Failed to export clients');
    }
  }, [selectedClients, sortedClients]);

  const clearAllFilters = () => {
    setTypeFilter([]);
    setPortalAccessFilter('all');
    setConflictStatusFilter([]);
    setActiveMattersMin('');
    setActiveMattersMax('');
    setTrustBalanceMin('');
    setTrustBalanceMax('');
    setLastContactRange({});
  };

  const hasActiveFilters =
    typeFilter.length > 0 ||
    portalAccessFilter !== 'all' ||
    conflictStatusFilter.length > 0 ||
    activeMattersMin ||
    activeMattersMax ||
    trustBalanceMin ||
    trustBalanceMax ||
    lastContactRange.start ||
    lastContactRange.end;

  const handleSort = (key: string, direction: 'asc' | 'desc') => {
    setSortBy(key);
    setSortDirection(direction);
  };

  const getConflictBadge = (status: ConflictStatus) => {
    const variants = {
      clear: { variant: 'success' as const, label: 'Clear' },
      potential: { variant: 'warning' as const, label: 'Potential' },
      conflict: { variant: 'danger' as const, label: 'Conflict' },
    };
    // Fallback to 'clear' if status is undefined or invalid
    const info = variants[status] || variants.clear;
    return <LegalBadge variant={info.variant} size="sm">{info.label}</LegalBadge>;
  };

  const columns: LegalTableColumn<Client>[] = [
    {
      key: 'select',
      label: (
        <input
          type="checkbox"
          checked={selectedClients.size === sortedClients.length && sortedClients.length > 0}
          onChange={handleSelectAll}
          className="rounded"
        />
      ) as any,
      width: '50px',
      render: (_value, client) => (
        <input
          type="checkbox"
          checked={selectedClients.has(client.clientId)}
          onChange={() => handleSelectClient(client.clientId)}
          onClick={(e) => e.stopPropagation()}
          className="rounded"
        />
      ),
    },
    {
      key: 'name',
      label: 'Client Name',
      sortable: true,
      render: (_, client) => (
        <div>
          <p className="font-medium text-[var(--lf-text-primary)]">
            {client.clientType === 'individual' ? `${client.firstName} ${client.lastName || ''}` : client.businessName}
          </p>
          <div className="flex items-center gap-3 mt-1">
            <span className="text-xs text-[var(--lf-text-muted)] flex items-center gap-1">
              <Mail className="w-3 h-3" />
              {client.email}
            </span>
            <span className="text-xs text-[var(--lf-text-muted)] flex items-center gap-1">
              <Phone className="w-3 h-3" />
              {client.phone}
            </span>
          </div>
        </div>
      ),
    },
    {
      key: 'clientType',
      label: 'Type',
      render: (value: ClientType) => (
        <LegalBadge variant={value === 'individual' ? 'default' : 'premium'} size="sm">
          {value === 'individual' ? 'Individual' : 'Business'}
        </LegalBadge>
      ),
    },
    {
      key: 'activeMattersCount',
      label: 'Active Matters',
      sortable: true,
      align: 'center',
      render: value => (
        <div className="flex items-center justify-center gap-1">
          <FileText className="w-4 h-4 text-[var(--lf-primary)]" />
          <span className="text-sm font-semibold text-[var(--lf-primary)]">{value}</span>
        </div>
      ),
    },
    {
      key: 'trustBalance',
      label: 'Trust Balance',
      sortable: true,
      align: 'right',
      render: value => (
        <span className={`text-sm font-mono ${value > 0 ? 'text-[var(--lf-accent)] font-semibold' : 'text-[var(--lf-text-muted)]'}`}>
          {formatCurrency(value)}
        </span>
      ),
    },
    {
      key: 'lastContact',
      label: 'Last Contact',
      sortable: true,
      render: value => <span className="text-sm text-[var(--lf-text-muted)]">{value ? formatDate(value) : 'Never'}</span>,
    },
    {
      key: 'conflictStatus',
      label: 'Conflict',
      render: value => getConflictBadge(value),
    },
    {
      key: 'portalAccess',
      label: 'Portal',
      align: 'center',
      render: value => (
        <LegalBadge variant={value ? 'success' : 'ghost'} size="sm">
          {value ? 'Enabled' : 'Disabled'}
        </LegalBadge>
      ),
    },
  ];

  return (
    <div className="space-y-4 sm:space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[var(--lf-text-primary)]">Clients</h1>
          <p className="text-sm sm:text-base text-[var(--lf-text-secondary)] mt-1">
            {loading
              ? 'Loading...'
              : `${sortedClients.length} ${sortedClients.length === 1 ? 'client' : 'clients'}${
                  clients.length !== sortedClients.length ? ` (${clients.length} total)` : ''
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
            onClick={() => setShowNewClientModal(true)}
            fullWidth
            className="sm:w-auto"
          >
            <span className="hidden sm:inline">New Client</span>
            <span className="sm:hidden">New</span>
          </LegalButton>
        </div>
      </div>

      {/* Bulk Actions Toolbar */}
      {selectedClients.size > 0 && (
        <div className="legal-card p-3 sm:p-4 bg-legal-primary/10 border-legal-primary">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-2 sm:gap-3">
              <span className="text-sm font-medium text-[var(--lf-text-primary)]">
                {selectedClients.size} {selectedClients.size === 1 ? 'client' : 'clients'} selected
              </span>
              <button onClick={() => setSelectedClients(new Set())} className="text-sm text-[var(--lf-primary)] hover:underline">
                Clear selection
              </button>
            </div>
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
      )}

      {/* Search and Filters */}
      <div className="legal-card p-4 sm:p-6">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 sm:gap-4">
          <div className="md:col-span-5">
            <LegalInput
              ref={searchInputRef}
              placeholder="Search clients by name, email, phone... (press / to focus)"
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
                <span className="ml-2 px-1.5 py-0.5 rounded-full bg-legal-primary text-xs text-white">
                  {[
                    typeFilter.length,
                    portalAccessFilter !== 'all' ? 1 : 0,
                    conflictStatusFilter.length,
                    activeMattersMin || activeMattersMax ? 1 : 0,
                    trustBalanceMin || trustBalanceMax ? 1 : 0,
                    lastContactRange.start || lastContactRange.end ? 1 : 0,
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
                  ? 'bg-legal-primary text-white'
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
                  ? 'bg-legal-primary text-white'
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
          <div className="mt-4 sm:mt-6 pt-4 sm:pt-6 border-t border-legal-border space-y-4">
            <h3 className="text-sm font-semibold text-[var(--lf-text-primary)] mb-3">Advanced Filters</h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              {/* Client Type */}
              <div>
                <label className="legal-label">Client Type</label>
                <div className="space-y-2 mt-2">
                  {(['individual', 'business'] as ClientType[]).map(type => (
                    <label key={type} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={typeFilter.includes(type)}
                        onChange={e => {
                          if (e.target.checked) {
                            setTypeFilter([...typeFilter, type]);
                          } else {
                            setTypeFilter(typeFilter.filter(t => t !== type));
                          }
                        }}
                        className="rounded"
                      />
                      <span className="text-[var(--lf-text-primary)] capitalize">{type}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Portal Access */}
              <div>
                <label className="legal-label">Portal Access</label>
                <div className="space-y-2 mt-2">
                  {(['all', 'enabled', 'disabled'] as const).map(access => (
                    <label key={access} className="flex items-center gap-2 text-sm">
                      <input
                        type="radio"
                        name="portalAccess"
                        checked={portalAccessFilter === access}
                        onChange={() => setPortalAccessFilter(access)}
                        className="rounded-full"
                      />
                      <span className="text-[var(--lf-text-primary)] capitalize">{access}</span>
                    </label>
                  ))}
                </div>
              </div>

              {/* Conflict Status */}
              <div>
                <label className="legal-label">Conflict Status</label>
                <div className="space-y-2 mt-2">
                  {(['clear', 'potential', 'conflict'] as ConflictStatus[]).map(status => (
                    <label key={status} className="flex items-center gap-2 text-sm">
                      <input
                        type="checkbox"
                        checked={conflictStatusFilter.includes(status)}
                        onChange={e => {
                          if (e.target.checked) {
                            setConflictStatusFilter([...conflictStatusFilter, status]);
                          } else {
                            setConflictStatusFilter(conflictStatusFilter.filter(s => s !== status));
                          }
                        }}
                        className="rounded"
                      />
                      {getConflictBadge(status)}
                    </label>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 mt-4">
              {/* Active Matters Range */}
              <div>
                <label className="legal-label">
                  <FileText className="w-4 h-4 inline mr-1" />
                  Active Matters Range
                </label>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <LegalInput
                    type="number"
                    placeholder="Min"
                    value={activeMattersMin}
                    onChange={e => setActiveMattersMin(e.target.value)}
                    min="0"
                  />
                  <LegalInput
                    type="number"
                    placeholder="Max"
                    value={activeMattersMax}
                    onChange={e => setActiveMattersMax(e.target.value)}
                    min="0"
                  />
                </div>
              </div>

              {/* Trust Balance Range */}
              <div>
                <label className="legal-label">
                  <DollarSign className="w-4 h-4 inline mr-1" />
                  Trust Balance Range
                </label>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <LegalInput
                    type="number"
                    placeholder="Min"
                    value={trustBalanceMin}
                    onChange={e => setTrustBalanceMin(e.target.value)}
                    min="0"
                    step="100"
                  />
                  <LegalInput
                    type="number"
                    placeholder="Max"
                    value={trustBalanceMax}
                    onChange={e => setTrustBalanceMax(e.target.value)}
                    min="0"
                    step="100"
                  />
                </div>
              </div>

              {/* Last Contact Date Range */}
              <div>
                <label className="legal-label">
                  <Calendar className="w-4 h-4 inline mr-1" />
                  Last Contact Date Range
                </label>
                <div className="grid grid-cols-2 gap-2 mt-2">
                  <div>
                    <label className="text-xs text-[var(--lf-text-muted)]">From</label>
                    <LegalInput
                      type="date"
                      value={lastContactRange.start || ''}
                      onChange={e => setLastContactRange({ ...lastContactRange, start: e.target.value })}
                    />
                  </div>
                  <div>
                    <label className="text-xs text-[var(--lf-text-muted)]">To</label>
                    <LegalInput
                      type="date"
                      value={lastContactRange.end || ''}
                      onChange={e => setLastContactRange({ ...lastContactRange, end: e.target.value })}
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
            {typeFilter.map(type => (
              <span
                key={type}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[var(--lf-surface-elevated)] text-sm text-[var(--lf-text-primary)]"
              >
                Type: {type}
                <button onClick={() => setTypeFilter(typeFilter.filter(t => t !== type))} className="ml-1 hover:text-red-400">
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
            {portalAccessFilter !== 'all' && (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-[var(--lf-surface-elevated)] text-sm text-[var(--lf-text-primary)]">
                Portal: {portalAccessFilter}
                <button onClick={() => setPortalAccessFilter('all')} className="ml-1 hover:text-red-400">
                  <X className="w-3 h-3" />
                </button>
              </span>
            )}
          </div>
        )}
      </div>

      {/* Content - Table or Grid View */}
      {loading ? (
        <div className="legal-card p-6 space-y-4">
          <LegalSkeleton height={60} />
          <LegalSkeleton height={60} />
          <LegalSkeleton height={60} />
        </div>
      ) : error ? (
        <LegalCard padding="md">
          <LegalErrorState
            title="Failed to Load Clients"
            message={error}
            onRetry={fetchClients}
            showRetry={true}
          />
        </LegalCard>
      ) : viewMode === 'table' ? (
        <LegalTable
          columns={columns}
          data={sortedClients}
          sortBy={sortBy}
          sortDirection={sortDirection}
          onSort={handleSort}
          onRowClick={client => navigate(`/legal/clients/${client.clientId}`)}
          emptyMessage="No clients found. Add your first client to get started."
        />
      ) : (
        /* Grid View */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {sortedClients.length === 0 ? (
            <div className="col-span-full">
              <LegalEmptyState
                icon={<Users className="w-16 h-16" strokeWidth={1.5} />}
                title="No Clients Found"
                description="Build your client base by adding your first client. Manage contact information, track matters, and monitor billing all in one place."
                action={
                  <LegalButton
                    variant="premium"
                    leftIcon={<Plus className="w-4 h-4" />}
                    onClick={() => setShowNewClientModal(true)}
                  >
                    Add New Client
                  </LegalButton>
                }
              />
            </div>
          ) : (
            sortedClients.map(client => {
              const isSelected = selectedClients.has(client.clientId);
              const clientName = client.clientType === 'individual' ? `${client.firstName} ${client.lastName || ''}` : client.businessName;
              return (
                <LegalCard
                  key={client.clientId}
                  variant={isSelected ? 'premium' : 'default'}
                  className="cursor-pointer hover:border-legal-primary transition-all"
                  onClick={() => navigate(`/legal/clients/${client.clientId}`)}
                >
                  <div className="p-4">
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-2 flex-1">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => handleSelectClient(client.clientId)}
                          onClick={e => e.stopPropagation()}
                          className="rounded"
                        />
                        <div>
                          <h3 className="text-base font-semibold text-[var(--lf-text-primary)] line-clamp-1">{clientName}</h3>
                        </div>
                      </div>
                      <LegalBadge variant={client.clientType === 'individual' ? 'default' : 'premium'} size="sm">
                        {client.clientType === 'individual' ? 'Individual' : 'Business'}
                      </LegalBadge>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-xs text-[var(--lf-text-muted)]">
                        <Mail className="w-3 h-3" />
                        <span className="line-clamp-1">{client.email}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-[var(--lf-text-muted)]">
                        <Phone className="w-3 h-3" />
                        <span>{client.phone}</span>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-legal-border">
                        <div className="flex items-center gap-1">
                          <FileText className="w-4 h-4 text-[var(--lf-primary)]" />
                          <span className="text-sm font-semibold text-[var(--lf-primary)]">{client.activeMattersCount}</span>
                          <span className="text-xs text-[var(--lf-text-muted)]">matters</span>
                        </div>
                        <span className={`text-sm font-mono ${client.trustBalance > 0 ? 'text-[var(--lf-accent)] font-semibold' : 'text-[var(--lf-text-muted)]'}`}>
                          {formatCurrency(client.trustBalance)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between">
                        {getConflictBadge(client.conflictStatus)}
                        <LegalBadge variant={client.portalAccess ? 'success' : 'ghost'} size="sm">
                          {client.portalAccess ? 'Portal' : 'No Portal'}
                        </LegalBadge>
                      </div>

                      <div className="text-xs text-[var(--lf-text-muted)] pt-2">
                        Last contact: {client.lastContact ? formatDate(client.lastContact) : 'Never'}
                      </div>
                    </div>
                  </div>
                </LegalCard>
              );
            })
          )}
        </div>
      )}

      {/* Bulk Actions Modal */}
      <LegalModal isOpen={showBulkActions} onClose={() => setShowBulkActions(false)} title="Bulk Actions" size="md">
        <div className="space-y-4">
          <p className="text-sm text-[var(--lf-text-secondary)]">
            Apply action to {selectedClients.size} selected {selectedClients.size === 1 ? 'client' : 'clients'}
          </p>

          <div>
            <label className="legal-label">Enable/Disable Portal Access</label>
            <div className="space-y-2 mt-2">
              <button
                onClick={() => {
                  console.log('Enable portal for:', Array.from(selectedClients));
                  setShowBulkActions(false);
                  setSelectedClients(new Set());
                }}
                className="w-full flex items-center gap-3 p-3 rounded-lg bg-[var(--lf-surface-elevated)] hover:bg-legal-surface-light transition-colors"
              >
                <Check className="w-4 h-4 text-green-400" />
                <span className="text-[var(--lf-text-primary)]">Enable Portal Access</span>
              </button>
              <button
                onClick={() => {
                  console.log('Disable portal for:', Array.from(selectedClients));
                  setShowBulkActions(false);
                  setSelectedClients(new Set());
                }}
                className="w-full flex items-center gap-3 p-3 rounded-lg bg-[var(--lf-surface-elevated)] hover:bg-legal-surface-light transition-colors"
              >
                <X className="w-4 h-4 text-red-400" />
                <span className="text-[var(--lf-text-primary)]">Disable Portal Access</span>
              </button>
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4">
            <LegalButton variant="ghost" onClick={() => setShowBulkActions(false)}>
              Cancel
            </LegalButton>
          </div>
        </div>
      </LegalModal>

      {/* New Client Modal */}
      <LegalModal
        isOpen={showNewClientModal}
        onClose={() => setShowNewClientModal(false)}
        title="Create New Client"
        size="lg"
      >
        <NewClientForm
          onSuccess={(clientId) => {
            setShowNewClientModal(false);
            fetchClients();
            navigate(`/legal/clients/${clientId}`);
          }}
          onCancel={() => setShowNewClientModal(false)}
        />
      </LegalModal>
    </div>
  );
};