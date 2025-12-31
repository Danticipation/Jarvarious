/**
 * LegalFlo - Settings Page
 * Firm configuration, user management, and integrations
 */

import React, { useState } from 'react';
import { Building2, Users, DollarSign, FileText, Zap, Bell, Globe, Shield, Palette } from 'lucide-react';
import { LegalButton } from '@/components/legal/ui/LegalButton';
import { LegalCard } from '@/components/legal/ui/LegalCard';
import { LegalInput } from '@/components/legal/ui/LegalInput';
import { LegalSelect } from '@/components/legal/ui/LegalSelect';
import { LegalTextarea } from '@/components/legal/ui/LegalTextarea';
import { SettingsPanel } from '@/components/legal/widgets/SettingsPanel';
import { ChangePasswordModal } from '@/components/legal/widgets/ChangePasswordModal';
import { ApiKeysModal } from '@/components/legal/widgets/ApiKeysModal';
import { cn } from '@/lib/utils';

// ============================================================================
// COMPONENT
// ============================================================================

export const SettingsPage: React.FC = () => {
  const [activeSection, setActiveSection] = useState<
    'appearance' | 'firm' | 'users' | 'billing' | 'integrations' | 'notifications' | 'security'
  >('appearance');
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [showApiKeysModal, setShowApiKeysModal] = useState(false);

  const sections = [
    { id: 'appearance', label: 'Appearance & Data', icon: Palette },
    { id: 'firm', label: 'Firm Profile', icon: Building2 },
    { id: 'users', label: 'Users & Roles', icon: Users },
    { id: 'billing', label: 'Billing Rates', icon: DollarSign },
    { id: 'integrations', label: 'Integrations', icon: Zap },
    { id: 'notifications', label: 'Notifications', icon: Bell },
    { id: 'security', label: 'Security', icon: Shield },
  ] as const;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-display font-bold text-[var(--legal-text-primary)]">Settings</h1>
        <p className="text-[var(--legal-text-secondary)] mt-1">Configure your legal practice management system</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Sidebar Navigation */}
        <div className="lg:col-span-1">
          <LegalCard padding="sm">
            <nav className="space-y-1">
              {sections.map(section => {
                const Icon = section.icon;
                return (
                  <button
                    key={section.id}
                    onClick={() => setActiveSection(section.id as any)}
                    className={cn(
                      'w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-all text-left',
                      activeSection === section.id
                        ? 'bg-[var(--legal-primary)]/20 text-[var(--legal-primary)] border border-[var(--legal-primary)]'
                        : 'text-[var(--legal-text-secondary)] hover:bg-[var(--legal-surface-elevated)] hover:text-[var(--legal-text-primary)]'
                    )}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="font-medium">{section.label}</span>
                  </button>
                );
              })}
            </nav>
          </LegalCard>
        </div>

        {/* Content Area */}
        <div className="lg:col-span-3">
          {/* Appearance & Data Mode */}
          {activeSection === 'appearance' && (
            <div>
              <h2 className="text-2xl font-semibold text-[var(--legal-text-primary)] mb-6">Appearance & Data Mode</h2>
              <SettingsPanel />
            </div>
          )}

          {/* Firm Profile */}
          {activeSection === 'firm' && (
            <LegalCard padding="md">
              <h2 className="text-xl font-semibold text-[var(--legal-text-primary)] mb-6">Firm Profile</h2>

              <div className="space-y-4">
                <div>
                  <label className="legal-label">Firm Name</label>
                  <LegalInput defaultValue="Johnson & Associates" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="legal-label">Phone</label>
                    <LegalInput defaultValue="(555) 123-4567" />
                  </div>

                  <div>
                    <label className="legal-label">Email</label>
                    <LegalInput type="email" defaultValue="contact@lawfirm.com" />
                  </div>
                </div>

                <div>
                  <label className="legal-label">Address</label>
                  <LegalTextarea rows={3} defaultValue="123 Main Street&#10;Suite 500&#10;New York, NY 10001" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="legal-label">Website</label>
                    <LegalInput defaultValue="https://lawfirm.com" />
                  </div>

                  <div>
                    <label className="legal-label">Tax ID</label>
                    <LegalInput defaultValue="12-3456789" />
                  </div>
                </div>

                <div className="pt-4">
                  <LegalButton variant="primary">Save Changes</LegalButton>
                </div>
              </div>
            </LegalCard>
          )}

          {/* Users & Roles */}
          {activeSection === 'users' && (
            <LegalCard padding="md">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold text-[var(--legal-text-primary)]">Users & Roles</h2>
                <LegalButton variant="primary" size="sm">
                  Add User
                </LegalButton>
              </div>

              <div className="space-y-3">
                {[
                  { name: 'Sarah Johnson', role: 'Attorney', email: 'sarah@lawfirm.com', status: 'Active' },
                  { name: 'Michael Chen', role: 'Attorney', email: 'michael@lawfirm.com', status: 'Active' },
                  { name: 'Jessica Brown', role: 'Paralegal', email: 'jessica@lawfirm.com', status: 'Active' },
                ].map((user, index) => (
                  <div
                    key={index}
                    className="p-4 bg-[var(--legal-surface-elevated)] rounded-lg border border-[var(--legal-border)] flex items-center justify-between"
                  >
                    <div>
                      <h4 className="text-[var(--legal-text-primary)] font-medium">{user.name}</h4>
                      <p className="text-[var(--legal-text-muted)] text-sm">
                        {user.role} • {user.email}
                      </p>
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-legal-status-active text-sm">{user.status}</span>
                      <LegalButton variant="ghost" size="sm">
                        Edit
                      </LegalButton>
                    </div>
                  </div>
                ))}
              </div>
            </LegalCard>
          )}

          {/* Billing Rates */}
          {activeSection === 'billing' && (
            <LegalCard padding="md">
              <h2 className="text-xl font-semibold text-[var(--legal-text-primary)] mb-6">Billing Rates</h2>

              <div className="space-y-4">
                <div>
                  <label className="legal-label">Default Hourly Rate</label>
                  <LegalInput type="number" defaultValue="350" leftIcon={<DollarSign className="w-4 h-4" />} />
                </div>

                <div>
                  <label className="legal-label">Default Payment Terms (Days)</label>
                  <LegalInput type="number" defaultValue="30" />
                </div>

                <div>
                  <label className="legal-label">Tax Rate (%)</label>
                  <LegalInput type="number" step="0.01" defaultValue="0" />
                </div>

                <div className="pt-4">
                  <LegalButton variant="primary">Save Rates</LegalButton>
                </div>
              </div>
            </LegalCard>
          )}

          {/* Integrations */}
          {activeSection === 'integrations' && (
            <LegalCard padding="md">
              <h2 className="text-xl font-semibold text-[var(--legal-text-primary)] mb-6">Integrations</h2>

              <div className="space-y-4">
                {[
                  { name: 'Google Calendar', description: 'Sync events and deadlines', connected: true, icon: Globe },
                  { name: 'QuickBooks', description: 'Accounting integration', connected: false, icon: DollarSign },
                  { name: 'DocuSign', description: 'E-signature service', connected: true, icon: FileText },
                  { name: 'Slack', description: 'Team notifications', connected: false, icon: Zap },
                ].map((integration, index) => {
                  const Icon = integration.icon;
                  return (
                    <div
                      key={index}
                      className="p-4 bg-[var(--legal-surface-elevated)] rounded-lg border border-[var(--legal-border)] flex items-center justify-between"
                    >
                      <div className="flex items-center gap-4">
                        <div className="p-3 bg-[var(--legal-primary)]/20 rounded-lg">
                          <Icon className="w-6 h-6 text-[var(--legal-primary)]" />
                        </div>

                        <div>
                          <h4 className="text-[var(--legal-text-primary)] font-medium">{integration.name}</h4>
                          <p className="text-[var(--legal-text-muted)] text-sm">{integration.description}</p>
                        </div>
                      </div>

                      {integration.connected ? (
                        <LegalButton variant="secondary" size="sm">
                          Disconnect
                        </LegalButton>
                      ) : (
                        <LegalButton variant="primary" size="sm">
                          Connect
                        </LegalButton>
                      )}
                    </div>
                  );
                })}

                <div className="pt-6">
                  <h3 className="text-lg font-semibold text-[var(--legal-text-primary)] mb-4">API Access</h3>
                  <div className="p-4 bg-[var(--legal-surface-elevated)] rounded-lg border border-[var(--legal-border)] flex items-center justify-between">
                    <div>
                      <h4 className="text-[var(--legal-text-primary)] font-medium">API Keys</h4>
                      <p className="text-[var(--legal-text-muted)] text-sm">Manage API keys for custom integrations</p>
                    </div>
                    <LegalButton variant="primary" size="sm" onClick={() => setShowApiKeysModal(true)}>
                      Manage API Keys
                    </LegalButton>
                  </div>
                </div>
              </div>
            </LegalCard>
          )}

          {/* Notifications */}
          {activeSection === 'notifications' && (
            <LegalCard padding="md">
              <h2 className="text-xl font-semibold text-[var(--legal-text-primary)] mb-6">Notification Preferences</h2>

              <div className="space-y-4">
                {[
                  { label: 'Deadline Reminders', description: 'Get notified about upcoming deadlines', enabled: true },
                  { label: 'New Matters', description: 'Notification when a new matter is created', enabled: true },
                  { label: 'Invoice Status', description: 'Updates on invoice payments', enabled: true },
                  { label: 'System Updates', description: 'Product updates and announcements', enabled: false },
                ].map((pref, index) => (
                  <div
                    key={index}
                    className="p-4 bg-[var(--legal-surface-elevated)] rounded-lg border border-[var(--legal-border)] flex items-center justify-between"
                  >
                    <div>
                      <h4 className="text-[var(--legal-text-primary)] font-medium">{pref.label}</h4>
                      <p className="text-[var(--legal-text-muted)] text-sm">{pref.description}</p>
                    </div>

                    <div className="legal-toggle">
                      <div className={cn('legal-toggle', pref.enabled && 'legal-toggle-active')}>
                        <div className="legal-toggle-indicator" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </LegalCard>
          )}

          {/* Security */}
          {activeSection === 'security' && (
            <LegalCard padding="md">
              <h2 className="text-xl font-semibold text-[var(--legal-text-primary)] mb-6">Security Settings</h2>

              <div className="space-y-4">
                <div>
                  <label className="legal-label">Two-Factor Authentication</label>
                  <div className="flex items-center justify-between p-4 bg-[var(--legal-surface-elevated)] rounded-lg border border-[var(--legal-border)]">
                    <div>
                      <p className="text-[var(--legal-text-primary)] font-medium">Enable 2FA</p>
                      <p className="text-[var(--legal-text-muted)] text-sm">Add an extra layer of security</p>
                    </div>
                    <LegalButton variant="primary" size="sm">
                      Enable
                    </LegalButton>
                  </div>
                </div>

                <div>
                  <label className="legal-label">Password</label>
                  <LegalButton variant="secondary" size="sm" onClick={() => setShowChangePasswordModal(true)}>
                    Change Password
                  </LegalButton>
                </div>

                <div>
                  <label className="legal-label">Session Timeout (Minutes)</label>
                  <LegalInput type="number" defaultValue="30" />
                </div>

                <div className="pt-4">
                  <LegalButton variant="primary">Save Security Settings</LegalButton>
                </div>
              </div>
            </LegalCard>
          )}
        </div>
      </div>

      {/* Modals */}
      <ChangePasswordModal isOpen={showChangePasswordModal} onClose={() => setShowChangePasswordModal(false)} />
      <ApiKeysModal isOpen={showApiKeysModal} onClose={() => setShowApiKeysModal(false)} />
    </div>
  );
};
