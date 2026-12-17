import { useEffect, useState, type FormEvent } from 'react';
import { api, getServerUrl, isNative, setToken, type NotifyStatus, type Settings as S, type User } from '../api';
import { useStore } from '../store';
import { Field, Icon, NumberInput } from '../components/ui';

const DAY_PRESETS = [3, 5, 7, 10, 14];

export function Settings({ onLogout }: { onLogout: () => void }) {
  const { overview, refresh, toast } = useStore();
  const [s, setS] = useState<S | null>(overview?.settings ?? null);
  const [locText, setLocText] = useState((overview?.settings.locations ?? []).join(', '));
  const [status, setStatus] = useState<NotifyStatus | null>(null);
  const [busy, setBusy] = useState('');

  const [me, setMe] = useState<User | null>(null);
  const [oldPw, setOldPw] = useState('');
  const [newPw, setNewPw] = useState('');
  useEffect(() => {
    api.notifyStatus().then(setStatus).catch(() => undefined);
    api.me().then(setMe).catch(() => undefined);
  }, []);

  const logout = async () => {
    await api.logout().catch(() => undefined);
    setToken('');
    onLogout();
  };
  const changePw = async () => {
    try {
      await api.changePassword(oldPw, newPw);
      setOldPw('');
      setNewPw('');
      toast('Passwort geändert');
    } catch (err) {
      toast((err as Error).message);
    }
  };
  useEffect(() => {
    if (overview && !s) {
      setS(overview.settings);
      setLocText(overview.settings.locations.join(', '));
    }
  }, [overview, s]);
  if (!s) return null;

  const set = <K extends keyof S>(k: K, v: S[K]) => setS({ ...s, [k]: v });

  const save = async (e?: FormEvent) => {
    e?.preventDefault();
    setBusy('save');
    try {
      const saved = await api.saveSettings({
        ...s,
        locations: locText.split(',').map((x) => x.trim()).filter(Boolean),
      });
      setS(saved);
      await refresh();
      toast('Einstellungen gespeichert');
    } catch (err) {
      toast((err as Error).message);
    } finally {
      setBusy('');
    }
  };

  const testMail = async () => {
    setBusy('mail');
    try {
      await save();
      const r = await api.testMail();
      toast(`Test-Mail an ${r.to} gesendet`);
      setStatus(await api.notifyStatus());
    } catch (err) {
      toast((err as Error).message);
    } finally {
      setBusy('');
    }
  };

  const doExport = async () => {
    const data = await api.exportData();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `disaster-stocks-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const doImport = async (file: File) => {
    if (!confirm('Achtung: Der aktuelle Vorrat wird durch die Sicherung ersetzt. Fortfahren?')) return;
    try {
      await api.importData(JSON.parse(await file.text()));
      await refresh();
      setS(null);
      toast('Sicherung wiederhergestellt');
    } catch (err) {
      toast((err as Error).message);
    }
  };

  return (
    <div className="page">
      <h1 className="page-title">Einstellungen</h1>
      <form onSubmit={save} className="settings">
        <section className="card form">
          <h2 className="title-icon">
            <Icon name="house" /> Haushalt
          </h2>
          <Field label="Name">
            <input value={s.householdName} onChange={(e) => set('householdName', e.target.value)} />
          </Field>
          <div className="grid-2">
            <Field label="Erwachsene">
              <NumberInput value={String(s.adults)} step="1" onChange={(v) => set('adults', Number(v))} />
            </Field>
            <Field label="Kinder">
              <NumberInput value={String(s.children)} step="1" onChange={(v) => set('children', Number(v))} />
            </Field>
          </div>
          <Field
            label={`Vorrat für ${s.days} Tage`}
            hint="Der Österreichische Zivilschutzverband und oesterreich.gv.at empfehlen 10–14 Tage. 3–5 Tage sind ein guter erster Schritt."
          >
            <div className="chips">
              {DAY_PRESETS.map((d) => (
                <button type="button" key={d} className={`chip ${s.days === d ? 'active' : ''}`} aria-pressed={s.days === d} onClick={() => set('days', d)}>
                  {s.days === d && <Icon name="check" size={18} />}
                  {d} Tage
                </button>
              ))}
              <NumberInput value={String(s.days)} step="1" onChange={(v) => set('days', Number(v))} />
            </div>
          </Field>
          <Field label="Lagerorte (mit Komma getrennt)">
            <input value={locText} onChange={(e) => setLocText(e.target.value)} placeholder="Keller, Dachboden" />
          </Field>
        </section>

        <section className="card form">
          <h2 className="title-icon">
            <Icon name="mail" /> Warnungen per E-Mail
          </h2>
          {status && !status.smtpConfigured && (
            <p className="hint-box">
              Auf dem Server ist noch kein E-Mail-Versand eingerichtet. Setze im unraid-Template <code>SMTP_HOST</code>, <code>SMTP_PORT</code>,{' '}
              <code>SMTP_USER</code>, <code>SMTP_PASS</code> und <code>SMTP_FROM</code>.
            </p>
          )}
          {status?.smtpConfigured && (
            <p className="muted small">
              Versand über {status.smtpHost} als {status.from}
            </p>
          )}
          <label className="switch-row">
            <input type="checkbox" role="switch" className="switch" checked={s.notifyEnabled} onChange={(e) => set('notifyEnabled', e.target.checked)} />
            <span>E-Mail-Erinnerungen aktivieren</span>
          </label>
          <Field label="E-Mail-Adresse">
            <input type="email" value={s.notifyEmail} onChange={(e) => set('notifyEmail', e.target.value)} placeholder="du@example.at" />
          </Field>
          <div className="grid-2">
            <Field label="Warnen ab … Tagen vor MHD">
              <NumberInput value={String(s.warnDays)} step="1" onChange={(v) => set('warnDays', Number(v))} />
            </Field>
            <Field label="Uhrzeit der Prüfung">
              <select value={s.notifyHour} onChange={(e) => set('notifyHour', Number(e.target.value))}>
                {Array.from({ length: 24 }, (_, h) => (
                  <option key={h} value={h}>
                    {String(h).padStart(2, '0')}:00 Uhr
                  </option>
                ))}
              </select>
            </Field>
          </div>
          <Field
            label="Adresse der App"
            hint="Dieser Link steht in den Erinnerungs-Mails unter „App öffnen“, z. B. https://disaster.local.wndl.at."
          >
            <div className="row-input">
              <input
                type="url"
                value={s.publicUrl ?? ''}
                onChange={(e) => set('publicUrl', e.target.value)}
                placeholder="https://disaster.local.wndl.at"
              />
              {!isNative && /^https?:/.test(window.location.origin) && s.publicUrl !== window.location.origin && (
                <button type="button" className="btn small-btn" onClick={() => set('publicUrl', window.location.origin)}>
                  Diese Adresse
                </button>
              )}
            </div>
          </Field>
          <Field label="Erneut erinnern nach … Tagen" hint="Neue Warnungen werden sofort gemeldet, bestehende nach dieser Frist erneut.">
            <NumberInput value={String(s.renotifyDays)} step="1" onChange={(v) => set('renotifyDays', Number(v))} />
          </Field>
          <button type="button" className="btn" onClick={testMail} disabled={!status?.smtpConfigured || !s.notifyEmail || !!busy}>
            {busy === 'mail' ? 'Sende …' : 'Test-Mail senden'}
          </button>
          {status?.runs?.[0] && (
            <p className="muted small">
              Letzte Prüfung: {status.runs[0].runDate} – {status.runs[0].error ? `Fehler: ${status.runs[0].error}` : status.runs[0].sent ? 'Mail gesendet' : 'nichts Neues'}
            </p>
          )}
        </section>

        <div className="sticky-save">
          <button className="btn primary block" disabled={!!busy}>
            {busy === 'save' ? 'Speichern …' : 'Einstellungen speichern'}
          </button>
        </div>
      </form>

      <section className="card form">
        <h2 className="title-icon">
          <Icon name="save" /> Sicherung
        </h2>
        <p className="muted small">Exportiert alle Artikel, Chargen und Einstellungen als JSON-Datei.</p>
        <div className="action-row">
          <button className="btn" onClick={doExport}>
            Exportieren
          </button>
          <label className="btn">
            Importieren
            <input type="file" accept="application/json" hidden onChange={(e) => e.target.files?.[0] && doImport(e.target.files[0])} />
          </label>
        </div>
      </section>

      <section className="card form">
        <h2 className="title-icon">
          <Icon name="account_circle" /> Anmeldung
        </h2>
        <p className="muted small">
          Angemeldet als <strong>{me?.displayName ?? '…'}</strong>
          {isNative && getServerUrl() ? ` auf ${getServerUrl()}` : ''}. Weitere Benutzer legst du auf dem Server an:{' '}
          <code>docker exec -it disaster-stocks node src/cli.js add-user name passwort</code>
        </p>
        <div className="grid-2">
          <input type="password" value={oldPw} onChange={(e) => setOldPw(e.target.value)} placeholder="Altes Passwort" autoComplete="current-password" />
          <input type="password" value={newPw} onChange={(e) => setNewPw(e.target.value)} placeholder="Neues Passwort" autoComplete="new-password" />
        </div>
        <div className="action-row">
          <button className="btn" onClick={changePw} disabled={!oldPw || newPw.length < 6}>
            Passwort ändern
          </button>
          <button className="btn danger-ghost" onClick={logout}>
            <Icon name="logout" size={20} /> Abmelden
          </button>
        </div>
      </section>
    </div>
  );
}
