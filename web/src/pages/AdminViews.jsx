import { useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import { Badge, Button, Card, EmptyState, Input, Select, Spinner } from '../components/ui.jsx';
import { Modal } from '../components/Modal.jsx';
import { formatDate, formatUZS } from '../lib/format.js';

export function localDay(date = new Date()) {
  return [date.getFullYear(), String(date.getMonth()+1).padStart(2,'0'), String(date.getDate()).padStart(2,'0')].join('-');
}
function useResource(path, version = 0) {
  const [state, setState] = useState({ data: null, error: '', loading: true });
  useEffect(() => {
    let live = true;
    if (!path) { setState({data:null,error:'',loading:false}); return; }
    setState({data:null,error:'',loading:true});
    api(path).then(data => { if (live) setState({data,error:'',loading:false}); })
      .catch(error => { if (live) setState({data:null,error:error.message,loading:false}); });
    return () => { live = false; };
  }, [path, version]);
  return state;
}
function State({ resource }) {
  if (resource.loading) return <div className="av-state"><Spinner/> Loading…</div>;
  if (resource.error) return <div className="av-error" role="alert">{resource.error}</div>;
  return null;
}
function Heading({ title, subtitle, children }) {
  return <div className="av-heading"><div><h2>{title}</h2><p>{subtitle}</p></div>{children}</div>;
}
function Metric({ label, value, tone = '' }) {
  return <div className={'av-metric '+tone}><span>{label}</span><strong>{value}</strong></div>;
}
function status(record) {
  return record?.check_in ? 'Present' : record?.absence ? 'Absent' : 'Not recorded';
}
function Status({ record }) {
  const s = status(record);
  return <Badge tone={s === 'Present' ? 'success' : s === 'Absent' ? 'warning' : 'neutral'}>{s}</Badge>;
}

export function OverviewInsights({ kgId, version, onNavigate }) {
  const day = localDay();
  const attendance = useResource(kgId ? '/kindergartens/'+kgId+'/attendance/summary?end='+day+'&days=14' : null, version);
  const finance = useResource(kgId ? '/kindergartens/'+kgId+'/finance/summary' : null, version);
  const activity = useResource(kgId ? '/kindergartens/'+kgId+'/activity' : null, version);
  const days = attendance.data?.days || [];
  const max = Math.max(1, ...days.map(d => d.total));
  return <div className="av-overview">
    <Card className="av-chart">
      <Heading title="Attendance trend" subtitle="Recorded attendance over the last 14 days"/>
      <State resource={attendance}/>
      {!!days.length && <>
        <div className="av-chart-bars" role="img" aria-label={days.map(d => d.day+': '+d.present+' present, '+d.absent+' absent').join('; ')}>
          {days.map(d => <div key={d.day} className="av-bar-column" title={d.day+': '+d.present+' present, '+d.absent+' absent'}>
            <div className="av-bar-stack"><i className="present" style={{height:(d.present/max*100)+'%'}}/><i className="absent" style={{height:(d.absent/max*100)+'%'}}/></div>
            <small>{d.day.slice(-2)}</small>
          </div>)}
        </div>
        <div className="av-legend"><span><i className="present"/> Present</span><span><i className="absent"/> Absent</span><span>Day of month</span></div>
      </>}
    </Card>
    <Card><Heading title="Finance snapshot" subtitle="All recorded invoices"/>
      <State resource={finance}/>
      {finance.data && <div className="av-snapshot">
        <div><span>Billed</span><strong>{formatUZS(finance.data.totals.billed)}</strong></div>
        <div><span>Paid</span><strong>{formatUZS(finance.data.totals.paid)}</strong></div>
        <div><span>Outstanding</span><strong>{formatUZS(finance.data.totals.outstanding)}</strong></div>
        <Button variant="outline" onClick={() => onNavigate('finance')}>Open finance →</Button>
      </div>}
    </Card>
    <Card className="av-activity"><Heading title="Recent activity" subtitle="Latest recorded changes in this workspace"/>
      <State resource={activity}/>
      {activity.data && <ul>{activity.data.activity.map((a,i) => <li key={a.created_at+'-'+i}>
        <strong>{({'child.created':'Child added','child.updated':'Child updated','child.archived':'Child archived','group.created':'Group created','attendance.recorded':'Attendance recorded','invoice.created':'Invoice created','payment.recorded':'Payment recorded'})[a.action] || a.action}</strong>
        <time dateTime={a.created_at}>{new Date(a.created_at).toLocaleString()}</time>
      </li>)}</ul>}
      {activity.data && !activity.data.activity.length && <EmptyState title="No recent activity" hint="Changes will appear here as staff use the workspace."/>}
    </Card>
  </div>;
}

export function AttendanceView({ kgId, children, groups, onChanged }) {
  const [day, setDay] = useState(localDay());
  const [group, setGroup] = useState('');
  const [filter, setFilter] = useState('all');
  const [version, setVersion] = useState(0);
  const [busy, setBusy] = useState('');
  const [message, setMessage] = useState('');
  const resource = useResource(kgId && day ? '/kindergartens/'+kgId+'/attendance?day='+day : null, version);
  const records = useMemo(() => Object.fromEntries((resource.data?.attendance || []).map(a => [a.child_id,a])), [resource.data]);
  const roster = children.filter(c => !group || c.group_id === group);
  const visible = roster.filter(c => filter === 'all' || status(records[c.id]) === filter);
  async function mark(child, value) {
    setBusy(child.id); setMessage('');
    try {
      const body = value === 'Present' ? {check_in:new Date(day+'T09:00:00').toISOString()} : {absence:'excused'};
      await api('/kindergartens/'+kgId+'/attendance', {method:'POST',body:{child_id:child.id,day,...body}});
      setVersion(v => v+1); onChanged?.(); setMessage('Attendance saved for '+child.name+'.');
    } catch (e) { setMessage('Could not save: '+e.message); }
    finally { setBusy(''); }
  }
  return <div className="av-stack">
    <div className="av-metrics">
      <Metric label="Roster" value={roster.length}/>
      <Metric label="Present" value={roster.filter(c => status(records[c.id]) === 'Present').length} tone="green"/>
      <Metric label="Absent" value={roster.filter(c => status(records[c.id]) === 'Absent').length} tone="amber"/>
      <Metric label="Not recorded" value={roster.filter(c => status(records[c.id]) === 'Not recorded').length}/>
    </div>
    <Card>
      <Heading title="Daily register" subtitle="Review and record attendance for a selected day"/>
      <div className="av-filters">
        <Input id="attendance-day" label="Date" type="date" value={day} max={localDay()} onChange={e => setDay(e.target.value)}/>
        <Select id="attendance-group" label="Group" value={group} onChange={e => setGroup(e.target.value)}>
          <option value="">All groups</option>{groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
        </Select>
        <Select id="attendance-status" label="Status" value={filter} onChange={e => setFilter(e.target.value)}>
          {['all','Present','Absent','Not recorded'].map(s => <option key={s} value={s}>{s === 'all' ? 'All statuses' : s}</option>)}
        </Select>
      </div>
      {message && <p className="av-message" role="status">{message}</p>}
      <State resource={resource}/>
      {!resource.loading && !resource.error && <div className="av-table-wrap"><table className="av-table"><thead><tr><th>Child</th><th>Group</th><th>Status</th><th>Record attendance</th></tr></thead>
        <tbody>{visible.map(c => <tr key={c.id}><td><strong>{c.name}</strong></td><td>{groups.find(g => g.id === c.group_id)?.name || '—'}</td>
          <td><Status record={records[c.id]}/></td><td><div className="av-actions">
            <Button size="sm" variant="outline" disabled={!!busy || !day} onClick={() => mark(c,'Present')}>Present</Button>
            <Button size="sm" variant="ghost" disabled={!!busy || !day} onClick={() => mark(c,'Absent')}>Absent</Button>
          </div></td></tr>)}</tbody></table>
        {!visible.length && <EmptyState title="No matching children" hint="Change the group or status filter."/>}
      </div>}
    </Card>
  </div>;
}

export function FinanceView({ kgId, children, version, onOpenChild }) {
  const [filter, setFilter] = useState('all');
  const [selected, setSelected] = useState('');
  const resource = useResource(kgId ? '/kindergartens/'+kgId+'/finance/summary' : null, version);
  const data = resource.data;
  const invoices = (data?.invoices || []).filter(i => filter === 'all' || (filter === 'paid' ? Number(i.balance) <= 0 : Number(i.balance) > 0));
  return <div className="av-stack">
    <State resource={resource}/>
    {data && <>
      <div className="av-metrics">
        <Metric label="Invoiced" value={formatUZS(data.totals.billed)}/>
        <Metric label="Payments recorded" value={formatUZS(data.totals.paid)} tone="green"/>
        <Metric label="Outstanding" value={formatUZS(data.totals.outstanding)} tone="amber"/>
        <Metric label="Overdue invoices" value={data.totals.overdue}/>
      </div>
      <Card>
        <Heading title="Invoice register" subtitle="Latest 200 invoices · amounts in UZS"/>
        <div className="av-filters">
          <Select id="invoice-filter" label="Payment status" value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="all">All invoices</option><option value="due">Outstanding</option><option value="paid">Paid</option>
          </Select>
          <Select id="invoice-child" label="Child for new invoice" value={selected} onChange={e => setSelected(e.target.value)}>
            <option value="">Select child</option>{children.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
          <Button disabled={!selected} onClick={() => onOpenChild(children.find(c => c.id === selected))}>Manage invoices</Button>
        </div>
        <div className="av-table-wrap"><table className="av-table"><thead><tr><th>Child</th><th>Month</th><th>Due date</th><th>Amount</th><th>Balance</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>{invoices.map(i => <tr key={i.id}><td><strong>{i.child_name}</strong></td><td>{i.month}</td><td>{formatDate(i.due_date)}</td>
            <td>{formatUZS(i.amount)}</td><td>{formatUZS(Math.max(0,Number(i.balance)))}</td>
            <td><Badge tone={Number(i.balance) <= 0 ? 'success' : 'warning'}>{Number(i.balance) <= 0 ? 'Paid' : 'Due'}</Badge></td>
            <td><Button size="sm" variant="outline" onClick={() => onOpenChild(children.find(c => c.id === i.child_id) || {id:i.child_id,name:i.child_name})}>View</Button></td>
          </tr>)}</tbody></table>
          {!invoices.length && <EmptyState title="No invoices to show" hint="Select a child to manage invoices."/>}
        </div>
      </Card>
      <Card><Heading title="Payment history" subtitle="Most recent 50 manual payment records"/>
        <div className="av-table-wrap"><table className="av-table"><thead><tr><th>Child</th><th>Month</th><th>Reference</th><th>Recorded</th><th>Amount</th></tr></thead>
          <tbody>{data.payments.map(p => <tr key={p.id}><td>{p.child_name}</td><td>{p.month}</td><td>{p.reference}</td><td>{formatDate(p.created_at)}</td><td>{formatUZS(p.amount)}</td></tr>)}</tbody></table>
          {!data.payments.length && <EmptyState title="No payments recorded" hint="Payments appear here after they are recorded against an invoice."/>}
        </div>
      </Card>
    </>}
  </div>;
}

export function ChildEditor({ kgId, child, groups, onClose, onDone }) {
  const [form, setForm] = useState({name:child.name, birth_date:String(child.birth_date).slice(0,10), group_id:child.group_id});
  const [archive, setArchive] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const change = key => e => setForm(f => ({...f,[key]:e.target.value}));
  async function save(e) {
    e.preventDefault(); setBusy(true); setError('');
    try {
      await api('/kindergartens/'+kgId+'/children/'+child.id, {method:archive ? 'DELETE' : 'PUT', ...(archive ? {} : {body:form})});
      onDone(archive ? 'Child archived.' : 'Child updated.'); onClose();
    } catch (err) { setError(err.message); } finally { setBusy(false); }
  }
  return <Modal open title={archive ? 'Archive child' : 'Edit child'} description={archive ? 'Historical attendance and invoices will be preserved.' : 'Update the child’s details and group.'} onClose={onClose}>
    <form onSubmit={save} className="space-y-4">
      {archive ? <p>Archive <strong>{child.name}</strong>? The child will leave the active roster.</p> : <>
        <Input id="edit-name" label="Full name" value={form.name} onChange={change('name')} required/>
        <Input id="edit-dob" label="Birth date" type="date" value={form.birth_date} onChange={change('birth_date')} required/>
        <Select id="edit-group" label="Group" value={form.group_id} onChange={change('group_id')} required>
          {groups.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
        </Select>
      </>}
      {error && <div className="av-error" role="alert">{error}</div>}
      <div className="av-actions">
        {!archive && <Button type="button" variant="ghost" onClick={() => setArchive(true)}>Archive</Button>}
        <Button type="button" variant="outline" onClick={() => archive ? setArchive(false) : onClose()}>Cancel</Button>
        <Button disabled={busy} variant={archive ? 'destructive' : 'primary'}>{busy ? 'Saving…' : archive ? 'Confirm archive' : 'Save changes'}</Button>
      </div>
    </form>
  </Modal>;
}
