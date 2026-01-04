/**
 * LegalFlow - Database Configuration
 * PostgreSQL connection with Drizzle ORM
 * Handles graceful fallback for development without database
 */

import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import * as schema from '../shared/schema';

// ============================================================================
// DATABASE CONNECTION
// ============================================================================

const connectionString = process.env.DATABASE_URL;

let db: ReturnType<typeof drizzle> | null = null;
let pool: pg.Pool | null = null;

if (connectionString) {
  // Production mode with database
  pool = new pg.Pool({
    connectionString,
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
    max: 20,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 2000,
  });

  db = drizzle(pool, { schema });
  console.log('✅ Database connected successfully (with LegalFlow schema)');
} else {
  // Development mode without database - allow server to start
  console.warn('⚠️  DATABASE_URL not set - running in mock mode');
  console.warn('⚠️  Database operations will return empty results');
  console.warn('⚠️  Set DATABASE_URL in .env for full functionality');
}

// ============================================================================
// EXPORTS
// ============================================================================

export { db, pool };

// ============================================================================
// GRACEFUL SHUTDOWN
// ============================================================================

process.on('SIGINT', async () => {
  if (pool) {
    await pool.end();
    console.log('Database pool closed');
  }
  process.exit(0);
});

process.on('SIGTERM', async () => {
  if (pool) {
    await pool.end();
    console.log('Database pool closed');
  }
  process.exit(0);
});