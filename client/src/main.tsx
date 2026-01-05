/**
 * YoBot Command Center - Main Entry Point
 * 
 * Enterprise-grade application bootstrapping with lazy loading,
 * error boundaries, and optimized routing.
 */

import React, { Suspense, lazy } from 'react';
import ReactDOM from 'react-dom/client';
import { StrictMode } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { ErrorBoundary } from './components/ErrorBoundary';
import { registerServiceWorker } from './lib/offline/serviceWorkerRegistration';
import { initializeSyncManager } from './lib/offline/syncManager';
import './index.css';

// Lazy load modules for code splitting and performance
const CommandCenter = lazy(() => import('./components/CommandCenter'));
const LegalApp = lazy(() => import('./pages/Legal/LegalApp').then(m => ({ default: m.LegalApp })));

// Loading fallback component
const LoadingFallback: React.FC = () => (
  <div className="min-h-screen flex items-center justify-center bg-slate-900">
    <div className="text-center">
      <div className="w-16 h-16 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
      <p className="text-slate-400 text-lg">Loading...</p>
    </div>
  </div>
);

// Root element
const root = document.getElementById('root') as HTMLElement;

// Render application
ReactDOM.createRoot(root).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <Suspense fallback={<LoadingFallback />}>
          <Routes>
            {/* LegalFlow - Legal Practice Management Suite */}
            <Route path="/legal/*" element={<LegalApp />} />

            {/* Main Command Center */}
            <Route path="/*" element={<CommandCenter />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>
);

// ============================================================================
// SERVICE WORKER & OFFLINE SUPPORT
// ============================================================================

// Register Service Worker for offline capabilities
registerServiceWorker({
  onSuccess: (registration) => {
    console.log('[App] Service Worker registered successfully');

    // Initialize sync manager after Service Worker is ready
    initializeSyncManager({
      autoSync: true,
      syncInterval: 30000, // 30 seconds
      maxConcurrentSyncs: 3,
      conflictStrategy: {
        strategy: 'client-wins', // Default to client-wins for offline-first
      },
      onSyncComplete: (result) => {
        console.log('[App] Sync completed:', result.item.type, result.item.operation);
      },
      onSyncError: (item, error) => {
        console.error('[App] Sync error:', item.type, item.operation, error);
      },
    }).then(() => {
      console.log('[App] Sync Manager initialized');
    });
  },
  onUpdate: (registration) => {
    console.log('[App] Service Worker update available');

    // Dispatch custom event for update notification
    window.dispatchEvent(
      new CustomEvent('sw-update-available', {
        detail: { registration },
      })
    );
  },
  onError: (error) => {
    console.error('[App] Service Worker registration failed:', error);
  },
});