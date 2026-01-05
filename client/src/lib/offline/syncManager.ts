/**
 * LegalFlow - Offline Sync Manager
 * Handles background synchronization of offline data to the server
 *
 * Features:
 * - Background sync queue processing
 * - Retry logic with exponential backoff
 * - Conflict resolution strategies
 * - Integration with Service Worker Background Sync API
 * - Optimistic updates
 * - Status tracking and notifications
 */

import { getDB } from './indexedDB';
import type { LegalFlowDB } from './indexedDB';

// ============================================================================
// TYPES
// ============================================================================

export interface SyncQueueItem {
  id?: number;
  type: SyncType;
  operation: SyncOperation;
  endpoint: string;
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  data?: any;
  priority: number;
  retryCount: number;
  maxRetries: number;
  status: SyncStatus;
  createdAt: Date;
  lastAttemptAt?: Date;
  error?: string;
  localId?: string; // For optimistic updates
  serverId?: string; // Server ID after successful sync
}

export type SyncType =
  | 'timeEntry'
  | 'task'
  | 'communication'
  | 'document'
  | 'matter'
  | 'client'
  | 'generic';

export type SyncOperation = 'create' | 'update' | 'delete';

export type SyncStatus = 'pending' | 'processing' | 'completed' | 'failed' | 'conflict';

export interface SyncResult {
  success: boolean;
  item: SyncQueueItem;
  serverId?: string;
  error?: string;
  conflictData?: any;
}

export interface SyncStats {
  totalPending: number;
  totalProcessing: number;
  totalCompleted: number;
  totalFailed: number;
  totalConflicts: number;
  lastSyncAt?: Date;
  nextSyncAt?: Date;
}

export interface ConflictResolutionStrategy {
  strategy: 'client-wins' | 'server-wins' | 'merge' | 'manual';
  mergeFunction?: (client: any, server: any) => any;
}

export interface SyncManagerConfig {
  autoSync: boolean;
  syncInterval: number; // milliseconds
  maxConcurrentSyncs: number;
  retryDelay: number; // base delay for exponential backoff
  maxRetryDelay: number;
  conflictStrategy: ConflictResolutionStrategy;
  onSyncStart?: (item: SyncQueueItem) => void;
  onSyncComplete?: (result: SyncResult) => void;
  onSyncError?: (item: SyncQueueItem, error: Error) => void;
  onConflict?: (item: SyncQueueItem, conflictData: any) => void;
}

// ============================================================================
// DEFAULT CONFIGURATION
// ============================================================================

const DEFAULT_CONFIG: SyncManagerConfig = {
  autoSync: true,
  syncInterval: 30000, // 30 seconds
  maxConcurrentSyncs: 3,
  retryDelay: 1000, // 1 second
  maxRetryDelay: 300000, // 5 minutes
  conflictStrategy: {
    strategy: 'client-wins',
  },
};

// ============================================================================
// SYNC MANAGER CLASS
// ============================================================================

export class SyncManager {
  private db: LegalFlowDB;
  private config: SyncManagerConfig;
  private syncInterval: NodeJS.Timeout | null = null;
  private activeSyncs: Set<number> = new Set();
  private isOnline: boolean = navigator.onLine;
  private serviceWorkerRegistration: ServiceWorkerRegistration | null = null;

  constructor(config: Partial<SyncManagerConfig> = {}) {
    this.db = getDB();
    this.config = { ...DEFAULT_CONFIG, ...config };

    // Listen for online/offline events
    window.addEventListener('online', this.handleOnline.bind(this));
    window.addEventListener('offline', this.handleOffline.bind(this));

    // Listen for Service Worker messages
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', this.handleServiceWorkerMessage.bind(this));
    }

    // Start auto-sync if enabled
    if (this.config.autoSync && this.isOnline) {
      this.startAutoSync();
    }
  }

  // ==========================================================================
  // LIFECYCLE METHODS
  // ==========================================================================

  /**
   * Initialize the sync manager
   */
  async initialize(): Promise<void> {
    await this.db.open();

    // Register for background sync if supported
    if ('serviceWorker' in navigator && 'SyncManager' in window) {
      try {
        const registration = await navigator.serviceWorker.ready;
        this.serviceWorkerRegistration = registration;
        console.log('[SyncManager] Service Worker registered for background sync');
      } catch (error) {
        console.error('[SyncManager] Failed to register Service Worker:', error);
      }
    }

    // Process any pending items
    if (this.isOnline) {
      await this.processPendingQueue();
    }
  }

  /**
   * Start automatic sync interval
   */
  startAutoSync(): void {
    if (this.syncInterval) {
      return; // Already started
    }

    console.log('[SyncManager] Starting auto-sync');
    this.syncInterval = setInterval(() => {
      if (this.isOnline) {
        this.processPendingQueue();
      }
    }, this.config.syncInterval);
  }

  /**
   * Stop automatic sync interval
   */
  stopAutoSync(): void {
    if (this.syncInterval) {
      console.log('[SyncManager] Stopping auto-sync');
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
  }

  /**
   * Cleanup resources
   */
  destroy(): void {
    this.stopAutoSync();
    window.removeEventListener('online', this.handleOnline.bind(this));
    window.removeEventListener('offline', this.handleOffline.bind(this));
  }

  // ==========================================================================
  // QUEUE MANAGEMENT
  // ==========================================================================

  /**
   * Add item to sync queue
   */
  async addToQueue(item: Omit<SyncQueueItem, 'id' | 'createdAt' | 'status' | 'retryCount'>): Promise<number> {
    const queueItem: Omit<SyncQueueItem, 'id'> = {
      ...item,
      retryCount: 0,
      status: 'pending',
      createdAt: new Date(),
    };

    const id = await this.db.add<SyncQueueItem>('syncQueue', queueItem as SyncQueueItem);
    console.log(`[SyncManager] Added item to queue:`, id, item.type, item.operation);

    // Register for background sync if supported
    if (this.serviceWorkerRegistration && 'sync' in this.serviceWorkerRegistration) {
      try {
        await this.serviceWorkerRegistration.sync.register(`sync-${item.type}`);
        console.log(`[SyncManager] Registered background sync: sync-${item.type}`);
      } catch (error) {
        console.error('[SyncManager] Background sync registration failed:', error);
      }
    }

    // Try to sync immediately if online
    if (this.isOnline) {
      this.processPendingQueue();
    }

    return id as number;
  }

  /**
   * Get all items from sync queue
   */
  async getQueueItems(status?: SyncStatus): Promise<SyncQueueItem[]> {
    if (status) {
      return await this.db.queryByIndex<SyncQueueItem>('syncQueue', 'status', status);
    }
    return await this.db.getAll<SyncQueueItem>('syncQueue');
  }

  /**
   * Get sync queue statistics
   */
  async getStats(): Promise<SyncStats> {
    const allItems = await this.db.getAll<SyncQueueItem>('syncQueue');

    const pending = allItems.filter((i) => i.status === 'pending').length;
    const processing = allItems.filter((i) => i.status === 'processing').length;
    const completed = allItems.filter((i) => i.status === 'completed').length;
    const failed = allItems.filter((i) => i.status === 'failed').length;
    const conflicts = allItems.filter((i) => i.status === 'conflict').length;

    const completedItems = allItems.filter((i) => i.status === 'completed');
    const lastSyncAt = completedItems.length > 0
      ? new Date(Math.max(...completedItems.map((i) => i.lastAttemptAt?.getTime() || 0)))
      : undefined;

    return {
      totalPending: pending,
      totalProcessing: processing,
      totalCompleted: completed,
      totalFailed: failed,
      totalConflicts: conflicts,
      lastSyncAt,
      nextSyncAt: this.syncInterval ? new Date(Date.now() + this.config.syncInterval) : undefined,
    };
  }

  /**
   * Clear completed items from queue
   */
  async clearCompleted(): Promise<void> {
    const completed = await this.db.queryByIndex<SyncQueueItem>('syncQueue', 'status', 'completed');
    const keys = completed.map((item) => item.id!);
    await this.db.bulkDelete('syncQueue', keys);
    console.log(`[SyncManager] Cleared ${keys.length} completed items`);
  }

  /**
   * Retry failed items
   */
  async retryFailed(): Promise<void> {
    const failed = await this.db.queryByIndex<SyncQueueItem>('syncQueue', 'status', 'failed');

    for (const item of failed) {
      if (item.retryCount < item.maxRetries) {
        await this.db.update<SyncQueueItem>('syncQueue', item.id!, {
          status: 'pending',
          error: undefined,
        });
      }
    }

    console.log(`[SyncManager] Reset ${failed.length} failed items to pending`);

    if (this.isOnline) {
      await this.processPendingQueue();
    }
  }

  // ==========================================================================
  // SYNC PROCESSING
  // ==========================================================================

  /**
   * Process pending items in the queue
   */
  async processPendingQueue(): Promise<void> {
    if (!this.isOnline) {
      console.log('[SyncManager] Offline - skipping sync');
      return;
    }

    // Get pending items sorted by priority (higher first) and creation date (older first)
    const pending = await this.db.queryByIndex<SyncQueueItem>('syncQueue', 'status', 'pending');

    if (pending.length === 0) {
      return;
    }

    // Sort by priority (descending) and createdAt (ascending)
    const sorted = pending.sort((a, b) => {
      if (a.priority !== b.priority) {
        return b.priority - a.priority;
      }
      return a.createdAt.getTime() - b.createdAt.getTime();
    });

    console.log(`[SyncManager] Processing ${sorted.length} pending items`);

    // Process items up to max concurrent limit
    const itemsToProcess = sorted.slice(0, this.config.maxConcurrentSyncs - this.activeSyncs.size);

    const syncPromises = itemsToProcess.map((item) => this.syncItem(item));
    await Promise.allSettled(syncPromises);
  }

  /**
   * Sync a single item
   */
  private async syncItem(item: SyncQueueItem): Promise<SyncResult> {
    if (this.activeSyncs.has(item.id!)) {
      return { success: false, item, error: 'Already syncing' };
    }

    this.activeSyncs.add(item.id!);

    // Update status to processing
    await this.db.update<SyncQueueItem>('syncQueue', item.id!, {
      status: 'processing',
      lastAttemptAt: new Date(),
    });

    // Notify start callback
    if (this.config.onSyncStart) {
      this.config.onSyncStart(item);
    }

    try {
      // Make API request
      const response = await fetch(item.endpoint, {
        method: item.method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: item.data ? JSON.stringify(item.data) : undefined,
      });

      if (!response.ok) {
        // Handle HTTP errors
        if (response.status === 409) {
          // Conflict detected
          const conflictData = await response.json();
          return await this.handleConflict(item, conflictData);
        }

        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      // Success - get server response
      const serverData = await response.json();
      const serverId = serverData.id || serverData.data?.id;

      // Update item status
      await this.db.update<SyncQueueItem>('syncQueue', item.id!, {
        status: 'completed',
        serverId,
      });

      // Update corresponding pending store if applicable
      await this.updatePendingStore(item, serverId);

      const result: SyncResult = {
        success: true,
        item,
        serverId,
      };

      // Notify complete callback
      if (this.config.onSyncComplete) {
        this.config.onSyncComplete(result);
      }

      console.log(`[SyncManager] Synced item:`, item.id, item.type, item.operation);

      this.activeSyncs.delete(item.id!);
      return result;
    } catch (error) {
      // Handle errors
      console.error(`[SyncManager] Sync failed:`, item.id, error);

      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      const newRetryCount = item.retryCount + 1;

      if (newRetryCount >= item.maxRetries) {
        // Max retries reached - mark as failed
        await this.db.update<SyncQueueItem>('syncQueue', item.id!, {
          status: 'failed',
          retryCount: newRetryCount,
          error: errorMessage,
        });

        // Notify error callback
        if (this.config.onSyncError) {
          this.config.onSyncError(item, error as Error);
        }
      } else {
        // Schedule retry with exponential backoff
        const delay = this.calculateBackoffDelay(newRetryCount);

        await this.db.update<SyncQueueItem>('syncQueue', item.id!, {
          status: 'pending',
          retryCount: newRetryCount,
          error: errorMessage,
        });

        console.log(`[SyncManager] Retry ${newRetryCount}/${item.maxRetries} in ${delay}ms`);

        // Schedule retry
        setTimeout(() => {
          if (this.isOnline) {
            this.syncItem(item);
          }
        }, delay);
      }

      const result: SyncResult = {
        success: false,
        item,
        error: errorMessage,
      };

      this.activeSyncs.delete(item.id!);
      return result;
    }
  }

  // ==========================================================================
  // CONFLICT RESOLUTION
  // ==========================================================================

  /**
   * Handle sync conflict
   */
  private async handleConflict(item: SyncQueueItem, conflictData: any): Promise<SyncResult> {
    console.log('[SyncManager] Conflict detected:', item.id, conflictData);

    const strategy = this.config.conflictStrategy.strategy;

    if (strategy === 'client-wins') {
      // Force update on server
      const response = await fetch(item.endpoint, {
        method: item.method,
        headers: {
          'Content-Type': 'application/json',
          'X-Conflict-Resolution': 'client-wins',
        },
        body: item.data ? JSON.stringify(item.data) : undefined,
      });

      if (response.ok) {
        const serverData = await response.json();
        await this.db.update<SyncQueueItem>('syncQueue', item.id!, {
          status: 'completed',
          serverId: serverData.id,
        });

        return { success: true, item, serverId: serverData.id };
      }
    } else if (strategy === 'server-wins') {
      // Accept server data
      await this.db.update<SyncQueueItem>('syncQueue', item.id!, {
        status: 'completed',
        serverId: conflictData.id,
      });

      // Update local data with server data
      await this.updatePendingStore(item, conflictData.id, conflictData);

      return { success: true, item, serverId: conflictData.id };
    } else if (strategy === 'merge' && this.config.conflictStrategy.mergeFunction) {
      // Merge client and server data
      const merged = this.config.conflictStrategy.mergeFunction(item.data, conflictData);

      const response = await fetch(item.endpoint, {
        method: item.method,
        headers: {
          'Content-Type': 'application/json',
          'X-Conflict-Resolution': 'merge',
        },
        body: JSON.stringify(merged),
      });

      if (response.ok) {
        const serverData = await response.json();
        await this.db.update<SyncQueueItem>('syncQueue', item.id!, {
          status: 'completed',
          serverId: serverData.id,
        });

        return { success: true, item, serverId: serverData.id };
      }
    } else {
      // Manual resolution required
      await this.db.update<SyncQueueItem>('syncQueue', item.id!, {
        status: 'conflict',
      });

      // Notify conflict callback
      if (this.config.onConflict) {
        this.config.onConflict(item, conflictData);
      }

      return { success: false, item, conflictData };
    }

    // Default to conflict status
    await this.db.update<SyncQueueItem>('syncQueue', item.id!, {
      status: 'conflict',
    });

    return { success: false, item, conflictData };
  }

  /**
   * Resolve conflict manually
   */
  async resolveConflict(itemId: number, resolution: 'client' | 'server' | any): Promise<void> {
    const item = await this.db.get<SyncQueueItem>('syncQueue', itemId);

    if (!item || item.status !== 'conflict') {
      throw new Error('Item not found or not in conflict state');
    }

    if (resolution === 'client') {
      // Use client data
      await this.db.update<SyncQueueItem>('syncQueue', itemId, {
        status: 'pending',
      });
      await this.syncItem(item);
    } else if (resolution === 'server') {
      // Accept server data
      await this.db.update<SyncQueueItem>('syncQueue', itemId, {
        status: 'completed',
      });
    } else {
      // Use custom merged data
      await this.db.update<SyncQueueItem>('syncQueue', itemId, {
        data: resolution,
        status: 'pending',
      });
      await this.syncItem(item);
    }
  }

  // ==========================================================================
  // HELPER METHODS
  // ==========================================================================

  /**
   * Calculate exponential backoff delay
   */
  private calculateBackoffDelay(retryCount: number): number {
    const delay = this.config.retryDelay * Math.pow(2, retryCount - 1);
    return Math.min(delay, this.config.maxRetryDelay);
  }

  /**
   * Update pending store after successful sync
   */
  private async updatePendingStore(
    item: SyncQueueItem,
    serverId?: string,
    serverData?: any
  ): Promise<void> {
    try {
      const storeMap: Record<SyncType, string> = {
        timeEntry: 'pendingTimeEntries',
        task: 'pendingTasks',
        communication: 'pendingCommunications',
        document: 'cachedDocuments',
        matter: 'cachedMatters',
        client: 'cachedClients',
        generic: 'syncQueue',
      };

      const storeName = storeMap[item.type];

      if (!storeName || !item.localId) {
        return;
      }

      if (item.operation === 'create' && serverId) {
        // Remove from pending store after successful creation
        await this.db.delete(storeName, item.localId);
      } else if (item.operation === 'update' && serverData) {
        // Update cached data with server data
        await this.db.put(storeName, { ...serverData, id: serverId || item.localId });
      } else if (item.operation === 'delete') {
        // Remove from cache
        await this.db.delete(storeName, item.localId);
      }
    } catch (error) {
      console.error('[SyncManager] Failed to update pending store:', error);
    }
  }

  /**
   * Handle online event
   */
  private handleOnline(): void {
    console.log('[SyncManager] Connection restored');
    this.isOnline = true;

    if (this.config.autoSync) {
      this.startAutoSync();
    }

    // Process pending queue immediately
    this.processPendingQueue();
  }

  /**
   * Handle offline event
   */
  private handleOffline(): void {
    console.log('[SyncManager] Connection lost');
    this.isOnline = false;
    this.stopAutoSync();
  }

  /**
   * Handle Service Worker messages
   */
  private handleServiceWorkerMessage(event: MessageEvent): void {
    const { type, data } = event.data;

    if (type === 'SYNC_SUCCESS') {
      console.log('[SyncManager] Service Worker sync success:', data);
    } else if (type === 'SYNC_STARTED') {
      console.log('[SyncManager] Service Worker sync started:', data);
    }
  }
}

// ============================================================================
// SINGLETON INSTANCE
// ============================================================================

let syncManagerInstance: SyncManager | null = null;

export const getSyncManager = (config?: Partial<SyncManagerConfig>): SyncManager => {
  if (!syncManagerInstance) {
    syncManagerInstance = new SyncManager(config);
  }
  return syncManagerInstance;
};

export const initializeSyncManager = async (config?: Partial<SyncManagerConfig>): Promise<SyncManager> => {
  const manager = getSyncManager(config);
  await manager.initialize();
  return manager;
};

// ============================================================================
// CONVENIENCE FUNCTIONS
// ============================================================================

export const addToSyncQueue = (item: Omit<SyncQueueItem, 'id' | 'createdAt' | 'status' | 'retryCount'>) =>
  getSyncManager().addToQueue(item);

export const getSyncStats = () => getSyncManager().getStats();

export const clearCompletedSyncs = () => getSyncManager().clearCompleted();

export const retryFailedSyncs = () => getSyncManager().retryFailed();

export const processSyncQueue = () => getSyncManager().processPendingQueue();

export default SyncManager;
