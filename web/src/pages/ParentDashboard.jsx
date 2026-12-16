import { useEffect, useState } from 'react';
import { api } from '../api.js';
import { Card, Badge, Button, Spinner, EmptyState } from '../components/ui.jsx';
import { formatUZS, formatDate } from '../lib/format.js';
import { useLang, LangSwitcher } from '../i18n.jsx';

export default function ParentDashboard({ user, onLogout }) {
  const { t } = useLang();
  const [children, setChildren] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/me/children').then((d) => setChildren(d.children)).catch((err) => setError(err.message));
  }, []);

  return (
    <div className="min-h-screen">
      <header className="border-b border-border bg-card">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-5 py-3.5">
          <div className="flex items-center gap-2">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-sm font-semibold text-primary-foreground">B</div>
            <span className="font-display text-[15px] font-semibold tracking-tight">Bogcha</span>
          </div>
          <div className="flex items-center gap-3">
            <LangSwitcher />
            <Button variant="ghost" size="sm" onClick={onLogout}>{t('nav.signout')}</Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-5 px-5 py-8">
        <h1 className="text-xl font-semibold tracking-tight">{t('parent.title')}</h1>
        {error && <div className="rounded-md border border-danger/20 bg-danger/10 px-4 py-3 text-sm text-danger">{error}</div>}
        {children === null && !error && <div className="flex items-center gap-2 text-sm text-muted-foreground"><Spinner /> {t('common.loading')}</div>}
        {children?.length === 0 && <EmptyState title={t('parent.none.t')} hint={t('parent.none.d')} />}
        {children?.map((c) => <ChildCard key={c.id} child={c} />)}
      </main>
    </div>
  );
}

function ChildCard({ child }) {
  const { t } = useLang();
  const [attendance, setAttendance] = useState([]);
  const [invoices, setInvoices] = useState([]);

  useEffect(() => {
    api(`/me/children/${child.id}/attendance`).then((d) => setAttendance(d.attendance)).catch(() => {});
    api(`/me/children/${child.id}/invoices`).then((d) => setInvoices(d.invoices)).catch(() => {});
  }, [child.id]);

  const outstanding = invoices.filter((i) => i.balance > 0);

  return (
    <Card className="p-5">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="font-display font-semibold">{child.name}</h2>
          <p className="text-sm text-muted-foreground">{child.group_name} · {child.kindergarten}</p>
        </div>
        {outstanding.length > 0
          ? <Badge tone="danger">{formatUZS(outstanding.reduce((n, i) => n + i.balance, 0))} {t('inv.due')}</Badge>
          : <Badge tone="success">{t('parent.paidUp')}</Badge>}
      </div>

      <div className="mt-5 grid gap-6 sm:grid-cols-2">
        <section>
          <div className="mb-2.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">{t('parent.recent')}</div>
          <ul className="space-y-2 text-sm">
            {attendance.slice(0, 5).map((a) => (
              <li key={a.day} className="flex items-center justify-between">
                <span className="text-muted-foreground">{formatDate(a.day)}</span>
                {a.check_in ? <Badge tone="success">{t('badge.present')}</Badge> : a.absence ? <Badge tone="warning">{t('badge.absent')}</Badge> : <Badge>—</Badge>}
              </li>
            ))}
            {attendance.length === 0 && <li className="text-muted-foreground">{t('parent.noRecords')}</li>}
          </ul>
        </section>
        <section>
          <div className="mb-2.5 text-xs font-medium uppercase tracking-wide text-muted-foreground">{t('parent.invoices')}</div>
          <ul className="space-y-2 text-sm">
            {invoices.slice(0, 5).map((i) => (
              <li key={i.id} className="flex items-center justify-between">
                <span className="text-muted-foreground">{i.month} · {formatUZS(i.amount)}</span>
                {i.balance <= 0 ? <Badge tone="success">{t('inv.paid')}</Badge> : <Badge tone="danger">{formatUZS(i.balance)}</Badge>}
              </li>
            ))}
            {invoices.length === 0 && <li className="text-muted-foreground">{t('parent.noInvoices')}</li>}
          </ul>
        </section>
      </div>
    </Card>
  );
}
