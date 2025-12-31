/**
 * LegalFlow - Change Password Modal
 * Secure password change with validation
 */

import React, { useState } from 'react';
import { Lock, Eye, EyeOff, CheckCircle2, XCircle } from 'lucide-react';
import { LegalModal } from '../ui/LegalModal';
import { LegalButton } from '../ui/LegalButton';
import { LegalInput } from '../ui/LegalInput';
import { useToastActions } from '../ui/LegalToast';

// ============================================================================
// TYPES
// ============================================================================

export interface ChangePasswordModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface PasswordStrength {
  score: number; // 0-4
  label: string;
  color: string;
}

// ============================================================================
// UTILITIES
// ============================================================================

const calculatePasswordStrength = (password: string): PasswordStrength => {
  let score = 0;

  if (!password) {
    return { score: 0, label: 'Too weak', color: 'var(--legal-danger)' };
  }

  // Length
  if (password.length >= 8) score++;
  if (password.length >= 12) score++;

  // Character types
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score++;
  if (/\d/.test(password)) score++;
  if (/[^a-zA-Z0-9]/.test(password)) score++;

  const labels = ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'];
  const colors = [
    'var(--legal-danger)',
    'var(--legal-warning)',
    'var(--legal-warning)',
    'var(--legal-success)',
    'var(--legal-success)',
  ];

  return {
    score,
    label: labels[score] || 'Too weak',
    color: colors[score] || 'var(--legal-danger)',
  };
};

// ============================================================================
// COMPONENT
// ============================================================================

export const ChangePasswordModal: React.FC<ChangePasswordModalProps> = ({ isOpen, onClose }) => {
  const toast = useToastActions();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const passwordStrength = calculatePasswordStrength(newPassword);

  // Validation
  const errors: string[] = [];
  if (newPassword && newPassword.length < 8) {
    errors.push('Password must be at least 8 characters');
  }
  if (newPassword && confirmPassword && newPassword !== confirmPassword) {
    errors.push('Passwords do not match');
  }
  if (newPassword && !/[A-Z]/.test(newPassword)) {
    errors.push('Password must contain at least one uppercase letter');
  }
  if (newPassword && !/[a-z]/.test(newPassword)) {
    errors.push('Password must contain at least one lowercase letter');
  }
  if (newPassword && !/\d/.test(newPassword)) {
    errors.push('Password must contain at least one number');
  }

  const canSubmit =
    currentPassword.length > 0 &&
    newPassword.length >= 8 &&
    confirmPassword.length >= 8 &&
    newPassword === confirmPassword &&
    errors.length === 0 &&
    !isSubmitting;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!canSubmit) return;

    setIsSubmitting(true);

    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 1000));

      // In production, this would call the API:
      // await legalApi.changePassword({ currentPassword, newPassword });

      toast.showSuccess('Password Changed', 'Your password has been updated successfully');

      // Reset form
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');

      // Close modal
      onClose();
    } catch (error: any) {
      toast.showError('Password Change Failed', error.message || 'Failed to change password');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (isSubmitting) return;
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    onClose();
  };

  return (
    <LegalModal isOpen={isOpen} onClose={handleClose} title="Change Password" size="sm">
      <form onSubmit={handleSubmit} className="space-y-4">
        {/* Current Password */}
        <div>
          <label className="legal-label">Current Password</label>
          <div className="relative">
            <LegalInput
              type={showCurrentPassword ? 'text' : 'password'}
              value={currentPassword}
              onChange={e => setCurrentPassword(e.target.value)}
              placeholder="Enter current password"
              leftIcon={<Lock className="w-4 h-4" />}
              autoComplete="current-password"
              required
            />
            <button
              type="button"
              onClick={() => setShowCurrentPassword(!showCurrentPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--legal-text-muted)] hover:text-[var(--legal-text-primary)] transition-colors"
            >
              {showCurrentPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* New Password */}
        <div>
          <label className="legal-label">New Password</label>
          <div className="relative">
            <LegalInput
              type={showNewPassword ? 'text' : 'password'}
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              placeholder="Enter new password"
              leftIcon={<Lock className="w-4 h-4" />}
              autoComplete="new-password"
              required
            />
            <button
              type="button"
              onClick={() => setShowNewPassword(!showNewPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--legal-text-muted)] hover:text-[var(--legal-text-primary)] transition-colors"
            >
              {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          {/* Password Strength Indicator */}
          {newPassword && (
            <div className="mt-2">
              <div className="flex items-center justify-between mb-1">
                <span className="text-xs text-[var(--legal-text-muted)]">Password strength:</span>
                <span className="text-xs font-medium" style={{ color: passwordStrength.color }}>
                  {passwordStrength.label}
                </span>
              </div>
              <div className="h-1 bg-[var(--legal-surface-elevated)] rounded-full overflow-hidden">
                <div
                  className="h-full transition-all duration-300 rounded-full"
                  style={{
                    width: `${(passwordStrength.score / 4) * 100}%`,
                    backgroundColor: passwordStrength.color,
                  }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Confirm Password */}
        <div>
          <label className="legal-label">Confirm New Password</label>
          <div className="relative">
            <LegalInput
              type={showConfirmPassword ? 'text' : 'password'}
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              placeholder="Confirm new password"
              leftIcon={<Lock className="w-4 h-4" />}
              autoComplete="new-password"
              required
            />
            <button
              type="button"
              onClick={() => setShowConfirmPassword(!showConfirmPassword)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--legal-text-muted)] hover:text-[var(--legal-text-primary)] transition-colors"
            >
              {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          {/* Password Match Indicator */}
          {confirmPassword && (
            <div className="mt-2 flex items-center gap-2 text-xs">
              {newPassword === confirmPassword ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-[var(--legal-success)]" />
                  <span className="text-[var(--legal-success)]">Passwords match</span>
                </>
              ) : (
                <>
                  <XCircle className="w-4 h-4 text-[var(--legal-danger)]" />
                  <span className="text-[var(--legal-danger)]">Passwords do not match</span>
                </>
              )}
            </div>
          )}
        </div>

        {/* Password Requirements */}
        <div className="p-4 bg-[var(--legal-surface-elevated)] rounded-lg border border-[var(--legal-border)]">
          <p className="text-sm font-medium text-[var(--legal-text-primary)] mb-2">
            Password must contain:
          </p>
          <ul className="space-y-1 text-xs text-[var(--legal-text-muted)]">
            <li className="flex items-center gap-2">
              <span className="w-1 h-1 rounded-full bg-[var(--legal-text-muted)]" />
              At least 8 characters
            </li>
            <li className="flex items-center gap-2">
              <span className="w-1 h-1 rounded-full bg-[var(--legal-text-muted)]" />
              One uppercase letter
            </li>
            <li className="flex items-center gap-2">
              <span className="w-1 h-1 rounded-full bg-[var(--legal-text-muted)]" />
              One lowercase letter
            </li>
            <li className="flex items-center gap-2">
              <span className="w-1 h-1 rounded-full bg-[var(--legal-text-muted)]" />
              One number
            </li>
            <li className="flex items-center gap-2">
              <span className="w-1 h-1 rounded-full bg-[var(--legal-text-muted)]" />
              One special character (recommended)
            </li>
          </ul>
        </div>

        {/* Actions */}
        <div className="flex gap-3 pt-4">
          <LegalButton
            type="button"
            variant="secondary"
            onClick={handleClose}
            disabled={isSubmitting}
            className="flex-1"
          >
            Cancel
          </LegalButton>
          <LegalButton
            type="submit"
            variant="primary"
            disabled={!canSubmit}
            loading={isSubmitting}
            className="flex-1"
          >
            {isSubmitting ? 'Changing Password...' : 'Change Password'}
          </LegalButton>
        </div>
      </form>
    </LegalModal>
  );
};
