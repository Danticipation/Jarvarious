/**
 * LegalFlo - Custom Report Builder Modal
 * Build custom reports with data source selection, field configuration, and visualization options
 */

import React, { useState, useEffect } from 'react';
import {
  X,
  Database,
  Filter,
  BarChart3,
  Table as TableIcon,
  PieChart,
  LineChart,
  Plus,
  Trash2,
  Play,
  Save,
} from 'lucide-react';
import { LegalButton } from '@/components/legal/ui/LegalButton';
import { LegalCard } from '@/components/legal/ui/LegalCard';
import { LegalSelect } from '@/components/legal/ui/LegalSelect';
import { LegalInput } from '@/components/legal/ui/LegalInput';
import { LegalBadge } from '@/components/legal/ui/LegalBadge';
import { useToastActions } from '@/components/legal/ui/LegalToast';
import { saveTemplate } from '@/utils/reportTemplates';

// ============================================================================
// TYPES
// ============================================================================

export type DataSource = 'matters' | 'clients' | 'timeEntries' | 'invoices' | 'trust' | 'attorneys';
export type ChartType = 'table' | 'bar' | 'line' | 'pie' | 'donut';
export type FilterOperator = 'equals' | 'contains' | 'greaterThan' | 'lessThan' | 'between';

export interface ReportField {
  key: string;
  label: string;
  type: 'string' | 'number' | 'date' | 'currency' | 'boolean';
}

export interface ReportFilter {
  field: string;
  operator: FilterOperator;
  value: any;
}

export interface ReportConfig {
  name: string;
  dataSource: DataSource;
  selectedFields: string[];
  filters: ReportFilter[];
  chartType: ChartType;
  groupBy?: string;
  sortBy?: string;
  sortDirection?: 'asc' | 'desc';
}

export interface ReportBuilderModalProps {
  open: boolean;
  onClose: () => void;
  onGenerate: (config: ReportConfig) => void;
  initialConfig?: ReportConfig;
}

// ============================================================================
// FIELD DEFINITIONS
// ============================================================================

const FIELD_DEFINITIONS: Record<DataSource, ReportField[]> = {
  matters: [
    { key: 'matterNumber', label: 'Matter Number', type: 'string' },
    { key: 'title', label: 'Title', type: 'string' },
    { key: 'clientName', label: 'Client', type: 'string' },
    { key: 'practiceArea', label: 'Practice Area', type: 'string' },
    { key: 'status', label: 'Status', type: 'string' },
    { key: 'openDate', label: 'Open Date', type: 'date' },
    { key: 'closeDate', label: 'Close Date', type: 'date' },
    { key: 'billingType', label: 'Billing Type', type: 'string' },
    { key: 'totalBilled', label: 'Total Billed', type: 'currency' },
  ],
  clients: [
    { key: 'clientName', label: 'Client Name', type: 'string' },
    { key: 'type', label: 'Type', type: 'string' },
    { key: 'status', label: 'Status', type: 'string' },
    { key: 'email', label: 'Email', type: 'string' },
    { key: 'phone', label: 'Phone', type: 'string' },
    { key: 'activeMatters', label: 'Active Matters', type: 'number' },
    { key: 'totalRevenue', label: 'Total Revenue', type: 'currency' },
    { key: 'lastActivity', label: 'Last Activity', type: 'date' },
  ],
  timeEntries: [
    { key: 'date', label: 'Date', type: 'date' },
    { key: 'matterNumber', label: 'Matter', type: 'string' },
    { key: 'attorney', label: 'Attorney', type: 'string' },
    { key: 'description', label: 'Description', type: 'string' },
    { key: 'hours', label: 'Hours', type: 'number' },
    { key: 'rate', label: 'Rate', type: 'currency' },
    { key: 'amount', label: 'Amount', type: 'currency' },
    { key: 'invoiced', label: 'Invoiced', type: 'boolean' },
  ],
  invoices: [
    { key: 'invoiceNumber', label: 'Invoice Number', type: 'string' },
    { key: 'clientName', label: 'Client', type: 'string' },
    { key: 'issueDate', label: 'Issue Date', type: 'date' },
    { key: 'dueDate', label: 'Due Date', type: 'date' },
    { key: 'total', label: 'Total', type: 'currency' },
    { key: 'balance', label: 'Balance', type: 'currency' },
    { key: 'status', label: 'Status', type: 'string' },
  ],
  trust: [
    { key: 'date', label: 'Date', type: 'date' },
    { key: 'clientName', label: 'Client', type: 'string' },
    { key: 'description', label: 'Description', type: 'string' },
    { key: 'referenceNumber', label: 'Reference', type: 'string' },
    { key: 'type', label: 'Type', type: 'string' },
    { key: 'amount', label: 'Amount', type: 'currency' },
    { key: 'balance', label: 'Balance', type: 'currency' },
  ],
  attorneys: [
    { key: 'attorney', label: 'Attorney', type: 'string' },
    { key: 'totalHours', label: 'Total Hours', type: 'number' },
    { key: 'billableHours', label: 'Billable Hours', type: 'number' },
    { key: 'utilizationRate', label: 'Utilization Rate', type: 'number' },
    { key: 'averageRate', label: 'Average Rate', type: 'currency' },
    { key: 'revenue', label: 'Revenue', type: 'currency' },
  ],
};

// ============================================================================
// COMPONENT
// ============================================================================

export const ReportBuilderModal: React.FC<ReportBuilderModalProps> = ({
  open,
  onClose,
  onGenerate,
  initialConfig,
}) => {
  const toast = useToastActions();
  const [reportName, setReportName] = useState('');
  const [dataSource, setDataSource] = useState<DataSource>('matters');
  const [selectedFields, setSelectedFields] = useState<string[]>([]);
  const [chartType, setChartType] = useState<ChartType>('table');
  const [filters, setFilters] = useState<ReportFilter[]>([]);

  // Load initial config if provided (from template)
  useEffect(() => {
    if (initialConfig && open) {
      setReportName(initialConfig.name);
      setDataSource(initialConfig.dataSource);
      setSelectedFields(initialConfig.selectedFields);
      setChartType(initialConfig.chartType);
      setFilters(initialConfig.filters);
    }
  }, [initialConfig, open]);

  if (!open) return null;

  const availableFields = FIELD_DEFINITIONS[dataSource];

  const handleToggleField = (fieldKey: string) => {
    setSelectedFields(prev =>
      prev.includes(fieldKey)
        ? prev.filter(f => f !== fieldKey)
        : [...prev, fieldKey]
    );
  };

  const handleAddFilter = () => {
    setFilters([...filters, { field: availableFields[0].key, operator: 'equals', value: '' }]);
  };

  const handleRemoveFilter = (index: number) => {
    setFilters(filters.filter((_, i) => i !== index));
  };

  const handleUpdateFilter = (index: number, updates: Partial<ReportFilter>) => {
    setFilters(filters.map((filter, i) => i === index ? { ...filter, ...updates } : filter));
  };

  const handleGenerate = () => {
    const config: ReportConfig = {
      name: reportName || `${dataSource} Report`,
      dataSource,
      selectedFields,
      filters,
      chartType,
    };
    onGenerate(config);
  };

  const handleSaveTemplate = () => {
    if (!reportName.trim()) {
      toast.error('Please enter a report name before saving');
      return;
    }

    if (selectedFields.length === 0) {
      toast.error('Please select at least one field before saving');
      return;
    }

    const config: ReportConfig = {
      name: reportName,
      dataSource,
      selectedFields,
      filters,
      chartType,
    };

    try {
      saveTemplate(reportName, config);
      toast.success(`Template "${reportName}" saved successfully!`);
    } catch (error: any) {
      toast.error('Failed to save template', error.message);
    }
  };

  const canGenerate = selectedFields.length > 0;
  const canSave = reportName.trim().length > 0 && selectedFields.length > 0;

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/50 z-40" onClick={onClose} />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="bg-[var(--legal-surface)] rounded-lg shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-[var(--legal-border)]">
            <div>
              <h2 className="text-2xl font-display font-bold text-[var(--legal-text-primary)]">
                Custom Report Builder
              </h2>
              <p className="text-sm text-[var(--legal-text-secondary)] mt-1">
                Build and customize your own reports
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-[var(--legal-hover)] rounded-lg transition-colors"
            >
              <X className="w-6 h-6 text-[var(--legal-text-secondary)]" />
            </button>
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6">
            <div className="grid grid-cols-3 gap-6">
              {/* Left Panel - Configuration */}
              <div className="col-span-2 space-y-6">
                {/* Report Name */}
                <LegalCard padding="md">
                  <h3 className="text-lg font-semibold text-[var(--legal-text-primary)] mb-4">
                    Report Details
                  </h3>
                  <LegalInput
                    placeholder="Enter report name (e.g., 'Monthly Revenue Report')"
                    value={reportName}
                    onChange={(e) => setReportName(e.target.value)}
                    className="w-full"
                  />
                </LegalCard>

                {/* Data Source */}
                <LegalCard padding="md">
                  <div className="flex items-center gap-2 mb-4">
                    <Database className="w-5 h-5 text-[var(--legal-primary)]" />
                    <h3 className="text-lg font-semibold text-[var(--legal-text-primary)]">
                      Data Source
                    </h3>
                  </div>
                  <LegalSelect
                    value={dataSource}
                    onChange={(e) => {
                      setDataSource(e.target.value as DataSource);
                      setSelectedFields([]);
                    }}
                    options={[
                      { value: 'matters', label: 'Matters' },
                      { value: 'clients', label: 'Clients' },
                      { value: 'timeEntries', label: 'Time Entries' },
                      { value: 'invoices', label: 'Invoices' },
                      { value: 'trust', label: 'Trust Transactions' },
                      { value: 'attorneys', label: 'Attorney Performance' },
                    ]}
                    className="w-full"
                  />
                </LegalCard>

                {/* Field Selection */}
                <LegalCard padding="md">
                  <h3 className="text-lg font-semibold text-[var(--legal-text-primary)] mb-4">
                    Select Fields ({selectedFields.length}/{availableFields.length})
                  </h3>
                  <div className="grid grid-cols-2 gap-3">
                    {availableFields.map((field) => (
                      <label
                        key={field.key}
                        className="flex items-center gap-3 p-3 bg-[var(--legal-surface-elevated)] border border-[var(--legal-border)] rounded-lg cursor-pointer hover:border-[var(--legal-primary)] transition-colors"
                      >
                        <input
                          type="checkbox"
                          checked={selectedFields.includes(field.key)}
                          onChange={() => handleToggleField(field.key)}
                          className="w-4 h-4 text-[var(--legal-primary)] rounded border-[var(--legal-border)] focus:ring-[var(--legal-primary)]"
                        />
                        <div className="flex-1">
                          <div className="text-sm font-medium text-[var(--legal-text-primary)]">
                            {field.label}
                          </div>
                          <div className="text-xs text-[var(--legal-text-muted)] capitalize">
                            {field.type}
                          </div>
                        </div>
                      </label>
                    ))}
                  </div>
                </LegalCard>

                {/* Filters */}
                <LegalCard padding="md">
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <Filter className="w-5 h-5 text-[var(--legal-primary)]" />
                      <h3 className="text-lg font-semibold text-[var(--legal-text-primary)]">
                        Filters
                      </h3>
                    </div>
                    <LegalButton
                      size="sm"
                      variant="ghost"
                      leftIcon={<Plus className="w-4 h-4" />}
                      onClick={handleAddFilter}
                    >
                      Add Filter
                    </LegalButton>
                  </div>

                  {filters.length === 0 ? (
                    <p className="text-sm text-[var(--legal-text-muted)] text-center py-4">
                      No filters added. Click "Add Filter" to get started.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {filters.map((filter, index) => (
                        <div key={index} className="flex items-center gap-3 p-3 bg-[var(--legal-surface-elevated)] rounded-lg">
                          <LegalSelect
                            value={filter.field}
                            onChange={(e) => handleUpdateFilter(index, { field: e.target.value })}
                            options={availableFields.map(f => ({ value: f.key, label: f.label }))}
                            className="flex-1"
                          />
                          <LegalSelect
                            value={filter.operator}
                            onChange={(e) => handleUpdateFilter(index, { operator: e.target.value as FilterOperator })}
                            options={[
                              { value: 'equals', label: 'Equals' },
                              { value: 'contains', label: 'Contains' },
                              { value: 'greaterThan', label: 'Greater Than' },
                              { value: 'lessThan', label: 'Less Than' },
                            ]}
                            className="w-40"
                          />
                          <LegalInput
                            value={filter.value}
                            onChange={(e) => handleUpdateFilter(index, { value: e.target.value })}
                            placeholder="Value"
                            className="flex-1"
                          />
                          <button
                            onClick={() => handleRemoveFilter(index)}
                            className="p-2 hover:bg-[var(--legal-hover)] rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4 text-[var(--legal-text-muted)]" />
                          </button>
                        </div>
                      ))}
                    </div>
                  )}
                </LegalCard>
              </div>

              {/* Right Panel - Visualization */}
              <div className="space-y-6">
                <LegalCard padding="md">
                  <div className="flex items-center gap-2 mb-4">
                    <BarChart3 className="w-5 h-5 text-[var(--legal-primary)]" />
                    <h3 className="text-lg font-semibold text-[var(--legal-text-primary)]">
                      Visualization
                    </h3>
                  </div>

                  <div className="space-y-2">
                    {[
                      { value: 'table', label: 'Table', icon: TableIcon },
                      { value: 'bar', label: 'Bar Chart', icon: BarChart3 },
                      { value: 'line', label: 'Line Chart', icon: LineChart },
                      { value: 'pie', label: 'Pie Chart', icon: PieChart },
                    ].map((option) => (
                      <button
                        key={option.value}
                        onClick={() => setChartType(option.value as ChartType)}
                        className={`w-full flex items-center gap-3 p-3 rounded-lg border transition-colors ${
                          chartType === option.value
                            ? 'bg-[var(--legal-primary)]/10 border-[var(--legal-primary)] text-[var(--legal-primary)]'
                            : 'bg-[var(--legal-surface-elevated)] border-[var(--legal-border)] text-[var(--legal-text-primary)] hover:border-[var(--legal-primary)]'
                        }`}
                      >
                        <option.icon className="w-5 h-5" />
                        <span className="font-medium">{option.label}</span>
                      </button>
                    ))}
                  </div>
                </LegalCard>

                <LegalCard padding="md" className="bg-[var(--legal-surface-elevated)]">
                  <h4 className="text-sm font-semibold text-[var(--legal-text-primary)] mb-2">
                    Report Summary
                  </h4>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-[var(--legal-text-muted)]">Data Source:</span>
                      <span className="text-[var(--legal-text-primary)] font-medium capitalize">{dataSource}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--legal-text-muted)]">Fields:</span>
                      <LegalBadge variant={selectedFields.length > 0 ? 'success' : 'default'}>
                        {selectedFields.length} selected
                      </LegalBadge>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--legal-text-muted)]">Filters:</span>
                      <LegalBadge variant={filters.length > 0 ? 'info' : 'default'}>
                        {filters.length} active
                      </LegalBadge>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-[var(--legal-text-muted)]">Chart Type:</span>
                      <span className="text-[var(--legal-text-primary)] font-medium capitalize">{chartType}</span>
                    </div>
                  </div>
                </LegalCard>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between p-6 border-t border-[var(--legal-border)] bg-[var(--legal-surface-elevated)]">
            <p className="text-sm text-[var(--legal-text-muted)]">
              {canGenerate ? 'Ready to generate report' : 'Select at least one field to continue'}
            </p>
            <div className="flex gap-3">
              <LegalButton variant="ghost" onClick={onClose}>
                Cancel
              </LegalButton>
              <LegalButton
                variant="secondary"
                leftIcon={<Save className="w-4 h-4" />}
                onClick={handleSaveTemplate}
                disabled={!canSave}
              >
                Save Template
              </LegalButton>
              <LegalButton
                variant="primary"
                leftIcon={<Play className="w-4 h-4" />}
                onClick={handleGenerate}
                disabled={!canGenerate}
              >
                Generate Report
              </LegalButton>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
