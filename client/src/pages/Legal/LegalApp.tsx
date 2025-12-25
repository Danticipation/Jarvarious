/**
 * LegalFlow - Main Application Component
 * Entry point for the legal practice management module
 */

import React, { useEffect } from 'react';
import { LegalRoutes } from './routes';
import { LegalSettingsProvider } from '@/contexts/LegalSettingsContext';
import { ToastProvider } from '@/components/legal/ui/LegalToast';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import '@/styles/legal.css';

// ============================================================================
// COMPONENT
// ============================================================================

export const LegalApp: React.FC = () => {
  // Load legal-specific fonts
  useEffect(() => {
    // Load Google Fonts
    const fonts = [
      'Inter:wght@400;500;600;700',
      'Merriweather:wght@400;700',
      'Playfair+Display:wght@600;700',
      'JetBrains+Mono:wght@400;500',
    ];

    const existingLink = document.querySelector('link[data-legalflow-fonts]');
    if (!existingLink) {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = `https://fonts.googleapis.com/css2?${fonts.join('&')}&display=swap`;
      link.setAttribute('data-legalflow-fonts', 'true');
      document.head.appendChild(link);
    }

    // Set document title
    document.title = 'LegalFlow - Practice Management Suite';

    return () => {
      // Cleanup if needed
      document.title = 'YoBot Command Center';
    };
  }, []);

  return (
    <ErrorBoundary>
      <LegalSettingsProvider>
        <ToastProvider>
          <div className="legalflow-app">
            <LegalRoutes />
          </div>
        </ToastProvider>
      </LegalSettingsProvider>
    </ErrorBoundary>
  );
};

export default LegalApp;
