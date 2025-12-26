/**
 * LegalFlo - Premium Card Component
 * Navy & Gold themed container cards with glass morphism
 */

import React from 'react';
import { cn } from '@/lib/utils';

// ============================================================================
// TYPES
// ============================================================================

export interface LegalCardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: 'default' | 'premium' | 'success' | 'danger' | 'ghost';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  hoverable?: boolean;
}

export interface LegalCardHeaderProps extends React.HTMLAttributes<HTMLDivElement> {}
export interface LegalCardTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {}
export interface LegalCardDescriptionProps extends React.HTMLAttributes<HTMLParagraphElement> {}
export interface LegalCardContentProps extends React.HTMLAttributes<HTMLDivElement> {}
export interface LegalCardFooterProps extends React.HTMLAttributes<HTMLDivElement> {}

// ============================================================================
// VARIANT STYLES - Navy & Gold Theme
// ============================================================================

const variantStyles = {
  default: 'bg-gradient-to-br from-[#1e4778]/10 to-[#0f2140]/20 backdrop-blur-md border-2 border-[#1e4778]/40 shadow-lg shadow-[#1e4778]/20',
  premium: 'bg-gradient-to-br from-[#d4a017]/10 to-[#e6b422]/20 backdrop-blur-md border-2 border-[#d4a017]/60 shadow-lg shadow-[#d4a017]/30',
  success: 'bg-gradient-to-br from-green-600/10 to-green-700/20 backdrop-blur-md border-2 border-green-600/40 shadow-lg shadow-green-600/20',
  danger: 'bg-gradient-to-br from-red-600/10 to-red-700/20 backdrop-blur-md border-2 border-red-600/40 shadow-lg shadow-red-600/20',
  ghost: 'bg-transparent border-2 border-[#1e4778]/20',
};

const hoverStyles = {
  default: 'hover:border-[#3d72b4]/60 hover:shadow-xl hover:shadow-[#1e4778]/30 hover:-translate-y-0.5',
  premium: 'hover:border-[#e6b422]/80 hover:shadow-xl hover:shadow-[#d4a017]/40 hover:-translate-y-0.5',
  success: 'hover:border-green-500/60 hover:shadow-xl hover:shadow-green-600/30 hover:-translate-y-0.5',
  danger: 'hover:border-red-500/60 hover:shadow-xl hover:shadow-red-600/30 hover:-translate-y-0.5',
  ghost: 'hover:bg-[#1e4778]/10 hover:border-[#1e4778]/40',
};

// ============================================================================
// PADDING MAP
// ============================================================================

const paddingMap = {
  none: '',
  sm: 'p-4',
  md: 'p-6',
  lg: 'p-8',
};

// ============================================================================
// COMPONENTS
// ============================================================================

export const LegalCard = React.forwardRef<HTMLDivElement, LegalCardProps>(
  ({ className, variant = 'default', padding = 'md', hoverable = false, ...props }, ref) => {
    const baseClass = 'rounded-2xl transition-all duration-300';
    const variantClass = variantStyles[variant];
    const hoverClass = hoverable ? `cursor-pointer ${hoverStyles[variant]}` : '';
    const paddingClass = paddingMap[padding];

    return (
      <div
        ref={ref}
        className={cn(baseClass, variantClass, paddingClass, hoverClass, className)}
        {...props}
      />
    );
  }
);

LegalCard.displayName = 'LegalCard';

export const LegalCardHeader = React.forwardRef<HTMLDivElement, LegalCardHeaderProps>(
  ({ className, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn('flex flex-col space-y-1.5 mb-4', className)}
        {...props}
      />
    );
  }
);

LegalCardHeader.displayName = 'LegalCardHeader';

export const LegalCardTitle = React.forwardRef<HTMLHeadingElement, LegalCardTitleProps>(
  ({ className, ...props }, ref) => {
    return (
      <h3
        ref={ref}
        className={cn('text-xl font-bold text-white leading-none tracking-tight', className)}
        {...props}
      />
    );
  }
);

LegalCardTitle.displayName = 'LegalCardTitle';

export const LegalCardDescription = React.forwardRef<HTMLParagraphElement, LegalCardDescriptionProps>(
  ({ className, ...props }, ref) => {
    return (
      <p
        ref={ref}
        className={cn('text-sm text-gray-400 leading-relaxed', className)}
        {...props}
      />
    );
  }
);

LegalCardDescription.displayName = 'LegalCardDescription';

export const LegalCardContent = React.forwardRef<HTMLDivElement, LegalCardContentProps>(
  ({ className, ...props }, ref) => {
    return <div ref={ref} className={cn('', className)} {...props} />;
  }
);

LegalCardContent.displayName = 'LegalCardContent';

export const LegalCardFooter = React.forwardRef<HTMLDivElement, LegalCardFooterProps>(
  ({ className, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(
          'flex items-center pt-4 mt-4 border-t-2 border-[#d4a017]/20',
          className
        )}
        {...props}
      />
    );
  }
);

LegalCardFooter.displayName = 'LegalCardFooter';
