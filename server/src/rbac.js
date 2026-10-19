// Role-based access control. A user's permissions are the union of the
// permissions granted by the roles they hold within a given kindergarten.
// super_admin is a global wildcard. Checks run server-side on every request.
import { query } from './db.js';

export async function permissionsFor(user, kindergartenId) {
  if (user.role === 'super_admin') return new Set(['*']);
  const { rows } = await query(
    `SELECT DISTINCT rp.permission_key
       FROM membership_roles mr
       JOIN role_permissions rp ON rp.role_id = mr.role_id
      WHERE mr.user_id = $1 AND mr.kindergarten_id = $2`,
    [user.id, kindergartenId]
  );
  return new Set(rows.map((r) => r.permission_key));
}

export async function hasPermission(user, kindergartenId, key) {
  const perms = await permissionsFor(user, kindergartenId);
  return perms.has('*') || perms.has(key);
}

// Middleware factory. resolveTenant(req) returns the kindergarten id in scope.
export function requirePermission(key, resolveTenant) {
  return async (req, res, next) => {
    try {
      const tenantId = resolveTenant(req);
      if (!tenantId) return res.status(400).json({ error: 'kindergarten_id required' });
      // Must be a member of the tenant at all.
      const member = await query(
        'SELECT 1 FROM memberships WHERE user_id = $1 AND kindergarten_id = $2',
        [req.user.id, tenantId]
      );
      if (req.user.role !== 'super_admin' && member.rowCount === 0) {
        return res.status(403).json({ error: 'Permission denied' });
      }
      if (!(await hasPermission(req.user, tenantId, key))) {
        return res.status(403).json({ error: 'Permission denied' });
      }
      req.tenantId = tenantId;
      next();
    } catch (err) {
      next(err);
    }
  };
}
