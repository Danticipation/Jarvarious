// ============================================================================
// Status Badge - Visual status indicator for feature requests
// ============================================================================

import React from 'react';
import { Clock, CheckCircle, Rocket, XCircle, Lightbulb } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import type { FeatureRequest } from '@/types/feedback';

// ============================================================================
// Types
// ============================================================================

interface StatusBadgeProps {
  status: FeatureRequest['status'];
  className?: string;
  showIcon?: boolean;
}

// ============================================================================
// Status Config
// ============================================================================

const STATUS_CONFIG: Record<
  FeatureRequest['status'],
  {
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    variant: 'default' | 'secondary' | 'success' | 'warning' | 'destructive';
    colorClass: string;
  }
> = {
  'under-review': {
    label: 'Under Review',
    icon: Lightbulb,
    variant: 'default',
    colorClass: 'bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300 border-gray-300 dark:border-gray-600',
  },
  planned: {
    label: 'Planned',
    icon: Clock,
    variant: 'secondary',
    colorClass: 'bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-300 border-blue-300 dark:border-blue-700',
  },
  'in-progress': {
    label: 'In Progress',
    icon: Rocket,
    variant: 'warning',
    colorClass: 'bg-purple-100 dark:bg-purple-900/30 text-purple-700 dark:text-purple-300 border-purple-300 dark:border-purple-700',
  },
  shipped: {
    label: 'Shipped',
    icon: CheckCircle,
    variant: 'success',
    colorClass: 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300 border-green-300 dark:border-green-700',
  },
  declined: {
    label: 'Declined',
    icon: XCircle,
    variant: 'destructive',
    colorClass: 'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300 border-red-300 dark:border-red-700',
  },
};

// ============================================================================
// Component
// ============================================================================

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  className,
  showIcon = true,
}) => {
  const config = STATUS_CONFIG[status];
  const Icon = config.icon;

  return (
    <Badge
      variant={config.variant}
      className={cn(
        'inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium border',
        config.colorClass,
        className
      )}
    >
      {showIcon && <Icon className="h-3 w-3" />}
      <span>{config.label}</span>
    </Badge>
  );
};

// ============================================================================
// Export Default
// ============================================================================

export default StatusBadge;
