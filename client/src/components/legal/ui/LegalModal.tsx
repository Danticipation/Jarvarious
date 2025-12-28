/**
 * LegalFlow - Modal Dialog Component
 * Accessible modal with focus trap and ARIA attributes
 */

import React, { useEffect, useRef } from 'react';
import { X } from 'lucide-react';
import { LegalButton } from './LegalButton';
import { trapFocus, createFocusManager, ariaLabels } from '@/lib/legalAccessibility';

// ============================================================================
// TYPES
// ============================================================================

export interface LegalModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl' | 'full';
  showCloseButton?: boolean;
  closeOnOverlayClick?: boolean;
  closeOnEscape?: boolean;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const LegalModal: React.FC<LegalModalProps> = ({
  isOpen,
  onClose,
  title,
  children,
  size = 'md',
  showCloseButton = true,
  closeOnOverlayClick = true,
  closeOnEscape = true,
}) => {
  const modalRef = useRef<HTMLDivElement>(null);
  const focusManager = useRef(createFocusManager());

  // Handle escape key
  useEffect(() => {
    if (!isOpen || !closeOnEscape) return;

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen, closeOnEscape, onClose]);

  // Focus trap and body scroll lock
  useEffect(() => {
    if (!isOpen || !modalRef.current) return;

    // Save current focus
    focusManager.current.save();

    // Lock body scroll
    document.body.style.overflow = 'hidden';

    // Setup focus trap
    const cleanup = trapFocus(modalRef.current);

    // Focus first element
    const firstFocusable = modalRef.current.querySelector<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    if (firstFocusable) {
      firstFocusable.focus();
    }

    return () => {
      cleanup();
      document.body.style.overflow = '';
      focusManager.current.restore();
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const sizeClasses = {
    sm: 'max-w-md',
    md: 'max-w-2xl',
    lg: 'max-w-4xl',
    xl: 'max-w-6xl',
    full: 'max-w-7xl',
  };

  const handleOverlayClick = (e: React.MouseEvent) => {
    if (closeOnOverlayClick && e.target === e.currentTarget) {
      onClose();
    }
  };

  return (
    <div
      className="fixed inset-0 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm"
      style={{ zIndex: 'var(--lf-z-modal-backdrop)' }}
      onClick={handleOverlayClick}
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
    >
      <div
        ref={modalRef}
        className={`relative w-full ${sizeClasses[size]} bg-legal-bg-primary border border-legal-border rounded-xl shadow-2xl transform transition-all`}
        style={{ zIndex: 'var(--lf-z-modal)' }}
        role="document"
      >
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b border-legal-border">
          <h2
            id="modal-title"
            className="text-2xl font-display font-bold text-legal-text-primary"
          >
            {title}
          </h2>

          {showCloseButton && (
            <LegalButton
              variant="ghost"
              size="sm"
              onClick={onClose}
              leftIcon={<X className="w-5 h-5" />}
              aria-label={ariaLabels.buttons.close}
            />
          )}
        </div>

        {/* Content */}
        <div className="p-6 max-h-[calc(100vh-12rem)] overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
};
