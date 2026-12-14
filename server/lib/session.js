/**
 * Device sessions for Tunza.
 *
 * The client receives an opaque token (`tunza_sess_…`) and keeps it in
 * localStorage, so an installed PWA stays signed in across launches. Only the
 * SHA-256 hash of the token is stored in the database, so a leaked database
 * dump cannot be replayed as a session.
 *
 * A session always carries the account (household). Parent sessions carry the
 * adult profile; kid sessions carry the child profile. Routes read the
 * account from the session and never from a hard-coded default.
 */
const crypto = require('crypto');
const { db } = require('../db');

const TOKEN_PREFIX = 'tunza_sess_';
const PARENT_DAYS = 30;
const KID_DAYS = 180;

function hashToken(token) {
  return crypto.createHash('sha256').update(String(token)).digest('hex');
}

function newToken() {
  return TOKEN_PREFIX + crypto.randomBytes(32).toString('hex');
}

/**
 * Create a session row and return the raw token (shown to the client once).
 */
async function createSession({ account_id, profile_id = null, role = 'parent', device_label = '', days }) {
  if (!account_id) throw new Error('account_id is required to create a session');
  const token = newToken();
  const id = 'ses_' + Date.now() + '_' + crypto.randomBytes(4).toString('hex');
  const lifetime = Number(days) > 0 ? Number(days) : (role === 'kid' ? KID_DAYS : PARENT_DAYS);
  const expiresAt = new Date(Date.now() + lifetime * 24 * 60 * 60 * 1000).toISOString();

  await db.execute({
    sql: `INSERT INTO sessions (id, account_id, profile_id, role, token_hash, device_label, expires_at)
          VALUES (?, ?, ?, ?, ?, ?, ?)`,
    args: [id, account_id, profile_id, role, hashToken(token), String(device_label || '').slice(0, 120), expiresAt]
  });

  return { token, id, account_id, profile_id, role, expires_at: expiresAt };
}

/**
 * Resolve a raw token to its session, or null when missing/expired/revoked.
 */
async function resolveSession(token) {
  if (!token || !String(token).startsWith(TOKEN_PREFIX)) return null;
  const res = await db.execute({
    sql: `SELECT * FROM sessions WHERE token_hash = ? AND revoked_at IS NULL`,
    args: [hashToken(token)]
  });
  const session = res.rows[0];
  if (!session) return null;
  if (session.expires_at && new Date(session.expires_at) < new Date()) return null;

  // Touch asynchronously; never block the request on it.
  db.execute({
    sql: `UPDATE sessions SET last_used_at = CURRENT_TIMESTAMP WHERE id = ?`,
    args: [session.id]
  }).catch(() => {});

  return session;
}

async function revokeSession(token) {
  if (!token) return;
  await db.execute({
    sql: `UPDATE sessions SET revoked_at = CURRENT_TIMESTAMP WHERE token_hash = ? AND revoked_at IS NULL`,
    args: [hashToken(token)]
  });
}

/** Revoke every session for a profile (e.g. when a kid password changes). */
async function revokeProfileSessions(profileId) {
  if (!profileId) return;
  await db.execute({
    sql: `UPDATE sessions SET revoked_at = CURRENT_TIMESTAMP WHERE profile_id = ? AND revoked_at IS NULL`,
    args: [profileId]
  });
}

/** Pull the raw session token out of a request. */
function tokenFromRequest(req) {
  const header = req.headers?.authorization || '';
  if (header.startsWith('Bearer ')) {
    const value = header.slice(7).trim();
    if (value.startsWith(TOKEN_PREFIX)) return value;
  }
  const alt = req.headers?.['x-session-token'];
  return alt && String(alt).startsWith(TOKEN_PREFIX) ? String(alt) : '';
}

module.exports = {
  TOKEN_PREFIX,
  createSession,
  resolveSession,
  revokeSession,
  revokeProfileSessions,
  tokenFromRequest,
  hashToken
};
