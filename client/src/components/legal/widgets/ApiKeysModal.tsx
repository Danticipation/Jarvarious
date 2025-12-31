/**
 * LegalFlow - API Keys Management Modal
 * Create and manage API keys for integrations
 */

import React, { useState } from 'react';
import { Key, Copy, Trash2, Plus, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { LegalModal } from '../ui/LegalModal';
import { LegalButton } from '../ui/LegalButton';
import { LegalInput } from '../ui/LegalInput';
import { LegalBadge } from '../ui/LegalBadge';
import { useToastActions } from '../ui/LegalToast';
import { formatDate } from '@/lib/legalTheme';

// ============================================================================
// TYPES
// ============================================================================

export interface ApiKeysModalProps {
  isOpen: boolean;
  onClose: () => void;
}

interface ApiKey {
  id: string;
  name: string;
  key: string;
  created: string;
  lastUsed: string | null;
  status: 'active' | 'revoked';
}

// ============================================================================
// COMPONENT
// ============================================================================

export const ApiKeysModal: React.FC<ApiKeysModalProps> = ({ isOpen, onClose }) => {
  const toast = useToastActions();

  const [apiKeys, setApiKeys] = useState<ApiKey[]>([
    {
      id: '1',
      name: 'Production API',
      key: 'lf_prod_a1b2c3d4e5f6g7h8i9j0',
      created: '2025-01-15',
      lastUsed: '2025-01-29',
      status: 'active',
    },
    {
      id: '2',
      name: 'Development API',
      key: 'lf_dev_x1y2z3a4b5c6d7e8f9g0',
      created: '2025-01-20',
      lastUsed: null,
      status: 'active',
    },
  ]);

  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newKeyName, setNewKeyName] = useState('');
  const [visibleKeys, setVisibleKeys] = useState<Set<string>>(new Set());

  const generateApiKey = () => {
    const prefix = 'lf_';
    const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
    let key = prefix;
    for (let i = 0; i < 24; i++) {
      key += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return key;
  };

  const handleCreateKey = () => {
    if (!newKeyName.trim()) {
      toast.showError('Name Required', 'Please enter a name for your API key');
      return;
    }

    const newKey: ApiKey = {
      id: Date.now().toString(),
      name: newKeyName,
      key: generateApiKey(),
      created: new Date().toISOString().split('T')[0],
      lastUsed: null,
      status: 'active',
    };

    setApiKeys(prev => [newKey, ...prev]);
    setNewKeyName('');
    setShowCreateForm(false);
    setVisibleKeys(prev => new Set(prev).add(newKey.id)); // Show new key immediately

    toast.showSuccess('API Key Created', 'Your new API key has been generated. Copy it now - you won\'t be able to see it again!');
  };

  const handleCopyKey = (key: string) => {
    navigator.clipboard.writeText(key);
    toast.showSuccess('Copied', 'API key copied to clipboard');
  };

  const handleRevokeKey = (id: string) => {
    setApiKeys(prev => prev.map(k => (k.id === id ? { ...k, status: 'revoked' as const } : k)));
    toast.showSuccess('Key Revoked', 'The API key has been revoked and can no longer be used');
  };

  const toggleKeyVisibility = (id: string) => {
    setVisibleKeys(prev => {
      const newSet = new Set(prev);
      if (newSet.has(id)) {
        newSet.delete(id);
      } else {
        newSet.add(id);
      }
      return newSet;
    });
  };

  const maskKey = (key: string) => {
    if (key.length < 10) return key;
    return key.substring(0, 7) + '••••••••••••••••' + key.substring(key.length - 4);
  };

  return (
    <LegalModal isOpen={isOpen} onClose={onClose} title="API Keys" size="md">
      <div className="space-y-6">
        {/* Warning Banner */}
        <div className="p-4 bg-[var(--legal-warning)]/10 border border-[var(--legal-warning)]/30 rounded-lg">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-[var(--legal-warning)] mt-0.5 flex-shrink-0" />
            <div>
              <p className="text-sm font-medium text-[var(--legal-text-primary)]">
                Keep Your API Keys Secure
              </p>
              <p className="text-sm text-[var(--legal-text-muted)] mt-1">
                API keys provide access to your account data. Never share them publicly or commit
                them to source control. Treat them like passwords.
              </p>
            </div>
          </div>
        </div>

        {/* Create Form */}
        {showCreateForm ? (
          <div className="p-4 bg-[var(--legal-surface-elevated)] rounded-lg border border-[var(--legal-border)]">
            <h3 className="text-sm font-semibold text-[var(--legal-text-primary)] mb-3">
              Create New API Key
            </h3>
            <div className="space-y-3">
              <div>
                <label className="legal-label">Key Name</label>
                <LegalInput
                  value={newKeyName}
                  onChange={e => setNewKeyName(e.target.value)}
                  placeholder="e.g., Production API, Mobile App, Webhooks"
                  leftIcon={<Key className="w-4 h-4" />}
                  autoFocus
                />
              </div>
              <div className="flex gap-2">
                <LegalButton variant="primary" size="sm" onClick={handleCreateKey}>
                  Generate Key
                </LegalButton>
                <LegalButton
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setShowCreateForm(false);
                    setNewKeyName('');
                  }}
                >
                  Cancel
                </LegalButton>
              </div>
            </div>
          </div>
        ) : (
          <div>
            <LegalButton
              variant="primary"
              leftIcon={<Plus className="w-4 h-4" />}
              onClick={() => setShowCreateForm(true)}
            >
              Create API Key
            </LegalButton>
          </div>
        )}

        {/* API Keys List */}
        <div className="space-y-3">
          {apiKeys.length === 0 ? (
            <div className="text-center py-8 text-[var(--legal-text-muted)]">
              <Key className="w-12 h-12 mx-auto mb-3 opacity-30" />
              <p className="text-sm">No API keys yet. Create one to get started.</p>
            </div>
          ) : (
            apiKeys.map(key => (
              <div
                key={key.id}
                className="p-4 bg-[var(--legal-surface-elevated)] rounded-lg border border-[var(--legal-border)]"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <h4 className="font-medium text-[var(--legal-text-primary)]">{key.name}</h4>
                      <LegalBadge variant={key.status === 'active' ? 'success' : 'default'} size="sm">
                        {key.status}
                      </LegalBadge>
                    </div>
                    <p className="text-xs text-[var(--legal-text-muted)] mt-1">
                      Created {formatDate(key.created)}
                      {key.lastUsed && ` • Last used ${formatDate(key.lastUsed)}`}
                    </p>
                  </div>

                  {key.status === 'active' && (
                    <LegalButton
                      variant="ghost"
                      size="sm"
                      onClick={() => handleRevokeKey(key.id)}
                      leftIcon={<Trash2 className="w-4 h-4" />}
                      className="text-[var(--legal-danger)] hover:text-[var(--legal-danger)] hover:bg-[var(--legal-danger)]/10"
                    >
                      Revoke
                    </LegalButton>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <div className="flex-1 font-mono text-sm bg-[var(--legal-bg-primary)] px-3 py-2 rounded border border-[var(--legal-border)] text-[var(--legal-text-primary)]">
                    {visibleKeys.has(key.id) ? key.key : maskKey(key.key)}
                  </div>

                  <LegalButton
                    variant="ghost"
                    size="sm"
                    onClick={() => toggleKeyVisibility(key.id)}
                    leftIcon={
                      visibleKeys.has(key.id) ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )
                    }
                  />

                  <LegalButton
                    variant="ghost"
                    size="sm"
                    onClick={() => handleCopyKey(key.key)}
                    leftIcon={<Copy className="w-4 h-4" />}
                    disabled={key.status === 'revoked'}
                  />
                </div>
              </div>
            ))
          )}
        </div>

        {/* Documentation Link */}
        <div className="p-4 bg-[var(--legal-surface-elevated)] rounded-lg border border-[var(--legal-border)]">
          <p className="text-sm text-[var(--legal-text-secondary)]">
            <strong className="text-[var(--legal-text-primary)]">Need help?</strong> Check out our{' '}
            <a
              href="#"
              className="text-[var(--legal-primary)] hover:underline"
              onClick={e => {
                e.preventDefault();
                toast.showInfo('Documentation', 'API documentation coming soon!');
              }}
            >
              API documentation
            </a>{' '}
            for usage examples and best practices.
          </p>
        </div>

        {/* Close Button */}
        <div className="flex justify-end pt-4">
          <LegalButton variant="secondary" onClick={onClose}>
            Close
          </LegalButton>
        </div>
      </div>
    </LegalModal>
  );
};
