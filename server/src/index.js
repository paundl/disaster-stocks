import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { openDb } from './db.js';
import { createApp } from './app.js';
import { startScheduler } from './notify.js';
import { startBackups } from './backup.js';

const here = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.resolve(process.env.DATA_DIR || path.join(here, '../data'));
const publicDir = path.resolve(process.env.PUBLIC_DIR || path.join(here, '../public'));
const port = Number(process.env.PORT || 8080);

const db = openDb(path.join(dataDir, 'disaster-stocks.db'));
const app = createApp(db, { publicDir });
startScheduler(db);
startBackups(db, path.join(dataDir, 'backups'), Number(process.env.DS_BACKUP_KEEP ?? 14));

app.listen(port, '0.0.0.0', () => {
  console.log(`Disaster Stocks läuft auf http://0.0.0.0:${port} (Daten: ${dataDir}, Zeitzone: ${Intl.DateTimeFormat().resolvedOptions().timeZone})`);
  if (!process.env.APP_TOKEN) console.log('Hinweis: APP_TOKEN ist nicht gesetzt – die API ist ohne Anmeldung erreichbar.');
});
