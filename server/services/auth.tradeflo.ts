/**
 * TradeFlo Authentication Service
 *
 * Handles user authentication, JWT token generation, and MFA
 *
 * Features:
 * - Password-based authentication with bcrypt
 * - JWT token generation and verification
 * - Multi-factor authentication (TOTP)
 * - Token refresh mechanism
 * - Company-tenant isolation
 */

import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import speakeasy from 'speakeasy';
import { db } from '../db/tradeflo';
import { tfUsers, companies } from '../db/schema/tradeflo';
import { eq, and } from 'drizzle-orm';

// JWT Configuration
const JWT_SECRET = process.env.JWT_SECRET || 'tradeflo-secret-change-in-production';
const JWT_EXPIRES_IN = '24h'; // Access token expires in 24 hours
const REFRESH_TOKEN_EXPIRES_IN = '7d'; // Refresh token expires in 7 days
const SALT_ROUNDS = 10;

// Types
export interface AuthUser {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  companyId: string;
  permissions: string[];
  isTechnician: boolean;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: AuthUser;
}

export interface LoginCredentials {
  email: string;
  password: string;
  mfaCode?: string;
}

export interface RegisterUser {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  companyId: string;
  role: string;
}

// ============================================================================
// AUTHENTICATION FUNCTIONS
// ============================================================================

/**
 * Authenticate user with email and password
 */
export async function login(credentials: LoginCredentials): Promise<AuthTokens> {
  const { email, password, mfaCode } = credentials;

  // Find user by email
  const [user] = await db
    .select()
    .from(tfUsers)
    .where(eq(tfUsers.email, email.toLowerCase()))
    .limit(1);

  if (!user) {
    throw new Error('Invalid email or password');
  }

  // Check if user is active
  if (user.status !== 'active') {
    throw new Error('Account is inactive. Please contact support.');
  }

  // Verify password
  if (!user.passwordHash) {
    throw new Error('Invalid authentication method');
  }

  const passwordValid = await bcrypt.compare(password, user.passwordHash);
  if (!passwordValid) {
    throw new Error('Invalid email or password');
  }

  // Check MFA if enabled
  if (user.mfaEnabled) {
    if (!mfaCode) {
      throw new Error('MFA code required');
    }

    if (!user.mfaSecret) {
      throw new Error('MFA not properly configured');
    }

    const mfaValid = speakeasy.totp.verify({
      secret: user.mfaSecret,
      encoding: 'base32',
      token: mfaCode,
      window: 2, // Allow 2 time steps (60 seconds) window
    });

    if (!mfaValid) {
      throw new Error('Invalid MFA code');
    }
  }

  // Update last login
  await db
    .update(tfUsers)
    .set({ lastLoginAt: new Date() })
    .where(eq(tfUsers.id, user.id));

  // Generate tokens
  return generateTokens(user);
}

/**
 * Register new user
 */
export async function register(userData: RegisterUser): Promise<AuthTokens> {
  const { email, password, firstName, lastName, phone, companyId, role } = userData;

  // Check if email already exists
  const [existingUser] = await db
    .select()
    .from(tfUsers)
    .where(eq(tfUsers.email, email.toLowerCase()))
    .limit(1);

  if (existingUser) {
    throw new Error('Email already registered');
  }

  // Verify company exists
  const [company] = await db
    .select()
    .from(companies)
    .where(eq(companies.id, companyId))
    .limit(1);

  if (!company) {
    throw new Error('Invalid company');
  }

  // Hash password
  const passwordHash = await hashPassword(password);

  // Create user
  const [newUser] = await db
    .insert(tfUsers)
    .values({
      email: email.toLowerCase(),
      passwordHash,
      firstName,
      lastName,
      phone,
      companyId,
      role: role as any,
      status: 'active',
      permissions: [], // Default permissions based on role can be added here
    })
    .returning();

  // Generate tokens
  return generateTokens(newUser);
}

/**
 * Refresh access token using refresh token
 */
export async function refreshAccessToken(refreshToken: string): Promise<AuthTokens> {
  try {
    // Verify refresh token
    const decoded = jwt.verify(refreshToken, JWT_SECRET) as any;

    if (decoded.type !== 'refresh') {
      throw new Error('Invalid token type');
    }

    // Get user
    const [user] = await db
      .select()
      .from(tfUsers)
      .where(eq(tfUsers.id, decoded.userId))
      .limit(1);

    if (!user) {
      throw new Error('User not found');
    }

    if (user.status !== 'active') {
      throw new Error('Account is inactive');
    }

    // Generate new tokens
    return generateTokens(user);
  } catch (error) {
    throw new Error('Invalid or expired refresh token');
  }
}

/**
 * Verify JWT access token
 */
export async function verifyToken(token: string): Promise<AuthUser> {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;

    if (decoded.type !== 'access') {
      throw new Error('Invalid token type');
    }

    return decoded.user;
  } catch (error) {
    throw new Error('Invalid or expired token');
  }
}

/**
 * Logout user (client-side token removal)
 * In a production app, you might want to maintain a token blacklist
 */
export async function logout(userId: string): Promise<void> {
  // For now, logout is handled client-side by removing tokens
  // In production, consider implementing token blacklist in Redis
  console.log(`User ${userId} logged out`);
}

// ============================================================================
// MFA FUNCTIONS
// ============================================================================

/**
 * Enable MFA for user - generates secret and returns QR code data
 */
export async function enableMFA(userId: string): Promise<{
  secret: string;
  qrCode: string;
  backupCodes: string[];
}> {
  // Generate secret
  const secret = speakeasy.generateSecret({
    name: 'TradeFlo',
    length: 32,
  });

  // Generate backup codes (10 random 8-digit codes)
  const backupCodes = Array.from({ length: 10 }, () =>
    Math.floor(10000000 + Math.random() * 90000000).toString()
  );

  // Update user with MFA secret (not enabled yet until verified)
  await db
    .update(tfUsers)
    .set({
      mfaSecret: secret.base32,
      // Store hashed backup codes
      // In production, hash these codes before storing
    })
    .where(eq(tfUsers.id, userId));

  return {
    secret: secret.base32!,
    qrCode: secret.otpauth_url!,
    backupCodes,
  };
}

/**
 * Verify MFA setup and enable it
 */
export async function verifyAndEnableMFA(userId: string, code: string): Promise<boolean> {
  const [user] = await db
    .select()
    .from(tfUsers)
    .where(eq(tfUsers.id, userId))
    .limit(1);

  if (!user || !user.mfaSecret) {
    throw new Error('MFA not initialized');
  }

  const verified = speakeasy.totp.verify({
    secret: user.mfaSecret,
    encoding: 'base32',
    token: code,
    window: 2,
  });

  if (!verified) {
    throw new Error('Invalid verification code');
  }

  // Enable MFA
  await db
    .update(tfUsers)
    .set({ mfaEnabled: true })
    .where(eq(tfUsers.id, userId));

  return true;
}

/**
 * Disable MFA for user
 */
export async function disableMFA(userId: string, password: string): Promise<void> {
  const [user] = await db
    .select()
    .from(tfUsers)
    .where(eq(tfUsers.id, userId))
    .limit(1);

  if (!user || !user.passwordHash) {
    throw new Error('User not found');
  }

  // Verify password before disabling MFA
  const passwordValid = await bcrypt.compare(password, user.passwordHash);
  if (!passwordValid) {
    throw new Error('Invalid password');
  }

  await db
    .update(tfUsers)
    .set({
      mfaEnabled: false,
      mfaSecret: null,
    })
    .where(eq(tfUsers.id, userId));
}

// ============================================================================
// PASSWORD MANAGEMENT
// ============================================================================

/**
 * Hash password with bcrypt
 */
export async function hashPassword(password: string): Promise<string> {
  // Validate password strength
  if (password.length < 8) {
    throw new Error('Password must be at least 8 characters');
  }

  return bcrypt.hash(password, SALT_ROUNDS);
}

/**
 * Change user password
 */
export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string
): Promise<void> {
  const [user] = await db
    .select()
    .from(tfUsers)
    .where(eq(tfUsers.id, userId))
    .limit(1);

  if (!user || !user.passwordHash) {
    throw new Error('User not found');
  }

  // Verify current password
  const passwordValid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!passwordValid) {
    throw new Error('Current password is incorrect');
  }

  // Hash new password
  const newPasswordHash = await hashPassword(newPassword);

  // Update password
  await db
    .update(tfUsers)
    .set({ passwordHash: newPasswordHash })
    .where(eq(tfUsers.id, userId));
}

/**
 * Reset password (requires password reset token)
 * TODO: Implement password reset token system
 */
export async function resetPassword(email: string): Promise<void> {
  const [user] = await db
    .select()
    .from(tfUsers)
    .where(eq(tfUsers.email, email.toLowerCase()))
    .limit(1);

  if (!user) {
    // Don't reveal if email exists for security
    return;
  }

  // TODO: Generate password reset token and send email
  console.log(`Password reset requested for ${email}`);
}

// ============================================================================
// HELPER FUNCTIONS
// ============================================================================

/**
 * Generate JWT access and refresh tokens
 */
function generateTokens(user: any): AuthTokens {
  const authUser: AuthUser = {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    role: user.role,
    companyId: user.companyId,
    permissions: user.permissions || [],
    isTechnician: user.isTechnician || false,
  };

  const accessToken = jwt.sign(
    {
      type: 'access',
      user: authUser,
      userId: user.id,
      companyId: user.companyId,
    },
    JWT_SECRET,
    { expiresIn: JWT_EXPIRES_IN }
  );

  const refreshToken = jwt.sign(
    {
      type: 'refresh',
      userId: user.id,
      companyId: user.companyId,
    },
    JWT_SECRET,
    { expiresIn: REFRESH_TOKEN_EXPIRES_IN }
  );

  return {
    accessToken,
    refreshToken,
    expiresIn: 24 * 60 * 60, // 24 hours in seconds
    user: authUser,
  };
}

/**
 * Verify user has permission
 */
export function hasPermission(user: AuthUser, permission: string): boolean {
  // Owner and admin roles have all permissions
  if (user.role === 'owner' || user.role === 'admin') {
    return true;
  }

  // Check wildcard permission
  if (user.permissions.includes('*')) {
    return true;
  }

  // Check specific permission
  return user.permissions.includes(permission);
}

/**
 * Verify user belongs to company (tenant isolation)
 */
export function verifyCompanyAccess(user: AuthUser, companyId: string): boolean {
  return user.companyId === companyId;
}
