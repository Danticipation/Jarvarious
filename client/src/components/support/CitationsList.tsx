// ============================================================================
// Citations List - Display KB article references
// ============================================================================

import React from 'react';
import { ExternalLink, Book } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { Citation } from '@/types/support';

// ============================================================================
// Types
// ============================================================================

interface CitationsListProps {
  citations: Citation[];
  className?: string;
}

// ============================================================================
// Component
// ============================================================================

export const CitationsList: React.FC<CitationsListProps> = ({ citations, className }) => {
  if (!citations || citations.length === 0) return null;

  return (
    <div className={cn('space-y-2', className)}>
      <p className="text-xs font-medium text-[var(--legal-text-secondary)] mb-2">
        Sources
      </p>

      {citations.map((citation) => (
        <div
          key={citation.id}
          className={cn(
            'rounded-lg p-3 border border-[var(--legal-border)]',
            'bg-[var(--legal-bg-secondary)] hover:bg-[var(--legal-hover)]',
            'transition-colors cursor-pointer group'
          )}
          onClick={() => {
            if (citation.url) {
              window.open(citation.url, '_blank', 'noopener,noreferrer');
            }
          }}
        >
          <div className="flex items-start gap-2">
            <Book className="h-4 w-4 text-[var(--legal-primary)] mt-0.5 flex-shrink-0" />

            <div className="flex-1 min-w-0">
              {/* Title */}
              <div className="flex items-center gap-1 mb-1">
                <h4 className="text-sm font-medium text-[var(--legal-text-primary)] truncate">
                  {citation.title}
                </h4>
                {citation.url && (
                  <ExternalLink className="h-3 w-3 text-[var(--legal-text-secondary)] opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0" />
                )}
              </div>

              {/* Excerpt */}
              {citation.excerpt && (
                <p className="text-xs text-[var(--legal-text-secondary)] line-clamp-2">
                  {citation.excerpt}
                </p>
              )}

              {/* Relevance Score (optional) */}
              {citation.relevance && citation.relevance > 0 && (
                <div className="mt-2 flex items-center gap-1">
                  <div className="h-1.5 w-24 bg-[var(--legal-border)] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[var(--legal-primary)] rounded-full"
                      style={{ width: `${citation.relevance * 100}%` }}
                    />
                  </div>
                  <span className="text-xs text-[var(--legal-text-secondary)]">
                    {Math.round(citation.relevance * 100)}% relevant
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

// ============================================================================
// Export Default
// ============================================================================

export default CitationsList;
