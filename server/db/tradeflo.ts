/**
 * TradeFlo Database Connection
 *
 * Drizzle ORM database client for TradeFlo
 * Provides type-safe database access with connection pooling
 */

import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema/tradeflo';

// Database connection configuration
const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error('DATABASE_URL environment variable is required for TradeFlo database');
}

// Create PostgreSQL connection pool
export const pool = new Pool({
  connectionString,
  max: 20, // Maximum number of connections in the pool
  idleTimeoutMillis: 30000, // Close idle connections after 30 seconds
  connectionTimeoutMillis: 10000, // Timeout connection attempts after 10 seconds
});

// Handle pool errors
pool.on('error', (err) => {
  console.error('Unexpected error on idle TradeFlo database client', err);
  process.exit(-1);
});

// Create Drizzle database instance with schema
export const db = drizzle(pool, {
  schema,
  logger: process.env.NODE_ENV === 'development', // Enable query logging in development
});

// Export schema for use in queries
export * from './schema/tradeflo';

// Graceful shutdown
export async function closeDatabase() {
  await pool.end();
  console.log('TradeFlo database pool closed');
}

// Handle process termination
process.on('SIGINT', async () => {
  await closeDatabase();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  await closeDatabase();
  process.exit(0);
});

/**
 * Test database connection
 * Useful for health checks and startup validation
 */
export async function testConnection(): Promise<boolean> {
  try {
    const client = await pool.connect();
    await client.query('SELECT 1');
    client.release();
    console.log('✅ TradeFlo database connection successful');
    return true;
  } catch (error) {
    console.error('❌ TradeFlo database connection failed:', error);
    return false;
  }
}

/**
 * Get database statistics
 * Useful for monitoring and debugging
 */
export function getPoolStats() {
  return {
    total: pool.totalCount,
    idle: pool.idleCount,
    waiting: pool.waitingCount,
  };
}
