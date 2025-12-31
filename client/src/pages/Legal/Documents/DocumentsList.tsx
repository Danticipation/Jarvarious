/**
 * LegalFlo - Documents List Page
 * Browse, search, and manage legal documents with AI analysis
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Upload,
  Search,
  Filter,
  FileText,
  Folder,
  Download,
  Eye,
  Trash2,
  Sparkles,
  Plus,
  Grid,
  List,
} from 'lucide-react';
import { LegalButton } from '@/components/legal/ui/LegalButton';
import { LegalInput } from '@/components/legal/ui/LegalInput';
import { LegalSelect } from '@/components/legal/ui/LegalSelect';
import { LegalCard } from '@/components/legal/ui/LegalCard';
import { LegalBadge } from '@/components/legal/ui/LegalBadge';
import { LegalFileUpload } from '@/components/legal/forms/LegalFileUpload';
import { LegalModal } from '@/components/legal/ui/LegalModal';
import { Document, DocumentType } from '@/types/legal';
import { formatFileSize, formatDateTime } from '@/lib/legalTheme';

// ============================================================================
// MOCK DATA
// ============================================================================

const mockDocuments: Document[] = [
  {
    documentId: 'd1',
    matterId: 'm1',
    matterNumber: '2024-0001',
    fileName: 'Motion to Dismiss.pdf',
    fileType: 'application/pdf',
    fileSize: 1024000,
    documentType: 'motion',
    description: 'Motion to dismiss filed in Smith v. Jones',
    uploadedBy: 'Sarah Johnson',
    uploadedAt: '2024-12-20T10:00:00Z',
    version: 1,
    url: '/documents/d1.pdf',
    isTemplate: false,
    aiAnalysis: {
      summary: 'Motion to dismiss based on lack of jurisdiction and failure to state a claim.',
      documentType: 'Motion',
      keyTerms: ['Jurisdiction', 'Rule 12(b)(6)', 'Standing'],
      parties: ['John Smith', 'Robert Jones'],
      dates: ['2024-01-15', '2024-02-01'],
      risks: [
        {
          riskId: 'r1',
          description: 'Statute of limitations may apply',
          severity: 'medium',
          confidence: 75,
          recommendation: 'Review filing dates carefully',
        },
      ],
      clauses: [],
      confidence: 92,
    },
  },
  {
    documentId: 'd2',
    matterId: 'm2',
    matterNumber: '2024-0002',
    fileName: 'Operating Agreement.docx',
    fileType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    fileSize: 512000,
    documentType: 'contract',
    description: 'LLC Operating Agreement for Acme Corp',
    uploadedBy: 'Michael Chen',
    uploadedAt: '2024-12-19T14:30:00Z',
    version: 2,
    url: '/documents/d2.docx',
    isTemplate: false,
    aiAnalysis: {
      summary: 'Standard LLC operating agreement with member-managed structure.',
      documentType: 'Contract',
      keyTerms: ['Member-Managed', 'Capital Contributions', 'Distributions'],
      parties: ['Acme Corp', 'John Doe', 'Jane Smith'],
      dates: ['2024-02-01'],
      risks: [],
      clauses: [
        {
          clauseId: 'c1',
          type: 'Indemnification',
          text: 'Members shall indemnify...',
          startPosition: 1500,
          endPosition: 2000,
          importance: 'high',
        },
      ],
      confidence: 88,
    },
  },
];

// ============================================================================
// COMPONENT
// ============================================================================

export const DocumentsList: React.FC = () => {
  const navigate = useNavigate();
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [documentTypeFilter, setDocumentTypeFilter] = useState<DocumentType | 'all'>('all');
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [aiGenerateModalOpen, setAiGenerateModalOpen] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);

  const handleViewDocument = (doc: Document, e?: React.MouseEvent) => {
    e?.stopPropagation();
    // Open in new tab or show preview
    window.open(doc.url, '_blank');
  };

  const handleDownloadDocument = (doc: Document, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const link = document.createElement('a');
    link.href = doc.url;
    link.download = doc.fileName;
    link.click();
  };

  const handleDeleteDocument = (docId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (confirm('Are you sure you want to delete this document?')) {
      console.log('Deleting document:', docId);
      // API call would go here
    }
  };

  const filteredDocuments = mockDocuments.filter(doc => {
    const matchesSearch =
      searchQuery === '' ||
      doc.fileName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.description?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesType = documentTypeFilter === 'all' || doc.documentType === documentTypeFilter;

    return matchesSearch && matchesType;
  });

  const handleFileUpload = async (files: File[]) => {
    console.log('Uploading files:', files);
    // Simulate upload
    await new Promise(resolve => setTimeout(resolve, 2000));
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold text-[var(--legal-text-primary)]">Documents</h1>
          <p className="text-[var(--legal-text-secondary)] mt-1">{filteredDocuments.length} documents</p>
        </div>

        <div className="flex gap-3">
          <LegalButton variant="secondary" leftIcon={<Sparkles className="w-4 h-4" />} onClick={() => setAiGenerateModalOpen(true)}>
            AI Generate
          </LegalButton>
          <LegalButton variant="primary" leftIcon={<Upload className="w-4 h-4" />} onClick={() => setUploadModalOpen(true)}>
            Upload Documents
          </LegalButton>
        </div>
      </div>

      {/* Filters & View Toggle */}
      <LegalCard padding="md">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
          <div className="md:col-span-2">
            <LegalInput
              placeholder="Search documents..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              leftIcon={<Search className="w-4 h-4" />}
            />
          </div>

          <LegalSelect
            value={documentTypeFilter}
            onChange={e => setDocumentTypeFilter(e.target.value as DocumentType | 'all')}
            options={[
              { value: 'all', label: 'All Types' },
              { value: 'pleading', label: 'Pleadings' },
              { value: 'motion', label: 'Motions' },
              { value: 'brief', label: 'Briefs' },
              { value: 'contract', label: 'Contracts' },
              { value: 'correspondence', label: 'Correspondence' },
              { value: 'evidence', label: 'Evidence' },
            ]}
          />

          <div className="flex gap-2 justify-end">
            <LegalButton
              variant={viewMode === 'grid' ? 'primary' : 'ghost'}
              size="icon"
              onClick={() => setViewMode('grid')}
            >
              <Grid className="w-4 h-4" />
            </LegalButton>
            <LegalButton
              variant={viewMode === 'list' ? 'primary' : 'ghost'}
              size="icon"
              onClick={() => setViewMode('list')}
            >
              <List className="w-4 h-4" />
            </LegalButton>
          </div>
        </div>
      </LegalCard>

      {/* Documents Grid/List */}
      {filteredDocuments.length === 0 ? (
        <LegalCard padding="lg">
          <div className="text-center py-12">
            <FileText className="w-16 h-16 mx-auto mb-4 text-[var(--legal-text-muted)] opacity-50" />
            <h3 className="text-xl font-semibold text-[var(--legal-text-primary)] mb-2">No documents found</h3>
            <p className="text-[var(--legal-text-secondary)] mb-6">Upload your first document to get started</p>
            <LegalButton variant="primary" leftIcon={<Upload className="w-4 h-4" />} onClick={() => setUploadModalOpen(true)}>
              Upload Document
            </LegalButton>
          </div>
        </LegalCard>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDocuments.map(doc => (
            <LegalCard key={doc.documentId} padding="md" hoverable onClick={() => navigate(`/legal/documents/${doc.documentId}`)}>
              <div className="space-y-3">
                {/* Icon & Type */}
                <div className="flex items-start justify-between">
                  <div className="p-3 bg-[var(--legal-primary)]/20 rounded-lg">
                    <FileText className="w-6 h-6 text-[var(--legal-primary)]" />
                  </div>
                  <LegalBadge variant="ghost" size="sm">
                    {doc.documentType}
                  </LegalBadge>
                </div>

                {/* File Name */}
                <div>
                  <h3 className="text-[var(--legal-text-primary)] font-semibold truncate">{doc.fileName}</h3>
                  <p className="text-[var(--legal-text-muted)] text-sm">{doc.matterNumber}</p>
                </div>

                {/* AI Analysis Badge */}
                {doc.aiAnalysis && (
                  <div className="flex items-center gap-2 text-[var(--legal-accent)] text-sm">
                    <Sparkles className="w-4 h-4" />
                    <span>{doc.aiAnalysis.confidence}% AI Analyzed</span>
                  </div>
                )}

                {/* Metadata */}
                <div className="pt-3 border-t border-[var(--legal-border)] text-xs text-[var(--legal-text-muted)]">
                  <p>{formatFileSize(doc.fileSize)}</p>
                  <p>{formatDateTime(doc.uploadedAt)}</p>
                </div>
              </div>
            </LegalCard>
          ))}
        </div>
      ) : (
        <LegalCard padding="none">
          <div className="divide-y divide-[var(--legal-border)]">
            {filteredDocuments.map(doc => (
              <div
                key={doc.documentId}
                className="p-4 hover:bg-[var(--legal-surface-hover)] transition-colors cursor-pointer"
                onClick={() => navigate(`/legal/documents/${doc.documentId}`)}
              >
                <div className="flex items-center gap-4">
                  <FileText className="w-8 h-8 text-[var(--legal-primary)] flex-shrink-0" />

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="text-[var(--legal-text-primary)] font-medium truncate">{doc.fileName}</h3>
                      {doc.aiAnalysis && (
                        <Sparkles className="w-4 h-4 text-[var(--legal-accent)] flex-shrink-0" />
                      )}
                    </div>
                    <p className="text-[var(--legal-text-muted)] text-sm">{doc.matterNumber} • {doc.documentType}</p>
                  </div>

                  <div className="text-right text-sm text-[var(--legal-text-muted)]">
                    <p>{formatFileSize(doc.fileSize)}</p>
                    <p>{formatDateTime(doc.uploadedAt)}</p>
                  </div>

                  <div className="flex gap-2">
                    <LegalButton
                      variant="ghost"
                      size="icon"
                      onClick={(e) => handleViewDocument(doc, e)}
                      aria-label="View document"
                    >
                      <Eye className="w-4 h-4" />
                    </LegalButton>
                    <LegalButton
                      variant="ghost"
                      size="icon"
                      onClick={(e) => handleDownloadDocument(doc, e)}
                      aria-label="Download document"
                    >
                      <Download className="w-4 h-4" />
                    </LegalButton>
                    <LegalButton
                      variant="ghost"
                      size="icon"
                      onClick={(e) => handleDeleteDocument(doc.documentId, e)}
                      aria-label="Delete document"
                    >
                      <Trash2 className="w-4 h-4 text-[var(--legal-error)]" />
                    </LegalButton>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </LegalCard>
      )}

      {/* Upload Modal */}
      <LegalModal
        isOpen={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        title="Upload Documents"
        size="lg"
      >
        <LegalFileUpload
          accept=".pdf,.doc,.docx,.txt"
          maxSize={50 * 1024 * 1024}
          multiple
          onUpload={handleFileUpload}
        />
      </LegalModal>

      {/* AI Generate Modal */}
      <LegalModal
        isOpen={aiGenerateModalOpen}
        onClose={() => setAiGenerateModalOpen(false)}
        title="AI Document Generator"
        size="lg"
      >
        <div className="space-y-6">
          <div className="text-center py-8">
            <Sparkles className="w-16 h-16 mx-auto mb-4 text-[var(--legal-accent)]" />
            <h3 className="text-xl font-semibold text-[var(--legal-text-primary)] mb-2">AI Document Generation</h3>
            <p className="text-[var(--legal-text-secondary)]">
              Generate legal documents using AI. Select a template and provide case details.
            </p>
          </div>

          <LegalSelect
            options={[
              { value: '', label: 'Select document type...' },
              { value: 'motion', label: 'Motion to Dismiss' },
              { value: 'brief', label: 'Summary Judgment Brief' },
              { value: 'contract', label: 'Service Agreement' },
              { value: 'pleading', label: 'Complaint' },
            ]}
          />

          <LegalButton variant="premium" fullWidth leftIcon={<Sparkles className="w-4 h-4" />}>
            Generate Document
          </LegalButton>
        </div>
      </LegalModal>
    </div>
  );
};
