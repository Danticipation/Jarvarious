/**
 * LegalFlow - Error State Component
 * Displays friendly error messages with retry functionality
 */

import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { LegalButton } from './LegalButton';

export interface LegalErrorStateProps {
  /** Error title */
  title?: string;
  /** Error message or description */
  message: string;
  /** Optional retry callback */
  onRetry?: () => void;
  /** Show retry button */
  showRetry?: boolean;
  /** Custom icon */
  icon?: React.ReactNode;
  /** Size variant */
  size?: 'sm' | 'md' | 'lg';
}

export const LegalErrorState: React.FC<LegalErrorStateProps> = ({
  title = 'Something went wrong',
  message,
  onRetry,
  showRetry = true,
  icon,
  size = 'md',
}) => {
  const sizeClasses = {
    sm: 'py-8',
    md: 'py-12',
    lg: 'py-16',
  };

  const iconSizes = {
    sm: 'w-12 h-12',
    md: 'w-16 h-16',
    lg: 'w-20 h-20',
  };

  const titleSizes = {
    sm: 'text-lg',
    md: 'text-xl',
    lg: 'text-2xl',
  };

  return (
    <div className={`flex flex-col items-center justify-center text-center ${sizeClasses[size]}`}>
      {/* Icon */}
      <div className="mb-4 text-[var(--legal-error)]">
        {icon || <AlertCircle className={iconSizes[size]} strokeWidth={1.5} />}
      </div>

      {/* Title */}
      <h3 className={`font-semibold text-[var(--legal-text-primary)] mb-2 ${titleSizes[size]}`}>
        {title}
      </h3>

      {/* Message */}
      <p className="text-sm text-[var(--legal-text-secondary)] max-w-md mb-6">
        {message}
      </p>

      {/* Retry Button */}
      {showRetry && onRetry && (
        <LegalButton
          variant="secondary"
          leftIcon={<RefreshCw className="w-4 h-4" />}
          onClick={onRetry}
        >
          Try Again
        </LegalButton>
      )}
    </div>
  );
};
