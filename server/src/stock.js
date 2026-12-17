import { CATALOG_BY_KEY, CATEGORIES, activeCatalog, activeList, requiredAmount, effectivePersons, headcount } from './catalog.js';
import { getSettings, tx } from './db.js';
import { openTasks } from './tasks.js';

export const KCAL_PER_PERSON_DAY = 2200; // Mittelwert aus 2.000 (Frauen) und 2.500 kcal (Männer)
export const WATER_PER_PERSON_DAY = 2.5;

export function today() {
  const d = new Date();
  return fmtDate(d);
}

export function fmtDate(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function addDays(dateStr, days) {
  const d = new Date(`${dateStr.slice(0, 10)}T12:00:00`);
  d.setDate(d.getDate() + days);
  return fmtDate(d);
}

export function daysBetween(from, to) {
  const a = new Date(`${from.slice(0, 10)}T12:00:00`);
  const b = new Date(`${to.slice(0, 10)}T12:00:00`);
  return Math.round((b - a) / 86400000);
}

const round = (n) => Math.round(n * 100) / 100;

function mapArticle(row, batches, settings) {
  const now = today();
  const sorted = batches
    .filter((b) => b.article_id === row.id)
    .sort((a, b) => (a.best_before ?? '9999').localeCompare(b.best_before ?? '9999'));
  const total = round(sorted.reduce((s, b) => s + b.quantity, 0));
  const usable = round(sorted.filter((b) => !b.best_before || b.best_before >= now).reduce((s, b) => s + b.quantity, 0));
  const base = row.catalog_key ? CATALOG_BY_KEY[row.catalog_key] : null;
  // Sollmenge nur, wenn der Artikel selbst in der gewählten Liste steht (nicht bloß angerechnet wird)
  const listed = row.catalog_key ? activeCatalog(settings).find((c) => c.key === row.catalog_key) : null;
  const catalog = listed ?? base;
  const recommended = listed ? requiredAmount(listed, settings) : null;
  const target = row.target_override ?? recommended;
  const nextExpiry = sorted.find((b) => b.best_before)?.best_before ?? null;
  let rotationDue = null;
  if (row.rotation_interval_days && row.rotation_amount) {
    rotationDue = addDays(row.last_rotation_at ?? row.created_at, row.rotation_interval_days);
  }
  let maintenanceDue = null;
  if (row.maintenance_interval_days) {
    maintenanceDue = addDays(row.last_maintenance_at ?? row.created_at, row.maintenance_interval_days);
  }
  return {
    id: row.id,
    catalogKey: row.catalog_key,
    maintenanceIntervalDays: row.maintenance_interval_days,
    maintenanceText: row.maintenance_text,
    lastMaintenanceAt: row.last_maintenance_at,
    maintenanceDue,
    name: row.name,
    category: row.category,
    unit: row.unit,
    kcalPerUnit: row.kcal_per_unit,
    targetOverride: row.target_override,
    recommended,
    target,
    rotationAmount: row.rotation_amount,
    rotationIntervalDays: row.rotation_interval_days,
    lastRotationAt: row.last_rotation_at,
    rotationDue,
    location: row.location,
    notes: row.notes,
    createdAt: row.created_at,
    total,
    usable,
    nextExpiry,
    daysToExpiry: nextExpiry ? daysBetween(now, nextExpiry) : null,
    coverage: target ? Math.min(1, usable / target) : null,
    batches: sorted.map((b) => ({
      id: b.id,
      quantity: b.quantity,
      bestBefore: b.best_before,
      location: b.location,
      note: b.note,
      addedAt: b.added_at,
      daysToExpiry: b.best_before ? daysBetween(now, b.best_before) : null,
    })),
    catalogNote: catalog?.note ?? '',
    shelfMonths: catalog?.shelfMonths ?? null,
  };
}

export function listArticles(db, settings = getSettings(db)) {
  const rows = db.prepare('SELECT * FROM articles ORDER BY category, name').all();
  const batches = db.prepare('SELECT * FROM batches').all();
  return rows.map((r) => mapArticle(r, batches, settings));
}

export function getArticle(db, id) {
  const row = db.prepare('SELECT * FROM articles WHERE id = ?').get(id);
  if (!row) return null;
  const batches = db.prepare('SELECT * FROM batches WHERE article_id = ?').all(id);
  return mapArticle(row, batches, getSettings(db));
}

export function createArticle(db, input) {
  const base = input.catalogKey ? CATALOG_BY_KEY[input.catalogKey] : null;
  if (input.catalogKey && !base) throw httpError(400, 'Unbekannter Katalogartikel');
  const catalog = base ? (activeCatalog(getSettings(db)).find((c) => c.key === base.key) ?? base) : null;
  const name = (input.name ?? catalog?.name ?? '').trim();
  if (!name) throw httpError(400, 'Name fehlt');
  const res = db
    .prepare(
      `INSERT INTO articles (catalog_key, name, category, unit, kcal_per_unit, target_override,
        rotation_amount, rotation_interval_days, last_rotation_at, location, notes,
        maintenance_interval_days, maintenance_text, last_maintenance_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    )
    .run(
      catalog?.key ?? null,
      name,
      input.category ?? catalog?.category ?? 'eigene',
      input.unit ?? catalog?.unit ?? 'Stk',
      num(input.kcalPerUnit) ?? catalog?.kcal ?? 0,
      num(input.targetOverride),
      num(input.rotationAmount),
      int(input.rotationIntervalDays),
      input.lastRotationAt ?? null,
      input.location ?? null,
      input.notes ?? '',
      int(input.maintenanceIntervalDays) ?? (catalog?.maintenanceMonths ? monthsToDays(catalog.maintenanceMonths) : null),
      input.maintenanceText ?? catalog?.maintenanceText ?? '',
      validDate(input.lastMaintenanceAt) ?? today(),
    );
  const id = Number(res.lastInsertRowid);
  if (input.batch && num(input.batch.quantity)) addBatch(db, id, input.batch);
  return getArticle(db, id);
}

export function updateArticle(db, id, input) {
  const existing = db.prepare('SELECT * FROM articles WHERE id = ?').get(id);
  if (!existing) throw httpError(404, 'Artikel nicht gefunden');
  const pick = (key, col, conv = (v) => v) => (key in input ? conv(input[key]) : existing[col]);
  db.prepare(
    `UPDATE articles SET name = ?, category = ?, unit = ?, kcal_per_unit = ?, target_override = ?,
      rotation_amount = ?, rotation_interval_days = ?, last_rotation_at = ?, location = ?, notes = ?,
      maintenance_interval_days = ?, maintenance_text = ?, last_maintenance_at = ?,
      updated_at = datetime('now') WHERE id = ?`,
  ).run(
    pick('name', 'name', (v) => String(v).trim() || existing.name),
    pick('category', 'category'),
    pick('unit', 'unit'),
    pick('kcalPerUnit', 'kcal_per_unit', (v) => num(v) ?? 0),
    pick('targetOverride', 'target_override', num),
    pick('rotationAmount', 'rotation_amount', num),
    pick('rotationIntervalDays', 'rotation_interval_days', int),
    pick('lastRotationAt', 'last_rotation_at', (v) => v || null),
    pick('location', 'location', (v) => v || null),
    pick('notes', 'notes', (v) => v ?? ''),
    pick('maintenanceIntervalDays', 'maintenance_interval_days', int),
    pick('maintenanceText', 'maintenance_text', (v) => v ?? ''),
    pick('lastMaintenanceAt', 'last_maintenance_at', (v) => validDate(v)),
    id,
  );
  return getArticle(db, id);
}

export function deleteArticle(db, id) {
  db.prepare('DELETE FROM articles WHERE id = ?').run(id);
}

export function addBatch(db, articleId, input) {
  const qty = num(input.quantity);
  if (!qty || qty <= 0) throw httpError(400, 'Menge muss größer als 0 sein');
  if (!db.prepare('SELECT id FROM articles WHERE id = ?').get(articleId)) throw httpError(404, 'Artikel nicht gefunden');
  db.prepare('INSERT INTO batches (article_id, quantity, best_before, location, note, added_at) VALUES (?, ?, ?, ?, ?, ?)').run(
    articleId,
    qty,
    validDate(input.bestBefore),
    input.location || null,
    input.note ?? '',
    validDate(input.addedAt) ?? today(),
  );
  logHistory(db, articleId, 'add', qty, input.note ?? '');
  return getArticle(db, articleId);
}

export function updateBatch(db, batchId, input) {
  const b = db.prepare('SELECT * FROM batches WHERE id = ?').get(batchId);
  if (!b) throw httpError(404, 'Charge nicht gefunden');
  const qty = 'quantity' in input ? num(input.quantity) : b.quantity;
  if (!qty || qty <= 0) throw httpError(400, 'Menge muss größer als 0 sein');
  db.prepare('UPDATE batches SET quantity = ?, best_before = ?, location = ?, note = ? WHERE id = ?').run(
    qty,
    'bestBefore' in input ? validDate(input.bestBefore) : b.best_before,
    'location' in input ? input.location || null : b.location,
    'note' in input ? input.note ?? '' : b.note,
    batchId,
  );
  return getArticle(db, b.article_id);
}

export function deleteBatch(db, batchId) {
  const b = db.prepare('SELECT * FROM batches WHERE id = ?').get(batchId);
  if (!b) throw httpError(404, 'Charge nicht gefunden');
  db.prepare('DELETE FROM batches WHERE id = ?').run(batchId);
  logHistory(db, b.article_id, 'remove', b.quantity, 'Charge gelöscht');
  return getArticle(db, b.article_id);
}

/** Entnimmt Menge nach FIFO (ältestes MHD zuerst). */
function takeFifo(db, articleId, amount) {
  let rest = amount;
  const batches = db
    .prepare("SELECT * FROM batches WHERE article_id = ? ORDER BY COALESCE(best_before, '9999-12-31'), added_at, id")
    .all(articleId);
  for (const b of batches) {
    if (rest <= 0) break;
    if (b.quantity <= rest + 1e-9) {
      db.prepare('DELETE FROM batches WHERE id = ?').run(b.id);
      rest -= b.quantity;
    } else {
      db.prepare('UPDATE batches SET quantity = ? WHERE id = ?').run(round(b.quantity - rest), b.id);
      rest = 0;
    }
  }
  return round(amount - Math.max(0, rest));
}

export function consume(db, articleId, input) {
  const amount = num(input.amount);
  if (!amount || amount <= 0) throw httpError(400, 'Menge muss größer als 0 sein');
  if (!db.prepare('SELECT id FROM articles WHERE id = ?').get(articleId)) throw httpError(404, 'Artikel nicht gefunden');
  tx(db, () => {
    const taken = takeFifo(db, articleId, amount);
    logHistory(db, articleId, 'consume', taken, input.note ?? '');
  });
  return getArticle(db, articleId);
}

/**
 * Rotation: entnimmt die älteste Menge (zum Verbrauchen in der Küche) und legt
 * dieselbe (oder eine andere) Menge frisch mit neuem MHD ein.
 */
export function rotate(db, articleId, input) {
  const article = db.prepare('SELECT * FROM articles WHERE id = ?').get(articleId);
  if (!article) throw httpError(404, 'Artikel nicht gefunden');
  const amount = num(input.amount) ?? article.rotation_amount;
  if (!amount || amount <= 0) throw httpError(400, 'Menge muss größer als 0 sein');
  const newAmount = num(input.newAmount) ?? amount;
  tx(db, () => {
    const taken = takeFifo(db, articleId, amount);
    if (newAmount > 0) {
      db.prepare('INSERT INTO batches (article_id, quantity, best_before, location, note, added_at) VALUES (?, ?, ?, ?, ?, ?)').run(
        articleId,
        newAmount,
        validDate(input.bestBefore),
        input.location || article.location || null,
        'Rotation',
        today(),
      );
    }
    db.prepare("UPDATE articles SET last_rotation_at = ?, updated_at = datetime('now') WHERE id = ?").run(today(), articleId);
    logHistory(db, articleId, 'rotate', newAmount, `${taken} ${article.unit} entnommen, ${newAmount} ${article.unit} frisch eingelagert`);
  });
  return getArticle(db, articleId);
}

export function history(db, limit = 100) {
  return db
    .prepare(
      `SELECT h.id, h.article_id AS articleId, a.name, a.unit, h.action, h.quantity, h.note, h.created_at AS createdAt
       FROM history h LEFT JOIN articles a ON a.id = h.article_id ORDER BY h.id DESC LIMIT ?`,
    )
    .all(limit);
}

function logHistory(db, articleId, action, quantity, note) {
  db.prepare('INSERT INTO history (article_id, action, quantity, note) VALUES (?, ?, ?, ?)').run(articleId, action, quantity, note);
}

/** Vergleich Empfehlung ↔ Bestand und Kennzahlen für das Dashboard. */
export function overview(db) {
  const settings = getSettings(db);
  const articles = listArticles(db, settings);
  const byCatalog = new Map();
  for (const a of articles) {
    if (!a.catalogKey) continue;
    byCatalog.set(a.catalogKey, (byCatalog.get(a.catalogKey) ?? 0) + a.usable);
  }

  const items = activeCatalog(settings).map((c) => {
    const keys = [c.key, ...(c.covers ?? [])];
    const required = requiredAmount(c, settings);
    const have = round(keys.reduce((s, key) => s + (byCatalog.get(key) ?? 0), 0));
    const tracked = articles.some((a) => keys.includes(a.catalogKey));
    return {
      key: c.key,
      name: c.name,
      category: c.category,
      unit: c.unit,
      required,
      have,
      tracked,
      missing: required === null ? null : round(Math.max(0, required - have)),
      coverage: required ? Math.min(1, have / required) : required === 0 ? 1 : tracked && have > 0 ? 1 : 0,
      essential: c.essential,
      note: c.note,
      source: c.source,
      scope: c.scope,
      perPerson14: c.amount,
      shelfMonths: c.shelfMonths,
    };
  });

  const categories = CATEGORIES.filter((cat) => cat.id !== 'eigene').map((cat) => {
    const list = items.filter((i) => i.category === cat.id && i.required !== null && i.required > 0);
    const coverage = list.length ? list.reduce((s, i) => s + i.coverage, 0) / list.length : 1;
    return { ...cat, coverage, items: items.filter((i) => i.category === cat.id) };
  });

  const persons = effectivePersons(settings);
  const waterHave = round((byCatalog.get('wasser') ?? 0) + (byCatalog.get('saft') ?? 0));
  const waterDays = persons ? waterHave / (WATER_PER_PERSON_DAY * persons) : 0;
  const kcal = articles.reduce((s, a) => s + a.usable * (a.kcalPerUnit || 0), 0);
  const foodDays = persons ? kcal / (KCAL_PER_PERSON_DAY * persons) : 0;

  const scored = items.filter((i) => i.required !== null && i.required > 0);
  const readiness = scored.length ? scored.reduce((s, i) => s + i.coverage, 0) / scored.length : 0;

  return {
    settings,
    list: activeList(settings),
    persons: { adults: settings.adults, children: settings.children, effective: persons, headcount: headcount(settings) },
    targetDays: settings.days,
    readiness,
    waterLiters: waterHave,
    waterDays: Math.floor(waterDays * 10) / 10,
    kcal: Math.round(kcal),
    foodDays: Math.floor(foodDays * 10) / 10,
    autarkDays: Math.floor(Math.min(waterDays, foodDays) * 10) / 10,
    categories,
    warnings: openTasks(db, settings, articles),
    articleCount: articles.length,
  };
}

export function shoppingList(db) {
  const o = overview(db);
  return o.categories
    .map((c) => ({
      id: c.id,
      name: c.name,
      icon: c.icon,
      items: c.items.filter((i) => (i.required !== null && i.missing > 0) || (i.required === null && !i.tracked)),
    }))
    .filter((c) => c.items.length);
}

export function warnings(db, settings = getSettings(db), articles = listArticles(db, settings)) {
  const now = today();
  const warnDays = Number(settings.warnDays) || 30;
  const out = [];
  for (const a of articles) {
    for (const b of a.batches) {
      if (!b.bestBefore) continue;
      const d = b.daysToExpiry;
      if (d < 0) {
        out.push({
          key: `expired:${b.id}:${b.bestBefore}`,
          type: 'expired',
          severity: 'danger',
          articleId: a.id,
          batchId: b.id,
          title: `${a.name} ist abgelaufen`,
          text: `${fmtQty(b.quantity)} ${a.unit} – MHD ${fmtDe(b.bestBefore)} (vor ${-d} Tagen)${b.location ? ` · ${b.location}` : ''}`,
          date: b.bestBefore,
        });
      } else if (d <= warnDays) {
        out.push({
          key: `expiring:${b.id}:${b.bestBefore}`,
          type: 'expiring',
          severity: d <= 7 ? 'danger' : 'warning',
          articleId: a.id,
          batchId: b.id,
          title: `${a.name} läuft bald ab`,
          text: `${fmtQty(b.quantity)} ${a.unit} – MHD ${fmtDe(b.bestBefore)} (in ${d} Tagen)${b.location ? ` · ${b.location}` : ''}. Jetzt verbrauchen und frisch nachkaufen.`,
          date: b.bestBefore,
        });
      }
    }
    if (a.rotationDue) {
      const d = daysBetween(now, a.rotationDue);
      if (d <= warnDays) {
        out.push({
          key: `rotation:${a.id}:${a.rotationDue}`,
          type: 'rotation',
          severity: d < 0 ? 'warning' : 'info',
          articleId: a.id,
          title: `${a.name}: Rotation ${d < 0 ? 'überfällig' : 'fällig'}`,
          text: `${fmtQty(a.rotationAmount)} ${a.unit} austauschen (alle ${fmtInterval(a.rotationIntervalDays)}) – fällig ${d < 0 ? `seit ${-d} Tagen` : d === 0 ? 'heute' : `in ${d} Tagen`}. Alte Ware in der Küche verbrauchen, frische einlagern.`,
          date: a.rotationDue,
        });
      }
    }
    if (a.maintenanceDue) {
      const d = daysBetween(now, a.maintenanceDue);
      if (d <= 7) {
        out.push({
          key: `maintenance:${a.id}:${a.maintenanceDue}`,
          type: 'maintenance',
          severity: d < 0 ? 'warning' : 'info',
          articleId: a.id,
          title: `${a.name} überprüfen`,
          text: `${a.maintenanceText || 'Funktion und Zustand prüfen.'} – ${d < 0 ? `überfällig seit ${-d} Tagen` : 'diese Woche fällig'} (alle ${fmtInterval(a.maintenanceIntervalDays)}).`,
          date: a.maintenanceDue,
        });
      }
    }
  }
  const order = { danger: 0, warning: 1, info: 2 };
  return out.sort((x, y) => order[x.severity] - order[y.severity] || x.date.localeCompare(y.date));
}

export function fmtQty(n) {
  return Number(n).toLocaleString('de-AT', { maximumFractionDigits: 2 });
}

export function fmtDe(iso) {
  const [y, m, d] = iso.slice(0, 10).split('-');
  return `${d}.${m}.${y}`;
}

export function monthsToDays(m) {
  return m % 12 === 0 ? (m / 12) * 365 : Math.round(m * 30.4);
}

function fmtInterval(days) {
  if (days % 365 === 0) return days === 365 ? 'Jahr' : `${days / 365} Jahre`;
  if (days % 30 === 0) return days === 30 ? 'Monat' : `${days / 30} Monate`;
  const m = Math.round(days / 30.4);
  if (Math.abs(days - m * 30.4) < 1) return m === 1 ? 'Monat' : `${m} Monate`;
  return `${days} Tage`;
}

export function exportData(db) {
  return {
    format: 'disaster-stocks',
    version: 1,
    exportedAt: new Date().toISOString(),
    settings: getSettings(db),
    articles: db.prepare('SELECT * FROM articles').all(),
    batches: db.prepare('SELECT * FROM batches').all(),
    history: db.prepare('SELECT * FROM history').all(),
    tasks: db.prepare('SELECT * FROM tasks').all(),
  };
}

export function importData(db, data) {
  if (data?.format !== 'disaster-stocks') throw httpError(400, 'Keine gültige Disaster-Stocks-Sicherung');
  tx(db, () => {
    db.exec('DELETE FROM tasks; DELETE FROM batches; DELETE FROM history; DELETE FROM articles; DELETE FROM settings; DELETE FROM notifications;');
    const ins = (table, rows) => {
      for (const r of rows ?? []) {
        const cols = Object.keys(r);
        db.prepare(`INSERT INTO ${table} (${cols.join(',')}) VALUES (${cols.map(() => '?').join(',')})`).run(...cols.map((c) => r[c]));
      }
    };
    ins('articles', data.articles);
    ins('batches', data.batches);
    ins('history', data.history);
    ins('tasks', data.tasks);
    const stmt = db.prepare('INSERT INTO settings (key, value) VALUES (?, ?)');
    for (const [k, v] of Object.entries(data.settings ?? {})) stmt.run(k, JSON.stringify(v));
  });
}

export function httpError(status, message) {
  const e = new Error(message);
  e.status = status;
  return e;
}

function num(v) {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(String(v).replace(',', '.'));
  return Number.isFinite(n) ? n : null;
}

function int(v) {
  const n = num(v);
  return n === null ? null : Math.round(n);
}

export function validDate(v) {
  if (!v) return null;
  const s = String(v).slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s)) throw httpError(400, `Ungültiges Datum: ${v}`);
  return s;
}
