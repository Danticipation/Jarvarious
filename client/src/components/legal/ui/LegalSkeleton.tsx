/**
 * LegalBot.ai - Skeleton Component
 * Loading placeholder with shimmer animation
 */

import React from 'react';
import { cn } from '@/lib/utils';

// ============================================================================
// TYPES
// ============================================================================

export interface LegalSkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'text' | 'circular' | 'rectangular';
  width?: string | number;
  height?: string | number;
  lines?: number;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const LegalSkeleton: React.FC<LegalSkeletonProps> = ({
  variant = 'rectangular',
  width,
  height,
  lines = 1,
  className,
  ...props
}) => {
  const baseClasses = 'legal-skeleton bg-legal-surface-light';

  const variantClasses = {
    text: 'h-4 rounded',
    circular: 'rounded-full',
    rectangular: 'rounded-lg',
  };

  const style: React.CSSProperties = {
    width: width ?? '100%',
    height: height ?? (variant === 'text' ? '1rem' : '4rem'),
  };

  if (variant === 'text' && lines > 1) {
    return (
      <div className={cn('space-y-2', className)} {...props}>
        {Array.from({ length: lines }).map((_, index) => (
          <div
            key={index}
            className={cn(baseClasses, variantClasses.text)}
            style={{
              ...style,
              width: index === lines - 1 ? '80%' : '100%',
            }}
          />
        ))}
      </div>
    );
  }

  return (
    <div
      className={cn(baseClasses, variantClasses[variant], className)}
      style={style}
      {...props}
    />
  );
};

LegalSkeleton.displayName = 'LegalSkeleton';
