// Anmeldung wie bei Stakeholy: Benutzer mit Passwort (scrypt), Login liefert ein Token pro Gerät
// (gespeichert nur als SHA-256-Hash), Zugriff per "Authorization: Bearer <token>".
import crypto from 'node:crypto';
import { httpError } from './stock.js';

const N = 2 ** 14, R = 8, P = 1;

export function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const dk = crypto.scryptSync(String(password), salt, 64, { N, r: R, p: P });
  return `scrypt$${N}$${R}$${P}$${salt.toString('hex')}$${dk.toString('hex')}`;
}

export function verifyPassword(password, stored) {
  try {
    const [, n, r, p, saltHex, dkHex] = String(stored).split('$');
    const expected = Buffer.from(dkHex, 'hex');
    const dk = crypto.scryptSync(String(password), Buffer.from(saltHex, 'hex'), expected.length, { N: +n, r: +r, p: +p });
    return crypto.timingSafeEqual(dk, expected);
  } catch {
    return false;
  }
}

export const newToken = () => 'sk_' + crypto.randomBytes(32).toString('base64url');
export const hashToken = (t) => crypto.createHash('sha256').update(String(t)).digest('hex');

const userOut = (u) => ({ id: u.id, username: u.username, displayName: u.display_name });

export function setUser(db, name, password, { onlyIfMissing = false, mustExist = false } = {}) {
  const username = String(name).trim().toLowerCase();
  if (!username || !password) throw httpError(400, 'Name und Passwort angeben');
  const existing = db.prepare('SELECT * FROM users WHERE username = ?').get(username);
  if (existing) {
    if (onlyIfMissing) return { created: false, user: userOut(existing) };
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(password), existing.id);
    return { created: false, user: userOut(existing) };
  }
  if (mustExist) throw httpError(404, 'Unbekannter Benutzer');
  const res = db.prepare('INSERT INTO users (username, display_name, password_hash) VALUES (?, ?, ?)').run(username, String(name).trim(), hashPassword(password));
  return { created: true, user: userOut(db.prepare('SELECT * FROM users WHERE id = ?').get(Number(res.lastInsertRowid))) };
}

/** DS_BOOTSTRAP_USERS="paul:pw;christina:pw" – legt fehlende Benutzer an, bestehende bleiben unverändert. */
export function bootstrapUsers(db, spec, log = console) {
  for (const entry of String(spec ?? '').split(';').map((e) => e.trim()).filter(Boolean)) {
    const i = entry.indexOf(':');
    if (i < 1 || i === entry.length - 1) {
      log.warn?.('Ungültiger Eintrag in DS_BOOTSTRAP_USERS wird ignoriert');
      continue;
    }
    const r = setUser(db, entry.slice(0, i), entry.slice(i + 1), { onlyIfMissing: true });
    if (r.created) log.info?.(`Benutzer ${r.user.username} angelegt`);
  }
}

export function listUsers(db) {
  return db.prepare('SELECT * FROM users ORDER BY id').all().map(userOut);
}

export function login(db, { username, password, device = '' } = {}) {
  const u = db.prepare('SELECT * FROM users WHERE username = ?').get(String(username ?? '').trim().toLowerCase());
  if (!u || !verifyPassword(password ?? '', u.password_hash)) throw httpError(401, 'Benutzername oder Passwort falsch');
  const token = newToken();
  db.prepare('INSERT INTO api_tokens (user_id, token_hash, label) VALUES (?, ?, ?)').run(u.id, hashToken(token), String(device).slice(0, 128));
  return { token, user: userOut(u) };
}

export function userForToken(db, token) {
  if (!token) return null;
  const row = db
    .prepare('SELECT u.*, t.id AS token_id FROM api_tokens t JOIN users u ON u.id = t.user_id WHERE t.token_hash = ?')
    .get(hashToken(token));
  if (!row) return null;
  db.prepare("UPDATE api_tokens SET last_used_at = datetime('now') WHERE id = ?").run(row.token_id);
  return userOut(row);
}

export function logout(db, token) {
  db.prepare('DELETE FROM api_tokens WHERE token_hash = ?').run(hashToken(token));
}

export function changePassword(db, userId, oldPassword, newPassword) {
  const u = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  if (!verifyPassword(oldPassword ?? '', u.password_hash)) throw httpError(400, 'Altes Passwort falsch');
  if (!newPassword || String(newPassword).length < 6) throw httpError(400, 'Neues Passwort: mindestens 6 Zeichen');
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hashPassword(newPassword), userId);
}

export const bearer = (req) => {
  const h = req.headers.authorization || '';
  return h.startsWith('Bearer ') ? h.slice(7).trim() : '';
};
