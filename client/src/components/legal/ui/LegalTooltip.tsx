/**
 * LegalFlo - Tooltip Component
 * Accessible tooltip with smart positioning
 *
 * Features:
 * - Auto-positioning (avoids viewport edges)
 * - Keyboard accessible (focus, escape)
 * - Customizable delay
 * - Portal rendering
 * - ARIA compliant
 * - Touch device support
 */

import React, { useState, useRef, useEffect, ReactNode } from 'react';
import { createPortal } from 'react-dom';

// ============================================================================
// TYPES
// ============================================================================

export interface LegalTooltipProps {
  content: ReactNode;
  children: ReactNode;
  placement?: 'top' | 'bottom' | 'left' | 'right';
  delay?: number; // Show delay in milliseconds
  disabled?: boolean;
  className?: string;
  tooltipClassName?: string;
  arrow?: boolean;
  maxWidth?: number;
  'aria-label'?: string;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const LegalTooltip: React.FC<LegalTooltipProps> = ({
  content,
  children,
  placement = 'top',
  delay = 200,
  disabled = false,
  className = '',
  tooltipClassName = '',
  arrow = true,
  maxWidth = 250,
  'aria-label': ariaLabel,
}) => {
  const [isVisible, setIsVisible] = useState(false);
  const [tooltipPosition, setTooltipPosition] = useState<{
    top: number;
    left: number;
    actualPlacement: 'top' | 'bottom' | 'left' | 'right';
  } | null>(null);

  const triggerRef = useRef<HTMLDivElement>(null);
  const tooltipRef = useRef<HTMLDivElement>(null);
  const showTimeoutRef = useRef<number>();
  const hideTimeoutRef = useRef<number>();

  // ============================================================================
  // EFFECTS
  // ============================================================================

  // Calculate tooltip position
  useEffect(() => {
    if (!isVisible || !triggerRef.current || disabled) return;

    const updatePosition = () => {
      const triggerRect = triggerRef.current!.getBoundingClientRect();
      const tooltipWidth = tooltipRef.current?.offsetWidth || maxWidth;
      const tooltipHeight = tooltipRef.current?.offsetHeight || 40;
      const offset = arrow ? 12 : 8; // Space between trigger and tooltip
      const arrowSize = 6;

      let top = 0;
      let left = 0;
      let actualPlacement = placement;

      // Calculate initial position based on placement
      switch (placement) {
        case 'top':
          top = triggerRect.top - tooltipHeight - offset;
          left = triggerRect.left + triggerRect.width / 2 - tooltipWidth / 2;
          break;
        case 'bottom':
          top = triggerRect.bottom + offset;
          left = triggerRect.left + triggerRect.width / 2 - tooltipWidth / 2;
          break;
        case 'left':
          top = triggerRect.top + triggerRect.height / 2 - tooltipHeight / 2;
          left = triggerRect.left - tooltipWidth - offset;
          break;
        case 'right':
          top = triggerRect.top + triggerRect.height / 2 - tooltipHeight / 2;
          left = triggerRect.right + offset;
          break;
      }

      // Keep tooltip within viewport
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;
      const padding = 8;

      // Check if tooltip goes off screen and adjust placement
      if (placement === 'top' && top < padding) {
        // Flip to bottom
        top = triggerRect.bottom + offset;
        actualPlacement = 'bottom';
      } else if (placement === 'bottom' && top + tooltipHeight > viewportHeight - padding) {
        // Flip to top
        top = triggerRect.top - tooltipHeight - offset;
        actualPlacement = 'top';
      } else if (placement === 'left' && left < padding) {
        // Flip to right
        left = triggerRect.right + offset;
        actualPlacement = 'right';
      } else if (placement === 'right' && left + tooltipWidth > viewportWidth - padding) {
        // Flip to left
        left = triggerRect.left - tooltipWidth - offset;
        actualPlacement = 'left';
      }

      // Keep tooltip horizontally centered but within viewport
      if (actualPlacement === 'top' || actualPlacement === 'bottom') {
        if (left < padding) {
          left = padding;
        } else if (left + tooltipWidth > viewportWidth - padding) {
          left = viewportWidth - tooltipWidth - padding;
        }
      }

      // Keep tooltip vertically centered but within viewport
      if (actualPlacement === 'left' || actualPlacement === 'right') {
        if (top < padding) {
          top = padding;
        } else if (top + tooltipHeight > viewportHeight - padding) {
          top = viewportHeight - tooltipHeight - padding;
        }
      }

      setTooltipPosition({ top, left, actualPlacement });
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition);

    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition);
    };
  }, [isVisible, placement, arrow, maxWidth, disabled]);

  // Handle escape key
  useEffect(() => {
    if (!isVisible) return;

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        handleHide();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isVisible]);

  // Cleanup timeouts
  useEffect(() => {
    return () => {
      if (showTimeoutRef.current) {
        clearTimeout(showTimeoutRef.current);
      }
      if (hideTimeoutRef.current) {
        clearTimeout(hideTimeoutRef.current);
      }
    };
  }, []);

  // ============================================================================
  // HANDLERS
  // ============================================================================

  const handleShow = () => {
    if (disabled) return;

    if (hideTimeoutRef.current) {
      clearTimeout(hideTimeoutRef.current);
    }

    showTimeoutRef.current = window.setTimeout(() => {
      setIsVisible(true);
    }, delay);
  };

  const handleHide = () => {
    if (showTimeoutRef.current) {
      clearTimeout(showTimeoutRef.current);
    }

    hideTimeoutRef.current = window.setTimeout(() => {
      setIsVisible(false);
    }, 100); // Small delay to prevent flickering
  };

  const handleMouseEnter = () => {
    handleShow();
  };

  const handleMouseLeave = () => {
    handleHide();
  };

  const handleFocus = () => {
    handleShow();
  };

  const handleBlur = () => {
    handleHide();
  };

  // ============================================================================
  // RENDER
  // ============================================================================

  const renderTooltip = () => {
    if (!isVisible || !tooltipPosition || disabled) return null;

    const { top, left, actualPlacement } = tooltipPosition;

    // Arrow position styles
    const arrowStyles: Record<string, React.CSSProperties> = {
      top: {
        bottom: '-6px',
        left: '50%',
        transform: 'translateX(-50%)',
        borderLeft: '6px solid transparent',
        borderRight: '6px solid transparent',
        borderTop: '6px solid var(--lf-bg-surface)',
      },
      bottom: {
        top: '-6px',
        left: '50%',
        transform: 'translateX(-50%)',
        borderLeft: '6px solid transparent',
        borderRight: '6px solid transparent',
        borderBottom: '6px solid var(--lf-bg-surface)',
      },
      left: {
        right: '-6px',
        top: '50%',
        transform: 'translateY(-50%)',
        borderTop: '6px solid transparent',
        borderBottom: '6px solid transparent',
        borderLeft: '6px solid var(--lf-bg-surface)',
      },
      right: {
        left: '-6px',
        top: '50%',
        transform: 'translateY(-50%)',
        borderTop: '6px solid transparent',
        borderBottom: '6px solid transparent',
        borderRight: '6px solid var(--lf-bg-surface)',
      },
    };

    return createPortal(
      <div
        ref={tooltipRef}
        role="tooltip"
        aria-label={ariaLabel || (typeof content === 'string' ? content : undefined)}
        className={`
          fixed z-[var(--lf-z-tooltip)]
          px-3 py-2
          bg-[var(--lf-bg-surface)]
          text-[var(--lf-text)]
          text-sm
          border border-[var(--lf-border)]
          rounded-md
          shadow-lg
          pointer-events-none
          ${tooltipClassName}
        `}
        style={{
          top: `${top}px`,
          left: `${left}px`,
          maxWidth: `${maxWidth}px`,
          animation: 'fadeIn 150ms ease-out',
        }}
      >
        {content}

        {/* Arrow */}
        {arrow && (
          <>
            {/* Arrow border (for border effect) */}
            <div
              className="absolute w-0 h-0"
              style={{
                ...arrowStyles[actualPlacement],
                filter: 'drop-shadow(0 0 1px var(--lf-border))',
              }}
            />
          </>
        )}
      </div>,
      document.body
    );
  };

  return (
    <>
      <div
        ref={triggerRef}
        className={`inline-block ${className}`}
        onMouseEnter={handleMouseEnter}
        onMouseLeave={handleMouseLeave}
        onFocus={handleFocus}
        onBlur={handleBlur}
      >
        {children}
      </div>

      {renderTooltip()}

      {/* CSS animation */}
      <style>
        {`
          @keyframes fadeIn {
            from {
              opacity: 0;
              transform: scale(0.95);
            }
            to {
              opacity: 1;
              transform: scale(1);
            }
          }
        `}
      </style>
    </>
  );
};

// ============================================================================
// EXPORTS
// ============================================================================

export default LegalTooltip;
