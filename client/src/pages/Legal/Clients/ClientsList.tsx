/**
 * LegalBot.ai - Clients List Page
 * Browse and manage clients
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Users } from 'lucide-react';
import { LegalButton } from '@/components/legal/ui/LegalButton';
import { LegalInput } from '@/components/legal/ui/LegalInput';
import { LegalSelect } from '@/components/legal/ui/LegalSelect';
import { LegalTable, type LegalTableColumn } from '@/components/legal/ui/LegalTable';
import { LegalBadge } from '@/components/legal/ui/LegalBadge';
import { Client, ClientType } from '@/types/legal';
import { formatDate, formatCurrency } from '@/lib/legalTheme';

// Mock data
const mockClients: Client[] = [
  {
    clientId: 'c1',
    firstName: 'John',
    lastName: 'Smith',
    clientType: 'individual',
    email: 'john.smith@email.com',
    phone: '(555) 123-4567',
    createdAt: '2024-01-10T00:00:00Z',
    updatedAt: '2024-12-15T00:00:00Z',
    portalAccess: true,
    trustBalance: 5000,
    activeMattersCount: 2,
    lastContact: '2024-12-15T00:00:00Z',
    conflictStatus: 'clear',
  },
  {
    clientId: 'c2',
    firstName: '',
    businessName: 'Acme Corporation',
    clientType: 'business',
    email: 'legal@acmecorp.com',
    phone: '(555) 987-6543',
    createdAt: '2024-02-01T00:00:00Z',
    updatedAt: '2024-12-10T00:00:00Z',
    portalAccess: true,
    trustBalance: 0,
    activeMattersCount: 1,
    lastContact: '2024-12-10T00:00:00Z',
    conflictStatus: 'clear',
  },
];

export const ClientsList: React.FC = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState<ClientType | 'all'>('all');

  const filteredClients = mockClients.filter((client) => {
    const matchesSearch =
      searchQuery === '' ||
      (client.lastName?.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (client.businessName?.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (client.email?.toLowerCase().includes(searchQuery.toLowerCase()));

    const matchesType = typeFilter === 'all' || client.clientType === typeFilter;

    return matchesSearch && matchesType;
  });

  const columns: LegalTableColumn<Client>[] = [
    {
      key: 'name',
      label: 'Client Name',
      render: (_, client) => (
        <div>
          <p className="font-medium text-legal-text-primary">
            {client.clientType === 'individual'
              ? `${client.firstName} ${client.lastName || ''}`
              : client.businessName}
          </p>
          <p className="text-xs text-legal-text-muted mt-0.5">{client.email}</p>
        </div>
      ),
    },
    {
      key: 'clientType',
      label: 'Type',
      render: (value: ClientType) => (
        <LegalBadge variant={value === 'individual' ? 'default' : 'premium'} size="sm">
          {value === 'individual' ? 'Individual' : 'Business'}
        </LegalBadge>
      ),
    },
    {
      key: 'activeMattersCount',
      label: 'Active Matters',
      align: 'center',
      render: (value) => (
        <span className="text-sm font-semibold text-legal-primary">{value}</span>
      ),
    },
    {
      key: 'trustBalance',
      label: 'Trust Balance',
      align: 'right',
      render: (value) => (
        <span className={`text-sm font-mono ${value > 0 ? 'text-legal-gold' : 'text-legal-text-muted'}`}>
          {formatCurrency(value)}
        </span>
      ),
    },
    {
      key: 'lastContact',
      label: 'Last Contact',
      render: (value) => (
        <span className="text-sm text-legal-text-muted">
          {value ? formatDate(value) : 'Never'}
        </span>
      ),
    },
    {
      key: 'portalAccess',
      label: 'Portal Access',
      align: 'center',
      render: (value) => (
        <LegalBadge variant={value ? 'success' : 'ghost'} size="sm">
          {value ? 'Enabled' : 'Disabled'}
        </LegalBadge>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold text-legal-text-primary">
            Clients
          </h1>
          <p className="text-legal-text-secondary mt-1">
            {filteredClients.length} {filteredClients.length === 1 ? 'client' : 'clients'}
          </p>
        </div>

        <LegalButton variant="primary" leftIcon={<Plus className="w-4 h-4" />}>
          New Client
        </LegalButton>
      </div>

      <div className="legal-card p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="md:col-span-2">
            <LegalInput
              placeholder="Search clients..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              leftIcon={<Search className="w-4 h-4" />}
            />
          </div>

          <LegalSelect
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as ClientType | 'all')}
            options={[
              { value: 'all', label: 'All Types' },
              { value: 'individual', label: 'Individual' },
              { value: 'business', label: 'Business' },
            ]}
          />
        </div>
      </div>

      <LegalTable
        columns={columns}
        data={filteredClients}
        onRowClick={(client) => navigate(`/legal/clients/${client.clientId}`)}
        emptyMessage="No clients found. Add your first client to get started."
      />
    </div>
  );
};
