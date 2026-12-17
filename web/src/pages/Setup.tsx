import { useState, type FormEvent } from 'react';
import { api, getServerUrl, getToken, setServerUrl, setToken } from '../api';
import { Field } from '../components/ui';

export function ServerForm({ onConnected, needsTokenOnly = false }: { onConnected: () => void; needsTokenOnly?: boolean }) {
  const [url, setUrl] = useState(getServerUrl() || 'http://');
  const [token, setTok] = useState(getToken());
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr('');
    const base = needsTokenOnly ? getServerUrl() : url.trim().replace(/\/+$/, '');
    try {
      const h = await api.health(base, token);
      if (!h.ok) throw new Error('Server antwortet nicht korrekt');
      await api.checkAuth(base, token);
      if (!needsTokenOnly) setServerUrl(base);
      setToken(token);
      onConnected();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="form" onSubmit={submit}>
      {!needsTokenOnly && (
        <Field label="Server-Adresse" hint="Adresse deines unraid-Servers inkl. Port, z. B. http://192.168.1.10:8080">
          <input value={url} onChange={(e) => setUrl(e.target.value)} inputMode="url" autoCapitalize="off" autoCorrect="off" required />
        </Field>
      )}
      <Field label="Zugangs-Token" hint="Der Wert von APP_TOKEN aus dem unraid-Template. Leer lassen, wenn keiner gesetzt ist.">
        <input value={token} onChange={(e) => setTok(e.target.value)} type="password" autoCapitalize="off" />
      </Field>
      {err && <p className="error">{err}</p>}
      <button className="btn primary block" disabled={busy}>
        {busy ? 'Verbinde …' : 'Verbinden'}
      </button>
    </form>
  );
}

export function Setup({ onConnected, tokenOnly }: { onConnected: () => void; tokenOnly?: boolean }) {
  return (
    <div className="setup">
      <div className="setup-card card">
        <img src="/icon.svg" alt="" width={72} height={72} />
        <h1>Disaster Stocks</h1>
        <p className="muted">
          {tokenOnly
            ? 'Dieser Server ist geschützt. Bitte gib den Zugangs-Token ein.'
            : 'Verbinde die App mit deinem Disaster-Stocks-Server auf unraid.'}
        </p>
        <ServerForm onConnected={onConnected} needsTokenOnly={tokenOnly} />
      </div>
    </div>
  );
}
