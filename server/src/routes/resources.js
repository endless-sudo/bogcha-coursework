// Tenant-scoped resources, mounted at /api/kindergartens/:kid
// Every route is permission-checked and mutations are audited.
import { Router } from 'express';
import { query } from '../db.js';
import { requireAuth } from '../auth/middleware.js';
import { requirePermission, permissionsFor } from '../rbac.js';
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
    let sql = 'SELECT id, name, birth_date::text AS birth_date, group_id, active, pinfl_last4 FROM children WHERE kindergarten_id = $1 AND active = true';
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

// Daily attendance counts for the selected period. Counts describe recorded
// attendance for the tenant; the current active roster supplies the baseline.
resourcesRouter.get('/attendance/summary', requirePermission('attendance.view', tenant), async (req, res, next) => {
  try {
    const end = String(req.query.end || '');
    const days = Number(req.query.days || 14);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(end) || !Number.isFinite(Date.parse(end)) ||
        new Date(end).toISOString().slice(0, 10) !== end || !Number.isInteger(days) || days < 1 || days > 31)
      return res.status(400).json({ error: 'Valid end date and 1–31 days required' });
    const { rows } = await query(
      `WITH dates AS (
         SELECT generate_series($2::date - ($3::int - 1), $2::date, interval '1 day')::date AS day
       ), roster AS (
         SELECT count(*)::int AS total FROM children WHERE kindergarten_id = $1 AND active
       )
       SELECT to_char(d.day, 'YYYY-MM-DD') AS day, r.total,
         count(a.id) FILTER (WHERE a.check_in IS NOT NULL)::int AS present,
         count(a.id) FILTER (WHERE a.absence IS NOT NULL)::int AS absent
       FROM dates d CROSS JOIN roster r
       LEFT JOIN attendance a ON a.day = d.day AND a.child_id IN
         (SELECT id FROM children WHERE kindergarten_id = $1 AND active)
       GROUP BY d.day, r.total ORDER BY d.day`, [req.tenantId, end, days]);
    res.json({ days: rows });
  } catch (err) { next(err); }
});

resourcesRouter.get('/finance/summary', requirePermission('finance.view', tenant), async (req, res, next) => {
  try {
    const base = `WITH balances AS (
      SELECT i.id, i.child_id, c.name AS child_name, i.month, i.amount, i.due_date,
        COALESCE(sum(p.amount), 0) AS paid
      FROM invoices i JOIN children c ON c.id = i.child_id
      LEFT JOIN payments p ON p.invoice_id = i.id
      WHERE c.kindergarten_id = $1
      GROUP BY i.id, c.name
    )`;
    const totals = (await query(base + ` SELECT count(*)::int AS invoices,
      COALESCE(sum(amount),0) AS billed, COALESCE(sum(paid),0) AS paid,
      COALESCE(sum(GREATEST(amount-paid,0)),0) AS outstanding,
      count(*) FILTER (WHERE amount > paid AND due_date < CURRENT_DATE)::int AS overdue
      FROM balances`, [req.tenantId])).rows[0];
    const invoices = (await query(base + ` SELECT *, amount-paid AS balance FROM balances
      ORDER BY due_date DESC, child_name LIMIT 200`, [req.tenantId])).rows;
    const payments = (await query(`SELECT p.id, p.amount, p.reference, p.created_at, i.month, c.name AS child_name
      FROM payments p JOIN invoices i ON i.id = p.invoice_id JOIN children c ON c.id = i.child_id
      WHERE c.kindergarten_id = $1 ORDER BY p.created_at DESC LIMIT 50`, [req.tenantId])).rows;
    res.json({ totals, invoices, payments });
  } catch (err) { next(err); }
});

// Show only activity categories the current tenant role may view.
resourcesRouter.get('/activity', requirePermission('children.view', tenant), async (req, res, next) => {
  try {
    const permissions = await permissionsFor(req.user, req.tenantId);
    const can = key => permissions.has('*') || permissions.has(key);
    const actions = ['child.created','child.updated','child.archived'];
    if (can('groups.view')) actions.push('group.created');
    if (can('attendance.view')) actions.push('attendance.recorded');
    if (can('finance.view')) actions.push('invoice.created','payment.recorded');
    const { rows } = await query(
      'SELECT action, created_at FROM audit WHERE kindergarten_id=$1 AND action=ANY($2::text[]) ORDER BY created_at DESC LIMIT 12',
      [req.tenantId, actions]);
    res.json({ activity: rows });
  } catch (err) { next(err); }
});
