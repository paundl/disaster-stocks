import nodemailer from 'nodemailer';
import { getSettings } from './db.js';
import { today, overview } from './stock.js';
import { openTasks } from './tasks.js';

export function smtpConfig() {
  const host = process.env.SMTP_HOST;
  if (!host) return null;
  return {
    host,
    port: Number(process.env.SMTP_PORT || 587),
    secure: ['1', 'true', 'yes'].includes(String(process.env.SMTP_SECURE || '').toLowerCase()),
    auth: process.env.SMTP_USER ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS || '' } : undefined,
    from: process.env.SMTP_FROM || process.env.SMTP_USER || 'disaster-stocks@localhost',
  };
}

let transporterOverride = null;
/** Für Tests: eigenen Transport setzen */
export function setTransport(t) {
  transporterOverride = t;
}

function transporter() {
  if (transporterOverride) return transporterOverride;
  const cfg = smtpConfig();
  if (!cfg) throw new Error('SMTP ist nicht konfiguriert (Umgebungsvariable SMTP_HOST fehlt).');
  return nodemailer.createTransport(cfg);
}

const COLORS = { danger: '#c0392b', warning: '#d68910', info: '#2471a3' };

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}

export function renderDigest(list, o, publicUrl) {
  const subject =
    list.length === 1 ? `Vorrat: ${list[0].title}` : `Vorrat: ${list.length} offene Aufgaben für deinen Krisenvorrat`;
  const text = [
    `Offene Aufgaben für deinen Krisenvorrat (${o.settings.householdName}):`,
    '',
    ...list.map((w) => `☐ ${w.title}\n  ${w.text}`),
    '',
    'Bitte in der App unter „Aufgaben“ abhaken – sonst erinnern wir dich jede Woche erneut.',
    '',
    `Autark für ca. ${o.autarkDays} Tage (Wasser ${o.waterDays} Tage, Nahrung ${o.foodDays} Tage). Ziel: ${o.targetDays} Tage.`,
    publicUrl ? `\nApp öffnen: ${publicUrl}` : '',
  ].join('\n');
  const html = `<!doctype html><html><body style="font-family:system-ui,Segoe UI,Roboto,sans-serif;background:#f4f1ea;padding:24px;color:#1f2a24">
  <div style="max-width:560px;margin:auto;background:#fff;border-radius:14px;padding:24px">
    <h2 style="margin:0 0 4px">🛡️ Disaster Stocks</h2>
    <p style="margin:0 0 16px;color:#5b665f">Offene Aufgaben für deinen Krisenvorrat – ${escapeHtml(o.settings.householdName)}</p>
    ${list
      .map(
        (w) => `<div style="border-left:4px solid ${COLORS[w.severity]};padding:8px 12px;margin:10px 0;background:#faf8f4;border-radius:6px">
        <strong>☐ ${escapeHtml(w.title)}</strong><br><span style="color:#444">${escapeHtml(w.text)}</span></div>`,
      )
      .join('')}
    <p style="margin-top:16px;font-size:14px;color:#5b665f">Bitte in der App unter <strong>Aufgaben</strong> abhaken – sonst erinnern wir dich jede Woche erneut.</p>
    <p style="margin-top:20px">Autark für ca. <strong>${o.autarkDays} Tage</strong>
      (Wasser ${o.waterDays} Tage, Nahrung ${o.foodDays} Tage). Ziel: ${o.targetDays} Tage.</p>
    ${publicUrl ? `<p><a href="${escapeHtml(publicUrl)}" style="background:#2f5d45;color:#fff;padding:10px 16px;border-radius:8px;text-decoration:none">App öffnen</a></p>` : ''}
    <p style="color:#8a948d;font-size:12px;margin-top:24px">Empfehlungen nach dem Österreichischen Zivilschutzverband. Diese E-Mail wurde automatisch von deinem Disaster-Stocks-Server gesendet.</p>
  </div></body></html>`;
  return { subject, text, html };
}

async function send(to, mail) {
  const cfg = smtpConfig();
  await transporter().sendMail({ from: cfg?.from ?? 'disaster-stocks@localhost', to, ...mail });
}

export async function sendTestMail(db) {
  const settings = getSettings(db);
  if (!settings.notifyEmail) throw new Error('Keine E-Mail-Adresse in den Einstellungen hinterlegt.');
  const o = overview(db);
  const list = o.warnings.length
    ? o.warnings
    : [{ title: 'Test erfolgreich', text: 'Der E-Mail-Versand funktioniert. Aktuell gibt es keine Warnungen.', severity: 'info' }];
  await send(settings.notifyEmail, renderDigest(list, o, process.env.PUBLIC_URL));
  return { to: settings.notifyEmail, warnings: o.warnings.length };
}

/**
 * Sendet eine Sammel-Mail, wenn es Warnungen gibt, die noch nie oder vor mehr als
 * `renotifyDays` Tagen gemeldet wurden. Die Mail enthält dann alle aktuellen Warnungen.
 */
export async function runNotifications(db, { force = false } = {}) {
  const settings = getSettings(db);
  const runDate = today();
  if (!force) {
    if (!settings.notifyEnabled || !settings.notifyEmail) return { sent: false, reason: 'disabled' };
    const already = db.prepare('SELECT id FROM notify_runs WHERE run_date = ? AND error IS NULL').get(runDate);
    if (already) return { sent: false, reason: 'already-ran-today' };
  }
  const list = openTasks(db, settings);
  const renotify = Number(settings.renotifyDays) || 7;
  const lastSent = new Map(db.prepare('SELECT * FROM notifications').all().map((r) => [r.warning_key, r.last_sent_at]));
  const due = list.filter((w) => {
    const last = lastSent.get(w.key);
    if (!last) return true;
    return (Date.parse(`${runDate}T12:00:00`) - Date.parse(`${last}T12:00:00`)) / 86400000 >= renotify;
  });

  if (!due.length) {
    db.prepare('INSERT INTO notify_runs (run_date, sent, warnings) VALUES (?, 0, ?)').run(runDate, list.length);
    return { sent: false, reason: 'nothing-new', warnings: list.length };
  }
  try {
    await send(settings.notifyEmail, renderDigest(list, overview(db), process.env.PUBLIC_URL));
  } catch (err) {
    db.prepare('INSERT INTO notify_runs (run_date, sent, warnings, error) VALUES (?, 0, ?, ?)').run(runDate, list.length, String(err.message));
    throw err;
  }
  const up = db.prepare(
    'INSERT INTO notifications (warning_key, last_sent_at) VALUES (?, ?) ON CONFLICT(warning_key) DO UPDATE SET last_sent_at = excluded.last_sent_at',
  );
  for (const w of list) up.run(w.key, runDate);
  db.prepare('INSERT INTO notify_runs (run_date, sent, warnings) VALUES (?, 1, ?)').run(runDate, list.length);
  return { sent: true, warnings: list.length, to: settings.notifyEmail };
}

export function lastRuns(db) {
  return db.prepare('SELECT run_date AS runDate, sent, warnings, error, created_at AS createdAt FROM notify_runs ORDER BY id DESC LIMIT 10').all();
}

/** Prüft jede Viertelstunde, ob die eingestellte Stunde erreicht ist. */
export function startScheduler(db, log = console) {
  const tick = async () => {
    try {
      const settings = getSettings(db);
      if (new Date().getHours() < Number(settings.notifyHour ?? 8)) return;
      const res = await runNotifications(db);
      if (res.sent) log.info?.(`[notify] Mail mit ${res.warnings} Hinweisen an ${res.to} gesendet`);
    } catch (err) {
      log.error?.('[notify] Fehler beim Senden:', err.message);
    }
  };
  setTimeout(tick, 10_000);
  return setInterval(tick, 15 * 60 * 1000);
}
