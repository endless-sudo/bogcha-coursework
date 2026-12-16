import { useState } from 'react';
import { api, setToken } from '../api.js';
import { Button, Input } from '../components/ui.jsx';
import { useLang, LangSwitcher } from '../i18n.jsx';

export default function Login({ onLogin, onBack }) {
  const { t } = useLang();
  const [phone, setPhone] = useState('');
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
    <div className="relative flex min-h-screen items-center justify-center px-4">
      <div className="absolute right-4 top-4"><LangSwitcher /></div>
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-base font-semibold text-primary-foreground">B</div>
          <h1 className="text-xl font-semibold tracking-tight">{t('login.title')}</h1>
          <p className="mt-1 text-sm text-muted-foreground">{t('login.subtitle')}</p>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <Input id="phone" label={t('login.phone')} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+998901234567" autoComplete="username" required />
          <Input id="password" label={t('login.password')} type="password" value={password} onChange={(e) => setPassword(e.target.value)} autoComplete="current-password" required />
          {error && <div className="rounded-md border border-danger/20 bg-danger/10 px-3 py-2 text-sm text-danger">{error}</div>}
          <Button type="submit" className="w-full" disabled={loading}>{loading ? t('login.signing') : t('login.button')}</Button>
        </form>
        <p className="mt-6 text-center text-xs text-muted-foreground">{t('login.demo')} · +998900000001 · Admin12345!xz</p>
        {onBack && <button onClick={onBack} className="mt-2 w-full text-center text-sm text-muted-foreground hover:text-foreground">{t('login.back')}</button>}
      </div>
    </div>
  );
}
