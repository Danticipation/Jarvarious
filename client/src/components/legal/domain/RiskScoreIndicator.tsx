/**
 * LegalBot.ai - Risk Score Indicator Component
 * Visual indicator for AI-assessed risk levels
 */

import React from 'react';
import { AlertTriangle, CheckCircle, AlertCircle, XCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { LegalBadge } from '../ui/LegalBadge';

// ============================================================================
// TYPES
// ============================================================================

export interface RiskScoreIndicatorProps {
  score: number; // 0-100
  label?: string;
  showIcon?: boolean;
  showPercentage?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const RiskScoreIndicator: React.FC<RiskScoreIndicatorProps> = ({
  score,
  label,
  showIcon = true,
  showPercentage = true,
  size = 'md',
  className,
}) => {
  const getRiskLevel = (
    score: number
  ): { level: string; variant: any; icon: React.ComponentType<any>; color: string } => {
    if (score >= 75) {
      return {
        level: 'Critical',
        variant: 'danger',
        icon: XCircle,
        color: 'text-legal-risk-critical',
      };
    } else if (score >= 50) {
      return {
        level: 'High',
        variant: 'warning',
        icon: AlertCircle,
        color: 'text-legal-risk-high',
      };
    } else if (score >= 25) {
      return {
        level: 'Medium',
        variant: 'warning',
        icon: AlertTriangle,
        color: 'text-legal-risk-medium',
      };
    } else {
      return {
        level: 'Low',
        variant: 'success',
        icon: CheckCircle,
        color: 'text-legal-risk-low',
      };
    }
  };

  const risk = getRiskLevel(score);
  const Icon = risk.icon;

  return (
    <div className={cn('flex items-center gap-2', className)}>
      {showIcon && <Icon className={cn('w-5 h-5', risk.color)} />}

      <div className="flex flex-col">
        {label && (
          <span className="text-xs text-legal-text-muted mb-0.5">{label}</span>
        )}

        <div className="flex items-center gap-2">
          <LegalBadge variant={risk.variant} size={size}>
            {risk.level} Risk
          </LegalBadge>

          {showPercentage && (
            <span className={cn('text-sm font-mono font-semibold', risk.color)}>
              {score}%
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

RiskScoreIndicator.displayName = 'RiskScoreIndicator';
