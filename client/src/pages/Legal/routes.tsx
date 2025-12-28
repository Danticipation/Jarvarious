/**
 * LegalFlow - Route Configuration
 * React Router routes for the legal practice management module
 */

import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { LegalLayout } from '@/components/legal/layout/LegalLayout';
import { Dashboard } from './Dashboard';
import { MattersList } from './Matters/MattersList';
import { MatterDetail } from './Matters/MatterDetail';
import { ClientsList } from './Clients/ClientsList';
import { ClientDetail } from './Clients/ClientDetail';
import { DocumentsList } from './Documents/DocumentsList';
import { CalendarPage } from './Calendar/CalendarPage';
import { TimeBillingPage } from './Billing/TimeBillingPage';
import { TrustAccountingPage } from './Trust/TrustAccountingPage';
import { ReportsPage } from './Reports/ReportsPage';
import { SettingsPage } from './Settings/SettingsPage';
import { ProfilePage } from './Profile/ProfilePage';
import { HelpPage } from './Help/HelpPage';
import { FeatureRequestsPage } from './FeatureRequests/FeatureRequestsPage';

// ============================================================================
// ROUTES COMPONENT
// ============================================================================

export const LegalRoutes: React.FC = () => {
  return (
    <Routes>
      <Route path="/" element={<LegalLayout />}>
        {/* Redirect /legal to /legal/dashboard */}
        <Route index element={<Navigate to="dashboard" replace />} />

        {/* Dashboard */}
        <Route path="dashboard" element={<Dashboard />} />

        {/* Matters */}
        <Route path="matters" element={<MattersList />} />
        <Route path="matters/:matterId" element={<MatterDetail />} />

        {/* Clients */}
        <Route path="clients" element={<ClientsList />} />
        <Route path="clients/:clientId" element={<ClientDetail />} />

        {/* Documents */}
        <Route path="documents" element={<DocumentsList />} />

        {/* Calendar */}
        <Route path="calendar" element={<CalendarPage />} />

        {/* Time & Billing */}
        <Route path="billing" element={<TimeBillingPage />} />

        {/* Trust Accounting */}
        <Route path="trust" element={<TrustAccountingPage />} />

        {/* Reports */}
        <Route path="reports" element={<ReportsPage />} />

        {/* Settings */}
        <Route path="settings" element={<SettingsPage />} />

        {/* Profile */}
        <Route path="profile" element={<ProfilePage />} />

        {/* Help & Support */}
        <Route path="help" element={<HelpPage />} />

        {/* Feature Requests */}
        <Route path="feature-requests" element={<FeatureRequestsPage />} />

        {/* Catch-all redirect */}
        <Route path="*" element={<Navigate to="dashboard" replace />} />
      </Route>
    </Routes>
  );
};
