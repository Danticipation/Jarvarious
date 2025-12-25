/**
 * LegalFlow - Matter Documents Tab
 * Document management with folders, versions, and preview
 */

import React, { useState } from 'react';
import { FileText, Upload, Download, Eye, MoreVertical, Folder, File, Clock } from 'lucide-react';
import { LegalButton } from '../ui/LegalButton';
import { LegalCard } from '../ui/LegalCard';
import { LegalBadge } from '../ui/LegalBadge';
import { LegalTable } from '../ui/LegalTable';
import { LegalEmptyState } from '../ui/LegalEmptyState';
import { formatDate, formatFileSize } from '@/lib/legalTheme';

// ============================================================================
// TYPES
// ============================================================================

interface Document {
  id: string;
  name: string;
  type: string;
  size: number;
  uploadedBy: string;
  uploadedAt: string;
  version: number;
  status: 'draft' | 'final' | 'signed';
  folder?: string;
}

// ============================================================================
// MOCK DATA
// ============================================================================

const mockDocuments: Document[] = [
  {
    id: '1',
    name: 'Complaint - Initial Filing.pdf',
    type: 'pleading',
    size: 2458000,
    uploadedBy: 'Sarah Johnson',
    uploadedAt: '2024-01-20T10:30:00Z',
    version: 2,
    status: 'final',
    folder: 'Pleadings',
  },
  {
    id: '2',
    name: 'Medical Records - Dr. Williams.pdf',
    type: 'evidence',
    size: 5892000,
    uploadedBy: 'Michael Chen',
    uploadedAt: '2024-02-05T14:15:00Z',
    version: 1,
    status: 'final',
    folder: 'Evidence',
  },
  {
    id: '3',
    name: 'Motion for Summary Judgment.docx',
    type: 'motion',
    size: 456000,
    uploadedBy: 'Sarah Johnson',
    uploadedAt: '2024-02-10T09:00:00Z',
    version: 3,
    status: 'draft',
    folder: 'Motions',
  },
  {
    id: '4',
    name: 'Settlement Agreement - Draft.pdf',
    type: 'contract',
    size: 892000,
    uploadedBy: 'Sarah Johnson',
    uploadedAt: '2024-02-15T16:45:00Z',
    version: 1,
    status: 'draft',
    folder: 'Settlement',
  },
  {
    id: '5',
    name: 'Demand Letter.pdf',
    type: 'correspondence',
    size: 234000,
    uploadedBy: 'Jessica Brown',
    uploadedAt: '2024-01-25T11:20:00Z',
    version: 1,
    status: 'signed',
    folder: 'Correspondence',
  },
];

const folders = ['All Documents', 'Pleadings', 'Motions', 'Evidence', 'Settlement', 'Correspondence', 'Discovery'];

// ============================================================================
// COMPONENT
// ============================================================================

export const DocumentsTab: React.FC = () => {
  const [selectedFolder, setSelectedFolder] = useState('All Documents');
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);

  const filteredDocuments =
    selectedFolder === 'All Documents'
      ? mockDocuments
      : mockDocuments.filter((doc) => doc.folder === selectedFolder);

  const getStatusColor = (status: Document['status']) => {
    switch (status) {
      case 'draft':
        return 'warning';
      case 'final':
        return 'success';
      case 'signed':
        return 'primary';
      default:
        return 'default';
    }
  };

  const columns = [
    {
      key: 'name',
      header: 'Document Name',
      render: (doc: Document) => (
        <div className="flex items-center gap-2">
          <File className="w-4 h-4 text-legal-primary" />
          <div>
            <p className="text-sm font-medium text-legal-text-primary">{doc.name}</p>
            <p className="text-xs text-legal-text-muted">{doc.type}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'version',
      header: 'Version',
      render: (doc: Document) => (
        <span className="text-sm font-mono text-legal-text-secondary">v{doc.version}</span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (doc: Document) => (
        <LegalBadge variant={getStatusColor(doc.status)} size="sm">
          {doc.status.charAt(0).toUpperCase() + doc.status.slice(1)}
        </LegalBadge>
      ),
    },
    {
      key: 'size',
      header: 'Size',
      render: (doc: Document) => <span className="text-sm text-legal-text-secondary">{formatFileSize(doc.size)}</span>,
    },
    {
      key: 'uploadedBy',
      header: 'Uploaded By',
      render: (doc: Document) => <span className="text-sm text-legal-text-secondary">{doc.uploadedBy}</span>,
    },
    {
      key: 'uploadedAt',
      header: 'Date',
      render: (doc: Document) => <span className="text-sm text-legal-text-muted">{formatDate(doc.uploadedAt)}</span>,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (doc: Document) => (
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSelectedDocument(doc)}
            className="p-1 hover:bg-legal-surface-elevated rounded transition-colors"
            aria-label="View document"
          >
            <Eye className="w-4 h-4 text-legal-primary" />
          </button>
          <button
            className="p-1 hover:bg-legal-surface-elevated rounded transition-colors"
            aria-label="Download document"
          >
            <Download className="w-4 h-4 text-legal-text-secondary" />
          </button>
          <button
            className="p-1 hover:bg-legal-surface-elevated rounded transition-colors"
            aria-label="More options"
          >
            <MoreVertical className="w-4 h-4 text-legal-text-muted" />
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
      {/* Folder Navigation */}
      <div className="lg:col-span-1">
        <LegalCard padding="sm">
          <div className="p-2 mb-4">
            <LegalButton variant="primary" size="sm" leftIcon={<Upload className="w-4 h-4" />} fullWidth>
              Upload Document
            </LegalButton>
          </div>

          <div className="space-y-1">
            {folders.map((folder) => (
              <button
                key={folder}
                onClick={() => setSelectedFolder(folder)}
                className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm transition-colors ${
                  selectedFolder === folder
                    ? 'bg-legal-primary/20 text-legal-primary border border-legal-primary'
                    : 'text-legal-text-secondary hover:bg-legal-surface-elevated hover:text-legal-text-primary'
                }`}
              >
                <Folder className="w-4 h-4" />
                <span className="flex-1 text-left">{folder}</span>
                {folder !== 'All Documents' && (
                  <span className="text-xs text-legal-text-muted">
                    {mockDocuments.filter((d) => d.folder === folder).length}
                  </span>
                )}
              </button>
            ))}
          </div>
        </LegalCard>
      </div>

      {/* Documents List */}
      <div className="lg:col-span-3">
        {filteredDocuments.length > 0 ? (
          <LegalCard padding="none">
            <LegalTable
              columns={columns}
              data={filteredDocuments}
              onRowClick={(doc) => setSelectedDocument(doc)}
            />
          </LegalCard>
        ) : (
          <LegalEmptyState
            icon={<FileText className="w-16 h-16" />}
            title="No Documents in This Folder"
            description="Upload documents to get started with this matter."
            action={
              <LegalButton variant="primary" leftIcon={<Upload className="w-4 h-4" />}>
                Upload Document
              </LegalButton>
            }
          />
        )}

        {/* Document Preview/Details Card */}
        {selectedDocument && (
          <LegalCard className="mt-6" variant="premium">
            <div className="p-6">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h3 className="text-lg font-semibold text-legal-text-primary mb-1">{selectedDocument.name}</h3>
                  <div className="flex items-center gap-3 text-sm text-legal-text-muted">
                    <span>{formatFileSize(selectedDocument.size)}</span>
                    <span>•</span>
                    <span>Version {selectedDocument.version}</span>
                    <span>•</span>
                    <LegalBadge variant={getStatusColor(selectedDocument.status)} size="sm">
                      {selectedDocument.status}
                    </LegalBadge>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedDocument(null)}
                  className="text-legal-text-muted hover:text-legal-text-primary"
                  aria-label="Close preview"
                >
                  ×
                </button>
              </div>

              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <label className="text-xs text-legal-text-muted uppercase tracking-wide">Type</label>
                  <p className="text-legal-text-primary mt-1">{selectedDocument.type}</p>
                </div>
                <div>
                  <label className="text-xs text-legal-text-muted uppercase tracking-wide">Folder</label>
                  <p className="text-legal-text-primary mt-1">{selectedDocument.folder}</p>
                </div>
                <div>
                  <label className="text-xs text-legal-text-muted uppercase tracking-wide">Uploaded By</label>
                  <p className="text-legal-text-primary mt-1">{selectedDocument.uploadedBy}</p>
                </div>
                <div>
                  <label className="text-xs text-legal-text-muted uppercase tracking-wide">Upload Date</label>
                  <p className="text-legal-text-primary mt-1">{formatDate(selectedDocument.uploadedAt)}</p>
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-legal-border">
                <div className="flex items-center gap-3">
                  <LegalButton variant="primary" leftIcon={<Eye className="w-4 h-4" />}>
                    Open Preview
                  </LegalButton>
                  <LegalButton variant="secondary" leftIcon={<Download className="w-4 h-4" />}>
                    Download
                  </LegalButton>
                  <LegalButton variant="ghost" leftIcon={<Clock className="w-4 h-4" />}>
                    Version History
                  </LegalButton>
                </div>
              </div>
            </div>
          </LegalCard>
        )}
      </div>
    </div>
  );
};
