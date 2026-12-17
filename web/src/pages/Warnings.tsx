import type { Warning } from '../api';
import { useStore } from '../store';
import { Empty } from '../components/ui';

const ICON = { expired: '⛔', expiring: '⏳', rotation: '⟳' } as const;

export function WarningList({ warnings, openArticle }: { warnings: Warning[]; openArticle: (id: number) => void }) {
  return (
    <ul className="warn-list">
      {warnings.map((w) => (
        <li key={w.key} className={`warn tone-${w.severity}`} onClick={() => openArticle(w.articleId)}>
          <span className="warn-icon">{ICON[w.type]}</span>
          <div>
            <strong>{w.title}</strong>
            <div className="small">{w.text}</div>
          </div>
          <span className="chev">›</span>
        </li>
      ))}
    </ul>
  );
}

export function Warnings({ openArticle }: { openArticle: (id: number) => void }) {
  const { overview } = useStore();
  const list = overview?.warnings ?? [];
  const groups: [string, Warning[]][] = [
    ['Abgelaufen', list.filter((w) => w.type === 'expired')],
    ['Läuft bald ab', list.filter((w) => w.type === 'expiring')],
    ['Rotation fällig', list.filter((w) => w.type === 'rotation')],
  ];
  return (
    <div className="page">
      <h1 className="page-title">Hinweise</h1>
      <p className="muted">
        Ware, die innerhalb von {overview?.settings.warnDays ?? 30} Tagen abläuft, und fällige Rotationen. Tippe auf einen Hinweis, um den
        Artikel zu öffnen.
      </p>
      {list.length === 0 && (
        <Empty icon="✅" title="Alles im grünen Bereich">
          <p className="muted">Nichts läuft in nächster Zeit ab und keine Rotation ist fällig.</p>
        </Empty>
      )}
      {groups
        .filter(([, l]) => l.length)
        .map(([title, l]) => (
          <section key={title} className="card">
            <h2>
              {title} <span className="muted">({l.length})</span>
            </h2>
            <WarningList warnings={l} openArticle={openArticle} />
          </section>
        ))}
    </div>
  );
}
