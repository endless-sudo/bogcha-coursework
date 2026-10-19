// PostgreSQL connection pool. A pool reuses a small number of connections
// instead of opening one per request (important for performance under load).
import pg from 'pg';
import { config } from './config.js';

export const pool = new pg.Pool({
  connectionString: config.databaseUrl,
  ssl: config.dbSsl ? { rejectUnauthorized: false } : false,
  max: 10,
  idleTimeoutMillis: 30000,
});

// Thin query helper. ALWAYS pass values as the second argument so pg
// parameterises them ($1, $2, ...) — this is our primary defence against
// SQL injection (never string-concatenate user input into SQL).
export function query(text, params) {
  return pool.query(text, params);
}

// Used by the health check to confirm the database is reachable.
export async function ping() {
  const { rows } = await pool.query('SELECT 1 AS ok');
  return rows[0].ok === 1;
}
