import { useState, type FormEvent } from 'react';
import { api, addMonthsIso, expiryLabel, expiryTone, fmtDate, fmtNum, todayIso, type Article } from '../api';
import { useStore } from '../store';
import { AddStockSheet } from './AddStockSheet';
import { Badge, Bar, Field, Icon, NumberInput, Sheet } from './ui';

type Mode = 'view' | 'add' | 'consume' | 'rotate' | 'edit';

export function ArticleSheet({ articleId, onClose }: { articleId: number; onClose: () => void }) {
  const { articles, overview, refresh, toast } = useStore();
  const a = articles.find((x) => x.id === articleId);
  const [mode, setMode] = useState<Mode>('view');
  if (!a) return null;
  const warnDays = overview?.settings.warnDays ?? 30;

  if (mode === 'add') return <AddStockSheet article={a} onClose={() => setMode('view')} />;
  if (mode === 'consume') return <ConsumeSheet a={a} onClose={() => setMode('view')} />;
  if (mode === 'rotate') return <RotateSheet a={a} onClose={() => setMode('view')} />;
  if (mode === 'edit') return <EditSheet a={a} onClose={() => setMode('view')} onDeleted={onClose} />;

  const checkedNow = async () => {
    const task = overview?.warnings.find((w) => w.type === 'maintenance' && w.articleId === a.id);
    if (task) await api.completeTask(task.id, { note: 'Im Artikel bestätigt' });
    else await api.updateArticle(a.id, { lastMaintenanceAt: todayIso() });
    await refresh();
    toast('Überprüfung eingetragen ✓');
  };

  const removeBatch = async (id: number) => {
    if (!confirm('Diese Charge wirklich löschen?')) return;
    await api.deleteBatch(id);
    await refresh();
    toast('Charge gelöscht');
  };

  return (
    <Sheet title={a.name} onClose={onClose}>
      <div className="article-head">
        <div>
          <div className="big-num">
            {fmtNum(a.usable)} <small>{a.unit}</small>
          </div>
          <div className="muted small">
            {a.target ? `Ziel: ${fmtNum(a.target)} ${a.unit}${a.targetOverride ? ' (eigenes Ziel)' : ' (Empfehlung)'}` : 'Kein Ziel festgelegt'}
          </div>
        </div>
        {a.coverage !== null && <div className="pct">{Math.round(a.coverage * 100)} %</div>}
      </div>
      {a.coverage !== null && <Bar value={a.coverage} />}
      {a.total !== a.usable && (
        <p className="error small">{fmtNum(a.total - a.usable)} {a.unit} sind abgelaufen und zählen nicht zum Vorrat.</p>
      )}

      <div className="action-row">
        <button className="btn primary" onClick={() => setMode('add')}>
          <Icon name="add" size={20} /> Einlagern
        </button>
        <button className="btn" onClick={() => setMode('consume')} disabled={!a.total}>
          <Icon name="remove" size={20} /> Entnehmen
        </button>
        <button className="btn" onClick={() => setMode('rotate')}>
          <Icon name="autorenew" size={20} /> Rotieren
        </button>
      </div>

      <h3 className="section-title">Chargen</h3>
      {a.batches.length === 0 && <p className="muted">Noch nichts eingelagert.</p>}
      <ul className="batch-list">
        {a.batches.map((b) => (
          <li key={b.id}>
            <div>
              <strong>
                {fmtNum(b.quantity)} {a.unit}
              </strong>
              <div className="muted small">
                {b.location && (
                  <>
                    <Icon name="location_on" size={14} /> {b.location} ·{' '}
                  </>
                )}eingelagert {fmtDate(b.addedAt)}
                {b.note && <> · {b.note}</>}
              </div>
            </div>
            <div className="batch-right">
              {b.bestBefore ? (
                <Badge tone={expiryTone(b.daysToExpiry, warnDays)}>
                  MHD {fmtDate(b.bestBefore)}
                  <br />
                  <small>{expiryLabel(b.daysToExpiry)}</small>
                </Badge>
              ) : (
                <Badge>kein MHD</Badge>
              )}
              <button className="icon-btn" onClick={() => removeBatch(b.id)} aria-label="Charge löschen">
                <Icon name="delete" size={20} />
              </button>
            </div>
          </li>
        ))}
      </ul>

      <h3 className="section-title">Wartung & Überprüfung</h3>
      {a.maintenanceIntervalDays ? (
        <div className="info-card">
          <p>
            Alle <strong>{intervalText(a.maintenanceIntervalDays)}</strong>: {a.maintenanceText || 'Funktion und Zustand prüfen.'}
          </p>
          <p className="muted small">
            Zuletzt geprüft: {a.lastMaintenanceAt ? fmtDate(a.lastMaintenanceAt) : '–'} · Nächste Prüfung: {fmtDate(a.maintenanceDue)}
          </p>
          <button className="btn small-btn" onClick={checkedNow}>
            <Icon name="check" size={18} /> Heute geprüft
          </button>
        </div>
      ) : (
        <p className="muted small">Kein Wartungsintervall. Sinnvoll für Geräte wie Kurbelradio, Lampen, Kocher oder Powerbank.</p>
      )}

      <h3 className="section-title">Rotation</h3>
      {a.rotationAmount && a.rotationIntervalDays ? (
        <div className="info-card">
          <p>
            Alle <strong>{intervalText(a.rotationIntervalDays)}</strong> werden <strong>{fmtNum(a.rotationAmount)} {a.unit}</strong> ausgetauscht.
          </p>
          <p className="muted small">
            Letzte Rotation: {a.lastRotationAt ? fmtDate(a.lastRotationAt) : '–'} · Nächste: {fmtDate(a.rotationDue)}
          </p>
        </div>
      ) : (
        <p className="muted small">
          Kein Rotationsplan. Beispiel: 15 kg Mehl → jedes Jahr 5 kg in der Küche verbrauchen und frisch nachkaufen. So bleibt der Vorrat immer frisch.
        </p>
      )}
      {a.catalogNote && <p className="hint-box">{a.catalogNote}</p>}
      {a.notes && (
        <p className="muted">
          <Icon name="sticky_note_2" size={18} /> {a.notes}
        </p>
      )}

      <button className="btn outlined block" onClick={() => setMode('edit')}>
        <Icon name="tune" size={20} /> Ziel, Rotation & Details bearbeiten
      </button>
    </Sheet>
  );
}

function intervalText(days: number) {
  if (days % 365 === 0) return days === 365 ? '12 Monate' : `${days / 365} Jahre`;
  if (days % 30 === 0) return `${days / 30} Monate`;
  if (Math.abs(days / 30.4 - Math.round(days / 30.4)) < 0.05) return `${Math.round(days / 30.4)} Monate`;
  return `${days} Tage`;
}

function toDays(months: number) {
  return months % 12 === 0 ? (months / 12) * 365 : Math.round(months * 30.4);
}

function ConsumeSheet({ a, onClose }: { a: Article; onClose: () => void }) {
  const { refresh, toast } = useStore();
  const [amount, setAmount] = useState('');
  const [err, setErr] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    const n = Number(amount.replace(',', '.'));
    if (!(n > 0)) return setErr('Bitte eine Menge angeben.');
    try {
      await api.consume(a.id, n);
      await refresh();
      toast(`${fmtNum(n)} ${a.unit} ${a.name} entnommen`);
      onClose();
    } catch (e) {
      setErr((e as Error).message);
    }
  };
  return (
    <Sheet title={`${a.name} entnehmen`} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <p className="muted">Entnommen wird automatisch die Ware mit dem ältesten MHD zuerst (First In – First Out).</p>
        <Field label={`Menge (${a.unit}) – vorhanden: ${fmtNum(a.total)}`}>
          <NumberInput value={amount} onChange={setAmount} autoFocus required />
        </Field>
        {err && <p className="error">{err}</p>}
        <button className="btn primary block">Entnehmen</button>
      </form>
    </Sheet>
  );
}

function RotateSheet({ a, onClose }: { a: Article; onClose: () => void }) {
  const { refresh, toast } = useStore();
  const [amount, setAmount] = useState(String(a.rotationAmount ?? ''));
  const [newAmount, setNewAmount] = useState(String(a.rotationAmount ?? ''));
  const [bestBefore, setBestBefore] = useState(a.shelfMonths ? addMonthsIso(a.shelfMonths) : '');
  const [err, setErr] = useState('');
  const submit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await api.rotate(a.id, { amount, newAmount: newAmount || amount, bestBefore: bestBefore || null });
      await refresh();
      toast(`${a.name} rotiert – frische Ware eingelagert`);
      onClose();
    } catch (e) {
      setErr((e as Error).message);
    }
  };
  return (
    <Sheet title={`${a.name} rotieren`} onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <p className="muted">
          Die älteste Ware wird aus dem Vorrat genommen (zum Verbrauchen in der Küche) und durch frische Ware mit neuem MHD ersetzt.
        </p>
        <div className="grid-2">
          <Field label={`Alt entnehmen (${a.unit})`}>
            <NumberInput value={amount} onChange={setAmount} required />
          </Field>
          <Field label={`Frisch einlagern (${a.unit})`}>
            <NumberInput value={newAmount} onChange={setNewAmount} />
          </Field>
        </div>
        <Field label="Neues MHD">
          <input type="date" value={bestBefore} onChange={(e) => setBestBefore(e.target.value)} />
        </Field>
        {err && <p className="error">{err}</p>}
        <button className="btn primary block">Rotation durchführen</button>
      </form>
    </Sheet>
  );
}

function EditSheet({ a, onClose, onDeleted }: { a: Article; onClose: () => void; onDeleted: () => void }) {
  const { refresh, toast, catalog, overview } = useStore();
  const [name, setName] = useState(a.name);
  const [category, setCategory] = useState(a.category);
  const [target, setTarget] = useState(a.targetOverride === null ? '' : String(a.targetOverride));
  const [rotAmount, setRotAmount] = useState(a.rotationAmount === null ? '' : String(a.rotationAmount));
  const [rotMonths, setRotMonths] = useState(a.rotationIntervalDays ? String(Math.round(a.rotationIntervalDays / 30.4)) : '');
  const [lastRot, setLastRot] = useState(a.lastRotationAt ?? '');
  const [kcal, setKcal] = useState(String(a.kcalPerUnit || ''));
  const [mMonths, setMMonths] = useState(a.maintenanceIntervalDays ? String(Math.round(a.maintenanceIntervalDays / 30.4)) : '');
  const [mText, setMText] = useState(a.maintenanceText ?? '');
  const [mLast, setMLast] = useState(a.lastMaintenanceAt ?? '');
  const [location, setLocation] = useState(a.location ?? '');
  const [notes, setNotes] = useState(a.notes);
  const [err, setErr] = useState('');

  const suggestRotation = () => {
    // Faustregel: Vorrat / Haltbarkeit → Menge pro Intervall
    const months = a.shelfMonths ?? 12;
    const interval = Math.min(12, months);
    const per = Math.max(0, Math.round(((a.total || a.target || 0) * interval) / months * 100) / 100);
    setRotMonths(String(interval));
    setRotAmount(String(per || ''));
    if (!lastRot) setLastRot(todayIso());
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const months = Number(rotMonths);
      await api.updateArticle(a.id, {
        name,
        category,
        targetOverride: target === '' ? null : target,
        rotationAmount: rotAmount === '' ? null : rotAmount,
        rotationIntervalDays: months > 0 ? toDays(months) : null,
        lastRotationAt: lastRot || null,
        kcalPerUnit: kcal || 0,
        maintenanceIntervalDays: Number(mMonths) > 0 ? toDays(Number(mMonths)) : null,
        maintenanceText: mText,
        lastMaintenanceAt: mLast || null,
        location,
        notes,
      });
      await refresh();
      toast('Gespeichert');
      onClose();
    } catch (e) {
      setErr((e as Error).message);
    }
  };

  const remove = async () => {
    if (!confirm(`„${a.name}“ mit allen Chargen löschen?`)) return;
    await api.deleteArticle(a.id);
    await refresh();
    toast('Artikel gelöscht');
    onDeleted();
  };

  return (
    <Sheet title="Artikel bearbeiten" onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <Field label="Name">
          <input value={name} onChange={(e) => setName(e.target.value)} required />
        </Field>
        {!a.catalogKey && (
          <Field label="Kategorie">
            <select value={category} onChange={(e) => setCategory(e.target.value)}>
              {catalog?.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.icon} {c.name}
                </option>
              ))}
            </select>
          </Field>
        )}
        <Field
          label={`Eigenes Ziel (${a.unit})`}
          hint={a.recommended !== null ? `Empfehlung für deinen Haushalt: ${fmtNum(a.recommended)} ${a.unit}. Leer = Empfehlung verwenden.` : 'Leer = kein Ziel'}
        >
          <NumberInput value={target} onChange={setTarget} />
        </Field>

        <fieldset className="fieldset">
          <legend>Rotationsplan</legend>
          <div className="grid-2">
            <Field label={`Menge (${a.unit})`}>
              <NumberInput value={rotAmount} onChange={setRotAmount} placeholder="z. B. 5" />
            </Field>
            <Field label="alle … Monate">
              <NumberInput value={rotMonths} onChange={setRotMonths} step="1" placeholder="z. B. 12" />
            </Field>
          </div>
          <Field label="Letzte Rotation / Start">
            <input type="date" value={lastRot} onChange={(e) => setLastRot(e.target.value)} />
          </Field>
          <button type="button" className="btn ghost small-btn" onClick={suggestRotation}>
            <Icon name="lightbulb" size={18} /> Vorschlag aus Haltbarkeit berechnen
          </button>
        </fieldset>

        <fieldset className="fieldset">
          <legend>Wartung & Überprüfung</legend>
          <div className="grid-2">
            <Field label="alle … Monate">
              <NumberInput value={mMonths} onChange={setMMonths} step="1" placeholder="z. B. 12" />
            </Field>
            <Field label="Zuletzt geprüft">
              <input type="date" value={mLast} onChange={(e) => setMLast(e.target.value)} />
            </Field>
          </div>
          <Field label="Was ist zu tun?">
            <input value={mText} onChange={(e) => setMText(e.target.value)} placeholder="z. B. Kurbeln, Empfang testen, Akku laden" />
          </Field>
          <p className="muted small">Eine Woche vor Fälligkeit entsteht eine Aufgabe, die du abhaken musst.</p>
        </fieldset>

        <div className="grid-2">
          <Field label={`kcal pro ${a.unit}`}>
            <NumberInput value={kcal} onChange={setKcal} />
          </Field>
          <Field label="Standard-Lagerort">
            <input list="locs" value={location} onChange={(e) => setLocation(e.target.value)} />
            <datalist id="locs">
              {overview?.settings.locations.map((l) => (
                <option key={l} value={l} />
              ))}
            </datalist>
          </Field>
        </div>
        <Field label="Notizen">
          <textarea value={notes} onChange={(e) => setNotes(e.target.value)} rows={2} />
        </Field>
        {err && <p className="error">{err}</p>}
        <button className="btn primary block">Speichern</button>
        <button type="button" className="btn danger-ghost block" onClick={remove}>
          Artikel löschen
        </button>
      </form>
    </Sheet>
  );
}
