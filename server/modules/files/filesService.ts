import Airtable from "airtable";
import crypto from "crypto";

// ============================================================================
// TypeScript Interfaces
// ============================================================================

export interface File {
  id: string;
  name: string;
  originalName: string;
  mimeType: string;
  size: number; // bytes
  path: string;
  url: string;
  thumbnailUrl?: string;
  ownerId: string;
  folderId?: string;
  category: FileCategory;
  tags?: string[];
  description?: string;
  status: FileStatus;
  visibility: 'private' | 'shared' | 'public';
  sharedWith?: string[];
  downloads: number;
  views: number;
  version: number;
  isLatest: boolean;
  parentFileId?: string; // for versions
  checksum: string;
  encryption?: EncryptionInfo;
  metadata?: Record<string, any>;
  expiresAt?: string;
  uploadedAt: string;
  updatedAt: string;
  lastAccessedAt?: string;
}

export type FileCategory =
  | 'document'
  | 'image'
  | 'video'
  | 'audio'
  | 'archive'
  | 'spreadsheet'
  | 'presentation'
  | 'code'
  | 'other';

export type FileStatus =
  | 'uploading'
  | 'processing'
  | 'available'
  | 'quarantine'
  | 'deleted'
  | 'expired';

export interface EncryptionInfo {
  algorithm: string;
  keyId: string;
  encrypted: boolean;
}

export interface Folder {
  id: string;
  name: string;
  parentId?: string;
  ownerId: string;
  path: string;
  visibility: 'private' | 'shared' | 'public';
  sharedWith?: string[];
  color?: string;
  icon?: string;
  metadata?: Record<string, any>;
  createdAt: string;
  updatedAt: string;
}

export interface FileShare {
  id: string;
  fileId: string;
  sharedBy: string;
  sharedWith?: string[]; // user IDs
  shareLink?: string;
  password?: string;
  permissions: SharePermissions;
  expiresAt?: string;
  accessCount: number;
  lastAccessedAt?: string;
  createdAt: string;
}

export interface SharePermissions {
  canView: boolean;
  canDownload: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canShare: boolean;
}

export interface FileVersion {
  id: string;
  fileId: string;
  version: number;
  size: number;
  checksum: string;
  uploadedBy: string;
  changeDescription?: string;
  createdAt: string;
}

export interface UploadSession {
  id: string;
  fileName: string;
  fileSize: number;
  mimeType: string;
  uploadedBy: string;
  chunkSize: number;
  totalChunks: number;
  uploadedChunks: number[];
  status: 'pending' | 'in_progress' | 'completed' | 'failed';
  expiresAt: string;
  createdAt: string;
}

export interface FileActivity {
  id: string;
  fileId: string;
  userId: string;
  action: FileAction;
  details?: Record<string, any>;
  ipAddress?: string;
  userAgent?: string;
  timestamp: string;
}

export type FileAction =
  | 'upload'
  | 'download'
  | 'view'
  | 'edit'
  | 'delete'
  | 'share'
  | 'unshare'
  | 'move'
  | 'rename'
  | 'restore';

export interface StorageQuota {
  userId: string;
  totalQuota: number; // bytes
  usedSpace: number; // bytes
  fileCount: number;
  lastCalculated: string;
}

export interface FileSearchResult {
  file: File;
  score: number;
  highlights?: string[];
}

// ============================================================================
// Service Implementation
// ============================================================================

class FilesService {
  private base: Airtable.Base;
  private filesCache: Map<string, { data: File[]; timestamp: number }> = new Map();
  private foldersCache: Map<string, { data: Folder[]; timestamp: number }> = new Map();
  private CACHE_TTL = 5 * 60 * 1000; // 5 minutes

  constructor() {
    if (!process.env.AIRTABLE_API_KEY || !process.env.AIRTABLE_BASE_ID) {
      throw new Error("Airtable credentials not configured");
    }
    this.base = new Airtable({ apiKey: process.env.AIRTABLE_API_KEY }).base(
      process.env.AIRTABLE_BASE_ID
    );
  }

  // ============================================================================
  // File Management
  // ============================================================================

  async createFile(data: {
    name: string;
    originalName: string;
    mimeType: string;
    size: number;
    path: string;
    url: string;
    thumbnailUrl?: string;
    ownerId: string;
    folderId?: string;
    category?: FileCategory;
    tags?: string[];
    description?: string;
    visibility?: 'private' | 'shared' | 'public';
    sharedWith?: string[];
    checksum: string;
    encryption?: EncryptionInfo;
    metadata?: Record<string, any>;
    expiresAt?: string;
  }): Promise<File> {
    const now = new Date().toISOString();
    const record = await this.base("Files").create({
      name: data.name,
      originalName: data.originalName,
      mimeType: data.mimeType,
      size: data.size,
      path: data.path,
      url: data.url,
      thumbnailUrl: data.thumbnailUrl,
      ownerId: data.ownerId,
      folderId: data.folderId,
      category: data.category || this.detectCategory(data.mimeType),
      tags: JSON.stringify(data.tags || []),
      description: data.description,
      status: 'available',
      visibility: data.visibility || 'private',
      sharedWith: JSON.stringify(data.sharedWith || []),
      downloads: 0,
      views: 0,
      version: 1,
      isLatest: true,
      checksum: data.checksum,
      encryption: JSON.stringify(data.encryption),
      metadata: JSON.stringify(data.metadata || {}),
      expiresAt: data.expiresAt,
      uploadedAt: now,
      updatedAt: now
    });

    this.invalidateCache('files');
    return this.mapRecordToFile(record);
  }

  async getFile(fileId: string): Promise<File | null> {
    try {
      const record = await this.base("Files").find(fileId);
      return this.mapRecordToFile(record);
    } catch (error) {
      return null;
    }
  }

  async listFiles(filters?: {
    ownerId?: string;
    folderId?: string;
    category?: FileCategory;
    status?: FileStatus;
    visibility?: string;
    tags?: string[];
  }): Promise<File[]> {
    const cacheKey = `files-${JSON.stringify(filters)}`;
    const cached = this.filesCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    const filterFormulas: string[] = [];
    if (filters?.ownerId) filterFormulas.push(`{ownerId} = '${filters.ownerId}'`);
    if (filters?.folderId) filterFormulas.push(`{folderId} = '${filters.folderId}'`);
    if (filters?.category) filterFormulas.push(`{category} = '${filters.category}'`);
    if (filters?.status) filterFormulas.push(`{status} = '${filters.status}'`);
    if (filters?.visibility) filterFormulas.push(`{visibility} = '${filters.visibility}'`);

    const records = await this.base("Files")
      .select({
        filterByFormula: filterFormulas.length > 0 ? `AND(${filterFormulas.join(', ')})` : '',
        sort: [{ field: "uploadedAt", direction: "desc" }]
      })
      .all();

    let files = records.map(r => this.mapRecordToFile(r));

    // Tag filtering (post-query)
    if (filters?.tags && filters.tags.length > 0) {
      files = files.filter(file =>
        filters.tags!.some(tag => file.tags?.includes(tag))
      );
    }

    this.filesCache.set(cacheKey, { data: files, timestamp: Date.now() });
    return files;
  }

  async updateFile(fileId: string, updates: Partial<File>): Promise<File> {
    const updateData: any = {
      updatedAt: new Date().toISOString()
    };

    if (updates.name !== undefined) updateData.name = updates.name;
    if (updates.description !== undefined) updateData.description = updates.description;
    if (updates.folderId !== undefined) updateData.folderId = updates.folderId;
    if (updates.tags !== undefined) updateData.tags = JSON.stringify(updates.tags);
    if (updates.visibility !== undefined) updateData.visibility = updates.visibility;
    if (updates.sharedWith !== undefined) updateData.sharedWith = JSON.stringify(updates.sharedWith);
    if (updates.status !== undefined) updateData.status = updates.status;
    if (updates.metadata !== undefined) updateData.metadata = JSON.stringify(updates.metadata);
    if (updates.lastAccessedAt !== undefined) updateData.lastAccessedAt = updates.lastAccessedAt;

    const record = await this.base("Files").update(fileId, updateData);
    this.invalidateCache('files');
    return this.mapRecordToFile(record);
  }

  async deleteFile(fileId: string, soft = true): Promise<void> {
    if (soft) {
      await this.updateFile(fileId, { status: 'deleted' });
    } else {
      await this.base("Files").destroy(fileId);
    }
    this.invalidateCache('files');
  }

  async incrementDownloads(fileId: string): Promise<File> {
    const file = await this.getFile(fileId);
    if (!file) throw new Error('File not found');

    return this.updateFile(fileId, {
      downloads: file.downloads + 1,
      lastAccessedAt: new Date().toISOString()
    });
  }

  async incrementViews(fileId: string): Promise<File> {
    const file = await this.getFile(fileId);
    if (!file) throw new Error('File not found');

    return this.updateFile(fileId, {
      views: file.views + 1,
      lastAccessedAt: new Date().toISOString()
    });
  }

  // ============================================================================
  // Folder Management
  // ============================================================================

  async createFolder(data: {
    name: string;
    parentId?: string;
    ownerId: string;
    visibility?: 'private' | 'shared' | 'public';
    sharedWith?: string[];
    color?: string;
    icon?: string;
    metadata?: Record<string, any>;
  }): Promise<Folder> {
    const path = await this.buildFolderPath(data.parentId, data.name);
    const now = new Date().toISOString();

    const record = await this.base("Folders").create({
      name: data.name,
      parentId: data.parentId,
      ownerId: data.ownerId,
      path,
      visibility: data.visibility || 'private',
      sharedWith: JSON.stringify(data.sharedWith || []),
      color: data.color,
      icon: data.icon,
      metadata: JSON.stringify(data.metadata || {}),
      createdAt: now,
      updatedAt: now
    });

    this.invalidateCache('folders');
    return this.mapRecordToFolder(record);
  }

  async getFolder(folderId: string): Promise<Folder | null> {
    try {
      const record = await this.base("Folders").find(folderId);
      return this.mapRecordToFolder(record);
    } catch (error) {
      return null;
    }
  }

  async listFolders(filters?: {
    ownerId?: string;
    parentId?: string;
    visibility?: string;
  }): Promise<Folder[]> {
    const cacheKey = `folders-${JSON.stringify(filters)}`;
    const cached = this.foldersCache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < this.CACHE_TTL) {
      return cached.data;
    }

    const filterFormulas: string[] = [];
    if (filters?.ownerId) filterFormulas.push(`{ownerId} = '${filters.ownerId}'`);
    if (filters?.parentId) filterFormulas.push(`{parentId} = '${filters.parentId}'`);
    if (filters?.visibility) filterFormulas.push(`{visibility} = '${filters.visibility}'`);

    const records = await this.base("Folders")
      .select({
        filterByFormula: filterFormulas.length > 0 ? `AND(${filterFormulas.join(', ')})` : '',
        sort: [{ field: "name", direction: "asc" }]
      })
      .all();

    const folders = records.map(r => this.mapRecordToFolder(r));
    this.foldersCache.set(cacheKey, { data: folders, timestamp: Date.now() });
    return folders;
  }

  async updateFolder(folderId: string, updates: Partial<Folder>): Promise<Folder> {
    const updateData: any = {
      updatedAt: new Date().toISOString()
    };

    if (updates.name !== undefined) {
      updateData.name = updates.name;
      // Rebuild path if name changed
      const folder = await this.getFolder(folderId);
      if (folder) {
        updateData.path = await this.buildFolderPath(folder.parentId, updates.name);
      }
    }
    if (updates.parentId !== undefined) updateData.parentId = updates.parentId;
    if (updates.visibility !== undefined) updateData.visibility = updates.visibility;
    if (updates.sharedWith !== undefined) updateData.sharedWith = JSON.stringify(updates.sharedWith);
    if (updates.color !== undefined) updateData.color = updates.color;
    if (updates.icon !== undefined) updateData.icon = updates.icon;
    if (updates.metadata !== undefined) updateData.metadata = JSON.stringify(updates.metadata);

    const record = await this.base("Folders").update(folderId, updateData);
    this.invalidateCache('folders');
    return this.mapRecordToFolder(record);
  }

  async deleteFolder(folderId: string): Promise<void> {
    await this.base("Folders").destroy(folderId);
    this.invalidateCache('folders');
  }

  // ============================================================================
  // File Sharing
  // ============================================================================

  async createFileShare(data: {
    fileId: string;
    sharedBy: string;
    sharedWith?: string[];
    shareLink?: string;
    password?: string;
    permissions: SharePermissions;
    expiresAt?: string;
  }): Promise<FileShare> {
    const now = new Date().toISOString();
    const record = await this.base("FileShares").create({
      fileId: data.fileId,
      sharedBy: data.sharedBy,
      sharedWith: JSON.stringify(data.sharedWith || []),
      shareLink: data.shareLink || this.generateShareLink(),
      password: data.password ? this.hashPassword(data.password) : undefined,
      permissions: JSON.stringify(data.permissions),
      expiresAt: data.expiresAt,
      accessCount: 0,
      createdAt: now
    });

    return this.mapRecordToFileShare(record);
  }

  async getFileShare(shareId: string): Promise<FileShare | null> {
    try {
      const record = await this.base("FileShares").find(shareId);
      return this.mapRecordToFileShare(record);
    } catch (error) {
      return null;
    }
  }

  async getFileShareByLink(shareLink: string): Promise<FileShare | null> {
    const records = await this.base("FileShares")
      .select({
        filterByFormula: `{shareLink} = '${shareLink}'`,
        maxRecords: 1
      })
      .all();

    return records.length > 0 ? this.mapRecordToFileShare(records[0]) : null;
  }

  async listFileShares(fileId: string): Promise<FileShare[]> {
    const records = await this.base("FileShares")
      .select({
        filterByFormula: `{fileId} = '${fileId}'`,
        sort: [{ field: "createdAt", direction: "desc" }]
      })
      .all();

    return records.map(r => this.mapRecordToFileShare(r));
  }

  async revokeFileShare(shareId: string): Promise<void> {
    await this.base("FileShares").destroy(shareId);
  }

  // ============================================================================
  // File Versioning
  // ============================================================================

  async createFileVersion(data: {
    fileId: string;
    version: number;
    size: number;
    checksum: string;
    uploadedBy: string;
    changeDescription?: string;
  }): Promise<FileVersion> {
    const now = new Date().toISOString();
    const record = await this.base("FileVersions").create({
      fileId: data.fileId,
      version: data.version,
      size: data.size,
      checksum: data.checksum,
      uploadedBy: data.uploadedBy,
      changeDescription: data.changeDescription,
      createdAt: now
    });

    return this.mapRecordToFileVersion(record);
  }

  async listFileVersions(fileId: string): Promise<FileVersion[]> {
    const records = await this.base("FileVersions")
      .select({
        filterByFormula: `{fileId} = '${fileId}'`,
        sort: [{ field: "version", direction: "desc" }]
      })
      .all();

    return records.map(r => this.mapRecordToFileVersion(r));
  }

  // ============================================================================
  // File Activity Logging
  // ============================================================================

  async logActivity(data: {
    fileId: string;
    userId: string;
    action: FileAction;
    details?: Record<string, any>;
    ipAddress?: string;
    userAgent?: string;
  }): Promise<FileActivity> {
    const now = new Date().toISOString();
    const record = await this.base("FileActivities").create({
      fileId: data.fileId,
      userId: data.userId,
      action: data.action,
      details: JSON.stringify(data.details || {}),
      ipAddress: data.ipAddress,
      userAgent: data.userAgent,
      timestamp: now
    });

    return this.mapRecordToFileActivity(record);
  }

  async getFileActivities(fileId: string, limit = 50): Promise<FileActivity[]> {
    const records = await this.base("FileActivities")
      .select({
        filterByFormula: `{fileId} = '${fileId}'`,
        sort: [{ field: "timestamp", direction: "desc" }],
        maxRecords: limit
      })
      .all();

    return records.map(r => this.mapRecordToFileActivity(r));
  }

  // ============================================================================
  // Storage Quota
  // ============================================================================

  async getStorageQuota(userId: string): Promise<StorageQuota> {
    // Calculate current usage
    const userFiles = await this.listFiles({ ownerId: userId, status: 'available' });
    const usedSpace = userFiles.reduce((total, file) => total + file.size, 0);
    const fileCount = userFiles.length;

    return {
      userId,
      totalQuota: 10 * 1024 * 1024 * 1024, // 10GB default
      usedSpace,
      fileCount,
      lastCalculated: new Date().toISOString()
    };
  }

  // ============================================================================
  // File Search
  // ============================================================================

  async searchFiles(query: string, filters?: {
    ownerId?: string;
    category?: FileCategory;
  }): Promise<FileSearchResult[]> {
    const allFiles = await this.listFiles(filters);

    const results = allFiles
      .map(file => {
        let score = 0;
        const highlights: string[] = [];
        const queryLower = query.toLowerCase();

        // Name match
        if (file.name.toLowerCase().includes(queryLower)) {
          score += 10;
          highlights.push(`name: ${file.name}`);
        }

        // Description match
        if (file.description?.toLowerCase().includes(queryLower)) {
          score += 5;
          highlights.push(`description: ${file.description}`);
        }

        // Tag match
        if (file.tags?.some(tag => tag.toLowerCase().includes(queryLower))) {
          score += 7;
          highlights.push(`tags: ${file.tags.join(', ')}`);
        }

        return score > 0 ? { file, score, highlights } : null;
      })
      .filter((result): result is FileSearchResult => result !== null)
      .sort((a, b) => b.score - a.score);

    return results;
  }

  // ============================================================================
  // Utilities
  // ============================================================================

  async clearCache(): Promise<void> {
    this.filesCache.clear();
    this.foldersCache.clear();
  }

  private invalidateCache(type: 'files' | 'folders' | 'all'): void {
    if (type === 'files' || type === 'all') {
      this.filesCache.clear();
    }
    if (type === 'folders' || type === 'all') {
      this.foldersCache.clear();
    }
  }

  private detectCategory(mimeType: string): FileCategory {
    if (mimeType.startsWith('image/')) return 'image';
    if (mimeType.startsWith('video/')) return 'video';
    if (mimeType.startsWith('audio/')) return 'audio';
    if (mimeType.includes('pdf') || mimeType.includes('document')) return 'document';
    if (mimeType.includes('spreadsheet') || mimeType.includes('excel')) return 'spreadsheet';
    if (mimeType.includes('presentation') || mimeType.includes('powerpoint')) return 'presentation';
    if (mimeType.includes('zip') || mimeType.includes('tar') || mimeType.includes('rar')) return 'archive';
    if (mimeType.includes('javascript') || mimeType.includes('python') || mimeType.includes('java')) return 'code';
    return 'other';
  }

  private async buildFolderPath(parentId: string | undefined, name: string): Promise<string> {
    if (!parentId) {
      return `/${name}`;
    }

    const parent = await this.getFolder(parentId);
    return parent ? `${parent.path}/${name}` : `/${name}`;
  }

  private generateShareLink(): string {
    return crypto.randomBytes(16).toString('hex');
  }

  private hashPassword(password: string): string {
    return crypto.createHash('sha256').update(password).digest('hex');
  }

  private mapRecordToFile(record: any): File {
    return {
      id: record.id,
      name: record.fields.name,
      originalName: record.fields.originalName,
      mimeType: record.fields.mimeType,
      size: record.fields.size,
      path: record.fields.path,
      url: record.fields.url,
      thumbnailUrl: record.fields.thumbnailUrl,
      ownerId: record.fields.ownerId,
      folderId: record.fields.folderId,
      category: record.fields.category,
      tags: record.fields.tags ? JSON.parse(record.fields.tags) : [],
      description: record.fields.description,
      status: record.fields.status,
      visibility: record.fields.visibility,
      sharedWith: record.fields.sharedWith ? JSON.parse(record.fields.sharedWith) : [],
      downloads: record.fields.downloads ?? 0,
      views: record.fields.views ?? 0,
      version: record.fields.version ?? 1,
      isLatest: record.fields.isLatest ?? true,
      parentFileId: record.fields.parentFileId,
      checksum: record.fields.checksum,
      encryption: record.fields.encryption ? JSON.parse(record.fields.encryption) : undefined,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {},
      expiresAt: record.fields.expiresAt,
      uploadedAt: record.fields.uploadedAt,
      updatedAt: record.fields.updatedAt,
      lastAccessedAt: record.fields.lastAccessedAt
    };
  }

  private mapRecordToFolder(record: any): Folder {
    return {
      id: record.id,
      name: record.fields.name,
      parentId: record.fields.parentId,
      ownerId: record.fields.ownerId,
      path: record.fields.path,
      visibility: record.fields.visibility,
      sharedWith: record.fields.sharedWith ? JSON.parse(record.fields.sharedWith) : [],
      color: record.fields.color,
      icon: record.fields.icon,
      metadata: record.fields.metadata ? JSON.parse(record.fields.metadata) : {},
      createdAt: record.fields.createdAt,
      updatedAt: record.fields.updatedAt
    };
  }

  private mapRecordToFileShare(record: any): FileShare {
    return {
      id: record.id,
      fileId: record.fields.fileId,
      sharedBy: record.fields.sharedBy,
      sharedWith: record.fields.sharedWith ? JSON.parse(record.fields.sharedWith) : [],
      shareLink: record.fields.shareLink,
      password: record.fields.password,
      permissions: record.fields.permissions ? JSON.parse(record.fields.permissions) : {},
      expiresAt: record.fields.expiresAt,
      accessCount: record.fields.accessCount ?? 0,
      lastAccessedAt: record.fields.lastAccessedAt,
      createdAt: record.fields.createdAt
    };
  }

  private mapRecordToFileVersion(record: any): FileVersion {
    return {
      id: record.id,
      fileId: record.fields.fileId,
      version: record.fields.version,
      size: record.fields.size,
      checksum: record.fields.checksum,
      uploadedBy: record.fields.uploadedBy,
      changeDescription: record.fields.changeDescription,
      createdAt: record.fields.createdAt
    };
  }

  private mapRecordToFileActivity(record: any): FileActivity {
    return {
      id: record.id,
      fileId: record.fields.fileId,
      userId: record.fields.userId,
      action: record.fields.action,
      details: record.fields.details ? JSON.parse(record.fields.details) : {},
      ipAddress: record.fields.ipAddress,
      userAgent: record.fields.userAgent,
      timestamp: record.fields.timestamp
    };
  }
}

export const filesService = new FilesService();
