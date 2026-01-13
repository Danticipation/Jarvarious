/**
 * LegalFlo - Documents List Page
 * Browse, search, and manage legal documents with AI analysis
 *
 * Enterprise Features:
 * - Backend API integration with caching
 * - AI-powered document analysis
 * - Real-time search and filtering
 * - File upload with validation
 * - Performance optimized
 * - Comprehensive error handling
 */

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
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
  RefreshCw,
  AlertCircle,
} from 'lucide-react';
import { LegalButton } from '@/components/legal/ui/LegalButton';
import { LegalInput } from '@/components/legal/ui/LegalInput';
import { LegalSelect } from '@/components/legal/ui/LegalSelect';
import { LegalCard } from '@/components/legal/ui/LegalCard';
import { LegalBadge } from '@/components/legal/ui/LegalBadge';
import { LegalFileUpload } from '@/components/legal/forms/LegalFileUpload';
import { LegalModal } from '@/components/legal/ui/LegalModal';
import { LegalSkeleton } from '@/components/legal/ui/LegalSkeleton';
import { LegalEmptyState } from '@/components/legal/ui/LegalEmptyState';
import { LegalErrorState } from '@/components/legal/ui/LegalErrorState';
import { toast } from '@/components/legal/ui/LegalToast';
import { apiClient } from '@/services/apiClient';
import { Document, DocumentType } from '@/types/legal';
import { formatFileSize, formatDateTime } from '@/lib/legalTheme';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { usePerformanceMonitor, useApiMonitor } from '@/hooks/usePerformanceMonitor';
import { getErrorMessage } from '@/lib/errorUtils';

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

  // Performance monitoring
  usePerformanceMonitor('DocumentsList', {
    trackRerenders: false,
  });

  // API performance monitoring
  const { measure: measureApi } = useApiMonitor();

  // Refs
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Data state
  const [documents, setDocuments] = useState<Document[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // View and filter state
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [documentTypeFilter, setDocumentTypeFilter] = useState<DocumentType | 'all'>('all');

  // Modal state
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [aiGenerateModalOpen, setAiGenerateModalOpen] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);

  // ============================================================================
  // API FUNCTIONS
  // ============================================================================

  const fetchDocuments = useCallback(async (showLoading = true) => {
    try {
      if (showLoading) {
        setLoading(true);
      } else {
        setRefreshing(true);
      }
      setError(null);

      const response = await measureApi(
        'fetch-documents',
        () => apiClient.get<Document[]>('/api/legal/documents', {
          params: {
            query: searchQuery || undefined,
            type: documentTypeFilter !== 'all' ? documentTypeFilter : undefined,
          },
          cache: { enabled: true, ttl: 30000 },
        }),
        { endpoint: '/api/legal/documents', searchQuery, documentTypeFilter }
      );

      if (response.success && response.data) {
        setDocuments(response.data);
      } else {
        throw new Error(response.error?.message || 'Failed to load documents');
      }
    } catch (error) {
      console.error('Error fetching documents:', error);
      const errorMessage = getErrorMessage(error);
      setError(errorMessage);

      if (!showLoading) {
        toast.error('Failed to refresh documents');
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [searchQuery, documentTypeFilter, measureApi]);

  const handleRefresh = useCallback(async () => {
    await fetchDocuments(false);
    toast.success('Documents refreshed');
  }, [fetchDocuments]);

  // ============================================================================
  // EFFECTS
  // ============================================================================

  useEffect(() => {
    fetchDocuments();
  }, [fetchDocuments]);

  // ============================================================================
  // KEYBOARD SHORTCUTS
  // ============================================================================

  useKeyboardShortcuts({
    // Upload document
    'cmd+u': () => setUploadModalOpen(true),

    // Focus search
    '/': () => searchInputRef.current?.focus(),

    // Toggle view mode
    'cmd+\\': () => setViewMode(prev => prev === 'grid' ? 'list' : 'grid'),

    // Refresh documents
    'cmd+r': () => handleRefresh(),

    // Clear filters
    'escape': () => {
      if (searchQuery || documentTypeFilter !== 'all') {
        setSearchQuery('');
        setDocumentTypeFilter('all');
      }
    },
  }, {
    enabled: true,
    disableInInputs: true,
  });

  // ============================================================================
  // HANDLERS
  // ============================================================================

  const handleViewDocument = useCallback((doc: Document, e?: React.MouseEvent) => {
    e?.stopPropagation();
    window.open(doc.url, '_blank');
  }, []);

  const handleDownloadDocument = useCallback((doc: Document, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const link = document.createElement('a');
    link.href = doc.url;
    link.download = doc.fileName;
    link.click();
  }, []);

  const handleDeleteDocument = useCallback(async (docId: string, e?: React.MouseEvent) => {
    e?.stopPropagation();

    if (!confirm('Are you sure you want to delete this document?')) {
      return;
    }

    try {
      const response = await apiClient.delete(`/api/legal/documents/${docId}`);

      if (response.success) {
        setDocuments((prev) => prev.filter((doc) => doc.documentId !== docId));
        toast.success('Document deleted successfully');
      } else {
        throw new Error(response.error?.message || 'Failed to delete document');
      }
    } catch (error) {
      console.error('Error deleting document:', error);
      const errorMessage = getErrorMessage(error);
      toast.error(errorMessage);
    }
  }, []);

  const handleUploadSuccess = useCallback((uploadedDoc: Document) => {
    setDocuments((prev) => [uploadedDoc, ...prev]);
    setUploadModalOpen(false);
    toast.success('Document uploaded successfully');
    fetchDocuments(false);
  }, [fetchDocuments]);

  // ============================================================================
  // COMPUTED VALUES (Memoized for performance)
  // ============================================================================

  const filteredDocuments = useMemo(() => {
    return documents.filter((doc) => {
      const matchesSearch =
        searchQuery === '' ||
        doc.fileName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.description?.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesType = documentTypeFilter === 'all' || doc.documentType === documentTypeFilter;

      return matchesSearch && matchesType;
    });
  }, [documents, searchQuery, documentTypeFilter]);

  const handleFileUpload = useCallback(async (files: File[]) => {
    try {
      const formData = new FormData();
      files.forEach((file) => {
        formData.append('files', file);
      });

      const response = await apiClient.post<Document[]>('/api/legal/documents/upload', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (response.success && response.data) {
        setDocuments((prev) => [...response.data!, ...prev]);
        setUploadModalOpen(false);
        toast.success(`${files.length} document(s) uploaded successfully`);
        fetchDocuments(false);
      } else {
        throw new Error(response.error?.message || 'Failed to upload documents');
      }
    } catch (error) {
      console.error('Error uploading documents:', error);
      const errorMessage = getErrorMessage(error);
      toast.error(errorMessage);
    }
  }, [fetchDocuments]);

  // ============================================================================
  // RENDER
  // ============================================================================

  // Error state
  if (error && documents.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[var(--lf-text-primary)]">
            Documents
          </h1>
        </div>

        <LegalCard>
          <LegalErrorState
            title="Failed to Load Documents"
            description={error}
            action={
              <LegalButton onClick={() => fetchDocuments()} leftIcon={<RefreshCw className="w-4 h-4" />}>
                Try Again
              </LegalButton>
            }
          />
        </LegalCard>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[var(--lf-text-primary)]">
            Documents
          </h1>
          <p className="text-sm sm:text-base text-[var(--lf-text-secondary)] mt-1">
            {loading ? 'Loading...' : `${filteredDocuments.length} documents`}
          </p>
        </div>

        <div className="flex gap-2 sm:gap-3 flex-wrap">
          <LegalButton
            variant="ghost"
            size="sm"
            leftIcon={<RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />}
            onClick={handleRefresh}
            disabled={refreshing}
            title="Refresh documents"
          >
            <span className="hidden sm:inline">Refresh</span>
          </LegalButton>
          <LegalButton
            variant="premium"
            leftIcon={<Sparkles className="w-4 h-4" />}
            onClick={() => setAiGenerateModalOpen(true)}
          >
            <span className="hidden sm:inline">AI</span> Generate
          </LegalButton>
          <LegalButton
            variant="primary"
            leftIcon={<Upload className="w-4 h-4" />}
            onClick={() => setUploadModalOpen(true)}
          >
            Upload<span className="hidden sm:inline"> Documents</span>
          </LegalButton>
        </div>
      </div>

      {/* Filters & View Toggle */}
      <LegalCard padding="md">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-center">
          <div className="md:col-span-2">
            <LegalInput
              ref={searchInputRef}
              placeholder="Search documents... (press / to focus)"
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
      {loading ? (
        <LegalCard padding="lg">
          <LegalSkeleton count={6} height={200} />
        </LegalCard>
      ) : filteredDocuments.length === 0 ? (
        <LegalCard padding="lg">
          <LegalEmptyState
            icon={<FileText className="w-16 h-16" />}
            title="No documents found"
            description={searchQuery || documentTypeFilter !== 'all' ? 'Try adjusting your search filters' : 'Upload your first document to get started'}
            action={
              <LegalButton variant="primary" leftIcon={<Upload className="w-4 h-4" />} onClick={() => setUploadModalOpen(true)}>
                Upload Document
              </LegalButton>
            }
          />
        </LegalCard>
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredDocuments.map(doc => (
            <LegalCard key={doc.documentId} padding="lg" hoverable onClick={() => navigate(`/legal/documents/${doc.documentId}`)}>
              <div className="space-y-4">
                {/* Icon & Type */}
                <div className="flex items-start justify-between">
                  <div className="p-3 bg-[var(--lf-primary)]/15 rounded-lg">
                    <FileText className="w-7 h-7 text-[var(--lf-primary)]" />
                  </div>
                  <LegalBadge variant="ghost" size="sm">
                    {doc.documentType}
                  </LegalBadge>
                </div>

                {/* File Name */}
                <div>
                  <h3 className="text-[var(--lf-text-primary)] font-semibold text-base line-clamp-2 leading-snug mb-2">
                    {doc.fileName}
                  </h3>
                  <p className="text-[var(--lf-text-muted)] text-sm font-mono">{doc.matterNumber}</p>
                </div>

                {/* AI Analysis Badge */}
                {doc.aiAnalysis && (
                  <div className="inline-flex">
                    <LegalBadge variant="premium" size="sm" className="gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      <span>AI {doc.aiAnalysis.confidence}%</span>
                    </LegalBadge>
                  </div>
                )}

                {/* Metadata */}
                <div className="pt-4 border-t border-[var(--lf-border)] space-y-1 text-xs text-[var(--lf-text-muted)]">
                  <p className="flex items-center justify-between">
                    <span>Size:</span>
                    <span className="font-medium">{formatFileSize(doc.fileSize)}</span>
                  </p>
                  <p className="flex items-center justify-between">
                    <span>Uploaded:</span>
                    <span className="font-medium">{formatDateTime(doc.uploadedAt)}</span>
                  </p>
                </div>
              </div>
            </LegalCard>
          ))}
        </div>
      ) : (
        <LegalCard padding="none">
          <div className="divide-y divide-[var(--lf-border)]">
            {filteredDocuments.map(doc => (
              <div
                key={doc.documentId}
                className="p-5 hover:bg-[var(--lf-surface-hover)] transition-colors cursor-pointer"
                onClick={() => navigate(`/legal/documents/${doc.documentId}`)}
              >
                <div className="flex items-center gap-5">
                  <div className="p-2.5 bg-[var(--lf-primary)]/15 rounded-lg flex-shrink-0">
                    <FileText className="w-6 h-6 text-[var(--lf-primary)]" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-2">
                      <h3 className="text-[var(--lf-text-primary)] font-semibold truncate">{doc.fileName}</h3>
                      {doc.aiAnalysis && (
                        <LegalBadge variant="premium" size="sm" className="gap-1 flex-shrink-0">
                          <Sparkles className="w-3 h-3" />
                          <span className="hidden sm:inline">{doc.aiAnalysis.confidence}%</span>
                        </LegalBadge>
                      )}
                    </div>
                    <div className="flex items-center gap-3 text-sm text-[var(--lf-text-muted)]">
                      <span className="font-mono">{doc.matterNumber}</span>
                      <span>•</span>
                      <LegalBadge variant="ghost" size="sm">{doc.documentType}</LegalBadge>
                    </div>
                  </div>

                  <div className="text-right text-sm text-[var(--lf-text-muted)] hidden md:block">
                    <p className="font-medium">{formatFileSize(doc.fileSize)}</p>
                    <p className="text-xs mt-1">{formatDateTime(doc.uploadedAt)}</p>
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
                      <Trash2 className="w-4 h-4 text-[var(--lf-error)]" />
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
            <Sparkles className="w-16 h-16 mx-auto mb-4 text-[var(--lf-accent)]" />
            <h3 className="text-xl font-semibold text-[var(--lf-text-primary)] mb-2">AI Document Generation</h3>
            <p className="text-[var(--lf-text-secondary)]">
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
