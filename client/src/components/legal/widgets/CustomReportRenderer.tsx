/**
 * LegalFlo - Custom Report Renderer
 * Renders custom reports based on ReportConfig with data filtering and visualization
 */

import React from 'react';
import { LegalCard } from '@/components/legal/ui/LegalCard';
import { LegalChart } from '@/components/legal/widgets/LegalChart';
import { LegalTable, LegalTableColumn } from '@/components/legal/ui/LegalTable';
import { LegalBadge } from '@/components/legal/ui/LegalBadge';
import { formatCurrency, formatHours, formatDate } from '@/lib/legalTheme';
import type { ReportConfig, ReportFilter } from './ReportBuilderModal';
import { FileText, BarChart3 } from 'lucide-react';

// ============================================================================
// TYPES
// ============================================================================

export interface CustomReportRendererProps {
  config: ReportConfig;
  data: any[];
  onClose?: () => void;
}

// ============================================================================
// DATA FILTERING
// ============================================================================

const applyFilters = (data: any[], filters: ReportFilter[]): any[] => {
  if (filters.length === 0) return data;

  return data.filter((item) => {
    return filters.every((filter) => {
      const value = item[filter.field];
      const filterValue = filter.value;

      switch (filter.operator) {
        case 'equals':
          return String(value).toLowerCase() === String(filterValue).toLowerCase();

        case 'contains':
          return String(value).toLowerCase().includes(String(filterValue).toLowerCase());

        case 'greaterThan':
          return Number(value) > Number(filterValue);

        case 'lessThan':
          return Number(value) < Number(filterValue);

        default:
          return true;
      }
    });
  });
};

// ============================================================================
// FIELD FORMATTING
// ============================================================================

const formatFieldValue = (value: any, fieldKey: string): string => {
  if (value === null || value === undefined) return '-';

  // Currency fields
  if (fieldKey.includes('amount') || fieldKey.includes('total') || fieldKey.includes('balance') ||
      fieldKey.includes('revenue') || fieldKey.includes('rate') || fieldKey.includes('billed')) {
    return formatCurrency(Number(value));
  }

  // Hour fields
  if (fieldKey.includes('hours') || fieldKey.includes('Hours')) {
    return formatHours(Number(value));
  }

  // Date fields
  if (fieldKey.includes('date') || fieldKey.includes('Date') || fieldKey.includes('Activity')) {
    return formatDate(value);
  }

  // Boolean fields
  if (typeof value === 'boolean') {
    return value ? 'Yes' : 'No';
  }

  // Percentage fields
  if (fieldKey.includes('rate') && typeof value === 'number' && value <= 100) {
    return `${value}%`;
  }

  return String(value);
};

// ============================================================================
// CHART DATA PREPARATION
// ============================================================================

const prepareChartData = (data: any[], config: ReportConfig) => {
  // For pie/donut charts, we need name and value
  if (config.chartType === 'pie' || config.chartType === 'donut') {
    // Use first field as name, second as value (or count)
    const nameField = config.selectedFields[0];
    const valueField = config.selectedFields[1] || nameField;

    if (valueField === nameField) {
      // Count occurrences
      const counts: Record<string, number> = {};
      data.forEach(item => {
        const key = String(item[nameField]);
        counts[key] = (counts[key] || 0) + 1;
      });

      return Object.entries(counts).map(([name, value]) => ({ name, value }));
    } else {
      // Use actual values
      return data.map(item => ({
        name: String(item[nameField]),
        value: Number(item[valueField]) || 0,
      }));
    }
  }

  // For bar/line charts
  if (config.chartType === 'bar' || config.chartType === 'line') {
    const nameField = config.selectedFields[0];
    const dataFields = config.selectedFields.slice(1);

    return data.map(item => {
      const point: any = { name: String(item[nameField]) };
      dataFields.forEach(field => {
        point[field] = Number(item[field]) || 0;
      });
      return point;
    });
  }

  return data;
};

// ============================================================================
// COMPONENT
// ============================================================================

export const CustomReportRenderer: React.FC<CustomReportRendererProps> = ({
  config,
  data,
  onClose,
}) => {
  // Apply filters
  const filteredData = applyFilters(data, config.filters);

  // Prepare chart data
  const chartData = prepareChartData(filteredData, config);

  // Create table columns from selected fields
  const tableColumns: LegalTableColumn<any>[] = config.selectedFields.map((fieldKey) => ({
    key: fieldKey,
    label: fieldKey.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase()),
    render: (value: any) => formatFieldValue(value, fieldKey),
  }));

  return (
    <div className="space-y-4">
      {/* Report Header */}
      <LegalCard padding="md">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <FileText className="w-6 h-6 text-[var(--legal-primary)]" />
              <h2 className="text-2xl font-display font-bold text-[var(--legal-text-primary)]">
                {config.name}
              </h2>
            </div>

            <div className="flex flex-wrap gap-4 text-sm text-[var(--legal-text-secondary)]">
              <div className="flex items-center gap-2">
                <span className="font-medium">Data Source:</span>
                <LegalBadge variant="info" className="capitalize">
                  {config.dataSource}
                </LegalBadge>
              </div>

              <div className="flex items-center gap-2">
                <span className="font-medium">Fields:</span>
                <LegalBadge variant="default">
                  {config.selectedFields.length} selected
                </LegalBadge>
              </div>

              {config.filters.length > 0 && (
                <div className="flex items-center gap-2">
                  <span className="font-medium">Filters:</span>
                  <LegalBadge variant="warning">
                    {config.filters.length} active
                  </LegalBadge>
                </div>
              )}

              <div className="flex items-center gap-2">
                <span className="font-medium">Records:</span>
                <LegalBadge variant="success">
                  {filteredData.length} {data.length !== filteredData.length && `(${data.length} total)`}
                </LegalBadge>
              </div>
            </div>
          </div>

          {onClose && (
            <button
              onClick={onClose}
              className="text-sm text-[var(--legal-text-muted)] hover:text-[var(--legal-text-primary)] transition-colors"
            >
              Close Report
            </button>
          )}
        </div>

        {/* Active Filters Display */}
        {config.filters.length > 0 && (
          <div className="mt-4 pt-4 border-t border-[var(--legal-border)]">
            <div className="text-sm font-medium text-[var(--legal-text-secondary)] mb-2">
              Active Filters:
            </div>
            <div className="flex flex-wrap gap-2">
              {config.filters.map((filter, idx) => (
                <div
                  key={idx}
                  className="px-3 py-1 bg-[var(--legal-surface-elevated)] border border-[var(--legal-border)] rounded-lg text-xs"
                >
                  <span className="font-medium text-[var(--legal-text-primary)]">
                    {filter.field}
                  </span>
                  <span className="text-[var(--legal-text-muted)] mx-1">
                    {filter.operator}
                  </span>
                  <span className="text-[var(--legal-accent)]">
                    {filter.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </LegalCard>

      {/* Report Visualization */}
      <LegalCard padding="md">
        <div className="flex items-center gap-2 mb-4">
          <BarChart3 className="w-5 h-5 text-[var(--legal-primary)]" />
          <h3 className="text-lg font-semibold text-[var(--legal-text-primary)]">
            {config.chartType === 'table' ? 'Data Table' : 'Visualization'}
          </h3>
        </div>

        {filteredData.length === 0 ? (
          <div className="text-center py-12">
            <p className="text-[var(--legal-text-muted)]">
              No data matches the selected filters
            </p>
          </div>
        ) : (
          <>
            {config.chartType === 'table' ? (
              <LegalTable
                columns={tableColumns}
                data={filteredData}
                sortBy={config.selectedFields[0]}
                sortDirection="asc"
              />
            ) : (
              <LegalChart
                type={config.chartType}
                data={chartData}
                dataKeys={config.chartType === 'pie' || config.chartType === 'donut'
                  ? ['value']
                  : config.selectedFields.slice(1)
                }
                height={400}
                showLegend={true}
                showGrid={config.chartType !== 'pie' && config.chartType !== 'donut'}
              />
            )}
          </>
        )}
      </LegalCard>

      {/* Summary Statistics */}
      {config.chartType === 'table' && filteredData.length > 0 && (
        <LegalCard padding="md" className="bg-[var(--legal-surface-elevated)]">
          <h3 className="text-sm font-semibold text-[var(--legal-text-primary)] mb-3">
            Summary
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
            <div>
              <span className="text-[var(--legal-text-muted)]">Total Records:</span>
              <span className="ml-2 font-semibold text-[var(--legal-text-primary)]">
                {filteredData.length}
              </span>
            </div>
            <div>
              <span className="text-[var(--legal-text-muted)]">Fields Displayed:</span>
              <span className="ml-2 font-semibold text-[var(--legal-text-primary)]">
                {config.selectedFields.length}
              </span>
            </div>
            <div>
              <span className="text-[var(--legal-text-muted)]">Filters Applied:</span>
              <span className="ml-2 font-semibold text-[var(--legal-text-primary)]">
                {config.filters.length}
              </span>
            </div>
            <div>
              <span className="text-[var(--legal-text-muted)]">Data Source:</span>
              <span className="ml-2 font-semibold text-[var(--legal-text-primary)] capitalize">
                {config.dataSource}
              </span>
            </div>
          </div>
        </LegalCard>
      )}
    </div>
  );
};
