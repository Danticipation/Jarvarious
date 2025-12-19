/**
 * LegalBot.ai - Table Component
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
}: LegalTableProps<T>) {
  const handleSort = (key: string) => {
    if (!onSort) return;

    const newDirection =
      sortBy === key && sortDirection === 'asc' ? 'desc' : 'asc';
    onSort(key, newDirection);
  };

  const getSortIcon = (columnKey: string) => {
    if (sortBy !== columnKey) {
      return <ArrowUpDown className="w-3.5 h-3.5 opacity-30" />;
    }

    return sortDirection === 'asc' ? (
      <ArrowUp className="w-3.5 h-3.5" />
    ) : (
      <ArrowDown className="w-3.5 h-3.5" />
    );
  };

  if (loading) {
    return (
      <div className="legal-card p-8 text-center">
        <div className="legal-skeleton h-64 w-full" />
      </div>
    );
  }

  if (data.length === 0) {
    return (
      <div className="legal-card p-8 text-center">
        <p className="text-legal-text-secondary">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className={cn('legal-card p-0 overflow-hidden', className)}>
      <div className="overflow-x-auto">
        <table className="legal-table w-full">
          <thead>
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  style={{ width: column.width }}
                  className={cn(
                    'px-6 py-4 text-left text-xs font-semibold text-legal-primary uppercase tracking-wider',
                    column.sortable && 'cursor-pointer hover:bg-legal-primary/5',
                    column.align === 'center' && 'text-center',
                    column.align === 'right' && 'text-right'
                  )}
                  onClick={() => column.sortable && handleSort(column.key)}
                >
                  <div
                    className={cn(
                      'flex items-center gap-2',
                      column.align === 'center' && 'justify-center',
                      column.align === 'right' && 'justify-end'
                    )}
                  >
                    <span>{column.label}</span>
                    {column.sortable && getSortIcon(column.key)}
                  </div>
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
                  onRowClick && 'cursor-pointer hover:bg-legal-primary/5'
                )}
                onClick={() => onRowClick?.(row, rowIndex)}
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={cn(
                      'px-6 py-4 text-sm text-legal-text-secondary',
                      column.align === 'center' && 'text-center',
                      column.align === 'right' && 'text-right'
                    )}
                  >
                    {column.render
                      ? column.render(row[column.key], row, rowIndex)
                      : row[column.key]}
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
