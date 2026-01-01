/**
 * LegalFlo - Metrics Card Component
 * Display KPI metrics with trend indicators and visual styling
 */

import React from 'react';
import { TrendingUp, TrendingDown, Minus, LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { LegalCard } from '../ui/LegalCard';

// ============================================================================
// TYPES
// ============================================================================

export type TrendDirection = 'up' | 'down' | 'neutral';

export interface LegalMetricsCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon?: LucideIcon;
  trend?: {
    direction: TrendDirection;
    value: string | number;
    label?: string;
  };
  variant?: 'default' | 'premium' | 'success' | 'danger';
  loading?: boolean;
  className?: string;
  onClick?: () => void;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const LegalMetricsCard: React.FC<LegalMetricsCardProps> = ({
  title,
  value,
  subtitle,
  icon: Icon,
  trend,
  variant = 'default',
  loading = false,
  className,
  onClick,
}) => {
  const getTrendIcon = () => {
    switch (trend?.direction) {
      case 'up':
        return TrendingUp;
      case 'down':
        return TrendingDown;
      case 'neutral':
        return Minus;
      default:
        return null;
    }
  };

  const getTrendColor = () => {
    switch (trend?.direction) {
      case 'up':
        return 'text-legal-status-active';
      case 'down':
        return 'text-legal-status-urgent';
      case 'neutral':
        return 'text-legal-text-muted';
      default:
        return '';
    }
  };

  const TrendIcon = getTrendIcon();

  if (loading) {
    return (
      <LegalCard variant={variant} padding="md" className={className}>
        <div className="space-y-3">
          <div className="legal-skeleton h-4 w-24" />
          <div className="legal-skeleton h-8 w-32" />
          <div className="legal-skeleton h-3 w-16" />
        </div>
      </LegalCard>
    );
  }

  return (
    <LegalCard
      variant={variant}
      padding="lg"
      hoverable={!!onClick}
      className={cn('transition-all duration-200', className)}
      onClick={onClick}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <p className="text-legal-text-muted text-sm font-medium mb-3 uppercase tracking-wide">{title}</p>
          <p className="text-[32px] leading-none font-bold text-legal-text-primary mb-2">{value}</p>
          {subtitle && <p className="text-legal-text-secondary text-sm">{subtitle}</p>}
        </div>

        {Icon && (
          <div
            className={cn(
              'p-3 rounded-lg flex-shrink-0',
              variant === 'premium' && 'bg-legal-gold/20',
              variant === 'success' && 'bg-legal-status-active/20',
              variant === 'danger' && 'bg-legal-status-urgent/20',
              variant === 'default' && 'bg-legal-primary/20'
            )}
          >
            <Icon
              className={cn(
                'w-6 h-6',
                variant === 'premium' && 'text-legal-gold',
                variant === 'success' && 'text-legal-status-active',
                variant === 'danger' && 'text-legal-status-urgent',
                variant === 'default' && 'text-legal-primary'
              )}
            />
          </div>
        )}
      </div>

      {trend && (
        <div className={cn('flex items-center gap-1.5 mt-4 pt-3 border-t border-[var(--legal-border)]', getTrendColor())}>
          {TrendIcon && <TrendIcon className="w-4 h-4" />}
          <span className="text-sm font-semibold">{trend.value}</span>
          {trend.label && <span className="text-sm text-legal-text-muted ml-1">{trend.label}</span>}
        </div>
      )}
    </LegalCard>
  );
};
