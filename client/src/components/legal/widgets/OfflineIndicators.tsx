/**
 * LegalFlow - Offline Indicators
 * UI components for displaying network and sync status
 *
 * Components:
 * - NetworkStatusBadge: Shows online/offline status
 * - SyncStatusIndicator: Shows pending sync count
 * - OfflineBanner: Full-width banner when offline
 * - SyncProgressBar: Progress bar for active syncs
 */

import React, { useState, useEffect } from 'react';
import { Wifi, WifiOff, RefreshCw, CheckCircle, AlertCircle, Clock } from 'lucide-react';
import { useNetworkStatus } from '@/hooks/legal/useOfflineData';
import { getSyncStats, retryFailedSyncs } from '@/lib/offline/syncManager';

// ============================================================================
// NETWORK STATUS BADGE
// ============================================================================

export interface NetworkStatusBadgeProps {
  showLabel?: boolean;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/**
 * Badge showing current network status
 *
 * @example
 * <NetworkStatusBadge showLabel size="md" />
 */
export const NetworkStatusBadge: React.FC<NetworkStatusBadgeProps> = ({
  showLabel = false,
  size = 'md',
  className = '',
}) => {
  const { isOnline } = useNetworkStatus();

  const sizeClasses = {
    sm: 'h-6 px-2 text-xs',
    md: 'h-8 px-3 text-sm',
    lg: 'h-10 px-4 text-base',
  };

  const iconSizes = {
    sm: 'w-3 h-3',
    md: 'w-4 h-4',
    lg: 'w-5 h-5',
  };

  return (
    <div
      className={`
        inline-flex items-center gap-2 rounded-full font-medium
        ${isOnline ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}
        ${sizeClasses[size]}
        ${className}
      `}
    >
      {isOnline ? (
        <Wifi className={iconSizes[size]} />
      ) : (
        <WifiOff className={iconSizes[size]} />
      )}
      {showLabel && <span>{isOnline ? 'Online' : 'Offline'}</span>}
    </div>
  );
};

// ============================================================================
// SYNC STATUS INDICATOR
// ============================================================================

export interface SyncStatusIndicatorProps {
  showDetails?: boolean;
  className?: string;
}

/**
 * Indicator showing sync queue status
 *
 * @example
 * <SyncStatusIndicator showDetails />
 */
export const SyncStatusIndicator: React.FC<SyncStatusIndicatorProps> = ({
  showDetails = false,
  className = '',
}) => {
  const { isSyncing, pendingCount, failedCount, lastSyncAt } = useNetworkStatus();
  const [isExpanded, setIsExpanded] = useState(false);

  if (pendingCount === 0 && failedCount === 0 && !isSyncing) {
    return null; // Nothing to show
  }

  return (
    <div className={`relative ${className}`}>
      <button
        onClick={() => setIsExpanded(!isExpanded)}
        className="inline-flex items-center gap-2 px-3 py-2 rounded-lg bg-blue-50 text-blue-800 hover:bg-blue-100 transition-colors"
      >
        {isSyncing ? (
          <RefreshCw className="w-4 h-4 animate-spin" />
        ) : pendingCount > 0 ? (
          <Clock className="w-4 h-4" />
        ) : (
          <AlertCircle className="w-4 h-4" />
        )}

        <span className="text-sm font-medium">
          {isSyncing
            ? 'Syncing...'
            : pendingCount > 0
            ? `${pendingCount} pending`
            : `${failedCount} failed`}
        </span>
      </button>

      {isExpanded && showDetails && (
        <div className="absolute top-full right-0 mt-2 w-64 bg-white rounded-lg shadow-lg border border-gray-200 p-4 z-50">
          <div className="space-y-3">
            <h3 className="font-semibold text-gray-900">Sync Status</h3>

            <div className="space-y-2 text-sm">
              {isSyncing && (
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Syncing</span>
                  <RefreshCw className="w-4 h-4 text-blue-600 animate-spin" />
                </div>
              )}

              {pendingCount > 0 && (
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Pending</span>
                  <span className="font-medium text-gray-900">{pendingCount}</span>
                </div>
              )}

              {failedCount > 0 && (
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Failed</span>
                  <span className="font-medium text-red-600">{failedCount}</span>
                </div>
              )}

              {lastSyncAt && (
                <div className="flex items-center justify-between">
                  <span className="text-gray-600">Last sync</span>
                  <span className="text-xs text-gray-500">
                    {formatRelativeTime(lastSyncAt)}
                  </span>
                </div>
              )}
            </div>

            {failedCount > 0 && (
              <button
                onClick={async () => {
                  await retryFailedSyncs();
                  setIsExpanded(false);
                }}
                className="w-full px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm font-medium"
              >
                Retry Failed
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

// ============================================================================
// OFFLINE BANNER
// ============================================================================

export interface OfflineBannerProps {
  position?: 'top' | 'bottom';
  className?: string;
}

/**
 * Full-width banner shown when offline
 *
 * @example
 * <OfflineBanner position="top" />
 */
export const OfflineBanner: React.FC<OfflineBannerProps> = ({
  position = 'top',
  className = '',
}) => {
  const { isOnline, pendingCount } = useNetworkStatus();
  const [isDismissed, setIsDismissed] = useState(false);

  useEffect(() => {
    // Reset dismissed state when going offline
    if (!isOnline) {
      setIsDismissed(false);
    }
  }, [isOnline]);

  if (isOnline || isDismissed) {
    return null;
  }

  return (
    <div
      className={`
        w-full bg-amber-50 border-l-4 border-amber-500 p-4
        ${position === 'top' ? 'border-b border-amber-200' : 'border-t border-amber-200'}
        ${className}
      `}
    >
      <div className="flex items-center justify-between max-w-7xl mx-auto">
        <div className="flex items-center gap-3">
          <WifiOff className="w-5 h-5 text-amber-600 flex-shrink-0" />
          <div>
            <p className="font-medium text-amber-900">You're currently offline</p>
            <p className="text-sm text-amber-700">
              Your changes will be saved locally and synced when you reconnect.
              {pendingCount > 0 && ` ${pendingCount} items pending sync.`}
            </p>
          </div>
        </div>

        <button
          onClick={() => setIsDismissed(true)}
          className="text-amber-600 hover:text-amber-800 text-sm font-medium"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
};

// ============================================================================
// SYNC PROGRESS BAR
// ============================================================================

export interface SyncProgressBarProps {
  className?: string;
}

/**
 * Progress bar for active sync operations
 *
 * @example
 * <SyncProgressBar />
 */
export const SyncProgressBar: React.FC<SyncProgressBarProps> = ({ className = '' }) => {
  const { isSyncing } = useNetworkStatus();
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    if (!isSyncing) {
      setProgress(0);
      return;
    }

    // Indeterminate progress animation
    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 90) return 30;
        return prev + 10;
      });
    }, 300);

    return () => clearInterval(interval);
  }, [isSyncing]);

  if (!isSyncing) {
    return null;
  }

  return (
    <div className={`w-full h-1 bg-gray-200 overflow-hidden ${className}`}>
      <div
        className="h-full bg-blue-600 transition-all duration-300 ease-in-out"
        style={{
          width: `${progress}%`,
          transform: `translateX(${progress > 50 ? '0%' : '-100%'})`,
        }}
      />
    </div>
  );
};

// ============================================================================
// SYNC DETAIL MODAL
// ============================================================================

export interface SyncDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Modal showing detailed sync status and queue items
 *
 * @example
 * <SyncDetailModal isOpen={showModal} onClose={() => setShowModal(false)} />
 */
export const SyncDetailModal: React.FC<SyncDetailModalProps> = ({ isOpen, onClose }) => {
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    if (isOpen) {
      loadStats();
    }
  }, [isOpen]);

  const loadStats = async () => {
    const syncStats = await getSyncStats();
    setStats(syncStats);
  };

  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[80vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold text-gray-900">Sync Status</h2>
            <button
              onClick={onClose}
              className="text-gray-400 hover:text-gray-600"
            >
              <span className="sr-only">Close</span>
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {stats && (
            <div className="space-y-6">
              {/* Stats Grid */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <StatCard
                  label="Pending"
                  value={stats.totalPending}
                  icon={<Clock className="w-5 h-5 text-blue-600" />}
                  color="blue"
                />
                <StatCard
                  label="Processing"
                  value={stats.totalProcessing}
                  icon={<RefreshCw className="w-5 h-5 text-purple-600" />}
                  color="purple"
                />
                <StatCard
                  label="Completed"
                  value={stats.totalCompleted}
                  icon={<CheckCircle className="w-5 h-5 text-green-600" />}
                  color="green"
                />
                <StatCard
                  label="Failed"
                  value={stats.totalFailed}
                  icon={<AlertCircle className="w-5 h-5 text-red-600" />}
                  color="red"
                />
              </div>

              {/* Last Sync */}
              {stats.lastSyncAt && (
                <div className="text-sm text-gray-600">
                  Last synced: {formatRelativeTime(new Date(stats.lastSyncAt))}
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-3">
                <button
                  onClick={async () => {
                    await retryFailedSyncs();
                    await loadStats();
                  }}
                  disabled={stats.totalFailed === 0}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
                >
                  Retry Failed
                </button>
                <button
                  onClick={async () => {
                    const { clearCompletedSyncs } = await import('@/lib/offline/syncManager');
                    await clearCompletedSyncs();
                    await loadStats();
                  }}
                  disabled={stats.totalCompleted === 0}
                  className="px-4 py-2 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
                >
                  Clear Completed
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

// ============================================================================
// HELPER COMPONENTS
// ============================================================================

interface StatCardProps {
  label: string;
  value: number;
  icon: React.ReactNode;
  color: 'blue' | 'purple' | 'green' | 'red';
}

const StatCard: React.FC<StatCardProps> = ({ label, value, icon, color }) => {
  const colorClasses = {
    blue: 'bg-blue-50 border-blue-200',
    purple: 'bg-purple-50 border-purple-200',
    green: 'bg-green-50 border-green-200',
    red: 'bg-red-50 border-red-200',
  };

  return (
    <div className={`p-4 rounded-lg border ${colorClasses[color]}`}>
      <div className="flex items-center justify-between mb-2">
        {icon}
      </div>
      <div className="text-2xl font-bold text-gray-900">{value}</div>
      <div className="text-sm text-gray-600">{label}</div>
    </div>
  );
};

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

function formatRelativeTime(date: Date): string {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffSec = Math.floor(diffMs / 1000);
  const diffMin = Math.floor(diffSec / 60);
  const diffHour = Math.floor(diffMin / 60);
  const diffDay = Math.floor(diffHour / 24);

  if (diffSec < 60) {
    return 'just now';
  } else if (diffMin < 60) {
    return `${diffMin}m ago`;
  } else if (diffHour < 24) {
    return `${diffHour}h ago`;
  } else if (diffDay < 7) {
    return `${diffDay}d ago`;
  } else {
    return date.toLocaleDateString();
  }
}

// ============================================================================
// COMPOSITE OFFLINE STATUS COMPONENT
// ============================================================================

export interface OfflineStatusProps {
  showBanner?: boolean;
  showBadge?: boolean;
  showSyncIndicator?: boolean;
  showProgressBar?: boolean;
  className?: string;
}

/**
 * Composite component showing all offline indicators
 *
 * @example
 * <OfflineStatus showBanner showBadge showSyncIndicator showProgressBar />
 */
export const OfflineStatus: React.FC<OfflineStatusProps> = ({
  showBanner = true,
  showBadge = true,
  showSyncIndicator = true,
  showProgressBar = true,
  className = '',
}) => {
  return (
    <div className={className}>
      {showBanner && <OfflineBanner position="top" />}
      {showProgressBar && <SyncProgressBar />}

      <div className="flex items-center gap-3">
        {showBadge && <NetworkStatusBadge showLabel size="md" />}
        {showSyncIndicator && <SyncStatusIndicator showDetails />}
      </div>
    </div>
  );
};

export default OfflineStatus;
