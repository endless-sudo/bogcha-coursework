// Disposable loopback PostgreSQL only. Never points at the deployed service.
import { writeFile } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const url = new URL(process.env.DATABASE_URL || 'invalid:');
if (url.hostname !== '127.0.0.1' || url.username !== 'qa' ||
    url.port !== process.env.QA_PG_PORT || !process.env.QA_WORK) throw Error('Disposable QA database required');
const source = (file) => pathToFileURL(resolve(process.env.QA_WORK, 'server/src', file)).href;
const { createApp } = await import(source('app.js'));
const { pool } = await import(source('db.js'));
const server = createApp().listen(0, '127.0.0.1');
await new Promise(resolve => server.once('listening', resolve));
const base = 'http://127.0.0.1:' + server.address().port;
const results = [];
async function test(name, path, expected, { method = 'GET', body, token, headers = {} } = {}) {
  try {
    const r = await fetch(base + path, { method, headers: {
      ...(body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: 'Bearer ' + token } : {}), ...headers
    }, body: body ? JSON.stringify(body) : undefined });
    const data = await r.json().catch(() => null);
    results.push({ name, expected, actual: r.status, pass: expected.includes(r.status) });
    return data;
  } catch (e) {
    results.push({ name, expected, error: e.name, pass: false });
  }
}
try {
  await test('Health', '/api/health', [200]);
  await test('Anonymous denial', '/api/kindergartens', [401]);
  await test('Invalid token denial', '/api/kindergartens', [401], { token: 'invalid' });
  await test('Invalid registration', '/api/auth/register', [400], { method: 'POST', body: { name: 'x', phone: 'bad', password: 'short' } });
  const admin = await test('Admin login', '/api/auth/login', [200], {
    method: 'POST', body: { phone: '+998900000001', password: 'Admin12345!xz' }
  });
  if (!admin?.accessToken) throw Error('Admin login failed');
  const token = admin.accessToken;
  const registration = await test('Valid parent registration', '/api/auth/register', [201], { method: 'POST', body: { name: 'QA Parent', phone: '+998900000099', password: 'TestPassword123!' } });
  if (registration?.user) results.push({ name: 'Registration grants parent role', pass: registration.user.role === 'parent' });
  const list = await test('List kindergartens', '/api/kindergartens', [200], { token });
  const kid = list?.kindergartens?.[0]?.id;
  if (!kid) throw Error('No seeded kindergarten');
  const prefix = '/api/kindergartens/' + kid;
  const parent = await test('Parent login', '/api/auth/login', [200], {
    method: 'POST', body: { phone: '+998901234567', password: 'Admin12345!xz' }
  });
  if (parent?.accessToken) {
    await test('Parent linked children', '/api/me/children', [200], { token: parent.accessToken });
    await test('Parent denied tenant groups', prefix + '/groups', [403], { token: parent.accessToken });
  }
  await test('Unknown tenant denied', '/api/kindergartens/' + randomUUID() + '/groups', [403], { token });
  await test('Invalid group rejected', prefix + '/groups', [400], { method: 'POST', token, body: { name: 'QA', capacity: -1 } });
  const group = await test('Create group', prefix + '/groups', [201], {
    method: 'POST', token, body: { name: "QA '); DROP TABLE children; --", capacity: 10 }
  });
  if (!group?.group?.id) throw Error('Group creation failed');
  await test('Read groups after SQL metacharacters', prefix + '/groups', [200], { token });
  const child = await test('Create synthetic child', prefix + '/children', [201], {
    method: 'POST', token, body: { group_id: group.group.id, name: 'QA Synthetic Child', birth_date: '2022-01-01', pinfl: '00000000000000' }
  });
  if (!child?.child?.id) throw Error('Child creation failed');
  const childId = child.child.id;
  results.push({ name: 'PINFL masked in response', pass: /^\*+\d{4}$/.test(child.child.pinfl || '') && !('pinfl_ciphertext' in child.child) });
  await test('Read children', prefix + '/children', [200], { token });
  const day = '2026-12-16';
  await test('Record attendance', prefix + '/attendance', [201], { method: 'POST', token,
    body: { child_id: childId, day, check_in: day + 'T08:00:00Z' } });
  await test('Update attendance via upsert', prefix + '/attendance', [201], { method: 'POST', token,
    body: { child_id: childId, day, absence: 'excused' } });
  await test('Read attendance', prefix + '/attendance?day=' + day, [200], { token });
  const invoice = await test('Create invoice', prefix + '/invoices', [201], { method: 'POST', token,
    body: { child_id: childId, month: '2026-12', amount: 100, due_date: day } });
  if (invoice?.invoice?.id) {
    await test('Record manual payment', prefix + '/payments', [201], { method: 'POST', token,
      body: { invoice_id: invoice.invoice.id, amount: 100, reference: 'QA-LOCAL' } });
    const invoices = await test('Read invoice balance', prefix + '/children/' + childId + '/invoices', [200], { token });
    results.push({ name: 'Paid balance is zero', pass: invoices?.invoices?.[0]?.balance === 0 });
  }
  const activity = await test('Workspace activity', prefix + '/activity', [200], { token });
  results.push({ name: 'Activity includes recorded changes', pass: activity?.activity?.some(a => a.action === 'child.created') });
  if (parent?.accessToken) await test('Parent denied activity', prefix + '/activity', [403], { token: parent.accessToken });
  const trend = await test('Attendance trend summary', prefix + '/attendance/summary?end=2026-12-16&days=14', [200], { token });
  results.push({ name: 'Trend contains recorded absence', pass: trend?.days?.length === 14 && trend.days.at(-1).absent >= 1 });
  await test('Invalid trend date rejected', prefix + '/attendance/summary?end=2026-02-31', [400], { token });
  const finance = await test('Finance summary', prefix + '/finance/summary', [200], { token });
  results.push({ name: 'Finance summary includes paid invoice and payment', pass: finance?.invoices?.some(i => i.child_id === childId && Number(i.balance) === 0) && finance?.payments?.some(p => p.reference === 'QA-LOCAL') });
  if (parent?.accessToken) {
    await test('Parent denied attendance summary', prefix + '/attendance/summary?end=2026-12-16', [403], { token: parent.accessToken });
    await test('Parent denied finance summary', prefix + '/finance/summary', [403], { token: parent.accessToken });
  }
  await test('General child PUT supported', prefix + '/children/' + childId, [200, 204], {
    method: 'PUT', token, body: { name: 'QA Updated', birth_date: '2022-01-01', group_id: group.group.id }
  });
  await test('General child DELETE supported', prefix + '/children/' + childId, [200, 204], { method: 'DELETE', token });
  await test('Archived child cannot be updated', prefix + '/children/' + childId, [404], { method: 'PUT', token, body: { name: 'Archived', birth_date: '2022-01-01', group_id: group.group.id } });
  if (admin.refreshToken) {
    await test('Refresh access token', '/api/auth/refresh', [200], { method: 'POST', body: { refreshToken: admin.refreshToken } });
    await test('Logout revokes refresh token', '/api/auth/logout', [204], { method: 'POST', body: { refreshToken: admin.refreshToken } });
    await test('Revoked refresh denied', '/api/auth/refresh', [401], { method: 'POST', body: { refreshToken: admin.refreshToken } });
  }
  if (parent?.refreshToken) await test('Parent logout', '/api/auth/logout', [204], { method: 'POST', body: { refreshToken: parent.refreshToken } });
} catch (e) {
  results.push({ name: 'Audit interruption', pass: false, error: e.message });
} finally {
  server.close();
  await pool.end();
}
await writeFile('local-integration-results.json', JSON.stringify({
  checkedAt: new Date().toISOString(), scope: 'Disposable local PostgreSQL and copied coursework source', results
}, null, 2) + '\n');
console.log(JSON.stringify(results, null, 2));


if (results.some(r => !r.pass)) process.exitCode = 1;
