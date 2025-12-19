/**
 * LegalBot.ai - Deadline Indicator Component
 * Visual indicator for deadline urgency
 */

import React from 'react';
import { Clock, AlertTriangle, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { daysUntilDeadline, formatDeadlineText, getDeadlineUrgency } from '@/lib/legalTheme';

// ============================================================================
// TYPES
// ============================================================================

export interface DeadlineIndicatorProps {
  deadline: string | Date;
  title?: string;
  showDaysRemaining?: boolean;
  className?: string;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const DeadlineIndicator: React.FC<DeadlineIndicatorProps> = ({
  deadline,
  title,
  showDaysRemaining = true,
  className,
}) => {
  const daysRemaining = daysUntilDeadline(deadline);
  const urgency = getDeadlineUrgency(daysRemaining);
  const deadlineText = formatDeadlineText(daysRemaining);

  const urgencyConfig = {
    safe: {
      className: 'legal-deadline-safe',
      icon: Clock,
      textColor: 'text-legal-risk-low',
    },
    warning: {
      className: 'legal-deadline-warning',
      icon: AlertTriangle,
      textColor: 'text-legal-risk-medium',
    },
    critical: {
      className: 'legal-deadline-critical',
      icon: AlertCircle,
      textColor: 'text-legal-risk-high',
    },
    overdue: {
      className: 'legal-deadline-critical',
      icon: AlertCircle,
      textColor: 'text-legal-risk-critical',
    },
  };

  const config = urgencyConfig[urgency];
  const Icon = config.icon;

  return (
    <div className={cn('legal-deadline', config.className, className)}>
      <Icon className={cn('w-4 h-4', config.textColor)} />
      <div className="flex-1">
        {title && <p className="font-medium text-sm">{title}</p>}
        {showDaysRemaining && (
          <p className={cn('text-xs font-semibold', config.textColor)}>
            {deadlineText}
          </p>
        )}
      </div>
    </div>
  );
};

DeadlineIndicator.displayName = 'DeadlineIndicator';
