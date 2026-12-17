import { useMemo, useState } from 'react';
import { expiryLabel, expiryTone, fmtDate, fmtNum } from '../api';
import { useStore } from '../store';
import { Badge, Bar, Empty, Icon } from '../components/ui';

export function Inventory({ openArticle, addCustom }: { openArticle: (id: number) => void; addCustom: () => void }) {
  const { articles, catalog, overview } = useStore();
  const [q, setQ] = useState('');
  const [loc, setLoc] = useState('');
  const [sort, setSort] = useState<'category' | 'expiry'>('category');
  const warnDays = overview?.settings.warnDays ?? 30;

  const locations = useMemo(() => {
    const s = new Set<string>();
    articles.forEach((a) => a.batches.forEach((b) => b.location && s.add(b.location)));
    return [...s].sort();
  }, [articles]);

  const filtered = articles.filter(
    (a) =>
      (!q || a.name.toLowerCase().includes(q.toLowerCase())) &&
      (!loc || a.batches.some((b) => b.location === loc)),
  );

  const groups =
    sort === 'category'
      ? (catalog?.categories ?? [])
          .map((c) => ({ key: c.id, title: `${c.icon} ${c.name}`, items: filtered.filter((a) => a.category === c.id) }))
          .filter((g) => g.items.length)
      : [
          {
            key: 'all',
            title: 'Nach MHD sortiert',
            items: [...filtered].sort((a, b) => (a.nextExpiry ?? '9999').localeCompare(b.nextExpiry ?? '9999')),
          },
        ];

  return (
    <div className="page">
      <div className="page-head">
        <h1 className="page-title">Mein Vorrat</h1>
        <button className="btn primary fab" onClick={addCustom}>
          <Icon name="add" /> Eigener Artikel
        </button>
      </div>
      <div className="toolbar">
        <label className="search">
          <Icon name="search" />
          <input placeholder="Vorrat durchsuchen" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Suchen" />
        </label>
        <select value={loc} onChange={(e) => setLoc(e.target.value)}>
          <option value="">Alle Lagerorte</option>
          {locations.map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
        <select value={sort} onChange={(e) => setSort(e.target.value as 'category' | 'expiry')}>
          <option value="category">nach Kategorie</option>
          <option value="expiry">nach MHD</option>
        </select>
      </div>

      {articles.length === 0 && (
        <Empty icon="inventory_2" title="Noch nichts eingelagert">
          <p className="muted">Starte über die Empfehlung – dort siehst du, was für deinen Haushalt empfohlen wird.</p>
        </Empty>
      )}

      {groups.map((g) => (
        <section key={g.key}>
          <h2 className="group-title">{g.title}</h2>
          <div className="article-grid">
            {g.items.map((a) => (
              <button key={a.id} className="article card" onClick={() => openArticle(a.id)}>
                <div className="article-top">
                  <strong>{a.name}</strong>
                  {a.rotationDue && (
                    <span title="Rotationsplan aktiv" className="muted">
                      <Icon name="autorenew" size={20} />
                    </span>
                  )}
                </div>
                <div className="article-qty">
                  {fmtNum(a.usable)} <small>{a.unit}</small>
                  {a.target ? <span className="muted small"> / {fmtNum(a.target)}</span> : null}
                </div>
                {a.coverage !== null && <Bar value={a.coverage} />}
                <div className="article-meta">
                  {a.nextExpiry ? (
                    <Badge tone={expiryTone(a.daysToExpiry, warnDays)}>
                      MHD {fmtDate(a.nextExpiry)} · {expiryLabel(a.daysToExpiry)}
                    </Badge>
                  ) : (
                    <Badge>kein MHD</Badge>
                  )}
                  <span className="muted small">{a.batches.length} Charge{a.batches.length === 1 ? '' : 'n'}</span>
                </div>
              </button>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
