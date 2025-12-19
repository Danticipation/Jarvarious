/**
 * LegalBot.ai - Modal Component
 * Dialog/Modal overlay for legal interface
 */

import React from 'react';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

// ============================================================================
// TYPES
// ============================================================================

export interface LegalModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  description?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  children: React.ReactNode;
  footer?: React.ReactNode;
  closeOnBackdropClick?: boolean;
  showCloseButton?: boolean;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const LegalModal: React.FC<LegalModalProps> = ({
  isOpen,
  onClose,
  title,
  description,
  size = 'md',
  children,
  footer,
  closeOnBackdropClick = true,
  showCloseButton = true,
}) => {
  const modalRef = React.useRef<HTMLDivElement>(null);

  // Handle Escape key
  React.useEffect(() => {
    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        onClose();
      }
    };

    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  // Lock body scroll when modal is open
  React.useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }

    return () => {
      document.body.style.overflow = '';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const sizeClasses = {
    sm: 'max-w-md',
    md: 'max-w-2xl',
    lg: 'max-w-4xl',
    xl: 'max-w-6xl',
    full: 'max-w-[95vw]',
  };

  const handleBackdropClick = (e: React.MouseEvent) => {
    if (closeOnBackdropClick && e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 z-[var(--legal-z-modal-backdrop)] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-[fadeIn_200ms_ease-out]"
      onClick={handleBackdropClick}
    >
      <div
        ref={modalRef}
        className={cn(
          'legal-card relative w-full p-0 max-h-[90vh] flex flex-col animate-[slideInFromBottom_300ms_ease-out]',
          sizeClasses[size]
        )}
      >
        {/* Header */}
        {(title || showCloseButton) && (
          <div className="flex items-start justify-between p-6 pb-4 border-b border-legal-primary/20">
            <div className="flex-1">
              {title && (
                <h2 className="text-2xl font-display font-bold text-legal-text-primary">
                  {title}
                </h2>
              )}
              {description && (
                <p className="text-sm text-legal-text-secondary mt-1">
                  {description}
                </p>
              )}
            </div>

            {showCloseButton && (
              <button
                onClick={onClose}
                className="ml-4 p-2 rounded-lg hover:bg-legal-primary/10 transition-colors"
                aria-label="Close modal"
              >
                <X className="w-5 h-5 text-legal-text-secondary" />
              </button>
            )}
          </div>
        )}

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 legal-scrollbar">
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div className="flex items-center justify-end gap-3 p-6 pt-4 border-t border-legal-primary/20">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
};

LegalModal.displayName = 'LegalModal';
