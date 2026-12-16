import { useEffect, useRef, useState } from 'react';
import { useLang, LangSwitcher } from '../i18n.jsx';

const SearchIcon = () => <svg viewBox="0 0 24 24" width="19" height="19" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 5 5"/></svg>;
const MenuIcon = () => <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M3 6h18M3 12h18M3 18h18"/></svg>;
const Brand = () => <div className="bog-brand"><span className="bog-brand-mark" aria-hidden="true"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M12 2 4 5v6c0 5 3.5 8.5 8 11 4.5-2.5 8-6 8-11V5z"/><path d="m8 12 3 3 5-6"/></svg></span><span><strong>Bogcha</strong><small>Admin portal</small></span></div>;

export function AppShell({ user, onLogout, nav, active, onNavigate, actions, onSearch, searchValue, children }) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const query = searchValue;
  const search = useRef(null);
  const current = nav.find(n => n.key === active);
  useEffect(() => {
    const keydown = e => {
      if (e.key === 'Escape') setOpen(false);
      if (e.key === '/' && !['INPUT','TEXTAREA','SELECT'].includes(e.target.tagName) && !e.target.isContentEditable) {
        e.preventDefault(); search.current?.focus();
      }
    };
    window.addEventListener('keydown', keydown);
    return () => window.removeEventListener('keydown', keydown);
  }, []);
  const navigate = key => { onNavigate(key); setOpen(false); onSearch?.(''); };
  const initials = (user.name || 'Administrator').split(/\s+/).slice(0, 2).map(s => s[0]).join('').toUpperCase();
  return <div className="bog-admin">
    <a className="bog-skip" href="#admin-content">Skip to content</a>
    {open && <button className="bog-scrim" aria-label="Close navigation" onClick={() => setOpen(false)} />}
    <aside className={'bog-sidebar' + (open ? ' is-open' : '')} aria-label="Admin navigation">
      <div className="bog-brand-row"><Brand/><button className="bog-mobile-close" aria-label="Close navigation" onClick={() => setOpen(false)}>×</button></div>
      <nav className="bog-nav" aria-label="Workspace"><p>Workspace</p>
        {nav.filter(n => n.key !== 'finance').map(n => <button key={n.key} className={active === n.key ? 'is-active' : ''} aria-current={active === n.key ? 'page' : undefined} onClick={() => navigate(n.key)}>{n.icon}<span>{n.label}</span><span className="bog-chevron" aria-hidden="true">›</span></button>)}
        <p>Operations</p>
        {nav.filter(n => n.key === 'finance').map(n => <button key={n.key} className={active === n.key ? 'is-active' : ''} aria-current={active === n.key ? 'page' : undefined} onClick={() => navigate(n.key)}>{n.icon}<span>{n.label}</span><span className="bog-chevron" aria-hidden="true">›</span></button>)}
      </nav>
      <div className="bog-account"><span className="bog-avatar">{initials}</span><span className="bog-account-copy"><strong>{user.name}</strong><small>{user.role?.replaceAll('_', ' ')}</small></span><button onClick={onLogout} title={t('nav.signout')} aria-label={t('nav.signout')}>↪</button></div>
    </aside>
    <div className="bog-main">
      <header className="bog-topbar">
        <button className="bog-menu" aria-label="Open navigation" aria-expanded={open} onClick={() => setOpen(true)}><MenuIcon/></button>
        <span className="bog-mobile-brand">Bogcha</span>
        <form className="bog-search" role="search" onSubmit={e => { e.preventDefault(); onSearch?.(query.trim()); }}>
          <SearchIcon/><input ref={search} type="search" aria-label="Search children" placeholder="Search children…" value={query} onChange={e => { onSearch?.(e.target.value); }}/><kbd>/</kbd>
        </form>
        <div className="bog-top-actions"><LangSwitcher/><span className="bog-online"><i/> Admin workspace</span></div>
      </header>
      <main id="admin-content" className="bog-content">
        <div className="bog-page-heading"><div><p>Workspace / {current?.label}</p><h1>{active === 'overview' ? 'Good day, ' + (user.name || 'Administrator').split(' ')[0] : current?.label}</h1></div>{actions && <div className="bog-heading-actions">{actions}</div>}</div>
        {children}
      </main>
    </div>
  </div>;
}
