/**
 * TradeFlo Users API
 *
 * Handles user management within companies
 *
 * Features:
 * - User CRUD operations with role-based access
 * - Technician-specific fields (certifications, skills, vehicle assignments)
 * - Password management
 * - MFA enrollment
 * - User profile management
 *
 * Security:
 * - JWT authentication required
 * - Role-based access control (admin/owner for user management)
 * - Tenant isolation enforced (users can only manage users in their company)
 * - Password complexity requirements
 */

import { Router, Request, Response } from 'express';
import { z } from 'zod';
import { db } from '../../db/tradeflo';
import { tfUsers, type TfUser } from '../../db/schema/tradeflo';
import { eq, and, isNull, or, ilike, sql } from 'drizzle-orm';
import { authenticate, requireRole, requirePermission, requireCompanyAccess } from '../../middleware/auth.tradeflo';
import {
  register,
  changePassword,
  enableMFA,
  verifyAndEnableMFA,
  disableMFA,
  hashPassword
} from '../../services/auth.tradeflo';
import { fromZodError } from 'zod-validation-error';

const router = Router();

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  phone: z.string().min(10).max(20).optional(),
  role: z.enum(['owner', 'admin', 'dispatcher', 'technician', 'sales', 'accountant']),
  title: z.string().max(100).optional(),

  // Technician-specific fields
  isTechnician: z.boolean().default(false),
  hourlyRate: z.number().min(0).max(500).optional(),
  certifications: z.array(z.string()).optional(),
  skills: z.array(z.string()).optional(),
  emergencyContact: z.object({
    name: z.string(),
    phone: z.string(),
    relationship: z.string(),
  }).optional(),
});

const updateUserSchema = z.object({
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  phone: z.string().min(10).max(20).optional(),
  title: z.string().max(100).optional(),
  photoUrl: z.string().url().optional(),
  bio: z.string().max(1000).optional(),
  status: z.enum(['active', 'inactive', 'suspended']).optional(),

  // Technician fields
  hourlyRate: z.number().min(0).max(500).optional(),
  certifications: z.array(z.string()).optional(),
  skills: z.array(z.string()).optional(),
  emergencyContact: z.object({
    name: z.string(),
    phone: z.string(),
    relationship: z.string(),
  }).optional(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string(),
  newPassword: z.string().min(8),
});

const updatePermissionsSchema = z.object({
  permissions: z.array(z.string()),
});

const searchUsersSchema = z.object({
  query: z.string().optional(),
  role: z.enum(['owner', 'admin', 'dispatcher', 'technician', 'sales', 'accountant']).optional(),
  status: z.enum(['active', 'inactive', 'suspended']).optional(),
  isTechnician: z.boolean().optional(),
  limit: z.number().min(1).max(100).default(50),
  offset: z.number().min(0).default(0),
});

// ============================================================================
// ENDPOINTS
// ============================================================================

/**
 * GET /api/tradeflo/users
 * List all users in the company with optional filtering
 */
router.get('/', authenticate, async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Parse query parameters
    const validationResult = searchUsersSchema.safeParse(req.query);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const { query, role, status, isTechnician, limit, offset } = validationResult.data;

    // Build where conditions
    const conditions = [
      eq(tfUsers.companyId, req.user.companyId),
      isNull(tfUsers.deletedAt),
    ];

    if (role) {
      conditions.push(eq(tfUsers.role, role));
    }

    if (status) {
      conditions.push(eq(tfUsers.status, status));
    }

    if (isTechnician !== undefined) {
      conditions.push(eq(tfUsers.isTechnician, isTechnician));
    }

    if (query) {
      conditions.push(
        or(
          ilike(tfUsers.firstName, `%${query}%`),
          ilike(tfUsers.lastName, `%${query}%`),
          ilike(tfUsers.email, `%${query}%`)
        )!
      );
    }

    // Fetch users
    const users = await db
      .select({
        id: tfUsers.id,
        email: tfUsers.email,
        firstName: tfUsers.firstName,
        lastName: tfUsers.lastName,
        phone: tfUsers.phone,
        role: tfUsers.role,
        title: tfUsers.title,
        photoUrl: tfUsers.photoUrl,
        status: tfUsers.status,
        isTechnician: tfUsers.isTechnician,
        hourlyRate: tfUsers.hourlyRate,
        certifications: tfUsers.certifications,
        skills: tfUsers.skills,
        lastLoginAt: tfUsers.lastLoginAt,
        createdAt: tfUsers.createdAt,
        // Exclude sensitive fields like passwordHash, mfaSecret
      })
      .from(tfUsers)
      .where(and(...conditions))
      .limit(limit)
      .offset(offset)
      .orderBy(tfUsers.createdAt);

    // Get total count for pagination
    const [countResult] = await db
      .select({ count: sql<number>`count(*)::int` })
      .from(tfUsers)
      .where(and(...conditions));

    res.json({
      users,
      pagination: {
        total: countResult.count,
        limit,
        offset,
        hasMore: offset + limit < countResult.count,
      },
    });
  } catch (error) {
    console.error('Error fetching users:', error);
    res.status(500).json({ error: 'Failed to fetch users' });
  }
});

/**
 * GET /api/tradeflo/users/:id
 * Get specific user by ID
 */
router.get('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const [user] = await db
      .select({
        id: tfUsers.id,
        email: tfUsers.email,
        firstName: tfUsers.firstName,
        lastName: tfUsers.lastName,
        phone: tfUsers.phone,
        role: tfUsers.role,
        title: tfUsers.title,
        photoUrl: tfUsers.photoUrl,
        bio: tfUsers.bio,
        status: tfUsers.status,
        permissions: tfUsers.permissions,
        isTechnician: tfUsers.isTechnician,
        hourlyRate: tfUsers.hourlyRate,
        certifications: tfUsers.certifications,
        skills: tfUsers.skills,
        emergencyContact: tfUsers.emergencyContact,
        vehicleAssignments: tfUsers.vehicleAssignments,
        mfaEnabled: tfUsers.mfaEnabled,
        lastLoginAt: tfUsers.lastLoginAt,
        createdAt: tfUsers.createdAt,
        updatedAt: tfUsers.updatedAt,
      })
      .from(tfUsers)
      .where(
        and(
          eq(tfUsers.id, id),
          eq(tfUsers.companyId, req.user.companyId),
          isNull(tfUsers.deletedAt)
        )
      )
      .limit(1);

    if (!user) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(user);
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Failed to fetch user' });
  }
});

/**
 * POST /api/tradeflo/users
 * Create new user (admin/owner only)
 */
router.post('/', authenticate, requireRole('owner', 'admin'), async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Validate request body
    const validationResult = createUserSchema.safeParse(req.body);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const data = validationResult.data;

    // Use the register function from auth service
    const tokens = await register({
      email: data.email,
      password: data.password,
      firstName: data.firstName,
      lastName: data.lastName,
      phone: data.phone,
      companyId: req.user.companyId,
      role: data.role,
    });

    // Update additional fields if provided
    if (data.title || data.isTechnician || data.hourlyRate || data.certifications || data.skills || data.emergencyContact) {
      await db
        .update(tfUsers)
        .set({
          title: data.title,
          isTechnician: data.isTechnician,
          hourlyRate: data.hourlyRate,
          certifications: data.certifications || [],
          skills: data.skills || [],
          emergencyContact: data.emergencyContact,
        })
        .where(eq(tfUsers.id, tokens.user.id));
    }

    // Fetch the complete user record
    const [newUser] = await db
      .select({
        id: tfUsers.id,
        email: tfUsers.email,
        firstName: tfUsers.firstName,
        lastName: tfUsers.lastName,
        phone: tfUsers.phone,
        role: tfUsers.role,
        title: tfUsers.title,
        status: tfUsers.status,
        isTechnician: tfUsers.isTechnician,
        createdAt: tfUsers.createdAt,
      })
      .from(tfUsers)
      .where(eq(tfUsers.id, tokens.user.id))
      .limit(1);

    res.status(201).json(newUser);
  } catch (error) {
    console.error('Error creating user:', error);
    if (error instanceof Error && error.message.includes('Email already registered')) {
      return res.status(409).json({ error: 'Email already registered' });
    }
    res.status(500).json({ error: 'Failed to create user' });
  }
});

/**
 * PATCH /api/tradeflo/users/:id
 * Update user information
 */
router.patch('/:id', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Users can update their own profile, or admins/owners can update any user in their company
    const canUpdate =
      id === req.user.id ||
      req.user.role === 'owner' ||
      req.user.role === 'admin';

    if (!canUpdate) {
      return res.status(403).json({ error: 'Insufficient permissions to update this user' });
    }

    // Validate request body
    const validationResult = updateUserSchema.safeParse(req.body);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const data = validationResult.data;

    // Check if user exists and belongs to same company
    const [existingUser] = await db
      .select()
      .from(tfUsers)
      .where(
        and(
          eq(tfUsers.id, id),
          eq(tfUsers.companyId, req.user.companyId),
          isNull(tfUsers.deletedAt)
        )
      )
      .limit(1);

    if (!existingUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Update user
    const [updatedUser] = await db
      .update(tfUsers)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(tfUsers.id, id))
      .returning({
        id: tfUsers.id,
        email: tfUsers.email,
        firstName: tfUsers.firstName,
        lastName: tfUsers.lastName,
        phone: tfUsers.phone,
        role: tfUsers.role,
        title: tfUsers.title,
        photoUrl: tfUsers.photoUrl,
        bio: tfUsers.bio,
        status: tfUsers.status,
        updatedAt: tfUsers.updatedAt,
      });

    res.json(updatedUser);
  } catch (error) {
    console.error('Error updating user:', error);
    res.status(500).json({ error: 'Failed to update user' });
  }
});

/**
 * PUT /api/tradeflo/users/:id/permissions
 * Update user permissions (owner/admin only)
 */
router.put('/:id/permissions', authenticate, requireRole('owner', 'admin'), async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Validate request body
    const validationResult = updatePermissionsSchema.safeParse(req.body);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const { permissions } = validationResult.data;

    // Check if user exists and belongs to same company
    const [existingUser] = await db
      .select()
      .from(tfUsers)
      .where(
        and(
          eq(tfUsers.id, id),
          eq(tfUsers.companyId, req.user.companyId),
          isNull(tfUsers.deletedAt)
        )
      )
      .limit(1);

    if (!existingUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Update permissions
    await db
      .update(tfUsers)
      .set({
        permissions,
        updatedAt: new Date(),
      })
      .where(eq(tfUsers.id, id));

    res.json({ message: 'Permissions updated successfully', permissions });
  } catch (error) {
    console.error('Error updating permissions:', error);
    res.status(500).json({ error: 'Failed to update permissions' });
  }
});

/**
 * POST /api/tradeflo/users/:id/change-password
 * Change user password
 */
router.post('/:id/change-password', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Users can only change their own password
    if (id !== req.user.id) {
      return res.status(403).json({ error: 'You can only change your own password' });
    }

    // Validate request body
    const validationResult = changePasswordSchema.safeParse(req.body);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const { currentPassword, newPassword } = validationResult.data;

    // Change password using auth service
    await changePassword(id, currentPassword, newPassword);

    res.json({ message: 'Password changed successfully' });
  } catch (error) {
    console.error('Error changing password:', error);
    if (error instanceof Error && error.message.includes('incorrect')) {
      return res.status(400).json({ error: 'Current password is incorrect' });
    }
    res.status(500).json({ error: 'Failed to change password' });
  }
});

/**
 * POST /api/tradeflo/users/:id/mfa/enable
 * Initialize MFA enrollment
 */
router.post('/:id/mfa/enable', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Users can only enable MFA for themselves
    if (id !== req.user.id) {
      return res.status(403).json({ error: 'You can only enable MFA for yourself' });
    }

    const mfaData = await enableMFA(id);

    res.json(mfaData);
  } catch (error) {
    console.error('Error enabling MFA:', error);
    res.status(500).json({ error: 'Failed to enable MFA' });
  }
});

/**
 * POST /api/tradeflo/users/:id/mfa/verify
 * Verify and complete MFA enrollment
 */
router.post('/:id/mfa/verify', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { code } = req.body;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (id !== req.user.id) {
      return res.status(403).json({ error: 'You can only verify MFA for yourself' });
    }

    if (!code) {
      return res.status(400).json({ error: 'Verification code required' });
    }

    await verifyAndEnableMFA(id, code);

    res.json({ message: 'MFA enabled successfully' });
  } catch (error) {
    console.error('Error verifying MFA:', error);
    if (error instanceof Error && error.message.includes('Invalid')) {
      return res.status(400).json({ error: 'Invalid verification code' });
    }
    res.status(500).json({ error: 'Failed to verify MFA' });
  }
});

/**
 * POST /api/tradeflo/users/:id/mfa/disable
 * Disable MFA
 */
router.post('/:id/mfa/disable', authenticate, async (req: Request, res: Response) => {
  try {
    const { id } = req.params;
    const { password } = req.body;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    if (id !== req.user.id) {
      return res.status(403).json({ error: 'You can only disable MFA for yourself' });
    }

    if (!password) {
      return res.status(400).json({ error: 'Password required to disable MFA' });
    }

    await disableMFA(id, password);

    res.json({ message: 'MFA disabled successfully' });
  } catch (error) {
    console.error('Error disabling MFA:', error);
    if (error instanceof Error && error.message.includes('Invalid password')) {
      return res.status(400).json({ error: 'Invalid password' });
    }
    res.status(500).json({ error: 'Failed to disable MFA' });
  }
});

/**
 * DELETE /api/tradeflo/users/:id
 * Soft delete user (owner/admin only)
 */
router.delete('/:id', authenticate, requireRole('owner', 'admin'), async (req: Request, res: Response) => {
  try {
    const { id } = req.params;

    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Prevent users from deleting themselves
    if (id === req.user.id) {
      return res.status(400).json({ error: 'You cannot delete yourself' });
    }

    // Check if user exists and belongs to same company
    const [existingUser] = await db
      .select()
      .from(tfUsers)
      .where(
        and(
          eq(tfUsers.id, id),
          eq(tfUsers.companyId, req.user.companyId),
          isNull(tfUsers.deletedAt)
        )
      )
      .limit(1);

    if (!existingUser) {
      return res.status(404).json({ error: 'User not found' });
    }

    // Soft delete user
    await db
      .update(tfUsers)
      .set({
        status: 'inactive',
        deletedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(tfUsers.id, id));

    res.status(204).send();
  } catch (error) {
    console.error('Error deleting user:', error);
    res.status(500).json({ error: 'Failed to delete user' });
  }
});

/**
 * GET /api/tradeflo/users/technicians/available
 * Get available technicians for scheduling
 */
router.get('/technicians/available', authenticate, async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    const { date, startTime, endTime } = req.query;

    // Fetch all active technicians
    const technicians = await db
      .select({
        id: tfUsers.id,
        firstName: tfUsers.firstName,
        lastName: tfUsers.lastName,
        phone: tfUsers.phone,
        photoUrl: tfUsers.photoUrl,
        skills: tfUsers.skills,
        certifications: tfUsers.certifications,
        hourlyRate: tfUsers.hourlyRate,
      })
      .from(tfUsers)
      .where(
        and(
          eq(tfUsers.companyId, req.user.companyId),
          eq(tfUsers.isTechnician, true),
          eq(tfUsers.status, 'active'),
          isNull(tfUsers.deletedAt)
        )
      )
      .orderBy(tfUsers.firstName);

    // TODO: Filter by availability when we have scheduling table
    // For now, return all technicians

    res.json(technicians);
  } catch (error) {
    console.error('Error fetching available technicians:', error);
    res.status(500).json({ error: 'Failed to fetch available technicians' });
  }
});

// ============================================================================
// EXPORTS
// ============================================================================

export default router;
