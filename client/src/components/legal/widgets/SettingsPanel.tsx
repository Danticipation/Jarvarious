/**
 * LegalFlow - Settings Panel
 * Theme toggle and data mode toggle
 */

import React from 'react';
import { Sun, Moon, Database, TestTube } from 'lucide-react';
import { useLegalSettings } from '@/contexts/LegalSettingsContext';
import { LegalCard } from '../ui/LegalCard';
import { LegalBadge } from '../ui/LegalBadge';

export const SettingsPanel: React.FC = () => {
  const { theme, toggleTheme, dataMode, toggleDataMode } = useLegalSettings();

  return (
    <div className="space-y-6">
      {/* Theme Toggle */}
      <LegalCard padding="md">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold mb-1">Theme</h3>
            <p className="text-sm text-legal-text-secondary">
              Switch between light and dark mode
            </p>
          </div>

          <button
            onClick={toggleTheme}
            className="flex items-center gap-3 px-6 py-3 rounded-xl border-2 transition-all duration-300 hover:scale-105"
            style={{
              borderColor: theme === 'dark' ? '#3d72b4' : '#d4a017',
              backgroundColor: theme === 'dark' ? 'rgba(61, 114, 180, 0.1)' : 'rgba(212, 160, 23, 0.1)',
            }}
          >
            {theme === 'dark' ? (
              <>
                <Moon className="w-5 h-5 text-blue-400" />
                <span className="font-medium">Dark</span>
              </>
            ) : (
              <>
                <Sun className="w-5 h-5 text-amber-500" />
                <span className="font-medium">Light</span>
              </>
            )}
          </button>
        </div>
      </LegalCard>

      {/* Data Mode Toggle */}
      <LegalCard padding="md">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="text-lg font-semibold mb-1">Data Mode</h3>
            <p className="text-sm text-legal-text-secondary">
              Toggle between mock data (demo) and live API data
            </p>
            <div className="mt-2">
              {dataMode === 'mock' ? (
                <LegalBadge variant="warning" size="sm">
                  <TestTube className="w-3 h-3" />
                  Demo Mode - Using Mock Data
                </LegalBadge>
              ) : (
                <LegalBadge variant="success" size="sm">
                  <Database className="w-3 h-3" />
                  Live Mode - Connected to API
                </LegalBadge>
              )}
            </div>
          </div>

          <button
            onClick={toggleDataMode}
            className="flex items-center gap-3 px-6 py-3 rounded-xl border-2 transition-all duration-300 hover:scale-105"
            style={{
              borderColor: dataMode === 'mock' ? '#f59e0b' : '#10b981',
              backgroundColor: dataMode === 'mock' ? 'rgba(245, 158, 11, 0.1)' : 'rgba(16, 185, 129, 0.1)',
            }}
          >
            {dataMode === 'mock' ? (
              <>
                <TestTube className="w-5 h-5 text-amber-500" />
                <span className="font-medium">Mock</span>
              </>
            ) : (
              <>
                <Database className="w-5 h-5 text-green-500" />
                <span className="font-medium">Live</span>
              </>
            )}
          </button>
        </div>

        {/* Info Box */}
        <div className="mt-4 p-3 rounded-lg bg-blue-950/50 border border-blue-500/30">
          <p className="text-xs text-blue-200">
            <strong>Mock Mode:</strong> Perfect for demos, screenshots, and marketing materials. Shows realistic sample data.
            <br />
            <strong>Live Mode:</strong> Connects to your Airtable backend for real-time data.
          </p>
        </div>
      </LegalCard>
    </div>
  );
};
