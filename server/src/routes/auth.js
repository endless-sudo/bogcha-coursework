// Authentication routes: register, login, refresh, logout, me.
import { Router } from 'express';
import { query } from '../db.js';
import { hashPassword, verifyPassword } from '../auth/password.js';
import {
  signAccessToken,
  issueRefreshToken,
  consumeRefreshToken,
  revokeRefreshToken,
} from '../auth/tokens.js';
import { requireAuth } from '../auth/middleware.js';
import {
  registerValidators,
  loginValidators,
  handleValidation,
} from '../auth/validators.js';

export const authRouter = Router();

const MAX_FAILED = 5; // lock after this many fails
const LOCK_WINDOW_MS = 15 * 60 * 1000; // within 15 minutes

const publicUser = (u) => ({ id: u.id, phone: u.phone, name: u.name, role: u.role, active: u.active });

// POST /api/auth/register
// Public self-registration always creates a 'parent' account — a client can
// never choose its own role, which prevents privilege escalation.
authRouter.post('/register', registerValidators, handleValidation, async (req, res, next) => {
  try {
    const { name, phone, password } = req.body;
    const exists = await query('SELECT 1 FROM users WHERE phone = $1', [phone]);
    if (exists.rowCount > 0) {
      return res.status(409).json({ error: 'An account with this phone already exists' });
    }
    const hash = await hashPassword(password);
    const { rows } = await query(
      `INSERT INTO users (phone, name, password, role)
       VALUES ($1, $2, $3, 'parent')
       RETURNING id, phone, name, role, active`,
      [phone, name, hash]
    );
    const user = rows[0];
    const accessToken = signAccessToken(user);
    const refreshToken = await issueRefreshToken(user.id);
    res.status(201).json({ user: publicUser(user), accessToken, refreshToken });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/login
// Includes a simple per-phone lockout after repeated failures (brute-force defence).
authRouter.post('/login', loginValidators, handleValidation, async (req, res, next) => {
  try {
    const { phone, password } = req.body;

    const attempt = (await query('SELECT count, since FROM login_attempts WHERE phone = $1', [phone])).rows[0];
    if (attempt && attempt.count >= MAX_FAILED && Date.now() - new Date(attempt.since).getTime() < LOCK_WINDOW_MS) {
      return res.status(429).json({ error: 'Too many attempts. Try again later.' });
    }

    const { rows } = await query('SELECT * FROM users WHERE phone = $1', [phone]);
    const user = rows[0];
    const ok = user && user.active && (await verifyPassword(password, user.password));

    if (!ok) {
      // Record the failed attempt (reset the window if it was stale).
      await query(
        `INSERT INTO login_attempts (phone, count, since) VALUES ($1, 1, now())
         ON CONFLICT (phone) DO UPDATE SET
           count = CASE WHEN now() - login_attempts.since > interval '15 minutes'
                        THEN 1 ELSE login_attempts.count + 1 END,
           since = CASE WHEN now() - login_attempts.since > interval '15 minutes'
                        THEN now() ELSE login_attempts.since END`,
        [phone]
      );
      // Generic message — don't reveal whether the phone exists.
      return res.status(401).json({ error: 'Invalid phone or password' });
    }

    await query('DELETE FROM login_attempts WHERE phone = $1', [phone]); // reset on success
    const accessToken = signAccessToken(user);
    const refreshToken = await issueRefreshToken(user.id);
    res.json({ user: publicUser(user), accessToken, refreshToken });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/refresh — exchange a valid refresh token for a new access token.
authRouter.post('/refresh', async (req, res, next) => {
  try {
    const { refreshToken } = req.body || {};
    if (!refreshToken) return res.status(400).json({ error: 'refreshToken required' });

    const userId = await consumeRefreshToken(refreshToken);
    if (!userId) return res.status(401).json({ error: 'Invalid or expired refresh token' });

    const { rows } = await query('SELECT id, phone, name, role, active FROM users WHERE id = $1', [userId]);
    const user = rows[0];
    if (!user || !user.active) return res.status(401).json({ error: 'Account inactive' });

    res.json({ accessToken: signAccessToken(user) });
  } catch (err) {
    next(err);
  }
});

// POST /api/auth/logout — revoke a refresh token.
authRouter.post('/logout', async (req, res, next) => {
  try {
    const { refreshToken } = req.body || {};
    if (refreshToken) await revokeRefreshToken(refreshToken);
    res.status(204).end();
  } catch (err) {
    next(err);
  }
});

// GET /api/auth/me — the signed-in user (requires a valid access token).
authRouter.get('/me', requireAuth, (req, res) => {
  res.json({ user: publicUser(req.user) });
});
