/**
 * LegalFlow - IndexedDB Wrapper
 * Simple, type-safe wrapper for IndexedDB operations
 *
 * Features:
 * - Promise-based API
 * - TypeScript support
 * - Automatic versioning
 * - Error handling
 * - Transaction management
 * - Bulk operations
 */

// ============================================================================
// TYPES
// ============================================================================

export interface DBConfig {
  name: string;
  version: number;
  stores: StoreConfig[];
}

export interface StoreConfig {
  name: string;
  keyPath?: string;
  autoIncrement?: boolean;
  indexes?: IndexConfig[];
}

export interface IndexConfig {
  name: string;
  keyPath: string | string[];
  options?: IDBIndexParameters;
}

export interface QueryOptions {
  index?: string;
  direction?: IDBCursorDirection;
  limit?: number;
  offset?: number;
}

// ============================================================================
// DATABASE CONFIGURATION
// ============================================================================

export const LEGALFLOW_DB_CONFIG: DBConfig = {
  name: 'LegalFlowDB',
  version: 1,
  stores: [
    // Pending time entries (created while offline)
    {
      name: 'pendingTimeEntries',
      keyPath: 'id',
      autoIncrement: true,
      indexes: [
        { name: 'matterId', keyPath: 'data.matterId' },
        { name: 'createdAt', keyPath: 'createdAt' },
        { name: 'synced', keyPath: 'synced' },
      ],
    },

    // Pending tasks (created while offline)
    {
      name: 'pendingTasks',
      keyPath: 'id',
      autoIncrement: true,
      indexes: [
        { name: 'matterId', keyPath: 'data.matterId' },
        { name: 'createdAt', keyPath: 'createdAt' },
        { name: 'synced', keyPath: 'synced' },
      ],
    },

    // Pending communications (logged while offline)
    {
      name: 'pendingCommunications',
      keyPath: 'id',
      autoIncrement: true,
      indexes: [
        { name: 'matterId', keyPath: 'data.matterId' },
        { name: 'createdAt', keyPath: 'createdAt' },
        { name: 'synced', keyPath: 'synced' },
      ],
    },

    // Cached matters (for offline viewing)
    {
      name: 'cachedMatters',
      keyPath: 'id',
      indexes: [
        { name: 'status', keyPath: 'status' },
        { name: 'clientId', keyPath: 'clientId' },
        { name: 'updatedAt', keyPath: 'updatedAt' },
      ],
    },

    // Cached clients (for offline viewing)
    {
      name: 'cachedClients',
      keyPath: 'id',
      indexes: [
        { name: 'type', keyPath: 'type' },
        { name: 'updatedAt', keyPath: 'updatedAt' },
      ],
    },

    // Cached documents (metadata only)
    {
      name: 'cachedDocuments',
      keyPath: 'id',
      indexes: [
        { name: 'matterId', keyPath: 'matterId' },
        { name: 'type', keyPath: 'type' },
        { name: 'updatedAt', keyPath: 'updatedAt' },
      ],
    },

    // Sync queue (generic queue for any pending operations)
    {
      name: 'syncQueue',
      keyPath: 'id',
      autoIncrement: true,
      indexes: [
        { name: 'type', keyPath: 'type' },
        { name: 'priority', keyPath: 'priority' },
        { name: 'createdAt', keyPath: 'createdAt' },
        { name: 'status', keyPath: 'status' },
      ],
    },

    // User preferences (for offline access)
    {
      name: 'userPreferences',
      keyPath: 'key',
    },
  ],
};

// ============================================================================
// DATABASE CLASS
// ============================================================================

export class LegalFlowDB {
  private db: IDBDatabase | null = null;
  private config: DBConfig;

  constructor(config: DBConfig = LEGALFLOW_DB_CONFIG) {
    this.config = config;
  }

  /**
   * Initialize and open database connection
   */
  async open(): Promise<IDBDatabase> {
    if (this.db) {
      return this.db;
    }

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(this.config.name, this.config.version);

      request.onerror = () => {
        reject(new Error(`Failed to open database: ${request.error?.message}`));
      };

      request.onsuccess = () => {
        this.db = request.result;
        console.log('[IndexedDB] Database opened successfully');
        resolve(this.db);
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        console.log('[IndexedDB] Database upgrade needed');

        // Create object stores
        this.config.stores.forEach((storeConfig) => {
          if (!db.objectStoreNames.contains(storeConfig.name)) {
            const store = db.createObjectStore(storeConfig.name, {
              keyPath: storeConfig.keyPath,
              autoIncrement: storeConfig.autoIncrement,
            });

            // Create indexes
            storeConfig.indexes?.forEach((indexConfig) => {
              store.createIndex(
                indexConfig.name,
                indexConfig.keyPath,
                indexConfig.options
              );
            });

            console.log(`[IndexedDB] Created store: ${storeConfig.name}`);
          }
        });
      };
    });
  }

  /**
   * Close database connection
   */
  close(): void {
    if (this.db) {
      this.db.close();
      this.db = null;
      console.log('[IndexedDB] Database closed');
    }
  }

  /**
   * Get a single record by key
   */
  async get<T>(storeName: string, key: IDBValidKey): Promise<T | undefined> {
    const db = await this.open();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readonly');
      const store = transaction.objectStore(storeName);
      const request = store.get(key);

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onerror = () => {
        reject(new Error(`Failed to get record: ${request.error?.message}`));
      };
    });
  }

  /**
   * Get all records from a store
   */
  async getAll<T>(storeName: string, options?: QueryOptions): Promise<T[]> {
    const db = await this.open();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readonly');
      const store = transaction.objectStore(storeName);

      let request: IDBRequest;

      if (options?.index) {
        const index = store.index(options.index);
        request = index.getAll();
      } else {
        request = store.getAll();
      }

      request.onsuccess = () => {
        let results = request.result;

        // Apply limit and offset
        if (options?.offset) {
          results = results.slice(options.offset);
        }
        if (options?.limit) {
          results = results.slice(0, options.limit);
        }

        resolve(results);
      };

      request.onerror = () => {
        reject(new Error(`Failed to get all records: ${request.error?.message}`));
      };
    });
  }

  /**
   * Add a new record
   */
  async add<T>(storeName: string, value: T): Promise<IDBValidKey> {
    const db = await this.open();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.add(value);

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onerror = () => {
        reject(new Error(`Failed to add record: ${request.error?.message}`));
      };
    });
  }

  /**
   * Put (add or update) a record
   */
  async put<T>(storeName: string, value: T): Promise<IDBValidKey> {
    const db = await this.open();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.put(value);

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onerror = () => {
        reject(new Error(`Failed to put record: ${request.error?.message}`));
      };
    });
  }

  /**
   * Update a record
   */
  async update<T>(storeName: string, key: IDBValidKey, updates: Partial<T>): Promise<void> {
    const existing = await this.get<T>(storeName, key);

    if (!existing) {
      throw new Error(`Record not found: ${key}`);
    }

    const updated = { ...existing, ...updates };
    await this.put(storeName, updated);
  }

  /**
   * Delete a record
   */
  async delete(storeName: string, key: IDBValidKey): Promise<void> {
    const db = await this.open();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.delete(key);

      request.onsuccess = () => {
        resolve();
      };

      request.onerror = () => {
        reject(new Error(`Failed to delete record: ${request.error?.message}`));
      };
    });
  }

  /**
   * Clear all records from a store
   */
  async clear(storeName: string): Promise<void> {
    const db = await this.open();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);
      const request = store.clear();

      request.onsuccess = () => {
        resolve();
      };

      request.onerror = () => {
        reject(new Error(`Failed to clear store: ${request.error?.message}`));
      };
    });
  }

  /**
   * Count records in a store
   */
  async count(storeName: string, query?: IDBValidKey | IDBKeyRange): Promise<number> {
    const db = await this.open();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readonly');
      const store = transaction.objectStore(storeName);
      const request = store.count(query);

      request.onsuccess = () => {
        resolve(request.result);
      };

      request.onerror = () => {
        reject(new Error(`Failed to count records: ${request.error?.message}`));
      };
    });
  }

  /**
   * Query by index
   */
  async queryByIndex<T>(
    storeName: string,
    indexName: string,
    query: IDBValidKey | IDBKeyRange,
    options?: QueryOptions
  ): Promise<T[]> {
    const db = await this.open();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readonly');
      const store = transaction.objectStore(storeName);
      const index = store.index(indexName);
      const request = index.getAll(query);

      request.onsuccess = () => {
        let results = request.result;

        // Apply limit and offset
        if (options?.offset) {
          results = results.slice(options.offset);
        }
        if (options?.limit) {
          results = results.slice(0, options.limit);
        }

        resolve(results);
      };

      request.onerror = () => {
        reject(new Error(`Failed to query by index: ${request.error?.message}`));
      };
    });
  }

  /**
   * Bulk add records
   */
  async bulkAdd<T>(storeName: string, values: T[]): Promise<void> {
    const db = await this.open();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);

      transaction.oncomplete = () => {
        resolve();
      };

      transaction.onerror = () => {
        reject(new Error(`Bulk add failed: ${transaction.error?.message}`));
      };

      values.forEach((value) => {
        store.add(value);
      });
    });
  }

  /**
   * Bulk delete records
   */
  async bulkDelete(storeName: string, keys: IDBValidKey[]): Promise<void> {
    const db = await this.open();

    return new Promise((resolve, reject) => {
      const transaction = db.transaction(storeName, 'readwrite');
      const store = transaction.objectStore(storeName);

      transaction.oncomplete = () => {
        resolve();
      };

      transaction.onerror = () => {
        reject(new Error(`Bulk delete failed: ${transaction.error?.message}`));
      };

      keys.forEach((key) => {
        store.delete(key);
      });
    });
  }
}

// ============================================================================
// SINGLETON INSTANCE
// ============================================================================

let dbInstance: LegalFlowDB | null = null;

export const getDB = (): LegalFlowDB => {
  if (!dbInstance) {
    dbInstance = new LegalFlowDB();
  }
  return dbInstance;
};

// ============================================================================
// CONVENIENCE FUNCTIONS
// ============================================================================

export const openDB = () => getDB().open();
export const closeDB = () => getDB().close();
export const get = <T>(storeName: string, key: IDBValidKey) => getDB().get<T>(storeName, key);
export const getAll = <T>(storeName: string, options?: QueryOptions) => getDB().getAll<T>(storeName, options);
export const add = <T>(storeName: string, value: T) => getDB().add(storeName, value);
export const put = <T>(storeName: string, value: T) => getDB().put(storeName, value);
export const update = <T>(storeName: string, key: IDBValidKey, updates: Partial<T>) => getDB().update(storeName, key, updates);
export const deleteRecord = (storeName: string, key: IDBValidKey) => getDB().delete(storeName, key);
export const clear = (storeName: string) => getDB().clear(storeName);
export const count = (storeName: string, query?: IDBValidKey | IDBKeyRange) => getDB().count(storeName, query);
export const queryByIndex = <T>(storeName: string, indexName: string, query: IDBValidKey | IDBKeyRange, options?: QueryOptions) =>
  getDB().queryByIndex<T>(storeName, indexName, query, options);
export const bulkAdd = <T>(storeName: string, values: T[]) => getDB().bulkAdd(storeName, values);
export const bulkDelete = (storeName: string, keys: IDBValidKey[]) => getDB().bulkDelete(storeName, keys);

export default LegalFlowDB;
