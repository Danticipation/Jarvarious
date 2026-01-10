/**
 * LegalFlow - Service Worker
 * Offline-first architecture with intelligent caching strategies
 *
 * Features:
 * - Cache-first strategy for static assets
 * - Network-first strategy for API calls with fallback
 * - Background sync for offline form submissions
 * - Periodic background sync for data updates
 * - Push notifications support
 * - Offline page fallback
 */

const CACHE_VERSION = 'legalflow-v1.0.0';
const STATIC_CACHE = `${CACHE_VERSION}-static`;
const API_CACHE = `${CACHE_VERSION}-api`;
const IMAGE_CACHE = `${CACHE_VERSION}-images`;
const FONT_CACHE = `${CACHE_VERSION}-fonts`;

// Static assets to cache immediately (with resilient error handling)
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/offline.html',
  '/manifest.json',
  '/legalflow-manifest.json',
  '/favicon.ico',
];

// API endpoints to cache (with shorter TTL)
const API_CACHE_PATTERNS = [
  '/api/legal/clients',
  '/api/legal/matters',
  '/api/legal/dashboard',
  '/api/legal/tasks',
  '/api/legal/calendar',
];

// Maximum cache sizes
const MAX_CACHE_SIZE = {
  static: 100,
  api: 50,
  images: 60,
  fonts: 30,
};

// Cache TTL in milliseconds
const CACHE_TTL = {
  static: 7 * 24 * 60 * 60 * 1000, // 7 days
  api: 5 * 60 * 1000, // 5 minutes
  images: 30 * 24 * 60 * 60 * 1000, // 30 days
  fonts: 365 * 24 * 60 * 60 * 1000, // 1 year
};

// ============================================================================
// INSTALL EVENT - Cache static assets with resilient error handling
// ============================================================================

self.addEventListener('install', (event) => {
  console.log('[ServiceWorker] Installing...');

  event.waitUntil(
    caches.open(STATIC_CACHE)
      .then(async (cache) => {
        console.log('[ServiceWorker] Caching static assets...');

        // Cache assets individually with error handling
        // This prevents the entire installation from failing if one asset is missing
        const cachePromises = STATIC_ASSETS.map(async (url) => {
          try {
            const response = await fetch(url);
            if (response.ok) {
              await cache.put(url, response);
              console.log('[ServiceWorker] ✓ Cached:', url);
            } else {
              console.warn('[ServiceWorker] ✗ Failed to cache (status ' + response.status + '):', url);
            }
          } catch (error) {
            console.warn('[ServiceWorker] ✗ Failed to cache:', url, error.message);
          }
        });

        await Promise.allSettled(cachePromises);
        console.log('[ServiceWorker] Static assets caching complete');
      })
      .then(() => {
        console.log('[ServiceWorker] Installed successfully');
        return self.skipWaiting();
      })
      .catch((error) => {
        console.error('[ServiceWorker] Installation failed:', error);
      })
  );
});

// ============================================================================
// ACTIVATE EVENT - Clean up old caches
// ============================================================================

self.addEventListener('activate', (event) => {
  console.log('[ServiceWorker] Activating...');

  event.waitUntil(
    caches.keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName.startsWith('legalflow-') &&
                cacheName !== STATIC_CACHE &&
                cacheName !== API_CACHE &&
                cacheName !== IMAGE_CACHE &&
                cacheName !== FONT_CACHE) {
              console.log('[ServiceWorker] Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => {
        console.log('[ServiceWorker] Activated successfully');
        return self.clients.claim();
      })
  );
});

// ============================================================================
// FETCH EVENT - Implement caching strategies
// ============================================================================

self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Skip non-GET requests
  if (request.method !== 'GET') {
    return;
  }

  // Skip non-http(s) protocols (chrome-extension, ws, etc.)
  if (!url.protocol.startsWith('http')) {
    return;
  }

  // Skip different origins (external requests)
  if (url.origin !== location.origin) {
    // But allow fonts from Google Fonts
    if (!url.hostname.includes('fonts.googleapis.com') && !url.hostname.includes('fonts.gstatic.com')) {
      return;
    }
  }

  // Determine caching strategy based on request type
  if (url.pathname.startsWith('/api/')) {
    // API requests - Network first with cache fallback
    event.respondWith(networkFirstStrategy(request, API_CACHE));
  } else if (request.destination === 'image') {
    // Images - Cache first with network fallback
    event.respondWith(cacheFirstStrategy(request, IMAGE_CACHE));
  } else if (request.destination === 'font' || url.hostname.includes('fonts.gstatic.com')) {
    // Fonts - Cache first (fonts rarely change)
    event.respondWith(cacheFirstStrategy(request, FONT_CACHE));
  } else if (request.destination === 'script' || request.destination === 'style' || url.hostname.includes('fonts.googleapis.com')) {
    // JS/CSS/Font stylesheets - Stale while revalidate
    event.respondWith(staleWhileRevalidate(request, STATIC_CACHE));
  } else {
    // HTML and other - Network first with cache fallback
    event.respondWith(networkFirstStrategy(request, STATIC_CACHE));
  }
});

// ============================================================================
// CACHING STRATEGIES
// ============================================================================

/**
 * Cache First Strategy
 * Try cache first, then network if not found
 * Good for: Images, fonts, static assets
 */
async function cacheFirstStrategy(request, cacheName) {
  try {
    const cachedResponse = await caches.match(request);

    if (cachedResponse) {
      // Check if cache is still fresh
      const cacheDate = new Date(cachedResponse.headers.get('sw-cache-date'));
      const now = new Date();
      const ttl = CACHE_TTL[getCacheType(cacheName)];

      if (now - cacheDate < ttl) {
        console.log('[ServiceWorker] Serving from cache:', request.url);
        return cachedResponse;
      }
    }

    // Not in cache or expired, fetch from network
    const networkResponse = await fetch(request);

    if (networkResponse && networkResponse.status === 200) {
      // Clone IMMEDIATELY before any operation
      const responseToCache = networkResponse.clone();

      const cache = await caches.open(cacheName);

      // Add cache date header by cloning again and adding metadata
      const headers = new Headers(responseToCache.headers);
      headers.append('sw-cache-date', new Date().toISOString());

      const modifiedResponse = new Response(responseToCache.body, {
        status: responseToCache.status,
        statusText: responseToCache.statusText,
        headers: headers,
      });

      cache.put(request, modifiedResponse);
      await limitCacheSize(cacheName, MAX_CACHE_SIZE[getCacheType(cacheName)]);
    }

    return networkResponse;
  } catch (error) {
    console.error('[ServiceWorker] Cache first strategy failed:', error);
    const cachedResponse = await caches.match(request);
    return cachedResponse || new Response('Offline - Resource not available', {
      status: 503,
      statusText: 'Service Unavailable',
    });
  }
}

/**
 * Network First Strategy
 * Try network first, fall back to cache if offline
 * Good for: API calls, dynamic content
 */
async function networkFirstStrategy(request, cacheName) {
  try {
    const networkResponse = await fetch(request);

    if (networkResponse && networkResponse.status === 200) {
      // Clone IMMEDIATELY after successful fetch
      const responseToCache = networkResponse.clone();

      const cache = await caches.open(cacheName);

      // Add cache date header
      const headers = new Headers(responseToCache.headers);
      headers.append('sw-cache-date', new Date().toISOString());

      const modifiedResponse = new Response(responseToCache.body, {
        status: responseToCache.status,
        statusText: responseToCache.statusText,
        headers: headers,
      });

      cache.put(request, modifiedResponse);
      await limitCacheSize(cacheName, MAX_CACHE_SIZE[getCacheType(cacheName)]);
    }

    return networkResponse;
  } catch (error) {
    console.log('[ServiceWorker] Network failed, trying cache:', request.url);

    const cachedResponse = await caches.match(request);

    if (cachedResponse) {
      console.log('[ServiceWorker] Serving stale cache:', request.url);
      return cachedResponse;
    }

    // If it's an HTML request and we have an offline page, show it
    if (request.destination === 'document') {
      const offlinePage = await caches.match('/offline.html');
      if (offlinePage) {
        return offlinePage;
      }
    }

    return new Response(
      JSON.stringify({
        error: 'Offline',
        message: 'You are currently offline. Some features may not be available.',
        cached: false,
      }),
      {
        status: 503,
        statusText: 'Service Unavailable',
        headers: { 'Content-Type': 'application/json' },
      }
    );
  }
}

/**
 * Stale While Revalidate Strategy
 * Return cached response immediately, update cache in background
 * Good for: JS/CSS files that change occasionally
 *
 * FIXED: Proper Response cloning to prevent "body already used" errors
 */
async function staleWhileRevalidate(request, cacheName) {
  const cachedResponse = await caches.match(request);

  // Start network request in background
  const fetchPromise = fetch(request)
    .then(async (networkResponse) => {
      if (networkResponse && networkResponse.status === 200) {
        try {
          // Clone IMMEDIATELY after fetch, before ANY other operation
          const responseToCache = networkResponse.clone();

          const cache = await caches.open(cacheName);

          // We can't modify headers on an already-cloned response without consuming it
          // So we cache the clone directly and accept the limitation
          // Alternative: add metadata via a separate cache entry or IndexedDB
          await cache.put(request, responseToCache);

          await limitCacheSize(cacheName, MAX_CACHE_SIZE[getCacheType(cacheName)]);

          console.log('[ServiceWorker] Background cache updated:', request.url);
        } catch (error) {
          console.error('[ServiceWorker] Failed to cache in background:', error);
        }
      }

      // Return the original response to the user
      return networkResponse;
    })
    .catch((error) => {
      console.log('[ServiceWorker] Background fetch failed:', error.message);
      // Return the cached response if fetch fails
      return cachedResponse;
    });

  // Return cached response immediately if available, otherwise wait for network
  return cachedResponse || fetchPromise;
}

// ============================================================================
// UTILITY FUNCTIONS
// ============================================================================

/**
 * Limit cache size by removing oldest entries
 */
async function limitCacheSize(cacheName, maxSize) {
  const cache = await caches.open(cacheName);
  const keys = await cache.keys();

  if (keys.length > maxSize) {
    const entriesToDelete = keys.length - maxSize;
    console.log(`[ServiceWorker] Trimming ${entriesToDelete} entries from ${cacheName}`);

    for (let i = 0; i < entriesToDelete; i++) {
      await cache.delete(keys[i]);
    }
  }
}

/**
 * Get cache type from cache name
 */
function getCacheType(cacheName) {
  if (cacheName.includes('static')) return 'static';
  if (cacheName.includes('api')) return 'api';
  if (cacheName.includes('images')) return 'images';
  if (cacheName.includes('fonts')) return 'fonts';
  return 'static';
}

// ============================================================================
// BACKGROUND SYNC - Handle offline form submissions
// ============================================================================

self.addEventListener('sync', (event) => {
  console.log('[ServiceWorker] Background sync event:', event.tag);

  if (event.tag === 'sync-time-entries') {
    event.waitUntil(syncTimeEntries());
  } else if (event.tag === 'sync-documents') {
    event.waitUntil(syncDocuments());
  } else if (event.tag === 'sync-tasks') {
    event.waitUntil(syncTasks());
  } else if (event.tag.startsWith('sync-')) {
    event.waitUntil(syncGeneric(event.tag));
  }
});

/**
 * Sync time entries created while offline
 */
async function syncTimeEntries() {
  try {
    const db = await openIndexedDB();
    const pendingEntries = await db.getAll('pendingTimeEntries');

    console.log(`[ServiceWorker] Syncing ${pendingEntries.length} time entries`);

    for (const entry of pendingEntries) {
      try {
        const response = await fetch('/api/legal/time-entries', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(entry.data),
        });

        if (response.ok) {
          await db.delete('pendingTimeEntries', entry.id);
          console.log('[ServiceWorker] Time entry synced:', entry.id);

          // Notify client
          await notifyClients({
            type: 'SYNC_SUCCESS',
            entity: 'timeEntry',
            id: entry.id,
          });
        }
      } catch (error) {
        console.error('[ServiceWorker] Failed to sync time entry:', error);
      }
    }
  } catch (error) {
    console.error('[ServiceWorker] Sync time entries failed:', error);
  }
}

/**
 * Sync documents created while offline
 */
async function syncDocuments() {
  console.log('[ServiceWorker] Syncing documents...');
  // Implementation would sync pending document uploads
}

/**
 * Sync tasks created while offline
 */
async function syncTasks() {
  console.log('[ServiceWorker] Syncing tasks...');
  // Implementation would sync pending tasks
}

/**
 * Generic sync function for other entities
 */
async function syncGeneric(tag) {
  console.log('[ServiceWorker] Generic sync:', tag);

  await notifyClients({
    type: 'SYNC_STARTED',
    tag: tag,
  });
}

// ============================================================================
// PERIODIC BACKGROUND SYNC - Update data in background
// ============================================================================

self.addEventListener('periodicsync', (event) => {
  console.log('[ServiceWorker] Periodic sync event:', event.tag);

  if (event.tag === 'update-dashboard') {
    event.waitUntil(updateDashboardData());
  } else if (event.tag === 'update-calendar') {
    event.waitUntil(updateCalendarData());
  }
});

async function updateDashboardData() {
  try {
    const response = await fetch('/api/legal/dashboard/stats');
    if (response.ok) {
      const cache = await caches.open(API_CACHE);
      const responseToCache = response.clone();
      await cache.put('/api/legal/dashboard/stats', responseToCache);
      console.log('[ServiceWorker] Dashboard data updated');
    }
  } catch (error) {
    console.error('[ServiceWorker] Failed to update dashboard:', error);
  }
}

async function updateCalendarData() {
  try {
    const response = await fetch('/api/legal/calendar/events');
    if (response.ok) {
      const cache = await caches.open(API_CACHE);
      const responseToCache = response.clone();
      await cache.put('/api/legal/calendar/events', responseToCache);
      console.log('[ServiceWorker] Calendar data updated');
    }
  } catch (error) {
    console.error('[ServiceWorker] Failed to update calendar:', error);
  }
}

// ============================================================================
// PUSH NOTIFICATIONS
// ============================================================================

self.addEventListener('push', (event) => {
  console.log('[ServiceWorker] Push notification received');

  let data = {};
  if (event.data) {
    try {
      data = event.data.json();
    } catch (error) {
      console.error('[ServiceWorker] Failed to parse push data:', error);
    }
  }

  const options = {
    body: data.body || 'You have a new notification',
    icon: '/icon-192x192.png',
    badge: '/badge-72x72.png',
    vibrate: [200, 100, 200],
    tag: data.tag || 'legalflow-notification',
    requireInteraction: data.requireInteraction || false,
    data: data.data || {},
    actions: data.actions || [],
  };

  event.waitUntil(
    self.registration.showNotification(data.title || 'LegalFlow', options)
  );
});

self.addEventListener('notificationclick', (event) => {
  console.log('[ServiceWorker] Notification clicked:', event.notification.tag);

  event.notification.close();

  const urlToOpen = event.notification.data?.url || '/legal/dashboard';

  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then((clientList) => {
        // Check if there's already a window open
        for (const client of clientList) {
          if (client.url === urlToOpen && 'focus' in client) {
            return client.focus();
          }
        }
        // Open new window
        if (clients.openWindow) {
          return clients.openWindow(urlToOpen);
        }
      })
  );
});

// ============================================================================
// MESSAGE HANDLING - Communicate with clients
// ============================================================================

self.addEventListener('message', (event) => {
  console.log('[ServiceWorker] Message received:', event.data);

  if (event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  } else if (event.data.type === 'CACHE_URLS') {
    event.waitUntil(
      caches.open(STATIC_CACHE)
        .then(async (cache) => {
          // Cache URLs individually with error handling
          const urls = event.data.urls || [];
          for (const url of urls) {
            try {
              const response = await fetch(url);
              if (response.ok) {
                await cache.put(url, response);
              }
            } catch (error) {
              console.warn('[ServiceWorker] Failed to cache URL:', url, error.message);
            }
          }
        })
    );
  } else if (event.data.type === 'CLEAR_CACHE') {
    event.waitUntil(
      caches.keys()
        .then((cacheNames) => Promise.all(
          cacheNames.map((name) => caches.delete(name))
        ))
        .then(() => {
          console.log('[ServiceWorker] All caches cleared');
        })
    );
  }
});

/**
 * Notify all clients of an event
 */
async function notifyClients(message) {
  const allClients = await clients.matchAll({ includeUncontrolled: true });
  allClients.forEach((client) => {
    client.postMessage(message);
  });
}

/**
 * Simple IndexedDB wrapper (connects to actual implementation)
 */
async function openIndexedDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('LegalFlowDB', 1);

    request.onerror = () => {
      console.error('[ServiceWorker] IndexedDB error:', request.error);
      // Return mock object for graceful degradation
      resolve({
        getAll: async (storeName) => [],
        delete: async (storeName, id) => {},
      });
    };

    request.onsuccess = () => {
      const db = request.result;
      resolve({
        getAll: async (storeName) => {
          return new Promise((res, rej) => {
            try {
              const transaction = db.transaction([storeName], 'readonly');
              const store = transaction.objectStore(storeName);
              const getAllRequest = store.getAll();

              getAllRequest.onsuccess = () => res(getAllRequest.result);
              getAllRequest.onerror = () => res([]);
            } catch (error) {
              res([]);
            }
          });
        },
        delete: async (storeName, id) => {
          return new Promise((res, rej) => {
            try {
              const transaction = db.transaction([storeName], 'readwrite');
              const store = transaction.objectStore(storeName);
              const deleteRequest = store.delete(id);

              deleteRequest.onsuccess = () => res();
              deleteRequest.onerror = () => res();
            } catch (error) {
              res();
            }
          });
        },
      });
    };
  });
}

console.log('[ServiceWorker] Service Worker loaded');
