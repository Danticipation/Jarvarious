import { z } from 'zod';

/**
 * Common validation schemas for user-related endpoints
 */

// User roles validation
export const roleSchema = z.enum([
  'admin',
  'dev',
  'support',
  'owner',
  'manager',
  'agent',
  'editor',
  'viewer',
]);

// Email validation with proper format
export const emailSchema = z
  .string()
  .email('Invalid email address')
  .min(3, 'Email must be at least 3 characters')
  .max(255, 'Email must be less than 255 characters');

// Password validation with security requirements
export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(255, 'Password must be less than 255 characters')
  .regex(
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/,
    'Password must contain at least one uppercase letter, one lowercase letter, and one number'
  );

// User ID validation
export const userIdSchema = z
  .string()
  .regex(/^\d+$/, 'User ID must be a numeric string')
  .transform(Number);

// Team ID validation
export const teamIdSchema = z
  .string()
  .regex(/^\d+$/, 'Team ID must be a numeric string')
  .transform(Number);

/**
 * POST /api/users/auth/login
 */
export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1, 'Password is required'),
});

/**
 * POST /api/users/auth/verify
 */
export const verifyTokenSchema = z.object({
  token: z.string().min(1, 'Token is required'),
});

/**
 * POST /api/users
 */
export const createUserSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  firstName: z.string().min(1, 'First name is required').max(100),
  lastName: z.string().min(1, 'Last name is required').max(100),
  role: roleSchema,
  clientId: z.number().int().positive().optional(),
  teamId: z.number().int().positive().optional(),
  isActive: z.boolean().default(true),
});

/**
 * PATCH /api/users/:userId
 */
export const updateUserSchema = z.object({
  email: emailSchema.optional(),
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  role: roleSchema.optional(),
  clientId: z.number().int().positive().optional(),
  teamId: z.number().int().positive().optional(),
  isActive: z.boolean().optional(),
  lastLogin: z.string().datetime().optional(),
});

/**
 * POST /api/users/:userId/change-password
 */
export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: passwordSchema,
});

/**
 * POST /api/users/:userId/reset-password
 */
export const resetPasswordSchema = z.object({
  newPassword: passwordSchema,
});

/**
 * GET /api/users (query params)
 */
export const listUsersQuerySchema = z.object({
  role: roleSchema.optional(),
  status: z.enum(['active', 'inactive']).optional(),
  teamId: z.string().regex(/^\d+$/).transform(Number).optional(),
  limit: z.string().regex(/^\d+$/).transform(Number).max(1000).default('100'),
  offset: z.string().regex(/^\d+$/).transform(Number).default('0'),
});

/**
 * POST /api/users/teams
 */
export const createTeamSchema = z.object({
  name: z.string().min(1, 'Team name is required').max(200),
  teamType: z.enum(['sales', 'support', 'development', 'operations']),
  description: z.string().max(1000).optional(),
  leaderId: z.number().int().positive().optional(),
  isActive: z.boolean().default(true),
});

/**
 * PATCH /api/users/teams/:teamId
 */
export const updateTeamSchema = z.object({
  name: z.string().min(1).max(200).optional(),
  teamType: z.enum(['sales', 'support', 'development', 'operations']).optional(),
  description: z.string().max(1000).optional(),
  leaderId: z.number().int().positive().optional(),
  isActive: z.boolean().optional(),
});

/**
 * POST /api/users/teams/:teamId/members
 */
export const addTeamMemberSchema = z.object({
  userId: z.number().int().positive('User ID is required'),
  role: z.enum(['leader', 'member', 'viewer']).default('member'),
  addedBy: z.number().int().positive().optional(),
});

/**
 * PATCH /api/users/teams/:teamId/members/:userId/role
 */
export const updateMemberRoleSchema = z.object({
  role: z.enum(['leader', 'member', 'viewer'], {
    required_error: 'Role is required',
  }),
});
