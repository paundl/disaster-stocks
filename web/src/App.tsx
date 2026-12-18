import { useEffect, useState } from 'react';
import { needsLogin, setToken } from './api';
import { StoreProvider, useStore } from './store';
import { Dashboard } from './pages/Dashboard';
import { Inventory } from './pages/Inventory';
import { Plan } from './pages/Plan';
import { Warnings } from './pages/Warnings';
import { Settings } from './pages/Settings';
import { Login } from './pages/Setup';
import { Recipes } from './pages/Recipes';
import { Info } from './pages/Info';
import { ArticleSheet } from './components/ArticleSheet';
import { AddStockSheet } from './components/AddStockSheet';
import { Icon, type IconName } from './components/ui';

export type Tab = 'dashboard' | 'inventory' | 'plan' | 'recipes' | 'warnings' | 'info' | 'settings';

const TABS: { id: Tab; label: string; icon: IconName; bar: boolean }[] = [
  { id: 'dashboard', label: 'Übersicht', icon: 'home', bar: true },
  { id: 'inventory', label: 'Vorrat', icon: 'inventory_2', bar: true },
  { id: 'plan', label: 'Empfehlung', icon: 'checklist', bar: true },
  { id: 'recipes', label: 'Rezepte', icon: 'restaurant', bar: false },
  { id: 'warnings', label: 'Aufgaben', icon: 'task_alt', bar: true },
  { id: 'info', label: 'Notfall', icon: 'emergency_home', bar: true },
  { id: 'settings', label: 'Einstellungen', icon: 'settings', bar: false },
];
// Mobil zeigt die Navigationsleiste nach Material 3 höchstens fünf Ziele, Rezepte und Einstellungen sitzen in der oberen App-Leiste.
const BAR_TABS = TABS.filter((t) => t.bar);
const TOP_TABS = TABS.filter((t) => !t.bar);

function Shell() {
  const { overview, loading, error, refresh, toastMsg, offline, pending, lastSync } = useStore();
  const [tab, setTab] = useState<Tab>(() => (location.hash.slice(1) as Tab) || 'dashboard');
  const [articleId, setArticleId] = useState<number | null>(null);
  const [addKey, setAddKey] = useState<string | null>(null);
  const [loggedIn, setLoggedIn] = useState(!needsLogin());

  useEffect(() => {
    const onHash = () => {
      const t = location.hash.slice(1) as Tab;
      if (TABS.some((x) => x.id === t)) setTab(t);
    };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const go = (t: Tab) => {
    setTab(t);
    history.replaceState(null, '', `#${t}`);
    window.scrollTo({ top: 0 });
  };

  const onLoggedIn = () => {
    setLoggedIn(true);
    void refresh();
  };
  if (!loggedIn) return <Login onLoggedIn={onLoggedIn} />;
  if (error?.status === 401) {
    setToken('');
    return <Login onLoggedIn={onLoggedIn} reason="Deine Anmeldung ist abgelaufen. Bitte melde dich neu an." />;
  }

  const warnCount = overview?.warnings.length ?? 0;

  return (
    <div className="app">
      <aside className="rail">
        <div className="brand">
          <img src="/icon.svg" alt="" width={40} height={40} />
          <div>
            <strong>Disaster Stocks</strong>
            <span>Krisenvorrat Österreich</span>
          </div>
        </div>
        <nav aria-label="Hauptnavigation">
          {TABS.map((t) => (
            <button key={t.id} className={`nav-item ${tab === t.id ? 'active' : ''}`} aria-current={tab === t.id ? 'page' : undefined} onClick={() => go(t.id)}>
              <Icon name={t.icon} filled={tab === t.id} />
              <span>{t.label}</span>
              {t.id === 'warnings' && warnCount > 0 && <span className="nav-badge">{warnCount}</span>}
            </button>
          ))}
        </nav>
      </aside>

      <header className="topbar">
        <img src="/icon.svg" alt="" width={32} height={32} />
        <strong className="topbar-title">Disaster Stocks</strong>
        {TOP_TABS.map((t) => (
          <button
            key={t.id}
            className={`icon-btn ${tab === t.id ? 'selected' : ''}`}
            aria-label={t.label}
            title={t.label}
            aria-current={tab === t.id ? 'page' : undefined}
            onClick={() => go(t.id)}
          >
            <Icon name={t.icon} filled={tab === t.id} />
          </button>
        ))}
      </header>

      <main className="main">
        {(offline || pending > 0) && (
          <div className={`offline-banner ${offline ? '' : 'syncing'}`} role="status">
            <Icon name="cloud_off" size={20} />
            <span>
              {offline ? 'Offline – du siehst den gespeicherten Stand' : 'Verbindung da – lade Änderungen hoch'}
              {offline && lastSync ? ` vom ${new Date(lastSync).toLocaleString('de-AT', { dateStyle: 'short', timeStyle: 'short' })}` : ''}.
              {pending > 0 &&
                ` ${pending === 1 ? '1 Änderung wird' : `${pending} Änderungen werden`} hochgeladen${offline ? ', sobald der Server erreichbar ist' : ''}.`}
            </span>
            <button className="btn ghost small-btn" onClick={() => void refresh()}>
              Jetzt prüfen
            </button>
          </div>
        )}
        {loading && tab !== 'info' && <div className="loading">Lade Vorrat …</div>}
        {error && error.status !== 401 && tab !== 'info' && (
          <div className="card error-card">
            <strong>
              <Icon name="cloud_off" /> Keine Verbindung zum Server
            </strong>
            <p>{error.message}</p>
            <div className="action-row">
              <button className="btn primary" onClick={() => void refresh()}>
                <Icon name="refresh" size={20} /> Erneut versuchen
              </button>
              <button
                className="btn outlined"
                onClick={() => {
                  setToken('');
                  setLoggedIn(false);
                }}
              >
                Neu anmelden
              </button>
            </div>
          </div>
        )}
        {/* Notfall-Infos auch ohne Server-Verbindung */}
        {tab === 'info' && <Info />}
        {overview && (
          <>
            {tab === 'dashboard' && <Dashboard go={go} openArticle={setArticleId} />}
            {tab === 'inventory' && <Inventory openArticle={setArticleId} addCustom={() => setAddKey('')} />}
            {tab === 'plan' && <Plan addStock={(k) => setAddKey(k)} openArticle={setArticleId} />}
            {tab === 'recipes' && <Recipes addStock={(k) => setAddKey(k)} />}
            {tab === 'warnings' && <Warnings openArticle={setArticleId} />}
            {tab === 'settings' && <Settings onLogout={() => setLoggedIn(false)} />}
          </>
        )}
      </main>

      <nav className="tabbar" aria-label="Hauptnavigation">
        {BAR_TABS.map((t) => (
          <button key={t.id} className={`tab ${tab === t.id ? 'active' : ''}`} aria-current={tab === t.id ? 'page' : undefined} onClick={() => go(t.id)}>
            <span className="tab-icon">
              <Icon name={t.icon} filled={tab === t.id} />
              {t.id === 'warnings' && warnCount > 0 && <span className="tab-badge">{warnCount}</span>}
            </span>
            <span className="tab-label">{t.label}</span>
          </button>
        ))}
      </nav>

      {articleId !== null && <ArticleSheet articleId={articleId} onClose={() => setArticleId(null)} />}
      {addKey !== null && (
        <AddStockSheet
          catalogKey={addKey || undefined}
          onClose={() => setAddKey(null)}
          onSaved={(a) => {
            if (!addKey) setArticleId(a.id);
          }}
        />
      )}
      {toastMsg && (
        <div className="toast" role="status">
          {toastMsg}
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <Shell />
    </StoreProvider>
  );
}
