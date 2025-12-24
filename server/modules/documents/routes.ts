import { Router, Request, Response } from 'express';
import { documentsService } from './documentsService.js';

const router = Router();

// POST /api/documents
router.post('/', async (req: Request, res: Response) => {
  try {
    const {
      name,
      description,
      fileType,
      mimeType,
      size,
      url,
      thumbnailUrl,
      folderId,
      tags,
      uploadedBy,
      accessLevel,
      metadata,
    } = req.body;
    if (!name || !fileType || !mimeType || !size || !url || !uploadedBy) {
      return res.status(400).json({ success: false, error: 'Missing required fields' });
    }
    const document = await documentsService.createDocument({
      name,
      description,
      fileType,
      mimeType,
      size,
      url,
      thumbnailUrl,
      folderId,
      tags,
      uploadedBy,
      accessLevel,
      metadata,
    });
    res.status(201).json({ success: true, document });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/documents
router.get('/', async (req: Request, res: Response) => {
  try {
    const tags = req.query.tags ? String(req.query.tags).split(',') : undefined;
    const documents = await documentsService.listDocuments({
      folderId: req.query.folderId as string,
      fileType: req.query.fileType as any,
      status: req.query.status as any,
      tags,
      uploadedBy: req.query.uploadedBy as string,
      search: req.query.search as string,
      limit: req.query.limit ? parseInt(req.query.limit as string) : undefined,
    });
    res.json({ success: true, count: documents.length, documents });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/documents/:documentId
router.get('/:documentId', async (req: Request, res: Response) => {
  try {
    const document = await documentsService.getDocument(req.params.documentId);
    if (!document) return res.status(404).json({ success: false, error: 'Document not found' });
    res.json({ success: true, document });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// PATCH /api/documents/:documentId
router.patch('/:documentId', async (req: Request, res: Response) => {
  try {
    const document = await documentsService.updateDocument(req.params.documentId, req.body);
    res.json({ success: true, document });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE /api/documents/:documentId
router.delete('/:documentId', async (req: Request, res: Response) => {
  try {
    await documentsService.deleteDocument(req.params.documentId, req.query.soft !== 'false');
    res.json({ success: true, message: 'Document deleted' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/documents/:documentId/move
router.post('/:documentId/move', async (req: Request, res: Response) => {
  try {
    const document = await documentsService.moveDocument(req.params.documentId, req.body.targetFolderId);
    res.json({ success: true, document });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/documents/:documentId/copy
router.post('/:documentId/copy', async (req: Request, res: Response) => {
  try {
    const document = await documentsService.copyDocument(req.params.documentId, req.body);
    res.status(201).json({ success: true, document });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/documents/folders/create
router.post('/folders/create', async (req: Request, res: Response) => {
  try {
    const folder = await documentsService.createFolder(req.body);
    res.status(201).json({ success: true, folder });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/documents/folders/list
router.get('/folders/list', async (req: Request, res: Response) => {
  try {
    const folders = await documentsService.listFolders(req.query.parentId as string);
    res.json({ success: true, count: folders.length, folders });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/documents/:documentId/versions
router.get('/:documentId/versions', async (req: Request, res: Response) => {
  try {
    const versions = await documentsService.listVersions(req.params.documentId);
    res.json({ success: true, count: versions.length, versions });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/documents/:documentId/revert
router.post('/:documentId/revert', async (req: Request, res: Response) => {
  try {
    const document = await documentsService.revertToVersion(req.params.documentId, req.body.version);
    res.json({ success: true, document });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/documents/:documentId/permissions
router.post('/:documentId/permissions', async (req: Request, res: Response) => {
  try {
    const document = await documentsService.grantPermission(req.params.documentId, req.body);
    res.json({ success: true, document });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// DELETE /api/documents/:documentId/permissions/:userId
router.delete('/:documentId/permissions/:userId', async (req: Request, res: Response) => {
  try {
    const document = await documentsService.revokePermission(req.params.documentId, req.params.userId);
    res.json({ success: true, document });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/documents/:documentId/share
router.post('/:documentId/share', async (req: Request, res: Response) => {
  try {
    const shareLink = await documentsService.createShareLink({ documentId: req.params.documentId, ...req.body });
    res.status(201).json({ success: true, shareLink });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/documents/share/:token
router.get('/share/:token', async (req: Request, res: Response) => {
  try {
    const shareLink = await documentsService.getShareLink(req.params.token);
    if (!shareLink) return res.status(404).json({ success: false, error: 'Share link not found or expired' });
    if (shareLink.password && shareLink.password !== req.query.password)
      return res.status(401).json({ success: false, error: 'Invalid password' });
    const document = await documentsService.getDocument(shareLink.documentId);
    await documentsService.incrementShareLinkDownloads(req.params.token);
    res.json({ success: true, document, shareLink });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/documents/:documentId/comments
router.post('/:documentId/comments', async (req: Request, res: Response) => {
  try {
    const comment = await documentsService.addComment({ documentId: req.params.documentId, ...req.body });
    res.status(201).json({ success: true, comment });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/documents/:documentId/comments
router.get('/:documentId/comments', async (req: Request, res: Response) => {
  try {
    const comments = await documentsService.listComments(req.params.documentId, req.query.includeResolved !== 'false');
    res.json({ success: true, count: comments.length, comments });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/documents/comments/:commentId/resolve
router.post('/comments/:commentId/resolve', async (req: Request, res: Response) => {
  try {
    const comment = await documentsService.resolveComment(req.params.commentId, req.body.resolvedBy);
    res.json({ success: true, comment });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// GET /api/documents/system/health
router.get('/system/health', (req: Request, res: Response) => {
  res.json({ success: true, module: 'documents', status: 'healthy', timestamp: new Date().toISOString() });
});

export default router;
