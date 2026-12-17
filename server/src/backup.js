// Tägliche, vollständige Sicherung der SQLite-Datei nach <DATA_DIR>/backups/disaster-stocks-YYYY-MM-DD.db
// DS_BACKUP_KEEP: so viele Tage behalten (Standard 14, 0 = aus)
import fs from 'node:fs';
import path from 'node:path';
import { today } from './stock.js';

export function backup(db, dir, keep = 14) {
  fs.mkdirSync(dir, { recursive: true });
  const target = path.join(dir, `disaster-stocks-${today()}.db`);
  if (fs.existsSync(target)) fs.rmSync(target);
  db.exec(`VACUUM INTO '${target.replace(/'/g, "''")}'`);
  const old = fs
    .readdirSync(dir)
    .filter((f) => /^disaster-stocks-\d{4}-\d{2}-\d{2}\.db$/.test(f))
    .sort()
    .reverse()
    .slice(keep);
  for (const f of old) fs.rmSync(path.join(dir, f));
  return target;
}

export function startBackups(db, dir, keep, log = console) {
  if (!(keep > 0)) return null;
  const run = () => {
    try {
      log.info?.(`[backup] ${backup(db, dir, keep)}`);
    } catch (err) {
      log.error?.('[backup] Fehler:', err.message);
    }
  };
  run();
  return setInterval(run, 24 * 60 * 60 * 1000);
}
