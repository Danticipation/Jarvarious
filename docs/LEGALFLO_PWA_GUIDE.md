# LegalFlow PWA (Progressive Web App) Guide

**Complete guide to LegalFlow's offline-first architecture and PWA features**

---

## Table of Contents

1. [Overview](#overview)
2. [Architecture](#architecture)
3. [Installation](#installation)
4. [Offline Capabilities](#offline-capabilities)
5. [Service Worker](#service-worker)
6. [IndexedDB Storage](#indexeddb-storage)
7. [Sync Manager](#sync-manager)
8. [User Guide](#user-guide)
9. [Developer Guide](#developer-guide)
10. [Troubleshooting](#troubleshooting)

---

## Overview

LegalFlow is built as a Progressive Web App (PWA), providing:

- **Offline-First**: Work without internet connectivity
- **Installable**: Add to home screen on any device
- **Fast**: Instant loading with aggressive caching
- **Reliable**: Background sync ensures data integrity
- **Engaging**: Push notifications and app-like experience

### Key Features

✅ **Full Offline Support**
- View cached matters, clients, and documents
- Create time entries, tasks, and notes offline
- Automatic sync when connection restored

✅ **Background Sync**
- Queue operations while offline
- Automatic retry with exponential backoff
- Conflict resolution strategies

✅ **Push Notifications**
- Deadline reminders
- New matter assignments
- Invoice payment notifications
- Client portal messages

✅ **Install Prompts**
- Desktop: Chrome, Edge, Firefox, Safari
- Mobile: iOS Safari, Android Chrome
- App-like experience with window controls

---

## Architecture

### Component Stack

```
┌─────────────────────────────────────┐
│        React Application            │
├─────────────────────────────────────┤
│   Sync Manager (syncManager.ts)    │
│   - Queue management                │
│   - Retry logic                     │
│   - Conflict resolution             │
├─────────────────────────────────────┤
│   IndexedDB (indexedDB.ts)          │
│   - Offline storage                 │
│   - 8 object stores                 │
│   - Type-safe API                   │
├─────────────────────────────────────┤
│   Service Worker (service-worker.js)│
│   - Caching strategies              │
│   - Background sync                 │
│   - Push notifications              │
├─────────────────────────────────────┤
│   Network Layer                     │
└─────────────────────────────────────┘
```

### File Structure

```
client/
├── public/
│   ├── service-worker.js          # Service Worker
│   ├── offline.html               # Offline fallback page
│   ├── legalflow-manifest.json    # PWA manifest
│   └── icons/                     # App icons (various sizes)
├── src/
│   ├── lib/
│   │   ├── offline/
│   │   │   ├── indexedDB.ts       # IndexedDB wrapper
│   │   │   └── syncManager.ts     # Sync manager
│   │   ├── legalLogger.ts         # Production logger
│   │   └── errorTracking.ts       # Error tracking
│   └── hooks/
│       └── legal/
│           └── useOfflineData.ts  # Offline data hook
```

---

## Installation

### As a Developer

1. **Enable Service Worker** (already enabled in production builds):
```typescript
// main.tsx
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker
      .register('/service-worker.js')
      .then((registration) => {
        console.log('SW registered:', registration);
      })
      .catch((error) => {
        console.error('SW registration failed:', error);
      });
  });
}
```

2. **Initialize Sync Manager**:
```typescript
import { initializeSyncManager } from '@/lib/offline/syncManager';

// In your app initialization
await initializeSyncManager({
  autoSync: true,
  syncInterval: 30000, // 30 seconds
  maxConcurrentSyncs: 3,
});
```

3. **Open IndexedDB**:
```typescript
import { openDB } from '@/lib/offline/indexedDB';

// Automatically opened by sync manager
await openDB();
```

### As a User

#### Desktop (Chrome, Edge)

1. Open LegalFlow in your browser
2. Look for the install icon (⊕) in the address bar
3. Click "Install LegalFlow"
4. App opens in standalone window

#### Desktop (Firefox)

1. Open LegalFlow
2. Click menu button (≡)
3. Select "Install LegalFlow"
4. Follow prompts

#### iOS (Safari)

1. Open LegalFlow in Safari
2. Tap Share button (□↑)
3. Scroll down and tap "Add to Home Screen"
4. Name the app and tap "Add"

#### Android (Chrome)

1. Open LegalFlow in Chrome
2. Tap menu button (⋮)
3. Select "Install app" or "Add to Home screen"
4. Follow prompts

---

## Offline Capabilities

### What Works Offline

#### ✅ View Data

- **Matters**: View cached matter details
- **Clients**: Browse client information
- **Documents**: Access document metadata (files require download)
- **Calendar**: View cached events and deadlines
- **Tasks**: Browse and filter tasks
- **Time Entries**: Review logged time

#### ✅ Create/Edit Data

- **Time Entries**: Log new time (synced when online)
- **Tasks**: Create and update tasks
- **Notes**: Add matter notes
- **Communications**: Log client interactions
- **Voice Dictation**: Use voice input for notes

#### ❌ Requires Connection

- **API Calls**: Real-time data fetching
- **Document Upload**: File uploads
- **AI Features**: Document analysis, legal research
- **Payment Processing**: Invoice payments
- **E-Signatures**: DocuSign/HelloSign integration
- **Email/SMS**: Sending notifications

### Offline Indicator

LegalFlow shows your connection status:

```typescript
// Component automatically displays when offline
<OfflineIndicator />

// Displays:
// 🔴 Offline Mode - Data will sync when connection restored
// 🟢 Online - All features available
// 🟡 Syncing - X items pending
```

### Data Persistence

**Cache Duration**:
- Static assets: 7 days
- API responses: 5 minutes
- Images: 30 days
- Fonts: 1 year

**Storage Limits**:
- Desktop Chrome: ~Unlimited (quota-based)
- Mobile Chrome: ~50MB
- iOS Safari: ~50MB
- Firefox: ~10% of free disk space

---

## Service Worker

### Caching Strategies

#### 1. Cache-First (Images, Fonts)
```javascript
// Try cache first, network if not found
// Good for: Static assets that rarely change
async function cacheFirstStrategy(request, cacheName) {
  const cachedResponse = await caches.match(request);
  if (cachedResponse && !isExpired(cachedResponse)) {
    return cachedResponse;
  }

  const networkResponse = await fetch(request);
  await cache.put(request, networkResponse.clone());
  return networkResponse;
}
```

#### 2. Network-First (API, Dynamic Content)
```javascript
// Try network first, fall back to cache if offline
// Good for: API calls, dynamic content
async function networkFirstStrategy(request, cacheName) {
  try {
    const networkResponse = await fetch(request, { timeout: 5000 });
    await cache.put(request, networkResponse.clone());
    return networkResponse;
  } catch (error) {
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
      return cachedResponse; // Serve stale
    }

    // Show offline page if HTML request
    if (request.destination === 'document') {
      return caches.match('/offline.html');
    }

    throw error;
  }
}
```

#### 3. Stale-While-Revalidate (JS/CSS)
```javascript
// Return cache immediately, update in background
// Good for: JS/CSS files
async function staleWhileRevalidate(request, cacheName) {
  const cachedResponse = await caches.match(request);

  const fetchPromise = fetch(request).then((networkResponse) => {
    cache.put(request, networkResponse.clone());
    return networkResponse;
  });

  return cachedResponse || fetchPromise;
}
```

### Background Sync

The service worker registers sync events:

```javascript
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-time-entries') {
    event.waitUntil(syncTimeEntries());
  } else if (event.tag === 'sync-tasks') {
    event.waitUntil(syncTasks());
  }
});

async function syncTimeEntries() {
  const db = await openIndexedDB();
  const pending = await db.getAll('pendingTimeEntries');

  for (const entry of pending) {
    try {
      const response = await fetch('/api/legal/time-entries', {
        method: 'POST',
        body: JSON.stringify(entry.data),
      });

      if (response.ok) {
        await db.delete('pendingTimeEntries', entry.id);
      }
    } catch (error) {
      console.error('Sync failed:', error);
    }
  }
}
```

### Push Notifications

#### Enable Notifications

```typescript
// Request permission
const permission = await Notification.requestPermission();

if (permission === 'granted') {
  // Subscribe to push notifications
  const subscription = await registration.pushManager.subscribe({
    userVisibleOnly: true,
    applicationServerKey: publicVapidKey,
  });

  // Send subscription to server
  await fetch('/api/push/subscribe', {
    method: 'POST',
    body: JSON.stringify(subscription),
  });
}
```

#### Handle Push Events

```javascript
self.addEventListener('push', (event) => {
  const data = event.data.json();

  event.waitUntil(
    self.registration.showNotification(data.title, {
      body: data.body,
      icon: '/legal-icon-192x192.png',
      badge: '/badge-72x72.png',
      tag: data.tag,
      data: { url: data.url },
      actions: [
        { action: 'view', title: 'View' },
        { action: 'dismiss', title: 'Dismiss' },
      ],
    })
  );
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  if (event.action === 'view') {
    clients.openWindow(event.notification.data.url);
  }
});
```

---

## IndexedDB Storage

### Object Stores

LegalFlow uses 8 object stores:

#### 1. `pendingTimeEntries`
```typescript
interface PendingTimeEntry {
  id: number;              // Auto-increment
  data: TimeEntryData;     // Time entry data
  matterId: string;        // Matter ID (indexed)
  createdAt: Date;         // Created timestamp (indexed)
  synced: boolean;         // Sync status (indexed)
}
```

#### 2. `pendingTasks`
```typescript
interface PendingTask {
  id: number;
  data: TaskData;
  matterId: string;
  createdAt: Date;
  synced: boolean;
}
```

#### 3. `pendingCommunications`
```typescript
interface PendingCommunication {
  id: number;
  data: CommunicationData;
  matterId: string;
  createdAt: Date;
  synced: boolean;
}
```

#### 4. `cachedMatters`
```typescript
interface CachedMatter {
  id: string;              // UUID
  clientId: string;        // Client ID (indexed)
  status: string;          // Matter status (indexed)
  name: string;
  data: MatterData;
  updatedAt: Date;         // Last update (indexed)
}
```

#### 5. `cachedClients`
```typescript
interface CachedClient {
  id: string;
  type: string;            // Client type (indexed)
  name: string;
  data: ClientData;
  updatedAt: Date;
}
```

#### 6. `cachedDocuments`
```typescript
interface CachedDocument {
  id: string;
  matterId: string;        // Matter ID (indexed)
  type: string;            // Document type (indexed)
  name: string;
  metadata: DocumentMetadata;
  updatedAt: Date;
}
```

#### 7. `syncQueue`
```typescript
interface SyncQueueItem {
  id: number;              // Auto-increment
  type: SyncType;          // Type (indexed)
  operation: 'create' | 'update' | 'delete';
  endpoint: string;
  method: string;
  data: any;
  priority: number;        // Priority (indexed)
  status: SyncStatus;      // Status (indexed)
  retryCount: number;
  createdAt: Date;
}
```

#### 8. `userPreferences`
```typescript
interface UserPreference {
  key: string;             // Preference key
  value: any;              // Preference value
}
```

### Usage Examples

#### Store Data Offline

```typescript
import { add, getAll } from '@/lib/offline/indexedDB';

// Add time entry while offline
const timeEntry = {
  data: {
    matterId: 'matter-123',
    hours: 2.5,
    description: 'Legal research',
    date: new Date().toISOString(),
  },
  matterId: 'matter-123',
  createdAt: new Date(),
  synced: false,
};

const id = await add('pendingTimeEntries', timeEntry);
console.log('Saved offline:', id);

// Retrieve all pending entries
const pending = await getAll('pendingTimeEntries');
console.log('Pending entries:', pending.length);
```

#### Query by Index

```typescript
import { queryByIndex } from '@/lib/offline/indexedDB';

// Get all unsyncedentries
const unsynced = await queryByIndex(
  'pendingTimeEntries',
  'synced',
  false
);

// Get entries for specific matter
const matterEntries = await queryByIndex(
  'pendingTimeEntries',
  'matterId',
  'matter-123'
);
```

---

## Sync Manager

### Configuration

```typescript
import { initializeSyncManager } from '@/lib/offline/syncManager';

await initializeSyncManager({
  autoSync: true,                    // Enable automatic sync
  syncInterval: 30000,               // Sync every 30 seconds
  maxConcurrentSyncs: 3,             // Max 3 simultaneous syncs
  retryDelay: 1000,                  // Base retry delay: 1s
  maxRetryDelay: 300000,             // Max retry delay: 5min
  conflictStrategy: {
    strategy: 'client-wins',         // Conflict resolution
  },
  onSyncStart: (item) => {
    console.log('Sync started:', item);
  },
  onSyncComplete: (result) => {
    console.log('Sync complete:', result);
    toast.success('Data synced successfully');
  },
  onSyncError: (item, error) => {
    console.error('Sync error:', error);
    toast.error('Sync failed - will retry');
  },
  onConflict: (item, conflictData) => {
    console.warn('Conflict detected:', item);
    // Show conflict resolution UI
  },
});
```

### Add Items to Queue

```typescript
import { addToSyncQueue } from '@/lib/offline/syncManager';

// Queue time entry creation
await addToSyncQueue({
  type: 'timeEntry',
  operation: 'create',
  endpoint: '/api/legal/time-entries',
  method: 'POST',
  data: timeEntryData,
  priority: 10,              // Higher = sooner
  maxRetries: 5,
  localId: 'temp-123',       // For optimistic updates
});
```

### Monitor Sync Status

```typescript
import { getSyncStats } from '@/lib/offline/syncManager';

const stats = await getSyncStats();
console.log('Sync statistics:', {
  pending: stats.totalPending,
  processing: stats.totalProcessing,
  completed: stats.totalCompleted,
  failed: stats.totalFailed,
  conflicts: stats.totalConflicts,
  lastSync: stats.lastSyncAt,
  nextSync: stats.nextSyncAt,
});
```

### Conflict Resolution

#### Automatic Strategies

**1. Client Wins**
```typescript
{
  conflictStrategy: {
    strategy: 'client-wins'
  }
}
// Client data overwrites server data
```

**2. Server Wins**
```typescript
{
  conflictStrategy: {
    strategy: 'server-wins'
  }
}
// Server data overwrites client data
```

**3. Merge**
```typescript
{
  conflictStrategy: {
    strategy: 'merge',
    mergeFunction: (client, server) => {
      return {
        ...server,
        ...client,
        // Custom merge logic
        updatedAt: new Date(),
      };
    },
  }
}
```

**4. Manual Resolution**
```typescript
{
  conflictStrategy: {
    strategy: 'manual'
  },
  onConflict: (item, conflictData) => {
    // Show UI for user to choose
    showConflictDialog({
      client: item.data,
      server: conflictData,
      onResolve: async (resolution) => {
        await resolveConflict(item.id, resolution);
      },
    });
  },
}
```

#### Resolve Conflicts Manually

```typescript
import { getSyncManager } from '@/lib/offline/syncManager';

const manager = getSyncManager();

// Get conflicted items
const conflicts = await manager.getQueueItems('conflict');

// Resolve with client data
await manager.resolveConflict(conflicts[0].id, 'client');

// Resolve with server data
await manager.resolveConflict(conflicts[0].id, 'server');

// Resolve with merged data
await manager.resolveConflict(conflicts[0].id, mergedData);
```

---

## User Guide

### Installing the App

1. Open LegalFlow in your browser
2. Look for install prompt or use browser menu
3. Click "Install" or "Add to Home Screen"
4. App launches in standalone window

### Using Offline

#### Viewing Data

- Navigate to Matters, Clients, Documents normally
- Cached data loads instantly
- Offline indicator shows at top of screen

#### Creating Content

1. Create time entry, task, or note as usual
2. Data saves to local storage
3. Yellow sync indicator appears
4. When online, data syncs automatically

#### Checking Sync Status

- Click sync indicator in header
- View pending, syncing, and completed items
- Retry failed syncs manually if needed

### Managing Storage

#### Clear Cache

```typescript
// Clear completed syncs
import { clearCompletedSyncs } from '@/lib/offline/syncManager';

await clearCompletedSyncs();
```

#### Clear All Offline Data

```typescript
// Clear IndexedDB
import { clear } from '@/lib/offline/indexedDB';

await clear('pendingTimeEntries');
await clear('cachedMatters');
// etc.
```

#### Check Storage Usage

```javascript
// Check quota
if ('storage' in navigator && 'estimate' in navigator.storage) {
  const estimate = await navigator.storage.estimate();
  console.log(`Used: ${estimate.usage} bytes`);
  console.log(`Quota: ${estimate.quota} bytes`);
  console.log(`Percent: ${(estimate.usage / estimate.quota * 100).toFixed(2)}%`);
}
```

---

## Developer Guide

### Registering Service Worker

```typescript
// main.tsx or App.tsx
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register(
        '/service-worker.js',
        { scope: '/' }
      );

      console.log('Service Worker registered:', registration.scope);

      // Listen for updates
      registration.addEventListener('updatefound', () => {
        const newWorker = registration.installing;

        newWorker?.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            // New version available
            showUpdateNotification();
          }
        });
      });
    } catch (error) {
      console.error('Service Worker registration failed:', error);
    }
  });
}
```

### Using Offline Hook

```typescript
import { useOfflineData } from '@/hooks/legal/useOfflineData';

function MattersList() {
  const {
    data: matters,
    isOffline,
    isPending,
    syncStatus,
    refreshData,
  } = useOfflineData({
    storeName: 'cachedMatters',
    apiEndpoint: '/api/legal/matters',
    refetchInterval: 60000, // 1 minute
  });

  return (
    <div>
      {isOffline && <OfflineBanner />}
      {isPending && <SyncIndicator count={syncStatus.totalPending} />}

      <MatterList matters={matters} />

      <button onClick={refreshData}>Refresh</button>
    </div>
  );
}
```

### Creating Offline-First Components

```typescript
import { useState, useEffect } from 'react';
import { add } from '@/lib/offline/indexedDB';
import { addToSyncQueue } from '@/lib/offline/syncManager';

function CreateTimeEntry({ matterId }) {
  const [hours, setHours] = useState(0);
  const [description, setDescription] = useState('');
  const [isOnline, setIsOnline] = useState(navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const timeEntry = {
      matterId,
      hours,
      description,
      date: new Date().toISOString(),
      userId: currentUserId,
    };

    if (isOnline) {
      // Online: Send directly to API
      const response = await fetch('/api/legal/time-entries', {
        method: 'POST',
        body: JSON.stringify(timeEntry),
      });

      if (response.ok) {
        toast.success('Time entry saved');
      }
    } else {
      // Offline: Store locally and queue for sync
      const localId = `temp-${Date.now()}`;

      await add('pendingTimeEntries', {
        id: localId,
        data: timeEntry,
        matterId,
        createdAt: new Date(),
        synced: false,
      });

      await addToSyncQueue({
        type: 'timeEntry',
        operation: 'create',
        endpoint: '/api/legal/time-entries',
        method: 'POST',
        data: timeEntry,
        priority: 10,
        maxRetries: 5,
        localId,
      });

      toast.info('Saved offline - will sync when online');
    }

    // Reset form
    setHours(0);
    setDescription('');
  };

  return (
    <form onSubmit={handleSubmit}>
      {!isOnline && (
        <div className="offline-notice">
          <AlertCircle /> Working offline - changes will sync automatically
        </div>
      )}

      <input
        type="number"
        value={hours}
        onChange={(e) => setHours(Number(e.target.value))}
        placeholder="Hours"
        step="0.1"
      />

      <textarea
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        placeholder="Description"
      />

      <button type="submit">
        {isOnline ? 'Save Time Entry' : 'Save Offline'}
      </button>
    </form>
  );
}
```

---

## Troubleshooting

### Service Worker Not Registering

**Issue**: Service worker registration fails

**Solutions**:
1. **Check HTTPS**: Service workers require HTTPS (except localhost)
2. **Check scope**: Ensure scope matches your app path
3. **Check console**: Look for specific error messages
4. **Hard refresh**: Ctrl+Shift+R (Windows) or Cmd+Shift+R (Mac)

```typescript
// Debug registration
navigator.serviceWorker.register('/service-worker.js')
  .then((reg) => console.log('✓ Registered:', reg))
  .catch((err) => console.error('✗ Failed:', err));
```

### Data Not Syncing

**Issue**: Offline data not syncing when back online

**Solutions**:
1. **Check sync manager**: Ensure it's initialized
2. **Check console**: Look for sync errors
3. **Retry manually**: Use retry failed syncs function
4. **Check network**: Ensure API is accessible

```typescript
// Debug sync status
import { getSyncStats, retryFailedSyncs } from '@/lib/offline/syncManager';

const stats = await getSyncStats();
console.log('Sync stats:', stats);

if (stats.totalFailed > 0) {
  await retryFailedSyncs();
}
```

### Quota Exceeded

**Issue**: Storage quota exceeded error

**Solutions**:
1. **Clear completed**: Remove synced items
2. **Clear old cache**: Remove expired cache entries
3. **Request persistent storage**: Ask for persistent quota

```typescript
// Clear completed syncs
import { clearCompletedSyncs } from '@/lib/offline/syncManager';
await clearCompletedSyncs();

// Request persistent storage
if ('storage' in navigator && 'persist' in navigator.storage) {
  const persistent = await navigator.storage.persist();
  console.log('Persistent storage:', persistent);
}
```

### Update Not Installing

**Issue**: New version available but not installing

**Solutions**:
1. **Skip waiting**: Force new worker to activate
2. **Unregister old**: Remove old service worker
3. **Clear cache**: Delete old caches

```typescript
// In service worker: skip waiting
self.addEventListener('install', (event) => {
  self.skipWaiting(); // Take control immediately
});

// In app: force update
registration.addEventListener('updatefound', () => {
  const newWorker = registration.installing;

  newWorker?.addEventListener('statechange', () => {
    if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
      // Show update notification
      showUpdatePrompt({
        onUpdate: () => {
          newWorker.postMessage({ type: 'SKIP_WAITING' });
          window.location.reload();
        },
      });
    }
  });
});
```

### Conflicts Not Resolving

**Issue**: Sync conflicts not being resolved

**Solutions**:
1. **Check strategy**: Ensure conflict strategy is set
2. **Manual resolution**: Resolve conflicts manually
3. **Check callback**: Ensure onConflict handler is working

```typescript
// Set conflict strategy
import { getSyncManager } from '@/lib/offline/syncManager';

const manager = getSyncManager();
manager.configure({
  conflictStrategy: {
    strategy: 'manual',
    onConflict: (item, conflictData) => {
      console.log('Conflict:', item, conflictData);
      // Show resolution UI
    },
  },
});

// Resolve manually
const conflicts = await manager.getQueueItems('conflict');
for (const conflict of conflicts) {
  await manager.resolveConflict(conflict.id, 'client'); // or 'server'
}
```

---

## Best Practices

### 1. Cache Strategy Selection

```typescript
// Static assets: Cache-first
fetch('/logo.png')         → cacheFirstStrategy

// API calls: Network-first
fetch('/api/matters')      → networkFirstStrategy

// JS/CSS: Stale-while-revalidate
fetch('/bundle.js')        → staleWhileRevalidate
```

### 2. Optimistic Updates

```typescript
// Update UI immediately, sync in background
async function createTimeEntry(data) {
  const tempId = `temp-${Date.now()}`;

  // 1. Update UI immediately
  setTimeEntries((prev) => [...prev, { id: tempId, ...data }]);

  // 2. Queue for sync
  await addToSyncQueue({
    type: 'timeEntry',
    operation: 'create',
    endpoint: '/api/legal/time-entries',
    method: 'POST',
    data,
    localId: tempId,
    onComplete: (serverId) => {
      // 3. Update UI with server ID
      setTimeEntries((prev) =>
        prev.map((entry) => (entry.id === tempId ? { ...entry, id: serverId } : entry))
      );
    },
  });
}
```

### 3. Error Handling

```typescript
// Always handle offline errors gracefully
async function fetchMatters() {
  try {
    const response = await fetch('/api/legal/matters');
    if (!response.ok) throw new Error('API error');
    return await response.json();
  } catch (error) {
    if (!navigator.onLine) {
      // Offline: Load from cache
      const cached = await getAll('cachedMatters');
      toast.info('Showing cached data - will update when online');
      return cached;
    } else {
      // Online but API error
      toast.error('Failed to load matters');
      throw error;
    }
  }
}
```

### 4. User Feedback

```typescript
// Always show sync status to users
function SyncIndicator() {
  const [stats, setStats] = useState(null);

  useEffect(() => {
    const interval = setInterval(async () => {
      const newStats = await getSyncStats();
      setStats(newStats);
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  if (!stats || stats.totalPending === 0) return null;

  return (
    <div className="sync-indicator">
      <Spinner />
      Syncing {stats.totalPending} items...
    </div>
  );
}
```

---

## Version History

- **v2.0.0** (2026-01-04): Complete PWA implementation with offline-first architecture
- **v1.0.0** (2025-XX-XX): Initial LegalFlow release

---

**Support**: For issues or questions, contact support@legalflow.com

**Documentation**: https://docs.legalflow.com/pwa

**GitHub**: https://github.com/legalflow/app
