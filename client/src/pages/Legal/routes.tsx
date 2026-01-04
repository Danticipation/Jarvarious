/**
 * LegalFlow - Route Configuration
 * React Router routes for the legal practice management module
 *
 * Performance Optimization:
 * - Code splitting with React.lazy() for each route
 * - Suspense boundaries with loading states
 * - Reduced initial bundle size
 */

import React, { Suspense, lazy } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { LegalLayout } from '@/components/legal/layout/LegalLayout';
import { LegalSkeleton } from '@/components/legal/ui/LegalSkeleton';

// ============================================================================
// LAZY-LOADED ROUTE COMPONENTS
// ============================================================================

const Dashboard = lazy(() => import('./Dashboard').then(m => ({ default: m.Dashboard })));
const MattersList = lazy(() => import('./Matters/MattersList').then(m => ({ default: m.MattersList })));
const MatterDetail = lazy(() => import('./Matters/MatterDetail').then(m => ({ default: m.MatterDetail })));
const ClientsList = lazy(() => import('./Clients/ClientsList').then(m => ({ default: m.ClientsList })));
const ClientDetail = lazy(() => import('./Clients/ClientDetail').then(m => ({ default: m.ClientDetail })));
const DocumentsList = lazy(() => import('./Documents/DocumentsList').then(m => ({ default: m.DocumentsList })));
const CalendarPage = lazy(() => import('./Calendar/CalendarPage').then(m => ({ default: m.CalendarPage })));
const TimeBillingPage = lazy(() => import('./Billing/TimeBillingPage').then(m => ({ default: m.TimeBillingPage })));
const TrustAccountingPage = lazy(() => import('./Trust/TrustAccountingPage').then(m => ({ default: m.TrustAccountingPage })));
const CommunicationsList = lazy(() => import('./Communications/CommunicationsList').then(m => ({ default: m.CommunicationsList })));
const TasksList = lazy(() => import('./Tasks/TasksList').then(m => ({ default: m.TasksList })));
const AIAssistantPage = lazy(() => import('./AI/AIAssistantPage').then(m => ({ default: m.AIAssistantPage })));
const ReportsPage = lazy(() => import('./Reports/ReportsPage').then(m => ({ default: m.ReportsPage })));
const SettingsPage = lazy(() => import('./Settings/SettingsPage').then(m => ({ default: m.SettingsPage })));
const ProfilePage = lazy(() => import('./Profile/ProfilePage').then(m => ({ default: m.ProfilePage })));
const SupportPage = lazy(() => import('@/pages/Support/SupportPage').then(m => ({ default: m.SupportPage })));
const FeedbackPage = lazy(() => import('@/pages/Feedback/FeedbackPage').then(m => ({ default: m.FeedbackPage })));

// ============================================================================
// LOADING COMPONENT
// ============================================================================

const RouteLoadingFallback: React.FC = () => (
  <div className="p-8 space-y-4">
    <LegalSkeleton className="h-8 w-64" />
    <LegalSkeleton className="h-96 w-full" />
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
        <Route index element={<Navigate to="dashboard" replace />} />

        {/* Dashboard */}
        <Route
          path="dashboard"
          element={
            <Suspense fallback={<RouteLoadingFallback />}>
              <Dashboard />
            </Suspense>
          }
        />

        {/* Matters */}
        <Route
          path="matters"
          element={
            <Suspense fallback={<RouteLoadingFallback />}>
              <MattersList />
            </Suspense>
          }
        />
        <Route
          path="matters/:matterId"
          element={
            <Suspense fallback={<RouteLoadingFallback />}>
              <MatterDetail />
            </Suspense>
          }
        />

        {/* Clients */}
        <Route
          path="clients"
          element={
            <Suspense fallback={<RouteLoadingFallback />}>
              <ClientsList />
            </Suspense>
          }
        />
        <Route
          path="clients/:clientId"
          element={
            <Suspense fallback={<RouteLoadingFallback />}>
              <ClientDetail />
            </Suspense>
          }
        />

        {/* Documents */}
        <Route
          path="documents"
          element={
            <Suspense fallback={<RouteLoadingFallback />}>
              <DocumentsList />
            </Suspense>
          }
        />

        {/* Calendar */}
        <Route
          path="calendar"
          element={
            <Suspense fallback={<RouteLoadingFallback />}>
              <CalendarPage />
            </Suspense>
          }
        />

        {/* Time & Billing */}
        <Route
          path="billing"
          element={
            <Suspense fallback={<RouteLoadingFallback />}>
              <TimeBillingPage />
            </Suspense>
          }
        />

        {/* Trust Accounting */}
        <Route
          path="trust"
          element={
            <Suspense fallback={<RouteLoadingFallback />}>
              <TrustAccountingPage />
            </Suspense>
          }
        />

        {/* Communications */}
        <Route
          path="communications"
          element={
            <Suspense fallback={<RouteLoadingFallback />}>
              <CommunicationsList />
            </Suspense>
          }
        />

        {/* Tasks */}
        <Route
          path="tasks"
          element={
            <Suspense fallback={<RouteLoadingFallback />}>
              <TasksList />
            </Suspense>
          }
        />

        {/* AI Assistant */}
        <Route
          path="ai"
          element={
            <Suspense fallback={<RouteLoadingFallback />}>
              <AIAssistantPage />
            </Suspense>
          }
        />

        {/* Reports */}
        <Route
          path="reports"
          element={
            <Suspense fallback={<RouteLoadingFallback />}>
              <ReportsPage />
            </Suspense>
          }
        />

        {/* Settings */}
        <Route
          path="settings"
          element={
            <Suspense fallback={<RouteLoadingFallback />}>
              <SettingsPage />
            </Suspense>
          }
        />

        {/* Profile */}
        <Route
          path="profile"
          element={
            <Suspense fallback={<RouteLoadingFallback />}>
              <ProfilePage />
            </Suspense>
          }
        />

        {/* Help & Support */}
        <Route
          path="support"
          element={
            <Suspense fallback={<RouteLoadingFallback />}>
              <SupportPage />
            </Suspense>
          }
        />

        {/* Feature Requests */}
        <Route
          path="feedback"
          element={
            <Suspense fallback={<RouteLoadingFallback />}>
              <FeedbackPage />
            </Suspense>
          }
        />

        {/* Catch-all redirect */}
        <Route path="*" element={<Navigate to="dashboard" replace />} />
      </Route>
    </Routes>
  );
};
