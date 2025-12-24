import Airtable from 'airtable';

// ============================================================================
// Types and Interfaces
// ============================================================================

export type DocumentStatus = 'draft' | 'published' | 'archived' | 'deleted';
export type FileType =
  | 'document'
  | 'spreadsheet'
  | 'presentation'
  | 'image'
  | 'video'
  | 'audio'
  | 'pdf'
  | 'archive'
  | 'other';
export type AccessLevel = 'public' | 'private' | 'restricted';
export type Permission = 'view' | 'comment' | 'edit' | 'admin';

export interface Document {
  id: string;
  name: string;
  description?: string;
  fileType: FileType;
  mimeType: string;
  size: number; // bytes
  url: string;
  thumbnailUrl?: string;
  status: DocumentStatus;
  folderId?: string;
  tags: string[];
  version: number;
  checksum: string;
  uploadedBy: string;
  accessLevel: AccessLevel;
  permissions: DocumentPermission[];
  metadata: DocumentMetadata;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string;
}

export interface DocumentPermission {
  userId: string;
  permission: Permission;
  grantedBy: string;
  grantedAt: string;
}

export interface DocumentMetadata {
  width?: number;
  height?: number;
  duration?: number; // seconds
  pageCount?: number;
  author?: string;
  title?: string;
  subject?: string;
  keywords?: string[];
  customFields?: Record<string, any>;
}

export interface Folder {
  id: string;
  name: string;
  description?: string;
  parentId?: string;
  path: string;
  color?: string;
  icon?: string;
  accessLevel: AccessLevel;
  permissions: DocumentPermission[];
  createdBy: string;
  createdAt: string;
  updatedAt: string;
}

export interface DocumentVersion {
  id: string;
  documentId: string;
  version: number;
  url: string;
  size: number;
  checksum: string;
  changes?: string;
  createdBy: string;
  createdAt: string;
}

export interface ShareLink {
  id: string;
  documentId: string;
  token: string;
  expiresAt?: string;
  maxDownloads?: number;
  downloads: number;
  password?: string;
  createdBy: string;
  createdAt: string;
}

export interface Comment {
  id: string;
  documentId: string;
  content: string;
  author: string;
  parentId?: string;
  resolved: boolean;
  resolvedBy?: string;
  resolvedAt?: string;
  createdAt: string;
  updatedAt: string;
}

// ============================================================================
// Documents Service
// ============================================================================

export class DocumentsService {
  private base: Airtable.Base;

  constructor() {
    const apiKey = process.env.AIRTABLE_API_KEY;
    const baseId = process.env.AIRTABLE_BASE_ID;

    if (!apiKey || !baseId) {
      throw new Error('Missing Airtable configuration');
    }

    this.base = new Airtable({ apiKey }).base(baseId);
  }

  // ==========================================================================
  // Document Management
  // ==========================================================================

  async createDocument(params: {
    name: string;
    description?: string;
    fileType: FileType;
    mimeType: string;
    size: number;
    url: string;
    thumbnailUrl?: string;
    folderId?: string;
    tags?: string[];
    uploadedBy: string;
    accessLevel?: AccessLevel;
    metadata?: DocumentMetadata;
  }): Promise<Document> {
    const now = new Date().toISOString();

    const checksum = this.generateChecksum(params.url + params.size + now);

    const record = await this.base('Documents').create({
      name: params.name,
      description: params.description,
      fileType: params.fileType,
      mimeType: params.mimeType,
      size: params.size,
      url: params.url,
      thumbnailUrl: params.thumbnailUrl,
      status: 'published',
      folderId: params.folderId,
      tags: JSON.stringify(params.tags || []),
      version: 1,
      checksum,
      uploadedBy: params.uploadedBy,
      accessLevel: params.accessLevel || 'private',
      permissions: JSON.stringify([]),
      metadata: JSON.stringify(params.metadata || {}),
      createdAt: now,
      updatedAt: now,
    });

    // Create initial version
    await this.createVersion({
      documentId: record.id,
      version: 1,
      url: params.url,
      size: params.size,
      checksum,
      changes: 'Initial version',
      createdBy: params.uploadedBy,
    });

    return this.formatDocumentRecord(record);
  }

  async getDocument(documentId: string): Promise<Document | null> {
    try {
      const record = await this.base('Documents').find(documentId);
      return this.formatDocumentRecord(record);
    } catch (error: any) {
      return null;
    }
  }

  async listDocuments(params?: {
    folderId?: string;
    fileType?: FileType;
    status?: DocumentStatus;
    tags?: string[];
    uploadedBy?: string;
    search?: string;
    limit?: number;
  }): Promise<Document[]> {
    const filterFormulas: string[] = [];

    if (params?.folderId) {
      filterFormulas.push(`{folderId} = '${params.folderId}'`);
    }
    if (params?.fileType) {
      filterFormulas.push(`{fileType} = '${params.fileType}'`);
    }
    if (params?.status) {
      filterFormulas.push(`{status} = '${params.status}'`);
    }
    if (params?.uploadedBy) {
      filterFormulas.push(`{uploadedBy} = '${params.uploadedBy}'`);
    }
    if (params?.search) {
      filterFormulas.push(`OR(FIND('${params.search}', {name}) > 0, FIND('${params.search}', {description}) > 0)`);
    }

    const filterByFormula = filterFormulas.length > 0 ? `AND(${filterFormulas.join(', ')})` : '';

    const records = await this.base('Documents')
      .select({
        filterByFormula: filterByFormula || undefined,
        sort: [{ field: 'updatedAt', direction: 'desc' }],
        maxRecords: params?.limit || 100,
      })
      .all();

    let documents = records.map(record => this.formatDocumentRecord(record));

    // Filter by tags if provided
    if (params?.tags && params.tags.length > 0) {
      documents = documents.filter(d => params.tags!.some(tag => d.tags.includes(tag)));
    }

    return documents;
  }

  async updateDocument(
    documentId: string,
    params: {
      name?: string;
      description?: string;
      folderId?: string;
      tags?: string[];
      status?: DocumentStatus;
      accessLevel?: AccessLevel;
      metadata?: DocumentMetadata;
    }
  ): Promise<Document> {
    const updates: any = {
      updatedAt: new Date().toISOString(),
    };

    if (params.name !== undefined) updates.name = params.name;
    if (params.description !== undefined) updates.description = params.description;
    if (params.folderId !== undefined) updates.folderId = params.folderId;
    if (params.tags !== undefined) updates.tags = JSON.stringify(params.tags);
    if (params.status !== undefined) updates.status = params.status;
    if (params.accessLevel !== undefined) updates.accessLevel = params.accessLevel;
    if (params.metadata !== undefined) updates.metadata = JSON.stringify(params.metadata);

    const record = await this.base('Documents').update(documentId, updates);
    return this.formatDocumentRecord(record);
  }

  async deleteDocument(documentId: string, soft: boolean = true): Promise<void> {
    if (soft) {
      await this.base('Documents').update(documentId, {
        status: 'deleted',
        deletedAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });
    } else {
      await this.base('Documents').destroy(documentId);
    }
  }

  async moveDocument(documentId: string, targetFolderId: string): Promise<Document> {
    const record = await this.base('Documents').update(documentId, {
      folderId: targetFolderId,
      updatedAt: new Date().toISOString(),
    });

    return this.formatDocumentRecord(record);
  }

  async copyDocument(
    documentId: string,
    params: {
      name?: string;
      folderId?: string;
      uploadedBy: string;
    }
  ): Promise<Document> {
    const original = await this.getDocument(documentId);
    if (!original) {
      throw new Error('Document not found');
    }

    return this.createDocument({
      name: params.name || `${original.name} (Copy)`,
      description: original.description,
      fileType: original.fileType,
      mimeType: original.mimeType,
      size: original.size,
      url: original.url,
      thumbnailUrl: original.thumbnailUrl,
      folderId: params.folderId || original.folderId,
      tags: original.tags,
      uploadedBy: params.uploadedBy,
      accessLevel: original.accessLevel,
      metadata: original.metadata,
    });
  }

  // ==========================================================================
  // Folder Management
  // ==========================================================================

  async createFolder(params: {
    name: string;
    description?: string;
    parentId?: string;
    color?: string;
    icon?: string;
    accessLevel?: AccessLevel;
    createdBy: string;
  }): Promise<Folder> {
    const now = new Date().toISOString();

    // Build path
    let path = '/' + params.name;
    if (params.parentId) {
      const parent = await this.getFolder(params.parentId);
      if (parent) {
        path = parent.path + '/' + params.name;
      }
    }

    const record = await this.base('Folders').create({
      name: params.name,
      description: params.description,
      parentId: params.parentId,
      path,
      color: params.color,
      icon: params.icon,
      accessLevel: params.accessLevel || 'private',
      permissions: JSON.stringify([]),
      createdBy: params.createdBy,
      createdAt: now,
      updatedAt: now,
    });

    return this.formatFolderRecord(record);
  }

  async getFolder(folderId: string): Promise<Folder | null> {
    try {
      const record = await this.base('Folders').find(folderId);
      return this.formatFolderRecord(record);
    } catch (error: any) {
      return null;
    }
  }

  async listFolders(parentId?: string): Promise<Folder[]> {
    const filterByFormula = parentId ? `{parentId} = '${parentId}'` : '{parentId} = ""';

    const records = await this.base('Folders')
      .select({
        filterByFormula,
        sort: [{ field: 'name', direction: 'asc' }],
      })
      .all();

    return records.map(record => this.formatFolderRecord(record));
  }

  async updateFolder(
    folderId: string,
    params: {
      name?: string;
      description?: string;
      color?: string;
      icon?: string;
      accessLevel?: AccessLevel;
    }
  ): Promise<Folder> {
    const updates: any = {
      updatedAt: new Date().toISOString(),
    };

    if (params.name !== undefined) {
      updates.name = params.name;

      // Update path
      const folder = await this.getFolder(folderId);
      if (folder) {
        const pathParts = folder.path.split('/');
        pathParts[pathParts.length - 1] = params.name;
        updates.path = pathParts.join('/');
      }
    }

    if (params.description !== undefined) updates.description = params.description;
    if (params.color !== undefined) updates.color = params.color;
    if (params.icon !== undefined) updates.icon = params.icon;
    if (params.accessLevel !== undefined) updates.accessLevel = params.accessLevel;

    const record = await this.base('Folders').update(folderId, updates);
    return this.formatFolderRecord(record);
  }

  async deleteFolder(folderId: string): Promise<void> {
    await this.base('Folders').destroy(folderId);
  }

  // ==========================================================================
  // Version Management
  // ==========================================================================

  async createVersion(params: {
    documentId: string;
    version: number;
    url: string;
    size: number;
    checksum: string;
    changes?: string;
    createdBy: string;
  }): Promise<DocumentVersion> {
    const now = new Date().toISOString();

    const record = await this.base('DocumentVersions').create({
      documentId: params.documentId,
      version: params.version,
      url: params.url,
      size: params.size,
      checksum: params.checksum,
      changes: params.changes,
      createdBy: params.createdBy,
      createdAt: now,
    });

    return this.formatVersionRecord(record);
  }

  async listVersions(documentId: string): Promise<DocumentVersion[]> {
    const records = await this.base('DocumentVersions')
      .select({
        filterByFormula: `{documentId} = '${documentId}'`,
        sort: [{ field: 'version', direction: 'desc' }],
      })
      .all();

    return records.map(record => this.formatVersionRecord(record));
  }

  async revertToVersion(documentId: string, versionNumber: number): Promise<Document> {
    const versions = await this.listVersions(documentId);
    const targetVersion = versions.find(v => v.version === versionNumber);

    if (!targetVersion) {
      throw new Error('Version not found');
    }

    const document = await this.getDocument(documentId);
    if (!document) {
      throw new Error('Document not found');
    }

    const newVersion = document.version + 1;

    // Create new version with reverted content
    await this.createVersion({
      documentId,
      version: newVersion,
      url: targetVersion.url,
      size: targetVersion.size,
      checksum: targetVersion.checksum,
      changes: `Reverted to version ${versionNumber}`,
      createdBy: document.uploadedBy,
    });

    // Update document
    const record = await this.base('Documents').update(documentId, {
      url: targetVersion.url,
      size: targetVersion.size,
      checksum: targetVersion.checksum,
      version: newVersion,
      updatedAt: new Date().toISOString(),
    });

    return this.formatDocumentRecord(record);
  }

  // ==========================================================================
  // Permissions Management
  // ==========================================================================

  async grantPermission(
    documentId: string,
    params: {
      userId: string;
      permission: Permission;
      grantedBy: string;
    }
  ): Promise<Document> {
    const document = await this.getDocument(documentId);
    if (!document) {
      throw new Error('Document not found');
    }

    const now = new Date().toISOString();
    const newPermission: DocumentPermission = {
      userId: params.userId,
      permission: params.permission,
      grantedBy: params.grantedBy,
      grantedAt: now,
    };

    // Remove existing permission for this user
    const permissions = document.permissions.filter(p => p.userId !== params.userId);
    permissions.push(newPermission);

    const record = await this.base('Documents').update(documentId, {
      permissions: JSON.stringify(permissions),
      updatedAt: now,
    });

    return this.formatDocumentRecord(record);
  }

  async revokePermission(documentId: string, userId: string): Promise<Document> {
    const document = await this.getDocument(documentId);
    if (!document) {
      throw new Error('Document not found');
    }

    const permissions = document.permissions.filter(p => p.userId !== userId);

    const record = await this.base('Documents').update(documentId, {
      permissions: JSON.stringify(permissions),
      updatedAt: new Date().toISOString(),
    });

    return this.formatDocumentRecord(record);
  }

  // ==========================================================================
  // Share Links
  // ==========================================================================

  async createShareLink(params: {
    documentId: string;
    expiresAt?: string;
    maxDownloads?: number;
    password?: string;
    createdBy: string;
  }): Promise<ShareLink> {
    const now = new Date().toISOString();
    const token = this.generateToken();

    const record = await this.base('ShareLinks').create({
      documentId: params.documentId,
      token,
      expiresAt: params.expiresAt,
      maxDownloads: params.maxDownloads,
      downloads: 0,
      password: params.password,
      createdBy: params.createdBy,
      createdAt: now,
    });

    return this.formatShareLinkRecord(record);
  }

  async getShareLink(token: string): Promise<ShareLink | null> {
    try {
      const records = await this.base('ShareLinks')
        .select({
          filterByFormula: `{token} = '${token}'`,
          maxRecords: 1,
        })
        .all();

      if (records.length === 0) return null;

      const shareLink = this.formatShareLinkRecord(records[0]);

      // Check expiration
      if (shareLink.expiresAt && new Date(shareLink.expiresAt) < new Date()) {
        return null;
      }

      // Check max downloads
      if (shareLink.maxDownloads && shareLink.downloads >= shareLink.maxDownloads) {
        return null;
      }

      return shareLink;
    } catch (error: any) {
      return null;
    }
  }

  async incrementShareLinkDownloads(token: string): Promise<void> {
    const shareLink = await this.getShareLink(token);
    if (!shareLink) return;

    const records = await this.base('ShareLinks')
      .select({
        filterByFormula: `{token} = '${token}'`,
        maxRecords: 1,
      })
      .all();

    if (records.length > 0) {
      await this.base('ShareLinks').update(records[0].id, {
        downloads: shareLink.downloads + 1,
      });
    }
  }

  async deleteShareLink(linkId: string): Promise<void> {
    await this.base('ShareLinks').destroy(linkId);
  }

  // ==========================================================================
  // Comments
  // ==========================================================================

  async addComment(params: {
    documentId: string;
    content: string;
    author: string;
    parentId?: string;
  }): Promise<Comment> {
    const now = new Date().toISOString();

    const record = await this.base('DocumentComments').create({
      documentId: params.documentId,
      content: params.content,
      author: params.author,
      parentId: params.parentId,
      resolved: false,
      createdAt: now,
      updatedAt: now,
    });

    return this.formatCommentRecord(record);
  }

  async listComments(documentId: string, includeResolved: boolean = true): Promise<Comment[]> {
    const filterFormulas: string[] = [`{documentId} = '${documentId}'`];

    if (!includeResolved) {
      filterFormulas.push('{resolved} = FALSE()');
    }

    const filterByFormula = `AND(${filterFormulas.join(', ')})`;

    const records = await this.base('DocumentComments')
      .select({
        filterByFormula,
        sort: [{ field: 'createdAt', direction: 'desc' }],
      })
      .all();

    return records.map(record => this.formatCommentRecord(record));
  }

  async resolveComment(commentId: string, resolvedBy: string): Promise<Comment> {
    const now = new Date().toISOString();

    const record = await this.base('DocumentComments').update(commentId, {
      resolved: true,
      resolvedBy,
      resolvedAt: now,
      updatedAt: now,
    });

    return this.formatCommentRecord(record);
  }

  async deleteComment(commentId: string): Promise<void> {
    await this.base('DocumentComments').destroy(commentId);
  }

  // ==========================================================================
  // Helper Methods
  // ==========================================================================

  private formatDocumentRecord(record: any): Document {
    return {
      id: record.id,
      name: record.fields.name,
      description: record.fields.description,
      fileType: record.fields.fileType,
      mimeType: record.fields.mimeType,
      size: record.fields.size,
      url: record.fields.url,
      thumbnailUrl: record.fields.thumbnailUrl,
      status: record.fields.status,
      folderId: record.fields.folderId,
      tags: JSON.parse(record.fields.tags || '[]'),
      version: record.fields.version,
      checksum: record.fields.checksum,
      uploadedBy: record.fields.uploadedBy,
      accessLevel: record.fields.accessLevel,
      permissions: JSON.parse(record.fields.permissions || '[]'),
      metadata: JSON.parse(record.fields.metadata || '{}'),
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
      deletedAt: record.fields.deletedAt,
    };
  }

  private formatFolderRecord(record: any): Folder {
    return {
      id: record.id,
      name: record.fields.name,
      description: record.fields.description,
      parentId: record.fields.parentId,
      path: record.fields.path,
      color: record.fields.color,
      icon: record.fields.icon,
      accessLevel: record.fields.accessLevel,
      permissions: JSON.parse(record.fields.permissions || '[]'),
      createdBy: record.fields.createdBy,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private formatVersionRecord(record: any): DocumentVersion {
    return {
      id: record.id,
      documentId: record.fields.documentId,
      version: record.fields.version,
      url: record.fields.url,
      size: record.fields.size,
      checksum: record.fields.checksum,
      changes: record.fields.changes,
      createdBy: record.fields.createdBy,
      createdAt: record.fields.createdAt,
    };
  }

  private formatShareLinkRecord(record: any): ShareLink {
    return {
      id: record.id,
      documentId: record.fields.documentId,
      token: record.fields.token,
      expiresAt: record.fields.expiresAt,
      maxDownloads: record.fields.maxDownloads,
      downloads: record.fields.downloads,
      password: record.fields.password,
      createdBy: record.fields.createdBy,
      createdAt: record.fields.createdAt,
    };
  }

  private formatCommentRecord(record: any): Comment {
    return {
      id: record.id,
      documentId: record.fields.documentId,
      content: record.fields.content,
      author: record.fields.author,
      parentId: record.fields.parentId,
      resolved: record.fields.resolved,
      resolvedBy: record.fields.resolvedBy,
      resolvedAt: record.fields.resolvedAt,
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt,
    };
  }

  private generateChecksum(data: string): string {
    // Simple checksum generation (in production, use crypto.createHash)
    let hash = 0;
    for (let i = 0; i < data.length; i++) {
      const char = data.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash;
    }
    return Math.abs(hash).toString(16);
  }

  private generateToken(): string {
    return Math.random().toString(36).substring(2, 15) + Math.random().toString(36).substring(2, 15);
  }
}

export const documentsService = new DocumentsService();
