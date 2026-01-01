/**
 * LegalFlo - Dropdown Component
 * Accessible dropdown menu with keyboard navigation
 *
 * Features:
 * - Keyboard navigation (Arrow keys, Enter, Escape, Tab)
 * - Click outside to close
 * - Portal rendering for proper z-index
 * - Auto-positioning (top, bottom, left, right)
 * - ARIA compliant
 * - Focus management
 */

import React, { useState, useRef, useEffect, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronRight } from 'lucide-react';

// ============================================================================
// TYPES
// ============================================================================

export interface DropdownItem {
  id: string;
  label: string;
  icon?: ReactNode;
  disabled?: boolean;
  danger?: boolean;
  divider?: boolean;
  children?: DropdownItem[]; // For nested menus
  onClick?: (item: DropdownItem) => void;
}

export interface LegalDropdownProps {
  trigger: ReactNode;
  items: DropdownItem[];
  selected?: string | string[]; // Selected item ID(s)
  multiSelect?: boolean;
  placement?: 'bottom-start' | 'bottom-end' | 'top-start' | 'top-end' | 'left' | 'right';
  align?: 'start' | 'center' | 'end';
  offset?: number;
  closeOnSelect?: boolean;
  disabled?: boolean;
  className?: string;
  menuClassName?: string;
  onSelect?: (item: DropdownItem) => void;
  onOpenChange?: (open: boolean) => void;
  'aria-label'?: string;
}

// ============================================================================
// COMPONENT
// ============================================================================

export const LegalDropdown: React.FC<LegalDropdownProps> = ({
  trigger,
  items,
  selected,
  multiSelect = false,
  placement = 'bottom-start',
  align = 'start',
  offset = 4,
  closeOnSelect = true,
  disabled = false,
  className = '',
  menuClassName = '',
  onSelect,
  onOpenChange,
  'aria-label': ariaLabel,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [focusedIndex, setFocusedIndex] = useState<number>(-1);
  const [submenuOpen, setSubmenuOpen] = useState<string | null>(null);
  const [menuPosition, setMenuPosition] = useState<{ top: number; left: number } | null>(null);

  const triggerRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  // ============================================================================
  // EFFECTS
  // ============================================================================

  // Handle click outside
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (
        triggerRef.current &&
        !triggerRef.current.contains(e.target as Node) &&
        menuRef.current &&
        !menuRef.current.contains(e.target as Node)
      ) {
        handleClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  // Handle Escape key
  useEffect(() => {
    if (!isOpen) return;

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        handleClose();
        triggerRef.current?.focus();
      }
    };

    document.addEventListener('keydown', handleEscape);
    return () => document.removeEventListener('keydown', handleEscape);
  }, [isOpen]);

  // Calculate menu position
  useEffect(() => {
    if (!isOpen || !triggerRef.current) return;

    const updatePosition = () => {
      const triggerRect = triggerRef.current!.getBoundingClientRect();
      const menuWidth = 200; // Default width, can be adjusted
      const menuHeight = items.length * 40; // Approximate height

      let top = 0;
      let left = 0;

      switch (placement) {
        case 'bottom-start':
          top = triggerRect.bottom + offset;
          left = triggerRect.left;
          break;
        case 'bottom-end':
          top = triggerRect.bottom + offset;
          left = triggerRect.right - menuWidth;
          break;
        case 'top-start':
          top = triggerRect.top - menuHeight - offset;
          left = triggerRect.left;
          break;
        case 'top-end':
          top = triggerRect.top - menuHeight - offset;
          left = triggerRect.right - menuWidth;
          break;
        case 'left':
          top = triggerRect.top;
          left = triggerRect.left - menuWidth - offset;
          break;
        case 'right':
          top = triggerRect.top;
          left = triggerRect.right + offset;
          break;
      }

      // Keep menu within viewport
      const viewportWidth = window.innerWidth;
      const viewportHeight = window.innerHeight;

      if (left + menuWidth > viewportWidth) {
        left = viewportWidth - menuWidth - 8;
      }
      if (left < 8) {
        left = 8;
      }
      if (top + menuHeight > viewportHeight) {
        top = viewportHeight - menuHeight - 8;
      }
      if (top < 8) {
        top = 8;
      }

      setMenuPosition({ top, left });
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition);

    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition);
    };
  }, [isOpen, items.length, placement, offset]);

  // ============================================================================
  // HANDLERS
  // ============================================================================

  const handleToggle = () => {
    if (disabled) return;

    const newOpen = !isOpen;
    setIsOpen(newOpen);
    onOpenChange?.(newOpen);

    if (newOpen) {
      setFocusedIndex(0);
    } else {
      setFocusedIndex(-1);
      setSubmenuOpen(null);
    }
  };

  const handleClose = () => {
    setIsOpen(false);
    onOpenChange?.(false);
    setFocusedIndex(-1);
    setSubmenuOpen(null);
  };

  const handleItemClick = (item: DropdownItem, e: React.MouseEvent) => {
    e.stopPropagation();

    if (item.disabled) return;

    if (item.children && item.children.length > 0) {
      // Toggle submenu
      setSubmenuOpen(submenuOpen === item.id ? null : item.id);
      return;
    }

    onSelect?.(item);
    item.onClick?.(item);

    if (closeOnSelect && !multiSelect) {
      handleClose();
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === 'Enter' || e.key === ' ' || e.key === 'ArrowDown') {
        e.preventDefault();
        handleToggle();
      }
      return;
    }

    const validItems = items.filter(item => !item.divider && !item.disabled);

    switch (e.key) {
      case 'ArrowDown':
        e.preventDefault();
        setFocusedIndex(prev => (prev + 1) % validItems.length);
        break;
      case 'ArrowUp':
        e.preventDefault();
        setFocusedIndex(prev => (prev - 1 + validItems.length) % validItems.length);
        break;
      case 'Enter':
      case ' ':
        e.preventDefault();
        if (focusedIndex >= 0 && focusedIndex < validItems.length) {
          const item = validItems[focusedIndex];
          handleItemClick(item, e as any);
        }
        break;
      case 'Home':
        e.preventDefault();
        setFocusedIndex(0);
        break;
      case 'End':
        e.preventDefault();
        setFocusedIndex(validItems.length - 1);
        break;
      case 'ArrowRight':
        e.preventDefault();
        if (focusedIndex >= 0) {
          const item = validItems[focusedIndex];
          if (item.children && item.children.length > 0) {
            setSubmenuOpen(item.id);
          }
        }
        break;
      case 'ArrowLeft':
        e.preventDefault();
        setSubmenuOpen(null);
        break;
    }
  };

  // ============================================================================
  // HELPERS
  // ============================================================================

  const isSelected = (itemId: string): boolean => {
    if (!selected) return false;
    if (Array.isArray(selected)) {
      return selected.includes(itemId);
    }
    return selected === itemId;
  };

  const getValidItemIndex = (item: DropdownItem): number => {
    const validItems = items.filter(i => !i.divider && !i.disabled);
    return validItems.findIndex(i => i.id === item.id);
  };

  // ============================================================================
  // RENDER
  // ============================================================================

  const renderMenu = () => {
    if (!isOpen || !menuPosition) return null;

    return createPortal(
      <div
        ref={menuRef}
        role="menu"
        aria-label={ariaLabel || 'Dropdown menu'}
        aria-orientation="vertical"
        className={`
          fixed z-[var(--lf-z-dropdown)]
          min-w-[200px] max-w-[320px]
          bg-[var(--lf-bg-surface)]
          border border-[var(--lf-border)]
          rounded-lg shadow-lg
          py-1
          ${menuClassName}
        `}
        style={{
          top: `${menuPosition.top}px`,
          left: `${menuPosition.left}px`,
        }}
      >
        {items.map((item, index) => {
          const validIndex = getValidItemIndex(item);
          const isFocused = validIndex === focusedIndex;
          const selected = isSelected(item.id);
          const hasSubmenu = item.children && item.children.length > 0;
          const submenuVisible = submenuOpen === item.id;

          if (item.divider) {
            return (
              <div
                key={item.id || `divider-${index}`}
                role="separator"
                className="my-1 border-t border-[var(--lf-border)]"
              />
            );
          }

          return (
            <div key={item.id} className="relative">
              <button
                role="menuitem"
                aria-disabled={item.disabled}
                aria-selected={selected}
                aria-haspopup={hasSubmenu ? 'menu' : undefined}
                aria-expanded={hasSubmenu ? submenuVisible : undefined}
                onClick={(e) => handleItemClick(item, e)}
                disabled={item.disabled}
                className={`
                  w-full px-3 py-2
                  flex items-center gap-3
                  text-left text-sm
                  transition-colors
                  ${item.disabled
                    ? 'opacity-50 cursor-not-allowed'
                    : `
                      cursor-pointer
                      hover:bg-[var(--lf-bg-hover)]
                      ${isFocused ? 'bg-[var(--lf-bg-hover)]' : ''}
                    `
                  }
                  ${item.danger
                    ? 'text-[var(--lf-danger)] hover:bg-red-50 dark:hover:bg-red-900/20'
                    : 'text-[var(--lf-text)]'
                  }
                `}
              >
                {/* Icon or Check */}
                {multiSelect ? (
                  <span className="flex-shrink-0 w-4 h-4">
                    {selected && <Check className="w-4 h-4" />}
                  </span>
                ) : item.icon ? (
                  <span className="flex-shrink-0 w-4 h-4">
                    {item.icon}
                  </span>
                ) : selected ? (
                  <Check className="w-4 h-4 flex-shrink-0" />
                ) : (
                  <span className="w-4 h-4 flex-shrink-0" />
                )}

                {/* Label */}
                <span className="flex-1 truncate">{item.label}</span>

                {/* Submenu indicator */}
                {hasSubmenu && (
                  <ChevronRight className="w-4 h-4 flex-shrink-0 text-[var(--lf-text-muted)]" />
                )}
              </button>

              {/* Submenu */}
              {hasSubmenu && submenuVisible && (
                <div
                  role="menu"
                  aria-label={`${item.label} submenu`}
                  className="
                    absolute left-full top-0 ml-1
                    min-w-[200px]
                    bg-[var(--lf-bg-surface)]
                    border border-[var(--lf-border)]
                    rounded-lg shadow-lg
                    py-1
                  "
                >
                  {item.children!.map((subItem) => (
                    <button
                      key={subItem.id}
                      role="menuitem"
                      aria-disabled={subItem.disabled}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!subItem.disabled) {
                          onSelect?.(subItem);
                          subItem.onClick?.(subItem);
                          if (closeOnSelect) {
                            handleClose();
                          }
                        }
                      }}
                      disabled={subItem.disabled}
                      className={`
                        w-full px-3 py-2
                        flex items-center gap-3
                        text-left text-sm
                        text-[var(--lf-text)]
                        transition-colors
                        ${subItem.disabled
                          ? 'opacity-50 cursor-not-allowed'
                          : 'cursor-pointer hover:bg-[var(--lf-bg-hover)]'
                        }
                      `}
                    >
                      {subItem.icon && (
                        <span className="flex-shrink-0 w-4 h-4">
                          {subItem.icon}
                        </span>
                      )}
                      <span className="flex-1 truncate">{subItem.label}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>,
      document.body
    );
  };

  return (
    <div className={`relative inline-block ${className}`}>
      <div
        ref={triggerRef}
        role="button"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-disabled={disabled}
        tabIndex={disabled ? -1 : 0}
        onClick={handleToggle}
        onKeyDown={handleKeyDown}
        className={disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
      >
        {trigger}
      </div>

      {renderMenu()}
    </div>
  );
};

// ============================================================================
// EXPORTS
// ============================================================================

export default LegalDropdown;
