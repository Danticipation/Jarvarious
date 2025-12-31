// ============================================================================
// Feature Requests & Feedback Types
// ============================================================================

export interface FeatureRequest {
  id?: string;
  title: string;
  description: string;
  area: ProductArea;
  importance: 'nice-to-have' | 'important' | 'critical';
  status: 'under-review' | 'planned' | 'in-progress' | 'shipped' | 'declined';
  votes: number;
  userVoted?: boolean;
  userId?: string;
  userName?: string;
  tags?: string[];
  internalNotes?: string;
  createdAt: Date;
  updatedAt?: Date;
  shippedAt?: Date;
}

export type ProductArea =
  | 'dashboard'
  | 'matters'
  | 'billing'
  | 'documents'
  | 'ai'
  | 'mobile'
  | 'integrations'
  | 'reporting'
  | 'calendar'
  | 'trust-accounting'
  | 'other';

export interface FeatureVote {
  id?: string;
  requestId: string;
  userId: string;
  createdAt: Date;
}

export interface FeatureRequestFormData {
  title: string;
  description: string;
  area: ProductArea;
  importance: 'nice-to-have' | 'important' | 'critical';
}

export interface FeatureRequestsResponse {
  success: boolean;
  data?: {
    requests: FeatureRequest[];
    total: number;
  };
  error?: string;
}

export interface FeatureRequestResponse {
  success: boolean;
  data?: {
    request: FeatureRequest;
  };
  error?: string;
}

export interface VoteResponse {
  success: boolean;
  data?: {
    voted: boolean;
    newVoteCount: number;
  };
  error?: string;
}

export interface FeatureRequestFilters {
  status?: FeatureRequest['status'][];
  area?: ProductArea[];
  importance?: FeatureRequest['importance'][];
  sortBy?: 'votes' | 'recent' | 'status';
  search?: string;
}
