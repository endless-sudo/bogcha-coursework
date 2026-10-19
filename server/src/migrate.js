// Applies db/schema.sql to the target database. Uses the UNPOOLED connection
// when available (recommended for DDL/migrations on Neon). Run: npm run migrate
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { config } from './config.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const url = process.env.DATABASE_URL_UNPOOLED || config.databaseUrl;
const sql = fs.readFileSync(path.resolve(__dirname, '../../db/schema.sql'), 'utf8');

const client = new pg.Client({
  connectionString: url,
  ssl: config.dbSsl ? { rejectUnauthorized: false } : false,
});

try {
  await client.connect();
  await client.query(sql);
  const { rows } = await client.query(
    "SELECT count(*)::int AS tables FROM information_schema.tables WHERE table_schema='public'"
  );
  console.log(`Schema applied. Public tables: ${rows[0].tables}`);
} catch (err) {
  console.error('Migration failed:', err.message);
  process.exit(1);
} finally {
  await client.end();
}
