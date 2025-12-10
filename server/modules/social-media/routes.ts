import { Router, Request, Response } from "express";
import { socialMediaService } from "./socialMediaService.js";

const router = Router();

// ============================================================================
// Account Management Endpoints
// ============================================================================

/**
 * POST /api/social/accounts
 * Connect social media account
 */
router.post('/accounts', async (req: Request, res: Response) => {
  try {
    const {
      platform,
      accountName,
      accountId,
      username,
      profileUrl,
      profileImageUrl,
      accessToken,
      refreshToken,
      tokenExpiresAt,
      followers,
      following,
      organizationId
    } = req.body;

    if (!platform || !accountName || !accountId || !username || !profileUrl || !accessToken || !organizationId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields'
      });
    }

    const account = await socialMediaService.connectAccount({
      platform,
      accountName,
      accountId,
      username,
      profileUrl,
      profileImageUrl,
      accessToken,
      refreshToken,
      tokenExpiresAt,
      followers: followers || 0,
      following: following || 0,
      organizationId
    });

    res.status(201).json({ success: true, account });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/social/accounts
 * List social media accounts
 */
router.get('/accounts', async (req: Request, res: Response) => {
  try {
    const { platform, status, organizationId } = req.query;

    const accounts = await socialMediaService.listAccounts({
      platform: platform as any,
      status: status as any,
      organizationId: organizationId as string
    });

    res.json({ success: true, count: accounts.length, accounts });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/social/accounts/:accountId
 * Get social media account
 */
router.get('/accounts/:accountId', async (req: Request, res: Response) => {
  try {
    const { accountId } = req.params;

    const account = await socialMediaService.getAccount(accountId);
    if (!account) {
      return res.status(404).json({ success: false, error: 'Account not found' });
    }

    res.json({ success: true, account });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/social/accounts/:accountId/refresh
 * Refresh account token
 */
router.post('/accounts/:accountId/refresh', async (req: Request, res: Response) => {
  try {
    const { accountId } = req.params;
    const { accessToken, refreshToken, tokenExpiresAt } = req.body;

    if (!accessToken) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: accessToken'
      });
    }

    const account = await socialMediaService.refreshAccountToken(accountId, {
      accessToken,
      refreshToken,
      tokenExpiresAt
    });

    res.json({ success: true, account });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/social/accounts/:accountId/sync
 * Sync account metrics
 */
router.post('/accounts/:accountId/sync', async (req: Request, res: Response) => {
  try {
    const { accountId } = req.params;
    const { followers, following } = req.body;

    if (followers === undefined || following === undefined) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: followers, following'
      });
    }

    const account = await socialMediaService.syncAccountMetrics(accountId, {
      followers,
      following
    });

    res.json({ success: true, account });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/social/accounts/:accountId
 * Disconnect account
 */
router.delete('/accounts/:accountId', async (req: Request, res: Response) => {
  try {
    const { accountId } = req.params;

    await socialMediaService.disconnectAccount(accountId);
    res.json({ success: true, message: 'Account disconnected successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Post Management Endpoints
// ============================================================================

/**
 * POST /api/social/posts
 * Create social media post
 */
router.post('/posts', async (req: Request, res: Response) => {
  try {
    const {
      content,
      type,
      platforms,
      accounts,
      media,
      scheduledAt,
      hashtags,
      mentions,
      location,
      settings,
      author
    } = req.body;

    if (!content || !type || !platforms || !accounts || !author) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields'
      });
    }

    const post = await socialMediaService.createPost({
      content,
      type,
      platforms,
      accounts,
      media,
      scheduledAt,
      hashtags,
      mentions,
      location,
      settings,
      author
    });

    res.status(201).json({ success: true, post });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/social/posts
 * List social media posts
 */
router.get('/posts', async (req: Request, res: Response) => {
  try {
    const { status, platform, author, search, startDate, endDate, limit } = req.query;

    const posts = await socialMediaService.listPosts({
      status: status as any,
      platform: platform as any,
      author: author as string,
      search: search as string,
      startDate: startDate as string,
      endDate: endDate as string,
      limit: limit ? parseInt(limit as string) : undefined
    });

    res.json({ success: true, count: posts.length, posts });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/social/posts/:postId
 * Get social media post
 */
router.get('/posts/:postId', async (req: Request, res: Response) => {
  try {
    const { postId } = req.params;

    const post = await socialMediaService.getPost(postId);
    if (!post) {
      return res.status(404).json({ success: false, error: 'Post not found' });
    }

    res.json({ success: true, post });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PATCH /api/social/posts/:postId
 * Update social media post
 */
router.patch('/posts/:postId', async (req: Request, res: Response) => {
  try {
    const { postId } = req.params;
    const { content, media, scheduledAt, hashtags, mentions, location, settings } = req.body;

    const post = await socialMediaService.updatePost(postId, {
      content,
      media,
      scheduledAt,
      hashtags,
      mentions,
      location,
      settings
    });

    res.json({ success: true, post });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * DELETE /api/social/posts/:postId
 * Delete social media post
 */
router.delete('/posts/:postId', async (req: Request, res: Response) => {
  try {
    const { postId } = req.params;

    await socialMediaService.deletePost(postId);
    res.json({ success: true, message: 'Post deleted successfully' });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/social/posts/:postId/publish
 * Publish social media post
 */
router.post('/posts/:postId/publish', async (req: Request, res: Response) => {
  try {
    const { postId } = req.params;

    const post = await socialMediaService.publishPost(postId);
    res.json({ success: true, post });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/social/posts/:postId/schedule
 * Schedule social media post
 */
router.post('/posts/:postId/schedule', async (req: Request, res: Response) => {
  try {
    const { postId } = req.params;
    const { scheduledAt } = req.body;

    if (!scheduledAt) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: scheduledAt'
      });
    }

    const post = await socialMediaService.schedulePost(postId, scheduledAt);
    res.json({ success: true, post });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * PATCH /api/social/posts/:postId/metrics
 * Update post metrics
 */
router.patch('/posts/:postId/metrics', async (req: Request, res: Response) => {
  try {
    const { postId } = req.params;
    const metrics = req.body;

    const post = await socialMediaService.updatePostMetrics(postId, metrics);
    res.json({ success: true, post });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Comment Management Endpoints
// ============================================================================

/**
 * GET /api/social/comments
 * Get comments
 */
router.get('/comments', async (req: Request, res: Response) => {
  try {
    const { postId, platform, sentiment, includeReplies, limit } = req.query;

    const comments = await socialMediaService.getComments({
      postId: postId as string,
      platform: platform as any,
      sentiment: sentiment as any,
      includeReplies: includeReplies === 'true',
      limit: limit ? parseInt(limit as string) : undefined
    });

    res.json({ success: true, count: comments.length, comments });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/social/comments/:commentId/reply
 * Reply to comment
 */
router.post('/comments/:commentId/reply', async (req: Request, res: Response) => {
  try {
    const { commentId } = req.params;
    const { postId, platform, content } = req.body;

    if (!postId || !platform || !content) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: postId, platform, content'
      });
    }

    const comment = await socialMediaService.replyToComment({
      commentId,
      postId,
      platform,
      content
    });

    res.status(201).json({ success: true, comment });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/social/comments/:commentId/hide
 * Hide comment
 */
router.post('/comments/:commentId/hide', async (req: Request, res: Response) => {
  try {
    const { commentId } = req.params;

    const comment = await socialMediaService.hideComment(commentId);
    res.json({ success: true, comment });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Content Calendar Endpoints
// ============================================================================

/**
 * POST /api/social/calendars
 * Create content calendar
 */
router.post('/calendars', async (req: Request, res: Response) => {
  try {
    const { name, description, startDate, endDate, tags, color, createdBy } = req.body;

    if (!name || !startDate || !endDate || !createdBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, startDate, endDate, createdBy'
      });
    }

    const calendar = await socialMediaService.createCalendar({
      name,
      description,
      startDate,
      endDate,
      tags,
      color,
      createdBy
    });

    res.status(201).json({ success: true, calendar });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/social/calendars
 * List content calendars
 */
router.get('/calendars', async (req: Request, res: Response) => {
  try {
    const calendars = await socialMediaService.listCalendars();
    res.json({ success: true, count: calendars.length, calendars });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/social/calendars/:calendarId/posts
 * Add post to calendar
 */
router.post('/calendars/:calendarId/posts', async (req: Request, res: Response) => {
  try {
    const { calendarId } = req.params;
    const { postId } = req.body;

    if (!postId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required field: postId'
      });
    }

    const calendar = await socialMediaService.addPostToCalendar(calendarId, postId);
    res.json({ success: true, calendar });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Analytics & Reporting Endpoints
// ============================================================================

/**
 * POST /api/social/reports
 * Generate analytics report
 */
router.post('/reports', async (req: Request, res: Response) => {
  try {
    const { name, type, startDate, endDate, platforms, accounts, createdBy } = req.body;

    if (!name || !type || !startDate || !endDate || !platforms || !accounts || !createdBy) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields'
      });
    }

    const report = await socialMediaService.generateReport({
      name,
      type,
      startDate,
      endDate,
      platforms,
      accounts,
      createdBy
    });

    res.status(201).json({ success: true, report });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/social/reports
 * List analytics reports
 */
router.get('/reports', async (req: Request, res: Response) => {
  try {
    const { type, limit } = req.query;

    const reports = await socialMediaService.listReports({
      type: type as string,
      limit: limit ? parseInt(limit as string) : undefined
    });

    res.json({ success: true, count: reports.length, reports });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/social/hashtags/:hashtag/analytics
 * Get hashtag analytics
 */
router.get('/hashtags/:hashtag/analytics', async (req: Request, res: Response) => {
  try {
    const { hashtag } = req.params;

    const analytics = await socialMediaService.getHashtagAnalytics(hashtag);
    res.json({ success: true, analytics });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * POST /api/social/competitors
 * Add competitor
 */
router.post('/competitors', async (req: Request, res: Response) => {
  try {
    const { competitorName, platform, username, profileUrl } = req.body;

    if (!competitorName || !platform || !username || !profileUrl) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: competitorName, platform, username, profileUrl'
      });
    }

    const competitor = await socialMediaService.addCompetitor({
      competitorName,
      platform,
      username,
      profileUrl
    });

    res.status(201).json({ success: true, competitor });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * GET /api/social/competitors
 * List competitors
 */
router.get('/competitors', async (req: Request, res: Response) => {
  try {
    const { platform } = req.query;

    const competitors = await socialMediaService.listCompetitors(platform as any);
    res.json({ success: true, count: competitors.length, competitors });
  } catch (error: any) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ============================================================================
// Health Check Endpoint
// ============================================================================

/**
 * GET /api/social/health
 * Health check endpoint
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    module: 'social-media',
    status: 'healthy',
    timestamp: new Date().toISOString(),
    services: {
      accounts: 'available',
      posts: 'available',
      comments: 'available',
      calendars: 'available',
      analytics: 'available',
      competitors: 'available'
    }
  });
});

export default router;
