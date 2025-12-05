import { Router, Request, Response } from "express";
import { filesService } from "./filesService.js";

const router = Router();

// ============================================================================
// File Management Endpoints
// ============================================================================

/**
 * POST /api/files
 * Upload a new file
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const fileData = req.body;

    if (!fileData.name || !fileData.originalName || !fileData.mimeType ||
        !fileData.size || !fileData.path || !fileData.url || !fileData.ownerId || !fileData.checksum) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields'
      });
    }

    const file = await filesService.createFile(fileData);

    // Log upload activity
    await filesService.logActivity({
      fileId: file.id,
      userId: fileData.ownerId,
      action: 'upload',
      details: { size: file.size, mimeType: file.mimeType }
    });

    res.status(201).json({ success: true, file });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/files/:fileId
 * Get file by ID
 */
router.get('/:fileId', async (req: Request, res: Response) => {
  try {
    const { fileId } = req.params;

    const file = await filesService.getFile(fileId);
    if (!file) {
      return res.status(404).json({ success: false, error: 'File not found' });
    }

    res.json({ success: true, file });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/files
 * List files with filters
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const { ownerId, folderId, category, status, visibility, tags } = req.query;

    const files = await filesService.listFiles({
      ownerId: ownerId as string,
      folderId: folderId as string,
      category: category as any,
      status: status as any,
      visibility: visibility as string,
      tags: tags ? (tags as string).split(',') : undefined
    });

    res.json({ success: true, count: files.length, files });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PATCH /api/files/:fileId
 * Update file
 */
router.patch('/:fileId', async (req: Request, res: Response) => {
  try {
    const { fileId } = req.params;
    const updates = req.body;

    const file = await filesService.updateFile(fileId, updates);

    // Log edit activity
    if (updates.name || updates.description) {
      await filesService.logActivity({
        fileId,
        userId: updates.userId || file.ownerId,
        action: 'edit',
        details: updates
      });
    }

    res.json({ success: true, file });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/files/:fileId
 * Delete file
 */
router.delete('/:fileId', async (req: Request, res: Response) => {
  try {
    const { fileId } = req.params;
    const { hard, userId } = req.query;

    const file = await filesService.getFile(fileId);
    if (file && userId) {
      await filesService.logActivity({
        fileId,
        userId: userId as string,
        action: 'delete'
      });
    }

    await filesService.deleteFile(fileId, hard !== 'true');
    res.json({ success: true, message: 'File deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/files/:fileId/download
 * Download file (increments download counter)
 */
router.post('/:fileId/download', async (req: Request, res: Response) => {
  try {
    const { fileId } = req.params;
    const { userId } = req.body;

    const file = await filesService.incrementDownloads(fileId);

    // Log download activity
    if (userId) {
      await filesService.logActivity({
        fileId,
        userId,
        action: 'download'
      });
    }

    res.json({ success: true, file, downloadUrl: file.url });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/files/:fileId/view
 * View file (increments view counter)
 */
router.post('/:fileId/view', async (req: Request, res: Response) => {
  try {
    const { fileId } = req.params;
    const { userId } = req.body;

    const file = await filesService.incrementViews(fileId);

    // Log view activity
    if (userId) {
      await filesService.logActivity({
        fileId,
        userId,
        action: 'view'
      });
    }

    res.json({ success: true, file });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Folder Management Endpoints
// ============================================================================

/**
 * POST /api/files/folders
 * Create a new folder
 */
router.post('/folders', async (req: Request, res: Response) => {
  try {
    const folderData = req.body;

    if (!folderData.name || !folderData.ownerId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, ownerId'
      });
    }

    const folder = await filesService.createFolder(folderData);
    res.status(201).json({ success: true, folder });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/files/folders/:folderId
 * Get folder by ID
 */
router.get('/folders/:folderId', async (req: Request, res: Response) => {
  try {
    const { folderId } = req.params;

    const folder = await filesService.getFolder(folderId);
    if (!folder) {
      return res.status(404).json({ success: false, error: 'Folder not found' });
    }

    res.json({ success: true, folder });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/files/folders
 * List folders with filters
 */
router.get('/folders', async (req: Request, res: Response) => {
  try {
    const { ownerId, parentId, visibility } = req.query;

    const folders = await filesService.listFolders({
      ownerId: ownerId as string,
      parentId: parentId as string,
      visibility: visibility as string
    });

    res.json({ success: true, count: folders.length, folders });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PATCH /api/files/folders/:folderId
 * Update folder
 */
router.patch('/folders/:folderId', async (req: Request, res: Response) => {
  try {
    const { folderId } = req.params;
    const updates = req.body;

    const folder = await filesService.updateFolder(folderId, updates);
    res.json({ success: true, folder });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/files/folders/:folderId
 * Delete folder
 */
router.delete('/folders/:folderId', async (req: Request, res: Response) => {
  try {
    const { folderId } = req.params;

    await filesService.deleteFolder(folderId);
    res.json({ success: true, message: 'Folder deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// File Sharing Endpoints
// ============================================================================

/**
 * POST /api/files/:fileId/share
 * Create file share
 */
router.post('/:fileId/share', async (req: Request, res: Response) => {
  try {
    const { fileId } = req.params;
    const { sharedBy, sharedWith, password, permissions, expiresAt } = req.body;

    if (!sharedBy || !permissions) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: sharedBy, permissions'
      });
    }

    const share = await filesService.createFileShare({
      fileId,
      sharedBy,
      sharedWith,
      password,
      permissions,
      expiresAt
    });

    // Log share activity
    await filesService.logActivity({
      fileId,
      userId: sharedBy,
      action: 'share',
      details: { sharedWith, expiresAt }
    });

    res.status(201).json({ success: true, share });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/files/:fileId/shares
 * List file shares
 */
router.get('/:fileId/shares', async (req: Request, res: Response) => {
  try {
    const { fileId } = req.params;

    const shares = await filesService.listFileShares(fileId);
    res.json({ success: true, count: shares.length, shares });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/files/shares/:shareId
 * Get file share by ID
 */
router.get('/shares/:shareId', async (req: Request, res: Response) => {
  try {
    const { shareId } = req.params;

    const share = await filesService.getFileShare(shareId);
    if (!share) {
      return res.status(404).json({ success: false, error: 'Share not found' });
    }

    res.json({ success: true, share });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/files/shares/link/:shareLink
 * Get file share by link
 */
router.get('/shares/link/:shareLink', async (req: Request, res: Response) => {
  try {
    const { shareLink } = req.params;

    const share = await filesService.getFileShareByLink(shareLink);
    if (!share) {
      return res.status(404).json({ success: false, error: 'Share not found' });
    }

    // Check if expired
    if (share.expiresAt && new Date(share.expiresAt) < new Date()) {
      return res.status(410).json({ success: false, error: 'Share link has expired' });
    }

    res.json({ success: true, share });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/files/shares/:shareId
 * Revoke file share
 */
router.delete('/shares/:shareId', async (req: Request, res: Response) => {
  try {
    const { shareId } = req.params;
    const { userId } = req.query;

    const share = await filesService.getFileShare(shareId);

    if (share && userId) {
      await filesService.logActivity({
        fileId: share.fileId,
        userId: userId as string,
        action: 'unshare'
      });
    }

    await filesService.revokeFileShare(shareId);
    res.json({ success: true, message: 'Share revoked successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// File Versioning Endpoints
// ============================================================================

/**
 * GET /api/files/:fileId/versions
 * List file versions
 */
router.get('/:fileId/versions', async (req: Request, res: Response) => {
  try {
    const { fileId } = req.params;

    const versions = await filesService.listFileVersions(fileId);
    res.json({ success: true, count: versions.length, versions });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/files/:fileId/versions
 * Create new file version
 */
router.post('/:fileId/versions', async (req: Request, res: Response) => {
  try {
    const { fileId } = req.params;
    const { version, size, checksum, uploadedBy, changeDescription } = req.body;

    if (!version || !size || !checksum || !uploadedBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields'
      });
    }

    const fileVersion = await filesService.createFileVersion({
      fileId,
      version,
      size,
      checksum,
      uploadedBy,
      changeDescription
    });

    res.status(201).json({ success: true, version: fileVersion });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// File Activity Endpoints
// ============================================================================

/**
 * GET /api/files/:fileId/activity
 * Get file activity log
 */
router.get('/:fileId/activity', async (req: Request, res: Response) => {
  try {
    const { fileId } = req.params;
    const { limit } = req.query;

    const activities = await filesService.getFileActivities(
      fileId,
      limit ? parseInt(limit as string) : 50
    );

    res.json({ success: true, count: activities.length, activities });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Storage & Search Endpoints
// ============================================================================

/**
 * GET /api/files/storage/quota/:userId
 * Get storage quota for user
 */
router.get('/storage/quota/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    const quota = await filesService.getStorageQuota(userId);
    res.json({ success: true, quota });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/files/search
 * Search files
 */
router.get('/search', async (req: Request, res: Response) => {
  try {
    const { q, ownerId, category } = req.query;

    if (!q) {
      return res.status(400).json({
        success: false,
        error: 'Missing required parameter: q'
      });
    }

    const results = await filesService.searchFiles(q as string, {
      ownerId: ownerId as string,
      category: category as any
    });

    res.json({ success: true, count: results.length, results });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Utility Endpoints
// ============================================================================

/**
 * POST /api/files/clear-cache
 * Clear files cache
 */
router.post('/clear-cache', async (req: Request, res: Response) => {
  try {
    await filesService.clearCache();
    res.json({ success: true, message: 'Cache cleared successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/files/health
 * Health check endpoint
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    module: 'files',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      files: 'available',
      folders: 'available',
      sharing: 'available',
      versioning: 'available',
      search: 'available',
      storage: 'available'
    }
  });
});

export default router;
