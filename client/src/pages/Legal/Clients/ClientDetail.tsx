/**
 * LegalBot.ai - Client Detail Page
 * Detailed view of a single client
 */

import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Mail, Phone, MapPin } from 'lucide-react';
import { LegalButton } from '@/components/legal/ui/LegalButton';
import { LegalCard, LegalCardHeader, LegalCardTitle, LegalCardContent } from '@/components/legal/ui/LegalCard';
import { LegalTabs, LegalTabPanel } from '@/components/legal/ui/LegalTabs';
import { LegalBadge } from '@/components/legal/ui/LegalBadge';
import { LegalEmptyState } from '@/components/legal/ui/LegalEmptyState';
import { formatCurrency, formatDate } from '@/lib/legalTheme';

const mockClient = {
  clientId: 'c1',
  firstName: 'John',
  lastName: 'Smith',
  clientType: 'individual',
  email: 'john.smith@email.com',
  phone: '(555) 123-4567',
  address: {
    street1: '123 Main Street',
    street2: 'Apt 4B',
    city: 'Los Angeles',
    state: 'CA',
    zip: '90001',
  },
  portalAccess: true,
  trustBalance: 5000,
  activeMattersCount: 2,
  lastContact: '2024-12-15T00:00:00Z',
  conflictStatus: 'clear' as const,
  createdAt: '2024-01-10T00:00:00Z',
};

export const ClientDetail: React.FC = () => {
  const { clientId } = useParams();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState('overview');

  const tabs = [
    { id: 'overview', label: 'Overview' },
    { id: 'matters', label: 'Matters', badge: mockClient.activeMattersCount },
    { id: 'documents', label: 'Documents' },
    { id: 'communications', label: 'Communications' },
    { id: 'billing', label: 'Billing History' },
  ];

  return (
    <div className="space-y-6">
      <div>
        <button
          onClick={() => navigate('/legal/clients')}
          className="flex items-center gap-2 text-sm text-legal-text-secondary hover:text-legal-primary transition-colors mb-4"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Clients
        </button>
      </div>

      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold text-legal-text-primary">
            {mockClient.firstName} {mockClient.lastName}
          </h1>
          <div className="flex items-center gap-3 mt-2">
            <LegalBadge variant="default" size="sm">
              Individual Client
            </LegalBadge>
            <LegalBadge variant={mockClient.portalAccess ? 'success' : 'ghost'} size="sm">
              Portal {mockClient.portalAccess ? 'Enabled' : 'Disabled'}
            </LegalBadge>
          </div>
        </div>

        <div className="flex gap-3">
          <LegalButton variant="ghost">Edit Client</LegalButton>
          <LegalButton variant="primary">New Matter</LegalButton>
        </div>
      </div>

      <LegalTabs tabs={tabs} activeTab={activeTab} onTabChange={setActiveTab}>
        <LegalTabPanel tabId="overview" activeTab={activeTab}>
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 space-y-6">
              <LegalCard>
                <LegalCardHeader>
                  <LegalCardTitle>Contact Information</LegalCardTitle>
                </LegalCardHeader>
                <LegalCardContent>
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <Mail className="w-5 h-5 text-legal-primary" />
                      <div>
                        <p className="text-xs text-legal-text-muted uppercase">Email</p>
                        <p className="text-sm text-legal-text-primary">{mockClient.email}</p>
                      </div>
                    </div>

                    <div className="flex items-center gap-3">
                      <Phone className="w-5 h-5 text-legal-primary" />
                      <div>
                        <p className="text-xs text-legal-text-muted uppercase">Phone</p>
                        <p className="text-sm text-legal-text-primary">{mockClient.phone}</p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3">
                      <MapPin className="w-5 h-5 text-legal-primary mt-1" />
                      <div>
                        <p className="text-xs text-legal-text-muted uppercase">Address</p>
                        <p className="text-sm text-legal-text-primary">
                          {mockClient.address.street1}
                          {mockClient.address.street2 && `, ${mockClient.address.street2}`}
                          <br />
                          {mockClient.address.city}, {mockClient.address.state} {mockClient.address.zip}
                        </p>
                      </div>
                    </div>
                  </div>
                </LegalCardContent>
              </LegalCard>
            </div>

            <div className="space-y-6">
              <LegalCard variant="premium">
                <LegalCardHeader>
                  <LegalCardTitle>Trust Balance</LegalCardTitle>
                </LegalCardHeader>
                <LegalCardContent>
                  <p className="text-3xl font-bold text-legal-gold">
                    {formatCurrency(mockClient.trustBalance)}
                  </p>
                  <p className="text-xs text-legal-text-muted mt-2">
                    Last updated {formatDate(mockClient.lastContact || '')}
                  </p>
                </LegalCardContent>
              </LegalCard>

              <LegalCard>
                <LegalCardHeader>
                  <LegalCardTitle>Quick Stats</LegalCardTitle>
                </LegalCardHeader>
                <LegalCardContent>
                  <div className="space-y-3">
                    <div>
                      <p className="text-xs text-legal-text-muted uppercase">Active Matters</p>
                      <p className="text-2xl font-bold text-legal-primary">{mockClient.activeMattersCount}</p>
                    </div>
                    <div>
                      <p className="text-xs text-legal-text-muted uppercase">Client Since</p>
                      <p className="text-sm text-legal-text-primary">{formatDate(mockClient.createdAt)}</p>
                    </div>
                  </div>
                </LegalCardContent>
              </LegalCard>
            </div>
          </div>
        </LegalTabPanel>

        <LegalTabPanel tabId="matters" activeTab={activeTab}>
          <LegalCard>
            <LegalCardContent>
              <p className="text-legal-text-secondary text-center py-8">
                Related matters will appear here...
              </p>
            </LegalCardContent>
          </LegalCard>
        </LegalTabPanel>

        <LegalTabPanel tabId="documents" activeTab={activeTab}>
          <LegalEmptyState
            title="No Documents"
            description="Documents related to this client will appear here."
          />
        </LegalTabPanel>

        <LegalTabPanel tabId="communications" activeTab={activeTab}>
          <LegalCard>
            <LegalCardContent>
              <p className="text-legal-text-secondary text-center py-8">
                Communication history coming soon...
              </p>
            </LegalCardContent>
          </LegalCard>
        </LegalTabPanel>

        <LegalTabPanel tabId="billing" activeTab={activeTab}>
          <LegalCard>
            <LegalCardContent>
              <p className="text-legal-text-secondary text-center py-8">
                Billing history coming soon...
              </p>
            </LegalCardContent>
          </LegalCard>
        </LegalTabPanel>
      </LegalTabs>
    </div>
  );
};
