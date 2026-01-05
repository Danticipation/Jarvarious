/**
 * LegalFlow - Service Worker Registration
 * Handles registration, updates, and lifecycle of the Service Worker
 *
 * Features:
 * - Automatic registration on app load
 * - Update detection and prompts
 * - Lifecycle event handling
 * - Error handling and fallbacks
 */

// ============================================================================
// TYPES
// ============================================================================

export interface ServiceWorkerConfig {
  onSuccess?: (registration: ServiceWorkerRegistration) => void;
  onUpdate?: (registration: ServiceWorkerRegistration) => void;
  onError?: (error: Error) => void;
  scope?: string;
  updateCheckInterval?: number; // milliseconds
}

// ============================================================================
// REGISTRATION
// ============================================================================

/**
 * Register the Service Worker
 */
export async function registerServiceWorker(config: ServiceWorkerConfig = {}): Promise<void> {
  const {
    onSuccess,
    onUpdate,
    onError,
    scope = '/',
    updateCheckInterval = 60 * 60 * 1000, // 1 hour
  } = config;

  // Check if Service Workers are supported
  if (!('serviceWorker' in navigator)) {
    console.warn('[ServiceWorker] Service Workers are not supported in this browser');
    return;
  }

  // Wait for the page to load
  if (document.readyState !== 'complete') {
    await new Promise<void>((resolve) => {
      window.addEventListener('load', () => resolve());
    });
  }

  try {
    // Register the Service Worker
    const registration = await navigator.serviceWorker.register('/service-worker.js', {
      scope,
    });

    console.log('[ServiceWorker] Registered successfully:', registration.scope);

    // Check for updates
    registration.addEventListener('updatefound', () => {
      const newWorker = registration.installing;

      if (!newWorker) {
        return;
      }

      console.log('[ServiceWorker] New version found, installing...');

      newWorker.addEventListener('statechange', () => {
        if (newWorker.state === 'installed') {
          if (navigator.serviceWorker.controller) {
            // New version available, notify user
            console.log('[ServiceWorker] New version available');

            if (onUpdate) {
              onUpdate(registration);
            } else {
              // Default: show update notification
              showUpdateNotification(registration);
            }
          } else {
            // First install
            console.log('[ServiceWorker] Content cached for offline use');

            if (onSuccess) {
              onSuccess(registration);
            }
          }
        }
      });
    });

    // Periodic update checks
    setInterval(() => {
      registration.update();
      console.log('[ServiceWorker] Checking for updates...');
    }, updateCheckInterval);

    // Listen for messages from Service Worker
    navigator.serviceWorker.addEventListener('message', handleServiceWorkerMessage);

    // Check if there's a waiting Service Worker
    if (registration.waiting) {
      if (onUpdate) {
        onUpdate(registration);
      } else {
        showUpdateNotification(registration);
      }
    }

    // Success callback
    if (onSuccess) {
      onSuccess(registration);
    }
  } catch (error) {
    console.error('[ServiceWorker] Registration failed:', error);

    if (onError) {
      onError(error as Error);
    }
  }
}

/**
 * Unregister the Service Worker
 */
export async function unregisterServiceWorker(): Promise<boolean> {
  if (!('serviceWorker' in navigator)) {
    return false;
  }

  try {
    const registration = await navigator.serviceWorker.ready;
    const success = await registration.unregister();

    if (success) {
      console.log('[ServiceWorker] Unregistered successfully');
    }

    return success;
  } catch (error) {
    console.error('[ServiceWorker] Unregistration failed:', error);
    return false;
  }
}

// ============================================================================
// UPDATE MANAGEMENT
// ============================================================================

/**
 * Skip waiting and activate new Service Worker immediately
 */
export function skipWaiting(registration: ServiceWorkerRegistration): void {
  const waiting = registration.waiting;

  if (!waiting) {
    return;
  }

  // Tell the Service Worker to skip waiting
  waiting.postMessage({ type: 'SKIP_WAITING' });

  // Reload the page when the new Service Worker activates
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    window.location.reload();
  });
}

/**
 * Show update notification to user
 */
function showUpdateNotification(registration: ServiceWorkerRegistration): void {
  // Create a custom event that the app can listen to
  const event = new CustomEvent('sw-update-available', {
    detail: { registration },
  });
  window.dispatchEvent(event);

  // Also show a simple confirmation dialog
  if (confirm('A new version of LegalFlow is available. Would you like to update now?')) {
    skipWaiting(registration);
  }
}

// ============================================================================
// MESSAGE HANDLING
// ============================================================================

/**
 * Handle messages from Service Worker
 */
function handleServiceWorkerMessage(event: MessageEvent): void {
  const { type, data } = event.data;

  console.log('[ServiceWorker] Message received:', type, data);

  switch (type) {
    case 'SYNC_SUCCESS':
      // Dispatch event for sync success
      window.dispatchEvent(
        new CustomEvent('sw-sync-success', {
          detail: data,
        })
      );
      break;

    case 'SYNC_STARTED':
      // Dispatch event for sync started
      window.dispatchEvent(
        new CustomEvent('sw-sync-started', {
          detail: data,
        })
      );
      break;

    case 'CACHE_UPDATED':
      // Cache was updated
      console.log('[ServiceWorker] Cache updated:', data);
      break;

    default:
      console.log('[ServiceWorker] Unknown message type:', type);
  }
}

// ============================================================================
// CACHE MANAGEMENT
// ============================================================================

/**
 * Send message to Service Worker to cache specific URLs
 */
export async function cacheUrls(urls: string[]): Promise<void> {
  if (!('serviceWorker' in navigator)) {
    return;
  }

  try {
    const registration = await navigator.serviceWorker.ready;
    registration.active?.postMessage({
      type: 'CACHE_URLS',
      urls,
    });

    console.log('[ServiceWorker] Requested caching of URLs:', urls);
  } catch (error) {
    console.error('[ServiceWorker] Failed to cache URLs:', error);
  }
}

/**
 * Send message to Service Worker to clear all caches
 */
export async function clearAllCaches(): Promise<void> {
  if (!('serviceWorker' in navigator)) {
    return;
  }

  try {
    const registration = await navigator.serviceWorker.ready;
    registration.active?.postMessage({
      type: 'CLEAR_CACHE',
    });

    console.log('[ServiceWorker] Requested cache clear');
  } catch (error) {
    console.error('[ServiceWorker] Failed to clear caches:', error);
  }
}

// ============================================================================
// STATUS CHECKS
// ============================================================================

/**
 * Check if Service Worker is active
 */
export async function isServiceWorkerActive(): Promise<boolean> {
  if (!('serviceWorker' in navigator)) {
    return false;
  }

  try {
    const registration = await navigator.serviceWorker.getRegistration();
    return !!registration?.active;
  } catch (error) {
    console.error('[ServiceWorker] Failed to check status:', error);
    return false;
  }
}

/**
 * Get Service Worker registration
 */
export async function getServiceWorkerRegistration(): Promise<ServiceWorkerRegistration | null> {
  if (!('serviceWorker' in navigator)) {
    return null;
  }

  try {
    return await navigator.serviceWorker.getRegistration();
  } catch (error) {
    console.error('[ServiceWorker] Failed to get registration:', error);
    return null;
  }
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Check if the app is running in standalone mode (installed PWA)
 */
export function isStandalone(): boolean {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as any).standalone === true
  );
}

/**
 * Check if the browser supports Service Workers
 */
export function isServiceWorkerSupported(): boolean {
  return 'serviceWorker' in navigator;
}

/**
 * Check if the browser supports Background Sync
 */
export function isBackgroundSyncSupported(): boolean {
  return 'serviceWorker' in navigator && 'SyncManager' in window;
}

/**
 * Check if the browser supports Periodic Background Sync
 */
export function isPeriodicBackgroundSyncSupported(): boolean {
  return 'serviceWorker' in navigator && 'PeriodicSyncManager' in window;
}

/**
 * Check if the browser supports Push Notifications
 */
export function isPushNotificationSupported(): boolean {
  return 'serviceWorker' in navigator && 'PushManager' in window;
}

// ============================================================================
// REACT HOOK (Optional)
// ============================================================================

/**
 * React hook for Service Worker registration
 * Use this in your root component to automatically register the Service Worker
 *
 * @example
 * function App() {
 *   useServiceWorker({
 *     onUpdate: (registration) => {
 *       console.log('Update available!', registration);
 *     },
 *   });
 *
 *   return <div>...</div>;
 * }
 */
export function useServiceWorker(config?: ServiceWorkerConfig): {
  isSupported: boolean;
  isActive: boolean;
  isStandalone: boolean;
} {
  const [isActive, setIsActive] = React.useState(false);

  React.useEffect(() => {
    // Register Service Worker
    registerServiceWorker(config);

    // Check if active
    isServiceWorkerActive().then(setIsActive);

    // Listen for updates
    const handleUpdate = () => {
      isServiceWorkerActive().then(setIsActive);
    };

    window.addEventListener('sw-update-available', handleUpdate);

    return () => {
      window.removeEventListener('sw-update-available', handleUpdate);
    };
  }, []);

  return {
    isSupported: isServiceWorkerSupported(),
    isActive,
    isStandalone: isStandalone(),
  };
}

// Note: To use the React hook, uncomment this import:
// import React from 'react';

export default {
  register: registerServiceWorker,
  unregister: unregisterServiceWorker,
  skipWaiting,
  cacheUrls,
  clearAllCaches,
  isActive: isServiceWorkerActive,
  getRegistration: getServiceWorkerRegistration,
  isStandalone,
  isSupported: isServiceWorkerSupported,
  isBackgroundSyncSupported,
  isPeriodicBackgroundSyncSupported,
  isPushNotificationSupported,
};
