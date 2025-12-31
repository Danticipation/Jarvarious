// ============================================================================
// Feedback API Routes
// ============================================================================

import { Router, Request, Response } from 'express';
import { createFeedbackAirtableAdapter } from './feedbackAirtableAdapter';

const router = Router();
const feedbackAdapter = createFeedbackAirtableAdapter();

// ============================================================================
// Feature Requests
// ============================================================================

// GET /api/feedback/requests - Get all feature requests
router.get('/requests', async (req: Request, res: Response) => {
  try {
    const { userId } = req.query;

    const requests = await feedbackAdapter.getAllRequests();

    // If userId provided, add userVoted flag
    if (userId && typeof userId === 'string') {
      const userVotes = await feedbackAdapter.getUserVotes(userId);

      const requestsWithVoteStatus = requests.map((request) => ({
        ...request,
        userVoted: userVotes.includes(request.id!),
      }));

      return res.json({
        success: true,
        data: {
          requests: requestsWithVoteStatus,
          total: requestsWithVoteStatus.length,
        },
      });
    }

    res.json({
      success: true,
      data: {
        requests,
        total: requests.length,
      },
    });
  } catch (error: any) {
    console.error('Get requests error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to fetch feature requests',
    });
  }
});

// POST /api/feedback/requests - Create new feature request
router.post('/requests', async (req: Request, res: Response) => {
  try {
    const { title, description, area, importance, userId, userName } = req.body;

    if (!title || !description || !area || !importance) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: title, description, area, importance',
      });
    }

    const request = await feedbackAdapter.createRequest({
      title,
      description,
      area,
      importance,
      status: 'under-review',
      userId,
      userName,
      createdAt: new Date().toISOString(),
    });

    res.status(201).json({
      success: true,
      data: { request },
    });
  } catch (error: any) {
    console.error('Create request error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to create feature request',
    });
  }
});

// GET /api/feedback/requests/:id - Get specific feature request
router.get('/requests/:id', async (req: Request, res: Response) => {
  try {
    const request = await feedbackAdapter.getRequest(req.params.id);

    if (!request) {
      return res.status(404).json({
        success: false,
        error: 'Feature request not found',
      });
    }

    res.json({
      success: true,
      data: { request },
    });
  } catch (error: any) {
    console.error('Get request error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to fetch feature request',
    });
  }
});

// PATCH /api/feedback/requests/:id - Update feature request status (admin only)
router.patch('/requests/:id', async (req: Request, res: Response) => {
  try {
    const { status, internalNotes } = req.body;

    if (!status) {
      return res.status(400).json({
        success: false,
        error: 'Status is required',
      });
    }

    const request = await feedbackAdapter.updateRequestStatus(
      req.params.id,
      status,
      internalNotes
    );

    res.json({
      success: true,
      data: { request },
    });
  } catch (error: any) {
    console.error('Update request error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to update feature request',
    });
  }
});

// ============================================================================
// Voting
// ============================================================================

// POST /api/feedback/vote - Toggle vote on feature request
router.post('/vote', async (req: Request, res: Response) => {
  try {
    const { requestId, userId } = req.body;

    if (!requestId || !userId) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: requestId, userId',
      });
    }

    // Check if user has already voted
    const hasVoted = await feedbackAdapter.hasUserVoted(requestId, userId);

    if (hasVoted) {
      // Remove vote
      await feedbackAdapter.removeVote(requestId, userId);

      const newVoteCount = await feedbackAdapter.getVoteCount(requestId);

      return res.json({
        success: true,
        data: {
          voted: false,
          newVoteCount,
        },
      });
    } else {
      // Add vote
      await feedbackAdapter.addVote(requestId, userId);

      const newVoteCount = await feedbackAdapter.getVoteCount(requestId);

      return res.json({
        success: true,
        data: {
          voted: true,
          newVoteCount,
        },
      });
    }
  } catch (error: any) {
    console.error('Vote error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to process vote',
    });
  }
});

// GET /api/feedback/votes/:userId - Get user's votes
router.get('/votes/:userId', async (req: Request, res: Response) => {
  try {
    const requestIds = await feedbackAdapter.getUserVotes(req.params.userId);

    res.json({
      success: true,
      data: {
        requestIds,
        total: requestIds.length,
      },
    });
  } catch (error: any) {
    console.error('Get votes error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to fetch votes',
    });
  }
});

// ============================================================================
// Health Check
// ============================================================================

// GET /api/feedback/health
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    module: 'feedback',
    status: 'healthy',
    timestamp: new Date().toISOString(),
  });
});

// ============================================================================
// Export
// ============================================================================

export default router;
