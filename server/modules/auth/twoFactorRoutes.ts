/**
 * Two-Factor Authentication API Routes
 * Enterprise-grade security endpoints for YoBot Command Center
 */

import { Router, Request, Response } from 'express';
import { twoFactorService } from './twoFactorService.js';
import { z } from 'zod';

const router = Router();

// ============================================================================
// VALIDATION SCHEMAS
// ============================================================================

const setupTOTPSchema = z.object({
  userId: z.string(),
  email: z.string().email(),
});

const verifyTOTPSchema = z.object({
  userId: z.string(),
  token: z.string().min(6).max(8),
});

const sendSMSSchema = z.object({
  userId: z.string(),
  phoneNumber: z.string().regex(/^\+?[1-9]\d{1,14}$/), // E.164 format
});

const verifySMSSchema = z.object({
  userId: z.string(),
  code: z.string().length(6),
});

const disable2FASchema = z.object({
  userId: z.string(),
  password: z.string(),
});

// ============================================================================
// MIDDLEWARE
// ============================================================================

// Middleware to extract user ID from authenticated session
const getUserId = (req: Request): string => {
  return (req as any).user?.id || req.body.userId || req.params.userId;
};

// Validation middleware
const validate = (schema: z.ZodSchema) => {
  return (req: Request, res: Response, next: Function) => {
    try {
      schema.parse(req.body);
      next();
    } catch (error) {
      if (error instanceof z.ZodError) {
        return res.status(400).json({
          success: false,
          message: 'Validation error',
          errors: error.errors,
        });
      }
      next(error);
    }
  };
};

// ============================================================================
// TOTP (AUTHENTICATOR APP) ROUTES
// ============================================================================

/**
 * POST /api/auth/2fa/totp/setup
 * Setup TOTP 2FA (Google Authenticator, Authy, etc.)
 * Returns QR code and backup codes
 */
router.post('/totp/setup', validate(setupTOTPSchema), async (req: Request, res: Response) => {
  try {
    const { userId, email } = req.body;
    const result = await twoFactorService.setupTOTP(userId, email);

    if (!result) {
      return res.status(500).json({
        success: false,
        message: 'Failed to setup 2FA',
      });
    }

    res.status(200).json({
      success: true,
      message: '2FA setup initiated. Scan QR code with your authenticator app.',
      data: {
        qrCode: result.qrCode,
        secret: result.secret,
        backupCodes: result.backupCodes,
      },
    });
  } catch (error) {
    console.error('Error in TOTP setup:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
});

/**
 * POST /api/auth/2fa/totp/verify-and-enable
 * Verify TOTP code and enable 2FA
 */
router.post('/totp/verify-and-enable', validate(verifyTOTPSchema), async (req: Request, res: Response) => {
  try {
    const { userId, token } = req.body;
    const result = await twoFactorService.verifyAndEnableTOTP(userId, token);

    res.status(result.success ? 200 : 400).json(result);
  } catch (error) {
    console.error('Error in TOTP verification:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
});

/**
 * POST /api/auth/2fa/totp/verify
 * Verify TOTP code during login
 */
router.post('/totp/verify', validate(verifyTOTPSchema), async (req: Request, res: Response) => {
  try {
    const { userId, token } = req.body;
    const result = await twoFactorService.verifyTOTP(userId, token);

    res.status(result.success ? 200 : 400).json(result);
  } catch (error) {
    console.error('Error in TOTP verification:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
});

// ============================================================================
// SMS-BASED 2FA ROUTES
// ============================================================================

/**
 * POST /api/auth/2fa/sms/send
 * Send SMS verification code
 */
router.post('/sms/send', validate(sendSMSSchema), async (req: Request, res: Response) => {
  try {
    const { userId, phoneNumber } = req.body;
    const result = await twoFactorService.sendSMSCode(userId, phoneNumber);

    res.status(result.success ? 200 : 400).json(result);
  } catch (error) {
    console.error('Error sending SMS code:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
});

/**
 * POST /api/auth/2fa/sms/verify
 * Verify SMS code
 */
router.post('/sms/verify', validate(verifySMSSchema), async (req: Request, res: Response) => {
  try {
    const { userId, code } = req.body;
    const result = await twoFactorService.verifySMSCode(userId, code);

    res.status(result.success ? 200 : 400).json(result);
  } catch (error) {
    console.error('Error verifying SMS code:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
});

// ============================================================================
// MANAGEMENT ROUTES
// ============================================================================

/**
 * GET /api/auth/2fa/status/:userId
 * Get 2FA status for a user
 */
router.get('/status/:userId', async (req: Request, res: Response) => {
  try {
    const { userId } = req.params;
    const status = await twoFactorService.get2FAStatus(userId);

    res.status(200).json({
      success: true,
      data: status,
    });
  } catch (error) {
    console.error('Error getting 2FA status:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
});

/**
 * POST /api/auth/2fa/disable
 * Disable 2FA for a user
 */
router.post('/disable', validate(disable2FASchema), async (req: Request, res: Response) => {
  try {
    const { userId, password } = req.body;
    const result = await twoFactorService.disable2FA(userId, password);

    res.status(result.success ? 200 : 400).json(result);
  } catch (error) {
    console.error('Error disabling 2FA:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
});

/**
 * POST /api/auth/2fa/backup-codes/regenerate
 * Regenerate backup codes
 */
router.post('/backup-codes/regenerate', async (req: Request, res: Response) => {
  try {
    const userId = getUserId(req);
    const backupCodes = await twoFactorService.regenerateBackupCodes(userId);

    if (!backupCodes) {
      return res.status(500).json({
        success: false,
        message: 'Failed to regenerate backup codes',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Backup codes regenerated successfully',
      data: {
        backupCodes,
      },
    });
  } catch (error) {
    console.error('Error regenerating backup codes:', error);
    res.status(500).json({
      success: false,
      message: 'Internal server error',
    });
  }
});

// ============================================================================
// HEALTH CHECK
// ============================================================================

/**
 * GET /api/auth/2fa/health
 * Health check endpoint
 */
router.get('/health', (req: Request, res: Response) => {
  res.status(200).json({
    success: true,
    service: '2FA Authentication',
    status: 'operational',
    timestamp: new Date().toISOString(),
    features: {
      totp: true,
      sms: true,
      backupCodes: true,
    },
  });
});

export default router;
