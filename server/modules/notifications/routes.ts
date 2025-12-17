import { Router, Request, Response } from 'express';
import notificationService from './notificationService.js';

const router = Router();

// ============================================================================
// NOTIFICATION ENDPOINTS
// ============================================================================

/**
 * POST /api/notifications
 * Create a new notification
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const notification = req.body;

    if (!notification.userId || !notification.title || !notification.message) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: userId, title, message'
      });
    }

    const result = await notificationService.createNotification(notification);

    if (result.success) {
      res.status(201).json({
        success: true,
        notificationId: result.notificationId,
        message: 'Notification created successfully'
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to create notification'
    });
  }
});

/**
 * GET /api/notifications/:notificationId
 * Get notification by ID
 */
router.get('/:notificationId', async (req: Request, res: Response) => {
  try {
    const { notificationId } = req.params;
    const notification = await notificationService.getNotification(notificationId);

    if (notification) {
      res.json({
        success: true,
        notification
      });
    } else {
      res.status(404).json({
        success: false,
        error: 'Notification not found'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch notification'
    });
  }
});

/**
 * GET /api/notifications
 * List notifications with optional filters
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const filters: any = {};

    if (req.query.userId) {
      filters.userId = req.query.userId as string;
    }
    if (req.query.isRead !== undefined) {
      filters.isRead = req.query.isRead === 'true';
    }
    if (req.query.notificationType) {
      filters.notificationType = req.query.notificationType as string;
    }
    if (req.query.category) {
      filters.category = req.query.category as string;
    }
    if (req.query.priority) {
      filters.priority = req.query.priority as string;
    }
    if (req.query.startDate) {
      filters.startDate = req.query.startDate as string;
    }
    if (req.query.endDate) {
      filters.endDate = req.query.endDate as string;
    }
    if (req.query.limit) {
      filters.limit = parseInt(req.query.limit as string);
    }

    const notifications = await notificationService.listNotifications(filters);

    res.json({
      success: true,
      count: notifications.length,
      notifications
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to list notifications'
    });
  }
});

/**
 * PATCH /api/notifications/:notificationId/read
 * Mark notification as read
 */
router.patch('/:notificationId/read', async (req: Request, res: Response) => {
  try {
    const { notificationId } = req.params;
    const result = await notificationService.markAsRead(notificationId);

    if (result.success) {
      res.json({
        success: true,
        message: 'Notification marked as read'
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to mark notification as read'
    });
  }
});

/**
 * POST /api/notifications/mark-all-read
 * Mark all notifications as read for a user
 */
router.post('/mark-all-read', async (req: Request, res: Response) => {
  try {
    const { userId } = req.body;

    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'userId is required'
      });
    }

    const result = await notificationService.markAllAsRead(userId);

    if (result.success) {
      res.json({
        success: true,
        count: result.count,
        message: `${result.count} notifications marked as read`
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to mark all notifications as read'
    });
  }
});

/**
 * DELETE /api/notifications/:notificationId
 * Delete notification
 */
router.delete('/:notificationId', async (req: Request, res: Response) => {
  try {
    const { notificationId } = req.params;
    const result = await notificationService.deleteNotification(notificationId);

    if (result.success) {
      res.json({
        success: true,
        message: 'Notification deleted successfully'
      });
    } else {
      res.status(400).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to delete notification'
    });
  }
});

/**
 * GET /api/notifications/unread-count
 * Get unread notification count for a user
 */
router.get('/unread-count', async (req: Request, res: Response) => {
  try {
    const { userId } = req.query;

    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'userId is required'
      });
    }

    const count = await notificationService.getUnreadCount(userId as string);

    res.json({
      success: true,
      count
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to get unread count'
    });
  }
});

// ============================================================================
// NOTIFICATION STATISTICS ENDPOINTS
// ============================================================================

/**
 * GET /api/notifications/stats/overview
 * Get notification statistics
 */
router.get('/stats/overview', async (req: Request, res: Response) => {
  try {
    const filters: any = {};

    if (req.query.userId) {
      filters.userId = req.query.userId as string;
    }
    if (req.query.startDate) {
      filters.startDate = req.query.startDate as string;
    }
    if (req.query.endDate) {
      filters.endDate = req.query.endDate as string;
    }

    const stats = await notificationService.getStatistics(filters);

    res.json({
      success: true,
      stats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch statistics'
    });
  }
});

// ============================================================================
// UTILITY ENDPOINTS
// ============================================================================

/**
 * POST /api/notifications/clear-cache
 * Clear notifications cache
 */
router.post('/clear-cache', (req: Request, res: Response) => {
  try {
    notificationService.clearCache();
    res.json({
      success: true,
      message: 'Notifications cache cleared successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to clear cache'
    });
  }
});

/**
 * GET /api/notifications/health
 * Health check endpoint
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'Notifications module operational',
    timestamp: new Date().toISOString(),
    services: {
      notifications: 'available',
      channels: 'available',
      statistics: 'available'
    }
  });
});

export default router;
