/**
 * LegalBot.ai - Practice Area Badge Component
 * Display practice area with icon and color coding
 */

import React from 'react';
import { PracticeArea } from '@/types/legal';
import { PracticeAreaConfig } from '@/lib/legalTheme';
import { LegalBadge } from '../ui/LegalBadge';

// ============================================================================
// TYPES
// ============================================================================

export interface PracticeAreaBadgeProps {
  practiceArea: PracticeArea;
  size?: 'sm' | 'md' | 'lg';
  showIcon?: boolean;
  className?: string;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const PracticeAreaBadge: React.FC<PracticeAreaBadgeProps> = ({
  practiceArea,
  size = 'md',
  showIcon = true,
  className,
}) => {
  const config = PracticeAreaConfig[practiceArea];

  return (
    <LegalBadge variant="ghost" size={size} className={className} style={{ borderColor: config.color }}>
      {showIcon && <span>{config.icon}</span>}
      <span style={{ color: config.color }}>{config.label}</span>
    </LegalBadge>
  );
};
