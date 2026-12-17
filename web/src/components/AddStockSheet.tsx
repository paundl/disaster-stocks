import { useMemo, useState, type FormEvent } from 'react';
import { api, addMonthsIso, type Article } from '../api';
import { useStore } from '../store';
import { Field, NumberInput, Sheet } from './ui';

const UNITS = ['kg', 'g', 'l', 'Stk', 'Pkg', 'Dosen', 'Gläser', 'Rollen', '€'];

/** Neue Ware einlagern – für bestehende Artikel, Katalogartikel oder eigene Artikel. */
export function AddStockSheet({
  catalogKey,
  article,
  onClose,
  onSaved,
}: {
  catalogKey?: string;
  article?: Article;
  onClose: () => void;
  onSaved?: (a: Article) => void;
}) {
  const { catalog, articles, overview, refresh, toast } = useStore();
  const entry = catalog?.catalog.find((c) => c.key === (article?.catalogKey ?? catalogKey));
  const existing = article ?? (catalogKey ? articles.find((a) => a.catalogKey === catalogKey) : undefined);
  const isCustom = !existing && !entry;
  const locations = overview?.settings.locations ?? [];

  const [name, setName] = useState('');
  const [category, setCategory] = useState('eigene');
  const [unit, setUnit] = useState('kg');
  const [kcal, setKcal] = useState('');
  const [quantity, setQuantity] = useState('');
  const [packs, setPacks] = useState('');
  const shelf = existing?.shelfMonths ?? entry?.shelfMonths ?? null;
  const [bestBefore, setBestBefore] = useState(shelf ? addMonthsIso(shelf) : '');
  const [location, setLocation] = useState(existing?.location ?? locations[0] ?? '');
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');

  const u = existing?.unit ?? entry?.unit ?? unit;
  const qty = useMemo(() => {
    const q = Number(quantity.replace(',', '.'));
    const p = packs ? Number(packs) : 1;
    return q > 0 ? Math.round(q * (p > 0 ? p : 1) * 1000) / 1000 : 0;
  }, [quantity, packs]);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!qty) return setErr('Bitte eine Menge angeben.');
    setBusy(true);
    setErr('');
    try {
      const batch = { quantity: qty, bestBefore: bestBefore || null, location, note };
      let saved: Article;
      if (existing) saved = await api.addBatch(existing.id, batch);
      else if (entry) saved = await api.createArticle({ catalogKey: entry.key, location, batch });
      else {
        if (!name.trim()) throw new Error('Bitte einen Namen angeben.');
        saved = await api.createArticle({ name, category, unit, kcalPerUnit: kcal || 0, location, batch });
      }
      await refresh();
      toast(`${saved.name}: ${qty} ${saved.unit} eingelagert`);
      onSaved?.(saved);
      onClose();
    } catch (e) {
      setErr((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const title = existing ? `${existing.name} einlagern` : entry ? `${entry.name} einlagern` : 'Eigenen Artikel anlegen';

  return (
    <Sheet title={title} onClose={onClose}>
      <form onSubmit={submit} className="form">
        {entry?.note && <p className="hint-box">{entry.note}</p>}
        {isCustom && (
          <>
            <Field label="Name">
              <input value={name} onChange={(e) => setName(e.target.value)} placeholder="z. B. Kichererbsen in der Dose" autoFocus required />
            </Field>
            <div className="grid-2">
              <Field label="Kategorie">
                <select value={category} onChange={(e) => setCategory(e.target.value)}>
                  {catalog?.categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.icon} {c.name}
                    </option>
                  ))}
                </select>
              </Field>
              <Field label="Einheit">
                <select value={unit} onChange={(e) => setUnit(e.target.value)}>
                  {UNITS.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
              </Field>
            </div>
            <Field label={`Energie pro ${unit} (kcal, optional)`} hint="Damit zählt der Artikel zur Berechnung „Nahrung reicht für X Tage“.">
              <NumberInput value={kcal} onChange={setKcal} placeholder="z. B. 3500" />
            </Field>
          </>
        )}
        <div className="grid-2">
          <Field label={`Menge (${u})`}>
            <NumberInput value={quantity} onChange={setQuantity} placeholder={u === 'kg' ? 'z. B. 5' : 'z. B. 6'} autoFocus={!isCustom} required />
          </Field>
          <Field label="× Anzahl (optional)" hint="z. B. 6 Packungen à 0,5 kg">
            <NumberInput value={packs} onChange={setPacks} step="1" placeholder="1" />
          </Field>
        </div>
        {qty > 0 && packs && (
          <p className="muted small">
            Gesamt: <strong>{qty.toLocaleString('de-AT')} {u}</strong>
          </p>
        )}
        <Field label="Mindesthaltbarkeitsdatum (MHD)" hint={shelf ? `Vorschlag: typische Haltbarkeit ca. ${shelf} Monate` : 'Leer lassen, wenn nicht verderblich.'}>
          <input type="date" value={bestBefore} onChange={(e) => setBestBefore(e.target.value)} />
        </Field>
        <Field label="Lagerort">
          <input list="locations" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="z. B. Keller" />
          <datalist id="locations">
            {locations.map((l) => (
              <option key={l} value={l} />
            ))}
          </datalist>
        </Field>
        <Field label="Notiz (optional)">
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="z. B. Regal 2, oben" />
        </Field>
        {err && <p className="error">{err}</p>}
        <button className="btn primary block" disabled={busy}>
          {busy ? 'Speichern …' : 'Einlagern'}
        </button>
      </form>
    </Sheet>
  );
}
