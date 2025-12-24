/**
 * LegalBot.ai - Billing Type Indicator Component
 * Display billing type with appropriate styling
 */

import React from 'react';
import { DollarSign, Clock, CreditCard, Repeat } from 'lucide-react';
import { BillingType } from '@/types/legal';
import { LegalBadge } from '../ui/LegalBadge';
import { formatCurrency, formatHours } from '@/lib/legalTheme';

// ============================================================================
// TYPES
// ============================================================================

export interface BillingTypeIndicatorProps {
  billingType: BillingType;
  rate?: number;
  flatFeeAmount?: number;
  contingencyPercentage?: number;
  showDetails?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

// ============================================================================
// CONFIG
// ============================================================================

const BILLING_TYPE_CONFIG = {
  hourly: {
    icon: Clock,
    label: 'Hourly',
    color: 'blue',
  },
  'flat-fee': {
    icon: DollarSign,
    label: 'Flat Fee',
    color: 'green',
  },
  contingency: {
    icon: CreditCard,
    label: 'Contingency',
    color: 'gold',
  },
  retainer: {
    icon: Repeat,
    label: 'Retainer',
    color: 'purple',
  },
} as const;

// ============================================================================
// COMPONENT
// ============================================================================

export const BillingTypeIndicator: React.FC<BillingTypeIndicatorProps> = ({
  billingType,
  rate,
  flatFeeAmount,
  contingencyPercentage,
  showDetails = true,
  size = 'md',
  className,
}) => {
  const config = BILLING_TYPE_CONFIG[billingType];
  const Icon = config.icon;

  const getDetails = () => {
    if (!showDetails) return null;

    switch (billingType) {
      case 'hourly':
        return rate ? ` - ${formatCurrency(rate)}/hr` : '';
      case 'flat-fee':
        return flatFeeAmount ? ` - ${formatCurrency(flatFeeAmount)}` : '';
      case 'contingency':
        return contingencyPercentage ? ` - ${contingencyPercentage}%` : '';
      default:
        return '';
    }
  };

  return (
    <LegalBadge variant={config.color as any} size={size} className={className}>
      <Icon className="w-3 h-3" />
      <span>
        {config.label}
        {getDetails()}
      </span>
    </LegalBadge>
  );
};
