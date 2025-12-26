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
      return <ArrowUpDown className="w-3.5 h-3.5 opacity-30" aria-hidden="true" />;
    }

    return sortDirection === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5" aria-hidden="true" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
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
      <div className="legal-card p-8 text-center" role="status" aria-live="polite">
        <div className="legal-skeleton h-64 w-full" />
        <span className="sr-only">Loading table data...</span>
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="legal-card p-8 text-center" role="status">
        <p className="text-legal-text-secondary">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className={cn('legal-card p-0 overflow-hidden', className)}>
      <div className="overflow-x-auto">
        <table className="legal-table w-full" aria-label={ariaLabel || 'Data table'}>
          {caption && <caption className="sr-only">{caption}</caption>}
          <thead>
            <tr>
              {columns.map(column => (
                <th
                  key={column.key}
                  scope="col"
                  style={{ width: column.width }}
                  className={cn(
                    'px-6 py-4 text-left text-xs font-semibold text-legal-primary uppercase tracking-wider',
                    column.sortable && 'cursor-pointer hover:bg-legal-primary/5',
                    column.align === 'center' && 'text-center',
                    column.align === 'right' && 'text-right'
                  )}
                >
                  {column.sortable ? (
                    <button
                      onClick={() => handleSort(column.key)}
                      className="w-full flex items-center gap-2 focus:outline-none focus:ring-2 focus:ring-legal-primary/50 rounded px-2 py-1 -mx-2 -my-1"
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
                  'border-t border-legal-primary/10 transition-colors',
                  onRowClick && 'cursor-pointer hover:bg-legal-primary/5 focus-within:bg-legal-primary/5'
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
                      'px-6 py-4 text-sm text-legal-text-secondary',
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
