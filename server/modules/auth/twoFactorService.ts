/**
 * Two-Factor Authentication (2FA) Service
 * Supports TOTP (Time-based One-Time Password) and SMS-based 2FA
 * Enterprise-grade security for YoBot Command Center
 */

import speakeasy from 'speakeasy';
import QRCode from 'qrcode';
import { db } from '../../db.js';
import { users } from '../../../shared/schema.js';
import { eq } from 'drizzle-orm';
import crypto from 'crypto';

interface TwoFactorSetup {
  secret: string;
  qrCode: string;
  backupCodes: string[];
}

interface TwoFactorVerification {
  success: boolean;
  message: string;
  remainingAttempts?: number;
}

interface SMSVerification {
  success: boolean;
  message: string;
  expiresAt?: Date;
}

class TwoFactorService {
  private readonly APP_NAME = 'YoBot Command Center';
  private readonly SMS_CODE_EXPIRY_MS = 10 * 60 * 1000; // 10 minutes
  private readonly MAX_FAILED_ATTEMPTS = 5;
  private readonly LOCKOUT_DURATION_MS = 30 * 60 * 1000; // 30 minutes

  // In-memory store for SMS codes (in production, use Redis)
  private smsCodeStore = new Map<string, { code: string; expiresAt: Date; attempts: number }>();
  private failedAttempts = new Map<string, { count: number; lockedUntil?: Date }>();

  /**
   * Generate 2FA secret and QR code for TOTP setup
   */
  async setupTOTP(userId: string, email: string): Promise<TwoFactorSetup | null> {
    try {
      // Generate secret
      const secret = speakeasy.generateSecret({
        name: `${this.APP_NAME} (${email})`,
        issuer: this.APP_NAME,
        length: 32,
      });

      if (!secret.otpauth_url) {
        throw new Error('Failed to generate OTP auth URL');
      }

      // Generate QR code
      const qrCode = await QRCode.toDataURL(secret.otpauth_url);

      // Generate backup codes (10 codes, 8 characters each)
      const backupCodes = Array.from({ length: 10 }, () =>
        crypto.randomBytes(4).toString('hex').toUpperCase()
      );

      // Store secret in database (encrypted in production)
      await db.update(users)
        .set({
          twoFactorSecret: secret.base32,
          twoFactorBackupCodes: JSON.stringify(backupCodes),
          twoFactorEnabled: false, // Not enabled until verified
        })
        .where(eq(users.id, userId));

      return {
        secret: secret.base32,
        qrCode,
        backupCodes,
      };
    } catch (error) {
      console.error('Error setting up TOTP:', error);
      return null;
    }
  }

  /**
   * Verify TOTP code and enable 2FA
   */
  async verifyAndEnableTOTP(
    userId: string,
    token: string
  ): Promise<TwoFactorVerification> {
    try {
      // Check if user is locked out
      const lockout = this.failedAttempts.get(userId);
      if (lockout?.lockedUntil && lockout.lockedUntil > new Date()) {
        const minutesRemaining = Math.ceil(
          (lockout.lockedUntil.getTime() - Date.now()) / 60000
        );
        return {
          success: false,
          message: `Account temporarily locked. Try again in ${minutesRemaining} minutes.`,
        };
      }

      // Get user's secret
      const [user] = await db.select()
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      if (!user?.twoFactorSecret) {
        return {
          success: false,
          message: '2FA not set up for this account',
        };
      }

      // Verify token
      const verified = speakeasy.totp.verify({
        secret: user.twoFactorSecret,
        encoding: 'base32',
        token,
        window: 2, // Allow 2 time steps before/after for clock drift
      });

      if (!verified) {
        // Track failed attempts
        const attempts = this.failedAttempts.get(userId) || { count: 0 };
        attempts.count++;

        if (attempts.count >= this.MAX_FAILED_ATTEMPTS) {
          attempts.lockedUntil = new Date(Date.now() + this.LOCKOUT_DURATION_MS);
          this.failedAttempts.set(userId, attempts);
          return {
            success: false,
            message: `Too many failed attempts. Account locked for 30 minutes.`,
          };
        }

        this.failedAttempts.set(userId, attempts);
        return {
          success: false,
          message: 'Invalid verification code',
          remainingAttempts: this.MAX_FAILED_ATTEMPTS - attempts.count,
        };
      }

      // Clear failed attempts on success
      this.failedAttempts.delete(userId);

      // Enable 2FA
      await db.update(users)
        .set({ twoFactorEnabled: true })
        .where(eq(users.id, userId));

      return {
        success: true,
        message: '2FA enabled successfully',
      };
    } catch (error) {
      console.error('Error verifying TOTP:', error);
      return {
        success: false,
        message: 'Verification failed',
      };
    }
  }

  /**
   * Verify TOTP code during login
   */
  async verifyTOTP(userId: string, token: string): Promise<TwoFactorVerification> {
    try {
      // Check lockout
      const lockout = this.failedAttempts.get(userId);
      if (lockout?.lockedUntil && lockout.lockedUntil > new Date()) {
        const minutesRemaining = Math.ceil(
          (lockout.lockedUntil.getTime() - Date.now()) / 60000
        );
        return {
          success: false,
          message: `Account temporarily locked. Try again in ${minutesRemaining} minutes.`,
        };
      }

      // Get user's secret
      const [user] = await db.select()
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      if (!user?.twoFactorSecret || !user.twoFactorEnabled) {
        return {
          success: false,
          message: '2FA not enabled for this account',
        };
      }

      // Check if it's a backup code
      if (token.length === 8 && /^[A-F0-9]+$/i.test(token)) {
        return this.verifyBackupCode(userId, token.toUpperCase());
      }

      // Verify TOTP token
      const verified = speakeasy.totp.verify({
        secret: user.twoFactorSecret,
        encoding: 'base32',
        token,
        window: 2,
      });

      if (!verified) {
        const attempts = this.failedAttempts.get(userId) || { count: 0 };
        attempts.count++;

        if (attempts.count >= this.MAX_FAILED_ATTEMPTS) {
          attempts.lockedUntil = new Date(Date.now() + this.LOCKOUT_DURATION_MS);
          this.failedAttempts.set(userId, attempts);
          return {
            success: false,
            message: `Too many failed attempts. Account locked for 30 minutes.`,
          };
        }

        this.failedAttempts.set(userId, attempts);
        return {
          success: false,
          message: 'Invalid verification code',
          remainingAttempts: this.MAX_FAILED_ATTEMPTS - attempts.count,
        };
      }

      // Clear failed attempts
      this.failedAttempts.delete(userId);

      return {
        success: true,
        message: 'Verification successful',
      };
    } catch (error) {
      console.error('Error verifying TOTP:', error);
      return {
        success: false,
        message: 'Verification failed',
      };
    }
  }

  /**
   * Verify backup code
   */
  private async verifyBackupCode(
    userId: string,
    code: string
  ): Promise<TwoFactorVerification> {
    try {
      const [user] = await db.select()
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      if (!user?.twoFactorBackupCodes) {
        return {
          success: false,
          message: 'No backup codes available',
        };
      }

      const backupCodes: string[] = JSON.parse(user.twoFactorBackupCodes);
      const codeIndex = backupCodes.indexOf(code);

      if (codeIndex === -1) {
        return {
          success: false,
          message: 'Invalid backup code',
        };
      }

      // Remove used backup code
      backupCodes.splice(codeIndex, 1);
      await db.update(users)
        .set({ twoFactorBackupCodes: JSON.stringify(backupCodes) })
        .where(eq(users.id, userId));

      // Clear failed attempts
      this.failedAttempts.delete(userId);

      return {
        success: true,
        message: `Backup code accepted. ${backupCodes.length} codes remaining.`,
      };
    } catch (error) {
      console.error('Error verifying backup code:', error);
      return {
        success: false,
        message: 'Verification failed',
      };
    }
  }

  /**
   * Send SMS verification code
   */
  async sendSMSCode(userId: string, phoneNumber: string): Promise<SMSVerification> {
    try {
      // Generate 6-digit code
      const code = crypto.randomInt(100000, 999999).toString();
      const expiresAt = new Date(Date.now() + this.SMS_CODE_EXPIRY_MS);

      // Store code
      this.smsCodeStore.set(userId, { code, expiresAt, attempts: 0 });

      // TODO: Integrate with Twilio SMS service
      // For now, log the code (in production, send via SMS)
      console.log(`SMS Code for ${phoneNumber}: ${code}`);

      return {
        success: true,
        message: `Verification code sent to ${phoneNumber.replace(/(\d{3})\d{4}(\d{4})/, '$1****$2')}`,
        expiresAt,
      };
    } catch (error) {
      console.error('Error sending SMS code:', error);
      return {
        success: false,
        message: 'Failed to send verification code',
      };
    }
  }

  /**
   * Verify SMS code
   */
  async verifySMSCode(userId: string, code: string): Promise<TwoFactorVerification> {
    try {
      const stored = this.smsCodeStore.get(userId);

      if (!stored) {
        return {
          success: false,
          message: 'No verification code found. Please request a new code.',
        };
      }

      // Check expiration
      if (new Date() > stored.expiresAt) {
        this.smsCodeStore.delete(userId);
        return {
          success: false,
          message: 'Verification code expired. Please request a new code.',
        };
      }

      // Check attempts
      if (stored.attempts >= 3) {
        this.smsCodeStore.delete(userId);
        return {
          success: false,
          message: 'Too many failed attempts. Please request a new code.',
        };
      }

      // Verify code
      if (stored.code !== code) {
        stored.attempts++;
        return {
          success: false,
          message: 'Invalid verification code',
          remainingAttempts: 3 - stored.attempts,
        };
      }

      // Success - remove code
      this.smsCodeStore.delete(userId);

      return {
        success: true,
        message: 'Verification successful',
      };
    } catch (error) {
      console.error('Error verifying SMS code:', error);
      return {
        success: false,
        message: 'Verification failed',
      };
    }
  }

  /**
   * Disable 2FA for a user
   */
  async disable2FA(userId: string, password: string): Promise<{ success: boolean; message: string }> {
    try {
      // TODO: Verify password before disabling
      // For now, just disable
      await db.update(users)
        .set({
          twoFactorEnabled: false,
          twoFactorSecret: null,
          twoFactorBackupCodes: null,
        })
        .where(eq(users.id, userId));

      this.failedAttempts.delete(userId);
      this.smsCodeStore.delete(userId);

      return {
        success: true,
        message: '2FA disabled successfully',
      };
    } catch (error) {
      console.error('Error disabling 2FA:', error);
      return {
        success: false,
        message: 'Failed to disable 2FA',
      };
    }
  }

  /**
   * Get 2FA status for a user
   */
  async get2FAStatus(userId: string): Promise<{
    enabled: boolean;
    method?: 'totp' | 'sms';
    backupCodesRemaining?: number;
  }> {
    try {
      const [user] = await db.select()
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);

      if (!user) {
        return { enabled: false };
      }

      const backupCodes = user.twoFactorBackupCodes
        ? JSON.parse(user.twoFactorBackupCodes).length
        : 0;

      return {
        enabled: user.twoFactorEnabled || false,
        method: user.twoFactorSecret ? 'totp' : undefined,
        backupCodesRemaining: backupCodes,
      };
    } catch (error) {
      console.error('Error getting 2FA status:', error);
      return { enabled: false };
    }
  }

  /**
   * Generate new backup codes
   */
  async regenerateBackupCodes(userId: string): Promise<string[] | null> {
    try {
      const backupCodes = Array.from({ length: 10 }, () =>
        crypto.randomBytes(4).toString('hex').toUpperCase()
      );

      await db.update(users)
        .set({ twoFactorBackupCodes: JSON.stringify(backupCodes) })
        .where(eq(users.id, userId));

      return backupCodes;
    } catch (error) {
      console.error('Error regenerating backup codes:', error);
      return null;
    }
  }
}

export const twoFactorService = new TwoFactorService();
