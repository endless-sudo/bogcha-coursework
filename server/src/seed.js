// Idempotent development seed: RBAC (permissions/roles), a demo kindergarten,
// groups, staff/parent accounts, synthetic children, and one invoice.
// All data is SYNTHETIC. Run:  npm run seed
import { pool } from './db.js';
import { hashPassword } from './auth/password.js';
import { protectPinfl } from './crypto/pinfl.js';

const PERMISSIONS = [
  ['groups.view', 'View groups'], ['groups.manage', 'Create/edit groups'],
  ['children.view', 'View children'], ['children.manage', 'Create/edit children'],
  ['attendance.view', 'View attendance'], ['attendance.manage', 'Record attendance'],
  ['finance.view', 'View invoices/payments'], ['finance.manage', 'Create invoices/record payments'],
];
const ROLE_PERMS = {
  kindergarten_admin: PERMISSIONS.map((p) => p[0]),
  teacher: ['groups.view', 'children.view', 'attendance.view', 'attendance.manage'],
  // Parents get NO tenant-wide permissions. They use the ownership-scoped
  // /api/me endpoints so they can only ever see their own linked children.
  parent: [],
};

async function main() {
  const c = await pool.connect();
  try {
    await c.query('BEGIN');

    for (const [key, desc] of PERMISSIONS)
      await c.query('INSERT INTO permissions (key, description) VALUES ($1,$2) ON CONFLICT (key) DO NOTHING', [key, desc]);

    const roleId = {};
    for (const key of Object.keys(ROLE_PERMS)) {
      await c.query(
        `INSERT INTO roles (key, name, description) VALUES ($1,$2,'') ON CONFLICT (key) DO NOTHING`,
        [key, key.replace('_', ' ')]
      );
      roleId[key] = (await c.query('SELECT id FROM roles WHERE key = $1', [key])).rows[0].id;
      for (const perm of ROLE_PERMS[key])
        await c.query('INSERT INTO role_permissions (role_id, permission_key) VALUES ($1,$2) ON CONFLICT DO NOTHING', [roleId[key], perm]);
    }

    const existing = await c.query("SELECT id FROM kindergartens WHERE name = 'Quyoshcha Demo'");
    if (existing.rowCount > 0) {
      await c.query('COMMIT');
      console.log('Seed: demo kindergarten already present — RBAC refreshed, data left as-is.');
      return;
    }

    const kg = (await c.query(
      `INSERT INTO kindergartens (name, address, phone, hours, monthly_fee)
       VALUES ('Quyoshcha Demo','12 Demo Street, Tashkent','+998710000000','07:30-18:30', 150000000) RETURNING id`
    )).rows[0].id;

    const gKichik = (await c.query('INSERT INTO groups (kindergarten_id, name, capacity) VALUES ($1,$2,$3) RETURNING id', [kg, 'Kichik guruh', 20])).rows[0].id;
    const gKatta = (await c.query('INSERT INTO groups (kindergarten_id, name, capacity) VALUES ($1,$2,$3) RETURNING id', [kg, 'Katta guruh', 25])).rows[0].id;

    const pw = await hashPassword('Admin12345!xz');
    async function user(phone, name, role) {
      const r = await c.query(
        `INSERT INTO users (phone, name, password, role) VALUES ($1,$2,$3,$4)
         ON CONFLICT (phone) DO UPDATE SET name = EXCLUDED.name RETURNING id`,
        [phone, name, pw, role]
      );
      return r.rows[0].id;
    }
    const admin = await user('+998900000001', 'Demo Admin', 'admin');
    const teacher = await user('+998900000010', 'Demo Teacher', 'staff');
    const parent = await user('+998901234567', 'Test Parent', 'parent'); // from M2 registration

    for (const [uid, role] of [[admin, 'kindergarten_admin'], [teacher, 'teacher'], [parent, 'parent']]) {
      await c.query('INSERT INTO memberships (user_id, kindergarten_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [uid, kg]);
      await c.query('INSERT INTO membership_roles (user_id, kindergarten_id, role_id) VALUES ($1,$2,$3) ON CONFLICT DO NOTHING', [uid, kg, roleId[role]]);
    }
    await c.query('INSERT INTO staff_groups (user_id, group_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [teacher, gKichik]);

    const kids = [
      ['Aziza Karimova', '2021-03-14', gKichik, '31403216540011'],
      ['Jasur Oripov', '2021-07-02', gKichik, '30207216540022'],
      ['Madina Yusupova', '2020-11-20', gKatta, '32011206540033'],
      ['Sardor Alimov', '2020-05-09', gKatta, '30905206540044'],
    ];
    let firstChild;
    for (const [name, dob, grp, pinfl] of kids) {
      const p = protectPinfl(pinfl);
      const id = (await c.query(
        `INSERT INTO children (kindergarten_id, group_id, name, birth_date, pinfl_ciphertext, pinfl_digest, pinfl_last4)
         VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
        [kg, grp, name, dob, p.ciphertext, p.digest, p.last4]
      )).rows[0].id;
      firstChild = firstChild || id;
    }
    await c.query('INSERT INTO parent_links (parent_id, child_id) VALUES ($1,$2) ON CONFLICT DO NOTHING', [parent, firstChild]);
    await c.query(
      "INSERT INTO invoices (child_id, month, amount, due_date) VALUES ($1,'2026-10',150000000,'2026-10-10')",
      [firstChild]
    );

    await c.query('COMMIT');
    console.log('Seed complete.');
    console.log('  Admin:   +998900000001 / Admin12345!xz  (kindergarten_admin — all permissions)');
    console.log('  Teacher: +998900000010 / Admin12345!xz  (attendance)');
    console.log('  Parent:  +998901234567 / <your M2 password> (also linked to a child)');
  } catch (err) {
    await c.query('ROLLBACK');
    throw err;
  } finally {
    c.release();
    await pool.end();
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
