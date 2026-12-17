// Admin-CLI, z. B.  docker exec -it disaster-stocks node src/cli.js <befehl>
//
//   add-user <name> <passwort>      Benutzer anlegen (oder Passwort zurücksetzen)
//   set-password <name> <passwort>  Passwort zurücksetzen
//   list-users                      Benutzer auflisten
//   backup                          jetzt sichern (nach DATA_DIR/backups, behält DS_BACKUP_KEEP Kopien)
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from './db.js';
import { setUser, listUsers } from './auth.js';
import { backup } from './backup.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(process.env.DATA_DIR || path.join(here, '../data'));
const db = openDb(path.join(dataDir, 'disaster-stocks.db'));
const [cmd, ...args] = process.argv.slice(2);

try {
  if ((cmd === 'add-user' || cmd === 'set-password') && args.length === 2) {
    setUser(db, args[0], args[1], { mustExist: cmd === 'set-password' });
    console.log('OK');
  } else if (cmd === 'list-users') {
    for (const u of listUsers(db)) console.log(u.id, u.username, u.displayName);
  } else if (cmd === 'backup') {
    console.log(backup(db, path.join(dataDir, 'backups'), Math.max(0, Number(process.env.DS_BACKUP_KEEP ?? 14)) || 14));
  } else {
    console.log(
      'Befehle: add-user <name> <passwort> | set-password <name> <passwort> | list-users | backup',
    );
    process.exitCode = 2;
  }
} catch (err) {
  console.error(err.message);
  process.exitCode = 1;
}
