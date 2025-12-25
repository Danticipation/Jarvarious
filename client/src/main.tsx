import React from 'react';
import ReactDOM from 'react-dom/client';
import { StrictMode } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import CommandCenter from './components/CommandCenter';
import { LegalApp } from './pages/Legal/LegalApp';
import { ErrorBoundary } from './components/ErrorBoundary';
import './index.css';

const root = document.getElementById('root') as HTMLElement;

ReactDOM.createRoot(root).render(
  <StrictMode>
    <ErrorBoundary>
      <BrowserRouter>
        <Routes>
          {/* LegalFlow - Legal Practice Management */}
          <Route path="/legal/*" element={<LegalApp />} />

          {/* Main Command Center (default) */}
          <Route path="/" element={<CommandCenter />} />
          <Route path="*" element={<CommandCenter />} />
        </Routes>
      </BrowserRouter>
    </ErrorBoundary>
  </StrictMode>
);
