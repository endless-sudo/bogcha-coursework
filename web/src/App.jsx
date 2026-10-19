import { useEffect, useState } from 'react';
import { api, getToken, setToken, clearToken } from './api.js';
import { Button, Card, Input, Stat } from './components/ui.jsx';
import Landing from './pages/Landing.jsx';

export default function App() {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true);
  const [view, setView] = useState('landing'); // 'landing' | 'login'

  useEffect(() => {
    if (!getToken()) return setBooting(false);
    api('/auth/me')
      .then((d) => setUser(d.user))
      .catch(() => clearToken())
      .finally(() => setBooting(false));
  }, []);

  if (booting) return <Centered>Loading…</Centered>;
  if (user) return <Dashboard user={user} onLogout={() => { clearToken(); setUser(null); }} />;
  if (view === 'login') return <Login onLogin={setUser} onBack={() => setView('landing')} />;
  return <Landing onSignIn={() => setView('login')} />;
}

function Centered({ children }) {
  return <div className="flex min-h-screen items-center justify-center text-slate-500">{children}</div>;
}

function Login({ onLogin, onBack }) {
  const [phone, setPhone] = useState('+998900000001');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const d = await api('/auth/login', { method: 'POST', body: { phone, password } });
      setToken(d.accessToken);
      onLogin(d.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-brand-soft to-slate-50 p-4">
      <Card className="w-full max-w-sm p-8">
        <div className="mb-6 text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-brand text-xl font-bold text-brand-fg">B</div>
          <h1 className="text-xl font-bold text-slate-900">Bogcha</h1>
          <p className="text-sm text-slate-500">Kindergarten management portal</p>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <Input id="phone" label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+998901234567" autoComplete="username" />
          <Input id="password" label="Password" type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" />
          {error && <div className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</div>}
          <Button type="submit" className="w-full" disabled={loading}>{loading ? 'Signing in…' : 'Sign in'}</Button>
        </form>
        <p className="mt-4 text-center text-xs text-slate-400">Demo admin: +998900000001 / Admin12345!xz</p>
        {onBack && (
          <button onClick={onBack} className="mt-3 w-full text-center text-sm text-slate-500 hover:text-brand">← Back to home</button>
        )}
      </Card>
    </div>
  );
}

function Dashboard({ user, onLogout }) {
  const [state, setState] = useState({ loading: true, error: '', kg: null, groups: [], children: [] });
  const [busyId, setBusyId] = useState(null);
  const today = new Date().toISOString().slice(0, 10);

  async function load() {
    setState((s) => ({ ...s, loading: true, error: '' }));
    try {
      const { kindergartens } = await api('/kindergartens');
      const kg = kindergartens[0];
      if (!kg) return setState({ loading: false, error: 'No kindergarten assigned to this account.', kg: null, groups: [], children: [] });
      const [{ groups }, { children }] = await Promise.all([
        api(`/kindergartens/${kg.id}/groups`),
        api(`/kindergartens/${kg.id}/children`),
      ]);
      setState({ loading: false, error: '', kg, groups, children });
    } catch (err) {
      setState({ loading: false, error: err.message, kg: null, groups: [], children: [] });
    }
  }
  useEffect(() => { load(); }, []);

  const groupName = (id) => state.groups.find((g) => g.id === id)?.name || '—';
  const capacity = state.groups.reduce((n, g) => n + g.capacity, 0);

  async function checkIn(child) {
    setBusyId(child.id);
    try {
      await api(`/kindergartens/${state.kg.id}/attendance`, {
        method: 'POST',
        body: { child_id: child.id, day: today, check_in: new Date().toISOString() },
      });
      alert(`${child.name} checked in for ${today}`);
    } catch (err) {
      alert(err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand text-sm font-bold text-brand-fg">B</div>
            <span className="font-semibold">Bogcha</span>
          </div>
          <div className="flex items-center gap-3 text-sm">
            <span className="text-slate-500">{user.name} · <span className="capitalize">{user.role}</span></span>
            <Button variant="ghost" onClick={onLogout}>Sign out</Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
        {state.loading && <p className="text-slate-500">Loading dashboard…</p>}
        {state.error && <div className="rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700">{state.error}</div>}

        {!state.loading && state.kg && (
          <>
            <div>
              <h2 className="text-2xl font-bold">{state.kg.name}</h2>
              <p className="text-sm text-slate-500">{state.kg.address}</p>
            </div>

            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              <Stat label="Groups" value={state.groups.length} />
              <Stat label="Children" value={state.children.length} />
              <Stat label="Total capacity" value={capacity} />
            </div>

            <Card className="overflow-hidden">
              <div className="border-b border-slate-200 px-5 py-3 font-semibold">Children</div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Name</th>
                      <th className="px-5 py-3">Group</th>
                      <th className="px-5 py-3">PINFL</th>
                      <th className="px-5 py-3 text-right">Attendance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {state.children.map((c) => (
                      <tr key={c.id} className="hover:bg-slate-50">
                        <td className="px-5 py-3 font-medium">{c.name}</td>
                        <td className="px-5 py-3 text-slate-600">{groupName(c.group_id)}</td>
                        <td className="px-5 py-3 font-mono text-slate-500">{c.pinfl || '—'}</td>
                        <td className="px-5 py-3 text-right">
                          <Button variant="ghost" disabled={busyId === c.id} onClick={() => checkIn(c)}>
                            {busyId === c.id ? '…' : 'Check in'}
                          </Button>
                        </td>
                      </tr>
                    ))}
                    {state.children.length === 0 && (
                      <tr><td colSpan="4" className="px-5 py-8 text-center text-slate-400">No children yet.</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            </Card>
          </>
        )}
      </main>
    </div>
  );
}
