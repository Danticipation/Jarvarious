import { Router, Request, Response } from 'express';
import userService from './userService.js';
import teamService from './teamService.js';

const router = Router();

// ============================================================================
// AUTHENTICATION ENDPOINTS
// ============================================================================

/**
 * POST /api/users/auth/login
 * Authenticate user
 */
router.post('/auth/login', async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        error: 'Email and password are required'
      });
    }

    const result = await userService.authenticate(email, password);

    if (result.success) {
      res.json({
        success: true,
        user: result.user,
        token: result.token,
        refreshToken: result.refreshToken
      });
    } else {
      res.status(401).json({
        success: false,
        error: result.error
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Authentication failed'
    });
  }
});

/**
 * POST /api/users/auth/verify
 * Verify JWT token
 */
router.post('/auth/verify', (req: Request, res: Response) => {
  try {
    const { token } = req.body;

    if (!token) {
      return res.status(400).json({
        success: false,
        error: 'Token is required'
      });
    }

    const decoded = userService.verifyToken(token);

    if (decoded) {
      res.json({
        success: true,
        decoded
      });
    } else {
      res.status(401).json({
        success: false,
        error: 'Invalid or expired token'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Token verification failed'
    });
  }
});

// ============================================================================
// USER ENDPOINTS
// ============================================================================

/**
 * POST /api/users
 * Create a new user
 */
router.post('/', async (req: Request, res: Response) => {
  try {
    const user = req.body;

    if (!user.email || !user.password || !user.firstName || !user.lastName || !user.role) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: email, password, firstName, lastName, role'
      });
    }

    const result = await userService.createUser(user);

    if (result.success) {
      res.status(201).json({
        success: true,
        userId: result.userId,
        message: 'User created successfully'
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
      error: error instanceof Error ? error.message : 'Failed to create user'
    });
  }
});

/**
 * GET /api/users/:userId
 * Get user by ID
 */
router.get('/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const user = await userService.getUser(userId);

    if (user) {
      res.json({
        success: true,
        user
      });
    } else {
      res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch user'
    });
  }
});

/**
 * GET /api/users/email/:email
 * Get user by email
 */
router.get('/email/:email', async (req: Request, res: Response) => {
  try {
    const { email } = req.params;
    const user = await userService.getUserByEmail(email);

    if (user) {
      res.json({
        success: true,
        user
      });
    } else {
      res.status(404).json({
        success: false,
        error: 'User not found'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch user'
    });
  }
});

/**
 * GET /api/users
 * List users with optional filters
 */
router.get('/', async (req: Request, res: Response) => {
  try {
    const filters: any = {};

    if (req.query.role) {
      filters.role = req.query.role as string;
    }
    if (req.query.status) {
      filters.status = req.query.status as string;
    }
    if (req.query.teamId) {
      filters.teamId = req.query.teamId as string;
    }
    if (req.query.limit) {
      filters.limit = parseInt(req.query.limit as string);
    }

    const users = await userService.listUsers(filters);

    res.json({
      success: true,
      count: users.length,
      users
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to list users'
    });
  }
});

/**
 * PATCH /api/users/:userId
 * Update user
 */
router.patch('/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const updates = req.body;

    const result = await userService.updateUser(userId, updates);

    if (result.success) {
      res.json({
        success: true,
        message: 'User updated successfully'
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
      error: error instanceof Error ? error.message : 'Failed to update user'
    });
  }
});

/**
 * DELETE /api/users/:userId
 * Delete user
 */
router.delete('/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const result = await userService.deleteUser(userId);

    if (result.success) {
      res.json({
        success: true,
        message: 'User deleted successfully'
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
      error: error instanceof Error ? error.message : 'Failed to delete user'
    });
  }
});

/**
 * POST /api/users/:userId/change-password
 * Change user password
 */
router.post('/:userId/change-password', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        error: 'Current password and new password are required'
      });
    }

    const result = await userService.changePassword(userId, currentPassword, newPassword);

    if (result.success) {
      res.json({
        success: true,
        message: 'Password changed successfully'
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
      error: error instanceof Error ? error.message : 'Failed to change password'
    });
  }
});

/**
 * POST /api/users/:userId/reset-password
 * Reset user password (admin function)
 */
router.post('/:userId/reset-password', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const { newPassword } = req.body;

    if (!newPassword) {
      return res.status(400).json({
        success: false,
        error: 'New password is required'
      });
    }

    const result = await userService.resetPassword(userId, newPassword);

    if (result.success) {
      res.json({
        success: true,
        message: 'Password reset successfully'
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
      error: error instanceof Error ? error.message : 'Failed to reset password'
    });
  }
});

// ============================================================================
// USER STATISTICS ENDPOINTS
// ============================================================================

/**
 * GET /api/users/stats/overview
 * Get user statistics
 */
router.get('/stats/overview', async (req: Request, res: Response) => {
  try {
    const filters: any = {};

    if (req.query.startDate) {
      filters.startDate = req.query.startDate as string;
    }
    if (req.query.endDate) {
      filters.endDate = req.query.endDate as string;
    }

    const stats = await userService.getStatistics(filters);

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
// TEAM ENDPOINTS
// ============================================================================

/**
 * POST /api/users/teams
 * Create a new team
 */
router.post('/teams', async (req: Request, res: Response) => {
  try {
    const team = req.body;

    if (!team.name || !team.teamType) {
      return res.status(400).json({
        success: false,
        error: 'Missing required fields: name, teamType'
      });
    }

    const result = await teamService.createTeam(team);

    if (result.success) {
      res.status(201).json({
        success: true,
        teamId: result.teamId,
        message: 'Team created successfully'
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
      error: error instanceof Error ? error.message : 'Failed to create team'
    });
  }
});

/**
 * GET /api/users/teams/:teamId
 * Get team by ID
 */
router.get('/teams/:teamId', async (req: Request, res: Response) => {
  try {
    const { teamId } = req.params;
    const team = await teamService.getTeam(teamId);

    if (team) {
      res.json({
        success: true,
        team
      });
    } else {
      res.status(404).json({
        success: false,
        error: 'Team not found'
      });
    }
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch team'
    });
  }
});

/**
 * GET /api/users/teams
 * List teams with optional filters
 */
router.get('/teams', async (req: Request, res: Response) => {
  try {
    const filters: any = {};

    if (req.query.teamType) {
      filters.teamType = req.query.teamType as string;
    }
    if (req.query.status) {
      filters.status = req.query.status as string;
    }
    if (req.query.leaderId) {
      filters.leaderId = req.query.leaderId as string;
    }
    if (req.query.limit) {
      filters.limit = parseInt(req.query.limit as string);
    }

    const teams = await teamService.listTeams(filters);

    res.json({
      success: true,
      count: teams.length,
      teams
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to list teams'
    });
  }
});

/**
 * PATCH /api/users/teams/:teamId
 * Update team
 */
router.patch('/teams/:teamId', async (req: Request, res: Response) => {
  try {
    const { teamId } = req.params;
    const updates = req.body;

    const result = await teamService.updateTeam(teamId, updates);

    if (result.success) {
      res.json({
        success: true,
        message: 'Team updated successfully'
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
      error: error instanceof Error ? error.message : 'Failed to update team'
    });
  }
});

/**
 * DELETE /api/users/teams/:teamId
 * Delete team
 */
router.delete('/teams/:teamId', async (req: Request, res: Response) => {
  try {
    const { teamId } = req.params;
    const result = await teamService.deleteTeam(teamId);

    if (result.success) {
      res.json({
        success: true,
        message: 'Team deleted successfully'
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
      error: error instanceof Error ? error.message : 'Failed to delete team'
    });
  }
});

// ============================================================================
// TEAM MEMBER ENDPOINTS
// ============================================================================

/**
 * POST /api/users/teams/:teamId/members
 * Add member to team
 */
router.post('/teams/:teamId/members', async (req: Request, res: Response) => {
  try {
    const { teamId } = req.params;
    const { userId, role, addedBy } = req.body;

    if (!userId) {
      return res.status(400).json({
        success: false,
        error: 'userId is required'
      });
    }

    const result = await teamService.addMember(teamId, userId, role || 'member', addedBy);

    if (result.success) {
      res.status(201).json({
        success: true,
        memberId: result.memberId,
        message: 'Member added successfully'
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
      error: error instanceof Error ? error.message : 'Failed to add member'
    });
  }
});

/**
 * DELETE /api/users/teams/:teamId/members/:userId
 * Remove member from team
 */
router.delete('/teams/:teamId/members/:userId', async (req: Request, res: Response) => {
  try {
    const { teamId, userId } = req.params;
    const result = await teamService.removeMember(teamId, userId);

    if (result.success) {
      res.json({
        success: true,
        message: 'Member removed successfully'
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
      error: error instanceof Error ? error.message : 'Failed to remove member'
    });
  }
});

/**
 * GET /api/users/teams/:teamId/members
 * Get team members
 */
router.get('/teams/:teamId/members', async (req: Request, res: Response) => {
  try {
    const { teamId } = req.params;
    const members = await teamService.getMembers(teamId);

    res.json({
      success: true,
      count: members.length,
      members
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch members'
    });
  }
});

/**
 * PATCH /api/users/teams/:teamId/members/:userId/role
 * Update member role
 */
router.patch('/teams/:teamId/members/:userId/role', async (req: Request, res: Response) => {
  try {
    const { teamId, userId } = req.params;
    const { role } = req.body;

    if (!role) {
      return res.status(400).json({
        success: false,
        error: 'role is required'
      });
    }

    const result = await teamService.updateMemberRole(teamId, userId, role);

    if (result.success) {
      res.json({
        success: true,
        message: 'Member role updated successfully'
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
      error: error instanceof Error ? error.message : 'Failed to update member role'
    });
  }
});

/**
 * GET /api/users/:userId/teams
 * Get user's teams
 */
router.get('/:userId/teams', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const teams = await teamService.getUserTeams(userId);

    res.json({
      success: true,
      count: teams.length,
      teams
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch user teams'
    });
  }
});

// ============================================================================
// TEAM STATISTICS ENDPOINTS
// ============================================================================

/**
 * GET /api/users/teams/stats/overview
 * Get team statistics
 */
router.get('/teams/stats/overview', async (req: Request, res: Response) => {
  try {
    const stats = await teamService.getStatistics();

    res.json({
      success: true,
      stats
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to fetch team statistics'
    });
  }
});

// ============================================================================
// UTILITY ENDPOINTS
// ============================================================================

/**
 * POST /api/users/clear-cache
 * Clear users cache
 */
router.post('/clear-cache', (req: Request, res: Response) => {
  try {
    userService.clearCache();
    res.json({
      success: true,
      message: 'Users cache cleared successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to clear cache'
    });
  }
});

/**
 * POST /api/users/teams/clear-cache
 * Clear teams cache
 */
router.post('/teams/clear-cache', (req: Request, res: Response) => {
  try {
    teamService.clearCache();
    res.json({
      success: true,
      message: 'Teams cache cleared successfully'
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error instanceof Error ? error.message : 'Failed to clear cache'
    });
  }
});

/**
 * GET /api/users/health
 * Health check endpoint
 */
router.get('/health', (req: Request, res: Response) => {
  res.json({
    success: true,
    message: 'Users & Teams module operational',
    timestamp: new Date().toISOString(),
    services: {
      userManagement: 'available',
      teamManagement: 'available',
      authentication: 'available',
      statistics: 'available'
    }
  });
});

export default router;
