/**
 * LegalBot.ai - Route Configuration
 * React Router routes for the legal module
 */

import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { LegalLayout } from '@/components/legal/layout/LegalLayout';
import { Dashboard } from './Dashboard';

// Placeholder components for routes (to be implemented in future phases)
const Matters = () => (
  <div className="legal-card p-8">
    <h1 className="text-2xl font-bold text-legal-text-primary">Matters</h1>
    <p className="text-legal-text-secondary mt-2">Matter management coming in Phase 4...</p>
  </div>
);

const Clients = () => (
  <div className="legal-card p-8">
    <h1 className="text-2xl font-bold text-legal-text-primary">Clients</h1>
    <p className="text-legal-text-secondary mt-2">Client management coming in Phase 5...</p>
  </div>
);

const Documents = () => (
  <div className="legal-card p-8">
    <h1 className="text-2xl font-bold text-legal-text-primary">Documents</h1>
    <p className="text-legal-text-secondary mt-2">Document management coming in Phase 6...</p>
  </div>
);

const Calendar = () => (
  <div className="legal-card p-8">
    <h1 className="text-2xl font-bold text-legal-text-primary">Calendar</h1>
    <p className="text-legal-text-secondary mt-2">Calendar view coming in Phase 7...</p>
  </div>
);

const Billing = () => (
  <div className="legal-card p-8">
    <h1 className="text-2xl font-bold text-legal-text-primary">Time & Billing</h1>
    <p className="text-legal-text-secondary mt-2">Time tracking and billing coming in Phase 8...</p>
  </div>
);

const Trust = () => (
  <div className="legal-card p-8">
    <h1 className="text-2xl font-bold text-legal-text-primary">Trust Accounting</h1>
    <p className="text-legal-text-secondary mt-2">Trust accounting coming in Phase 9...</p>
  </div>
);

const Reports = () => (
  <div className="legal-card p-8">
    <h1 className="text-2xl font-bold text-legal-text-primary">Reports & Analytics</h1>
    <p className="text-legal-text-secondary mt-2">Reporting and analytics coming in Phase 10...</p>
  </div>
);

const Settings = () => (
  <div className="legal-card p-8">
    <h1 className="text-2xl font-bold text-legal-text-primary">Settings</h1>
    <p className="text-legal-text-secondary mt-2">Settings configuration coming in Phase 11...</p>
  </div>
);

// ============================================================================
// ROUTES COMPONENT
// ============================================================================

export const LegalRoutes: React.FC = () => {
  return (
    <Routes>
      <Route path="/" element={<LegalLayout />}>
        {/* Redirect /legal to /legal/dashboard */}
        <Route index element={<Navigate to="/legal/dashboard" replace />} />

        {/* Dashboard */}
        <Route path="dashboard" element={<Dashboard />} />

        {/* Matters */}
        <Route path="matters" element={<Matters />} />

        {/* Clients */}
        <Route path="clients" element={<Clients />} />

        {/* Documents */}
        <Route path="documents" element={<Documents />} />

        {/* Calendar */}
        <Route path="calendar" element={<Calendar />} />

        {/* Time & Billing */}
        <Route path="billing" element={<Billing />} />

        {/* Trust Accounting */}
        <Route path="trust" element={<Trust />} />

        {/* Reports */}
        <Route path="reports" element={<Reports />} />

        {/* Settings */}
        <Route path="settings" element={<Settings />} />

        {/* Catch-all redirect */}
        <Route path="*" element={<Navigate to="/legal/dashboard" replace />} />
      </Route>
    </Routes>
  );
};
