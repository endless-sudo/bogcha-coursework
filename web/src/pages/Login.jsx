import { useState } from 'react';
import { api, setToken } from '../api.js';
import { Button, Input } from '../components/ui.jsx';
import { useLang, LangSwitcher } from '../i18n.jsx';

export default function Login({ onLogin, onBack }) {
  const { t } = useLang();
  const [registering, setRegistering] = useState(false);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const d = await api(registering ? '/auth/register' : '/auth/login', { method: 'POST', body: registering ? { name, phone, password } : { phone, password } });
      setToken(d.accessToken);
      onLogin(d.user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center px-4">
      <div className="absolute right-4 top-4"><LangSwitcher /></div>
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-base font-semibold text-primary-foreground">B</div>
          <h1 className="text-xl font-semibold tracking-tight">{registering ? 'Create a parent account' : t('login.title')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{registering ? 'Register to access your parent account.' : t('login.subtitle')}</p>
        </div>
        <form onSubmit={submit} className="space-y-4">
          {registering && <Input id="name" label="Full name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />}
          <Input id="phone" label={t('login.phone')} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+998901234567" autoComplete="username" required />
          <Input id="password" label={t('login.password')} type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete={registering ? "new-password" : "current-password"} minLength={registering ? 12 : undefined} required />
          {error && <div className="rounded-md border border-danger/20 bg-danger/10 px-3 py-2 text-sm text-danger">{error}</div>}
          <Button type="submit" className="w-full" disabled={loading}>{loading ? 'Please wait…' : registering ? 'Create account' : t('login.button')}</Button>
        </form>
        <button type="button" className="mt-4 w-full text-center text-sm font-medium text-primary" onClick={() => { setRegistering(!registering); setError(''); }}>{registering ? 'Already registered? Sign in' : 'Create a parent account'}</button>
        {registering && <p className="mt-2 text-center text-xs text-muted-foreground">Use at least 12 characters, including a letter and a digit. A kindergarten administrator must link your children.</p>}
        <p className="mt-6 text-center text-xs text-muted-foreground">{t('login.demo')} · +998900000001 · Admin12345!xz</p>
        {onBack && <button onClick={onBack} className="mt-2 w-full text-center text-sm text-muted-foreground hover:text-foreground">{t('login.back')}</button>}
      </div>
    </div>
  );
}
