import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from './db.js';
import { createApp } from './app.js';
import { startScheduler } from './notify.js';
import { startBackups } from './backup.js';
import { bootstrapUsers, listUsers } from './auth.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(process.env.DATA_DIR || path.join(here, '../data'));
const publicDir = path.resolve(process.env.PUBLIC_DIR || path.join(here, '../public'));
const port = Number(process.env.PORT || 8080);

const db = openDb(path.join(dataDir, 'disaster-stocks.db'));
bootstrapUsers(db, process.env.DS_BOOTSTRAP_USERS);
const app = createApp(db, { publicDir });
startScheduler(db);
startBackups(db, path.join(dataDir, 'backups'), Number(process.env.DS_BACKUP_KEEP ?? 14));

app.listen(port, '0.0.0.0', () => {
  console.log(`Disaster Stocks läuft auf http://0.0.0.0:${port} (Daten: ${dataDir}, Zeitzone: ${Intl.DateTimeFormat().resolvedOptions().timeZone})`);
  if (!listUsers(db).length)
    console.log('Hinweis: Es gibt noch keinen Benutzer. DS_BOOTSTRAP_USERS setzen oder: node src/cli.js add-user <name> <passwort>');
});
