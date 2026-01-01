/**
 * LegalFlow - Feature Requests Page
 * Submit, vote on, and track feature requests
 *
 * Features:
 * - Backend-integrated CRUD operations
 * - Voting system with optimistic updates
 * - Comments with threading
 * - Admin features (status updates, duplicate marking)
 * - File attachments (screenshots)
 * - Real-time updates
 * - Comprehensive error handling
 */

import React, { useState, useEffect, useCallback } from 'react';
import {
  Plus,
  ThumbsUp,
  MessageSquare,
  Search,
  Sparkles,
  TrendingUp,
  Clock,
  CheckCircle,
  Circle,
  Paperclip,
  Send,
  Shield,
  AlertCircle,
  X,
  Edit,
  Trash2,
  Link2,
} from 'lucide-react';
import { LegalButton } from '@/components/legal/ui/LegalButton';
import { LegalCard } from '@/components/legal/ui/LegalCard';
import { LegalInput } from '@/components/legal/ui/LegalInput';
import { LegalSelect } from '@/components/legal/ui/LegalSelect';
import { LegalModal } from '@/components/legal/ui/LegalModal';
import { LegalBadge } from '@/components/legal/ui/LegalBadge';
import { LegalEmptyState } from '@/components/legal/ui/LegalEmptyState';
import { LegalTextarea } from '@/components/legal/ui/LegalTextarea';
import { LegalSkeleton } from '@/components/legal/ui/LegalSkeleton';
import { LegalErrorState } from '@/components/legal/ui/LegalErrorState';
import { toast } from '@/components/legal/ui/LegalToast';
import { apiClient } from '@/services/apiClient';
import { useAuth } from '@/contexts/AuthContext';

// ============================================================================
// TYPES
// ============================================================================

type FeatureStatus = 'under-review' | 'planned' | 'in-progress' | 'shipped' | 'duplicate';
type FeatureArea = 'matters' | 'clients' | 'documents' | 'billing' | 'calendar' | 'reports' | 'general';

interface FeatureAttachment {
  id: string;
  name: string;
  url: string;
  size: number;
  type: string;
  uploadedAt: Date;
}

interface FeatureComment {
  id: string;
  featureRequestId: string;
  userId: string;
  userName: string;
  userRole: 'user' | 'admin';
  content: string;
  isAdminNote: boolean;
  createdAt: Date;
  updatedAt: Date;
}

interface FeatureRequest {
  id: string;
  title: string;
  description: string;
  area: FeatureArea;
  status: FeatureStatus;
  votes: number;
  hasVoted: boolean;
  commentsCount: number;
  submittedBy: string;
  submittedById: string;
  submittedAt: Date;
  updatedAt: Date;
  attachments?: FeatureAttachment[];
  duplicateOfId?: string;
  statusHistory?: Array<{
    status: FeatureStatus;
    changedBy: string;
    changedAt: Date;
    note?: string;
  }>;
}

interface NewRequestFormData {
  title: string;
  description: string;
  area: FeatureArea;
  attachments: File[];
}

interface NewCommentFormData {
  content: string;
  isAdminNote: boolean;
}

// ============================================================================
// CONSTANTS
// ============================================================================

const MAX_ATTACHMENT_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_ATTACHMENT_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];
const POLL_INTERVAL = 30000; // 30 seconds

// ============================================================================
// COMPONENT
// ============================================================================

export const FeatureRequestsPage: React.FC = () => {
  const { user } = useAuth();
  const isAdmin = user?.role === 'admin' || user?.role === 'super_admin';

  // State
  const [requests, setRequests] = useState<FeatureRequest[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<FeatureStatus | 'all'>('all');
  const [areaFilter, setAreaFilter] = useState<FeatureArea | 'all'>('all');
  const [sortBy, setSortBy] = useState<'votes' | 'recent'>('votes');

  // Modal state
  const [showNewRequestModal, setShowNewRequestModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<FeatureRequest | null>(null);
  const [showAdminModal, setShowAdminModal] = useState(false);

  // Form state
  const [newRequest, setNewRequest] = useState<NewRequestFormData>({
    title: '',
    description: '',
    area: 'general',
    attachments: [],
  });
  const [adminUpdate, setAdminUpdate] = useState({
    status: '' as FeatureStatus,
    note: '',
    duplicateOfId: '',
  });

  // Comments state
  const [comments, setComments] = useState<FeatureComment[]>([]);
  const [newComment, setNewComment] = useState<NewCommentFormData>({
    content: '',
    isAdminNote: false,
  });

  // Loading and error state
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isVoting, setIsVoting] = useState<string | null>(null);
  const [isLoadingComments, setIsLoadingComments] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // ============================================================================
  // CONFIG
  // ============================================================================

  const statusConfig: Record<
    FeatureStatus,
    { label: string; icon: React.ReactNode; variant: 'default' | 'info' | 'warning' | 'success' }
  > = {
    'under-review': { label: 'Under Review', icon: <Circle className="w-3 h-3" />, variant: 'info' },
    'planned': { label: 'Planned', icon: <Clock className="w-3 h-3" />, variant: 'warning' },
    'in-progress': { label: 'In Progress', icon: <TrendingUp className="w-3 h-3" />, variant: 'default' },
    'shipped': { label: 'Shipped', icon: <CheckCircle className="w-3 h-3" />, variant: 'success' },
    'duplicate': { label: 'Duplicate', icon: <Link2 className="w-3 h-3" />, variant: 'default' },
  };

  const areaConfig: Record<FeatureArea, string> = {
    matters: 'Matters',
    clients: 'Clients',
    documents: 'Documents',
    billing: 'Time & Billing',
    calendar: 'Calendar',
    reports: 'Reports',
    general: 'General',
  };

  // ============================================================================
  // API FUNCTIONS
  // ============================================================================

  const fetchRequests = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);

      const response = await apiClient.get<FeatureRequest[]>('/api/feature-requests', {
        cache: { enabled: true, ttl: 60000 }, // 1 minute cache
      });

      if (response.success && response.data) {
        // Convert date strings to Date objects
        const requests = response.data.map((req) => ({
          ...req,
          submittedAt: new Date(req.submittedAt),
          updatedAt: new Date(req.updatedAt),
          attachments: req.attachments?.map((att) => ({
            ...att,
            uploadedAt: new Date(att.uploadedAt),
          })),
          statusHistory: req.statusHistory?.map((hist) => ({
            ...hist,
            changedAt: new Date(hist.changedAt),
          })),
        }));
        setRequests(requests);
      } else {
        throw new Error(response.error?.message || 'Failed to fetch feature requests');
      }
    } catch (err: any) {
      console.error('Error fetching feature requests:', err);
      setError(err.message || 'Failed to load feature requests');
      toast.error('Failed to load feature requests');
    } finally {
      setIsLoading(false);
    }
  }, []);

  const fetchComments = useCallback(async (requestId: string) => {
    try {
      setIsLoadingComments(true);

      const response = await apiClient.get<FeatureComment[]>(
        `/api/feature-requests/${requestId}/comments`
      );

      if (response.success && response.data) {
        const comments = response.data.map((comment) => ({
          ...comment,
          createdAt: new Date(comment.createdAt),
          updatedAt: new Date(comment.updatedAt),
        }));
        setComments(comments);
      }
    } catch (err: any) {
      console.error('Error fetching comments:', err);
      toast.error('Failed to load comments');
    } finally {
      setIsLoadingComments(false);
    }
  }, []);

  // ============================================================================
  // HANDLERS
  // ============================================================================

  const handleVote = async (requestId: string) => {
    if (isVoting === requestId) return;

    // Optimistic update
    const prevRequests = requests;
    const request = requests.find((r) => r.id === requestId);
    if (!request) return;

    const newVoteState = !request.hasVoted;
    const newVoteCount = newVoteState ? request.votes + 1 : request.votes - 1;

    setRequests((prev) =>
      prev.map((req) =>
        req.id === requestId
          ? { ...req, votes: newVoteCount, hasVoted: newVoteState }
          : req
      )
    );

    try {
      setIsVoting(requestId);

      const response = await apiClient.post(`/api/feature-requests/${requestId}/vote`, {
        vote: newVoteState,
      });

      if (!response.success) {
        throw new Error(response.error?.message || 'Failed to vote');
      }
    } catch (err: any) {
      console.error('Error voting:', err);
      // Revert optimistic update
      setRequests(prevRequests);
      toast.error('Failed to vote');
    } finally {
      setIsVoting(null);
    }
  };

  const handleFileAttachment = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);

    // Validate files
    for (const file of files) {
      if (file.size > MAX_ATTACHMENT_SIZE) {
        toast.error(`File ${file.name} is too large (max 5MB)`);
        return;
      }
      if (!ALLOWED_ATTACHMENT_TYPES.includes(file.type)) {
        toast.error(`File ${file.name} is not an allowed image type`);
        return;
      }
    }

    setNewRequest((prev) => ({
      ...prev,
      attachments: [...prev.attachments, ...files],
    }));
  };

  const removeAttachment = (index: number) => {
    setNewRequest((prev) => ({
      ...prev,
      attachments: prev.attachments.filter((_, i) => i !== index),
    }));
  };

  const handleSubmitRequest = async () => {
    if (!newRequest.title.trim() || !newRequest.description.trim()) {
      toast.error('Please fill in all required fields');
      return;
    }

    try {
      setIsSaving(true);

      // Create FormData for file upload
      const formData = new FormData();
      formData.append('title', newRequest.title);
      formData.append('description', newRequest.description);
      formData.append('area', newRequest.area);

      newRequest.attachments.forEach((file, index) => {
        formData.append(`attachments[${index}]`, file);
      });

      const response = await apiClient.post<FeatureRequest>(
        '/api/feature-requests',
        formData,
        {
          headers: { 'Content-Type': 'multipart/form-data' },
        }
      );

      if (response.success && response.data) {
        const newReq = {
          ...response.data,
          submittedAt: new Date(response.data.submittedAt),
          updatedAt: new Date(response.data.updatedAt),
        };

        setRequests((prev) => [newReq, ...prev]);
        setNewRequest({ title: '', description: '', area: 'general', attachments: [] });
        setShowNewRequestModal(false);
        toast.success('Feature request submitted successfully!');
      } else {
        throw new Error(response.error?.message || 'Failed to submit request');
      }
    } catch (err: any) {
      console.error('Error submitting request:', err);
      toast.error(err.message || 'Failed to submit feature request');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSubmitComment = async () => {
    if (!selectedRequest || !newComment.content.trim()) {
      toast.error('Please enter a comment');
      return;
    }

    try {
      setIsSaving(true);

      const response = await apiClient.post<FeatureComment>(
        `/api/feature-requests/${selectedRequest.id}/comments`,
        {
          content: newComment.content,
          isAdminNote: newComment.isAdminNote,
        }
      );

      if (response.success && response.data) {
        const comment = {
          ...response.data,
          createdAt: new Date(response.data.createdAt),
          updatedAt: new Date(response.data.updatedAt),
        };

        setComments((prev) => [...prev, comment]);
        setNewComment({ content: '', isAdminNote: false });

        // Update comment count
        setRequests((prev) =>
          prev.map((req) =>
            req.id === selectedRequest.id
              ? { ...req, commentsCount: req.commentsCount + 1 }
              : req
          )
        );

        toast.success('Comment added successfully!');
      } else {
        throw new Error(response.error?.message || 'Failed to add comment');
      }
    } catch (err: any) {
      console.error('Error submitting comment:', err);
      toast.error(err.message || 'Failed to add comment');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAdminUpdate = async () => {
    if (!selectedRequest || !adminUpdate.status) {
      toast.error('Please select a status');
      return;
    }

    try {
      setIsSaving(true);

      const payload: any = {
        status: adminUpdate.status,
        note: adminUpdate.note || undefined,
      };

      if (adminUpdate.status === 'duplicate' && adminUpdate.duplicateOfId) {
        payload.duplicateOfId = adminUpdate.duplicateOfId;
      }

      const response = await apiClient.patch<FeatureRequest>(
        `/api/feature-requests/${selectedRequest.id}/status`,
        payload
      );

      if (response.success && response.data) {
        const updated = {
          ...response.data,
          submittedAt: new Date(response.data.submittedAt),
          updatedAt: new Date(response.data.updatedAt),
        };

        setRequests((prev) =>
          prev.map((req) => (req.id === selectedRequest.id ? updated : req))
        );
        setSelectedRequest(updated);
        setShowAdminModal(false);
        setAdminUpdate({ status: '' as FeatureStatus, note: '', duplicateOfId: '' });
        toast.success('Status updated successfully!');

        // Refresh comments to show status update note
        if (adminUpdate.note) {
          await fetchComments(selectedRequest.id);
        }
      } else {
        throw new Error(response.error?.message || 'Failed to update status');
      }
    } catch (err: any) {
      console.error('Error updating status:', err);
      toast.error(err.message || 'Failed to update status');
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteRequest = async (requestId: string) => {
    if (!confirm('Are you sure you want to delete this feature request?')) {
      return;
    }

    try {
      setIsSaving(true);

      const response = await apiClient.delete(`/api/feature-requests/${requestId}`);

      if (response.success) {
        setRequests((prev) => prev.filter((req) => req.id !== requestId));
        setSelectedRequest(null);
        toast.success('Feature request deleted successfully!');
      } else {
        throw new Error(response.error?.message || 'Failed to delete request');
      }
    } catch (err: any) {
      console.error('Error deleting request:', err);
      toast.error(err.message || 'Failed to delete feature request');
    } finally {
      setIsSaving(false);
    }
  };

  const handleOpenDetail = (request: FeatureRequest) => {
    setSelectedRequest(request);
    fetchComments(request.id);
  };

  const handleCloseDetail = () => {
    setSelectedRequest(null);
    setComments([]);
    setNewComment({ content: '', isAdminNote: false });
  };

  // ============================================================================
  // EFFECTS
  // ============================================================================

  // Initial load
  useEffect(() => {
    fetchRequests();
  }, [fetchRequests]);

  // Polling for updates (every 30 seconds)
  useEffect(() => {
    const interval = setInterval(() => {
      fetchRequests();
    }, POLL_INTERVAL);

    return () => clearInterval(interval);
  }, [fetchRequests]);

  // ============================================================================
  // COMPUTED
  // ============================================================================

  const filteredRequests = requests
    .filter((req) => {
      if (statusFilter !== 'all' && req.status !== statusFilter) return false;
      if (areaFilter !== 'all' && req.area !== areaFilter) return false;
      if (
        searchQuery &&
        !req.title.toLowerCase().includes(searchQuery.toLowerCase()) &&
        !req.description.toLowerCase().includes(searchQuery.toLowerCase())
      )
        return false;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'votes') return b.votes - a.votes;
      return b.updatedAt.getTime() - a.updatedAt.getTime();
    });

  // ============================================================================
  // RENDER
  // ============================================================================

  if (error && requests.length === 0) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[var(--legal-text-primary)] flex items-center gap-2">
            <Sparkles className="w-8 h-8 text-[var(--legal-accent)]" />
            Feature Requests
          </h1>
          <p className="text-sm sm:text-base text-[var(--legal-text-secondary)] mt-1">
            Share your ideas and vote on features you'd like to see
          </p>
        </div>

        <LegalCard>
          <LegalErrorState
            title="Failed to Load Feature Requests"
            description={error}
            action={
              <LegalButton onClick={fetchRequests} leftIcon={<AlertCircle className="w-4 h-4" />}>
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
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[var(--legal-text-primary)] flex items-center gap-2">
            <Sparkles className="w-8 h-8 text-[var(--legal-accent)]" />
            Feature Requests
          </h1>
          <p className="text-sm sm:text-base text-[var(--legal-text-secondary)] mt-1">
            Share your ideas and vote on features you'd like to see
          </p>
        </div>
        <LegalButton
          variant="premium"
          leftIcon={<Plus className="w-4 h-4" />}
          onClick={() => setShowNewRequestModal(true)}
        >
          Submit Request
        </LegalButton>
      </div>

      {/* Filters */}
      <LegalCard>
        <div className="p-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <LegalInput
            placeholder="Search requests..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            leftIcon={<Search className="w-4 h-4" />}
          />
          <LegalSelect
            label=""
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as any)}
          >
            <option value="all">All Statuses</option>
            <option value="under-review">Under Review</option>
            <option value="planned">Planned</option>
            <option value="in-progress">In Progress</option>
            <option value="shipped">Shipped</option>
          </LegalSelect>
          <LegalSelect
            label=""
            value={areaFilter}
            onChange={(e) => setAreaFilter(e.target.value as any)}
          >
            <option value="all">All Areas</option>
            {Object.entries(areaConfig).map(([key, label]) => (
              <option key={key} value={key}>{label}</option>
            ))}
          </LegalSelect>
          <LegalSelect
            label=""
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as any)}
          >
            <option value="votes">Most Voted</option>
            <option value="recent">Most Recent</option>
          </LegalSelect>
        </div>
      </LegalCard>

      {/* Requests List */}
      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <LegalCard key={i}>
              <div className="p-6">
                <LegalSkeleton height={120} />
              </div>
            </LegalCard>
          ))}
        </div>
      ) : filteredRequests.length === 0 ? (
        <LegalCard>
          <LegalEmptyState
            icon={<Sparkles className="w-16 h-16" strokeWidth={1.5} />}
            title="No Feature Requests Found"
            description="Be the first to submit a feature request! Share your ideas to help improve LegalFlow."
            action={
              <LegalButton
                variant="premium"
                leftIcon={<Plus className="w-4 h-4" />}
                onClick={() => setShowNewRequestModal(true)}
              >
                Submit Request
              </LegalButton>
            }
          />
        </LegalCard>
      ) : (
        <div className="space-y-4">
          {filteredRequests.map((request) => {
            const statusInfo = statusConfig[request.status];
            return (
              <LegalCard
                key={request.id}
                className="cursor-pointer hover:shadow-md transition-shadow"
                onClick={() => handleOpenDetail(request)}
              >
                <div className="p-6">
                  <div className="flex items-start gap-4">
                    {/* Vote Button */}
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleVote(request.id);
                      }}
                      className={`flex flex-col items-center gap-1 px-3 py-2 rounded-lg border-2 transition-all ${
                        request.hasVoted
                          ? 'bg-[var(--legal-primary)] border-[var(--legal-primary)] text-white'
                          : 'border-[var(--legal-border)] text-[var(--legal-text-secondary)] hover:border-[var(--legal-primary)] hover:text-[var(--legal-primary)]'
                      }`}
                    >
                      <ThumbsUp className="w-5 h-5" strokeWidth={2} />
                      <span className="text-sm font-semibold">{request.votes}</span>
                    </button>

                    {/* Content */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-4 mb-2">
                        <h3 className="text-lg font-semibold text-[var(--legal-text-primary)]">
                          {request.title}
                        </h3>
                        <LegalBadge variant={statusInfo.variant} className="flex items-center gap-1">
                          {statusInfo.icon}
                          {statusInfo.label}
                        </LegalBadge>
                      </div>
                      <p className="text-sm text-[var(--legal-text-secondary)] mb-3 line-clamp-2">
                        {request.description}
                      </p>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--legal-text-muted)]">
                        <LegalBadge variant="ghost" size="sm">
                          {areaConfig[request.area]}
                        </LegalBadge>
                        <span className="flex items-center gap-1">
                          <MessageSquare className="w-3 h-3" />
                          {request.commentsCount} comments
                        </span>
                        <span>•</span>
                        <span>by {request.submittedBy}</span>
                        <span>•</span>
                        <span>{request.submittedAt.toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </LegalCard>
            );
          })}
        </div>
      )}

      {/* New Request Modal */}
      <LegalModal
        isOpen={showNewRequestModal}
        onClose={() => {
          setShowNewRequestModal(false);
          setNewRequest({ title: '', description: '', area: 'general', attachments: [] });
        }}
        title="Submit Feature Request"
        size="lg"
      >
        <div className="space-y-4">
          <LegalInput
            label="Title"
            placeholder="Brief description of the feature..."
            value={newRequest.title}
            onChange={(e) => setNewRequest({ ...newRequest, title: e.target.value })}
            required
          />
          <LegalTextarea
            label="Description"
            placeholder="Provide details about the feature, why it's needed, and how it would be used..."
            value={newRequest.description}
            onChange={(e) => setNewRequest({ ...newRequest, description: e.target.value })}
            rows={6}
            required
          />
          <LegalSelect
            label="Area"
            value={newRequest.area}
            onChange={(e) => setNewRequest({ ...newRequest, area: e.target.value as FeatureArea })}
          >
            {Object.entries(areaConfig).map(([key, label]) => (
              <option key={key} value={key}>
                {label}
              </option>
            ))}
          </LegalSelect>

          {/* File Attachments */}
          <div>
            <label className="block text-sm font-medium text-[var(--legal-text-primary)] mb-2">
              Attachments (Optional)
            </label>
            <div className="space-y-2">
              <label className="flex items-center justify-center px-4 py-3 border-2 border-dashed border-[var(--legal-border)] rounded-lg cursor-pointer hover:border-[var(--legal-primary)] hover:bg-[var(--legal-bg-hover)] transition-colors">
                <Paperclip className="w-4 h-4 mr-2 text-[var(--legal-text-muted)]" />
                <span className="text-sm text-[var(--legal-text-secondary)]">
                  Add screenshots (PNG, JPG, GIF, WebP - max 5MB each)
                </span>
                <input
                  type="file"
                  multiple
                  accept="image/*"
                  className="hidden"
                  onChange={handleFileAttachment}
                />
              </label>

              {newRequest.attachments.length > 0 && (
                <div className="space-y-2">
                  {newRequest.attachments.map((file, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between px-3 py-2 bg-[var(--legal-bg-hover)] rounded-lg"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <Paperclip className="w-4 h-4 text-[var(--legal-text-muted)] flex-shrink-0" />
                        <span className="text-sm text-[var(--legal-text-primary)] truncate">
                          {file.name}
                        </span>
                        <span className="text-xs text-[var(--legal-text-muted)] flex-shrink-0">
                          ({(file.size / 1024).toFixed(1)} KB)
                        </span>
                      </div>
                      <button
                        onClick={() => removeAttachment(index)}
                        className="p-1 hover:bg-[var(--legal-bg)] rounded transition-colors"
                      >
                        <X className="w-4 h-4 text-[var(--legal-text-muted)]" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div className="flex gap-3 justify-end pt-4">
            <LegalButton
              variant="secondary"
              onClick={() => {
                setShowNewRequestModal(false);
                setNewRequest({ title: '', description: '', area: 'general', attachments: [] });
              }}
              disabled={isSaving}
            >
              Cancel
            </LegalButton>
            <LegalButton
              variant="premium"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={handleSubmitRequest}
              disabled={!newRequest.title.trim() || !newRequest.description.trim() || isSaving}
              loading={isSaving}
            >
              Submit Request
            </LegalButton>
          </div>
        </div>
      </LegalModal>

      {/* Request Detail Modal */}
      {selectedRequest && (
        <LegalModal
          isOpen={!!selectedRequest}
          onClose={handleCloseDetail}
          title={selectedRequest.title}
          size="xl"
        >
          <div className="space-y-6">
            {/* Header Actions */}
            <div className="flex items-center justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-3 flex-wrap">
                <LegalBadge
                  variant={statusConfig[selectedRequest.status].variant}
                  className="flex items-center gap-1"
                >
                  {statusConfig[selectedRequest.status].icon}
                  {statusConfig[selectedRequest.status].label}
                </LegalBadge>
                <LegalBadge variant="ghost">{areaConfig[selectedRequest.area]}</LegalBadge>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleVote(selectedRequest.id);
                  }}
                  disabled={isVoting === selectedRequest.id}
                  className={`flex items-center gap-1 px-3 py-1 rounded-lg border-2 text-sm font-medium transition-all disabled:opacity-50 ${
                    selectedRequest.hasVoted
                      ? 'bg-[var(--legal-primary)] border-[var(--legal-primary)] text-white'
                      : 'border-[var(--legal-border)] text-[var(--legal-text-secondary)] hover:border-[var(--legal-primary)] hover:text-[var(--legal-primary)]'
                  }`}
                >
                  <ThumbsUp className="w-4 h-4" />
                  {selectedRequest.votes} votes
                </button>
              </div>

              {/* Admin Actions */}
              {isAdmin && (
                <div className="flex gap-2">
                  <LegalButton
                    variant="ghost"
                    size="sm"
                    leftIcon={<Shield className="w-4 h-4" />}
                    onClick={() => setShowAdminModal(true)}
                  >
                    Update Status
                  </LegalButton>
                  <LegalButton
                    variant="ghost"
                    size="sm"
                    leftIcon={<Trash2 className="w-4 h-4" />}
                    onClick={() => handleDeleteRequest(selectedRequest.id)}
                    disabled={isSaving}
                  >
                    Delete
                  </LegalButton>
                </div>
              )}
            </div>

            {/* Description */}
            <div>
              <h4 className="text-sm font-semibold text-[var(--legal-text-primary)] mb-2">
                Description
              </h4>
              <p className="text-sm text-[var(--legal-text-primary)] whitespace-pre-wrap">
                {selectedRequest.description}
              </p>
            </div>

            {/* Attachments */}
            {selectedRequest.attachments && selectedRequest.attachments.length > 0 && (
              <div>
                <h4 className="text-sm font-semibold text-[var(--legal-text-primary)] mb-2">
                  Attachments
                </h4>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {selectedRequest.attachments.map((attachment) => (
                    <a
                      key={attachment.id}
                      href={attachment.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="relative group aspect-video bg-[var(--legal-bg-hover)] rounded-lg overflow-hidden border border-[var(--legal-border)] hover:border-[var(--legal-primary)] transition-colors"
                    >
                      <img
                        src={attachment.url}
                        alt={attachment.name}
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <span className="text-white text-xs truncate px-2">
                          {attachment.name}
                        </span>
                      </div>
                    </a>
                  ))}
                </div>
              </div>
            )}

            {/* Metadata */}
            <div className="pt-4 border-t border-[var(--legal-border)] text-xs text-[var(--legal-text-muted)] space-y-1">
              <p>
                Submitted by {selectedRequest.submittedBy} on{' '}
                {selectedRequest.submittedAt.toLocaleDateString()}
              </p>
              <p>Last updated {selectedRequest.updatedAt.toLocaleDateString()}</p>
              {selectedRequest.duplicateOfId && (
                <p className="flex items-center gap-1 text-[var(--legal-warning)]">
                  <Link2 className="w-3 h-3" />
                  Marked as duplicate of #{selectedRequest.duplicateOfId}
                </p>
              )}
            </div>

            {/* Comments Section */}
            <div className="border-t border-[var(--legal-border)] pt-4">
              <h4 className="text-sm font-semibold text-[var(--legal-text-primary)] mb-4 flex items-center gap-2">
                <MessageSquare className="w-4 h-4" />
                Comments ({comments.length})
              </h4>

              {/* Comments List */}
              <div className="space-y-4 mb-4">
                {isLoadingComments ? (
                  <LegalSkeleton height={80} count={2} />
                ) : comments.length === 0 ? (
                  <p className="text-sm text-[var(--legal-text-muted)] italic text-center py-4">
                    No comments yet. Be the first to comment!
                  </p>
                ) : (
                  comments.map((comment) => (
                    <div
                      key={comment.id}
                      className={`p-4 rounded-lg ${
                        comment.isAdminNote
                          ? 'bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800'
                          : 'bg-[var(--legal-bg-hover)]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-[var(--legal-text-primary)]">
                            {comment.userName}
                          </span>
                          {comment.userRole === 'admin' && (
                            <LegalBadge variant="info" size="sm">
                              <Shield className="w-3 h-3" />
                              Admin
                            </LegalBadge>
                          )}
                          {comment.isAdminNote && (
                            <LegalBadge variant="info" size="sm">
                              Status Update
                            </LegalBadge>
                          )}
                        </div>
                        <span className="text-xs text-[var(--legal-text-muted)]">
                          {comment.createdAt.toLocaleDateString()}{' '}
                          {comment.createdAt.toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <p className="text-sm text-[var(--legal-text-primary)] whitespace-pre-wrap">
                        {comment.content}
                      </p>
                    </div>
                  ))
                )}
              </div>

              {/* New Comment Form */}
              <div className="space-y-3">
                <LegalTextarea
                  placeholder="Add a comment..."
                  value={newComment.content}
                  onChange={(e) =>
                    setNewComment({ ...newComment, content: e.target.value })
                  }
                  rows={3}
                />

                {isAdmin && (
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={newComment.isAdminNote}
                      onChange={(e) =>
                        setNewComment({ ...newComment, isAdminNote: e.target.checked })
                      }
                      className="rounded border-[var(--legal-border)]"
                    />
                    <span className="text-[var(--legal-text-secondary)]">
                      Post as admin status update
                    </span>
                  </label>
                )}

                <div className="flex justify-end">
                  <LegalButton
                    variant="primary"
                    leftIcon={<Send className="w-4 h-4" />}
                    onClick={handleSubmitComment}
                    disabled={!newComment.content.trim() || isSaving}
                    loading={isSaving}
                  >
                    Post Comment
                  </LegalButton>
                </div>
              </div>
            </div>
          </div>
        </LegalModal>
      )}

      {/* Admin Status Update Modal */}
      {showAdminModal && selectedRequest && (
        <LegalModal
          isOpen={showAdminModal}
          onClose={() => {
            setShowAdminModal(false);
            setAdminUpdate({ status: '' as FeatureStatus, note: '', duplicateOfId: '' });
          }}
          title="Update Feature Request Status"
          size="md"
        >
          <div className="space-y-4">
            <LegalSelect
              label="Status"
              value={adminUpdate.status}
              onChange={(e) =>
                setAdminUpdate({ ...adminUpdate, status: e.target.value as FeatureStatus })
              }
              required
            >
              <option value="">Select status...</option>
              <option value="under-review">Under Review</option>
              <option value="planned">Planned</option>
              <option value="in-progress">In Progress</option>
              <option value="shipped">Shipped</option>
              <option value="duplicate">Duplicate</option>
            </LegalSelect>

            {adminUpdate.status === 'duplicate' && (
              <LegalInput
                label="Duplicate of Request ID"
                placeholder="Enter the ID of the original request..."
                value={adminUpdate.duplicateOfId}
                onChange={(e) =>
                  setAdminUpdate({ ...adminUpdate, duplicateOfId: e.target.value })
                }
              />
            )}

            <LegalTextarea
              label="Status Update Note (Optional)"
              placeholder="Add a note explaining the status change..."
              value={adminUpdate.note}
              onChange={(e) => setAdminUpdate({ ...adminUpdate, note: e.target.value })}
              rows={4}
              helpText="This will be posted as an admin comment"
            />

            <div className="flex gap-3 justify-end pt-4">
              <LegalButton
                variant="secondary"
                onClick={() => {
                  setShowAdminModal(false);
                  setAdminUpdate({ status: '' as FeatureStatus, note: '', duplicateOfId: '' });
                }}
                disabled={isSaving}
              >
                Cancel
              </LegalButton>
              <LegalButton
                variant="primary"
                leftIcon={<Shield className="w-4 h-4" />}
                onClick={handleAdminUpdate}
                disabled={!adminUpdate.status || isSaving}
                loading={isSaving}
              >
                Update Status
              </LegalButton>
            </div>
          </div>
        </LegalModal>
      )}
    </div>
  );
};
