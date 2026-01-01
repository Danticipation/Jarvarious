/**
 * LegalFlo - Audit Log Component
 * Activity timeline with filtering and search
 */

import React, { useState, useMemo } from 'react';
import {
  Activity,
  User,
  FileText,
  Scale,
  DollarSign,
  Calendar,
  Settings,
  Trash2,
  Edit,
  Plus,
  Eye,
  Download,
  Send,
  CheckCircle,
  XCircle,
  AlertCircle,
  Filter,
  Search,
  ChevronDown,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { LegalInput } from './LegalInput';
import { LegalSelect } from './LegalSelect';
import { LegalBadge } from './LegalBadge';

// ============================================================================
// TYPES
// ============================================================================

export type AuditActionType =
  | 'create'
  | 'update'
  | 'delete'
  | 'view'
  | 'download'
  | 'send'
  | 'approve'
  | 'reject'
  | 'login'
  | 'logout'
  | 'settings_change';

export type AuditEntityType =
  | 'matter'
  | 'client'
  | 'document'
  | 'invoice'
  | 'time-entry'
  | 'event'
  | 'user'
  | 'settings'
  | 'system';

export type AuditSeverity = 'info' | 'warning' | 'error' | 'success';

export interface AuditLogEntry {
  id: string;
  timestamp: Date;
  userId: string;
  userName: string;
  userRole?: string;
  action: AuditActionType;
  entityType: AuditEntityType;
  entityId?: string;
  entityName?: string;
  description: string;
  severity: AuditSeverity;
  metadata?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
}

export interface LegalAuditLogProps {
  /**
   * Audit log entries
   */
  entries: AuditLogEntry[];

  /**
   * Show filter controls
   * @default true
   */
  showFilters?: boolean;

  /**
   * Show search
   * @default true
   */
  showSearch?: boolean;

  /**
   * Show pagination
   * @default true
   */
  showPagination?: boolean;

  /**
   * Entries per page
   * @default 20
   */
  pageSize?: number;

  /**
   * Custom className
   */
  className?: string;

  /**
   * Callback when entry is clicked
   */
  onEntryClick?: (entry: AuditLogEntry) => void;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const ACTION_CONFIG: Record<AuditActionType, { icon: React.ReactNode; label: string }> = {
  create: { icon: <Plus className="w-4 h-4" />, label: 'Created' },
  update: { icon: <Edit className="w-4 h-4" />, label: 'Updated' },
  delete: { icon: <Trash2 className="w-4 h-4" />, label: 'Deleted' },
  view: { icon: <Eye className="w-4 h-4" />, label: 'Viewed' },
  download: { icon: <Download className="w-4 h-4" />, label: 'Downloaded' },
  send: { icon: <Send className="w-4 h-4" />, label: 'Sent' },
  approve: { icon: <CheckCircle className="w-4 h-4" />, label: 'Approved' },
  reject: { icon: <XCircle className="w-4 h-4" />, label: 'Rejected' },
  login: { icon: <User className="w-4 h-4" />, label: 'Logged In' },
  logout: { icon: <User className="w-4 h-4" />, label: 'Logged Out' },
  settings_change: { icon: <Settings className="w-4 h-4" />, label: 'Settings Changed' },
};

const ENTITY_CONFIG: Record<AuditEntityType, { icon: React.ReactNode; label: string }> = {
  matter: { icon: <Scale className="w-4 h-4" />, label: 'Matter' },
  client: { icon: <User className="w-4 h-4" />, label: 'Client' },
  document: { icon: <FileText className="w-4 h-4" />, label: 'Document' },
  invoice: { icon: <DollarSign className="w-4 h-4" />, label: 'Invoice' },
  'time-entry': { icon: <Activity className="w-4 h-4" />, label: 'Time Entry' },
  event: { icon: <Calendar className="w-4 h-4" />, label: 'Event' },
  user: { icon: <User className="w-4 h-4" />, label: 'User' },
  settings: { icon: <Settings className="w-4 h-4" />, label: 'Settings' },
  system: { icon: <Activity className="w-4 h-4" />, label: 'System' },
};

const SEVERITY_CONFIG: Record<AuditSeverity, { variant: 'info' | 'warning' | 'danger' | 'success'; icon: React.ReactNode }> = {
  info: { variant: 'info', icon: <AlertCircle className="w-4 h-4" /> },
  warning: { variant: 'warning', icon: <AlertCircle className="w-4 h-4" /> },
  error: { variant: 'danger', icon: <XCircle className="w-4 h-4" /> },
  success: { variant: 'success', icon: <CheckCircle className="w-4 h-4" /> },
};

// ============================================================================
// DEMO DATA
// ============================================================================

export const DEMO_AUDIT_ENTRIES: AuditLogEntry[] = [
  {
    id: '1',
    timestamp: new Date(Date.now() - 1000 * 60 * 5), // 5 min ago
    userId: 'user1',
    userName: 'John Doe',
    userRole: 'Attorney',
    action: 'create',
    entityType: 'matter',
    entityId: 'matter-123',
    entityName: 'Smith v. Johnson',
    description: 'Created new matter "Smith v. Johnson"',
    severity: 'success',
  },
  {
    id: '2',
    timestamp: new Date(Date.now() - 1000 * 60 * 15), // 15 min ago
    userId: 'user2',
    userName: 'Jane Smith',
    userRole: 'Paralegal',
    action: 'update',
    entityType: 'document',
    entityId: 'doc-456',
    entityName: 'Motion for Summary Judgment',
    description: 'Updated document "Motion for Summary Judgment"',
    severity: 'info',
  },
  {
    id: '3',
    timestamp: new Date(Date.now() - 1000 * 60 * 30), // 30 min ago
    userId: 'user1',
    userName: 'John Doe',
    userRole: 'Attorney',
    action: 'send',
    entityType: 'invoice',
    entityId: 'inv-789',
    entityName: 'Invoice #2024-001',
    description: 'Sent invoice #2024-001 to client',
    severity: 'success',
  },
  {
    id: '4',
    timestamp: new Date(Date.now() - 1000 * 60 * 60), // 1 hour ago
    userId: 'user3',
    userName: 'Bob Wilson',
    userRole: 'Partner',
    action: 'approve',
    entityType: 'time-entry',
    entityId: 'time-111',
    entityName: 'Time Entry - Research',
    description: 'Approved time entry for billing',
    severity: 'success',
  },
  {
    id: '5',
    timestamp: new Date(Date.now() - 1000 * 60 * 120), // 2 hours ago
    userId: 'user2',
    userName: 'Jane Smith',
    userRole: 'Paralegal',
    action: 'delete',
    entityType: 'document',
    entityId: 'doc-222',
    entityName: 'Draft Agreement',
    description: 'Deleted draft document',
    severity: 'warning',
  },
];

// ============================================================================
// COMPONENT
// ============================================================================

export const LegalAuditLog: React.FC<LegalAuditLogProps> = ({
  entries,
  showFilters = true,
  showSearch = true,
  showPagination = true,
  pageSize = 20,
  className,
  onEntryClick,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [actionFilter, setActionFilter] = useState<AuditActionType | 'all'>('all');
  const [entityFilter, setEntityFilter] = useState<AuditEntityType | 'all'>('all');
  const [severityFilter, setSeverityFilter] = useState<AuditSeverity | 'all'>('all');
  const [currentPage, setCurrentPage] = useState(1);
  const [showFiltersPanel, setShowFiltersPanel] = useState(false);

  // ============================================================================
  // FILTERED ENTRIES
  // ============================================================================

  const filteredEntries = useMemo(() => {
    let result = [...entries];

    // Search filter
    if (searchQuery) {
      const query = searchQuery.toLowerCase();
      result = result.filter(
        (entry) =>
          entry.description.toLowerCase().includes(query) ||
          entry.userName.toLowerCase().includes(query) ||
          entry.entityName?.toLowerCase().includes(query)
      );
    }

    // Action filter
    if (actionFilter !== 'all') {
      result = result.filter((entry) => entry.action === actionFilter);
    }

    // Entity filter
    if (entityFilter !== 'all') {
      result = result.filter((entry) => entry.entityType === entityFilter);
    }

    // Severity filter
    if (severityFilter !== 'all') {
      result = result.filter((entry) => entry.severity === severityFilter);
    }

    // Sort by timestamp (most recent first)
    result.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());

    return result;
  }, [entries, searchQuery, actionFilter, entityFilter, severityFilter]);

  // ============================================================================
  // PAGINATION
  // ============================================================================

  const totalPages = Math.ceil(filteredEntries.length / pageSize);
  const paginatedEntries = useMemo(() => {
    const startIndex = (currentPage - 1) * pageSize;
    return filteredEntries.slice(startIndex, startIndex + pageSize);
  }, [filteredEntries, currentPage, pageSize]);

  // ============================================================================
  // RESET FILTERS
  // ============================================================================

  const resetFilters = () => {
    setSearchQuery('');
    setActionFilter('all');
    setEntityFilter('all');
    setSeverityFilter('all');
    setCurrentPage(1);
  };

  const hasActiveFilters = searchQuery || actionFilter !== 'all' || entityFilter !== 'all' || severityFilter !== 'all';

  // ============================================================================
  // RENDER
  // ============================================================================

  return (
    <div className={cn('legal-audit-log', className)}>
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-2xl font-bold text-[var(--lf-text-primary)]">Audit Log</h2>
          <p className="text-sm text-[var(--lf-text-secondary)] mt-1">
            {filteredEntries.length} {filteredEntries.length === 1 ? 'entry' : 'entries'}
            {hasActiveFilters && ' (filtered)'}
          </p>
        </div>

        {showFilters && (
          <button
            onClick={() => setShowFiltersPanel(!showFiltersPanel)}
            className="flex items-center gap-2 px-4 py-2 bg-[var(--lf-bg-surface)] border border-[var(--lf-border)] rounded-lg hover:bg-[var(--lf-bg-hover)] transition-colors"
          >
            <Filter className="w-4 h-4" />
            <span className="text-sm font-medium">Filters</span>
            {hasActiveFilters && (
              <span className="w-2 h-2 bg-[var(--lf-primary)] rounded-full" />
            )}
            <ChevronDown
              className={cn(
                'w-4 h-4 transition-transform',
                showFiltersPanel && 'rotate-180'
              )}
            />
          </button>
        )}
      </div>

      {/* Filters Panel */}
      {showFilters && showFiltersPanel && (
        <div className="bg-[var(--lf-bg-surface)] border border-[var(--lf-border)] rounded-lg p-4 mb-6 space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Search */}
            {showSearch && (
              <div>
                <label className="block text-sm font-medium text-[var(--lf-text-primary)] mb-2">
                  Search
                </label>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--lf-text-muted)]" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search..."
                    className="w-full pl-9 pr-3 py-2 bg-[var(--lf-surface-input)] border border-[var(--lf-border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--lf-accent)]"
                  />
                </div>
              </div>
            )}

            {/* Action Filter */}
            <div>
              <label className="block text-sm font-medium text-[var(--lf-text-primary)] mb-2">
                Action
              </label>
              <select
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value as AuditActionType | 'all')}
                className="w-full px-3 py-2 bg-[var(--lf-surface-input)] border border-[var(--lf-border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--lf-accent)]"
              >
                <option value="all">All Actions</option>
                {Object.entries(ACTION_CONFIG).map(([action, config]) => (
                  <option key={action} value={action}>
                    {config.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Entity Filter */}
            <div>
              <label className="block text-sm font-medium text-[var(--lf-text-primary)] mb-2">
                Entity Type
              </label>
              <select
                value={entityFilter}
                onChange={(e) => setEntityFilter(e.target.value as AuditEntityType | 'all')}
                className="w-full px-3 py-2 bg-[var(--lf-surface-input)] border border-[var(--lf-border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--lf-accent)]"
              >
                <option value="all">All Types</option>
                {Object.entries(ENTITY_CONFIG).map(([entity, config]) => (
                  <option key={entity} value={entity}>
                    {config.label}
                  </option>
                ))}
              </select>
            </div>

            {/* Severity Filter */}
            <div>
              <label className="block text-sm font-medium text-[var(--lf-text-primary)] mb-2">
                Severity
              </label>
              <select
                value={severityFilter}
                onChange={(e) => setSeverityFilter(e.target.value as AuditSeverity | 'all')}
                className="w-full px-3 py-2 bg-[var(--lf-surface-input)] border border-[var(--lf-border)] rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-[var(--lf-accent)]"
              >
                <option value="all">All Severities</option>
                <option value="info">Info</option>
                <option value="success">Success</option>
                <option value="warning">Warning</option>
                <option value="error">Error</option>
              </select>
            </div>
          </div>

          {/* Reset Button */}
          {hasActiveFilters && (
            <div className="flex justify-end pt-2 border-t border-[var(--lf-border)]">
              <button
                onClick={resetFilters}
                className="text-sm text-[var(--lf-primary)] hover:text-[var(--lf-primary-hover)] font-medium"
              >
                Reset Filters
              </button>
            </div>
          )}
        </div>
      )}

      {/* Timeline */}
      <div className="space-y-0.5">
        {paginatedEntries.length > 0 ? (
          paginatedEntries.map((entry, index) => (
            <AuditLogEntryRow
              key={entry.id}
              entry={entry}
              isFirst={index === 0}
              isLast={index === paginatedEntries.length - 1}
              onClick={() => onEntryClick?.(entry)}
            />
          ))
        ) : (
          <div className="text-center py-12 text-[var(--lf-text-muted)]">
            <Activity className="w-12 h-12 mx-auto mb-3 opacity-50" />
            <p>No audit entries found</p>
            {hasActiveFilters && (
              <button
                onClick={resetFilters}
                className="mt-2 text-sm text-[var(--lf-primary)] hover:text-[var(--lf-primary-hover)] font-medium"
              >
                Clear filters
              </button>
            )}
          </div>
        )}
      </div>

      {/* Pagination */}
      {showPagination && totalPages > 1 && (
        <div className="flex items-center justify-between mt-6 pt-6 border-t border-[var(--lf-border)]">
          <p className="text-sm text-[var(--lf-text-secondary)]">
            Showing {(currentPage - 1) * pageSize + 1} to{' '}
            {Math.min(currentPage * pageSize, filteredEntries.length)} of{' '}
            {filteredEntries.length}
          </p>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={currentPage === 1}
              className="px-3 py-1.5 text-sm font-medium border border-[var(--lf-border)] rounded-lg hover:bg-[var(--lf-bg-hover)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Previous
            </button>

            <span className="text-sm text-[var(--lf-text-secondary)]">
              Page {currentPage} of {totalPages}
            </span>

            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={currentPage === totalPages}
              className="px-3 py-1.5 text-sm font-medium border border-[var(--lf-border)] rounded-lg hover:bg-[var(--lf-bg-hover)] disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// AUDIT LOG ENTRY ROW
// ============================================================================

interface AuditLogEntryRowProps {
  entry: AuditLogEntry;
  isFirst: boolean;
  isLast: boolean;
  onClick?: () => void;
}

const AuditLogEntryRow: React.FC<AuditLogEntryRowProps> = ({ entry, isFirst, isLast, onClick }) => {
  const actionConfig = ACTION_CONFIG[entry.action];
  const entityConfig = ENTITY_CONFIG[entry.entityType];
  const severityConfig = SEVERITY_CONFIG[entry.severity];

  const formatTimestamp = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins} min ago`;
    if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
    if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;

    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: date.getFullYear() !== now.getFullYear() ? 'numeric' : undefined,
    });
  };

  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full flex items-start gap-4 p-4 bg-[var(--lf-bg-surface)] hover:bg-[var(--lf-bg-hover)] transition-colors text-left',
        !isFirst && 'border-t border-[var(--lf-border)]',
        isFirst && 'rounded-t-lg',
        isLast && 'rounded-b-lg',
        onClick && 'cursor-pointer'
      )}
    >
      {/* Icon */}
      <div className="flex-shrink-0 w-10 h-10 rounded-full bg-[var(--lf-primary)]/10 flex items-center justify-center text-[var(--lf-primary)]">
        {actionConfig.icon}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1 min-w-0">
            {/* Description */}
            <p className="text-sm font-medium text-[var(--lf-text-primary)]">
              {entry.description}
            </p>

            {/* Meta */}
            <div className="flex items-center gap-3 mt-1.5 text-xs text-[var(--lf-text-secondary)]">
              <span className="flex items-center gap-1">
                <User className="w-3 h-3" />
                {entry.userName}
                {entry.userRole && (
                  <span className="text-[var(--lf-text-muted)]">({entry.userRole})</span>
                )}
              </span>

              <span className="flex items-center gap-1">
                {entityConfig.icon}
                {entityConfig.label}
              </span>

              <span>{formatTimestamp(entry.timestamp)}</span>
            </div>
          </div>

          {/* Severity Badge */}
          <LegalBadge variant={severityConfig.variant} size="sm">
            {entry.severity}
          </LegalBadge>
        </div>
      </div>
    </button>
  );
};

LegalAuditLog.displayName = 'LegalAuditLog';
