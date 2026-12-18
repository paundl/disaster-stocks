import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { api, ApiError, needsLogin, syncQueue, type Article, type Catalog, type Overview } from './api';
import * as offline from './offline';

interface Store {
  overview: Overview | null;
  articles: Article[];
  catalog: Catalog | null;
  loading: boolean;
  error: ApiError | null;
  refresh: () => Promise<void>;
  toast: (msg: string) => void;
  toastMsg: string | null;
  offline: boolean;
  pending: number;
  lastSync: string | null;
}

const Ctx = createContext<Store | null>(null);
const toastRef: { current: ((msg: string) => void) | null } = { current: null };

export function StoreProvider({ children }: { children: ReactNode }) {
  const [overview, setOverview] = useState<Overview | null>(null);
  const [articles, setArticles] = useState<Article[]>([]);
  const [catalog, setCatalog] = useState<Catalog | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<ApiError | null>(null);
  const [toastMsg, setToastMsg] = useState<string | null>(null);
  const [net, setNet] = useState({ offline: offline.isOffline(), pending: offline.getQueue().length, lastSync: offline.lastSync() });

  useEffect(
    () =>
      offline.subscribe(() =>
        setNet({ offline: offline.isOffline(), pending: offline.getQueue().length, lastSync: offline.lastSync() }),
      ),
    [],
  );

  const refresh = useCallback(async () => {
    if (needsLogin()) {
      setLoading(false);
      return;
    }
    try {
      if (offline.getQueue().length) {
        const r = await syncQueue();
        if (r.uploaded) toastRef.current?.(`${r.uploaded} Änderung${r.uploaded === 1 ? '' : 'en'} hochgeladen`);
        if (r.failed.length) window.alert(`Diese offline gemachten Änderungen hat der Server abgelehnt:\n\n${r.failed.join('\n')}`);
      }
      const [o, a, c] = await Promise.all([api.overview(), api.articles(), catalog ? Promise.resolve(catalog) : api.catalog()]);
      setOverview(o);
      setArticles(a);
      setCatalog(c);
      setError(null);
      if (!offline.isOffline() && !offline.getQueue().length) offline.markSynced();
    } catch (e) {
      setError(e instanceof ApiError ? e : new ApiError(0, String(e)));
    } finally {
      setLoading(false);
    }
  }, [catalog]);

  useEffect(() => {
    void refresh();
    const onFocus = () => void refresh();
    window.addEventListener('focus', onFocus);
    window.addEventListener('online', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    // offline: alle 30 Sekunden prüfen, ob der Server wieder da ist, und dann hochladen
    const timer = window.setInterval(() => {
      if (offline.isOffline() || offline.getQueue().length) void refresh();
    }, 30_000);
    return () => {
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('online', onFocus);
      document.removeEventListener('visibilitychange', onFocus);
      window.clearInterval(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toast = useCallback((msg: string) => {
    setToastMsg(msg);
    window.setTimeout(() => setToastMsg((m) => (m === msg ? null : m)), 2600);
  }, []);
  toastRef.current = toast;

  return (
    <Ctx.Provider value={{ overview, articles, catalog, loading, error, refresh, toast, toastMsg, ...net }}>{children}</Ctx.Provider>
  );
}

export function useStore() {
  const s = useContext(Ctx);
  if (!s) throw new Error('StoreProvider fehlt');
  return s;
}
