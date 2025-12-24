import { Router, Request, Response } from 'express';
import { collaborationService } from './collaborationService.js';

const router = Router();

// ============================================================================
// User Presence Endpoints
// ============================================================================

/**
 * POST /api/collaboration/presence
 * Update user presence
 */
router.post('/presence', async (req: Request, res: Response) => {
  try {
    const { userId, status, statusMessage, currentDocument, currentView, isTyping, device, location } = req.body;

    if (!userId || !status || !device) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: userId, status, device',
      });
    }

    const presence = await collaborationService.updatePresence({
      userId,
      status,
      statusMessage,
      currentDocument,
      currentView,
      isTyping,
      device,
      location,
    });

    res.json({ success: true, presence });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/collaboration/presence/:userId
 * Get user presence
 */
router.get('/presence/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;

    const presence = await collaborationService.getPresence(userId);
    if (!presence) {
      return res.status(404).json({ success: false, error: 'Presence not found' });
    }

    res.json({ success: true, presence });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/collaboration/presence
 * List user presence
 */
router.get('/presence', async (req: Request, res: Response) => {
  try {
    const { status, document } = req.query;

    const presences = await collaborationService.listPresence({
      status: status as any,
      document: document as string,
    });

    res.json({ success: true, count: presences.length, presences });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Collaborative Document Endpoints
// ============================================================================

/**
 * POST /api/collaboration/documents
 * Create collaborative document
 */
router.post('/documents', async (req: Request, res: Response) => {
  try {
    const { documentId, type, title, content, createdBy } = req.body;

    if (!documentId || !type || !title || !createdBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: documentId, type, title, createdBy',
      });
    }

    const document = await collaborationService.createDocument({
      documentId,
      type,
      title,
      content,
      createdBy,
    });

    res.status(201).json({ success: true, document });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/collaboration/documents/:documentId
 * Get collaborative document
 */
router.get('/documents/:documentId', async (req: Request, res: Response) => {
  try {
    const { documentId } = req.params;

    const document = await collaborationService.getDocument(documentId);
    if (!document) {
      return res.status(404).json({ success: false, error: 'Document not found' });
    }

    res.json({ success: true, document });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PATCH /api/collaboration/documents/:documentId
 * Update collaborative document
 */
router.patch('/documents/:documentId', async (req: Request, res: Response) => {
  try {
    const { documentId } = req.params;
    const { content, userId } = req.body;

    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: userId',
      });
    }

    const document = await collaborationService.updateDocument({
      documentId,
      content,
      userId,
    });

    res.json({ success: true, document });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/collaboration/documents/:documentId/join
 * Join collaborative document
 */
router.post('/documents/:documentId/join', async (req: Request, res: Response) => {
  try {
    const { documentId } = req.params;
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: userId',
      });
    }

    const document = await collaborationService.joinDocument(documentId, userId);
    res.json({ success: true, document });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/collaboration/documents/:documentId/leave
 * Leave collaborative document
 */
router.post('/documents/:documentId/leave', async (req: Request, res: Response) => {
  try {
    const { documentId } = req.params;
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: userId',
      });
    }

    const document = await collaborationService.leaveDocument(documentId, userId);
    res.json({ success: true, document });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Document Locking Endpoints
// ============================================================================

/**
 * POST /api/collaboration/documents/:documentId/locks
 * Acquire document lock
 */
router.post('/documents/:documentId/locks', async (req: Request, res: Response) => {
  try {
    const { documentId } = req.params;
    const { section, userId, duration } = req.body;

    if (!section || !userId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: section, userId',
      });
    }

    const lock = await collaborationService.acquireLock({
      documentId,
      section,
      userId,
      duration,
    });

    res.status(201).json({ success: true, lock });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/collaboration/documents/:documentId/locks/:lockId
 * Release document lock
 */
router.delete('/documents/:documentId/locks/:lockId', async (req: Request, res: Response) => {
  try {
    const { documentId, lockId } = req.params;

    await collaborationService.releaseLock(documentId, lockId);
    res.json({ success: true, message: 'Lock released' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Comments & Annotations Endpoints
// ============================================================================

/**
 * POST /api/collaboration/documents/:documentId/comments
 * Add comment
 */
router.post('/documents/:documentId/comments', async (req: Request, res: Response) => {
  try {
    const { documentId } = req.params;
    const { userId, content, position, parentId, mentions } = req.body;

    if (!userId || !content) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: userId, content',
      });
    }

    const comment = await collaborationService.addComment({
      documentId,
      userId,
      content,
      position,
      parentId,
      mentions,
    });

    res.status(201).json({ success: true, comment });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/collaboration/documents/:documentId/comments/:commentId/resolve
 * Resolve comment
 */
router.post('/documents/:documentId/comments/:commentId/resolve', async (req: Request, res: Response) => {
  try {
    const { documentId, commentId } = req.params;
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: userId',
      });
    }

    const comment = await collaborationService.resolveComment(documentId, commentId, userId);
    res.json({ success: true, comment });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/collaboration/documents/:documentId/comments/:commentId/reactions
 * Add reaction to comment
 */
router.post('/documents/:documentId/comments/:commentId/reactions', async (req: Request, res: Response) => {
  try {
    const { documentId, commentId } = req.params;
    const { userId, emoji } = req.body;

    if (!userId || !emoji) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: userId, emoji',
      });
    }

    const comment = await collaborationService.addReaction({
      documentId,
      commentId,
      userId,
      emoji,
    });

    res.json({ success: true, comment });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Collaboration Rooms Endpoints
// ============================================================================

/**
 * POST /api/collaboration/rooms
 * Create collaboration room
 */
router.post('/rooms', async (req: Request, res: Response) => {
  try {
    const { name, type, documentId, createdBy, settings } = req.body;

    if (!name || !type || !createdBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, type, createdBy',
      });
    }

    const room = await collaborationService.createRoom({
      name,
      type,
      documentId,
      createdBy,
      settings,
    });

    res.status(201).json({ success: true, room });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/collaboration/rooms/:roomId/join
 * Join collaboration room
 */
router.post('/rooms/:roomId/join', async (req: Request, res: Response) => {
  try {
    const { roomId } = req.params;
    const { userId, role } = req.body;

    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: userId',
      });
    }

    const room = await collaborationService.joinRoom(roomId, userId, role);
    res.json({ success: true, room });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/collaboration/rooms/:roomId/leave
 * Leave collaboration room
 */
router.post('/rooms/:roomId/leave', async (req: Request, res: Response) => {
  try {
    const { roomId } = req.params;
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: userId',
      });
    }

    await collaborationService.leaveRoom(roomId, userId);
    res.json({ success: true, message: 'Left room successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/collaboration/rooms
 * List collaboration rooms
 */
router.get('/rooms', async (req: Request, res: Response) => {
  try {
    const { type, userId } = req.query;

    const rooms = await collaborationService.listRooms({
      type: type as any,
      userId: userId as string,
    });

    res.json({ success: true, count: rooms.length, rooms });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Cursor Tracking Endpoints
// ============================================================================

/**
 * POST /api/collaboration/cursors
 * Update cursor position
 */
router.post('/cursors', async (req: Request, res: Response) => {
  try {
    const { userId, documentId, position, selection } = req.body;

    if (!userId || !documentId || !position) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: userId, documentId, position',
      });
    }

    const cursor = await collaborationService.updateCursor({
      userId,
      documentId,
      position,
      selection,
    });

    res.json({ success: true, cursor });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Activity Logging Endpoints
// ============================================================================

/**
 * POST /api/collaboration/rooms/:roomId/activities
 * Log activity
 */
router.post('/rooms/:roomId/activities', async (req: Request, res: Response) => {
  try {
    const { roomId } = req.params;
    const { userId, action, metadata } = req.body;

    if (!userId || !action) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: userId, action',
      });
    }

    const activity = await collaborationService.logActivity({
      roomId,
      userId,
      action,
      metadata,
    });

    res.status(201).json({ success: true, activity });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/collaboration/rooms/:roomId/activities
 * Get room activities
 */
router.get('/rooms/:roomId/activities', async (req: Request, res: Response) => {
  try {
    const { roomId } = req.params;
    const { limit } = req.query;

    const activities = await collaborationService.getActivities(roomId, limit ? parseInt(limit as string) : undefined);

    res.json({ success: true, count: activities.length, activities });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Health Check Endpoint
// ============================================================================

/**
 * GET /api/collaboration/health
 * Health check endpoint
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    module: 'collaboration',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      presence: 'available',
      documents: 'available',
      locking: 'available',
      comments: 'available',
      rooms: 'available',
      cursors: 'available',
      activities: 'available',
    },
  });
});

export default router;
