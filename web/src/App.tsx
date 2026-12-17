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

export type Tab = 'dashboard' | 'inventory' | 'plan' | 'recipes' | 'warnings' | 'info' | 'settings';

const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'dashboard', label: 'Übersicht', icon: '🛡️' },
  { id: 'inventory', label: 'Vorrat', icon: '📦' },
  { id: 'plan', label: 'Empfehlung', icon: '📋' },
  { id: 'recipes', label: 'Rezepte', icon: '🍳' },
  { id: 'warnings', label: 'Aufgaben', icon: '✅' },
  { id: 'info', label: 'Notfall', icon: '🚨' },
  { id: 'settings', label: 'Mehr', icon: '⚙️' },
];

function Shell() {
  const { overview, loading, error, refresh, toastMsg } = useStore();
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
      <aside className="sidebar">
        <div className="brand">
          <img src="/icon.svg" alt="" width={36} height={36} />
          <div>
            <strong>Disaster Stocks</strong>
            <span>Krisenvorrat Österreich</span>
          </div>
        </div>
        <nav>
          {TABS.map((t) => (
            <button key={t.id} className={`nav-item ${tab === t.id ? 'active' : ''}`} onClick={() => go(t.id)}>
              <span className="nav-icon">{t.icon}</span>
              <span>{t.label}</span>
              {t.id === 'warnings' && warnCount > 0 && <span className="nav-badge">{warnCount}</span>}
            </button>
          ))}
        </nav>
      </aside>

      <main className="main">
        {loading && tab !== 'info' && <div className="loading">Lade Vorrat …</div>}
        {error && error.status !== 401 && tab !== 'info' && (
          <div className="card error-card">
            <strong>Keine Verbindung zum Server</strong>
            <p>{error.message}</p>
            <div className="action-row">
              <button className="btn" onClick={() => void refresh()}>
                Erneut versuchen
              </button>
              <button
                className="btn ghost"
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

      <nav className="tabbar">
        {TABS.map((t) => (
          <button key={t.id} className={`tab ${tab === t.id ? 'active' : ''}`} onClick={() => go(t.id)}>
            <span className="tab-icon">
              {t.icon}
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
      {toastMsg && <div className="toast">{toastMsg}</div>}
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
