/**
 * LegalBot.ai - Matter Status Badge Component
 * Status indicator for legal matters
 */

import React from 'react';
import { MatterStatus } from '@/types/legal';
import { MatterStatusConfig } from '@/lib/legalTheme';
import { LegalBadge } from '../ui/LegalBadge';

// ============================================================================
// TYPES
// ============================================================================

export interface MatterStatusBadgeProps {
  status: MatterStatus;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
  className?: string;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const MatterStatusBadge: React.FC<MatterStatusBadgeProps> = ({
  status,
  size = 'md',
  showIcon = true,
  className,
}) => {
  const config = MatterStatusConfig[status];

  const variantMap: Record<MatterStatus, any> = {
    active: 'active',
    pending: 'pending',
    closed: 'closed',
    archived: 'ghost',
  };

  return (
    <LegalBadge
      variant={variantMap[status]}
      size={size}
      className={className}
      icon={showIcon ? <span>{config.icon}</span> : undefined}
    >
      {config.label}
    </LegalBadge>
  );
};

MatterStatusBadge.displayName = 'MatterStatusBadge';
