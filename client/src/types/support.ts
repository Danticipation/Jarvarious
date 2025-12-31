// ============================================================================
// Support & Help Types
// ============================================================================

export interface SupportMessage {
  id: string;
  role: 'user' | 'assistant' | 'system';
  content: string;
  timestamp: Date;
  citations?: Citation[];
  actions?: SupportAction[];
  context?: SupportContext;
}

export interface Citation {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  url?: string;
  relevance?: number;
}

export interface SupportAction {
  type: 'navigate' | 'openModal' | 'runChecklist' | 'createTicket';
  label: string;
  description?: string;
  payload: {
    route?: string;
    modalId?: string;
    checklistItems?: string[];
    ticketData?: Partial<SupportTicket>;
  };
}

export interface SupportContext {
  // Route & Navigation
  currentRoute: string;
  screenName: string;

  // Entity Context
  matterId?: string;
  clientId?: string;
  documentId?: string;

  // UI State
  theme: 'light' | 'dark';
  dataMode: 'demo' | 'live';

  // Errors
  recentErrors?: ErrorContext[];

  // Environment
  appVersion?: string;
  buildSha?: string;
  userAgent?: string;
}

export interface ErrorContext {
  message: string;
  code?: string;
  timestamp: Date;
  route: string;
  stack?: string;
}

export interface SupportTicket {
  id?: string;
  status: 'open' | 'in_progress' | 'resolved' | 'closed';
  priority: 'low' | 'medium' | 'high' | 'critical';
  userId?: string;
  orgId?: string;
  title: string;
  summary: string;
  reproductionSteps?: string;
  expectedBehavior?: string;
  actualBehavior?: string;
  route?: string;
  errorCode?: string;
  transcript?: SupportMessage[];
  context?: SupportContext;
  createdAt: Date;
  updatedAt?: Date;
  resolvedAt?: Date;
}

export interface KBArticle {
  id?: string;
  title: string;
  slug: string;
  body: string;
  excerpt?: string;
  tags: string[];
  productArea: string;
  status: 'draft' | 'published' | 'archived';
  createdAt: Date;
  updatedAt: Date;
}

export interface ChatResponse {
  success: boolean;
  data?: {
    assistantMessage: SupportMessage;
    citations: Citation[];
    actions: SupportAction[];
    suggestEscalation?: boolean;
  };
  error?: string;
}

export interface KBSearchResponse {
  success: boolean;
  data?: {
    articles: KBArticle[];
    total: number;
  };
  error?: string;
}

export interface TicketCreationResponse {
  success: boolean;
  data?: {
    ticket: SupportTicket;
    ticketId: string;
  };
  error?: string;
}

// Quick action types
export interface QuickAction {
  id: string;
  label: string;
  prompt: string;
  icon?: string;
  category: 'help' | 'troubleshoot' | 'billing' | 'data' | 'bug';
}

// Feedback resolution tracking
export interface ResolutionFeedback {
  messageId: string;
  resolved: boolean;
  escalated: boolean;
  topicTags?: string[];
  comment?: string;
  timestamp: Date;
}
