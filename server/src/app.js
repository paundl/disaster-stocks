import express from 'express';
import path from 'node:path';
import fs from 'node:fs';
import { CATEGORIES, SOURCES, CHILD_FACTOR, LISTS, activeCatalog, activeList, listOptions } from './catalog.js';
import { getSettings, saveSettings } from './db.js';
import * as stock from './stock.js';
import * as tasks from './tasks.js';
import * as auth from './auth.js';
import { recipesWithAvailability } from './recipes.js';
import { runNotifications, sendTestMail, smtpConfig, lastRuns } from './notify.js';

const VERSION = process.env.APP_VERSION || '1.0.0';

export function createApp(db, { publicDir } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '10mb' }));

  // CORS – die Android-App (Capacitor) läuft auf einem anderen Origin
  app.use('/api', (req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', req.headers.origin || '*');
    res.setHeader('Vary', 'Origin');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  });

  const h = (fn) => async (req, res) => {
    try {
      const out = await fn(req, res);
      if (out === undefined) res.status(204).end();
      else res.json(out);
    } catch (err) {
      const status = err.status || 500;
      if (status >= 500) console.error(err);
      res.status(status).json({ error: err.message });
    }
  };

  app.get('/api/health', (req, res) => res.json({ ok: true, version: VERSION }));
  app.post('/api/auth/login', h((req) => auth.login(db, req.body)));

  // Alles andere nur mit gültigem Token (wie bei Stakeholy)
  app.use('/api', (req, res, next) => {
    const user = auth.userForToken(db, auth.bearer(req));
    if (!user) return res.status(401).json({ error: 'Nicht angemeldet' });
    req.user = user;
    next();
  });

  app.post('/api/auth/logout', h((req) => void auth.logout(db, auth.bearer(req))));
  app.get('/api/me', h((req) => req.user));
  app.post('/api/me/password', h((req) => void auth.changePassword(db, req.user.id, req.body?.oldPassword, req.body?.newPassword)));
  app.get('/api/users', h(() => auth.listUsers(db)));

  const id = (req) => Number(req.params.id);

  app.get('/api/catalog', h(() => {
    const settings = getSettings(db);
    const list = activeList(settings);
    const sourceIds = list.id === 'kompakt' ? ['kompakt', 'oegv'] : SOURCES.map((s) => s.id).filter((id) => id !== 'kompakt');
    return {
      catalog: activeCatalog(settings),
      categories: CATEGORIES,
      sources: SOURCES.filter((s) => sourceIds.includes(s.id)),
      childFactor: CHILD_FACTOR,
      list,
      lists: listOptions(),
    };
  }));
  app.get('/api/settings', h(() => getSettings(db)));
  app.put('/api/settings', h((req) => saveSettings(db, sanitizeSettings(req.body))));

  app.get('/api/overview', h(() => stock.overview(db)));
  app.get('/api/warnings', h(() => tasks.openTasks(db)));
  app.get('/api/tasks', h(() => ({ open: tasks.openTasks(db), done: tasks.doneTasks(db) })));
  app.post('/api/tasks/:id/done', h((req) => tasks.completeTask(db, id(req), { ...(req.body ?? {}), userId: req.user.id })));
  app.post('/api/tasks/:id/reopen', h((req) => tasks.reopenTask(db, id(req))));
  app.get('/api/recipes', h(() => recipesWithAvailability(stock.listArticles(db), getSettings(db))));
  app.get('/api/shopping-list', h(() => stock.shoppingList(db)));
  app.get('/api/history', h(() => stock.history(db)));

  app.get('/api/articles', h(() => stock.listArticles(db)));
  app.post('/api/articles', h((req) => stock.createArticle(db, req.body)));
  app.get('/api/articles/:id', h((req) => stock.getArticle(db, id(req)) ?? Promise.reject(stock.httpError(404, 'Artikel nicht gefunden'))));
  app.put('/api/articles/:id', h((req) => stock.updateArticle(db, id(req), req.body)));
  app.delete('/api/articles/:id', h((req) => void stock.deleteArticle(db, id(req))));
  app.post('/api/articles/:id/batches', h((req) => stock.addBatch(db, id(req), req.body)));
  app.post('/api/articles/:id/consume', h((req) => stock.consume(db, id(req), req.body)));
  app.post('/api/articles/:id/rotate', h((req) => stock.rotate(db, id(req), req.body)));
  app.put('/api/batches/:id', h((req) => stock.updateBatch(db, id(req), req.body)));
  app.delete('/api/batches/:id', h((req) => stock.deleteBatch(db, id(req))));

  app.get('/api/notify/status', h(() => {
    const cfg = smtpConfig();
    return { smtpConfigured: Boolean(cfg), smtpHost: cfg?.host ?? null, from: cfg?.from ?? null, runs: lastRuns(db) };
  }));
  app.post('/api/notify/test', h(() => sendTestMail(db)));
  app.post('/api/notify/run', h(() => runNotifications(db, { force: true })));

  app.get('/api/export', h((req, res) => {
    res.setHeader('Content-Disposition', `attachment; filename="disaster-stocks-${stock.today()}.json"`);
    return stock.exportData(db);
  }));
  app.post('/api/import', h((req) => {
    stock.importData(db, req.body);
    return { ok: true };
  }));

  app.use('/api', (req, res) => res.status(404).json({ error: 'Nicht gefunden' }));

  if (publicDir && fs.existsSync(publicDir)) {
    app.use(express.static(publicDir, { index: false, maxAge: '1h' }));
    app.get('*', (req, res) => res.sendFile(path.join(publicDir, 'index.html')));
  }
  return app;
}

function sanitizeSettings(body = {}) {
  const out = {};
  const intIn = (v, min, max) => Math.min(max, Math.max(min, Math.round(Number(v) || 0)));
  if ('householdName' in body) out.householdName = String(body.householdName).slice(0, 80);
  if ('adults' in body) out.adults = intIn(body.adults, 0, 50);
  if ('children' in body) out.children = intIn(body.children, 0, 50);
  if ('days' in body) out.days = intIn(body.days, 1, 365);
  if ('warnDays' in body) out.warnDays = intIn(body.warnDays, 1, 365);
  if ('notifyEmail' in body) out.notifyEmail = String(body.notifyEmail).trim().slice(0, 200);
  if ('notifyEnabled' in body) out.notifyEnabled = Boolean(body.notifyEnabled);
  if ('notifyHour' in body) out.notifyHour = intIn(body.notifyHour, 0, 23);
  if ('renotifyDays' in body) out.renotifyDays = intIn(body.renotifyDays, 1, 90);
  if ('list' in body && Object.hasOwn(LISTS, body.list)) out.list = body.list;
  if ('locations' in body && Array.isArray(body.locations))
    out.locations = body.locations.map((l) => String(l).trim()).filter(Boolean).slice(0, 30);
  return out;
}
