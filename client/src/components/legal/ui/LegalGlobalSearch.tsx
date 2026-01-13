/**
 * LegalFlo - Global Search Component
 * Enhanced search with auto-suggest across all entity types
 */

import React, { useState, useEffect, useRef, useCallback, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, X, FileText, Users, Briefcase, Calendar, File, TrendingUp, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

// ============================================================================
// TYPES
// ============================================================================

export type SearchEntityType = 'matter' | 'client' | 'document' | 'event' | 'invoice' | 'time-entry';

export interface SearchResult {
  id: string;
  type: SearchEntityType;
  title: string;
  subtitle?: string;
  metadata?: string;
  href: string;
}

export interface SearchResultGroup {
  type: SearchEntityType;
  label: string;
  icon: React.ReactNode;
  results: SearchResult[];
}

export interface LegalGlobalSearchProps {
  /**
   * Placeholder text
   */
  placeholder?: string;

  /**
   * Custom search function
   * If not provided, uses demo data
   */
  onSearch?: (query: string) => Promise<SearchResult[]>;

  /**
   * Debounce delay in ms
   * @default 300
   */
  debounceMs?: number;

  /**
   * Minimum query length before searching
   * @default 2
   */
  minQueryLength?: number;

  /**
   * Maximum results to show
   * @default 10
   */
  maxResults?: number;

  /**
   * Custom className
   */
  className?: string;

  /**
   * Show recent searches
   * @default true
   */
  showRecent?: boolean;
}

// ============================================================================
// ENTITY TYPE CONFIG
// ============================================================================

const ENTITY_CONFIG: Record<SearchEntityType, { label: string; icon: React.ReactNode }> = {
  matter: { label: 'Matters', icon: <Briefcase className="w-4 h-4" /> },
  client: { label: 'Clients', icon: <Users className="w-4 h-4" /> },
  document: { label: 'Documents', icon: <FileText className="w-4 h-4" /> },
  event: { label: 'Events', icon: <Calendar className="w-4 h-4" /> },
  invoice: { label: 'Invoices', icon: <File className="w-4 h-4" /> },
  'time-entry': { label: 'Time Entries', icon: <TrendingUp className="w-4 h-4" /> },
};

// ============================================================================
// DEMO SEARCH DATA
// ============================================================================

const DEMO_RESULTS: SearchResult[] = [
  {
    id: '1',
    type: 'matter',
    title: 'Smith v. Johnson Corporation',
    subtitle: 'Civil Litigation',
    metadata: 'Active • Updated 2 hours ago',
    href: '/legal/matters/1',
  },
  {
    id: '2',
    type: 'client',
    title: 'Acme Industries LLC',
    subtitle: 'Corporate Client',
    metadata: '12 active matters',
    href: '/legal/clients/2',
  },
  {
    id: '3',
    type: 'document',
    title: 'Motion for Summary Judgment',
    subtitle: 'Smith v. Johnson',
    metadata: 'Uploaded yesterday',
    href: '/legal/documents?id=3',
  },
  {
    id: '4',
    type: 'matter',
    title: 'Johnson Estate Planning',
    subtitle: 'Estate Planning',
    metadata: 'Active • Updated 1 day ago',
    href: '/legal/matters/4',
  },
  {
    id: '5',
    type: 'client',
    title: 'John Smith',
    subtitle: 'Individual Client',
    metadata: '3 active matters',
    href: '/legal/clients/5',
  },
];

// ============================================================================
// COMPONENT
// ============================================================================

export const LegalGlobalSearch: React.FC<LegalGlobalSearchProps> = ({
  placeholder = 'Search matters, clients, documents...',
  onSearch,
  debounceMs = 300,
  minQueryLength = 2,
  maxResults = 10,
  className,
  showRecent = true,
}) => {
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [recentSearches, setRecentSearches] = useState<SearchResult[]>([]);

  const inputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const debounceTimerRef = useRef<NodeJS.Timeout>();

  // ============================================================================
  // SEARCH LOGIC
  // ============================================================================

  const performSearch = useCallback(async (searchQuery: string) => {
    if (searchQuery.length < minQueryLength) {
      setResults([]);
      setLoading(false);
      return;
    }

    setLoading(true);

    try {
      let searchResults: SearchResult[];

      if (onSearch) {
        searchResults = await onSearch(searchQuery);
      } else {
        // Demo search - filter demo data
        searchResults = DEMO_RESULTS.filter((result) =>
          result.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
          result.subtitle?.toLowerCase().includes(searchQuery.toLowerCase())
        );

        // Simulate API delay
        await new Promise((resolve) => setTimeout(resolve, 300));
      }

      setResults(searchResults.slice(0, maxResults));
    } catch (error) {
      console.error('Search error:', error);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [onSearch, minQueryLength, maxResults]);

  // ============================================================================
  // DEBOUNCED SEARCH
  // ============================================================================

  useEffect(() => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    if (query.length === 0) {
      setResults([]);
      setLoading(false);
      return;
    }

    if (query.length >= minQueryLength) {
      setLoading(true);
      debounceTimerRef.current = setTimeout(() => {
        performSearch(query);
      }, debounceMs);
    }

    return () => {
      if (debounceTimerRef.current) {
        clearTimeout(debounceTimerRef.current);
      }
    };
  }, [query, performSearch, debounceMs, minQueryLength]);

  // ============================================================================
  // GROUPED RESULTS
  // ============================================================================

  const groupedResults = useMemo<SearchResultGroup[]>(() => {
    const groups: Record<SearchEntityType, SearchResult[]> = {
      matter: [],
      client: [],
      document: [],
      event: [],
      invoice: [],
      'time-entry': [],
    };

    results.forEach((result) => {
      groups[result.type].push(result);
    });

    return Object.entries(groups)
      .filter(([_, items]) => items.length > 0)
      .map(([type, items]) => ({
        type: type as SearchEntityType,
        label: ENTITY_CONFIG[type as SearchEntityType].label,
        icon: ENTITY_CONFIG[type as SearchEntityType].icon,
        results: items,
      }));
  }, [results]);

  // ============================================================================
  // KEYBOARD NAVIGATION
  // ============================================================================

  const flatResults = useMemo(() => results, [results]);

  const handleKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (!isOpen) return;

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setSelectedIndex((prev) =>
          prev < flatResults.length - 1 ? prev + 1 : prev
        );
        break;

      case 'ArrowUp':
        e.preventDefault();
        setSelectedIndex((prev) => (prev > 0 ? prev - 1 : -1));
        break;

      case 'Enter':
        e.preventDefault();
        if (selectedIndex >= 0 && flatResults[selectedIndex]) {
          handleResultClick(flatResults[selectedIndex]);
        }
        break;

      case 'Escape':
        e.preventDefault();
        setIsOpen(false);
        inputRef.current?.blur();
        break;
    }
  }, [isOpen, selectedIndex, flatResults]);

  // ============================================================================
  // RESULT SELECTION
  // ============================================================================

  const handleResultClick = useCallback((result: SearchResult) => {
    // Add to recent searches
    setRecentSearches((prev) => {
      const filtered = prev.filter((r) => r.id !== result.id);
      return [result, ...filtered].slice(0, 5);
    });

    // Navigate
    navigate(result.href);

    // Close dropdown
    setIsOpen(false);
    setQuery('');
    inputRef.current?.blur();
  }, [navigate]);

  // ============================================================================
  // CLICK OUTSIDE
  // ============================================================================

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node) &&
        inputRef.current &&
        !inputRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // ============================================================================
  // RENDER
  // ============================================================================

  const showDropdown = isOpen && (results.length > 0 || loading || (query.length === 0 && showRecent && recentSearches.length > 0));

  return (
    <div className={cn('relative', className)}>
      {/* Search Input */}
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--lf-text-muted)] pointer-events-none" />

        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setIsOpen(true);
            setSelectedIndex(-1);
          }}
          onFocus={() => setIsOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className={cn(
            'w-full pl-10 pr-10 py-2.5 rounded-lg',
            'bg-[var(--lf-surface-input)] border border-[var(--lf-border)]',
            'text-[var(--lf-text-primary)] placeholder:text-[var(--lf-text-muted)]',
            'focus:outline-none focus:ring-2 focus:ring-[var(--lf-accent)] focus:border-[var(--lf-accent)]',
            'transition-all duration-200'
          )}
        />

        {/* Loading or Clear Icon */}
        {loading ? (
          <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-[var(--lf-text-muted)] animate-spin" />
        ) : query.length > 0 ? (
          <button
            data-testid="search-clear-button"
            aria-label="Clear search"
            onClick={() => {
              setQuery('');
              setResults([]);
              inputRef.current?.focus();
            }}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--lf-text-muted)] hover:text-[var(--lf-text-primary)] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        ) : null}
      </div>

      {/* Dropdown */}
      {showDropdown && (
        <div
          ref={dropdownRef}
          className={cn(
            'absolute top-full left-0 right-0 mt-2 z-50',
            'bg-[var(--lf-bg-surface)] border border-[var(--lf-border)] rounded-lg shadow-[var(--lf-shadow-lg)]',
            'max-h-[400px] overflow-y-auto'
          )}
        >
          {/* Recent Searches */}
          {query.length === 0 && showRecent && recentSearches.length > 0 && (
            <div className="p-2">
              <div className="px-3 py-2 text-xs font-semibold text-[var(--lf-text-muted)] uppercase tracking-wider">
                Recent Searches
              </div>
              {recentSearches.map((result, index) => (
                <SearchResultItem
                  key={result.id}
                  result={result}
                  isSelected={selectedIndex === index}
                  onClick={() => handleResultClick(result)}
                />
              ))}
            </div>
          )}

          {/* Search Results */}
          {query.length > 0 && groupedResults.length > 0 && (
            <div className="p-2">
              {groupedResults.map((group) => (
                <div key={group.type} className="mb-4 last:mb-0">
                  <div className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-[var(--lf-text-muted)] uppercase tracking-wider">
                    {group.icon}
                    <span>{group.label}</span>
                  </div>
                  {group.results.map((result, index) => {
                    const globalIndex = flatResults.indexOf(result);
                    return (
                      <SearchResultItem
                        key={result.id}
                        result={result}
                        isSelected={selectedIndex === globalIndex}
                        onClick={() => handleResultClick(result)}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          )}

          {/* No Results */}
          {query.length >= minQueryLength && !loading && results.length === 0 && (
            <div className="p-8 text-center text-[var(--lf-text-muted)]">
              <Search className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p>No results found for "{query}"</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

// ============================================================================
// SEARCH RESULT ITEM COMPONENT
// ============================================================================

interface SearchResultItemProps {
  result: SearchResult;
  isSelected: boolean;
  onClick: () => void;
}

const SearchResultItem: React.FC<SearchResultItemProps> = ({ result, isSelected, onClick }) => {
  const config = ENTITY_CONFIG[result.type];

  return (
    <button
      onClick={onClick}
      className={cn(
        'w-full flex items-start gap-3 px-3 py-2.5 rounded-md text-left transition-colors',
        isSelected
          ? 'bg-[var(--lf-primary)]/10 border border-[var(--lf-primary)]/20'
          : 'hover:bg-[var(--lf-bg-hover)]'
      )}
    >
      {/* Icon */}
      <div className={cn(
        'mt-0.5 flex-shrink-0',
        isSelected ? 'text-[var(--lf-primary)]' : 'text-[var(--lf-text-muted)]'
      )}>
        {config.icon}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="font-medium text-[var(--lf-text-primary)] truncate">
          {result.title}
        </div>
        {result.subtitle && (
          <div className="text-sm text-[var(--lf-text-secondary)] truncate">
            {result.subtitle}
          </div>
        )}
        {result.metadata && (
          <div className="text-xs text-[var(--lf-text-muted)] truncate mt-0.5">
            {result.metadata}
          </div>
        )}
      </div>
    </button>
  );
};

LegalGlobalSearch.displayName = 'LegalGlobalSearch';
