import { useState, type FormEvent } from 'react';
import { api, getServerUrl, isNative, setServerUrl, setToken } from '../api';
import { Field } from '../components/ui';

/** Anmeldung wie bei Stakeholy: Benutzername + Passwort, das Token wird pro Gerät gespeichert. */
export function Login({ onLoggedIn, reason }: { onLoggedIn: () => void; reason?: string }) {
  const [url, setUrl] = useState(getServerUrl() || 'https://disaster.local.wndl.at');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    const base = isNative ? url.trim().replace(/\/+$/, '') : '';
    try {
      if (isNative) await api.health(base);
      const device = isNative ? 'Android-App' : `Web (${navigator.userAgent.includes('Mobile') ? 'Handy' : 'Browser'})`;
      const r = await api.login(base, username, password, device);
      if (isNative) setServerUrl(base);
      setToken(r.token);
      onLoggedIn();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="setup">
      <div className="setup-card card">
        <img src="/icon.svg" alt="" width={72} height={72} />
        <h1>Disaster Stocks</h1>
        <p className="muted">{reason ?? 'Bitte melde dich an.'}</p>
        <form className="form" onSubmit={submit}>
          {isNative && (
            <Field label="Server-Adresse" hint="Adresse deines Unraid-Servers, z. B. https://disaster.local.wndl.at oder http://192.168.178.53:8080">
              <input value={url} onChange={(e) => setUrl(e.target.value)} inputMode="url" autoCapitalize="off" autoCorrect="off" required />
            </Field>
          )}
          <Field label="Benutzername">
            <input value={username} onChange={(e) => setUsername(e.target.value)} autoCapitalize="off" autoCorrect="off" autoComplete="username" required autoFocus />
          </Field>
          <Field label="Passwort">
            <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" autoComplete="current-password" required />
          </Field>
          {err && <p className="error">{err}</p>}
          <button className="btn primary block" disabled={busy}>
            {busy ? 'Anmelden …' : 'Anmelden'}
          </button>
        </form>
      </div>
    </div>
  );
}
