/**
 * LegalFlo - AI Support Context
 * Global state management for AI Support chat
 *
 * Features:
 * - Open/close support chat from anywhere
 * - Pass context to chat
 * - Persist conversation
 * - Keyboard shortcut (Cmd/Ctrl + /)
 */

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { AISupportChat, SupportContext } from '../components/legal/widgets/AISupportChat';

// ============================================================================
// TYPES
// ============================================================================

export interface AISupportContextValue {
  isOpen: boolean;
  openSupport: (context?: Partial<SupportContext>) => void;
  closeSupport: () => void;
  toggleSupport: () => void;
}

// ============================================================================
// CONTEXT
// ============================================================================

const AISupportContext = createContext<AISupportContextValue | undefined>(undefined);

// ============================================================================
// PROVIDER
// ============================================================================

export const AISupportProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [context, setContext] = useState<Partial<SupportContext> | undefined>();

  // Keyboard shortcut (Cmd/Ctrl + /)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === '/') {
        e.preventDefault();
        toggleSupport();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const openSupport = (newContext?: Partial<SupportContext>) => {
    setContext(newContext);
    setIsOpen(true);
  };

  const closeSupport = () => {
    setIsOpen(false);
    // Don't clear context immediately to allow smooth close animation
    setTimeout(() => setContext(undefined), 300);
  };

  const toggleSupport = () => {
    if (isOpen) {
      closeSupport();
    } else {
      openSupport();
    }
  };

  const value: AISupportContextValue = {
    isOpen,
    openSupport,
    closeSupport,
    toggleSupport,
  };

  return (
    <AISupportContext.Provider value={value}>
      {children}
      <AISupportChat isOpen={isOpen} onClose={closeSupport} context={context} />
    </AISupportContext.Provider>
  );
};

// ============================================================================
// HOOK
// ============================================================================

export const useAISupport = (): AISupportContextValue => {
  const context = useContext(AISupportContext);

  if (!context) {
    throw new Error('useAISupport must be used within AISupportProvider');
  }

  return context;
};

// ============================================================================
// EXPORTS
// ============================================================================

export default AISupportProvider;
