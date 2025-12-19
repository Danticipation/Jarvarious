/**
 * LegalBot.ai - Card Component
 * Container card with variants for legal interface
 */

import React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

// ============================================================================
// VARIANTS
// ============================================================================

const cardVariants = cva(
  'legal-card backdrop-filter backdrop-blur-sm transition-all duration-200',
  {
    variants: {
      variant: {
        default:
          'bg-legal-surface-glass border-2 border-legal-primary shadow-[0_0_20px_rgba(13,130,218,0.5)]',
        premium:
          'bg-legal-surface-glass border-2 border-legal-gold shadow-[0_0_20px_rgba(245,158,11,0.5)]',
        success:
          'bg-legal-surface-glass border-2 border-legal-status-active shadow-[0_0_20px_rgba(16,185,129,0.5)]',
        danger:
          'bg-legal-surface-glass border-2 border-legal-status-urgent shadow-[0_0_20px_rgba(239,68,68,0.5)]',
        ghost: 'bg-legal-surface border border-legal-primary/30',
        solid: 'bg-legal-surface-light border border-legal-primary/30',
      },
      padding: {
        none: 'p-0',
        sm: 'p-4',
        md: 'p-6',
        lg: 'p-8',
      },
      hoverable: {
        true: 'hover:-translate-y-1 hover:shadow-[0_0_30px_rgba(13,130,218,0.7)] cursor-pointer',
        false: '',
      },
    },
    defaultVariants: {
      variant: 'default',
      padding: 'md',
      hoverable: false,
    },
  }
);

// ============================================================================
// TYPES
// ============================================================================

export interface LegalCardProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof cardVariants> {}

export interface LegalCardHeaderProps extends React.HTMLAttributes<HTMLDivElement> {}
export interface LegalCardTitleProps extends React.HTMLAttributes<HTMLHeadingElement> {}
export interface LegalCardDescriptionProps extends React.HTMLAttributes<HTMLParagraphElement> {}
export interface LegalCardContentProps extends React.HTMLAttributes<HTMLDivElement> {}
export interface LegalCardFooterProps extends React.HTMLAttributes<HTMLDivElement> {}

// ============================================================================
// COMPONENTS
// ============================================================================

export const LegalCard = React.forwardRef<HTMLDivElement, LegalCardProps>(
  ({ className, variant, padding, hoverable, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn(cardVariants({ variant, padding, hoverable, className }))}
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
        className={cn('flex flex-col space-y-1.5', className)}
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
        className={cn(
          'text-xl font-semibold text-legal-text-primary leading-none tracking-tight',
          className
        )}
        {...props}
      />
    );
  }
);

LegalCardTitle.displayName = 'LegalCardTitle';

export const LegalCardDescription = React.forwardRef<
  HTMLParagraphElement,
  LegalCardDescriptionProps
>(({ className, ...props }, ref) => {
  return (
    <p
      ref={ref}
      className={cn('text-sm text-legal-text-secondary', className)}
      {...props}
    />
  );
});

LegalCardDescription.displayName = 'LegalCardDescription';

export const LegalCardContent = React.forwardRef<HTMLDivElement, LegalCardContentProps>(
  ({ className, ...props }, ref) => {
    return <div ref={ref} className={cn('pt-0', className)} {...props} />;
  }
);

LegalCardContent.displayName = 'LegalCardContent';

export const LegalCardFooter = React.forwardRef<HTMLDivElement, LegalCardFooterProps>(
  ({ className, ...props }, ref) => {
    return (
      <div
        ref={ref}
        className={cn('flex items-center pt-4 border-t border-legal-primary/20', className)}
        {...props}
      />
    );
  }
);

LegalCardFooter.displayName = 'LegalCardFooter';
