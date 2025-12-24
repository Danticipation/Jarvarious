/**
 * LegalBot.ai - Progress Ring Component
 * Circular progress indicator for visual metrics
 */

import React from 'react';
import { cn } from '@/lib/utils';
import { LegalColors } from '@/lib/legalTheme';

// ============================================================================
// TYPES
// ============================================================================

export interface LegalProgressRingProps {
  percentage: number;
  size?: number;
  strokeWidth?: number;
  color?: 'primary' | 'gold' | 'green' | 'red' | 'purple';
  showValue?: boolean;
  label?: string;
  className?: string;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const LegalProgressRing: React.FC<LegalProgressRingProps> = ({
  percentage,
  size = 120,
  strokeWidth = 10,
  color = 'primary',
  showValue = true,
  label,
  className,
}) => {
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (percentage / 100) * circumference;

  const getColor = () => {
    switch (color) {
      case 'primary':
        return LegalColors.primary.DEFAULT;
      case 'gold':
        return LegalColors.gold.DEFAULT;
      case 'green':
        return LegalColors.status.active;
      case 'red':
        return LegalColors.status.urgent;
      case 'purple':
        return LegalColors.accent.purple;
      default:
        return LegalColors.primary.DEFAULT;
    }
  };

  const strokeColor = getColor();

  return (
    <div className={cn('flex flex-col items-center', className)}>
      <svg width={size} height={size} className="transform -rotate-90">
        {/* Background circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke="rgba(255, 255, 255, 0.1)"
          strokeWidth={strokeWidth}
          fill="none"
        />

        {/* Progress circle */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          fill="none"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          strokeLinecap="round"
          style={{
            transition: 'stroke-dashoffset 0.5s ease-in-out',
            filter: `drop-shadow(0 0 8px ${strokeColor})`,
          }}
        />

        {/* Center value */}
        {showValue && (
          <text
            x="50%"
            y="50%"
            dominantBaseline="middle"
            textAnchor="middle"
            className="transform rotate-90 origin-center"
            style={{
              fontSize: `${size / 4}px`,
              fontWeight: 'bold',
              fill: LegalColors.text.primary,
            }}
          >
            {Math.round(percentage)}%
          </text>
        )}
      </svg>

      {label && <p className="text-legal-text-secondary text-sm mt-2 text-center">{label}</p>}
    </div>
  );
};
