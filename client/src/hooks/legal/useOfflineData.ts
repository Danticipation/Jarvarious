/**
 * LegalFlow - Offline-First Data Hooks
 * React hooks for offline-first data fetching and synchronization
 *
 * Features:
 * - Automatic caching to IndexedDB
 * - Network status detection
 * - Optimistic updates
 * - Sync status tracking
 * - Retry logic
 * - Cache invalidation
 */

import { useState, useEffect, useCallback, useRef } from 'react';
import { getDB } from '@/lib/offline/indexedDB';
import { getSyncManager, addToSyncQueue } from '@/lib/offline/syncManager';
import type { SyncType, SyncOperation, SyncQueueItem } from '@/lib/offline/syncManager';

// ============================================================================
// TYPES
// ============================================================================

export interface UseOfflineDataOptions<T> {
  endpoint: string;
  cacheKey: string;
  storeName?: string;
  syncType?: SyncType;
  cacheTTL?: number; // milliseconds
  refetchOnMount?: boolean;
  refetchOnReconnect?: boolean;
  optimisticUpdate?: boolean;
  onSuccess?: (data: T) => void;
  onError?: (error: Error) => void;
  enabled?: boolean;
}

export interface UseOfflineDataResult<T> {
  data: T | null;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  isOffline: boolean;
  isSyncing: boolean;
  lastFetchedAt: Date | null;
  refetch: () => Promise<void>;
  invalidate: () => Promise<void>;
}

export interface UseMutationOptions<TData, TVariables> {
  endpoint: string;
  method: 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  syncType: SyncType;
  operation: SyncOperation;
  optimistic?: boolean;
  priority?: number;
  maxRetries?: number;
  onSuccess?: (data: TData) => void;
  onError?: (error: Error) => void;
  onMutate?: (variables: TVariables) => void | Promise<void>;
}

export interface UseMutationResult<TData, TVariables> {
  mutate: (variables: TVariables) => Promise<TData | null>;
  mutateAsync: (variables: TVariables) => Promise<TData>;
  isLoading: boolean;
  isError: boolean;
  error: Error | null;
  data: TData | null;
  reset: () => void;
}

export interface NetworkStatus {
  isOnline: boolean;
  isSyncing: boolean;
  pendingCount: number;
  failedCount: number;
  lastSyncAt: Date | null;
}

// ============================================================================
// OFFLINE DATA HOOK
// ============================================================================

/**
 * Hook for offline-first data fetching
 *
 * @example
 * const { data, isLoading, refetch } = useOfflineData<Matter[]>({
 *   endpoint: '/api/legal/matters',
 *   cacheKey: 'matters',
 *   storeName: 'cachedMatters',
 *   syncType: 'matter',
 *   cacheTTL: 300000, // 5 minutes
 * });
 */
export function useOfflineData<T = any>(options: UseOfflineDataOptions<T>): UseOfflineDataResult<T> {
  const {
    endpoint,
    cacheKey,
    storeName = 'cachedData',
    syncType = 'generic',
    cacheTTL = 300000, // 5 minutes default
    refetchOnMount = true,
    refetchOnReconnect = true,
    optimisticUpdate = false,
    onSuccess,
    onError,
    enabled = true,
  } = options;

  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isError, setIsError] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);
  const [isOffline, setIsOffline] = useState<boolean>(!navigator.onLine);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [lastFetchedAt, setLastFetchedAt] = useState<Date | null>(null);

  const abortControllerRef = useRef<AbortController | null>(null);
  const db = getDB();

  /**
   * Fetch data from cache
   */
  const fetchFromCache = useCallback(async (): Promise<T | null> => {
    try {
      const cached = await db.get<{ data: T; timestamp: Date }>(storeName, cacheKey);

      if (cached) {
        const age = Date.now() - new Date(cached.timestamp).getTime();

        if (age < cacheTTL) {
          console.log('[useOfflineData] Using cached data:', cacheKey);
          setLastFetchedAt(new Date(cached.timestamp));
          return cached.data;
        } else {
          console.log('[useOfflineData] Cache expired:', cacheKey);
        }
      }

      return null;
    } catch (err) {
      console.error('[useOfflineData] Cache read error:', err);
      return null;
    }
  }, [db, storeName, cacheKey, cacheTTL]);

  /**
   * Save data to cache
   */
  const saveToCache = useCallback(
    async (fetchedData: T): Promise<void> => {
      try {
        await db.put(storeName, {
          id: cacheKey,
          data: fetchedData,
          timestamp: new Date(),
        });
        console.log('[useOfflineData] Data cached:', cacheKey);
      } catch (err) {
        console.error('[useOfflineData] Cache write error:', err);
      }
    },
    [db, storeName, cacheKey]
  );

  /**
   * Fetch data from network
   */
  const fetchFromNetwork = useCallback(async (): Promise<T | null> => {
    try {
      abortControllerRef.current = new AbortController();

      const response = await fetch(endpoint, {
        signal: abortControllerRef.current.signal,
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const fetchedData = await response.json();

      // Save to cache
      await saveToCache(fetchedData);

      setLastFetchedAt(new Date());
      return fetchedData;
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        console.log('[useOfflineData] Fetch aborted:', cacheKey);
        return null;
      }

      throw err;
    }
  }, [endpoint, cacheKey, saveToCache]);

  /**
   * Fetch data (cache-first, then network)
   */
  const fetchData = useCallback(async (): Promise<void> => {
    if (!enabled) {
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    setIsError(false);
    setError(null);

    try {
      // Try cache first
      const cachedData = await fetchFromCache();

      if (cachedData) {
        setData(cachedData);
        setIsLoading(false);

        if (onSuccess) {
          onSuccess(cachedData);
        }

        // Still try to fetch from network in background if online
        if (navigator.onLine) {
          fetchFromNetwork()
            .then((networkData) => {
              if (networkData) {
                setData(networkData);
                if (onSuccess) {
                  onSuccess(networkData);
                }
              }
            })
            .catch((err) => {
              // Silently fail background refresh
              console.error('[useOfflineData] Background refresh failed:', err);
            });
        }

        return;
      }

      // No cache, fetch from network
      if (navigator.onLine) {
        const networkData = await fetchFromNetwork();

        if (networkData) {
          setData(networkData);
          setIsLoading(false);

          if (onSuccess) {
            onSuccess(networkData);
          }
        }
      } else {
        // Offline and no cache
        throw new Error('No cached data available and currently offline');
      }
    } catch (err) {
      const errorObj = err instanceof Error ? err : new Error('Unknown error');
      console.error('[useOfflineData] Fetch error:', errorObj);

      setIsError(true);
      setError(errorObj);
      setIsLoading(false);

      if (onError) {
        onError(errorObj);
      }
    }
  }, [enabled, fetchFromCache, fetchFromNetwork, onSuccess, onError]);

  /**
   * Refetch data
   */
  const refetch = useCallback(async (): Promise<void> => {
    await fetchData();
  }, [fetchData]);

  /**
   * Invalidate cache
   */
  const invalidate = useCallback(async (): Promise<void> => {
    try {
      await db.delete(storeName, cacheKey);
      console.log('[useOfflineData] Cache invalidated:', cacheKey);
      await fetchData();
    } catch (err) {
      console.error('[useOfflineData] Cache invalidation error:', err);
    }
  }, [db, storeName, cacheKey, fetchData]);

  /**
   * Handle online/offline events
   */
  useEffect(() => {
    const handleOnline = () => {
      console.log('[useOfflineData] Connection restored');
      setIsOffline(false);

      if (refetchOnReconnect) {
        fetchData();
      }
    };

    const handleOffline = () => {
      console.log('[useOfflineData] Connection lost');
      setIsOffline(true);

      // Cancel ongoing fetch
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);

      // Cancel ongoing fetch on unmount
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
    };
  }, [refetchOnReconnect, fetchData]);

  /**
   * Initial fetch
   */
  useEffect(() => {
    if (refetchOnMount) {
      fetchData();
    }
  }, [refetchOnMount, fetchData]);

  return {
    data,
    isLoading,
    isError,
    error,
    isOffline,
    isSyncing,
    lastFetchedAt,
    refetch,
    invalidate,
  };
}

// ============================================================================
// MUTATION HOOK
// ============================================================================

/**
 * Hook for offline-first mutations (create, update, delete)
 *
 * @example
 * const createMatter = useMutation<Matter, CreateMatterInput>({
 *   endpoint: '/api/legal/matters',
 *   method: 'POST',
 *   syncType: 'matter',
 *   operation: 'create',
 *   optimistic: true,
 *   onSuccess: (data) => console.log('Matter created:', data),
 * });
 *
 * await createMatter.mutate({ name: 'New Matter', ... });
 */
export function useMutation<TData = any, TVariables = any>(
  options: UseMutationOptions<TData, TVariables>
): UseMutationResult<TData, TVariables> {
  const {
    endpoint,
    method,
    syncType,
    operation,
    optimistic = false,
    priority = 5,
    maxRetries = 3,
    onSuccess,
    onError,
    onMutate,
  } = options;

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isError, setIsError] = useState<boolean>(false);
  const [error, setError] = useState<Error | null>(null);
  const [data, setData] = useState<TData | null>(null);

  /**
   * Execute mutation
   */
  const mutate = useCallback(
    async (variables: TVariables): Promise<TData | null> => {
      setIsLoading(true);
      setIsError(false);
      setError(null);

      try {
        // Call onMutate callback
        if (onMutate) {
          await onMutate(variables);
        }

        // If online, try immediate mutation
        if (navigator.onLine) {
          try {
            const response = await fetch(endpoint, {
              method,
              headers: {
                'Content-Type': 'application/json',
              },
              body: JSON.stringify(variables),
            });

            if (!response.ok) {
              throw new Error(`HTTP ${response.status}: ${response.statusText}`);
            }

            const result = await response.json();
            setData(result);
            setIsLoading(false);

            if (onSuccess) {
              onSuccess(result);
            }

            return result;
          } catch (err) {
            // Network error - add to sync queue
            console.log('[useMutation] Network error, adding to sync queue:', err);
          }
        }

        // Offline or network error - add to sync queue
        const localId = `local-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

        await addToSyncQueue({
          type: syncType,
          operation,
          endpoint,
          method,
          data: variables,
          priority,
          maxRetries,
          localId,
        });

        console.log('[useMutation] Added to sync queue:', syncType, operation);

        // Optimistic update
        if (optimistic) {
          const optimisticData = {
            id: localId,
            ...variables,
            _pending: true,
          } as unknown as TData;

          setData(optimisticData);

          if (onSuccess) {
            onSuccess(optimisticData);
          }
        }

        setIsLoading(false);
        return optimistic ? (data as TData) : null;
      } catch (err) {
        const errorObj = err instanceof Error ? err : new Error('Unknown error');
        console.error('[useMutation] Mutation error:', errorObj);

        setIsError(true);
        setError(errorObj);
        setIsLoading(false);

        if (onError) {
          onError(errorObj);
        }

        return null;
      }
    },
    [endpoint, method, syncType, operation, optimistic, priority, maxRetries, onMutate, onSuccess, onError, data]
  );

  /**
   * Execute mutation and throw on error
   */
  const mutateAsync = useCallback(
    async (variables: TVariables): Promise<TData> => {
      const result = await mutate(variables);

      if (!result) {
        throw error || new Error('Mutation failed');
      }

      return result;
    },
    [mutate, error]
  );

  /**
   * Reset mutation state
   */
  const reset = useCallback(() => {
    setIsLoading(false);
    setIsError(false);
    setError(null);
    setData(null);
  }, []);

  return {
    mutate,
    mutateAsync,
    isLoading,
    isError,
    error,
    data,
    reset,
  };
}

// ============================================================================
// NETWORK STATUS HOOK
// ============================================================================

/**
 * Hook for monitoring network and sync status
 *
 * @example
 * const { isOnline, isSyncing, pendingCount } = useNetworkStatus();
 */
export function useNetworkStatus(): NetworkStatus {
  const [isOnline, setIsOnline] = useState<boolean>(navigator.onLine);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [pendingCount, setPendingCount] = useState<number>(0);
  const [failedCount, setFailedCount] = useState<number>(0);
  const [lastSyncAt, setLastSyncAt] = useState<Date | null>(null);

  const syncManager = getSyncManager();

  /**
   * Update sync stats
   */
  const updateSyncStats = useCallback(async () => {
    try {
      const stats = await syncManager.getStats();
      setPendingCount(stats.totalPending + stats.totalProcessing);
      setFailedCount(stats.totalFailed);
      setLastSyncAt(stats.lastSyncAt || null);
      setIsSyncing(stats.totalProcessing > 0);
    } catch (err) {
      console.error('[useNetworkStatus] Failed to get sync stats:', err);
    }
  }, [syncManager]);

  /**
   * Handle online/offline events
   */
  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      updateSyncStats();
    };

    const handleOffline = () => {
      setIsOnline(false);
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Initial stats
    updateSyncStats();

    // Poll for stats updates
    const interval = setInterval(updateSyncStats, 10000); // Every 10 seconds

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      clearInterval(interval);
    };
  }, [updateSyncStats]);

  return {
    isOnline,
    isSyncing,
    pendingCount,
    failedCount,
    lastSyncAt,
  };
}

// ============================================================================
// CACHE MANAGEMENT HOOK
// ============================================================================

/**
 * Hook for cache management operations
 */
export function useCache() {
  const db = getDB();

  const clearCache = useCallback(
    async (storeName?: string): Promise<void> => {
      try {
        if (storeName) {
          await db.clear(storeName);
          console.log('[useCache] Cleared cache:', storeName);
        } else {
          // Clear all stores
          const stores = [
            'cachedMatters',
            'cachedClients',
            'cachedDocuments',
            'userPreferences',
          ];

          for (const store of stores) {
            await db.clear(store);
          }

          console.log('[useCache] Cleared all caches');
        }
      } catch (err) {
        console.error('[useCache] Cache clear error:', err);
        throw err;
      }
    },
    [db]
  );

  const getCacheSize = useCallback(
    async (storeName: string): Promise<number> => {
      try {
        return await db.count(storeName);
      } catch (err) {
        console.error('[useCache] Cache size error:', err);
        return 0;
      }
    },
    [db]
  );

  return {
    clearCache,
    getCacheSize,
  };
}
