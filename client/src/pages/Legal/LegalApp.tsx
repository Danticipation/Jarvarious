/**
 * LegalFlow - Main Application Component
 * Entry point for the legal practice management module
 */

import React, { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LegalRoutes } from './routes';
import { LegalSettingsProvider } from '@/contexts/LegalSettingsContext';
import { SupportContextProvider } from '@/contexts/SupportContextProvider';
import { ToastProvider } from '@/components/legal/ui/LegalToast';
import { LegalErrorBoundary } from '@/components/legal/ErrorBoundary';
import '@/styles/legalflow-theme.css'; // PHASE 1: Semantic design tokens
import '@/styles/legalflow-layout.css'; // PHASE 2: Layout grid system
import '@/styles/legal.css';

// ============================================================================
// REACT QUERY CONFIG
// ============================================================================

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 3, // Retry failed requests 3 times
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000), // Exponential backoff
      staleTime: 5 * 60 * 1000, // 5 minutes
      gcTime: 10 * 60 * 1000, // 10 minutes (formerly cacheTime)
      refetchOnWindowFocus: false, // Don't refetch on window focus in legal app
    },
    mutations: {
      retry: 1, // Retry mutations once
      retryDelay: 1000,
    },
  },
});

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
    <LegalErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <SupportContextProvider>
          <LegalSettingsProvider>
            <ToastProvider>
              <div className="legalflow-app">
                <LegalRoutes />
              </div>
            </ToastProvider>
          </LegalSettingsProvider>
        </SupportContextProvider>
      </QueryClientProvider>
    </LegalErrorBoundary>
  );
};

export default LegalApp;
