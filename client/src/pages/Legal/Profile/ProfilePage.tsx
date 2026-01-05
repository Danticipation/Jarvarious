/**
 * LegalFlow - User Profile Page
 * View and edit user profile information
 */

import React, { useState, useEffect } from 'react';
import { User, Mail, Phone, Briefcase, Calendar, Shield, Save, Edit2, X, Plus, Check } from 'lucide-react';
import { LegalCard } from '@/components/legal/ui/LegalCard';
import { LegalButton } from '@/components/legal/ui/LegalButton';
import { LegalInput } from '@/components/legal/ui/LegalInput';
import { LegalBadge } from '@/components/legal/ui/LegalBadge';
import { ChangePasswordModal } from '@/components/legal/widgets/ChangePasswordModal';
import { ManageNotificationsModal } from '@/components/legal/widgets/ManageNotificationsModal';
import { TwoFactorAuthModal } from '@/components/legal/widgets/TwoFactorAuthModal';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from '@/components/legal/ui/LegalToast';

export const ProfilePage: React.FC = () => {
  const { user, updateProfile } = useAuth();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [showNotificationsModal, setShowNotificationsModal] = useState(false);
  const [showTwoFactorModal, setShowTwoFactorModal] = useState(false);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [showAddPracticeArea, setShowAddPracticeArea] = useState(false);
  const [newPracticeArea, setNewPracticeArea] = useState('');
  const [formData, setFormData] = useState({
    firstName: user?.firstName || 'John',
    lastName: user?.lastName || 'Doe',
    email: user?.email || 'john.doe@lawfirm.com',
    phone: '',
    title: '',
    barNumber: '',
    practiceAreas: [] as string[],
  });

  // Initialize form data from user context
  useEffect(() => {
    if (user) {
      setFormData({
        firstName: user.firstName || '',
        lastName: user.lastName || '',
        email: user.email || '',
        phone: '',
        title: '',
        barNumber: '',
        practiceAreas: [],
      });
    }
  }, [user]);

  const handleSave = async () => {
    if (!formData.firstName.trim() || !formData.lastName.trim()) {
      toast.error('First name and last name are required');
      return;
    }

    setIsSaving(true);
    try {
      const success = await updateProfile({
        firstName: formData.firstName.trim(),
        lastName: formData.lastName.trim(),
        email: formData.email.trim(),
      });

      if (success) {
        toast.success('Profile updated successfully');
        setIsEditing(false);
        setShowAddPracticeArea(false);
        setNewPracticeArea('');
      } else {
        toast.error('Failed to update profile');
      }
    } catch (error: any) {
      toast.error(error.message || 'An error occurred while updating profile');
    } finally {
      setIsSaving(false);
    }
  };

  const handleAddPracticeArea = () => {
    if (newPracticeArea.trim() && !formData.practiceAreas.includes(newPracticeArea.trim())) {
      setFormData({
        ...formData,
        practiceAreas: [...formData.practiceAreas, newPracticeArea.trim()],
      });
      setNewPracticeArea('');
      setShowAddPracticeArea(false);
    }
  };

  const handleRemovePracticeArea = (index: number) => {
    setFormData({
      ...formData,
      practiceAreas: formData.practiceAreas.filter((_, i) => i !== index),
    });
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold text-[var(--lf-text-primary)]">
            My Profile
          </h1>
          <p className="text-sm sm:text-base text-[var(--lf-text-secondary)] mt-1">
            Manage your account information and preferences
          </p>
        </div>
        <div className="flex items-center gap-3">
          {!isEditing ? (
            <LegalButton
              variant="secondary"
              leftIcon={<Edit2 className="w-4 h-4" />}
              onClick={() => setIsEditing(true)}
            >
              Edit Profile
            </LegalButton>
          ) : (
            <>
              <LegalButton
                variant="secondary"
                onClick={() => setIsEditing(false)}
              >
                Cancel
              </LegalButton>
              <LegalButton
                variant="premium"
                leftIcon={<Save className="w-4 h-4" />}
                onClick={handleSave}
                loading={isSaving}
                disabled={isSaving}
              >
                {isSaving ? 'Saving...' : 'Save Changes'}
              </LegalButton>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Profile Card */}
        <LegalCard className="lg:col-span-1">
          <div className="p-6 flex flex-col items-center text-center">
            <div className="w-24 h-24 rounded-full bg-[var(--lf-primary)] flex items-center justify-center text-white text-3xl font-bold mb-4">
              {formData.firstName[0]}{formData.lastName[0]}
            </div>
            <h2 className="text-xl font-semibold text-[var(--lf-text-primary)]">
              {formData.firstName} {formData.lastName}
            </h2>
            <p className="text-sm text-[var(--lf-text-secondary)] mt-1">
              {formData.title}
            </p>
            <div className="mt-4">
              <LegalBadge variant="success">Active</LegalBadge>
            </div>

            {/* Quick Stats */}
            <div className="w-full mt-6 pt-6 border-t border-[var(--lf-border)] space-y-4">
              <div className="flex items-center justify-between text-sm">
                <span className="text-[var(--lf-text-secondary)]">Member since</span>
                <span className="text-[var(--lf-text-primary)] font-medium">Jan 2024</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-[var(--lf-text-secondary)]">Active matters</span>
                <span className="text-[var(--lf-text-primary)] font-medium">12</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-[var(--lf-text-secondary)]">Total clients</span>
                <span className="text-[var(--lf-text-primary)] font-medium">34</span>
              </div>
            </div>
          </div>
        </LegalCard>

        {/* Personal Information */}
        <LegalCard className="lg:col-span-2">
          <div className="p-6">
            <h3 className="text-lg font-semibold text-[var(--lf-text-primary)] mb-4 flex items-center gap-2">
              <User className="w-5 h-5 text-[var(--lf-primary)]" />
              Personal Information
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <LegalInput
                label="First Name"
                value={formData.firstName}
                onChange={(e) => setFormData({ ...formData, firstName: e.target.value })}
                disabled={!isEditing}
              />
              <LegalInput
                label="Last Name"
                value={formData.lastName}
                onChange={(e) => setFormData({ ...formData, lastName: e.target.value })}
                disabled={!isEditing}
              />
              <LegalInput
                label="Email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                disabled={!isEditing}
                leftIcon={<Mail className="w-4 h-4" />}
              />
              <LegalInput
                label="Phone"
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                disabled={!isEditing}
                leftIcon={<Phone className="w-4 h-4" />}
              />
              <LegalInput
                label="Job Title"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                disabled={!isEditing}
                leftIcon={<Briefcase className="w-4 h-4" />}
              />
              <LegalInput
                label="Bar Number"
                value={formData.barNumber}
                onChange={(e) => setFormData({ ...formData, barNumber: e.target.value })}
                disabled={!isEditing}
                leftIcon={<Shield className="w-4 h-4" />}
              />
            </div>

            <div className="mt-6">
              <label className="block text-sm font-medium text-[var(--lf-text-primary)] mb-2">
                Practice Areas
              </label>
              <div className="flex flex-wrap gap-2">
                {formData.practiceAreas.map((area, i) => (
                  <div key={i} className="relative group">
                    <LegalBadge variant="info" className="pr-6">
                      {area}
                    </LegalBadge>
                    {isEditing && (
                      <button
                        onClick={() => handleRemovePracticeArea(i)}
                        className="absolute right-1 top-1/2 -translate-y-1/2 p-0.5 rounded-full hover:bg-[var(--lf-danger)]/20 text-[var(--lf-danger)] opacity-0 group-hover:opacity-100 transition-opacity"
                        aria-label="Remove practice area"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                ))}

                {isEditing && !showAddPracticeArea && (
                  <button
                    onClick={() => setShowAddPracticeArea(true)}
                    className="px-3 py-1 text-xs font-medium text-[var(--lf-primary)] border border-[var(--lf-border)] rounded-lg hover:bg-[var(--lf-surface-hover)] transition-colors flex items-center gap-1"
                  >
                    <Plus className="w-3 h-3" />
                    Add Area
                  </button>
                )}

                {isEditing && showAddPracticeArea && (
                  <div className="flex items-center gap-2">
                    <LegalInput
                      value={newPracticeArea}
                      onChange={(e) => setNewPracticeArea(e.target.value)}
                      placeholder="e.g., Family Law"
                      className="w-40"
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleAddPracticeArea();
                        } else if (e.key === 'Escape') {
                          setShowAddPracticeArea(false);
                          setNewPracticeArea('');
                        }
                      }}
                      autoFocus
                    />
                    <button
                      onClick={handleAddPracticeArea}
                      disabled={!newPracticeArea.trim()}
                      className="p-1.5 rounded-lg bg-[var(--lf-primary)] text-white hover:bg-[var(--lf-primary)]/90 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                      aria-label="Confirm add practice area"
                    >
                      <Check className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => {
                        setShowAddPracticeArea(false);
                        setNewPracticeArea('');
                      }}
                      className="p-1.5 rounded-lg text-[var(--lf-text-muted)] hover:bg-[var(--lf-surface-hover)] transition-colors"
                      aria-label="Cancel add practice area"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </LegalCard>

        {/* Security Settings */}
        <LegalCard className="lg:col-span-3">
          <div className="p-6">
            <h3 className="text-lg font-semibold text-[var(--lf-text-primary)] mb-4 flex items-center gap-2">
              <Shield className="w-5 h-5 text-[var(--lf-primary)]" />
              Security & Preferences
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-[var(--lf-text-primary)] mb-2">
                  Password
                </label>
                <LegalButton variant="secondary" size="sm" onClick={() => setShowChangePasswordModal(true)}>
                  Change Password
                </LegalButton>
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--lf-text-primary)] mb-2">
                  Two-Factor Authentication
                </label>
                <LegalBadge variant={twoFactorEnabled ? 'success' : 'warning'}>
                  {twoFactorEnabled ? 'Enabled' : 'Not Enabled'}
                </LegalBadge>
                <LegalButton
                  variant="secondary"
                  size="sm"
                  className="ml-3"
                  onClick={() => setShowTwoFactorModal(true)}
                >
                  {twoFactorEnabled ? 'Manage 2FA' : 'Enable 2FA'}
                </LegalButton>
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--lf-text-primary)] mb-2">
                  Notification Preferences
                </label>
                <LegalButton variant="secondary" size="sm" onClick={() => setShowNotificationsModal(true)}>
                  Manage Notifications
                </LegalButton>
              </div>

              <div>
                <label className="block text-sm font-medium text-[var(--lf-text-primary)] mb-2">
                  Session Management
                </label>
                <p className="text-sm text-[var(--lf-text-secondary)]">
                  Last login: December 27, 2025 at 10:32 AM
                </p>
              </div>
            </div>
          </div>
        </LegalCard>
      </div>

      {/* Modals */}
      <ChangePasswordModal isOpen={showChangePasswordModal} onClose={() => setShowChangePasswordModal(false)} />
      <ManageNotificationsModal isOpen={showNotificationsModal} onClose={() => setShowNotificationsModal(false)} />
      <TwoFactorAuthModal
        isOpen={showTwoFactorModal}
        onClose={() => setShowTwoFactorModal(false)}
        isEnabled={twoFactorEnabled}
        onStatusChange={setTwoFactorEnabled}
      />
    </div>
  );
};
