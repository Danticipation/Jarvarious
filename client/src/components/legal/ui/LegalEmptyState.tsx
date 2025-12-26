/**
 * LegalFlo - Empty State Component
 * Premium empty state for displaying when there's no data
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
  /**
   * Size variant for the empty state
   */
  size?: 'sm' | 'md' | 'lg';
  /**
   * Variant for different visual styles
   */
  variant?: 'default' | 'minimal';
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
  size = 'md',
  variant = 'default',
}) => {
  const sizeClasses = {
    sm: {
      container: 'p-8',
      icon: 'w-12 h-12 mb-4',
      title: 'text-lg',
      description: 'text-sm',
    },
    md: {
      container: 'p-12',
      icon: 'w-16 h-16 mb-6',
      title: 'text-xl',
      description: 'text-sm',
    },
    lg: {
      container: 'p-16',
      icon: 'w-20 h-20 mb-8',
      title: 'text-2xl',
      description: 'text-base',
    },
  };

  const sizes = sizeClasses[size];

  return (
    <div
      className={cn(
        'legal-empty-state flex flex-col items-center justify-center text-center transition-all duration-300',
        variant === 'default' && 'bg-gradient-to-br from-[#1e4778]/10 to-[#0f2140]/20 backdrop-blur-md border-2 border-[#1e4778]/40 rounded-2xl shadow-lg',
        sizes.container,
        className
      )}
      role="status"
      aria-live="polite"
    >
      {icon && (
        <div className="relative legal-empty-state-icon mb-6">
          <div className={cn('text-[#d4a017]/40', sizes.icon)}>
            {icon}
          </div>
          {/* Glow effect behind icon */}
          <div className="absolute inset-0 bg-[#d4a017]/10 blur-2xl rounded-full -z-10" aria-hidden="true" />
        </div>
      )}

      <h3 className={cn('legal-empty-state-title font-bold text-white mb-2', sizes.title)}>
        {title}
      </h3>

      {description && (
        <p className={cn('legal-empty-state-description text-gray-400 max-w-md mx-auto leading-relaxed mb-6', sizes.description)}>
          {description}
        </p>
      )}

      {action && <div className="flex items-center justify-center gap-3">{action}</div>}
    </div>
  );
};

LegalEmptyState.displayName = 'LegalEmptyState';
