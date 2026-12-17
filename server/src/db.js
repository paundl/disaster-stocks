import { DatabaseSync } from 'node:sqlite';
import fs from 'node:fs';
import path from 'node:path';

export const DEFAULT_SETTINGS = {
  householdName: 'Mein Haushalt',
  adults: 2,
  children: 0,
  days: 14,
  warnDays: 30,
  notifyEmail: '',
  notifyEnabled: false,
  notifyHour: 8,
  renotifyDays: 7,
  locations: ['Keller', 'Dachboden', 'Speis', 'Küche'],
  // Link zur App in den Erinnerungs-Mails, wird in der App eingestellt (PUBLIC_URL ist nur der Startwert)
  publicUrl: process.env.PUBLIC_URL || '',
};

const MIGRATIONS = [
  `
  CREATE TABLE settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );
  CREATE TABLE articles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    catalog_key TEXT,
    name TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT 'eigene',
    unit TEXT NOT NULL DEFAULT 'Stk',
    kcal_per_unit REAL NOT NULL DEFAULT 0,
    target_override REAL,
    rotation_amount REAL,
    rotation_interval_days INTEGER,
    last_rotation_at TEXT,
    location TEXT,
    notes TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    updated_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE INDEX idx_articles_catalog ON articles(catalog_key);
  CREATE TABLE batches (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    article_id INTEGER NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
    quantity REAL NOT NULL,
    best_before TEXT,
    location TEXT,
    note TEXT NOT NULL DEFAULT '',
    added_at TEXT NOT NULL DEFAULT (date('now'))
  );
  CREATE INDEX idx_batches_article ON batches(article_id);
  CREATE TABLE history (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    article_id INTEGER REFERENCES articles(id) ON DELETE CASCADE,
    action TEXT NOT NULL,
    quantity REAL,
    note TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE notifications (
    warning_key TEXT PRIMARY KEY,
    last_sent_at TEXT NOT NULL
  );
  CREATE TABLE notify_runs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    run_date TEXT NOT NULL,
    sent INTEGER NOT NULL DEFAULT 0,
    warnings INTEGER NOT NULL DEFAULT 0,
    error TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  `,
  `
  ALTER TABLE articles ADD COLUMN maintenance_interval_days INTEGER;
  ALTER TABLE articles ADD COLUMN maintenance_text TEXT NOT NULL DEFAULT '';
  ALTER TABLE articles ADD COLUMN last_maintenance_at TEXT;
  CREATE TABLE tasks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    key TEXT NOT NULL UNIQUE,
    type TEXT NOT NULL,
    article_id INTEGER REFERENCES articles(id) ON DELETE CASCADE,
    batch_id INTEGER,
    title TEXT NOT NULL,
    text TEXT NOT NULL DEFAULT '',
    severity TEXT NOT NULL DEFAULT 'info',
    due_date TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    done_at TEXT,
    done_note TEXT NOT NULL DEFAULT ''
  );
  CREATE INDEX idx_tasks_status ON tasks(status);
  `,
  `
  CREATE TABLE users (
    id INTEGER PRIMARY KEY,
    username TEXT NOT NULL UNIQUE,
    display_name TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );
  CREATE TABLE api_tokens (
    id INTEGER PRIMARY KEY,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash TEXT NOT NULL UNIQUE,
    label TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    last_used_at TEXT
  );
  ALTER TABLE history ADD COLUMN user_id INTEGER;
  ALTER TABLE tasks ADD COLUMN done_by INTEGER;
  `,
];

export function openDb(file) {
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  const version = db.prepare('PRAGMA user_version').get().user_version;
  for (let i = version; i < MIGRATIONS.length; i++) {
    tx(db, () => {
      db.exec(MIGRATIONS[i]);
      db.exec(`PRAGMA user_version = ${i + 1}`);
    });
  }
  return db;
}

export function tx(db, fn) {
  db.exec('BEGIN');
  try {
    const result = fn();
    db.exec('COMMIT');
    return result;
  } catch (err) {
    db.exec('ROLLBACK');
    throw err;
  }
}

export function getSettings(db) {
  const rows = db.prepare('SELECT key, value FROM settings').all();
  const stored = Object.fromEntries(rows.map((r) => [r.key, JSON.parse(r.value)]));
  return { ...DEFAULT_SETTINGS, ...stored };
}

export function saveSettings(db, patch) {
  const allowed = Object.keys(DEFAULT_SETTINGS);
  const stmt = db.prepare(
    'INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
  );
  tx(db, () => {
    for (const [k, v] of Object.entries(patch)) {
      if (allowed.includes(k)) stmt.run(k, JSON.stringify(v));
    }
  });
  return getSettings(db);
}
