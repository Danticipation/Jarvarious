/**
 * LegalBot.ai - Dashboard Page
 * Main landing page with metrics and quick actions
 */

import React from 'react';
import { Link } from 'react-router-dom';
import {
  Scale,
  Users,
  DollarSign,
  Clock,
  AlertCircle,
  Plus,
} from 'lucide-react';
import '@/styles/legal.css';

// ============================================================================
// COMPONENT
// ============================================================================

export const Dashboard: React.FC = () => {
  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-display font-bold text-legal-text-primary">
            Welcome to LegalBot.ai
          </h1>
          <p className="text-legal-text-secondary mt-1">
            {new Date().toLocaleDateString('en-US', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric',
            })}
          </p>
        </div>

        {/* Quick Actions */}
        <div className="flex gap-3">
          <Link
            to="/legal/matters/new"
            className="legal-btn legal-btn-primary flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            New Matter
          </Link>
          <Link
            to="/legal/billing"
            className="legal-btn legal-btn-premium flex items-center gap-2"
          >
            <Clock className="w-4 h-4" />
            Log Time
          </Link>
        </div>
      </div>

      {/* Critical Deadlines Alert */}
      <div className="legal-card legal-card-danger p-6">
        <div className="flex items-start gap-4">
          <AlertCircle className="w-6 h-6 text-legal-status-urgent flex-shrink-0 mt-1" />
          <div className="flex-1">
            <h2 className="text-lg font-semibold text-legal-text-primary mb-2">
              Critical Deadlines
            </h2>
            <p className="text-legal-text-secondary text-sm mb-3">
              You have 3 deadlines due in the next 7 days
            </p>
            <div className="space-y-2">
              <div className="legal-deadline legal-deadline-critical">
                <span className="font-medium">Motion to Dismiss - Smith v. Jones</span>
                <span className="ml-auto text-sm">Due in 2 days</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Active Matters */}
        <div className="legal-card p-6">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-lg bg-legal-primary/20">
              <Scale className="w-6 h-6 text-legal-primary" />
            </div>
            <div>
              <p className="text-legal-text-muted text-sm">Active Matters</p>
              <p className="text-2xl font-bold text-legal-text-primary mt-1">
                24
              </p>
            </div>
          </div>
        </div>

        {/* Total Clients */}
        <div className="legal-card p-6">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-lg bg-legal-status-active/20">
              <Users className="w-6 h-6 text-legal-status-active" />
            </div>
            <div>
              <p className="text-legal-text-muted text-sm">Total Clients</p>
              <p className="text-2xl font-bold text-legal-text-primary mt-1">
                48
              </p>
            </div>
          </div>
        </div>

        {/* Unbilled Amount */}
        <div className="legal-card legal-card-premium p-6">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-lg bg-legal-gold/20">
              <DollarSign className="w-6 h-6 text-legal-gold" />
            </div>
            <div>
              <p className="text-legal-text-muted text-sm">Unbilled</p>
              <p className="text-2xl font-bold text-legal-text-primary mt-1">
                $12,450
              </p>
            </div>
          </div>
        </div>

        {/* Upcoming Deadlines */}
        <div className="legal-card p-6">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-lg bg-legal-status-urgent/20">
              <Clock className="w-6 h-6 text-legal-status-urgent" />
            </div>
            <div>
              <p className="text-legal-text-muted text-sm">Upcoming</p>
              <p className="text-2xl font-bold text-legal-text-primary mt-1">
                8 Deadlines
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Time Entries */}
        <div className="legal-card p-6">
          <h2 className="text-xl font-semibold text-legal-text-primary mb-4">
            Recent Time Entries
          </h2>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="flex items-center justify-between p-3 rounded-lg bg-legal-surface-light"
              >
                <div>
                  <p className="text-sm font-medium text-legal-text-primary">
                    Client consultation - Matter #{2024 + i}-0001
                  </p>
                  <p className="text-xs text-legal-text-muted mt-1">
                    Today at {10 + i}:00 AM
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-legal-gold">
                    {i * 0.5} hrs
                  </p>
                  <p className="text-xs text-legal-text-muted">
                    ${i * 0.5 * 350}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Recent Communications */}
        <div className="legal-card p-6">
          <h2 className="text-xl font-semibold text-legal-text-primary mb-4">
            Recent Communications
          </h2>
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="flex items-center justify-between p-3 rounded-lg bg-legal-surface-light"
              >
                <div>
                  <p className="text-sm font-medium text-legal-text-primary">
                    Call with client - John Smith
                  </p>
                  <p className="text-xs text-legal-text-muted mt-1">
                    {i} hour{i > 1 ? 's' : ''} ago · {5 + i} min
                  </p>
                </div>
                <div className="legal-badge legal-badge-active text-xs">
                  Transcribed
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
