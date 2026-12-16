// Tenant-scoped resources, mounted at /api/kindergartens/:kid
// Every route is permission-checked and mutations are audited.
import { Router } from 'express';
import { query } from '../db.js';
import { requireAuth } from '../auth/middleware.js';
import { requirePermission } from '../rbac.js';
import { audit } from '../audit.js';
import { protectPinfl, maskPinfl } from '../crypto/pinfl.js';

export const resourcesRouter = Router({ mergeParams: true });
resourcesRouter.use(requireAuth);

const tenant = (req) => req.params.kid;

// ---- Groups --------------------------------------------------------------
resourcesRouter.get('/groups', requirePermission('groups.view', tenant), async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT g.id, g.name, g.capacity,
              (SELECT count(*) FROM children c WHERE c.group_id = g.id AND c.active) AS children
         FROM groups g WHERE g.kindergarten_id = $1 ORDER BY g.name`,
      [req.tenantId]
    );
    res.json({ groups: rows });
  } catch (err) { next(err); }
});

resourcesRouter.post('/groups', requirePermission('groups.manage', tenant), async (req, res, next) => {
  try {
    const { name, capacity } = req.body || {};
    if (!name || !Number.isInteger(capacity) || capacity <= 0)
      return res.status(400).json({ error: 'name and positive integer capacity required' });
    const { rows } = await query(
      'INSERT INTO groups (kindergarten_id, name, capacity) VALUES ($1, $2, $3) RETURNING id, name, capacity',
      [req.tenantId, name, capacity]
    );
    await audit(req.user.id, req.tenantId, 'group.created', rows[0].id);
    res.status(201).json({ group: rows[0] });
  } catch (err) { next(err); }
});

// ---- Children (PINFL masked on read, encrypted on write) -----------------
resourcesRouter.get('/children', requirePermission('children.view', tenant), async (req, res, next) => {
  try {
    const { group_id } = req.query;
    const params = [req.tenantId];
    let sql = 'SELECT id, name, birth_date, group_id, active, pinfl_last4 FROM children WHERE kindergarten_id = $1 AND active = true';
    if (group_id) { params.push(group_id); sql += ` AND group_id = $${params.length}`; }
    sql += ' ORDER BY name';
    const { rows } = await query(sql, params);
    res.json({
      children: rows.map((c) => ({ ...c, pinfl_last4: undefined, pinfl: maskPinfl(c.pinfl_last4) })),
    });
  } catch (err) { next(err); }
});

resourcesRouter.post('/children', requirePermission('children.manage', tenant), async (req, res, next) => {
  try {
    const { group_id, name, birth_date, pinfl } = req.body || {};
    if (!group_id || !name || !birth_date)
      return res.status(400).json({ error: 'group_id, name, birth_date required' });
    // group must belong to this tenant
    const grp = await query('SELECT 1 FROM groups WHERE id = $1 AND kindergarten_id = $2', [group_id, req.tenantId]);
    if (grp.rowCount === 0) return res.status(400).json({ error: 'group not in this kindergarten' });

    let protectedFields = { ciphertext: null, digest: null, last4: null };
    if (pinfl) protectedFields = protectPinfl(pinfl);

    const { rows } = await query(
      `INSERT INTO children (kindergarten_id, group_id, name, birth_date, pinfl_ciphertext, pinfl_digest, pinfl_last4)
       VALUES ($1,$2,$3,$4,$5,$6,$7)
       RETURNING id, name, birth_date, group_id, active, pinfl_last4`,
      [req.tenantId, group_id, name, birth_date, protectedFields.ciphertext, protectedFields.digest, protectedFields.last4]
    );
    await audit(req.user.id, req.tenantId, 'child.created', rows[0].id);
    const c = rows[0];
    res.status(201).json({ child: { ...c, pinfl_last4: undefined, pinfl: maskPinfl(c.pinfl_last4) } });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'A child with this PINFL already exists' });
    next(err);
  }
});

// ---- Attendance (one row per child per day) ------------------------------
resourcesRouter.get('/attendance', requirePermission('attendance.view', tenant), async (req, res, next) => {
  try {
    const { group_id, day } = req.query;
    if (!day) return res.status(400).json({ error: 'day (YYYY-MM-DD) required' });
    const params = [req.tenantId, day];
    let sql = `SELECT a.id, a.child_id, c.name, a.day, a.check_in, a.check_out, a.absence
                 FROM attendance a JOIN children c ON c.id = a.child_id
                WHERE c.kindergarten_id = $1 AND a.day = $2`;
    if (group_id) { params.push(group_id); sql += ` AND c.group_id = $${params.length}`; }
    const { rows } = await query(sql, params);
    res.json({ attendance: rows });
  } catch (err) { next(err); }
});

resourcesRouter.post('/attendance', requirePermission('attendance.manage', tenant), async (req, res, next) => {
  try {
    const { child_id, day, check_in, absence } = req.body || {};
    if (!child_id || !day) return res.status(400).json({ error: 'child_id and day required' });
    if (check_in && absence) return res.status(400).json({ error: 'cannot be both present and absent' });
    const child = await query('SELECT 1 FROM children WHERE id = $1 AND kindergarten_id = $2', [child_id, req.tenantId]);
    if (child.rowCount === 0) return res.status(404).json({ error: 'child not found' });
    const { rows } = await query(
      `INSERT INTO attendance (child_id, day, check_in, absence, recorded_by)
       VALUES ($1,$2,$3,$4,$5)
       ON CONFLICT (child_id, day) DO UPDATE SET check_in = EXCLUDED.check_in,
         absence = EXCLUDED.absence, recorded_by = EXCLUDED.recorded_by, recorded_at = now()
       RETURNING id, child_id, day, check_in, check_out, absence`,
      [child_id, day, check_in || null, absence || null, req.user.id]
    );
    await audit(req.user.id, req.tenantId, 'attendance.recorded', rows[0].id);
    res.status(201).json({ attendance: rows[0] });
  } catch (err) { next(err); }
});

// ---- Finance: invoices + manual payments ---------------------------------
resourcesRouter.get('/children/:childId/invoices', requirePermission('finance.view', tenant), async (req, res, next) => {
  try {
    const { rows } = await query(
      `SELECT i.id, i.month, i.amount, i.due_date,
              COALESCE((SELECT sum(p.amount) FROM payments p WHERE p.invoice_id = i.id), 0) AS paid
         FROM invoices i
         JOIN children c ON c.id = i.child_id
        WHERE i.child_id = $1 AND c.kindergarten_id = $2 ORDER BY i.month DESC`,
      [req.params.childId, req.tenantId]
    );
    res.json({ invoices: rows.map((i) => ({ ...i, balance: Number(i.amount) - Number(i.paid) })) });
  } catch (err) { next(err); }
});

resourcesRouter.post('/invoices', requirePermission('finance.manage', tenant), async (req, res, next) => {
  try {
    const { child_id, month, amount, due_date } = req.body || {};
    if (!child_id || !month || !Number.isInteger(amount) || amount <= 0 || !due_date)
      return res.status(400).json({ error: 'child_id, month, positive amount (tiyin), due_date required' });
    const child = await query('SELECT 1 FROM children WHERE id = $1 AND kindergarten_id = $2', [child_id, req.tenantId]);
    if (child.rowCount === 0) return res.status(404).json({ error: 'child not found' });
    const { rows } = await query(
      'INSERT INTO invoices (child_id, month, amount, due_date) VALUES ($1,$2,$3,$4) RETURNING id, child_id, month, amount, due_date',
      [child_id, month, amount, due_date]
    );
    await audit(req.user.id, req.tenantId, 'invoice.created', rows[0].id);
    res.status(201).json({ invoice: rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Invoice for this child/month already exists' });
    next(err);
  }
});

resourcesRouter.post('/payments', requirePermission('finance.manage', tenant), async (req, res, next) => {
  try {
    const { invoice_id, amount, reference } = req.body || {};
    if (!invoice_id || !Number.isInteger(amount) || amount <= 0 || !reference)
      return res.status(400).json({ error: 'invoice_id, positive amount (tiyin), reference required' });
    // invoice must belong to this tenant
    const inv = await query(
      `SELECT 1 FROM invoices i JOIN children c ON c.id = i.child_id
        WHERE i.id = $1 AND c.kindergarten_id = $2`,
      [invoice_id, req.tenantId]
    );
    if (inv.rowCount === 0) return res.status(404).json({ error: 'invoice not found' });
    const { rows } = await query(
      'INSERT INTO payments (invoice_id, amount, reference, recorded_by) VALUES ($1,$2,$3,$4) RETURNING id, invoice_id, amount, reference, created_at',
      [invoice_id, amount, reference, req.user.id]
    );
    await audit(req.user.id, req.tenantId, 'payment.recorded', rows[0].id);
    // NOTE: manual record only — no card is charged.
    res.status(201).json({ payment: rows[0] });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Duplicate payment reference' });
    next(err);
  }
});

// Update or archive a child within the current tenant. Archiving preserves
// attendance and financial records associated with the child.
resourcesRouter.put('/children/:childId', requirePermission('children.manage', tenant), async (req, res, next) => {
  try {
    const { name, birth_date, group_id } = req.body || {};
    if (typeof name !== 'string' || !name.trim() || !birth_date || !group_id)
      return res.status(400).json({ error: 'name, birth_date and group_id required' });
    const group = await query('SELECT 1 FROM groups WHERE id = $1 AND kindergarten_id = $2', [group_id, req.tenantId]);
    if (!group.rowCount) return res.status(400).json({ error: 'group not in this kindergarten' });
    const { rows } = await query(
      'UPDATE children SET name = $1, birth_date = $2, group_id = $3 WHERE id = $4 AND kindergarten_id = $5 AND active = true RETURNING id, name, birth_date, group_id, active, pinfl_last4',
      [name.trim(), birth_date, group_id, req.params.childId, req.tenantId]);
    if (!rows.length) return res.status(404).json({ error: 'child not found' });
    await audit(req.user.id, req.tenantId, 'child.updated', rows[0].id);
    const c = rows[0];
    res.json({ child: { ...c, pinfl_last4: undefined, pinfl: maskPinfl(c.pinfl_last4) } });
  } catch (err) { next(err); }
});

resourcesRouter.delete('/children/:childId', requirePermission('children.manage', tenant), async (req, res, next) => {
  try {
    const { rows } = await query(
      'UPDATE children SET active = false WHERE id = $1 AND kindergarten_id = $2 AND active = true RETURNING id',
      [req.params.childId, req.tenantId]);
    if (!rows.length) return res.status(404).json({ error: 'child not found' });
    await audit(req.user.id, req.tenantId, 'child.archived', rows[0].id);
    res.status(204).end();
  } catch (err) { next(err); }
});
