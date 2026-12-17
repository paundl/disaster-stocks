import { fmtNum } from '../api';
import { useStore } from '../store';
import { Bar, Icon, Ring, type IconName } from '../components/ui';
import { WarningList } from './Warnings';
import type { Tab } from '../App';

export function Dashboard({ go, openArticle }: { go: (t: Tab) => void; openArticle: (id: number) => void }) {
  const { overview: o } = useStore();
  if (!o) return null;
  const target = o.targetDays;
  const pct = Math.round(o.readiness * 100);
  const daysTone = (d: number) => (d >= target ? 'ok' : d >= target / 2 ? 'warning' : 'danger');
  const taskTone = o.warnings.some((w) => w.severity === 'danger') ? 'danger' : o.warnings.length ? 'warning' : 'ok';
  const stats: { icon: IconName; tone: string; value: string; label: string; to?: Tab }[] = [
    { icon: 'water_drop', tone: daysTone(o.waterDays), value: `${fmtNum(o.waterDays)} Tage`, label: `Wasser · ${fmtNum(o.waterLiters)} l` },
    { icon: 'grocery', tone: daysTone(o.foodDays), value: `${fmtNum(o.foodDays)} Tage`, label: `Nahrung · ${fmtNum(Math.round(o.kcal / 1000))} Tsd. kcal` },
    { icon: 'task_alt', tone: taskTone, value: String(o.warnings.length), label: 'offene Aufgaben', to: 'warnings' },
  ];

  return (
    <div className="page">
      <section className="hero card">
        <Ring value={o.readiness} label={`${pct} %`} sub="vorbereitet" />
        <div className="hero-text">
          <p className="eyebrow">{o.settings.householdName}</p>
          <h1>
            {o.autarkDays >= target ? 'Gut vorbereitet' : o.autarkDays >= 3 ? 'Auf gutem Weg' : 'Vorrat aufbauen'}
          </h1>
          <p className="muted">
            Ihr kommt mit dem aktuellen Vorrat etwa <strong>{fmtNum(o.autarkDays)} Tage</strong> ohne Einkaufen aus. Ziel laut
            Zivilschutzverband: <strong>{target} Tage</strong> für {o.persons.adults} {o.persons.adults === 1 ? 'Erwachsene/n' : 'Erwachsene'}
            {o.persons.children ? ` und ${o.persons.children} ${o.persons.children === 1 ? 'Kind' : 'Kinder'}` : ''}.
          </p>
        </div>
      </section>

      <section className="stat-grid">
        {stats.map((st) => (
          <div
            key={st.icon}
            className={`stat card tone-${st.tone} ${st.to ? 'clickable' : ''}`}
            onClick={st.to ? () => go(st.to!) : undefined}
          >
            <span className="stat-icon">
              <Icon name={st.icon} filled />
            </span>
            <div>
              <div className="stat-value">{st.value}</div>
              <div className="muted small">{st.label}</div>
            </div>
          </div>
        ))}
      </section>

      {o.warnings.length > 0 && (
        <section className="card">
          <div className="card-head">
            <h2>Jetzt erledigen</h2>
            <button className="btn ghost" onClick={() => go('warnings')}>
              Alle anzeigen <Icon name="arrow_forward" size={18} />
            </button>
          </div>
          <WarningList warnings={o.warnings.slice(0, 4)} openArticle={openArticle} />
        </section>
      )}

      <section className="card">
        <div className="card-head">
          <h2>Vorrat nach Kategorie</h2>
          <button className="btn ghost" onClick={() => go('plan')}>
            Empfehlung <Icon name="arrow_forward" size={18} />
          </button>
        </div>
        <ul className="cat-list">
          {o.categories.map((c) => (
            <li key={c.id} onClick={() => go('plan')}>
              <span className="cat-icon">{c.icon}</span>
              <div className="cat-main">
                <div className="cat-row">
                  <span>{c.name}</span>
                  <span className="muted small">{Math.round(c.coverage * 100)} %</span>
                </div>
                <Bar value={c.coverage} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      {o.articleCount === 0 && (
        <section className="card callout">
          <h2>Los geht's</h2>
          <p>
            Öffne die <button className="link" onClick={() => go('plan')}>Empfehlung</button> und trage ein, was du schon im Keller oder am
            Dachboden hast. Die App rechnet aus, was noch fehlt, und erinnert dich rechtzeitig per E-Mail, bevor etwas abläuft.
          </p>
        </section>
      )}
    </div>
  );
}
