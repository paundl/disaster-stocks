import { Capacitor } from '@capacitor/core';
import * as offline from './offline';

export type Scope = 'person' | 'personFix' | 'household';

export interface CatalogEntry {
  key: string;
  category: string;
  name: string;
  unit: string;
  amount: number | null;
  scope: Scope;
  kcal: number;
  shelfMonths: number | null;
  note: string;
  source: string;
  essential: boolean;
  covers: string[];
}

export interface Category {
  id: string;
  name: string;
  icon: string;
  suggestions: string[];
}

export interface Source {
  id: string;
  name: string;
  url: string;
}

export interface Catalog {
  catalog: CatalogEntry[];
  categories: Category[];
  sources: Source[];
  childFactor: number;
}

export interface Settings {
  householdName: string;
  adults: number;
  children: number;
  days: number;
  warnDays: number;
  notifyEmail: string;
  notifyEnabled: boolean;
  notifyHour: number;
  renotifyDays: number;
  locations: string[];
  publicUrl: string;
}

export interface Batch {
  id: number;
  quantity: number;
  bestBefore: string | null;
  location: string | null;
  note: string;
  addedAt: string;
  daysToExpiry: number | null;
}

export interface Article {
  id: number;
  catalogKey: string | null;
  maintenanceIntervalDays: number | null;
  maintenanceText: string;
  lastMaintenanceAt: string | null;
  maintenanceDue: string | null;
  name: string;
  category: string;
  unit: string;
  kcalPerUnit: number;
  targetOverride: number | null;
  recommended: number | null;
  target: number | null;
  rotationAmount: number | null;
  rotationIntervalDays: number | null;
  lastRotationAt: string | null;
  rotationDue: string | null;
  location: string | null;
  notes: string;
  createdAt: string;
  total: number;
  usable: number;
  nextExpiry: string | null;
  daysToExpiry: number | null;
  coverage: number | null;
  batches: Batch[];
  catalogNote: string;
  shelfMonths: number | null;
}

export interface Warning {
  id: number;
  key: string;
  type: 'expired' | 'expiring' | 'rotation' | 'maintenance';
  severity: 'danger' | 'warning' | 'info';
  articleId: number;
  batchId: number | null;
  title: string;
  text: string;
  date: string;
  status: 'open' | 'done' | 'resolved';
  createdAt: string;
  doneAt: string | null;
  doneNote: string;
  doneBy: string | null;
}

export interface RecipeIngredient {
  key: string | null;
  label: string;
  amount: string;
  optional: boolean;
  available: boolean | null;
}

export interface Recipe {
  id: string;
  name: string;
  heat: 'kalt' | 'heisswasser' | 'kocher';
  minutes: number;
  protein: string;
  tags: string[];
  intro: string;
  ingredients: RecipeIngredient[];
  steps: string[];
  missing: string[];
  cookable: boolean;
}

export interface RecipeData {
  heat: Record<Recipe['heat'], { label: string; icon: string; text: string }>;
  tips: string[];
  recipes: Recipe[];
}

export interface OverviewItem {
  key: string;
  name: string;
  category: string;
  unit: string;
  required: number | null;
  have: number;
  tracked: boolean;
  missing: number | null;
  coverage: number;
  essential: boolean;
  note: string;
  source: string;
  scope: Scope;
  perPerson14: number | null;
  shelfMonths: number | null;
}

export interface Overview {
  settings: Settings;
  persons: { adults: number; children: number; effective: number; headcount: number };
  targetDays: number;
  readiness: number;
  waterLiters: number;
  waterDays: number;
  kcal: number;
  foodDays: number;
  autarkDays: number;
  categories: (Category & { coverage: number; items: OverviewItem[] })[];
  warnings: Warning[];
  articleCount: number;
}

export interface NotifyStatus {
  smtpConfigured: boolean;
  smtpHost: string | null;
  from: string | null;
  runs: { runDate: string; sent: number; warnings: number; error: string | null; createdAt: string }[];
}

const LS_URL = 'ds.serverUrl';
const LS_TOKEN = 'ds.token';

export const isNative = Capacitor.isNativePlatform();

export function getServerUrl(): string {
  return localStorage.getItem(LS_URL) ?? '';
}
export function setServerUrl(url: string) {
  localStorage.setItem(LS_URL, url.trim().replace(/\/+$/, ''));
}
export function getToken(): string {
  return localStorage.getItem(LS_TOKEN) ?? '';
}
export function setToken(token: string) {
  if (token) localStorage.setItem(LS_TOKEN, token);
  else localStorage.removeItem(LS_TOKEN);
}

export interface User {
  id: number;
  username: string;
  displayName: string;
}

/** Ohne Token (oder in der App ohne Server-Adresse) muss man sich zuerst anmelden. */
export function needsLogin() {
  return !getToken() || (isNative && !getServerUrl());
}

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Fehler, bei denen der Server nicht erreichbar ist (kein Netz, kein VPN, Proxy-Fehler). */
const isUnreachable = (e: unknown) => e instanceof ApiError && e.status === 0;

async function send<T>(method: string, path: string, body?: unknown, base = getServerUrl(), token = getToken()): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 10_000);
  let res: Response;
  try {
    res = await fetch(`${base}/api${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: ctrl.signal,
    });
  } catch {
    throw new ApiError(0, 'Server nicht erreichbar.');
  } finally {
    clearTimeout(timer);
  }
  // Gateway-Fehler des Reverse Proxys = Server nicht erreichbar
  if ([502, 503, 504].includes(res.status)) throw new ApiError(0, 'Server nicht erreichbar.');
  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    // z. B. eine Login-Seite eines WLANs statt unserer API
    throw new ApiError(res.ok ? 0 : res.status, 'Unerwartete Antwort vom Server – ist die Adresse richtig?');
  }
  if (!res.ok) throw new ApiError(res.status, (data as { error?: string })?.error ?? `Fehler ${res.status}`);
  return data as T;
}

/** Diese Anfragen gehen nur mit Server (Anmeldung, Mails, Sicherung). */
const ONLINE_ONLY = /^\/(auth|me|notify|export|import|health)/;

async function request<T>(method: string, path: string, body?: unknown, base?: string, token?: string): Promise<T> {
  if (base !== undefined || ONLINE_ONLY.test(path)) {
    try {
      const r = await send<T>(method, path, body, base, token);
      offline.setOffline(false);
      return r;
    } catch (e) {
      if (isUnreachable(e)) {
        offline.setOffline(true);
        if (method === 'GET') {
          const cached = offline.readCache<T>(path);
          if (cached !== null) return cached;
        }
        throw new ApiError(0, 'Das geht nur mit Verbindung zum Server.');
      }
      throw e;
    }
  }

  if (method === 'GET') {
    if (offline.getQueue().length) await syncQueue();
    try {
      const r = await send<T>('GET', path);
      // Solange noch Änderungen warten, nicht den lokalen Stand überschreiben
      if (offline.getQueue().length === 0) offline.writeCache(path, r);
      offline.setOffline(false);
      return offline.getQueue().length === 0 ? r : (offline.readCache<T>(path) ?? r);
    } catch (e) {
      if (!isUnreachable(e)) throw e;
      offline.setOffline(true);
      const cached = offline.readCache<T>(path);
      if (cached !== null) return cached;
      throw new ApiError(0, 'Server nicht erreichbar und noch kein gespeicherter Stand vorhanden. Einmal mit Verbindung öffnen.');
    }
  }

  // Änderungen: zuerst ältere offline gemachte Änderungen hochladen, damit die Reihenfolge stimmt
  if (offline.getQueue().length) await syncQueue();
  if (!offline.getQueue().length) {
    try {
      const r = await send<T>(method, path, body);
      offline.setOffline(false);
      return r;
    } catch (e) {
      if (!isUnreachable(e)) throw e;
      offline.setOffline(true);
    }
  }
  const local = offline.applyLocally(method, path, (body ?? {}) as Record<string, unknown>);
  if (!local) throw new ApiError(0, 'Das geht nur mit Verbindung zum Server.');
  const temp = method === 'POST' && path === '/articles' ? (local.result as Article).id : undefined;
  offline.enqueue(method, path, body, local.label, temp);
  return local.result as T;
}

let syncing: Promise<SyncResult> | null = null;
export interface SyncResult {
  uploaded: number;
  failed: string[];
  pending: number;
}

/** Lädt offline gemachte Änderungen der Reihe nach hoch. */
export function syncQueue(): Promise<SyncResult> {
  if (syncing) return syncing;
  syncing = (async () => {
    const result: SyncResult = { uploaded: 0, failed: [], pending: 0 };
    if (needsLogin()) return { ...result, pending: offline.getQueue().length };
    for (;;) {
      const next = offline.getQueue()[0];
      if (!next) break;
      try {
        const r = await send<{ id?: number }>(next.method, next.path, next.body);
        offline.dropFirst();
        if (next.tempId && r?.id) offline.replaceTempId(next.tempId, r.id);
        result.uploaded++;
        offline.setOffline(false);
      } catch (e) {
        if (isUnreachable(e)) {
          offline.setOffline(true);
          break;
        }
        if (e instanceof ApiError && e.status === 401) break;
        // vom Server abgelehnt (z. B. Artikel inzwischen gelöscht): verwerfen und melden
        offline.dropFirst();
        result.failed.push(`${next.label}: ${(e as Error).message}`);
      }
    }
    result.pending = offline.getQueue().length;
    return result;
  })().finally(() => {
    syncing = null;
  });
  return syncing;
}

export const api = {
  health: (base?: string) => request<{ ok: boolean; version: string }>('GET', '/health', undefined, base, ''),
  login: (base: string, username: string, password: string, device: string) =>
    request<{ token: string; user: User }>('POST', '/auth/login', { username, password, device }, base, ''),
  logout: () => request<void>('POST', '/auth/logout'),
  me: () => request<User>('GET', '/me'),
  changePassword: (oldPassword: string, newPassword: string) => request<void>('POST', '/me/password', { oldPassword, newPassword }),
  catalog: () => request<Catalog>('GET', '/catalog'),
  overview: () => request<Overview>('GET', '/overview'),
  settings: () => request<Settings>('GET', '/settings'),
  saveSettings: (s: Partial<Settings>) => request<Settings>('PUT', '/settings', s),
  articles: () => request<Article[]>('GET', '/articles'),
  createArticle: (a: Record<string, unknown>) => request<Article>('POST', '/articles', a),
  updateArticle: (id: number, a: Record<string, unknown>) => request<Article>('PUT', `/articles/${id}`, a),
  deleteArticle: (id: number) => request<void>('DELETE', `/articles/${id}`),
  addBatch: (id: number, b: Record<string, unknown>) => request<Article>('POST', `/articles/${id}/batches`, b),
  updateBatch: (id: number, b: Record<string, unknown>) => request<Article>('PUT', `/batches/${id}`, b),
  deleteBatch: (id: number) => request<Article>('DELETE', `/batches/${id}`),
  consume: (id: number, amount: number) => request<Article>('POST', `/articles/${id}/consume`, { amount }),
  rotate: (id: number, r: Record<string, unknown>) => request<Article>('POST', `/articles/${id}/rotate`, r),
  tasks: () => request<{ open: Warning[]; done: Warning[] }>('GET', '/tasks'),
  completeTask: (id: number, body: { note?: string; removeBatch?: boolean } = {}) => request<Warning>('POST', `/tasks/${id}/done`, body),
  reopenTask: (id: number) => request<Warning>('POST', `/tasks/${id}/reopen`),
  recipes: () => request<RecipeData>('GET', '/recipes'),
  notifyStatus: () => request<NotifyStatus>('GET', '/notify/status'),
  testMail: () => request<{ to: string; warnings: number }>('POST', '/notify/test'),
  runNotify: () => request<{ sent: boolean; reason?: string; warnings?: number }>('POST', '/notify/run'),
  exportData: () => request<unknown>('GET', '/export'),
  importData: (d: unknown) => request<{ ok: boolean }>('POST', '/import', d),
};

// Formatierung
export const fmtNum = (n: number | null | undefined) =>
  n === null || n === undefined ? '–' : n.toLocaleString('de-AT', { maximumFractionDigits: 2 });

export const fmtDate = (iso: string | null | undefined) => {
  if (!iso) return '–';
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${d}.${m}.${y}`;
};

export const todayIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const addMonthsIso = (months: number, from = new Date()) => {
  const d = new Date(from);
  d.setMonth(d.getMonth() + months);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const expiryLabel = (days: number | null) => {
  if (days === null) return '';
  if (days < 0) return `seit ${-days} T abgelaufen`;
  if (days === 0) return 'läuft heute ab';
  if (days < 60) return `noch ${days} Tage`;
  if (days < 730) return `noch ${Math.round(days / 30)} Monate`;
  return `noch ${(days / 365).toLocaleString('de-AT', { maximumFractionDigits: 1 })} Jahre`;
};

export const expiryTone = (days: number | null, warnDays = 30) => {
  if (days === null) return 'muted';
  if (days < 0 || days <= 7) return 'danger';
  if (days <= warnDays) return 'warning';
  return 'ok';
};
