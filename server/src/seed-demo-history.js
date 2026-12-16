// Optional, repeatable synthetic data for a local coursework database.
import { pool } from './db.js';

const url = new URL(process.env.DATABASE_URL || 'invalid:');
if (process.env.NODE_ENV === 'production' || !['localhost','127.0.0.1','::1','[::1]'].includes(url.hostname)) {
  throw new Error('Demo history is restricted to a local development database.');
}
const c = await pool.connect();
try {
  await c.query('BEGIN');
  const kg = (await c.query("SELECT id FROM kindergartens WHERE name = 'Quyoshcha Demo' ORDER BY id LIMIT 1")).rows[0];
  const admin = (await c.query("SELECT id FROM users WHERE phone = '+998900000001'")).rows[0];
  if (!kg || !admin) throw new Error('Run the standard development seed first.');
  const names = [
    ['Demo Sunflowers', ['Laylo Example','Bekzod Example','Nargiza Example','Timur Example']],
    ['Demo Rainbows', ['Malika Example','Diyor Example','Zarina Example','Amir Example']],
    ['Demo Explorers', ['Saida Example','Kamol Example','Nilufar Example','Ali Example']]
  ];
  let index = 0;
  for (const [groupName, children] of names) {
    let group = (await c.query('SELECT id FROM groups WHERE kindergarten_id=$1 AND name=$2 LIMIT 1',[kg.id,groupName])).rows[0];
    if (!group) group = (await c.query('INSERT INTO groups (kindergarten_id,name,capacity) VALUES ($1,$2,20) RETURNING id',[kg.id,groupName])).rows[0];
    for (const name of children) {
      let child = (await c.query('SELECT id FROM children WHERE kindergarten_id=$1 AND name=$2 LIMIT 1',[kg.id,name])).rows[0];
      if (!child) child = (await c.query(
        'INSERT INTO children (kindergarten_id,group_id,name,birth_date) VALUES ($1,$2,$3,$4) RETURNING id',
        [kg.id,group.id,name,'2021-'+String(index%12+1).padStart(2,'0')+'-15'])).rows[0];
      for (let offset=0; offset<14; offset++) {
        const day = new Date(); day.setUTCDate(day.getUTCDate()-offset);
        if ([0,6].includes(day.getUTCDay())) continue;
        const iso = day.toISOString().slice(0,10);
        const absent = (index+offset)%7 === 0;
        await c.query(`INSERT INTO attendance (child_id,day,check_in,absence,recorded_by)
          VALUES ($1,$2,$3,$4,$5) ON CONFLICT (child_id,day) DO NOTHING`,
          [child.id,iso,absent ? null : iso+'T09:00:00Z',absent ? 'excused' : null,admin.id]);
      }
      for (let month=0; month<3; month++) {
        const d = new Date(); d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth()-month);
        const period = d.toISOString().slice(0,7);
        await c.query(`INSERT INTO invoices (child_id,month,amount,due_date) VALUES ($1,$2,150000000,$3)
          ON CONFLICT (child_id,month) DO NOTHING`,[child.id,period,period+'-10']);
        const invoice = (await c.query('SELECT id FROM invoices WHERE child_id=$1 AND month=$2',[child.id,period])).rows[0];
        if ((index+month)%4 !== 0) await c.query(`INSERT INTO payments (invoice_id,amount,reference,recorded_by)
          VALUES ($1,150000000,$2,$3) ON CONFLICT (reference) DO NOTHING`,
          [invoice.id,'BOGCHA-DEMO-'+child.id+'-'+period,admin.id]);
      }
      index++;
    }
  }
  await c.query('COMMIT');
  console.log('Local synthetic demo history is ready.');
} catch (error) {
  await c.query('ROLLBACK'); throw error;
} finally { c.release(); await pool.end(); }
