import Airtable from 'airtable';

// Initialize Airtable
const base = new Airtable({
  apiKey: process.env.AIRTABLE_API_KEY
}).base(process.env.COMMAND_CENTER_BASE_ID!);

// ============================================================================
// Type Definitions
// ============================================================================

export interface UserPresence {
  id: string;
  userId: string;
  status: PresenceStatus;
  statusMessage?: string;
  lastSeen: string;
  currentDocument?: string;
  currentView?: string;
  isTyping: boolean;
  device: DeviceInfo;
  location?: GeoLocation;
  updatedAt: string;
}

export type PresenceStatus = 'online' | 'away' | 'busy' | 'offline';

export interface DeviceInfo {
  type: 'desktop' | 'mobile' | 'tablet';
  browser: string;
  os: string;
  ip: string;
}

export interface GeoLocation {
  country: string;
  city: string;
  timezone: string;
}

export interface CollaborativeDocument {
  id: string;
  documentId: string;
  type: DocumentType;
  title: string;
  content: any;
  version: number;
  activeUsers: string[];
  locks: DocumentLock[];
  comments: Comment[];
  changeHistory: Change[];
  createdBy: string;
  createdAt: string;
  lastModifiedAt: string;
}

export type DocumentType = 'text' | 'spreadsheet' | 'presentation' | 'canvas' | 'code';

export interface DocumentLock {
  id: string;
  documentId: string;
  section: string; // which part of document is locked
  lockedBy: string;
  lockedAt: string;
  expiresAt: string;
  isActive: boolean;
}

export interface Comment {
  id: string;
  documentId: string;
  userId: string;
  content: string;
  position?: CommentPosition;
  parentId?: string; // for threaded comments
  mentions: string[];
  reactions: Reaction[];
  isResolved: boolean;
  createdAt: string;
  resolvedBy?: string;
  resolvedAt?: string;
}

export interface CommentPosition {
  line?: number;
  column?: number;
  element?: string;
  coordinates?: { x: number; y: number };
}

export interface Reaction {
  userId: string;
  emoji: string;
  timestamp: string;
}

export interface Change {
  id: string;
  documentId: string;
  version: number;
  userId: string;
  operation: ChangeOperation;
  data: any;
  timestamp: string;
}

export type ChangeOperation = 'insert' | 'delete' | 'update' | 'move';

export interface CollaborationRoom {
  id: string;
  name: string;
  type: RoomType;
  documentId?: string;
  participants: RoomParticipant[];
  activeParticipants: string[];
  settings: RoomSettings;
  createdBy: string;
  createdAt: string;
  lastActivityAt: string;
}

export type RoomType = 'document' | 'meeting' | 'chat' | 'whiteboard';

export interface RoomParticipant {
  userId: string;
  role: ParticipantRole;
  permissions: string[];
  joinedAt: string;
  isActive: boolean;
}

export type ParticipantRole = 'owner' | 'editor' | 'viewer' | 'commenter';

export interface RoomSettings {
  allowAnonymous: boolean;
  requireApproval: boolean;
  maxParticipants: number;
  enableChat: boolean;
  enableVoice: boolean;
  enableVideo: boolean;
  enableScreenShare: boolean;
}

export interface Cursor {
  id: string;
  userId: string;
  documentId: string;
  position: CursorPosition;
  selection?: Selection;
  color: string;
  updatedAt: string;
}

export interface CursorPosition {
  line: number;
  column: number;
  element?: string;
}

export interface Selection {
  start: CursorPosition;
  end: CursorPosition;
}

export interface CollaborationActivity {
  id: string;
  roomId: string;
  userId: string;
  action: ActivityAction;
  metadata: Record<string, any>;
  timestamp: string;
}

export type ActivityAction =
  | 'joined'
  | 'left'
  | 'edited'
  | 'commented'
  | 'locked'
  | 'unlocked'
  | 'shared'
  | 'mentioned';

// ============================================================================
// Collaboration Service
// ============================================================================

class CollaborationService {
  private base = base;
  private presenceCache: Map<string, UserPresence> = new Map();

  // ==========================================================================
  // User Presence Management
  // ==========================================================================

  async updatePresence(params: {
    userId: string;
    status: PresenceStatus;
    statusMessage?: string;
    currentDocument?: string;
    currentView?: string;
    isTyping?: boolean;
    device: DeviceInfo;
    location?: GeoLocation;
  }): Promise<UserPresence> {
    const now = new Date().toISOString();

    // Check if presence exists
    const existing = await this.base('UserPresence')
      .select({
        filterByFormula: `{userId} = '${params.userId}'`,
        maxRecords: 1
      })
      .all();

    const presenceData = {
      userId: params.userId,
      status: params.status,
      statusMessage: params.statusMessage,
      lastSeen: now,
      currentDocument: params.currentDocument,
      currentView: params.currentView,
      isTyping: params.isTyping || false,
      device: JSON.stringify(params.device),
      location: params.location ? JSON.stringify(params.location) : undefined,
      updatedAt: now
    };

    let record;
    if (existing.length > 0) {
      record = await this.base('UserPresence').update(existing[0].id, presenceData);
    } else {
      record = await this.base('UserPresence').create(presenceData);
    }

    const presence = this.formatPresenceRecord(record);
    this.presenceCache.set(params.userId, presence);
    return presence;
  }

  async getPresence(userId: string): Promise<UserPresence | null> {
    // Check cache first
    if (this.presenceCache.has(userId)) {
      return this.presenceCache.get(userId)!;
    }

    const records = await this.base('UserPresence')
      .select({
        filterByFormula: `{userId} = '${userId}'`,
        maxRecords: 1
      })
      .all();

    if (records.length === 0) return null;

    const presence = this.formatPresenceRecord(records[0]);
    this.presenceCache.set(userId, presence);
    return presence;
  }

  async listPresence(params?: {
    status?: PresenceStatus;
    document?: string;
  }): Promise<UserPresence[]> {
    const filters: string[] = [];
    if (params?.status) filters.push(`{status} = '${params.status}'`);
    if (params?.document) filters.push(`{currentDocument} = '${params.document}'`);

    const filterFormula = filters.length > 0 ? `AND(${filters.join(', ')})` : undefined;

    const records = await this.base('UserPresence')
      .select({
        filterByFormula,
        sort: [{ field: 'lastSeen', direction: 'desc' }]
      })
      .all();

    return records.map(record => this.formatPresenceRecord(record));
  }

  // ==========================================================================
  // Collaborative Documents
  // ==========================================================================

  async createDocument(params: {
    documentId: string;
    type: DocumentType;
    title: string;
    content: any;
    createdBy: string;
  }): Promise<CollaborativeDocument> {
    const now = new Date().toISOString();

    const record = await this.base('CollaborativeDocuments').create({
      documentId: params.documentId,
      type: params.type,
      title: params.title,
      content: JSON.stringify(params.content),
      version: 1,
      activeUsers: [],
      locks: [],
      comments: [],
      changeHistory: [],
      createdBy: params.createdBy,
      createdAt: now,
      lastModifiedAt: now
    });

    return this.formatDocumentRecord(record);
  }

  async getDocument(documentId: string): Promise<CollaborativeDocument | null> {
    const records = await this.base('CollaborativeDocuments')
      .select({
        filterByFormula: `{documentId} = '${documentId}'`,
        maxRecords: 1
      })
      .all();

    return records.length > 0 ? this.formatDocumentRecord(records[0]) : null;
  }

  async updateDocument(params: {
    documentId: string;
    content?: any;
    userId: string;
  }): Promise<CollaborativeDocument> {
    const doc = await this.getDocument(params.documentId);
    if (!doc) throw new Error('Document not found');

    const newVersion = doc.version + 1;
    const now = new Date().toISOString();

    // Create change record
    if (params.content) {
      const change: Change = {
        id: `chg_${Date.now()}`,
        documentId: params.documentId,
        version: newVersion,
        userId: params.userId,
        operation: 'update',
        data: params.content,
        timestamp: now
      };
      doc.changeHistory.push(change);
    }

    const updateData: any = {
      version: newVersion,
      changeHistory: JSON.stringify(doc.changeHistory),
      lastModifiedAt: now
    };

    if (params.content) {
      updateData.content = JSON.stringify(params.content);
    }

    const record = await this.base('CollaborativeDocuments').update(doc.id, updateData);
    return this.formatDocumentRecord(record);
  }

  async joinDocument(documentId: string, userId: string): Promise<CollaborativeDocument> {
    const doc = await this.getDocument(documentId);
    if (!doc) throw new Error('Document not found');

    if (!doc.activeUsers.includes(userId)) {
      doc.activeUsers.push(userId);
      const record = await this.base('CollaborativeDocuments').update(doc.id, {
        activeUsers: doc.activeUsers
      });
      return this.formatDocumentRecord(record);
    }

    return doc;
  }

  async leaveDocument(documentId: string, userId: string): Promise<CollaborativeDocument> {
    const doc = await this.getDocument(documentId);
    if (!doc) throw new Error('Document not found');

    doc.activeUsers = doc.activeUsers.filter(id => id !== userId);
    const record = await this.base('CollaborativeDocuments').update(doc.id, {
      activeUsers: doc.activeUsers
    });
    return this.formatDocumentRecord(record);
  }

  // ==========================================================================
  // Document Locking
  // ==========================================================================

  async acquireLock(params: {
    documentId: string;
    section: string;
    userId: string;
    duration?: number; // seconds
  }): Promise<DocumentLock> {
    const doc = await this.getDocument(params.documentId);
    if (!doc) throw new Error('Document not found');

    // Check if section is already locked
    const existingLock = doc.locks.find(
      lock => lock.section === params.section && lock.isActive
    );

    if (existingLock) {
      throw new Error('Section is already locked');
    }

    const now = new Date();
    const duration = params.duration || 300; // 5 minutes default
    const expiresAt = new Date(now.getTime() + duration * 1000);

    const lock: DocumentLock = {
      id: `lock_${Date.now()}`,
      documentId: params.documentId,
      section: params.section,
      lockedBy: params.userId,
      lockedAt: now.toISOString(),
      expiresAt: expiresAt.toISOString(),
      isActive: true
    };

    doc.locks.push(lock);

    await this.base('CollaborativeDocuments').update(doc.id, {
      locks: JSON.stringify(doc.locks)
    });

    return lock;
  }

  async releaseLock(documentId: string, lockId: string): Promise<void> {
    const doc = await this.getDocument(documentId);
    if (!doc) throw new Error('Document not found');

    doc.locks = doc.locks.map(lock =>
      lock.id === lockId ? { ...lock, isActive: false } : lock
    );

    await this.base('CollaborativeDocuments').update(doc.id, {
      locks: JSON.stringify(doc.locks)
    });
  }

  // ==========================================================================
  // Comments & Annotations
  // ==========================================================================

  async addComment(params: {
    documentId: string;
    userId: string;
    content: string;
    position?: CommentPosition;
    parentId?: string;
    mentions?: string[];
  }): Promise<Comment> {
    const doc = await this.getDocument(params.documentId);
    if (!doc) throw new Error('Document not found');

    const comment: Comment = {
      id: `cmt_${Date.now()}`,
      documentId: params.documentId,
      userId: params.userId,
      content: params.content,
      position: params.position,
      parentId: params.parentId,
      mentions: params.mentions || [],
      reactions: [],
      isResolved: false,
      createdAt: new Date().toISOString()
    };

    doc.comments.push(comment);

    await this.base('CollaborativeDocuments').update(doc.id, {
      comments: JSON.stringify(doc.comments)
    });

    return comment;
  }

  async resolveComment(documentId: string, commentId: string, userId: string): Promise<Comment> {
    const doc = await this.getDocument(documentId);
    if (!doc) throw new Error('Document not found');

    doc.comments = doc.comments.map(comment =>
      comment.id === commentId
        ? {
            ...comment,
            isResolved: true,
            resolvedBy: userId,
            resolvedAt: new Date().toISOString()
          }
        : comment
    );

    await this.base('CollaborativeDocuments').update(doc.id, {
      comments: JSON.stringify(doc.comments)
    });

    const resolved = doc.comments.find(c => c.id === commentId);
    if (!resolved) throw new Error('Comment not found');
    return resolved;
  }

  async addReaction(params: {
    documentId: string;
    commentId: string;
    userId: string;
    emoji: string;
  }): Promise<Comment> {
    const doc = await this.getDocument(params.documentId);
    if (!doc) throw new Error('Document not found');

    doc.comments = doc.comments.map(comment => {
      if (comment.id === params.commentId) {
        comment.reactions.push({
          userId: params.userId,
          emoji: params.emoji,
          timestamp: new Date().toISOString()
        });
      }
      return comment;
    });

    await this.base('CollaborativeDocuments').update(doc.id, {
      comments: JSON.stringify(doc.comments)
    });

    const updated = doc.comments.find(c => c.id === params.commentId);
    if (!updated) throw new Error('Comment not found');
    return updated;
  }

  // ==========================================================================
  // Collaboration Rooms
  // ==========================================================================

  async createRoom(params: {
    name: string;
    type: RoomType;
    documentId?: string;
    createdBy: string;
    settings?: Partial<RoomSettings>;
  }): Promise<CollaborationRoom> {
    const now = new Date().toISOString();

    const defaultSettings: RoomSettings = {
      allowAnonymous: false,
      requireApproval: false,
      maxParticipants: 50,
      enableChat: true,
      enableVoice: false,
      enableVideo: false,
      enableScreenShare: false
    };

    const record = await this.base('CollaborationRooms').create({
      name: params.name,
      type: params.type,
      documentId: params.documentId,
      participants: JSON.stringify([{
        userId: params.createdBy,
        role: 'owner',
        permissions: ['all'],
        joinedAt: now,
        isActive: true
      }]),
      activeParticipants: [params.createdBy],
      settings: JSON.stringify({ ...defaultSettings, ...params.settings }),
      createdBy: params.createdBy,
      createdAt: now,
      lastActivityAt: now
    });

    return this.formatRoomRecord(record);
  }

  async joinRoom(roomId: string, userId: string, role: ParticipantRole = 'viewer'): Promise<CollaborationRoom> {
    const records = await this.base('CollaborationRooms').select({
      filterByFormula: `RECORD_ID() = '${roomId}'`,
      maxRecords: 1
    }).all();

    if (records.length === 0) throw new Error('Room not found');

    const room = this.formatRoomRecord(records[0]);

    // Check if already participant
    const existingParticipant = room.participants.find(p => p.userId === userId);

    if (!existingParticipant) {
      room.participants.push({
        userId,
        role,
        permissions: this.getRolePermissions(role),
        joinedAt: new Date().toISOString(),
        isActive: true
      });
    } else {
      // Reactivate if inactive
      room.participants = room.participants.map(p =>
        p.userId === userId ? { ...p, isActive: true } : p
      );
    }

    if (!room.activeParticipants.includes(userId)) {
      room.activeParticipants.push(userId);
    }

    const updated = await this.base('CollaborationRooms').update(roomId, {
      participants: JSON.stringify(room.participants),
      activeParticipants: room.activeParticipants,
      lastActivityAt: new Date().toISOString()
    });

    return this.formatRoomRecord(updated);
  }

  async leaveRoom(roomId: string, userId: string): Promise<void> {
    const records = await this.base('CollaborationRooms').select({
      filterByFormula: `RECORD_ID() = '${roomId}'`,
      maxRecords: 1
    }).all();

    if (records.length === 0) throw new Error('Room not found');

    const room = this.formatRoomRecord(records[0]);
    room.activeParticipants = room.activeParticipants.filter(id => id !== userId);

    await this.base('CollaborationRooms').update(roomId, {
      activeParticipants: room.activeParticipants,
      lastActivityAt: new Date().toISOString()
    });
  }

  async listRooms(params?: { type?: RoomType; userId?: string }): Promise<CollaborationRoom[]> {
    const filters: string[] = [];
    if (params?.type) filters.push(`{type} = '${params.type}'`);

    const filterFormula = filters.length > 0 ? `AND(${filters.join(', ')})` : undefined;

    const records = await this.base('CollaborationRooms')
      .select({
        filterByFormula,
        sort: [{ field: 'lastActivityAt', direction: 'desc' }]
      })
      .all();

    let rooms = records.map(record => this.formatRoomRecord(record));

    // Filter by userId if specified
    if (params?.userId) {
      rooms = rooms.filter(room =>
        room.participants.some(p => p.userId === params.userId && p.isActive)
      );
    }

    return rooms;
  }

  // ==========================================================================
  // Cursor Tracking
  // ==========================================================================

  async updateCursor(params: {
    userId: string;
    documentId: string;
    position: CursorPosition;
    selection?: Selection;
  }): Promise<Cursor> {
    const color = this.generateUserColor(params.userId);
    const now = new Date().toISOString();

    const cursor: Cursor = {
      id: `cur_${params.userId}`,
      userId: params.userId,
      documentId: params.documentId,
      position: params.position,
      selection: params.selection,
      color,
      updatedAt: now
    };

    // Store in cache (in production, use Redis)
    // For now, just return the cursor object

    return cursor;
  }

  // ==========================================================================
  // Activity Logging
  // ==========================================================================

  async logActivity(params: {
    roomId: string;
    userId: string;
    action: ActivityAction;
    metadata?: Record<string, any>;
  }): Promise<CollaborationActivity> {
    const record = await this.base('CollaborationActivities').create({
      roomId: params.roomId,
      userId: params.userId,
      action: params.action,
      metadata: JSON.stringify(params.metadata || {}),
      timestamp: new Date().toISOString()
    });

    return this.formatActivityRecord(record);
  }

  async getActivities(roomId: string, limit: number = 50): Promise<CollaborationActivity[]> {
    const records = await this.base('CollaborationActivities')
      .select({
        filterByFormula: `{roomId} = '${roomId}'`,
        maxRecords: limit,
        sort: [{ field: 'timestamp', direction: 'desc' }]
      })
      .all();

    return records.map(record => this.formatActivityRecord(record));
  }

  // ==========================================================================
  // Helper Methods
  // ==========================================================================

  private getRolePermissions(role: ParticipantRole): string[] {
    const permissions: Record<ParticipantRole, string[]> = {
      owner: ['all'],
      editor: ['read', 'write', 'comment', 'share'],
      viewer: ['read'],
      commenter: ['read', 'comment']
    };
    return permissions[role];
  }

  private generateUserColor(userId: string): string {
    const colors = [
      '#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8',
      '#F7DC6F', '#BB8FCE', '#85C1E2', '#F8B195', '#C06C84'
    ];
    const hash = userId.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
    return colors[hash % colors.length];
  }

  private formatPresenceRecord(record: any): UserPresence {
    return {
      id: record.id,
      userId: record.fields.userId,
      status: record.fields.status,
      statusMessage: record.fields.statusMessage,
      lastSeen: record.fields.lastSeen,
      currentDocument: record.fields.currentDocument,
      currentView: record.fields.currentView,
      isTyping: record.fields.isTyping || false,
      device: JSON.parse(record.fields.device || '{}'),
      location: record.fields.location ? JSON.parse(record.fields.location) : undefined,
      updatedAt: record.fields.updatedAt
    };
  }

  private formatDocumentRecord(record: any): CollaborativeDocument {
    return {
      id: record.id,
      documentId: record.fields.documentId,
      type: record.fields.type,
      title: record.fields.title,
      content: JSON.parse(record.fields.content || '{}'),
      version: record.fields.version,
      activeUsers: record.fields.activeUsers || [],
      locks: JSON.parse(record.fields.locks || '[]'),
      comments: JSON.parse(record.fields.comments || '[]'),
      changeHistory: JSON.parse(record.fields.changeHistory || '[]'),
      createdBy: record.fields.createdBy,
      createdAt: record.fields.createdAt,
      lastModifiedAt: record.fields.lastModifiedAt
    };
  }

  private formatRoomRecord(record: any): CollaborationRoom {
    return {
      id: record.id,
      name: record.fields.name,
      type: record.fields.type,
      documentId: record.fields.documentId,
      participants: JSON.parse(record.fields.participants || '[]'),
      activeParticipants: record.fields.activeParticipants || [],
      settings: JSON.parse(record.fields.settings || '{}'),
      createdBy: record.fields.createdBy,
      createdAt: record.fields.createdAt,
      lastActivityAt: record.fields.lastActivityAt
    };
  }

  private formatActivityRecord(record: any): CollaborationActivity {
    return {
      id: record.id,
      roomId: record.fields.roomId,
      userId: record.fields.userId,
      action: record.fields.action,
      metadata: JSON.parse(record.fields.metadata || '{}'),
      timestamp: record.fields.timestamp
    };
  }
}

export const collaborationService = new CollaborationService();
