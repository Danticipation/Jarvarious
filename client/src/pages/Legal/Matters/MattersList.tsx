/**
 * LegalBot.ai - Matters List Page
 * Browse and filter legal matters
 */

import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Search, Filter } from 'lucide-react';
import { LegalButton } from '@/components/legal/ui/LegalButton';
import { LegalInput } from '@/components/legal/ui/LegalInput';
import { LegalSelect } from '@/components/legal/ui/LegalSelect';
import { LegalTable, type LegalTableColumn } from '@/components/legal/ui/LegalTable';
import { MatterStatusBadge } from '@/components/legal/domain/MatterStatusBadge';
import { LegalBadge } from '@/components/legal/ui/LegalBadge';
import { Matter, PracticeArea, MatterStatus } from '@/types/legal';
import { PracticeAreaConfig, formatDate, formatCurrency } from '@/lib/legalTheme';

// ============================================================================
// MOCK DATA
// ============================================================================

const mockMatters: Matter[] = [
  {
    matterId: 'm1',
    matterNumber: '2024-0001',
    clientId: 'c1',
    clientName: 'John Smith',
    title: 'Smith v. Jones - Personal Injury',
    description: 'Auto accident case',
    practiceArea: 'litigation',
    status: 'active',
    openDate: '2024-01-15',
    responsibleAttorney: 'Sarah Johnson',
    billingType: 'contingency',
    contingencyPercentage: 33,
    createdAt: '2024-01-15T10:00:00Z',
    updatedAt: '2024-12-15T14:30:00Z',
  },
  {
    matterId: 'm2',
    matterNumber: '2024-0002',
    clientId: 'c2',
    clientName: 'Acme Corp',
    title: 'Corporate Formation',
    description: 'LLC formation and operating agreement',
    practiceArea: 'corporate',
    status: 'active',
    openDate: '2024-02-01',
    responsibleAttorney: 'Michael Chen',
    billingType: 'flat-fee',
    flatFeeAmount: 5000,
    createdAt: '2024-02-01T09:00:00Z',
    updatedAt: '2024-12-10T11:20:00Z',
  },
  {
    matterId: 'm3',
    matterNumber: '2024-0003',
    clientId: 'c3',
    clientName: 'Emily Davis',
    title: 'Estate Planning - Davis Family Trust',
    description: 'Revocable living trust and pour-over will',
    practiceArea: 'estate-planning',
    status: 'pending',
    openDate: '2024-03-10',
    responsibleAttorney: 'Sarah Johnson',
    billingType: 'hourly',
    billingRate: 350,
    createdAt: '2024-03-10T13:00:00Z',
    updatedAt: '2024-12-18T16:45:00Z',
  },
];

// ============================================================================
// COMPONENT
// ============================================================================

export const MattersList: React.FC = () => {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<MatterStatus | 'all'>('all');
  const [practiceAreaFilter, setPracticeAreaFilter] = useState<PracticeArea | 'all'>('all');
  const [sortBy, setSortBy] = useState<string>('matterNumber');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');

  // Filter and sort matters
  const filteredMatters = mockMatters
    .filter((matter) => {
      const matchesSearch =
        searchQuery === '' ||
        matter.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        matter.matterNumber.includes(searchQuery) ||
        matter.clientName.toLowerCase().includes(searchQuery.toLowerCase());

      const matchesStatus = statusFilter === 'all' || matter.status === statusFilter;
      const matchesPracticeArea =
        practiceAreaFilter === 'all' || matter.practiceArea === practiceAreaFilter;

      return matchesSearch && matchesStatus && matchesPracticeArea;
    })
    .sort((a, b) => {
      const direction = sortDirection === 'asc' ? 1 : -1;
      if (sortBy === 'matterNumber') {
        return direction * a.matterNumber.localeCompare(b.matterNumber);
      }
      if (sortBy === 'clientName') {
        return direction * a.clientName.localeCompare(b.clientName);
      }
      if (sortBy === 'openDate') {
        return direction * (new Date(a.openDate).getTime() - new Date(b.openDate).getTime());
      }
      return 0;
    });

  // Table columns
  const columns: LegalTableColumn<Matter>[] = [
    {
      key: 'matterNumber',
      label: 'Matter #',
      sortable: true,
      width: '120px',
      render: (value) => <span className="font-mono text-legal-primary">{value}</span>,
    },
    {
      key: 'clientName',
      label: 'Client',
      sortable: true,
      render: (value) => <span className="font-medium">{value}</span>,
    },
    {
      key: 'title',
      label: 'Matter Title',
      render: (value) => <span className="text-legal-text-primary">{value}</span>,
    },
    {
      key: 'practiceArea',
      label: 'Practice Area',
      render: (value: PracticeArea) => {
        const config = PracticeAreaConfig[value];
        return (
          <LegalBadge variant="ghost" size="sm">
            <span>{config.icon}</span>
            <span>{config.label}</span>
          </LegalBadge>
        );
      },
    },
    {
      key: 'status',
      label: 'Status',
      render: (value: MatterStatus) => <MatterStatusBadge status={value} size="sm" />,
    },
    {
      key: 'responsibleAttorney',
      label: 'Attorney',
      render: (value) => <span className="text-sm">{value}</span>,
    },
    {
      key: 'openDate',
      label: 'Opened',
      sortable: true,
      width: '120px',
      render: (value) => <span className="text-sm text-legal-text-muted">{formatDate(value)}</span>,
    },
  ];

  const handleRowClick = (matter: Matter) => {
    navigate(`/legal/matters/${matter.matterId}`);
  };

  const handleSort = (key: string, direction: 'asc' | 'desc') => {
    setSortBy(key);
    setSortDirection(direction);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold text-legal-text-primary">
            Matters
          </h1>
          <p className="text-legal-text-secondary mt-1">
            {filteredMatters.length} {filteredMatters.length === 1 ? 'matter' : 'matters'}
          </p>
        </div>

        <LegalButton variant="primary" leftIcon={<Plus className="w-4 h-4" />}>
          New Matter
        </LegalButton>
      </div>

      {/* Filters */}
      <div className="legal-card p-6">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-2">
            <LegalInput
              placeholder="Search matters, clients..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              leftIcon={<Search className="w-4 h-4" />}
            />
          </div>

          <LegalSelect
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as MatterStatus | 'all')}
            options={[
              { value: 'all', label: 'All Statuses' },
              { value: 'active', label: 'Active' },
              { value: 'pending', label: 'Pending' },
              { value: 'closed', label: 'Closed' },
              { value: 'archived', label: 'Archived' },
            ]}
          />

          <LegalSelect
            value={practiceAreaFilter}
            onChange={(e) => setPracticeAreaFilter(e.target.value as PracticeArea | 'all')}
            options={[
              { value: 'all', label: 'All Practice Areas' },
              { value: 'litigation', label: 'Litigation' },
              { value: 'corporate', label: 'Corporate' },
              { value: 'real-estate', label: 'Real Estate' },
              { value: 'family-law', label: 'Family Law' },
              { value: 'criminal', label: 'Criminal' },
              { value: 'estate-planning', label: 'Estate Planning' },
            ]}
          />
        </div>
      </div>

      {/* Table */}
      <LegalTable
        columns={columns}
        data={filteredMatters}
        sortBy={sortBy}
        sortDirection={sortDirection}
        onSort={handleSort}
        onRowClick={handleRowClick}
        emptyMessage="No matters found. Create your first matter to get started."
      />
    </div>
  );
};
