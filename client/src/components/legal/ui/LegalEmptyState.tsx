/**
 * LegalBot.ai - Empty State Component
 * Placeholder for empty data states
 */

import React from 'react';
import { cn } from '@/lib/utils';

// ============================================================================
// TYPES
// ============================================================================

export interface LegalEmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: React.ReactNode;
  className?: string;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const LegalEmptyState: React.FC<LegalEmptyStateProps> = ({
  icon,
  title,
  description,
  action,
  className,
}) => {
  return (
    <div
      className={cn(
        'legal-empty-state flex flex-col items-center justify-center p-12 text-center',
        className
      )}
    >
      {icon && (
        <div className="legal-empty-state-icon mb-6 opacity-50 text-legal-text-muted">
          {icon}
        </div>
      )}

      <h3 className="legal-empty-state-title text-xl font-semibold text-legal-text-primary mb-2">
        {title}
      </h3>

      {description && (
        <p className="legal-empty-state-description text-sm text-legal-text-secondary mb-6 max-w-md">
          {description}
        </p>
      )}

      {action && <div>{action}</div>}
    </div>
  );
};

LegalEmptyState.displayName = 'LegalEmptyState';
