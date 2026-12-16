import { useEffect, useState, useCallback } from 'react';
import { api } from '../api.js';
import { OverviewInsights, AttendanceView, FinanceView, ChildEditor, localDay } from './AdminViews.jsx';
import { AppShell } from '../components/AppShell.jsx';
import { Modal } from '../components/Modal.jsx';
import { Button, Card, Input, Select, Stat, Badge, Spinner, EmptyState } from '../components/ui.jsx';
import { IconOverview, IconChildren, IconFinance, IconPlus, IconCheck, IconCalendar } from '../components/icons.jsx';
import { formatUZS, uzsToTiyin, formatDate } from '../lib/format.js';
import { useLang } from '../i18n.jsx';

const today = () => localDay();

export default function AdminDashboard({ user, onLogout }) {
  const { t } = useLang();
  const NAV = [
    { key: 'overview', label: t('nav.overview'), icon: <IconOverview /> },
    { key: 'children', label: t('nav.children'), icon: <IconChildren /> },
    { key: 'attendance', label: t('nav.attendance'), icon: <IconCalendar /> },
    { key: 'finance', label: t('nav.finance'), icon: <IconFinance /> },
  ];
  const [section, setSection] = useState('overview');
  const [search, setSearch] = useState('');
  const [childGroup, setChildGroup] = useState('');
  const [kg, setKg] = useState(null);
  const [groups, setGroups] = useState([]);
  const [children, setChildren] = useState([]);
  const [attendance, setAttendance] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [modal, setModal] = useState(null);
  const [version, setVersion] = useState(0);
  const [toast, setToast] = useState('');
  useEffect(() => { if (!toast) return; const timer = setTimeout(() => setToast(''), 3500); return () => clearTimeout(timer); }, [toast]);
  function changed(message) {
    if (message) setToast(message);
    setVersion(v => v + 1);
    if (kg) api('/kindergartens/'+kg.id+'/attendance?day='+today())
      .then(d => setAttendance(Object.fromEntries(d.attendance.map(a => [a.child_id,a])))).catch(() => {});
  }

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const { kindergartens } = await api('/kindergartens');
      const k = kindergartens[0];
      if (!k) { setError(t('err.noKg')); setLoading(false); return; }
      setKg(k);
      const [{ groups }, { children }, { attendance }] = await Promise.all([
        api(`/kindergartens/${k.id}/groups`),
        api(`/kindergartens/${k.id}/children`),
        api(`/kindergartens/${k.id}/attendance?day=${today()}`),
      ]);
      setVersion(v => v + 1);
      setGroups(groups); setChildren(children);
      setAttendance(Object.fromEntries(attendance.map((a) => [a.child_id, a])));
    } catch (err) { setError(err.message); } finally { setLoading(false); }
  }, [t]);
  useEffect(() => { load(); }, [load]);

  const groupName = (id) => groups.find((g) => g.id === id)?.name || '—';
  const capacity = groups.reduce((n, g) => n + g.capacity, 0);
  const present = Object.values(attendance).filter((a) => a.check_in).length;

  async function mark(child, body) {
    try {
      const { attendance: rec } = await api(`/kindergartens/${kg.id}/attendance`, { method: 'POST', body: { child_id: child.id, day: today(), ...body } });
      setAttendance((a) => ({ ...a, [child.id]: rec }));
    } catch (err) { alert(err.message); }
  }

  const statusBadge = (c) => {
    const a = attendance[c.id];
    if (a?.check_in) return <Badge tone="success">{t('badge.present')}</Badge>;
    if (a?.absence) return <Badge tone="warning">{t('badge.absent')}</Badge>;
    return <Badge>—</Badge>;
  };

  const visibleChildren = children.filter(c => (!childGroup || c.group_id === childGroup) && (c.name.toLowerCase().includes(search.toLowerCase()) || groupName(c.group_id).toLowerCase().includes(search.toLowerCase())));

  const actions = section === 'children' && kg ? (
    <>
      <Button variant="outline" size="sm" onClick={() => setModal('group')}><IconPlus /> {t('btn.group')}</Button>
      <Button size="sm" onClick={() => setModal('child')}><IconPlus /> {t('btn.child')}</Button>
    </>
  ) : null;

  return (
    <AppShell user={user} onLogout={onLogout} nav={NAV} active={section} searchValue={search} onNavigate={setSection} onSearch={q => { setSearch(q); if (q.trim()) setSection('children'); }} actions={actions}>
      {loading && <div className="flex items-center gap-2 text-sm text-muted-foreground"><Spinner /> {t('common.loading')}</div>}
      {error && <div className="rounded-md border border-danger/20 bg-danger/10 px-4 py-3 text-sm text-danger">{error}</div>}

      {!loading && kg && (
        <>
          {section === 'overview' && (
            <div className="bog-overview space-y-6">
              <div className="relative overflow-hidden rounded-2xl border border-border">
                <img src="/img/classroom.jpg" alt="" className="h-36 w-full object-cover sm:h-44" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-black/10" />
                <div className="absolute bottom-0 p-5 text-white">
                  <h2 className="font-display text-2xl font-bold">{kg.name}</h2>
                  <p className="text-sm text-white/80">{kg.address}</p>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
                <Stat icon={<IconOverview />} tone="blue" label={t('ov.groups')} value={groups.length} />
                <Stat icon={<IconChildren />} tone="rose" label={t('ov.children')} value={children.length} />
                <Stat icon={<IconOverview />} tone="amber" label={t('ov.capacity')} value={capacity} sub={`${Math.round((children.length / Math.max(capacity, 1)) * 100)}${t('ov.filled')}`} />
                <Stat icon={<IconCheck />} tone="green" label={t('ov.present')} value={present} sub={formatDate(today())} />
              </div>
              <OverviewInsights kgId={kg.id} version={version} onNavigate={setSection}/>
              <div className="bog-overview-grid">
                <Card className="bog-capacity">
                  <div className="bog-panel-heading"><h2>Group capacity</h2><p>Active children and available places</p></div>
                  {groups.map(g => {
                    const count = children.filter(c => c.group_id === g.id).length;
                    return <div className="bog-capacity-row" key={g.id}><span>{g.name}</span><div className="bog-track" role="progressbar" aria-label={g.name} aria-valuenow={count} aria-valuemin={0} aria-valuemax={Math.max(count, g.capacity)}><i style={{width: Math.min(100, count / Math.max(1, g.capacity) * 100) + '%'}}/></div><small>{count}/{g.capacity}</small></div>;
                  })}
                  {!groups.length && <p className="bog-panel-empty">No groups yet.</p>}
                </Card>
                <Card>
                  <div className="bog-panel-heading"><h2>Quick actions</h2><p>Open frequently used tools</p></div>
                  <div className="bog-quick">
                    {NAV.filter(n => n.key !== 'overview').map(n => <button key={n.key} onClick={() => { setSearch(''); setSection(n.key); }}>{n.icon}{n.label}<span>›</span></button>)}
                  </div>
                </Card>
              </div>
              <Card>
                <div className="bog-panel-heading"><h2>{t('ov.today')}</h2><p>Current attendance status</p></div>
                <ul className="divide-y divide-border">
                  {children.map((c) => (
                    <li key={c.id} className="flex items-center justify-between px-5 py-3 text-sm">
                      <span className="font-medium">{c.name}</span>{statusBadge(c)}
                    </li>
                  ))}
                  {children.length === 0 && <li><EmptyState title={t('empty.children.t')} hint={t('empty.children.d')} /></li>}
                </ul>
              </Card>
            </div>
          )}

          {section === 'children' && (
            <Card>
              <div className="av-heading"><div><h2>Child directory</h2><p>{visibleChildren.length} active records · search by name or group</p></div></div>
              <div className="av-filters"><Select id="child-group-filter" label="Filter by group" value={childGroup} onChange={e => setChildGroup(e.target.value)}>
                <option value="">All groups</option>{groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
              </Select></div>
              <div className="av-table-wrap">
                <table className="av-table"><thead><tr><th scope="col">Child</th><th scope="col">Group</th><th scope="col">Birth date</th><th scope="col">Today</th><th scope="col">Actions</th></tr></thead>
                <tbody>{visibleChildren.map(c => <tr key={c.id}>
                  <td><div className="av-child-name"><span className="av-child-initial">{c.name[0]}</span><strong>{c.name}</strong></div></td>
                  <td>{groupName(c.group_id)}</td><td>{formatDate(c.birth_date)}</td><td>{statusBadge(c)}</td>
                  <td><div className="av-actions">
                    <Button size="sm" variant="outline" onClick={() => setModal({type:'edit',child:c})}>Edit</Button>
                    <Button size="sm" variant="ghost" onClick={() => setModal({type:'finance',child:c})}>Invoices</Button>
                  </div></td>
                </tr>)}</tbody></table>
                {!visibleChildren.length && <EmptyState title="No matching children" hint="Clear the search or add a child to a group."/>}
              </div>
            </Card>
          )}
          {section === 'attendance' && <AttendanceView kgId={kg.id} children={children} groups={groups} onChanged={() => changed()}/>}
          {section === 'finance' && <FinanceView kgId={kg.id} children={children} version={version}
            onOpenChild={child => child && setModal({type:'finance',child})}/>}
        </>
      )}

      {modal === 'group' && <GroupForm kgId={kg.id} onClose={() => setModal(null)} onDone={load} />}
      {modal === 'child' && <ChildForm kgId={kg.id} groups={groups} onClose={() => setModal(null)} onDone={load} />}
      {modal?.type === 'edit' && <ChildEditor kgId={kg.id} child={modal.child} groups={groups}
        onClose={() => setModal(null)} onDone={message => { setToast(message); load(); }}/>}
      {modal?.type === 'finance' && <FinanceModal kgId={kg.id} child={modal.child} onClose={() => { setModal(null); changed(); }} />}
      {toast && <div className="av-toast" role="status">{toast}</div>}
    </AppShell>
  );
}

function Table({ head, children }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead><tr className="text-xs uppercase tracking-wide text-muted-foreground">{head.map((h, i) => <th key={i} className="px-5 py-3 font-medium">{h}</th>)}</tr></thead>
        <tbody>{children}</tbody>
      </table>
    </div>
  );
}
const Td = ({ children, className = '' }) => <td className={`px-5 py-3 ${className}`}>{children}</td>;

function useSubmit(fn) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const run = async (e) => { e.preventDefault(); setError(''); setBusy(true); try { await fn(); } catch (err) { setError(err.message); } finally { setBusy(false); } };
  return { busy, error, run };
}
const FormError = ({ error }) => error ? <div className="rounded-md border border-danger/20 bg-danger/10 px-3 py-2 text-sm text-danger">{error}</div> : null;
function FormActions({ onClose, busy, label }) {
  const { t } = useLang();
  return <div className="flex justify-end gap-2 pt-1"><Button variant="ghost" type="button" onClick={onClose}>{t('form.cancel')}</Button><Button disabled={busy}>{busy ? t('form.saving') : label}</Button></div>;
}

function GroupForm({ kgId, onClose, onDone }) {
  const { t } = useLang();
  const [name, setName] = useState(''); const [capacity, setCapacity] = useState(20);
  const { busy, error, run } = useSubmit(async () => { await api(`/kindergartens/${kgId}/groups`, { method: 'POST', body: { name, capacity: Number(capacity) } }); onDone(); onClose(); });
  return (
    <Modal open title={t('form.addGroup')} onClose={onClose}>
      <form onSubmit={run} className="space-y-4">
        <Input id="gname" label={t('form.groupName')} value={name} onChange={(e) => setName(e.target.value)} required />
        <Input id="gcap" label={t('form.capacity')} type="number" min="1" value={capacity} onChange={(e) => setCapacity(e.target.value)} required />
        <FormError error={error} /><FormActions onClose={onClose} busy={busy} label={t('form.addGroup')} />
      </form>
    </Modal>
  );
}

function ChildForm({ kgId, groups, onClose, onDone }) {
  const { t } = useLang();
  const [form, setForm] = useState({ group_id: groups[0]?.id || '', name: '', birth_date: '', pinfl: '' });
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const { busy, error, run } = useSubmit(async () => {
    const body = { group_id: form.group_id, name: form.name, birth_date: form.birth_date };
    if (form.pinfl) body.pinfl = form.pinfl;
    await api(`/kindergartens/${kgId}/children`, { method: 'POST', body }); onDone(); onClose();
  });
  return (
    <Modal open title={t('form.addChild')} description={t('form.childDesc')} onClose={onClose}>
      <form onSubmit={run} className="space-y-4">
        <Select id="cgroup" label={t('tbl.group')} value={form.group_id} onChange={set('group_id')} required>
          {groups.map((g) => <option key={g.id} value={g.id}>{g.name}</option>)}
        </Select>
        <Input id="cname" label={t('form.fullName')} value={form.name} onChange={set('name')} required />
        <Input id="cdob" label={t('form.birthDate')} type="date" value={form.birth_date} onChange={set('birth_date')} required />
        <Input id="cpinfl" label={t('form.pinfl')} value={form.pinfl} onChange={set('pinfl')} maxLength={14} />
        <FormError error={error} /><FormActions onClose={onClose} busy={busy} label={t('form.addChild')} />
      </form>
    </Modal>
  );
}

function FinanceModal({ kgId, child, onClose }) {
  const { t } = useLang();
  const [invoices, setInvoices] = useState(null);
  const [showInvoice, setShowInvoice] = useState(false);
  const load = useCallback(async () => { const { invoices } = await api(`/kindergartens/${kgId}/children/${child.id}/invoices`); setInvoices(invoices); }, [kgId, child.id]);
  useEffect(() => { load(); }, [load]);
  async function pay(inv) {
    const ref = prompt(t('form.paymentRef')); if (!ref) return;
    try { await api(`/kindergartens/${kgId}/payments`, { method: 'POST', body: { invoice_id: inv.id, amount: inv.balance, reference: ref } }); load(); } catch (err) { alert(err.message); }
  }
  return (
    <Modal open title={`${t('inv.title')} — ${child.name}`} onClose={onClose}>
      <div className="space-y-3">
        {invoices === null && <div className="flex items-center gap-2 text-sm text-muted-foreground"><Spinner /> {t('common.loading')}</div>}
        {invoices?.length === 0 && <p className="text-sm text-muted-foreground">{t('inv.none')}</p>}
        {invoices?.map((i) => (
          <div key={i.id} className="flex items-center justify-between rounded-md border border-border px-3 py-2.5 text-sm">
            <div><div className="font-medium">{i.month}</div><div className="text-xs text-muted-foreground">{formatUZS(i.amount)} · {formatDate(i.due_date)}</div></div>
            <div className="flex items-center gap-2">
              {i.balance <= 0 ? <Badge tone="success">{t('inv.paid')}</Badge> : <Badge tone="danger">{formatUZS(i.balance)} {t('inv.due')}</Badge>}
              {i.balance > 0 && <Button variant="outline" size="sm" onClick={() => pay(i)}>{t('form.recordPayment')}</Button>}
            </div>
          </div>
        ))}
        {showInvoice ? <InvoiceForm kgId={kgId} childId={child.id} onClose={() => setShowInvoice(false)} onDone={load} />
          : <Button variant="outline" size="sm" className="w-full" onClick={() => setShowInvoice(true)}><IconPlus /> {t('form.newInvoice')}</Button>}
      </div>
    </Modal>
  );
}

function InvoiceForm({ kgId, childId, onClose, onDone }) {
  const { t } = useLang();
  const [month, setMonth] = useState(''); const [amount, setAmount] = useState(''); const [due, setDue] = useState('');
  const { busy, error, run } = useSubmit(async () => {
    await api(`/kindergartens/${kgId}/invoices`, { method: 'POST', body: { child_id: childId, month, amount: uzsToTiyin(amount), due_date: due } });
    onDone(); onClose();
  });
  return (
    <form onSubmit={run} className="space-y-3 rounded-md border border-border bg-muted/40 p-3">
      <Input id="imonth" label={t('form.month')} value={month} onChange={(e) => setMonth(e.target.value)} placeholder="2026-11" required />
      <Input id="iamount" label={t('form.amount')} type="number" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} required />
      <Input id="idue" label={t('form.dueDate')} type="date" value={due} onChange={(e) => setDue(e.target.value)} required />
      <FormError error={error} /><FormActions onClose={onClose} busy={busy} label={t('form.create')} />
    </form>
  );
}
