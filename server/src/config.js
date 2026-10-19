// Central configuration. Reads from environment variables (12-factor style)
// so no secrets live in source code. See ../.env.example for the full list.
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '../..');

// Load env from several places (first value wins — dotenv never overrides).
// Order: server/.env  ->  project .env.local (Neon writes here)  ->  project .env
dotenv.config({ path: path.resolve(__dirname, '../.env') });
dotenv.config({ path: path.join(root, '.env.local') });
dotenv.config({ path: path.join(root, '.env') });

const isProd = (process.env.NODE_ENV || 'development') === 'production';

function required(name, fallback) {
  const value = process.env[name] ?? fallback;
  if (value === undefined) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

export const config = {
  env: process.env.NODE_ENV || 'development',
  isProd,
  port: Number(process.env.PORT || 8080),

  // Behind Azure's load balancer the app must trust X-Forwarded-* so it sees
  // the real client IP (rate limiting) and the https protocol.
  trustProxy: isProd,

  // In production, serve the built React SPA from Express (single App Service).
  // Defaults to ../../web/dist; override with WEB_DIST.
  webDist: process.env.WEB_DIST || (isProd ? path.resolve(__dirname, '../../web/dist') : ''),

  databaseUrl: required('DATABASE_URL', 'postgresql://bogcha:bogcha@localhost:5432/bogcha'),
  // Managed Postgres (Neon/Azure) requires TLS; local Docker does not.
  // Enable SSL when asked explicitly, or when the URL clearly needs it.
  dbSsl:
    process.env.PGSSLMODE === 'require' ||
    /sslmode=require/i.test(process.env.DATABASE_URL || '') ||
    /neon\.tech/i.test(process.env.DATABASE_URL || ''),

  identityKey: required('IDENTITY_KEY', 'ZGV2LW9ubHktMzItYnl0ZS1rZXktcGxhY2Vob2xkZXI='),

  jwtSecret: required('JWT_SECRET', 'dev-only-insecure-secret-change-me'),
  jwtAccessTtl: Number(process.env.JWT_ACCESS_TTL || 900),
  jwtRefreshTtl: Number(process.env.JWT_REFRESH_TTL || 1209600),

  corsOrigins: (process.env.CORS_ORIGINS || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
};
