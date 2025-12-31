/**
 * LegalFlow - Two-Factor Authentication Modal
 * Enable/disable 2FA and manage backup codes
 */

import React, { useState, useEffect } from 'react';
import { Shield, Smartphone, Key, Download, AlertCircle, CheckCircle, Copy, Lock } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { LegalModal } from '../ui/LegalModal';
import { LegalButton } from '../ui/LegalButton';
import { LegalInput } from '../ui/LegalInput';
import { LegalBadge } from '../ui/LegalBadge';
import { useToastActions } from '../ui/LegalToast';

// ============================================================================
// TYPES
// ============================================================================

export interface TwoFactorAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  isEnabled?: boolean;
  onStatusChange?: (enabled: boolean) => void;
}

type SetupStep = 'intro' | 'scan' | 'verify' | 'backup' | 'complete';

interface BackupCode {
  code: string;
  used: boolean;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const TwoFactorAuthModal: React.FC<TwoFactorAuthModalProps> = ({
  isOpen,
  onClose,
  isEnabled = false,
  onStatusChange,
}) => {
  const toast = useToastActions();

  // State
  const [currentStep, setCurrentStep] = useState<SetupStep>('intro');
  const [secret, setSecret] = useState('');
  const [verificationCode, setVerificationCode] = useState('');
  const [backupCodes, setBackupCodes] = useState<BackupCode[]>([]);
  const [isVerifying, setIsVerifying] = useState(false);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(isEnabled);

  // Generate secret on mount or when starting setup
  useEffect(() => {
    if (isOpen && !twoFactorEnabled && currentStep === 'scan') {
      generateSecret();
      generateBackupCodes();
    }
  }, [isOpen, currentStep, twoFactorEnabled]);

  const generateSecret = () => {
    // Generate a base32 secret (in production, this would come from the backend)
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
    let secret = '';
    for (let i = 0; i < 32; i++) {
      secret += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    setSecret(secret);
  };

  const generateBackupCodes = () => {
    // Generate 8 backup codes (in production, these would come from the backend)
    const codes: BackupCode[] = [];
    for (let i = 0; i < 8; i++) {
      const code = Array.from({ length: 8 }, () =>
        Math.floor(Math.random() * 10)
      ).join('');
      codes.push({ code: `${code.slice(0, 4)}-${code.slice(4)}`, used: false });
    }
    setBackupCodes(codes);
  };

  const getQRCodeValue = () => {
    // Format: otpauth://totp/LegalFlow:user@example.com?secret=SECRET&issuer=LegalFlow
    const email = 'user@lawfirm.com'; // In production, this would be the actual user email
    return `otpauth://totp/LegalFlow:${email}?secret=${secret}&issuer=LegalFlow`;
  };

  const handleCopySecret = () => {
    navigator.clipboard.writeText(secret);
    toast.showSuccess('Copied', 'Secret key copied to clipboard');
  };

  const handleVerifyCode = async () => {
    if (verificationCode.length !== 6) {
      toast.showError('Invalid Code', 'Please enter a 6-digit code');
      return;
    }

    setIsVerifying(true);

    try {
      // Simulate API verification
      await new Promise(resolve => setTimeout(resolve, 1000));

      // In production, verify the code with the backend
      // For demo purposes, accept any 6-digit code
      if (verificationCode.length === 6) {
        toast.showSuccess('Verified', 'Code verified successfully');
        setCurrentStep('backup');
      } else {
        toast.showError('Invalid Code', 'The code you entered is incorrect');
      }
    } catch (error: any) {
      toast.showError('Verification Failed', error.message);
    } finally {
      setIsVerifying(false);
    }
  };

  const handleEnableTwoFactor = () => {
    setTwoFactorEnabled(true);
    setCurrentStep('complete');
    onStatusChange?.(true);
    toast.showSuccess('2FA Enabled', 'Two-factor authentication has been enabled for your account');
  };

  const handleDisableTwoFactor = async () => {
    try {
      // In production, this would require verification
      await new Promise(resolve => setTimeout(resolve, 500));

      setTwoFactorEnabled(false);
      onStatusChange?.(false);
      toast.showSuccess('2FA Disabled', 'Two-factor authentication has been disabled');
      onClose();
    } catch (error: any) {
      toast.showError('Failed to Disable', error.message);
    }
  };

  const handleDownloadBackupCodes = () => {
    const codesText = backupCodes.map(bc => bc.code).join('\n');
    const blob = new Blob([`LegalFlow Backup Codes\n\nGenerated: ${new Date().toLocaleString()}\n\n${codesText}\n\nStore these codes in a safe place. Each code can only be used once.`], {
      type: 'text/plain',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `legalflow-backup-codes-${new Date().toISOString().split('T')[0]}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    toast.showSuccess('Downloaded', 'Backup codes saved to file');
  };

  const handleClose = () => {
    // Reset state when closing
    if (!twoFactorEnabled) {
      setCurrentStep('intro');
      setVerificationCode('');
    }
    onClose();
  };

  const renderIntroStep = () => (
    <div className="space-y-6">
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-[var(--legal-primary)]/20 rounded-full mb-4">
          <Shield className="w-8 h-8 text-[var(--legal-primary)]" />
        </div>
        <h3 className="text-xl font-semibold text-[var(--legal-text-primary)] mb-2">
          Enable Two-Factor Authentication
        </h3>
        <p className="text-[var(--legal-text-secondary)]">
          Add an extra layer of security to your account by requiring a verification code in addition to your password.
        </p>
      </div>

      <div className="p-4 bg-[var(--legal-surface-elevated)] rounded-lg border border-[var(--legal-border)] space-y-3">
        <div className="flex items-start gap-3">
          <div className="flex-shrink-0 mt-0.5">
            <div className="w-8 h-8 rounded-full bg-[var(--legal-primary)]/20 flex items-center justify-center text-[var(--legal-primary)] font-semibold text-sm">
              1
            </div>
          </div>
          <div>
            <h4 className="font-medium text-[var(--legal-text-primary)]">Download an Authenticator App</h4>
            <p className="text-sm text-[var(--legal-text-secondary)] mt-1">
              Install an app like Google Authenticator, Authy, or Microsoft Authenticator on your phone.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <div className="flex-shrink-0 mt-0.5">
            <div className="w-8 h-8 rounded-full bg-[var(--legal-primary)]/20 flex items-center justify-center text-[var(--legal-primary)] font-semibold text-sm">
              2
            </div>
          </div>
          <div>
            <h4 className="font-medium text-[var(--legal-text-primary)]">Scan the QR Code</h4>
            <p className="text-sm text-[var(--legal-text-secondary)] mt-1">
              Use your authenticator app to scan the QR code we'll show you.
            </p>
          </div>
        </div>

        <div className="flex items-start gap-3">
          <div className="flex-shrink-0 mt-0.5">
            <div className="w-8 h-8 rounded-full bg-[var(--legal-primary)]/20 flex items-center justify-center text-[var(--legal-primary)] font-semibold text-sm">
              3
            </div>
          </div>
          <div>
            <h4 className="font-medium text-[var(--legal-text-primary)]">Enter Verification Code</h4>
            <p className="text-sm text-[var(--legal-text-secondary)] mt-1">
              Enter the 6-digit code from your app to complete setup.
            </p>
          </div>
        </div>
      </div>

      <div className="flex justify-end gap-3">
        <LegalButton variant="secondary" onClick={handleClose}>
          Cancel
        </LegalButton>
        <LegalButton variant="primary" onClick={() => setCurrentStep('scan')}>
          Get Started
        </LegalButton>
      </div>
    </div>
  );

  const renderScanStep = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-[var(--legal-text-primary)] mb-2">
          Scan QR Code
        </h3>
        <p className="text-sm text-[var(--legal-text-secondary)]">
          Open your authenticator app and scan this QR code.
        </p>
      </div>

      {/* QR Code */}
      <div className="flex justify-center p-6 bg-white rounded-lg border border-[var(--legal-border)]">
        {secret && (
          <QRCodeSVG
            value={getQRCodeValue()}
            size={200}
            level="M"
            includeMargin={true}
          />
        )}
      </div>

      {/* Manual Entry */}
      <div className="p-4 bg-[var(--legal-surface-elevated)] rounded-lg border border-[var(--legal-border)]">
        <div className="flex items-start gap-3 mb-3">
          <Key className="w-5 h-5 text-[var(--legal-primary)] mt-0.5" />
          <div className="flex-1">
            <h4 className="text-sm font-medium text-[var(--legal-text-primary)] mb-1">
              Can't scan the code?
            </h4>
            <p className="text-sm text-[var(--legal-text-secondary)]">
              Enter this secret key manually in your authenticator app:
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex-1 font-mono text-sm bg-[var(--legal-bg-primary)] px-3 py-2 rounded border border-[var(--legal-border)] text-[var(--legal-text-primary)] break-all">
            {secret}
          </div>
          <LegalButton
            variant="ghost"
            size="sm"
            onClick={handleCopySecret}
            leftIcon={<Copy className="w-4 h-4" />}
          />
        </div>
      </div>

      <div className="flex justify-between">
        <LegalButton variant="ghost" onClick={() => setCurrentStep('intro')}>
          Back
        </LegalButton>
        <LegalButton variant="primary" onClick={() => setCurrentStep('verify')}>
          Continue
        </LegalButton>
      </div>
    </div>
  );

  const renderVerifyStep = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-[var(--legal-text-primary)] mb-2">
          Enter Verification Code
        </h3>
        <p className="text-sm text-[var(--legal-text-secondary)]">
          Enter the 6-digit code from your authenticator app to verify the setup.
        </p>
      </div>

      <div>
        <label className="legal-label">Verification Code</label>
        <LegalInput
          value={verificationCode}
          onChange={e => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
          placeholder="000000"
          maxLength={6}
          leftIcon={<Smartphone className="w-4 h-4" />}
          autoFocus
        />
        <p className="text-xs text-[var(--legal-text-muted)] mt-2">
          The code changes every 30 seconds. Enter the current code shown in your app.
        </p>
      </div>

      <div className="flex justify-between">
        <LegalButton variant="ghost" onClick={() => setCurrentStep('scan')}>
          Back
        </LegalButton>
        <LegalButton
          variant="primary"
          onClick={handleVerifyCode}
          disabled={verificationCode.length !== 6 || isVerifying}
          isLoading={isVerifying}
        >
          Verify & Continue
        </LegalButton>
      </div>
    </div>
  );

  const renderBackupStep = () => (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold text-[var(--legal-text-primary)] mb-2">
          Save Your Backup Codes
        </h3>
        <p className="text-sm text-[var(--legal-text-secondary)]">
          Store these codes in a safe place. You can use them to access your account if you lose your phone.
        </p>
      </div>

      <div className="p-4 bg-[var(--legal-warning)]/10 border border-[var(--legal-warning)]/30 rounded-lg">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-[var(--legal-warning)] mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm font-medium text-[var(--legal-text-primary)]">
              Important: Each code can only be used once
            </p>
            <p className="text-sm text-[var(--legal-text-muted)] mt-1">
              Download and store these codes securely. You won't be able to see them again.
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 p-4 bg-[var(--legal-surface-elevated)] rounded-lg border border-[var(--legal-border)]">
        {backupCodes.map((backup, index) => (
          <div
            key={index}
            className="font-mono text-sm text-[var(--legal-text-primary)] px-3 py-2 bg-[var(--legal-bg-primary)] rounded border border-[var(--legal-border)]"
          >
            {backup.code}
          </div>
        ))}
      </div>

      <LegalButton
        variant="secondary"
        leftIcon={<Download className="w-4 h-4" />}
        onClick={handleDownloadBackupCodes}
        className="w-full"
      >
        Download Backup Codes
      </LegalButton>

      <div className="flex justify-end">
        <LegalButton variant="primary" onClick={handleEnableTwoFactor}>
          Complete Setup
        </LegalButton>
      </div>
    </div>
  );

  const renderCompleteStep = () => (
    <div className="space-y-6 text-center">
      <div className="inline-flex items-center justify-center w-16 h-16 bg-[var(--legal-success)]/20 rounded-full mb-2">
        <CheckCircle className="w-8 h-8 text-[var(--legal-success)]" />
      </div>

      <div>
        <h3 className="text-xl font-semibold text-[var(--legal-text-primary)] mb-2">
          Two-Factor Authentication Enabled
        </h3>
        <p className="text-[var(--legal-text-secondary)]">
          Your account is now protected with two-factor authentication. You'll need your authenticator app to sign in.
        </p>
      </div>

      <div className="p-4 bg-[var(--legal-surface-elevated)] rounded-lg border border-[var(--legal-border)] text-left">
        <h4 className="text-sm font-medium text-[var(--legal-text-primary)] mb-2">Next Steps:</h4>
        <ul className="text-sm text-[var(--legal-text-secondary)] space-y-1">
          <li className="flex items-start gap-2">
            <span className="text-[var(--legal-primary)]">•</span>
            <span>Keep your backup codes in a safe place</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-[var(--legal-primary)]">•</span>
            <span>You'll be asked for a code the next time you sign in</span>
          </li>
          <li className="flex items-start gap-2">
            <span className="text-[var(--legal-primary)]">•</span>
            <span>Make sure your authenticator app is backed up</span>
          </li>
        </ul>
      </div>

      <LegalButton variant="primary" onClick={handleClose} className="w-full">
        Done
      </LegalButton>
    </div>
  );

  const renderEnabledStatus = () => (
    <div className="space-y-6">
      <div className="text-center">
        <div className="inline-flex items-center justify-center w-16 h-16 bg-[var(--legal-success)]/20 rounded-full mb-4">
          <Lock className="w-8 h-8 text-[var(--legal-success)]" />
        </div>
        <h3 className="text-xl font-semibold text-[var(--legal-text-primary)] mb-2">
          Two-Factor Authentication Active
        </h3>
        <p className="text-[var(--legal-text-secondary)]">
          Your account is protected with two-factor authentication.
        </p>
      </div>

      <div className="p-4 bg-[var(--legal-surface-elevated)] rounded-lg border border-[var(--legal-border)]">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h4 className="font-medium text-[var(--legal-text-primary)]">Status</h4>
            <p className="text-sm text-[var(--legal-text-secondary)]">Two-factor authentication is enabled</p>
          </div>
          <LegalBadge variant="success">Active</LegalBadge>
        </div>

        <div className="pt-3 border-t border-[var(--legal-border)]">
          <p className="text-sm text-[var(--legal-text-secondary)] mb-3">
            You're using an authenticator app for two-factor authentication. A verification code is required when signing in.
          </p>
        </div>
      </div>

      <div className="p-4 bg-[var(--legal-warning)]/10 border border-[var(--legal-warning)]/30 rounded-lg">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-[var(--legal-warning)] mt-0.5 flex-shrink-0" />
          <div>
            <p className="text-sm font-medium text-[var(--legal-text-primary)]">
              Disabling 2FA reduces account security
            </p>
            <p className="text-sm text-[var(--legal-text-muted)] mt-1">
              We strongly recommend keeping two-factor authentication enabled to protect your account.
            </p>
          </div>
        </div>
      </div>

      <div className="flex justify-between">
        <LegalButton variant="secondary" onClick={handleClose}>
          Close
        </LegalButton>
        <LegalButton
          variant="danger"
          onClick={handleDisableTwoFactor}
        >
          Disable 2FA
        </LegalButton>
      </div>
    </div>
  );

  return (
    <LegalModal
      isOpen={isOpen}
      onClose={handleClose}
      title="Two-Factor Authentication"
      size="md"
    >
      {twoFactorEnabled ? (
        renderEnabledStatus()
      ) : (
        <>
          {currentStep === 'intro' && renderIntroStep()}
          {currentStep === 'scan' && renderScanStep()}
          {currentStep === 'verify' && renderVerifyStep()}
          {currentStep === 'backup' && renderBackupStep()}
          {currentStep === 'complete' && renderCompleteStep()}
        </>
      )}
    </LegalModal>
  );
};
