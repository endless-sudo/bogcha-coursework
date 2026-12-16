// Parent-scoped endpoints: a parent sees ONLY the children linked to them via
// parent_links — never the whole kindergarten. Ownership is checked on every
// request, independent of tenant RBAC.
import { Router } from 'express';
import { query } from '../db.js';
import { requireAuth } from '../auth/middleware.js';
import { maskPinfl } from '../crypto/pinfl.js';

export const meRouter = Router();
meRouter.use(requireAuth);

async function assertLinked(parentId, childId) {
  const r = await query('SELECT 1 FROM parent_links WHERE parent_id = $1 AND child_id = $2', [parentId, childId]);
  return r.rowCount > 0;
}

// GET /api/me/children — my linked children.
meRouter.get('/children', async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT c.id, c.name, c.birth_date, c.active, c.pinfl_last4,
              g.name AS group_name, k.name AS kindergarten
         FROM parent_links pl
         JOIN children c ON c.id = pl.child_id
         JOIN groups g ON g.id = c.group_id
         JOIN kindergartens k ON k.id = c.kindergarten_id
        WHERE pl.parent_id = $1
        ORDER BY c.name`,
      [req.user.id]
    );
    res.json({ children: rows.map((c) => ({ ...c, pinfl_last4: undefined, pinfl: maskPinfl(c.pinfl_last4) })) });
  } catch (err) { next(err); }
});

// GET /api/me/children/:childId/attendance — recent attendance for my child.
meRouter.get('/children/:childId/attendance', async (req, res, next) => {
  try {
    if (!(await assertLinked(req.user.id, req.params.childId)))
      return res.status(403).json({ error: 'Not your child' });
    const { rows } = await query(
      `SELECT day, check_in, check_out, absence FROM attendance
        WHERE child_id = $1 ORDER BY day DESC LIMIT 30`,
      [req.params.childId]
    );
    res.json({ attendance: rows });
  } catch (err) { next(err); }
});

// GET /api/me/children/:childId/invoices — invoices + balance for my child.
meRouter.get('/children/:childId/invoices', async (req, res, next) => {
  try {
    if (!(await assertLinked(req.user.id, req.params.childId)))
      return res.status(403).json({ error: 'Not your child' });
    const { rows } = await query(
      `SELECT i.id, i.month, i.amount, i.due_date,
              COALESCE((SELECT sum(p.amount) FROM payments p WHERE p.invoice_id = i.id), 0) AS paid
         FROM invoices i WHERE i.child_id = $1 ORDER BY i.month DESC`,
      [req.params.childId]
    );
    res.json({ invoices: rows.map((i) => ({ ...i, balance: Number(i.amount) - Number(i.paid) })) });
  } catch (err) { next(err); }
});
