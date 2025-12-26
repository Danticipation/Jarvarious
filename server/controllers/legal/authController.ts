/**
 * Authentication Controller
 * Handles user registration, login, and authentication workflows
 */

import type { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { v4 as uuidv4 } from 'uuid';
import { db } from '../../db.js';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../../middleware/authMiddleware.js';
import { registerSchema, loginSchema, forgotPasswordSchema, resetPasswordSchema } from '../../schemas/legalSchemas.js';

// ============================================================================
// REGISTER
// ============================================================================

export async function register(req: Request, res: Response) {
  try {
    const { email, password, firstName, lastName, firmName, subdomain } = req.body;

    // Check if user already exists
    const existingUser = await db.query(
      'SELECT id FROM users WHERE email = $1',
      [email]
    );

    if (existingUser.rows.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'User with this email already exists',
      });
    }

    // Check if subdomain is taken
    const existingFirm = await db.query(
      'SELECT id FROM firms WHERE subdomain = $1',
      [subdomain]
    );

    if (existingFirm.rows.length > 0) {
      return res.status(400).json({
        success: false,
        error: 'This subdomain is already taken',
      });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // Start transaction
    await db.query('BEGIN');

    try {
      // Create firm
      const firmId = uuidv4();
      await db.query(
        `INSERT INTO firms (id, name, subdomain, created_at, updated_at)
         VALUES ($1, $2, $3, NOW(), NOW())`,
        [firmId, firmName, subdomain]
      );

      // Create user (firm owner)
      const userId = uuidv4();
      await db.query(
        `INSERT INTO users (id, firm_id, email, password_hash, first_name, last_name, role, status, created_at, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, 'admin', 'active', NOW(), NOW())`,
        [userId, firmId, email, hashedPassword, firstName, lastName]
      );

      // Commit transaction
      await db.query('COMMIT');

      // Generate tokens
      const user = { id: userId, firmId, email, role: 'admin' };
      const accessToken = generateAccessToken(user);
      const refreshToken = generateRefreshToken(user);

      // Store refresh token in database
      await db.query(
        `INSERT INTO refresh_tokens (user_id, token, expires_at, created_at)
         VALUES ($1, $2, NOW() + INTERVAL '7 days', NOW())`,
        [userId, refreshToken]
      );

      res.status(201).json({
        success: true,
        data: {
          user: {
            id: userId,
            email,
            firstName,
            lastName,
            role: 'admin',
            firmId,
          },
          accessToken,
          refreshToken,
        },
        message: 'Registration successful',
      });
    } catch (error) {
      await db.query('ROLLBACK');
      throw error;
    }
  } catch (error) {
    console.error('Registration error:', error);
    res.status(500).json({
      success: false,
      error: 'Registration failed',
    });
  }
}

// ============================================================================
// LOGIN
// ============================================================================

export async function login(req: Request, res: Response) {
  try {
    const { email, password } = req.body;

    // Find user
    const result = await db.query(
      `SELECT u.id, u.firm_id, u.email, u.password_hash, u.first_name, u.last_name, u.role, u.status
       FROM users u
       WHERE u.email = $1`,
      [email]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password',
      });
    }

    const user = result.rows[0];

    // Check if user is active
    if (user.status !== 'active') {
      return res.status(403).json({
        success: false,
        error: 'Account is not active',
      });
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);

    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        error: 'Invalid email or password',
      });
    }

    // Generate tokens
    const tokenUser = {
      id: user.id,
      firmId: user.firm_id,
      email: user.email,
      role: user.role,
    };
    const accessToken = generateAccessToken(tokenUser);
    const refreshToken = generateRefreshToken(tokenUser);

    // Store refresh token
    await db.query(
      `INSERT INTO refresh_tokens (user_id, token, expires_at, created_at)
       VALUES ($1, $2, NOW() + INTERVAL '7 days', NOW())`,
      [user.id, refreshToken]
    );

    res.json({
      success: true,
      data: {
        user: {
          id: user.id,
          email: user.email,
          firstName: user.first_name,
          lastName: user.last_name,
          role: user.role,
          firmId: user.firm_id,
        },
        accessToken,
        refreshToken,
      },
      message: 'Login successful',
    });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({
      success: false,
      error: 'Login failed',
    });
  }
}

// ============================================================================
// LOGOUT
// ============================================================================

export async function logout(req: Request, res: Response) {
  try {
    const { refreshToken } = req.body;

    if (refreshToken) {
      // Invalidate refresh token
      await db.query(
        'DELETE FROM refresh_tokens WHERE token = $1',
        [refreshToken]
      );
    }

    res.json({
      success: true,
      message: 'Logout successful',
    });
  } catch (error) {
    console.error('Logout error:', error);
    res.status(500).json({
      success: false,
      error: 'Logout failed',
    });
  }
}

// ============================================================================
// REFRESH TOKEN
// ============================================================================

export async function refreshToken(req: Request, res: Response) {
  try {
    const { refreshToken } = req.body;

    if (!refreshToken) {
      return res.status(400).json({
        success: false,
        error: 'Refresh token is required',
      });
    }

    // Verify refresh token
    const decoded = verifyRefreshToken(refreshToken);

    // Check if token exists in database and is not expired
    const result = await db.query(
      `SELECT rt.id, u.id as user_id, u.firm_id, u.email, u.role
       FROM refresh_tokens rt
       JOIN users u ON rt.user_id = u.id
       WHERE rt.token = $1 AND rt.expires_at > NOW()`,
      [refreshToken]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        error: 'Invalid or expired refresh token',
      });
    }

    const tokenData = result.rows[0];

    // Generate new access token
    const user = {
      id: tokenData.user_id,
      firmId: tokenData.firm_id,
      email: tokenData.email,
      role: tokenData.role,
    };
    const newAccessToken = generateAccessToken(user);

    res.json({
      success: true,
      data: {
        accessToken: newAccessToken,
      },
      message: 'Token refreshed successfully',
    });
  } catch (error) {
    console.error('Refresh token error:', error);
    res.status(401).json({
      success: false,
      error: 'Token refresh failed',
    });
  }
}

// ============================================================================
// FORGOT PASSWORD
// ============================================================================

export async function forgotPassword(req: Request, res: Response) {
  try {
    const { email } = req.body;

    // Find user
    const result = await db.query(
      'SELECT id, email, first_name FROM users WHERE email = $1',
      [email]
    );

    // Always return success to prevent email enumeration
    if (result.rows.length === 0) {
      return res.json({
        success: true,
        message: 'If an account exists with this email, a password reset link has been sent',
      });
    }

    const user = result.rows[0];

    // Generate reset token (valid for 1 hour)
    const resetToken = uuidv4();
    const resetTokenHash = await bcrypt.hash(resetToken, 10);

    await db.query(
      `INSERT INTO password_reset_tokens (user_id, token_hash, expires_at, created_at)
       VALUES ($1, $2, NOW() + INTERVAL '1 hour', NOW())`,
      [user.id, resetTokenHash]
    );

    // TODO: Send email with reset link
    // const resetLink = `https://app.legalflow.com/reset-password?token=${resetToken}`;
    // await sendEmail(user.email, 'Password Reset', resetLink);

    console.log(`Password reset token for ${email}: ${resetToken}`);

    res.json({
      success: true,
      message: 'If an account exists with this email, a password reset link has been sent',
    });
  } catch (error) {
    console.error('Forgot password error:', error);
    res.status(500).json({
      success: false,
      error: 'Password reset request failed',
    });
  }
}

// ============================================================================
// RESET PASSWORD
// ============================================================================

export async function resetPassword(req: Request, res: Response) {
  try {
    const { token, newPassword } = req.body;

    // Find valid reset token
    const result = await db.query(
      `SELECT prt.id, prt.token_hash, prt.user_id
       FROM password_reset_tokens prt
       WHERE prt.expires_at > NOW()
       ORDER BY prt.created_at DESC`,
    );

    let validToken = null;
    for (const row of result.rows) {
      const isValid = await bcrypt.compare(token, row.token_hash);
      if (isValid) {
        validToken = row;
        break;
      }
    }

    if (!validToken) {
      return res.status(400).json({
        success: false,
        error: 'Invalid or expired reset token',
      });
    }

    // Hash new password
    const hashedPassword = await bcrypt.hash(newPassword, 12);

    // Update user password
    await db.query(
      'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2',
      [hashedPassword, validToken.user_id]
    );

    // Delete all reset tokens for this user
    await db.query(
      'DELETE FROM password_reset_tokens WHERE user_id = $1',
      [validToken.user_id]
    );

    // Invalidate all refresh tokens (force re-login)
    await db.query(
      'DELETE FROM refresh_tokens WHERE user_id = $1',
      [validToken.user_id]
    );

    res.json({
      success: true,
      message: 'Password reset successful',
    });
  } catch (error) {
    console.error('Reset password error:', error);
    res.status(500).json({
      success: false,
      error: 'Password reset failed',
    });
  }
}

// ============================================================================
// VERIFY EMAIL
// ============================================================================

export async function verifyEmail(req: Request, res: Response) {
  try {
    const { token } = req.body;

    // TODO: Implement email verification logic
    // This would involve:
    // 1. Finding the email verification token in the database
    // 2. Checking if it's expired
    // 3. Marking the user's email as verified
    // 4. Deleting the verification token

    res.json({
      success: true,
      message: 'Email verification endpoint (implementation pending)',
    });
  } catch (error) {
    console.error('Email verification error:', error);
    res.status(500).json({
      success: false,
      error: 'Email verification failed',
    });
  }
}
