// Aufgaben: aus Warnungen (MHD, Rotation, Wartung) entstehen Aufgaben, die man abhaken muss.
// Offene Aufgaben werden per E-Mail so lange (standardmäßig wöchentlich) erinnert, bis sie erledigt sind.
import { getSettings, tx } from './db.js';
import { warnings, listArticles, today, httpError, validDate } from './stock.js';

const ORDER = { danger: 0, warning: 1, info: 2 };

export function syncTasks(db, settings = getSettings(db), articles = listArticles(db, settings)) {
  const desired = warnings(db, settings, articles);
  const rows = new Map(db.prepare('SELECT * FROM tasks').all().map((r) => [r.key, r]));
  const keys = new Set(desired.map((w) => w.key));
  tx(db, () => {
    const ins = db.prepare(
      'INSERT INTO tasks (key, type, article_id, batch_id, title, text, severity, due_date) VALUES (?, ?, ?, ?, ?, ?, ?, ?)',
    );
    const upd = db.prepare('UPDATE tasks SET title = ?, text = ?, severity = ?, due_date = ? WHERE id = ?');
    for (const w of desired) {
      const r = rows.get(w.key);
      if (!r) ins.run(w.key, w.type, w.articleId, w.batchId ?? null, w.title, w.text, w.severity, w.date);
      else if (r.status === 'open') upd.run(w.title, w.text, w.severity, w.date, r.id);
    }
    // Was nicht mehr zutrifft (Charge verbraucht, Rotation erledigt …), wird automatisch geschlossen
    const resolve = db.prepare("UPDATE tasks SET status = 'resolved', done_at = datetime('now'), done_note = ? WHERE id = ?");
    for (const r of rows.values()) {
      if (r.status === 'open' && !keys.has(r.key)) resolve.run('Automatisch erledigt', r.id);
    }
  });
}

const map = (r) => ({
  id: r.id,
  key: r.key,
  type: r.type,
  severity: r.severity,
  articleId: r.article_id,
  batchId: r.batch_id,
  title: r.title,
  text: r.text,
  date: r.due_date,
  status: r.status,
  createdAt: r.created_at,
  doneAt: r.done_at,
  doneNote: r.done_note,
  doneBy: r.done_by_name ?? null,
});

export function openTasks(db, settings, articles) {
  syncTasks(db, settings, articles);
  return db
    .prepare("SELECT * FROM tasks WHERE status = 'open'")
    .all()
    .map(map)
    .sort((a, b) => ORDER[a.severity] - ORDER[b.severity] || a.date.localeCompare(b.date));
}

export function doneTasks(db, limit = 30) {
  return db
    .prepare(
      "SELECT t.*, u.display_name AS done_by_name FROM tasks t LEFT JOIN users u ON u.id = t.done_by WHERE t.status != 'open' ORDER BY t.done_at DESC, t.id DESC LIMIT ?",
    )
    .all(limit)
    .map(map);
}

/**
 * Aufgabe abhaken.
 *  - Wartung: „zuletzt geprüft“ = heute → nächste Prüfung nach Intervall
 *  - Rotation: „letzte Rotation“ = heute
 *  - MHD: optional die betroffene Charge aus dem Bestand nehmen
 */
export function completeTask(db, id, { note = '', removeBatch = false, date, userId = null } = {}) {
  const t = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
  if (!t) throw httpError(404, 'Aufgabe nicht gefunden');
  if (t.status !== 'open') throw httpError(400, 'Aufgabe ist bereits erledigt');
  const when = validDate(date) ?? today();
  tx(db, () => {
    if (t.type === 'maintenance' && t.article_id) {
      db.prepare("UPDATE articles SET last_maintenance_at = ?, updated_at = datetime('now') WHERE id = ?").run(when, t.article_id);
    }
    if (t.type === 'rotation' && t.article_id) {
      db.prepare("UPDATE articles SET last_rotation_at = ?, updated_at = datetime('now') WHERE id = ?").run(when, t.article_id);
    }
    if ((t.type === 'expired' || t.type === 'expiring') && removeBatch && t.batch_id) {
      const b = db.prepare('SELECT * FROM batches WHERE id = ?').get(t.batch_id);
      if (b) {
        db.prepare('DELETE FROM batches WHERE id = ?').run(b.id);
        db.prepare('INSERT INTO history (article_id, action, quantity, note) VALUES (?, ?, ?, ?)').run(
          b.article_id,
          'remove',
          b.quantity,
          'Wegen MHD ausgebucht',
        );
      }
    }
    db.prepare("UPDATE tasks SET status = 'done', done_at = datetime('now'), done_note = ?, done_by = ? WHERE id = ?").run(String(note).slice(0, 500), userId, id);
    if (t.article_id) {
      db.prepare('INSERT INTO history (article_id, action, quantity, note) VALUES (?, ?, NULL, ?)').run(t.article_id, 'task', `Erledigt: ${t.title}`);
    }
  });
  return map(db.prepare('SELECT * FROM tasks WHERE id = ?').get(id));
}

export function reopenTask(db, id) {
  const t = db.prepare('SELECT * FROM tasks WHERE id = ?').get(id);
  if (!t) throw httpError(404, 'Aufgabe nicht gefunden');
  db.prepare("UPDATE tasks SET status = 'open', done_at = NULL, done_note = '' WHERE id = ?").run(id);
  return map(db.prepare('SELECT * FROM tasks WHERE id = ?').get(id));
}
