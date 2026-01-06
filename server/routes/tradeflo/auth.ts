/**
 * TradeFlo Authentication Routes
 *
 * Handles user authentication and session management
 *
 * Features:
 * - User login with email/password
 * - User registration
 * - Token refresh
 * - Logout
 * - Password reset (placeholder)
 *
 * Security:
 * - Rate limiting should be applied at server level
 * - Passwords validated for complexity
 * - JWT tokens with expiration
 */

import { Router, Request, Response } from 'express';
import { z } from 'zod';
import {
  login,
  register,
  refreshAccessToken,
  logout,
  resetPassword,
  type LoginCredentials,
  type RegisterUser,
} from '../../services/auth.tradeflo';
import { authenticate } from '../../middleware/auth.tradeflo';
import { fromZodError } from 'zod-validation-error';

const router = Router();

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
  mfaCode: z.string().length(6).optional(),
});

const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
    .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
    .regex(/[0-9]/, 'Password must contain at least one number'),
  firstName: z.string().min(1, 'First name is required').max(100),
  lastName: z.string().min(1, 'Last name is required').max(100),
  phone: z.string().min(10).max(20).optional(),
  companyName: z.string().min(2, 'Company name must be at least 2 characters').max(255),
  businessType: z.enum([
    'roofing', 'plumbing', 'hvac', 'electrical', 'carpentry', 'painting',
    'landscaping', 'cleaning', 'pest_control', 'appliance_repair', 'general_contractor', 'other'
  ]),
});

const refreshTokenSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

const resetPasswordSchema = z.object({
  email: z.string().email('Invalid email address'),
});

// ============================================================================
// ENDPOINTS
// ============================================================================

/**
 * POST /api/tradeflo/auth/login
 * Authenticate user and return JWT tokens
 */
router.post('/login', async (req: Request, res: Response) => {
  try {
    // Validate request body
    const validationResult = loginSchema.safeParse(req.body);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const credentials: LoginCredentials = validationResult.data;

    // Attempt login
    const tokens = await login(credentials);

    res.json(tokens);
  } catch (error) {
    console.error('Login error:', error);

    // Generic error message to prevent user enumeration
    if (error instanceof Error) {
      if (error.message.includes('Invalid email or password')) {
        return res.status(401).json({ error: 'Invalid email or password' });
      }
      if (error.message.includes('MFA')) {
        return res.status(401).json({ error: error.message, requiresMFA: true });
      }
      if (error.message.includes('inactive')) {
        return res.status(403).json({ error: error.message });
      }
    }

    res.status(500).json({ error: 'Authentication failed' });
  }
});

/**
 * POST /api/tradeflo/auth/register
 * Register new user and company (trial account)
 */
router.post('/register', async (req: Request, res: Response) => {
  try {
    // Validate request body
    const validationResult = registerSchema.safeParse(req.body);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const data = validationResult.data;

    // First, create the company
    const { db } = await import('../../db/tradeflo');
    const { companies } = await import('../../db/schema/tradeflo');

    const [newCompany] = await db
      .insert(companies)
      .values({
        name: data.companyName,
        businessType: data.businessType as any,
        email: data.email,
        phone: data.phone || '',
        timezone: 'America/New_York',
        subscriptionTier: 'trial',
        subscriptionStatus: 'trial',
        trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000), // 14 days trial
        settings: {
          features: {
            schedulingEnabled: true,
            invoicingEnabled: true,
            inventoryEnabled: true,
            aiEnabled: true,
            mobileAppEnabled: true,
            customerPortalEnabled: true,
          },
          notifications: {
            emailNotifications: true,
            smsNotifications: false,
            pushNotifications: true,
          },
          branding: {
            primaryColor: '#3B82F6',
            secondaryColor: '#1E40AF',
            accentColor: '#F59E0B',
          },
          scheduling: {
            defaultJobDuration: 60,
            workingHours: {
              start: '08:00',
              end: '17:00',
            },
            workingDays: [1, 2, 3, 4, 5],
          },
          payments: {
            acceptCash: true,
            acceptCheck: true,
            acceptCard: true,
            acceptACH: true,
            depositRequired: false,
            depositPercentage: 0,
          },
          invoicing: {
            invoicePrefix: 'INV',
            invoiceNumberStart: 1000,
            paymentTerms: 30,
            lateFeePercentage: 0,
          },
        },
      })
      .returning();

    // Register user as company owner
    const userData: RegisterUser = {
      email: data.email,
      password: data.password,
      firstName: data.firstName,
      lastName: data.lastName,
      phone: data.phone,
      companyId: newCompany.id,
      role: 'owner',
    };

    const tokens = await register(userData);

    res.status(201).json({
      ...tokens,
      company: {
        id: newCompany.id,
        name: newCompany.name,
        subscriptionTier: newCompany.subscriptionTier,
        subscriptionStatus: newCompany.subscriptionStatus,
        trialEndsAt: newCompany.trialEndsAt,
      },
    });
  } catch (error) {
    console.error('Registration error:', error);

    if (error instanceof Error) {
      if (error.message.includes('Email already registered')) {
        return res.status(409).json({ error: 'Email already registered' });
      }
      if (error.message.includes('Password')) {
        return res.status(400).json({ error: error.message });
      }
    }

    res.status(500).json({ error: 'Registration failed' });
  }
});

/**
 * POST /api/tradeflo/auth/refresh
 * Refresh access token using refresh token
 */
router.post('/refresh', async (req: Request, res: Response) => {
  try {
    // Validate request body
    const validationResult = refreshTokenSchema.safeParse(req.body);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const { refreshToken } = validationResult.data;

    // Refresh tokens
    const tokens = await refreshAccessToken(refreshToken);

    res.json(tokens);
  } catch (error) {
    console.error('Token refresh error:', error);
    res.status(401).json({ error: 'Invalid or expired refresh token' });
  }
});

/**
 * POST /api/tradeflo/auth/logout
 * Logout user (token handled client-side)
 */
router.post('/logout', authenticate, async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    await logout(req.user.id);

    res.json({ message: 'Logged out successfully' });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({ error: 'Logout failed' });
  }
});

/**
 * POST /api/tradeflo/auth/reset-password
 * Request password reset (sends email with reset link)
 */
router.post('/reset-password', async (req: Request, res: Response) => {
  try {
    // Validate request body
    const validationResult = resetPasswordSchema.safeParse(req.body);
    if (!validationResult.success) {
      const errorMessage = fromZodError(validationResult.error).message;
      return res.status(400).json({ error: errorMessage });
    }

    const { email } = validationResult.data;

    await resetPassword(email);

    // Always return success to prevent user enumeration
    res.json({
      message: 'If an account exists with this email, a password reset link will be sent.',
    });
  } catch (error) {
    console.error('Password reset error:', error);
    // Return success even on error to prevent user enumeration
    res.json({
      message: 'If an account exists with this email, a password reset link will be sent.',
    });
  }
});

/**
 * GET /api/tradeflo/auth/me
 * Get current authenticated user info
 */
router.get('/me', authenticate, async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' });
    }

    // Fetch full user details
    const { db } = await import('../../db/tradeflo');
    const { tfUsers, companies } = await import('../../db/schema/tradeflo');
    const { eq, and, isNull } = await import('drizzle-orm');

    const [userData] = await db
      .select({
        user: {
          id: tfUsers.id,
          email: tfUsers.email,
          firstName: tfUsers.firstName,
          lastName: tfUsers.lastName,
          phone: tfUsers.phone,
          role: tfUsers.role,
          title: tfUsers.title,
          photoUrl: tfUsers.photoUrl,
          status: tfUsers.status,
          permissions: tfUsers.permissions,
          isTechnician: tfUsers.isTechnician,
          mfaEnabled: tfUsers.mfaEnabled,
        },
        company: {
          id: companies.id,
          name: companies.name,
          businessType: companies.businessType,
          subscriptionTier: companies.subscriptionTier,
          subscriptionStatus: companies.subscriptionStatus,
          logoUrl: companies.logoUrl,
        },
      })
      .from(tfUsers)
      .innerJoin(companies, eq(tfUsers.companyId, companies.id))
      .where(
        and(
          eq(tfUsers.id, req.user.id),
          isNull(tfUsers.deletedAt)
        )
      )
      .limit(1);

    if (!userData) {
      return res.status(404).json({ error: 'User not found' });
    }

    res.json(userData);
  } catch (error) {
    console.error('Error fetching user:', error);
    res.status(500).json({ error: 'Failed to fetch user information' });
  }
});

// ============================================================================
// EXPORTS
// ============================================================================

export default router;
