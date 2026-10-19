// Token strategy (answers the brief's "how is HTTP statelessness handled?"):
//   * Access token  = short-lived JWT (stateless). The server verifies the
//     signature on each request and trusts the claims — no DB lookup, no
//     server session. This is how a stateless HTTP API carries identity.
//   * Refresh token = long-lived random string. Only its SHA-256 DIGEST is
//     stored (in refresh_tokens), so a database leak cannot reveal usable
//     tokens, and logout can revoke a specific token server-side.
import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { query } from '../db.js';

function sha256(value) {
  return crypto.createHash('sha256').update(value).digest('hex');
}

// --- Access tokens (stateless JWT) ---------------------------------------

export function signAccessToken(user) {
  return jwt.sign(
    { sub: user.id, role: user.role, name: user.name },
    config.jwtSecret,
    { expiresIn: config.jwtAccessTtl }
  );
}

export function verifyAccessToken(token) {
  return jwt.verify(token, config.jwtSecret); // throws if invalid/expired
}

// --- Refresh tokens (opaque, DB-backed, revocable) ------------------------

export async function issueRefreshToken(userId) {
  const raw = crypto.randomBytes(32).toString('base64url');
  const expiresAt = new Date(Date.now() + config.jwtRefreshTtl * 1000);
  await query(
    'INSERT INTO refresh_tokens (digest, user_id, expires_at) VALUES ($1, $2, $3)',
    [sha256(raw), userId, expiresAt]
  );
  return raw;
}

// Returns the owning user id if the refresh token is valid and unexpired.
export async function consumeRefreshToken(raw) {
  const digest = sha256(raw);
  const { rows } = await query(
    'SELECT user_id FROM refresh_tokens WHERE digest = $1 AND expires_at > now()',
    [digest]
  );
  return rows[0]?.user_id ?? null;
}

export async function revokeRefreshToken(raw) {
  await query('DELETE FROM refresh_tokens WHERE digest = $1', [sha256(raw)]);
}
