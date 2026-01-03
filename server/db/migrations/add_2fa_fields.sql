-- Add Two-Factor Authentication fields to users table
-- Migration: add_2fa_fields
-- Date: 2026-01-03

ALTER TABLE users
ADD COLUMN IF NOT EXISTS two_factor_enabled BOOLEAN DEFAULT FALSE,
ADD COLUMN IF NOT EXISTS two_factor_secret TEXT,
ADD COLUMN IF NOT EXISTS two_factor_backup_codes TEXT,
ADD COLUMN IF NOT EXISTS phone_number TEXT,
ADD COLUMN IF NOT EXISTS phone_verified BOOLEAN DEFAULT FALSE;

-- Add index for faster 2FA lookups
CREATE INDEX IF NOT EXISTS idx_users_two_factor_enabled ON users(two_factor_enabled);

-- Add comments for documentation
COMMENT ON COLUMN users.two_factor_enabled IS 'Whether 2FA is enabled for this user';
COMMENT ON COLUMN users.two_factor_secret IS 'Base32-encoded TOTP secret for authenticator apps';
COMMENT ON COLUMN users.two_factor_backup_codes IS 'JSON array of backup codes for account recovery';
COMMENT ON COLUMN users.phone_number IS 'Phone number for SMS-based 2FA';
COMMENT ON COLUMN users.phone_verified IS 'Whether phone number has been verified';
