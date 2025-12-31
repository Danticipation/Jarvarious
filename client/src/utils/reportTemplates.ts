/**
 * LegalFlo - Report Templates Storage
 * Local storage management for saved custom report templates
 */

import type { ReportConfig } from '@/components/legal/widgets/ReportBuilderModal';

// ============================================================================
// TYPES
// ============================================================================

export interface ReportTemplate {
  id: string;
  name: string;
  description?: string;
  config: ReportConfig;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// STORAGE KEY
// ============================================================================

const STORAGE_KEY = 'legalflow_report_templates';

// ============================================================================
// TEMPLATE OPERATIONS
// ============================================================================

/**
 * Get all saved report templates
 */
export const getTemplates = (): ReportTemplate[] => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    return stored ? JSON.parse(stored) : [];
  } catch (error) {
    console.error('Error loading templates:', error);
    return [];
  }
};

/**
 * Get a single template by ID
 */
export const getTemplate = (id: string): ReportTemplate | null => {
  const templates = getTemplates();
  return templates.find(t => t.id === id) || null;
};

/**
 * Save a new report template
 */
export const saveTemplate = (
  name: string,
  config: ReportConfig,
  description?: string
): ReportTemplate => {
  const templates = getTemplates();

  const newTemplate: ReportTemplate = {
    id: generateId(),
    name,
    description,
    config,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  templates.push(newTemplate);
  localStorage.setItem(STORAGE_KEY, JSON.stringify(templates));

  return newTemplate;
};

/**
 * Update an existing template
 */
export const updateTemplate = (
  id: string,
  updates: Partial<Omit<ReportTemplate, 'id' | 'createdAt'>>
): ReportTemplate | null => {
  const templates = getTemplates();
  const index = templates.findIndex(t => t.id === id);

  if (index === -1) return null;

  templates[index] = {
    ...templates[index],
    ...updates,
    updatedAt: new Date().toISOString(),
  };

  localStorage.setItem(STORAGE_KEY, JSON.stringify(templates));
  return templates[index];
};

/**
 * Delete a template
 */
export const deleteTemplate = (id: string): boolean => {
  const templates = getTemplates();
  const filtered = templates.filter(t => t.id !== id);

  if (filtered.length === templates.length) return false;

  localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
  return true;
};

/**
 * Duplicate a template
 */
export const duplicateTemplate = (id: string): ReportTemplate | null => {
  const template = getTemplate(id);
  if (!template) return null;

  return saveTemplate(
    `${template.name} (Copy)`,
    template.config,
    template.description
  );
};

/**
 * Export templates to JSON
 */
export const exportTemplates = (): string => {
  const templates = getTemplates();
  return JSON.stringify(templates, null, 2);
};

/**
 * Import templates from JSON
 */
export const importTemplates = (json: string): number => {
  try {
    const imported: ReportTemplate[] = JSON.parse(json);
    const existing = getTemplates();

    // Assign new IDs to avoid conflicts
    const newTemplates = imported.map(t => ({
      ...t,
      id: generateId(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }));

    const combined = [...existing, ...newTemplates];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(combined));

    return newTemplates.length;
  } catch (error) {
    console.error('Error importing templates:', error);
    return 0;
  }
};

/**
 * Clear all templates
 */
export const clearTemplates = (): void => {
  localStorage.removeItem(STORAGE_KEY);
};

// ============================================================================
// DEFAULT TEMPLATES
// ============================================================================

export const DEFAULT_TEMPLATES: Omit<ReportTemplate, 'id' | 'createdAt' | 'updatedAt'>[] = [
  {
    name: 'Monthly Revenue Report',
    description: 'View monthly revenue across all matters',
    config: {
      name: 'Monthly Revenue Report',
      dataSource: 'matters',
      selectedFields: ['matterNumber', 'title', 'clientName', 'practiceArea', 'totalBilled'],
      filters: [{ field: 'status', operator: 'equals', value: 'active' }],
      chartType: 'bar',
    },
  },
  {
    name: 'Attorney Performance Summary',
    description: 'Compare attorney productivity and revenue',
    config: {
      name: 'Attorney Performance Summary',
      dataSource: 'attorneys',
      selectedFields: ['attorney', 'billableHours', 'utilizationRate', 'revenue'],
      filters: [],
      chartType: 'bar',
    },
  },
  {
    name: 'Outstanding Invoices',
    description: 'Track unpaid invoices and aging',
    config: {
      name: 'Outstanding Invoices',
      dataSource: 'invoices',
      selectedFields: ['invoiceNumber', 'clientName', 'issueDate', 'dueDate', 'total', 'balance', 'status'],
      filters: [{ field: 'status', operator: 'equals', value: 'Pending' }],
      chartType: 'table',
    },
  },
  {
    name: 'Unbilled Time Summary',
    description: 'Review all time entries not yet invoiced',
    config: {
      name: 'Unbilled Time Summary',
      dataSource: 'timeEntries',
      selectedFields: ['date', 'attorney', 'matterNumber', 'description', 'hours', 'amount'],
      filters: [{ field: 'invoiced', operator: 'equals', value: 'false' }],
      chartType: 'table',
    },
  },
  {
    name: 'Client Revenue Distribution',
    description: 'Visualize revenue breakdown by client',
    config: {
      name: 'Client Revenue Distribution',
      dataSource: 'clients',
      selectedFields: ['clientName', 'totalRevenue'],
      filters: [],
      chartType: 'pie',
    },
  },
];

/**
 * Load default templates (first time setup)
 */
export const loadDefaultTemplates = (): void => {
  const existing = getTemplates();
  if (existing.length > 0) return; // Don't overwrite existing templates

  DEFAULT_TEMPLATES.forEach(template => {
    saveTemplate(template.name, template.config, template.description);
  });
};

// ============================================================================
// HELPERS
// ============================================================================

function generateId(): string {
  return `template_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}
