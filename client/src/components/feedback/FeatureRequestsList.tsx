// ============================================================================
// Feature Requests List - Browse and vote on feature requests
// ============================================================================

import React, { useState } from 'react';
import { Search, Filter, ChevronDown } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuCheckboxItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Card } from '@/components/ui/card';
import { cn } from '@/lib/utils';
import { VoteButton } from './VoteButton';
import { StatusBadge } from './StatusBadge';
import type { FeatureRequest, FeatureRequestFilters } from '@/types/feedback';

// ============================================================================
// Types
// ============================================================================

interface FeatureRequestsListProps {
  requests: FeatureRequest[];
  onVote: (requestId: string) => Promise<void>;
  isLoading?: boolean;
  className?: string;
}

// ============================================================================
// Component
// ============================================================================

export const FeatureRequestsList: React.FC<FeatureRequestsListProps> = ({
  requests,
  onVote,
  isLoading = false,
  className,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<FeatureRequestFilters>({
    status: [],
    area: [],
    importance: [],
    sortBy: 'votes',
  });

  // Filter and sort requests
  const filteredRequests = requests
    .filter((request) => {
      // Search filter
      if (searchQuery) {
        const query = searchQuery.toLowerCase();
        const matchesSearch =
          request.title.toLowerCase().includes(query) ||
          request.description.toLowerCase().includes(query);
        if (!matchesSearch) return false;
      }

      // Status filter
      if (filters.status && filters.status.length > 0) {
        if (!filters.status.includes(request.status)) return false;
      }

      // Area filter
      if (filters.area && filters.area.length > 0) {
        if (!filters.area.includes(request.area)) return false;
      }

      // Importance filter
      if (filters.importance && filters.importance.length > 0) {
        if (!filters.importance.includes(request.importance)) return false;
      }

      return true;
    })
    .sort((a, b) => {
      switch (filters.sortBy) {
        case 'votes':
          return b.votes - a.votes;
        case 'recent':
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
        case 'status':
          return a.status.localeCompare(b.status);
        default:
          return 0;
      }
    });

  // Toggle filter
  const toggleFilter = <K extends keyof FeatureRequestFilters>(
    key: K,
    value: any
  ) => {
    setFilters((prev) => {
      const currentValues = (prev[key] as any[]) || [];
      const newValues = currentValues.includes(value)
        ? currentValues.filter((v) => v !== value)
        : [...currentValues, value];
      return { ...prev, [key]: newValues };
    });
  };

  return (
    <div className={cn('space-y-4', className)}>
      {/* Search and Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        {/* Search */}
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--legal-text-secondary)]" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search feature requests..."
            className={cn(
              'pl-10',
              'bg-[var(--legal-bg-secondary)] border-[var(--legal-border)]',
              'text-[var(--legal-text-primary)] placeholder:text-[var(--legal-text-secondary)]'
            )}
          />
        </div>

        {/* Filters */}
        <div className="flex gap-2">
          {/* Status Filter */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                className={cn(
                  'bg-[var(--legal-bg-secondary)] border-[var(--legal-border)]',
                  filters.status && filters.status.length > 0 && 'border-[var(--legal-primary)]'
                )}
              >
                <Filter className="h-4 w-4 mr-2" />
                Status
                {filters.status && filters.status.length > 0 && (
                  <span className="ml-2 text-xs bg-[var(--legal-primary)] text-white rounded-full px-2 py-0.5">
                    {filters.status.length}
                  </span>
                )}
                <ChevronDown className="h-4 w-4 ml-2" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuLabel>Filter by Status</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuCheckboxItem
                checked={filters.status?.includes('under-review')}
                onCheckedChange={() => toggleFilter('status', 'under-review')}
              >
                Under Review
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={filters.status?.includes('planned')}
                onCheckedChange={() => toggleFilter('status', 'planned')}
              >
                Planned
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={filters.status?.includes('in-progress')}
                onCheckedChange={() => toggleFilter('status', 'in-progress')}
              >
                In Progress
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={filters.status?.includes('shipped')}
                onCheckedChange={() => toggleFilter('status', 'shipped')}
              >
                Shipped
              </DropdownMenuCheckboxItem>
            </DropdownMenuContent>
          </DropdownMenu>

          {/* Sort */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="outline"
                className="bg-[var(--legal-bg-secondary)] border-[var(--legal-border)]"
              >
                Sort: {filters.sortBy === 'votes' ? 'Votes' : filters.sortBy === 'recent' ? 'Recent' : 'Status'}
                <ChevronDown className="h-4 w-4 ml-2" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuCheckboxItem
                checked={filters.sortBy === 'votes'}
                onCheckedChange={() => setFilters({ ...filters, sortBy: 'votes' })}
              >
                Most Votes
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={filters.sortBy === 'recent'}
                onCheckedChange={() => setFilters({ ...filters, sortBy: 'recent' })}
              >
                Most Recent
              </DropdownMenuCheckboxItem>
              <DropdownMenuCheckboxItem
                checked={filters.sortBy === 'status'}
                onCheckedChange={() => setFilters({ ...filters, sortBy: 'status' })}
              >
                Status
              </DropdownMenuCheckboxItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Results Count */}
      <p className="text-sm text-[var(--legal-text-secondary)]">
        {filteredRequests.length} {filteredRequests.length === 1 ? 'request' : 'requests'}
        {searchQuery && ` matching "${searchQuery}"`}
      </p>

      {/* Request Cards */}
      <div className="space-y-3">
        {filteredRequests.map((request) => (
          <Card
            key={request.id}
            className={cn(
              'p-4 border border-[var(--legal-border)] bg-[var(--legal-bg-primary)]',
              'hover:border-[var(--legal-primary)] transition-colors'
            )}
          >
            <div className="flex gap-4">
              {/* Vote Button */}
              <VoteButton
                requestId={request.id!}
                votes={request.votes}
                userVoted={request.userVoted || false}
                onVote={onVote}
              />

              {/* Content */}
              <div className="flex-1 min-w-0">
                {/* Header */}
                <div className="flex items-start justify-between gap-3 mb-2">
                  <h3 className="text-base font-semibold text-[var(--legal-text-primary)] line-clamp-2">
                    {request.title}
                  </h3>
                  <StatusBadge status={request.status} />
                </div>

                {/* Description */}
                <p className="text-sm text-[var(--legal-text-secondary)] line-clamp-3 mb-3">
                  {request.description}
                </p>

                {/* Meta */}
                <div className="flex flex-wrap items-center gap-3 text-xs text-[var(--legal-text-secondary)]">
                  <span className="capitalize">{request.area.replace(/-/g, ' ')}</span>
                  <span>•</span>
                  <span className="capitalize">{request.importance.replace(/-/g, ' ')}</span>
                  {request.userName && (
                    <>
                      <span>•</span>
                      <span>By {request.userName}</span>
                    </>
                  )}
                  <span>•</span>
                  <span>{new Date(request.createdAt).toLocaleDateString()}</span>
                </div>
              </div>
            </div>
          </Card>
        ))}

        {/* Empty State */}
        {!isLoading && filteredRequests.length === 0 && (
          <div className="text-center py-12">
            <p className="text-[var(--legal-text-secondary)] mb-2">No feature requests found</p>
            {(searchQuery || (filters.status && filters.status.length > 0)) && (
              <Button
                variant="link"
                onClick={() => {
                  setSearchQuery('');
                  setFilters({ status: [], area: [], importance: [], sortBy: 'votes' });
                }}
                className="text-[var(--legal-primary)]"
              >
                Clear filters
              </Button>
            )}
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="text-center py-12">
            <p className="text-[var(--legal-text-secondary)]">Loading feature requests...</p>
          </div>
        )}
      </div>
    </div>
  );
};

// ============================================================================
// Export Default
// ============================================================================

export default FeatureRequestsList;
