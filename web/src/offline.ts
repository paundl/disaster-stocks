/**
 * Offline-Betrieb: Die App merkt sich den letzten Stand vom Server und zeigt ihn an,
 * wenn der Server nicht erreichbar ist (z. B. ohne VPN). Änderungen werden lokal sofort
 * angewendet, in einer Warteschlange gespeichert und hochgeladen, sobald der Server
 * wieder erreichbar ist.
 */
import type { Article, Batch, Catalog, Overview, Settings, Warning } from './api';

const LS_CACHE = 'ds.cache:';
const LS_QUEUE = 'ds.queue';
const LS_SYNC = 'ds.lastSync';
const LS_TEMP = 'ds.tempId';

export interface QueuedChange {
  id: string;
  method: string;
  path: string;
  body?: unknown;
  label: string;
  at: string;
  /** vorläufige ID eines offline angelegten Artikels */
  tempId?: number;
}

type Listener = () => void;
const listeners = new Set<Listener>();
export function subscribe(fn: Listener) {
  listeners.add(fn);
  return () => void listeners.delete(fn);
}
const emit = () => listeners.forEach((fn) => fn());

let offline = false;
export const isOffline = () => offline;
export function setOffline(v: boolean) {
  if (offline !== v) {
    offline = v;
    emit();
  }
}

// ---------- Cache der letzten Server-Antworten ----------

export function readCache<T>(path: string): T | null {
  const raw = localStorage.getItem(LS_CACHE + path);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}
export function writeCache(path: string, data: unknown) {
  try {
    localStorage.setItem(LS_CACHE + path, JSON.stringify(data));
  } catch {
    // Speicher voll: Cache ist nur eine Hilfe
  }
}
export function clearCache() {
  for (const k of Object.keys(localStorage)) if (k.startsWith(LS_CACHE)) localStorage.removeItem(k);
  localStorage.removeItem(LS_QUEUE);
  localStorage.removeItem(LS_SYNC);
  emit();
}
export function markSynced() {
  localStorage.setItem(LS_SYNC, new Date().toISOString());
  emit();
}
export const lastSync = () => localStorage.getItem(LS_SYNC);

// ---------- Warteschlange ----------

export function getQueue(): QueuedChange[] {
  try {
    return JSON.parse(localStorage.getItem(LS_QUEUE) ?? '[]') as QueuedChange[];
  } catch {
    return [];
  }
}
function saveQueue(q: QueuedChange[]) {
  localStorage.setItem(LS_QUEUE, JSON.stringify(q));
  emit();
}
export function enqueue(method: string, path: string, body: unknown, label: string, temp?: number) {
  const q = getQueue();
  q.push({ id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`, method, path, body, label, at: new Date().toISOString(), tempId: temp });
  saveQueue(q);
}
export function dropFirst() {
  saveQueue(getQueue().slice(1));
}

/** Vorläufige (negative) IDs für offline angelegte Artikel und Chargen. */
function tempId() {
  const n = Number(localStorage.getItem(LS_TEMP) ?? '0') - 1;
  localStorage.setItem(LS_TEMP, String(n));
  return n;
}
/** Nach dem Hochladen: vorläufige ID in den restlichen Einträgen durch die echte ersetzen. */
export function replaceTempId(temp: number, real: number) {
  const re = new RegExp(`/${temp}(?=/|$)`);
  saveQueue(getQueue().map((c) => ({ ...c, path: c.path.replace(re, `/${real}`) })));
}

// ---------- Änderungen lokal anwenden ----------

const today = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const daysBetween = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00`) - Date.parse(`${a}T12:00:00`)) / 86400000);
const addDays = (iso: string, days: number) => {
  const d = new Date(`${iso.slice(0, 10)}T12:00:00`);
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
};
const round = (n: number) => Math.round(n * 100) / 100;
const num = (v: unknown) => {
  const n = Number(String(v ?? '').replace(',', '.'));
  return Number.isFinite(n) ? n : null;
};

/** Abgeleitete Werte wie am Server neu berechnen (Summe, MHD, Abdeckung, Fälligkeiten). */
function recompute(a: Article): Article {
  const now = today();
  const batches = [...a.batches]
    .filter((b) => b.quantity > 0)
    .sort((x, y) => (x.bestBefore ?? '9999').localeCompare(y.bestBefore ?? '9999'))
    .map((b) => ({ ...b, daysToExpiry: b.bestBefore ? daysBetween(now, b.bestBefore) : null }));
  const total = round(batches.reduce((s, b) => s + b.quantity, 0));
  const usable = round(batches.filter((b) => !b.bestBefore || b.bestBefore >= now).reduce((s, b) => s + b.quantity, 0));
  const nextExpiry = batches.find((b) => b.bestBefore)?.bestBefore ?? null;
  const target = a.targetOverride ?? a.recommended;
  return {
    ...a,
    batches,
    total,
    usable,
    nextExpiry,
    daysToExpiry: nextExpiry ? daysBetween(now, nextExpiry) : null,
    target,
    coverage: target ? Math.min(1, usable / target) : null,
    rotationDue:
      a.rotationIntervalDays && a.rotationAmount ? addDays(a.lastRotationAt ?? a.createdAt, a.rotationIntervalDays) : null,
    maintenanceDue: a.maintenanceIntervalDays ? addDays(a.lastMaintenanceAt ?? a.createdAt, a.maintenanceIntervalDays) : null,
  };
}

function takeFifo(a: Article, amount: number) {
  let rest = amount;
  const batches = [...a.batches].sort((x, y) => (x.bestBefore ?? '9999').localeCompare(y.bestBefore ?? '9999'));
  for (const b of batches) {
    if (rest <= 0) break;
    const take = Math.min(b.quantity, rest);
    b.quantity = round(b.quantity - take);
    rest = round(rest - take);
  }
  return { ...a, batches };
}

function newBatch(input: Record<string, unknown>, fallbackLocation: string | null): Batch {
  return {
    id: tempId(),
    quantity: num(input.quantity) ?? 0,
    bestBefore: (input.bestBefore as string) || null,
    location: (input.location as string) || fallbackLocation,
    note: String(input.note ?? ''),
    addedAt: today(),
    daysToExpiry: null,
  };
}

function articles(): Article[] {
  return readCache<Article[]>('/articles') ?? [];
}
function saveArticles(list: Article[]) {
  writeCache('/articles', list);
  // Übersicht: Warnungen von gelöschten Artikeln ausblenden
  const o = readCache<Overview>('/overview');
  if (o) {
    const ids = new Set(list.map((a) => a.id));
    writeCache('/overview', { ...o, articleCount: list.length, warnings: o.warnings.filter((w) => ids.has(w.articleId)) });
  }
}
function updateOne(id: number, fn: (a: Article) => Article): Article | null {
  let result: Article | null = null;
  saveArticles(
    articles().map((a) => {
      if (a.id !== id) return a;
      result = recompute(fn(structuredClone(a)));
      return result;
    }),
  );
  return result;
}
function articleOfBatch(batchId: number) {
  return articles().find((a) => a.batches.some((b) => b.id === batchId)) ?? null;
}
function removeTask(taskId: number) {
  const t = readCache<{ open: Warning[]; done: Warning[] }>('/tasks');
  const o = readCache<Overview>('/overview');
  const task = t?.open.find((w) => w.id === taskId) ?? o?.warnings.find((w) => w.id === taskId) ?? null;
  if (t) writeCache('/tasks', { open: t.open.filter((w) => w.id !== taskId), done: task ? [{ ...task, status: 'done', doneAt: new Date().toISOString() }, ...t.done] : t.done });
  if (o) writeCache('/overview', { ...o, warnings: o.warnings.filter((w) => w.id !== taskId) });
  return task;
}

/**
 * Wendet eine Änderung auf den lokalen Stand an und gibt zurück, was der Server
 * geantwortet hätte. `undefined` = diese Änderung geht nur mit Server.
 */
export function applyLocally(method: string, path: string, body: Record<string, unknown> = {}): { result: unknown; label: string } | undefined {
  let m: RegExpMatchArray | null;
  const id = (s: string) => Number(s);

  if (method === 'POST' && path === '/articles') {
    const catalog = readCache<Catalog>('/catalog');
    const entry = body.catalogKey ? catalog?.catalog.find((c) => c.key === body.catalogKey) : undefined;
    const location = (body.location as string) || null;
    const a: Article = recompute({
      id: tempId(),
      catalogKey: (body.catalogKey as string) ?? null,
      maintenanceIntervalDays: null,
      maintenanceText: '',
      lastMaintenanceAt: null,
      maintenanceDue: null,
      name: String(body.name ?? entry?.name ?? 'Neuer Artikel'),
      category: String(body.category ?? entry?.category ?? 'eigene'),
      unit: String(body.unit ?? entry?.unit ?? 'Stk'),
      kcalPerUnit: num(body.kcalPerUnit) ?? entry?.kcal ?? 0,
      targetOverride: null,
      recommended: null,
      target: null,
      rotationAmount: null,
      rotationIntervalDays: null,
      lastRotationAt: null,
      rotationDue: null,
      location,
      notes: '',
      createdAt: today(),
      total: 0,
      usable: 0,
      nextExpiry: null,
      daysToExpiry: null,
      coverage: null,
      batches: body.batch ? [newBatch(body.batch as Record<string, unknown>, location)] : [],
      catalogNote: entry?.note ?? '',
      shelfMonths: entry?.shelfMonths ?? null,
    });
    saveArticles([...articles(), a]);
    return { result: a, label: `${a.name} angelegt` };
  }
  if (method === 'PUT' && (m = path.match(/^\/articles\/(-?\d+)$/))) {
    const r = updateOne(id(m[1]), (a) => {
      const map: Record<string, keyof Article> = {
        name: 'name', category: 'category', unit: 'unit', location: 'location', notes: 'notes',
        kcalPerUnit: 'kcalPerUnit', targetOverride: 'targetOverride', rotationAmount: 'rotationAmount',
        rotationIntervalDays: 'rotationIntervalDays', lastRotationAt: 'lastRotationAt',
        maintenanceIntervalDays: 'maintenanceIntervalDays', maintenanceText: 'maintenanceText', lastMaintenanceAt: 'lastMaintenanceAt',
      };
      for (const [k, v] of Object.entries(body)) if (map[k]) (a as unknown as Record<string, unknown>)[map[k]] = v === '' ? null : v;
      return a;
    });
    return r ? { result: r, label: `${r.name} geändert` } : undefined;
  }
  if (method === 'DELETE' && (m = path.match(/^\/articles\/(-?\d+)$/))) {
    const a = articles().find((x) => x.id === id(m![1]));
    saveArticles(articles().filter((x) => x.id !== id(m![1])));
    return { result: null, label: `${a?.name ?? 'Artikel'} gelöscht` };
  }
  if (method === 'POST' && (m = path.match(/^\/articles\/(-?\d+)\/batches$/))) {
    const r = updateOne(id(m[1]), (a) => ({ ...a, batches: [...a.batches, newBatch(body, a.location)] }));
    return r ? { result: r, label: `${r.name}: ${body.quantity} ${r.unit} eingelagert` } : undefined;
  }
  if (method === 'POST' && (m = path.match(/^\/articles\/(-?\d+)\/consume$/))) {
    const amount = num(body.amount) ?? 0;
    const r = updateOne(id(m[1]), (a) => takeFifo(a, amount));
    return r ? { result: r, label: `${r.name}: ${amount} ${r.unit} entnommen` } : undefined;
  }
  if (method === 'POST' && (m = path.match(/^\/articles\/(-?\d+)\/rotate$/))) {
    const r = updateOne(id(m[1]), (a) => {
      const amount = num(body.amount) ?? a.rotationAmount ?? 0;
      const fresh = num(body.newAmount) ?? amount;
      const taken = takeFifo(a, amount);
      if (fresh > 0) taken.batches.push(newBatch({ quantity: fresh, bestBefore: body.bestBefore, note: 'Rotation' }, a.location));
      return { ...taken, lastRotationAt: today() };
    });
    return r ? { result: r, label: `${r.name} rotiert` } : undefined;
  }
  if ((m = path.match(/^\/batches\/(-?\d+)$/)) && (method === 'PUT' || method === 'DELETE')) {
    const bid = id(m[1]);
    const owner = articleOfBatch(bid);
    if (!owner) return undefined;
    const r = updateOne(owner.id, (a) => ({
      ...a,
      batches:
        method === 'DELETE'
          ? a.batches.filter((b) => b.id !== bid)
          : a.batches.map((b) =>
              b.id === bid
                ? {
                    ...b,
                    quantity: 'quantity' in body ? num(body.quantity) ?? b.quantity : b.quantity,
                    bestBefore: 'bestBefore' in body ? (body.bestBefore as string) || null : b.bestBefore,
                    location: 'location' in body ? (body.location as string) || null : b.location,
                    note: 'note' in body ? String(body.note) : b.note,
                  }
                : b,
            ),
    }));
    return r ? { result: r, label: `${r.name}: Charge ${method === 'DELETE' ? 'entfernt' : 'geändert'}` } : undefined;
  }
  if (method === 'POST' && (m = path.match(/^\/tasks\/(\d+)\/done$/))) {
    const task = removeTask(id(m[1]));
    if (task) {
      const date = today();
      updateOne(task.articleId, (a) => {
        if (task.type === 'maintenance') a.lastMaintenanceAt = date;
        if (task.type === 'rotation') a.lastRotationAt = date;
        if (body.removeBatch && task.batchId) a.batches = a.batches.filter((b) => b.id !== task.batchId);
        return a;
      });
    }
    return { result: task, label: `Erledigt: ${task?.title ?? 'Aufgabe'}` };
  }
  if (method === 'PUT' && path === '/settings') {
    const s = { ...(readCache<Settings>('/settings') ?? readCache<Overview>('/overview')?.settings ?? {}), ...body } as Settings;
    writeCache('/settings', s);
    const o = readCache<Overview>('/overview');
    if (o) writeCache('/overview', { ...o, settings: s, targetDays: s.days ?? o.targetDays });
    return { result: s, label: 'Einstellungen geändert' };
  }
  return undefined;
}
