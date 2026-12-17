import { useEffect, useState } from 'react';
import { api, type Recipe, type RecipeData } from '../api';
import { useStore } from '../store';
import { Badge, Icon } from '../components/ui';

type Filter = 'alle' | 'kochbar' | Recipe['heat'];

export function Recipes({ addStock }: { addStock: (key: string) => void }) {
  const { articles } = useStore();
  const [data, setData] = useState<RecipeData | null>(null);
  const [filter, setFilter] = useState<Filter>('alle');
  const [open, setOpen] = useState<string | null>(null);

  useEffect(() => {
    api.recipes().then(setData).catch(() => undefined);
  }, [articles]);
  if (!data) return <div className="loading">Lade Rezepte …</div>;

  const list = data.recipes.filter((r) => (filter === 'alle' ? true : filter === 'kochbar' ? r.cookable : r.heat === filter));
  const chips: [Filter, string][] = [
    ['alle', 'Alle'],
    ['kochbar', `Mit meinem Vorrat (${data.recipes.filter((r) => r.cookable).length})`],
    ['kalt', `${data.heat.kalt.icon} ${data.heat.kalt.label}`],
    ['heisswasser', `${data.heat.heisswasser.icon} ${data.heat.heisswasser.label}`],
    ['kocher', `${data.heat.kocher.icon} ${data.heat.kocher.label}`],
  ];

  return (
    <div className="page">
      <h1 className="page-title">Rezepte ohne Strom</h1>
      <p className="muted">
        Was du mit dem Vorrat kochst, wenn Herd und Mikrowelle ausfallen: möglichst ohne Hitze oder nur mit heißem Wasser vom Notkocher. Grün
        markierte Zutaten hast du schon eingelagert.
      </p>
      <div className="chips">
        {chips.map(([id, label]) => (
          <button key={id} className={`chip ${filter === id ? 'active' : ''}`} aria-pressed={filter === id} onClick={() => setFilter(id)}>
            {filter === id && <Icon name="check" size={18} />}
            {label}
          </button>
        ))}
      </div>

      <div className="recipe-grid">
        {list.map((r) => {
          const h = data.heat[r.heat];
          const expanded = open === r.id;
          return (
            <article key={r.id} className="card recipe">
              <div className="recipe-head">
                <h2>{r.name}</h2>
                {r.cookable ? <Badge tone="ok">alles da</Badge> : <Badge tone="warning">fehlt {r.missing.length}</Badge>}
              </div>
              <div className="recipe-meta">
                <Badge>
                  {h.icon} {h.label}
                </Badge>
                <Badge>
                  <Icon name="timer" size={16} /> {r.minutes} min
                </Badge>
                <Badge>
                  <Icon name="fitness_center" size={16} /> Eiweiß {r.protein}
                </Badge>
              </div>
              <p className="muted small">{r.intro}</p>
              <ul className="ing-list">
                {r.ingredients.map((x) => (
                  <li key={x.label}>
                    <span className={x.key === null ? 'ing-opt' : x.available ? 'ing-ok' : x.optional ? 'ing-opt' : 'ing-miss'}>
                      <Icon
                        size={18}
                        name={x.key === null ? 'radio_button_unchecked' : x.available ? 'check_circle' : x.optional ? 'radio_button_unchecked' : 'cancel'}
                        filled={x.key !== null && (x.available || !x.optional)}
                      />
                    </span>
                    <span>
                      {x.label}
                      {x.optional && <span className="muted"> (optional)</span>}
                      {x.key && !x.available && !x.optional && (
                        <>
                          {' '}
                          <button className="link small" onClick={() => addStock(x.key!)}>
                            einlagern
                          </button>
                        </>
                      )}
                    </span>
                    <span className="amt">{x.amount}</span>
                  </li>
                ))}
              </ul>
              <p className="muted small">Mengen pro Person</p>
              <button className="btn ghost align-start" onClick={() => setOpen(expanded ? null : r.id)} aria-expanded={expanded}>
                {expanded ? 'Zubereitung ausblenden' : 'Zubereitung anzeigen'}
                <Icon name="keyboard_arrow_down" size={20} className={expanded ? 'flip' : ''} />
              </button>
              {expanded && (
                <ol className="steps">
                  {r.steps.map((s) => (
                    <li key={s}>{s}</li>
                  ))}
                </ol>
              )}
            </article>
          );
        })}
      </div>

      <section className="card">
        <h2 className="title-icon">
          <Icon name="lightbulb" /> Tipps für die Krisenküche
        </h2>
        <ul className="tips">
          {data.tips.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>
    </div>
  );
}
