import { useState } from 'react';
import { fmtNum, type OverviewItem } from '../api';
import { useStore } from '../store';
import { Bar } from '../components/ui';

export function Plan({ addStock, openArticle }: { addStock: (key: string) => void; openArticle: (id: number) => void }) {
  const { overview: o, catalog, articles, toast } = useStore();
  const [onlyMissing, setOnlyMissing] = useState(false);
  if (!o || !catalog) return null;

  const visible = (i: OverviewItem) => !onlyMissing || (i.required !== null ? (i.missing ?? 0) > 0 : !i.tracked);
  const missingItems = o.categories.flatMap((c) => c.items).filter((i) => (i.required !== null ? (i.missing ?? 0) > 0 : !i.tracked));

  const shareList = async () => {
    const lines = o.categories
      .map((c) => {
        const items = c.items.filter((i) => (i.required !== null ? (i.missing ?? 0) > 0 : !i.tracked));
        if (!items.length) return '';
        return `${c.icon} ${c.name}\n${items
          .map((i) => `  ☐ ${i.name}${i.required !== null ? `: ${fmtNum(i.missing)} ${i.unit}` : ' (nach Bedarf)'}`)
          .join('\n')}`;
      })
      .filter(Boolean)
      .join('\n\n');
    const text = `Einkaufsliste Krisenvorrat (${o.targetDays} Tage, ${o.persons.headcount} Personen)\n\n${lines}`;
    try {
      if (navigator.share) await navigator.share({ title: 'Einkaufsliste Krisenvorrat', text });
      else {
        await navigator.clipboard.writeText(text);
        toast('Einkaufsliste in die Zwischenablage kopiert');
      }
    } catch {
      /* abgebrochen */
    }
  };

  const onItem = (i: OverviewItem) => {
    const existing = articles.find((a) => a.catalogKey === i.key);
    if (existing) openArticle(existing.id);
    else addStock(i.key);
  };

  return (
    <div className="page">
      <div className="page-head">
        <h1 className="page-title">Empfehlung</h1>
        <button className="btn" onClick={shareList} disabled={!missingItems.length}>
          🛒 Einkaufsliste teilen
        </button>
      </div>
      <p className="muted">
        <strong>{catalog.list.name}</strong>: {catalog.list.description} Berechnet für{' '}
        <strong>
          {o.persons.adults} Erwachsene{o.persons.children ? ` + ${o.persons.children} ${o.persons.children === 1 ? 'Kind' : 'Kinder'}` : ''}
        </strong>{' '}
        und <strong>{o.targetDays} Tage</strong>. Kinder zählen bei Lebensmitteln mit {Math.round(catalog.childFactor * 100)} %. Tippe auf
        einen Artikel, um ihn einzulagern. Unter jeder Kategorie findest du Einkaufsideen, die ohne Strom funktionieren, und unter{' '}
        <strong>Rezepte</strong>, was du daraus machst.
      </p>
      <label className="switch-row">
        <input type="checkbox" checked={onlyMissing} onChange={(e) => setOnlyMissing(e.target.checked)} />
        <span>Nur Fehlendes anzeigen (Einkaufsliste) · {missingItems.length} Artikel</span>
      </label>

      {o.categories.map((c) => {
        const items = c.items.filter(visible);
        if (!items.length) return null;
        return (
          <section key={c.id} className="card">
            <div className="card-head">
              <h2>
                {c.icon} {c.name}
              </h2>
              <span className="muted small">{Math.round(c.coverage * 100)} %</span>
            </div>
            <ul className="plan-list">
              {items.map((i) => (
                <li key={i.key} onClick={() => onItem(i)}>
                  <div className="plan-main">
                    <div className="plan-row">
                      <span>
                        {i.name}
                        {i.essential && <span className="star" title="Besonders wichtig"> ★</span>}
                      </span>
                      <span className={`plan-qty ${i.required !== null && (i.missing ?? 0) === 0 ? 'done' : ''}`}>
                        {i.required === null ? (
                          i.tracked ? '✓ vorhanden' : 'nach Bedarf'
                        ) : (
                          <>
                            {fmtNum(i.have)} / {fmtNum(i.required)} {i.unit}
                          </>
                        )}
                      </span>
                    </div>
                    {i.required !== null && i.required > 0 && <Bar value={i.coverage} />}
                    {i.missing !== null && i.missing > 0 && (
                      <div className="small muted">
                        fehlt: {fmtNum(i.missing)} {i.unit}
                        {i.source === 'extra' && ' · Ergänzung der App'}
                      </div>
                    )}
                  </div>
                  <span className="plan-add">{i.tracked ? '›' : '＋'}</span>
                </li>
              ))}
            </ul>
            {c.suggestions?.length > 0 && (
              <details className="ideas">
                <summary>💡 Einkaufsideen (wenig oder keine Hitze nötig)</summary>
                <ul>
                  {c.suggestions.map((x) => (
                    <li key={x}>{x}</li>
                  ))}
                </ul>
              </details>
            )}
          </section>
        );
      })}

      <section className="card sources">
        <h2>Quellen</h2>
        <ul>
          {catalog.sources.map((s) => (
            <li key={s.id}>
              {s.url ? (
                <a href={s.url} target="_blank" rel="noreferrer">
                  {s.name}
                </a>
              ) : (
                s.name
              )}
            </li>
          ))}
        </ul>
        <p className="muted small">
          {catalog.list.id === 'zsv'
            ? 'Mengen pro Person für 14 Tage angelehnt an die ZSV-Broschüre „Bevorratung“, ohne Kühlware und mit wenig Fleisch;'
            : 'Mengen pro Person für 14 Tage, rund 2.400 kcal pro Tag;'}{' '}
          Wasser nach oesterreich.gv.at mit 2,5 l pro Person und Tag. Die Liste lässt sich in den Einstellungen wechseln. Die
          Empfehlung ersetzt keine individuelle Beratung (z. B. bei Babys, Diabetes oder Haustieren).
        </p>
      </section>
    </div>
  );
}
