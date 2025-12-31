/**
 * LegalFlow - Manage Notifications Modal
 * Configure notification preferences
 */

import React, { useState } from 'react';
import { Bell, Mail, MessageSquare, Calendar, DollarSign, FileText, AlertCircle } from 'lucide-react';
import { LegalModal } from '../ui/LegalModal';
import { LegalButton } from '../ui/LegalButton';
import { useToastActions } from '../ui/LegalToast';

// ============================================================================
// TYPES
// ============================================================================

export interface ManageNotificationsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface NotificationPreference {
  id: string;
  label: string;
  description: string;
  icon: React.ReactNode;
  email: boolean;
  inApp: boolean;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const ManageNotificationsModal: React.FC<ManageNotificationsModalProps> = ({
  isOpen,
  onClose,
}) => {
  const toast = useToastActions();

  const [preferences, setPreferences] = useState<NotificationPreference[]>([
    {
      id: 'matters',
      label: 'Matter Updates',
      description: 'New matters, status changes, and assignments',
      icon: <FileText className="w-5 h-5" />,
      email: true,
      inApp: true,
    },
    {
      id: 'deadlines',
      label: 'Deadlines & Reminders',
      description: 'Upcoming deadlines and calendar reminders',
      icon: <Calendar className="w-5 h-5" />,
      email: true,
      inApp: true,
    },
    {
      id: 'billing',
      label: 'Billing & Payments',
      description: 'Invoice generation and payment received',
      icon: <DollarSign className="w-5 h-5" />,
      email: true,
      inApp: false,
    },
    {
      id: 'messages',
      label: 'Messages & Comments',
      description: 'New messages and document comments',
      icon: <MessageSquare className="w-5 h-5" />,
      email: false,
      inApp: true,
    },
    {
      id: 'system',
      label: 'System Updates',
      description: 'System maintenance and feature announcements',
      icon: <AlertCircle className="w-5 h-5" />,
      email: false,
      inApp: true,
    },
  ]);

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleToggle = (id: string, type: 'email' | 'inApp') => {
    setPreferences(prev =>
      prev.map(pref => (pref.id === id ? { ...pref, [type]: !pref[type] } : pref))
    );
  };

  const handleSave = async () => {
    setIsSubmitting(true);

    try {
      // Simulate API call
      await new Promise(resolve => setTimeout(resolve, 800));

      // In production, this would call the API:
      // await legalApi.updateNotificationPreferences(preferences);

      toast.showSuccess('Preferences Saved', 'Your notification settings have been updated');
      onClose();
    } catch (error: any) {
      toast.showError('Save Failed', error.message || 'Failed to save notification preferences');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <LegalModal isOpen={isOpen} onClose={onClose} title="Notification Preferences" size="md">
      <div className="space-y-6">
        {/* Info Banner */}
        <div className="p-4 bg-[var(--legal-surface-elevated)] rounded-lg border border-[var(--legal-border)]">
          <div className="flex items-start gap-3">
            <Bell className="w-5 h-5 text-[var(--legal-primary)] mt-0.5" />
            <div>
              <p className="text-sm font-medium text-[var(--legal-text-primary)]">
                Manage Your Notifications
              </p>
              <p className="text-sm text-[var(--legal-text-muted)] mt-1">
                Choose how you want to be notified about important events in LegalFlow. You can
                receive notifications via email, in-app, or both.
              </p>
            </div>
          </div>
        </div>

        {/* Preferences Table */}
        <div className="border border-[var(--legal-border)] rounded-lg overflow-hidden">
          {/* Header */}
          <div className="grid grid-cols-[1fr,auto,auto] gap-4 p-4 bg-[var(--legal-surface-elevated)] border-b border-[var(--legal-border)]">
            <div className="text-sm font-semibold text-[var(--legal-text-primary)]">
              Notification Type
            </div>
            <div className="text-sm font-semibold text-[var(--legal-text-primary)] text-center w-20">
              Email
            </div>
            <div className="text-sm font-semibold text-[var(--legal-text-primary)] text-center w-20">
              In-App
            </div>
          </div>

          {/* Rows */}
          {preferences.map((pref, index) => (
            <div
              key={pref.id}
              className={`grid grid-cols-[1fr,auto,auto] gap-4 p-4 ${
                index !== preferences.length - 1 ? 'border-b border-[var(--legal-border)]' : ''
              } hover:bg-[var(--legal-surface-elevated)] transition-colors`}
            >
              <div className="flex items-start gap-3">
                <div className="text-[var(--legal-primary)] mt-0.5">{pref.icon}</div>
                <div>
                  <p className="text-sm font-medium text-[var(--legal-text-primary)]">
                    {pref.label}
                  </p>
                  <p className="text-xs text-[var(--legal-text-muted)] mt-0.5">
                    {pref.description}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-center w-20">
                <input
                  type="checkbox"
                  checked={pref.email}
                  onChange={() => handleToggle(pref.id, 'email')}
                  className="w-4 h-4 rounded border-[var(--legal-border)] text-[var(--legal-primary)] focus:ring-[var(--legal-primary)] focus:ring-offset-0 cursor-pointer"
                />
              </div>

              <div className="flex items-center justify-center w-20">
                <input
                  type="checkbox"
                  checked={pref.inApp}
                  onChange={() => handleToggle(pref.id, 'inApp')}
                  className="w-4 h-4 rounded border-[var(--legal-border)] text-[var(--legal-primary)] focus:ring-[var(--legal-primary)] focus:ring-offset-0 cursor-pointer"
                />
              </div>
            </div>
          ))}
        </div>

        {/* Quick Actions */}
        <div className="flex items-center justify-between p-4 bg-[var(--legal-surface-elevated)] rounded-lg border border-[var(--legal-border)]">
          <div>
            <p className="text-sm font-medium text-[var(--legal-text-primary)]">Quick Actions</p>
            <p className="text-xs text-[var(--legal-text-muted)] mt-1">
              Enable or disable all notifications at once
            </p>
          </div>
          <div className="flex gap-2">
            <LegalButton
              variant="ghost"
              size="sm"
              onClick={() => {
                setPreferences(prev =>
                  prev.map(pref => ({ ...pref, email: true, inApp: true }))
                );
              }}
            >
              Enable All
            </LegalButton>
            <LegalButton
              variant="ghost"
              size="sm"
              onClick={() => {
                setPreferences(prev =>
                  prev.map(pref => ({ ...pref, email: false, inApp: false }))
                );
              }}
            >
              Disable All
            </LegalButton>
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 pt-4">
          <LegalButton
            type="button"
            variant="secondary"
            onClick={onClose}
            disabled={isSubmitting}
            className="flex-1"
          >
            Cancel
          </LegalButton>
          <LegalButton
            type="button"
            variant="primary"
            onClick={handleSave}
            loading={isSubmitting}
            className="flex-1"
          >
            {isSubmitting ? 'Saving...' : 'Save Preferences'}
          </LegalButton>
        </div>
      </div>
    </LegalModal>
  );
};
