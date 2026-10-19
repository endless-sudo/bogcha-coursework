// Kindergartens the signed-in user can access (their memberships; all for super_admin).
import { Router } from 'express';
import { query } from '../db.js';
import { requireAuth } from '../auth/middleware.js';

export const kindergartensRouter = Router();
kindergartensRouter.use(requireAuth);

kindergartensRouter.get('/', async (req, res, next) => {
  try {
    const sql =
      req.user.role === 'super_admin'
        ? 'SELECT id, name, address, phone, hours, monthly_fee, active FROM kindergartens ORDER BY name'
        : `SELECT k.id, k.name, k.address, k.phone, k.hours, k.monthly_fee, k.active
             FROM kindergartens k
             JOIN memberships m ON m.kindergarten_id = k.id
            WHERE m.user_id = $1 ORDER BY k.name`;
    const params = req.user.role === 'super_admin' ? [] : [req.user.id];
    const { rows } = await query(sql, params);
    res.json({ kindergartens: rows });
  } catch (err) {
    next(err);
  }
});
