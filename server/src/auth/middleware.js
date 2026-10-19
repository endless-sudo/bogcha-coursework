// Auth middleware: verifies the Bearer access token and loads the current user.
import { verifyAccessToken } from './tokens.js';
import { query } from '../db.js';

export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return res.status(401).json({ error: 'Sign in required' });
  }
  try {
    const claims = verifyAccessToken(token);
    // Confirm the account still exists and is active (token could outlive it).
    const { rows } = await query(
      'SELECT id, phone, name, role, active FROM users WHERE id = $1',
      [claims.sub]
    );
    const user = rows[0];
    if (!user || !user.active) {
      return res.status(401).json({ error: 'Account inactive or not found' });
    }
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired token' });
  }
}

// Coarse role gate (fine-grained permission checks come with the RBAC tables).
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Permission denied' });
    }
    next();
  };
}
