/**
 * LegalFlo - Table Component
 * Sortable, filterable data table
 */

import React from 'react';
import { ArrowUp, ArrowDown, ArrowUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';

// ============================================================================
// TYPES
// ============================================================================

export interface LegalTableColumn<T> {
  key: string;
  label: string;
  sortable?: boolean;
  render?: (value: any, row: T, index: number) => React.ReactNode;
  width?: string;
  align?: 'left' | 'center' | 'right';
}

export interface LegalTableProps<T> {
  columns: LegalTableColumn<T>[];
  data: T[];
  onRowClick?: (row: T, index: number) => void;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
  onSort?: (key: string, direction: 'asc' | 'desc') => void;
  loading?: boolean;
  emptyMessage?: string;
  className?: string;
  /**
   * Accessible label for the table
   */
  ariaLabel?: string;
  /**
   * Optional caption for the table
   */
  caption?: string;
}

// ============================================================================
// COMPONENT
// ============================================================================

export function LegalTable<T extends Record<string, any>>({
  columns,
  data,
  onRowClick,
  sortBy,
  sortDirection,
  onSort,
  loading,
  emptyMessage = 'No data available',
  className,
  ariaLabel,
  caption,
}: LegalTableProps<T>) {
  const handleSort = (key: string) => {
    if (!onSort) return;

    const newDirection = sortBy === key && sortDirection === 'asc' ? 'desc' : 'asc';
    onSort(key, newDirection);
  };

  const handleKeyDown = (e: React.KeyboardEvent, row: T, index: number) => {
    if (onRowClick && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault();
      onRowClick(row, index);
    }
  };

  const getSortIcon = (columnKey: string) => {
    if (sortBy !== columnKey) {
      return <ArrowUpDown className="w-4 h-4 opacity-40" aria-hidden="true" />;
    }

    return sortDirection === 'asc' ? (
      <ArrowUp className="w-4 h-4 text-[var(--lf-primary)]" aria-hidden="true" />
    ) : (
      <ArrowDown className="w-4 h-4 text-[var(--lf-primary)]" aria-hidden="true" />
    );
  };

  const getSortAriaLabel = (columnLabel: string, columnKey: string) => {
    if (sortBy !== columnKey) {
      return `Sort by ${columnLabel}`;
    }
    return `${columnLabel}, sorted ${sortDirection === 'asc' ? 'ascending' : 'descending'}. Click to sort ${
      sortDirection === 'asc' ? 'descending' : 'ascending'
    }`;
  };

  if (loading) {
    return (
      <div
        className="bg-[var(--lf-bg-surface)] border border-[var(--lf-border)] rounded-lg shadow-[var(--lf-shadow-sm)] p-8 text-center"
        role="status"
        aria-live="polite"
      >
        <div className="animate-pulse space-y-4">
          <div className="h-4 bg-[var(--lf-primary)]/20 rounded w-3/4 mx-auto"></div>
          <div className="h-4 bg-[var(--lf-primary)]/20 rounded w-1/2 mx-auto"></div>
          <div className="h-4 bg-[var(--lf-primary)]/20 rounded w-5/6 mx-auto"></div>
        </div>
        <span className="sr-only">Loading table data...</span>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div
        className="bg-[var(--lf-bg-surface)] border border-[var(--lf-border)] rounded-lg shadow-[var(--lf-shadow-sm)] p-8 text-center"
        role="status"
      >
        <p className="text-[var(--lf-text-muted)] text-sm">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className={cn('bg-[var(--lf-bg-surface)] border border-[var(--lf-border)] rounded-lg shadow-[var(--lf-shadow-sm)] overflow-hidden', className)}>
      <div className="overflow-x-auto">
        <table className="w-full" aria-label={ariaLabel || 'Data table'}>
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead>
            <tr className="bg-[var(--lf-bg-surface)] border-b-2 border-[var(--lf-border)]">
              {columns.map(column => (
                <th
                  key={column.key}
                  scope="col"
                  style={{ width: column.width }}
                  className={cn(
                    'px-6 py-5 text-left text-xs font-bold text-[var(--lf-text-primary)] uppercase tracking-wider',
                    column.sortable && 'cursor-pointer hover:bg-[var(--lf-bg-hover)] transition-colors duration-200',
                    column.align === 'center' && 'text-center',
                    column.align === 'right' && 'text-right'
                  )}
                >
                  {column.sortable ? (
                    <button
                      onClick={() => handleSort(column.key)}
                      className="w-full flex items-center gap-2 focus:outline-none focus:ring-2 focus:ring-[var(--lf-accent)] rounded-lg px-2 py-1 -mx-2 -my-1 transition-all"
                      aria-label={getSortAriaLabel(column.label, column.key)}
                      aria-sort={
                        sortBy === column.key ? (sortDirection === 'asc' ? 'ascending' : 'descending') : 'none'
                      }
                    >
                      <span className={cn(column.align === 'center' && 'mx-auto', column.align === 'right' && 'ml-auto')}>
                        {column.label}
                      </span>
                      {getSortIcon(column.key)}
                    </button>
                  ) : (
                    <div
                      className={cn(
                        'flex items-center gap-2',
                        column.align === 'center' && 'justify-center',
                        column.align === 'right' && 'justify-end'
                      )}
                    >
                      <span>{column.label}</span>
                    </div>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {data.map((row, rowIndex) => (
              <tr
                key={rowIndex}
                className={cn(
                  'border-t border-[var(--lf-border)] transition-all duration-200',
                  onRowClick && 'cursor-pointer hover:bg-[var(--lf-bg-hover)] focus-within:bg-[var(--lf-bg-hover)]',
                  rowIndex % 2 === 1 && 'bg-[var(--lf-bg-base)]'
                )}
                onClick={() => onRowClick?.(row, rowIndex)}
                onKeyDown={e => handleKeyDown(e, row, rowIndex)}
                tabIndex={onRowClick ? 0 : undefined}
                role={onRowClick ? 'button' : undefined}
                aria-label={onRowClick ? `View details for row ${rowIndex + 1}` : undefined}
              >
                {columns.map(column => (
                  <td
                    key={column.key}
                    className={cn(
                      'px-6 py-5 text-sm text-[var(--lf-text-primary)]',
                      column.align === 'center' && 'text-center',
                      column.align === 'right' && 'text-right'
                    )}
                  >
                    {column.render ? column.render(row[column.key], row, rowIndex) : row[column.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

LegalTable.displayName = 'LegalTable';
