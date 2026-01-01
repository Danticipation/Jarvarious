/**
 * LegalFlow - Main Application Component
 * Entry point for the legal practice management module
 */

import React, { useEffect } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { LegalRoutes } from './routes';
import { LegalSettingsProvider } from '@/contexts/LegalSettingsContext';
import { SupportContextProvider } from '@/contexts/SupportContextProvider';
import { AuthProvider } from '@/contexts/AuthContext';
import { ToastProvider } from '@/components/legal/ui/LegalToast';
import { LegalErrorBoundary } from '@/components/legal/ErrorBoundary';
import '@/styles/legalflow-theme.css';
import '@/styles/legalflow-layout.css';
import '@/styles/legal.css';

// ============================================================================
// REACT QUERY CONFIG
// ============================================================================

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 3,
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
      staleTime: 5 * 60 * 1000,
      gcTime: 10 * 60 * 1000,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 1,
      retryDelay: 1000,
    },
  },
});

// ============================================================================
// COMPONENT
// ============================================================================

export const LegalApp: React.FC = () => {
  useEffect(() => {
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
    document.title = 'LegalFlow - Practice Management Suite';
    return () => {
      document.title = 'YoBot Command Center';
    };
  }, []);

  return (
    <LegalErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <SupportContextProvider>
            <LegalSettingsProvider>
              <ToastProvider>
                <div className="legalflow-app">
                  <LegalRoutes />
                </div>
              </ToastProvider>
            </LegalSettingsProvider>
          </SupportContextProvider>
        </AuthProvider>
      </QueryClientProvider>
    </LegalErrorBoundary>
  );
};

export default LegalApp;