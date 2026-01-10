/**
 * Database Index - Barrel Export
 *
 * Re-exports database connections and schemas from various database configurations.
 * This allows imports like: import { db } from '../db';
 */

// Export TradeFlo database connection and schema
export * from './tradeflo.js';
