/**
 * LegalFlo - Template Library Modal
 * Browse, load, and manage saved report templates
 */

import React, { useState, useEffect } from 'react';
import {
  X,
  FileText,
  Trash2,
  Copy,
  Calendar,
  Check,
  AlertCircle,
} from 'lucide-react';
import { LegalButton } from '@/components/legal/ui/LegalButton';
import { LegalCard } from '@/components/legal/ui/LegalCard';
import { LegalBadge } from '@/components/legal/ui/LegalBadge';
import { LegalInput } from '@/components/legal/ui/LegalInput';
import {
  getTemplates,
  deleteTemplate,
  duplicateTemplate,
  loadDefaultTemplates,
  type ReportTemplate,
} from '@/utils/reportTemplates';
import type { ReportConfig } from './ReportBuilderModal';

// ============================================================================
// TYPES
// ============================================================================

export interface TemplateLibraryModalProps {
  open: boolean;
  onClose: () => void;
  onSelectTemplate: (config: ReportConfig) => void;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const TemplateLibraryModal: React.FC<TemplateLibraryModalProps> = ({
  open,
  onClose,
  onSelectTemplate,
}) => {
  const [templates, setTemplates] = useState<ReportTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    if (open) {
      // Load default templates on first open
      loadDefaultTemplates();
      refreshTemplates();
    }
  }, [open]);

  const refreshTemplates = () => {
    setTemplates(getTemplates());
  };

  const handleDelete = (id: string, name: string) => {
    if (!confirm(`Delete template "${name}"?`)) return;

    deleteTemplate(id);
    refreshTemplates();

    if (selectedTemplate === id) {
      setSelectedTemplate(null);
    }
  };

  const handleDuplicate = (id: string) => {
    const duplicated = duplicateTemplate(id);
    if (duplicated) {
      refreshTemplates();
      setSelectedTemplate(duplicated.id);
    }
  };

  const handleLoadTemplate = () => {
    if (!selectedTemplate) return;

    const template = templates.find(t => t.id === selectedTemplate);
    if (template) {
      onSelectTemplate(template.config);
      onClose();
    }
  };

  // Filter templates based on search
  const filteredTemplates = templates.filter(template =>
    template.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    (template.description?.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  if (!open) return null;

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 bg-black/50 z-40" onClick={onClose} />

      {/* Modal */}
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
        <div className="bg-[var(--legal-surface)] rounded-lg shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
          {/* Header */}
          <div className="flex items-center justify-between p-6 border-b border-[var(--legal-border)]">
            <div>
              <h2 className="text-2xl font-display font-bold text-[var(--legal-text-primary)]">
                Report Template Library
              </h2>
              <p className="text-sm text-[var(--legal-text-secondary)] mt-1">
                Load a saved template or start from a preset
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-2 hover:bg-[var(--legal-hover)] rounded-lg transition-colors"
            >
              <X className="w-6 h-6 text-[var(--legal-text-secondary)]" />
            </button>
          </div>

          {/* Search */}
          <div className="p-6 border-b border-[var(--legal-border)]">
            <LegalInput
              placeholder="Search templates..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full"
            />
          </div>

          {/* Content */}
          <div className="flex-1 overflow-y-auto p-6">
            {filteredTemplates.length === 0 ? (
              <div className="text-center py-12">
                <AlertCircle className="w-12 h-12 text-[var(--legal-text-muted)] mx-auto mb-4" />
                <p className="text-[var(--legal-text-muted)]">
                  {searchQuery ? 'No templates match your search' : 'No templates saved yet'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredTemplates.map((template) => {
                  const isSelected = selectedTemplate === template.id;

                  return (
                    <LegalCard
                      key={template.id}
                      padding="md"
                      className={`cursor-pointer transition-all ${
                        isSelected
                          ? 'ring-2 ring-[var(--legal-primary)] bg-[var(--legal-primary)]/5'
                          : 'hover:border-[var(--legal-primary)]'
                      }`}
                      onClick={() => setSelectedTemplate(template.id)}
                    >
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-3 flex-1">
                          <div className={`p-2 rounded-lg ${
                            isSelected
                              ? 'bg-[var(--legal-primary)] text-white'
                              : 'bg-[var(--legal-surface-elevated)] text-[var(--legal-primary)]'
                          }`}>
                            {isSelected ? (
                              <Check className="w-5 h-5" />
                            ) : (
                              <FileText className="w-5 h-5" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <h3 className="font-semibold text-[var(--legal-text-primary)] truncate">
                              {template.name}
                            </h3>
                            {template.description && (
                              <p className="text-sm text-[var(--legal-text-muted)] mt-1 line-clamp-2">
                                {template.description}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2 mb-3">
                        <LegalBadge variant="info" size="sm" className="capitalize">
                          {template.config.dataSource}
                        </LegalBadge>
                        <LegalBadge variant="default" size="sm">
                          {template.config.selectedFields.length} fields
                        </LegalBadge>
                        <LegalBadge variant="default" size="sm" className="capitalize">
                          {template.config.chartType}
                        </LegalBadge>
                        {template.config.filters.length > 0 && (
                          <LegalBadge variant="warning" size="sm">
                            {template.config.filters.length} filters
                          </LegalBadge>
                        )}
                      </div>

                      <div className="flex items-center justify-between text-xs text-[var(--legal-text-muted)] mb-3">
                        <div className="flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {new Date(template.createdAt).toLocaleDateString()}
                        </div>
                      </div>

                      <div className="flex gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDuplicate(template.id);
                          }}
                          className="flex-1 px-3 py-1.5 text-xs font-medium text-[var(--legal-text-secondary)] hover:text-[var(--legal-text-primary)] bg-[var(--legal-surface-elevated)] hover:bg-[var(--legal-hover)] rounded transition-colors flex items-center justify-center gap-1"
                        >
                          <Copy className="w-3 h-3" />
                          Duplicate
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(template.id, template.name);
                          }}
                          className="flex-1 px-3 py-1.5 text-xs font-medium text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 rounded transition-colors flex items-center justify-center gap-1"
                        >
                          <Trash2 className="w-3 h-3" />
                          Delete
                        </button>
                      </div>
                    </LegalCard>
                  );
                })}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="flex items-center justify-between p-6 border-t border-[var(--legal-border)] bg-[var(--legal-surface-elevated)]">
            <p className="text-sm text-[var(--legal-text-muted)]">
              {filteredTemplates.length} template{filteredTemplates.length !== 1 ? 's' : ''} available
            </p>
            <div className="flex gap-3">
              <LegalButton variant="ghost" onClick={onClose}>
                Cancel
              </LegalButton>
              <LegalButton
                variant="primary"
                onClick={handleLoadTemplate}
                disabled={!selectedTemplate}
              >
                Load Template
              </LegalButton>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
