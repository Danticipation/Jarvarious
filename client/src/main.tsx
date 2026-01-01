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