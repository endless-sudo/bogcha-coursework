import { useEffect, useState } from 'react';
import { api, getToken, clearToken } from './api.js';
import Landing from './pages/Landing.jsx';
import Login from './pages/Login.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import ParentDashboard from './pages/ParentDashboard.jsx';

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

  const logout = () => { clearToken(); setUser(null); setView('landing'); };

  if (booting) return <div className="flex min-h-screen items-center justify-center text-slate-500">Loading…</div>;

  if (user) {
    // Parents get the ownership-scoped view; staff/admins get the management portal.
    return user.role === 'parent'
      ? <ParentDashboard user={user} onLogout={logout} />
      : <AdminDashboard user={user} onLogout={logout} />;
  }

  if (view === 'login') return <Login onLogin={setUser} onBack={() => setView('landing')} />;
  return <Landing onSignIn={() => setView('login')} />;
}
