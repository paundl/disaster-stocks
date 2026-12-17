import { test } from 'node:test';
import assert from 'node:assert/strict';
import { openDb } from '../src/db.js';
import { createApp } from '../src/app.js';
import { setTransport, runNotifications } from '../src/notify.js';
import { addDays, today } from '../src/stock.js';
import { bootstrapUsers } from '../src/auth.js';

async function setup({ anonymous = false } = {}) {
  const db = openDb(':memory:');
  bootstrapUsers(db, 'paul:geheim123;christina:auch-geheim', {});
  const app = createApp(db);
  const server = await new Promise((r) => { const s = app.listen(0, () => r(s)); });
  const base = `http://127.0.0.1:${server.address().port}/api`;
  let token = '';
  const call = async (method, url, body, headers = {}) => {
    const res = await fetch(base + url, {
      method,
      headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}), ...headers },
      body: body ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    return { status: res.status, body: text ? JSON.parse(text) : null };
  };
  if (!anonymous) token = (await call('POST', '/auth/login', { username: 'paul', password: 'geheim123', device: 'Test' })).body.token;
  return { db, call, close: () => server.close() };
}

test('Empfehlung skaliert mit Personen und Tagen', async () => {
  const { call, close } = await setup();
  await call('PUT', '/settings', { adults: 2, children: 0, days: 14, list: 'zsv' });
  let o = (await call('GET', '/overview')).body;
  const mehl = o.categories.flatMap((c) => c.items).find((i) => i.key === 'mehl');
  assert.equal(mehl.required, 2);
  const wasser = o.categories.flatMap((c) => c.items).find((i) => i.key === 'wasser');
  assert.equal(wasser.required, 70);
  await call('PUT', '/settings', { days: 7 });
  o = (await call('GET', '/overview')).body;
  assert.equal(o.categories.flatMap((c) => c.items).find((i) => i.key === 'wasser').required, 35);
  close();
});

test('Bestand, MHD-Warnungen, FIFO-Verbrauch und Rotation', async () => {
  const { call, close } = await setup();
  const a = (await call('POST', '/articles', {
    catalogKey: 'mehl', rotationAmount: 5, rotationIntervalDays: 365, lastRotationAt: addDays(today(), -400),
    batch: { quantity: 10, bestBefore: addDays(today(), 200), location: 'Keller' },
  })).body;
  assert.equal(a.name, 'Mehl / Grieß');
  await call('POST', `/articles/${a.id}/batches`, { quantity: 5, bestBefore: addDays(today(), 10) });
  let w = (await call('GET', '/warnings')).body;
  assert.ok(w.some((x) => x.type === 'expiring'));
  assert.ok(w.some((x) => x.type === 'rotation'));

  let art = (await call('POST', `/articles/${a.id}/consume`, { amount: 6 })).body;
  assert.equal(art.total, 9);
  assert.equal(art.batches.length, 1); // die bald ablaufende Charge wurde zuerst verbraucht

  art = (await call('POST', `/articles/${a.id}/rotate`, { amount: 5, bestBefore: addDays(today(), 365) })).body;
  assert.equal(art.total, 9);
  assert.equal(art.lastRotationAt, today());
  w = (await call('GET', '/warnings')).body;
  assert.ok(!w.some((x) => x.type === 'rotation'));

  const o = (await call('GET', '/overview')).body;
  assert.ok(o.foodDays > 0);
  close();
});

test('Abgelaufene Ware zählt nicht und Einkaufsliste zeigt Fehlendes', async () => {
  const { call, close } = await setup();
  await call('PUT', '/settings', { list: 'zsv' });
  await call('POST', '/articles', { catalogKey: 'reis', batch: { quantity: 3, bestBefore: addDays(today(), -1) } });
  const w = (await call('GET', '/warnings')).body;
  assert.equal(w[0].type, 'expired');
  const list = (await call('GET', '/shopping-list')).body;
  const reis = list.flatMap((c) => c.items).find((i) => i.key === 'reis');
  assert.equal(reis.missing, 1);
  close();
});

test('Anmeldung wie bei Stakeholy: Login, Token pro Gerät, Logout, Passwort ändern', async () => {
  const { db, call, close } = await setup({ anonymous: true });
  assert.equal((await call('GET', '/health')).status, 200);
  assert.equal((await call('GET', '/overview')).status, 401);
  assert.equal((await call('POST', '/auth/login', { username: 'paul', password: 'falsch' })).status, 401);
  const login = (await call('POST', '/auth/login', { username: 'Paul', password: 'geheim123', device: 'Pixel' })).body;
  assert.match(login.token, /^sk_/);
  assert.equal(login.user.username, 'paul');
  const auth = { Authorization: `Bearer ${login.token}` };
  assert.equal((await call('GET', '/overview', null, auth)).status, 200);
  assert.equal((await call('GET', '/me', null, auth)).body.username, 'paul');
  assert.equal((await call('GET', '/users', null, auth)).body.length, 2);
  // Token wird nur gehasht gespeichert
  assert.ok(!db.prepare('SELECT token_hash FROM api_tokens').all().some((r) => r.token_hash === login.token));
  assert.equal((await call('POST', '/me/password', { oldPassword: 'x', newPassword: 'neu12345' }, auth)).status, 400);
  assert.equal((await call('POST', '/me/password', { oldPassword: 'geheim123', newPassword: 'neu12345' }, auth)).status, 204);
  assert.equal((await call('POST', '/auth/login', { username: 'paul', password: 'neu12345' })).status, 200);
  assert.equal((await call('POST', '/auth/logout', null, auth)).status, 204);
  assert.equal((await call('GET', '/overview', null, auth)).status, 401);
  // Bootstrap ändert bestehende Benutzer nicht
  bootstrapUsers(db, 'paul:anderes', {});
  assert.equal((await call('POST', '/auth/login', { username: 'paul', password: 'neu12345' })).status, 200);
  close();
});

test('E-Mail-Benachrichtigung nur bei neuen Warnungen', async () => {
  const { db, call, close } = await setup();
  const sent = [];
  setTransport({ sendMail: async (m) => sent.push(m) });
  await call('PUT', '/settings', { notifyEmail: 'test@example.org', notifyEnabled: true });
  await call('POST', '/articles', { catalogKey: 'zucker', batch: { quantity: 1, bestBefore: addDays(today(), 3) } });
  let r = await runNotifications(db, { force: true });
  assert.equal(r.sent, true);
  assert.match(sent[0].subject, /Zucker/);
  r = await runNotifications(db, { force: true });
  assert.equal(r.sent, false);
  r = await runNotifications(db);
  assert.equal(r.reason, 'already-ran-today');
  close();
});

test('Export und Import', async () => {
  const { call, close } = await setup();
  await call('POST', '/articles', { name: 'Kerzen extra', unit: 'Stk', batch: { quantity: 12 } });
  const backup = (await call('GET', '/export')).body;
  await call('POST', '/articles', { name: 'Wegwerf', batch: { quantity: 1 } });
  await call('POST', '/import', backup);
  const arts = (await call('GET', '/articles')).body;
  assert.equal(arts.length, 1);
  assert.equal(arts[0].total, 12);
  close();
});

test('Wartungsaufgabe: erscheint, wird wöchentlich erinnert und verschwindet nach dem Abhaken', async () => {
  const { db, call, close } = await setup();
  const sent = [];
  setTransport({ sendMail: async (m) => sent.push(m) });
  await call('PUT', '/settings', { notifyEmail: 'test@example.org', notifyEnabled: true, renotifyDays: 7 });
  const radio = (await call('POST', '/articles', { catalogKey: 'radio', lastMaintenanceAt: addDays(today(), -370), batch: { quantity: 1 } })).body;
  assert.equal(radio.maintenanceIntervalDays, 365);
  let t = (await call('GET', '/tasks')).body;
  const task = t.open.find((x) => x.type === 'maintenance');
  assert.ok(task, 'Wartungsaufgabe fehlt');
  assert.match(task.title, /Kurbel/);

  assert.equal((await runNotifications(db, { force: true })).sent, true);
  assert.equal((await runNotifications(db, { force: true })).sent, false);
  // eine Woche später ohne Abhaken → erneute Erinnerung
  db.prepare("UPDATE notifications SET last_sent_at = ?").run(addDays(today(), -7));
  assert.equal((await runNotifications(db, { force: true })).sent, true);

  await call('POST', `/tasks/${task.id}/done`, {});
  t = (await call('GET', '/tasks')).body;
  assert.ok(!t.open.some((x) => x.type === 'maintenance'));
  assert.equal(t.done[0].id, task.id);
  assert.equal(t.done[0].doneBy, 'paul');
  const a = (await call('GET', `/articles/${radio.id}`)).body;
  assert.equal(a.lastMaintenanceAt, today());
  close();
});

test('MHD-Aufgabe: Abhaken mit Ausbuchen, automatische Erledigung beim Verbrauch', async () => {
  const { call, close } = await setup();
  const w = (await call('POST', '/articles', { catalogKey: 'wasser', batch: { quantity: 12, bestBefore: addDays(today(), 10) } })).body;
  await call('POST', `/articles/${w.id}/batches`, { quantity: 6, bestBefore: addDays(today(), 400) });
  let open = (await call('GET', '/tasks')).body.open;
  const task = open.find((x) => x.type === 'expiring');
  await call('POST', `/tasks/${task.id}/done`, { removeBatch: true });
  const a = (await call('GET', `/articles/${w.id}`)).body;
  assert.equal(a.total, 6);

  const r = (await call('POST', '/articles', { catalogKey: 'reis', batch: { quantity: 1, bestBefore: addDays(today(), 5) } })).body;
  open = (await call('GET', '/tasks')).body.open;
  assert.ok(open.some((x) => x.articleId === r.id));
  await call('POST', `/articles/${r.id}/consume`, { amount: 1 });
  const t = (await call('GET', '/tasks')).body;
  assert.ok(!t.open.some((x) => x.articleId === r.id));
  assert.equal(t.done.find((x) => x.articleId === r.id).status, 'resolved');
  close();
});

test('Rezepte zeigen, was mit dem Vorrat kochbar ist', async () => {
  const { call, close } = await setup();
  let res = (await call('GET', '/recipes')).body;
  assert.ok(res.recipes.length >= 10);
  assert.equal(res.recipes.find((x) => x.id === 'bohnensalat').cookable, false);
  for (const k of ['huelsenfruechte', 'zwiebelgranulat', 'essig', 'speiseoel']) await call('POST', '/articles', { catalogKey: k, batch: { quantity: 1 } });
  res = (await call('GET', '/recipes')).body;
  assert.equal(res.recipes.find((x) => x.id === 'bohnensalat').cookable, true);
  close();
});

test('Tägliche Sicherung legt eine Kopie an und behält nur N Stück', async () => {
  const fs = await import('node:fs');
  const os = await import('node:os');
  const path = await import('node:path');
  const { backup } = await import('../src/backup.js');
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-backup-'));
  const db = openDb(path.join(dir, 'disaster-stocks.db'));
  const bdir = path.join(dir, 'backups');
  fs.mkdirSync(bdir);
  for (const d of ['2020-01-01', '2020-01-02', '2020-01-03']) fs.writeFileSync(path.join(bdir, `disaster-stocks-${d}.db`), '');
  const file = backup(db, bdir, 2);
  assert.ok(fs.statSync(file).size > 0);
  assert.equal(fs.readdirSync(bdir).length, 2);
  fs.rmSync(dir, { recursive: true });
});

test('Lebensmittel im Katalog halten mindestens 6 Monate', async () => {
  const { CATALOG } = await import('../src/catalog.js');
  const food = ['wasser', 'getreide', 'milch', 'fleisch', 'gemuese', 'fette', 'sonstiges'];
  for (const c of CATALOG.filter((x) => food.includes(x.category) && x.amount !== null)) {
    assert.ok((c.shelfMonths ?? 0) >= 6, `${c.name} hält nur ${c.shelfMonths} Monate`);
  }
});

test('Kompaktliste ist Standard, Sammeleinträge rechnen verwandte Artikel an, ZSV-Liste wählbar', async () => {
  const { call, close } = await setup();
  let cat = (await call('GET', '/catalog')).body;
  assert.equal(cat.list.id, 'kompakt');
  assert.equal(cat.lists.length, 2);
  assert.ok(cat.catalog.length < 30);
  // Nudeln zählen auf „Reis und Nudeln“ (2 Erwachsene × 1,5 kg = 3 kg)
  await call('POST', '/articles', { catalogKey: 'teigwaren', batch: { quantity: 1 } });
  const reis = (await call('POST', '/articles', { catalogKey: 'reis', batch: { quantity: 0.5 } })).body;
  assert.equal(reis.name, 'Reis und Nudeln');
  assert.equal(reis.recommended ?? reis.target, 3);
  let o = (await call('GET', '/overview')).body;
  let item = o.categories.flatMap((c) => c.items).find((i) => i.key === 'reis');
  assert.equal(item.required, 3);
  assert.equal(item.have, 1.5);
  assert.equal(o.categories.flatMap((c) => c.items).find((i) => i.key === 'teigwaren'), undefined);
  // Wechsel auf die ausführliche Liste
  await call('PUT', '/settings', { list: 'zsv' });
  cat = (await call('GET', '/catalog')).body;
  assert.equal(cat.list.id, 'zsv');
  o = (await call('GET', '/overview')).body;
  item = o.categories.flatMap((c) => c.items).find((i) => i.key === 'reis');
  assert.equal(item.required, 1);
  assert.equal(item.have, 0.5);
  // Unbekannte Liste wird ignoriert
  await call('PUT', '/settings', { list: 'gibtsnicht' });
  assert.equal((await call('GET', '/settings')).body.list, 'zsv');
  close();
});

test('Alle Einträge beider Listen verweisen auf bekannte Katalogartikel', async () => {
  const { LISTS, CATALOG_BY_KEY } = await import('../src/catalog.js');
  for (const list of Object.values(LISTS))
    for (const e of list.entries) for (const key of [e.key, ...(e.covers ?? [])]) assert.ok(CATALOG_BY_KEY[key], `${list.id}: ${key}`);
});
