/**
 * LegalFlow - Feature Requests Page
 * Submit, vote on, and track feature requests
 */

import React, { useState } from 'react';
import { Plus, ThumbsUp, MessageSquare, Filter, Search, Sparkles, TrendingUp, Clock, CheckCircle, Circle } from 'lucide-react';
import { LegalButton } from '@/components/legal/ui/LegalButton';
import { LegalCard } from '@/components/legal/ui/LegalCard';
import { LegalInput } from '@/components/legal/ui/LegalInput';
import { LegalSelect } from '@/components/legal/ui/LegalSelect';
import { LegalModal } from '@/components/legal/ui/LegalModal';
import { LegalBadge } from '@/components/legal/ui/LegalBadge';
import { LegalEmptyState } from '@/components/legal/ui/LegalEmptyState';
import { LegalTextarea } from '@/components/legal/ui/LegalTextarea';

type FeatureStatus = 'under-review' | 'planned' | 'in-progress' | 'shipped';
type FeatureArea = 'matters' | 'clients' | 'documents' | 'billing' | 'calendar' | 'reports' | 'general';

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
  submittedAt: Date;
  updatedAt: Date;
}

const mockRequests: FeatureRequest[] = [
  {
    id: 'fr1',
    title: 'Custom Report Builder',
    description: 'Allow users to create custom reports with drag-and-drop fields, filters, and visualizations.',
    area: 'reports',
    status: 'planned',
    votes: 47,
    hasVoted: false,
    commentsCount: 12,
    submittedBy: 'Sarah Johnson',
    submittedAt: new Date('2025-01-10'),
    updatedAt: new Date('2025-01-15'),
  },
  {
    id: 'fr2',
    title: 'Mobile App for iOS and Android',
    description: 'Native mobile app to access matters, clients, and time tracking on the go.',
    area: 'general',
    status: 'under-review',
    votes: 89,
    hasVoted: true,
    commentsCount: 24,
    submittedBy: 'Michael Chen',
    submittedAt: new Date('2025-01-05'),
    updatedAt: new Date('2025-01-20'),
  },
  {
    id: 'fr3',
    title: 'Document OCR and Auto-Tagging',
    description: 'Automatically extract text from scanned documents and suggest metadata tags using AI.',
    area: 'documents',
    status: 'in-progress',
    votes: 34,
    hasVoted: false,
    commentsCount: 8,
    submittedBy: 'Emily Davis',
    submittedAt: new Date('2024-12-20'),
    updatedAt: new Date('2025-01-22'),
  },
];

export const FeatureRequestsPage: React.FC = () => {
  const [requests, setRequests] = useState<FeatureRequest[]>(mockRequests);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<FeatureStatus | 'all'>('all');
  const [areaFilter, setAreaFilter] = useState<FeatureArea | 'all'>('all');
  const [sortBy, setSortBy] = useState<'votes' | 'recent'>('votes');
  const [showNewRequestModal, setShowNewRequestModal] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<FeatureRequest | null>(null);

  const [newRequest, setNewRequest] = useState({
    title: '',
    description: '',
    area: 'general' as FeatureArea,
  });

  const statusConfig: Record<FeatureStatus, { label: string; icon: React.ReactNode; variant: 'default' | 'info' | 'warning' | 'success' }> = {
    'under-review': { label: 'Under Review', icon: <Circle className="w-3 h-3" />, variant: 'info' },
    'planned': { label: 'Planned', icon: <Clock className="w-3 h-3" />, variant: 'warning' },
    'in-progress': { label: 'In Progress', icon: <TrendingUp className="w-3 h-3" />, variant: 'default' },
    'shipped': { label: 'Shipped', icon: <CheckCircle className="w-3 h-3" />, variant: 'success' },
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

  const handleVote = (requestId: string) => {
    setRequests(prev =>
      prev.map(req =>
        req.id === requestId
          ? { ...req, votes: req.hasVoted ? req.votes - 1 : req.votes + 1, hasVoted: !req.hasVoted }
          : req
      )
    );
  };

  const handleSubmitRequest = () => {
    if (!newRequest.title || !newRequest.description) return;

    const request: FeatureRequest = {
      id: `fr${requests.length + 1}`,
      title: newRequest.title,
      description: newRequest.description,
      area: newRequest.area,
      status: 'under-review',
      votes: 1,
      hasVoted: true,
      commentsCount: 0,
      submittedBy: 'You',
      submittedAt: new Date(),
      updatedAt: new Date(),
    };

    setRequests(prev => [request, ...prev]);
    setNewRequest({ title: '', description: '', area: 'general' });
    setShowNewRequestModal(false);
  };

  const filteredRequests = requests
    .filter(req => {
      if (statusFilter !== 'all' && req.status !== statusFilter) return false;
      if (areaFilter !== 'all' && req.area !== areaFilter) return false;
      if (searchQuery && !req.title.toLowerCase().includes(searchQuery.toLowerCase()) && !req.description.toLowerCase().includes(searchQuery.toLowerCase())) return false;
      return true;
    })
    .sort((a, b) => {
      if (sortBy === 'votes') return b.votes - a.votes;
      return b.updatedAt.getTime() - a.updatedAt.getTime();
    });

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
      {filteredRequests.length === 0 ? (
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
                onClick={() => setSelectedRequest(request)}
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
        onClose={() => setShowNewRequestModal(false)}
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
              <option key={key} value={key}>{label}</option>
            ))}
          </LegalSelect>
          <div className="flex gap-3 justify-end pt-4">
            <LegalButton variant="secondary" onClick={() => setShowNewRequestModal(false)}>
              Cancel
            </LegalButton>
            <LegalButton
              variant="premium"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={handleSubmitRequest}
              disabled={!newRequest.title || !newRequest.description}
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
          onClose={() => setSelectedRequest(null)}
          title={selectedRequest.title}
          size="lg"
        >
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <LegalBadge variant={statusConfig[selectedRequest.status].variant} className="flex items-center gap-1">
                {statusConfig[selectedRequest.status].icon}
                {statusConfig[selectedRequest.status].label}
              </LegalBadge>
              <LegalBadge variant="ghost">{areaConfig[selectedRequest.area]}</LegalBadge>
              <button
                onClick={() => handleVote(selectedRequest.id)}
                className={`flex items-center gap-1 px-3 py-1 rounded-lg border-2 text-sm font-medium transition-all ${
                  selectedRequest.hasVoted
                    ? 'bg-[var(--legal-primary)] border-[var(--legal-primary)] text-white'
                    : 'border-[var(--legal-border)] text-[var(--legal-text-secondary)] hover:border-[var(--legal-primary)] hover:text-[var(--legal-primary)]'
                }`}
              >
                <ThumbsUp className="w-4 h-4" />
                {selectedRequest.votes} votes
              </button>
            </div>
            <p className="text-sm text-[var(--legal-text-primary)]">{selectedRequest.description}</p>
            <div className="pt-4 border-t border-[var(--legal-border)] text-xs text-[var(--legal-text-muted)]">
              <p>Submitted by {selectedRequest.submittedBy} on {selectedRequest.submittedAt.toLocaleDateString()}</p>
              <p>Last updated {selectedRequest.updatedAt.toLocaleDateString()}</p>
            </div>
            <div className="pt-4">
              <h4 className="text-sm font-semibold text-[var(--legal-text-primary)] mb-2 flex items-center gap-2">
                <MessageSquare className="w-4 h-4" />
                Comments ({selectedRequest.commentsCount})
              </h4>
              <p className="text-sm text-[var(--legal-text-muted)] italic">
                Comment functionality coming soon...
              </p>
            </div>
          </div>
        </LegalModal>
      )}
    </div>
  );
};
