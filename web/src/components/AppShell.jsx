import { useState } from 'react';
import { useLang, LangSwitcher } from '../i18n.jsx';

function Logo() {
  return (
    <div className="flex items-center gap-2">
      <div className="flex h-7 w-7 items-center justify-center rounded-md bg-primary text-sm font-semibold text-primary-foreground">B</div>
      <span className="text-[15px] font-semibold tracking-tight">Bogcha</span>
    </div>
  );
}

function NavItem({ item, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`flex w-full items-center gap-2.5 rounded-md px-3 py-2 text-sm font-medium transition-colors focus-ring ${
        active ? 'bg-muted text-foreground' : 'text-muted-foreground hover:bg-muted hover:text-foreground'
      }`}
    >
      <span className={active ? 'text-accent' : 'text-muted-foreground'}>{item.icon}</span>
      {item.label}
    </button>
  );
}

// nav: [{ key, label, icon }], active key, onNavigate(key)
export function AppShell({ user, onLogout, nav, active, onNavigate, actions, children }) {
  const [open, setOpen] = useState(false);
  const { t } = useLang();
  const current = nav.find((n) => n.key === active);

  return (
    <div className="min-h-screen md:grid md:grid-cols-[15rem_1fr]">
      {/* Sidebar (desktop) */}
      <aside className="hidden border-r border-border bg-card md:flex md:flex-col">
        <div className="px-5 py-4"><Logo /></div>
        <nav className="flex-1 space-y-1 px-3">
          {nav.map((n) => <NavItem key={n.key} item={n} active={n.key === active} onClick={() => onNavigate(n.key)} />)}
        </nav>
        <div className="space-y-2 border-t border-border p-3">
          <LangSwitcher />
          <div className="truncate px-2 pt-1 text-sm font-medium text-foreground">{user.name}</div>
          <div className="px-2 text-xs capitalize text-muted-foreground">{user.role}</div>
          <button onClick={onLogout} className="w-full rounded-md px-2 py-1.5 text-left text-sm text-muted-foreground hover:bg-muted hover:text-foreground focus-ring">
            {t('nav.signout')}
          </button>
        </div>
      </aside>

      {/* Mobile top bar */}
      <div className="flex flex-col">
        <div className="flex items-center justify-between border-b border-border bg-card px-4 py-3 md:hidden">
          <Logo />
          <div className="flex items-center gap-2">
            <LangSwitcher />
            <button onClick={() => setOpen((o) => !o)} className="rounded-md p-2 text-muted-foreground hover:bg-muted focus-ring" aria-label="Menu">☰</button>
          </div>
        </div>
        {open && (
          <div className="space-y-1 border-b border-border bg-card p-3 md:hidden">
            {nav.map((n) => <NavItem key={n.key} item={n} active={n.key === active} onClick={() => { onNavigate(n.key); setOpen(false); }} />)}
            <button onClick={onLogout} className="w-full rounded-md px-3 py-2 text-left text-sm text-muted-foreground hover:bg-muted focus-ring">{t('nav.signout')}</button>
          </div>
        )}

        <main className="flex-1">
          <div className="mx-auto max-w-5xl px-5 py-8">
            <div className="mb-6 flex items-center justify-between gap-3">
              <h1 className="text-xl font-semibold tracking-tight">{current?.label}</h1>
              {actions && <div className="flex items-center gap-2">{actions}</div>}
            </div>
            {children}
          </div>
        </main>
      </div>
    </div>
  );
}
