const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { db } = require('../db');
const { createSession, revokeSession, tokenFromRequest } = require('../lib/session');
const passwordResetAttempts = new Map();

function normalizePhone(phone) {
  if (!phone) return '';
  let clean = phone.replace(/[^0-9]/g, '');
  if (clean.startsWith('0')) clean = '254' + clean.substring(1);
  if (clean.startsWith('7')) clean = '254' + clean;
  return clean;
}

// POST /api/auth/register
router.post('/register', async (req, res) => {
  try {
    const { name, phone, email, plan = 'free' } = req.body;
    const password = String(req.body.password ?? req.body.pin ?? '');

    if (!name || (!phone && !email)) {
      return res.status(400).json({ error: 'Name and either phone or email are required' });
    }
    if (!/^\d{4,8}$/.test(password)) {
      return res.status(400).json({ error: 'PIN must be 4 to 8 digits.' });
    }

    const normPhone = normalizePhone(phone);
    const normEmail = email ? email.trim().toLowerCase() : null;
    const rootAdminEmail = String(process.env.ROOT_ADMIN_EMAIL || '').trim().toLowerCase();
    const isRootAdmin = Boolean(normEmail && rootAdminEmail && normEmail === rootAdminEmail);

    let existingUser = null;
    if (normPhone) {
      const pRes = await db.execute({
        sql: 'SELECT * FROM users WHERE phone = ?',
        args: [normPhone]
      });
      if (pRes.rows.length > 0) existingUser = pRes.rows[0];
    }

    if (!existingUser && normEmail) {
      const eRes = await db.execute({
        sql: 'SELECT * FROM users WHERE email = ?',
        args: [normEmail]
      });
      if (eRes.rows.length > 0) existingUser = eRes.rows[0];
    }

    if (existingUser) {
      return res.status(409).json({ error: 'Account already exists. Please sign in.' });
    }

    const accountId = 'acc_' + Date.now() + '_' + crypto.randomBytes(3).toString('hex');
    const householdName = name + "'s Household";
    const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let householdCode = '';
    for (let i = 0; i < 6; i++) householdCode += ALPHABET[crypto.randomInt(ALPHABET.length)];

    await db.execute({
      sql: 'INSERT INTO accounts (id, name, household_name, household_code) VALUES (?, ?, ?, ?)',
      args: [accountId, name, householdName, householdCode]
    });

    let passwordHash = null;
    if (password) {
      passwordHash = await bcrypt.hash(password, 12);
    }

    const userId = 'usr_' + Date.now() + '_' + crypto.randomBytes(3).toString('hex');

    await db.execute({
      sql: 'INSERT INTO users (id, account_id, name, email, phone, password_hash, provider, plan_id, is_admin) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
      args: [userId, accountId, name, normEmail, normPhone || null, passwordHash, 'local', plan, isRootAdmin ? 1 : 0]
    });

    // Every new parent gets their own adult profile in their own household
    // (no shared defaults). They can set a PIN later from the curator.
    const ownerProfileId = 'prof_' + Date.now() + '_' + crypto.randomBytes(3).toString('hex');
    const ownerPinRev = crypto.randomBytes(4).toString('hex');
    await db.execute({
      sql: `INSERT INTO profiles (id, account_id, name, avatar, type, role, status, age_band, pin_hash, pin_rev)
            VALUES (?, ?, ?, '🛡️', 'adult', 'primary_owner', 'active', 'all', ?, ?)`,
      args: [ownerProfileId, accountId, name, passwordHash, ownerPinRev]
    });

    const session = await createSession({
      account_id: accountId,
      role: 'parent',
      device_label: req.headers['user-agent']
    });

    res.status(201).json({
      success: true,
      message: 'Account created successfully',
      session_token: session.token,
      session_expires_at: session.expires_at,
      user: {
        id: userId,
        account_id: accountId,
        name,
        phone: normPhone,
        email: normEmail,
        plan,
        is_admin: isRootAdmin ? 1 : 0,
        household_code: householdCode
      }
    });
  } catch (err) {
    console.error('Error during registration:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const identifier = req.body.identifier || req.body.email || req.body.phone || req.body.username;
    // Accept `pin` (new UI) or `password` (legacy clients).
    // New accounts use passwords. Existing accounts can still sign in with
    // their former PIN while they transition to a password.
    const pin = req.body.password ?? req.body.pin;

    if (!identifier) {
      return res.status(400).json({ error: 'Email or phone is required' });
    }

    const idStr = String(identifier).trim();
    const isEmail = idStr.includes('@');
    const normPhone = normalizePhone(idStr);

    let result;
    if (isEmail) {
      result = await db.execute({
        sql: `SELECT * FROM users WHERE LOWER(email) = LOWER(?)
              ORDER BY CASE WHEN password_hash IS NOT NULL AND password_hash != '' THEN 0 ELSE 1 END,
                       is_admin DESC, created_at ASC LIMIT 1`,
        args: [idStr]
      });
    } else {
      result = await db.execute({
        sql: 'SELECT * FROM users WHERE phone = ? OR phone = ?',
        args: [idStr, normPhone]
      });
    }

    let user = result.rows[0];

    if (!user) {
      return res.status(401).json({ error: 'Account not found. Please register first.' });
    }

    if (!pin) {
      return res.status(401).json({ error: 'PIN is required.' });
    }
    if (!user.password_hash) {
      return res.status(401).json({ error: 'This account has no PIN set. Please reset or contact support.' });
    }
    const match = await bcrypt.compare(String(pin), user.password_hash);
    if (!match) {
      return res.status(401).json({ error: 'Incorrect PIN. Please try again.' });
    }

    const profsRes = await db.execute({
      sql: "SELECT id, account_id, name, avatar, type, age_band FROM profiles WHERE account_id = ? ORDER BY type DESC, created_at ASC",
      args: [user.account_id]
    });

    const session = await createSession({
      account_id: user.account_id,
      role: 'parent',
      device_label: req.headers['user-agent']
    });

    res.json({
      success: true,
      message: 'Logged in successfully',
      session_token: session.token,
      session_expires_at: session.expires_at,
      user: {
        id: user.id,
        account_id: user.account_id,
        name: user.name,
        email: user.email,
        phone: user.phone,
        plan: user.plan_id || 'free',
        is_admin: Number(user.is_admin) || 0
      },
      profiles: profsRes.rows
    });
  } catch (err) {
    console.error('Error during login:', err);
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/google
router.post('/google', async (req, res) => {
  try {
    const { uid, name, email, avatar, plan = 'free' } = req.body;

    if (!uid) {
      return res.status(400).json({ error: 'Google UID required' });
    }

    const normEmail = email ? email.trim().toLowerCase() : null;

    let userRes = await db.execute({
      sql: 'SELECT * FROM users WHERE id = ? OR (email IS NOT NULL AND email = ?)',
      args: [uid, normEmail]
    });

    let user = userRes.rows[0];

    if (!user) {
      const accountId = 'acc_' + Date.now();
      await db.execute({
        sql: 'INSERT OR IGNORE INTO accounts (id, name, household_name) VALUES (?, ?, ?)',
        args: [accountId, name || 'Parent', (name || 'Family') + "'s Household"]
      });

      await db.execute({
        sql: 'INSERT INTO users (id, account_id, name, email, phone, provider, plan_id) VALUES (?, ?, ?, ?, ?, ?, ?)',
        args: [uid, accountId, name || 'Parent', normEmail, null, 'google', plan]
      });

      user = {
        id: uid,
        account_id: accountId,
        name: name || 'Parent',
        email: normEmail,
        plan_id: plan
      };
    }

    const profsRes = await db.execute({
      sql: "SELECT id, account_id, name, avatar, type, age_band FROM profiles WHERE account_id = ? ORDER BY type DESC, created_at ASC",
      args: [user.account_id]
    });

    const session = await createSession({
      account_id: user.account_id,
      role: 'parent',
      device_label: req.headers['user-agent']
    });

    res.json({
      success: true,
      message: 'Google login successful',
      session_token: session.token,
      session_expires_at: session.expires_at,
      user: {
        id: user.id,
        account_id: user.account_id,
        name: user.name,
        email: user.email,
        phone: user.phone || '',
        plan: user.plan_id || 'free'
      },
      profiles: profsRes.rows
    });
  } catch (err) {
    console.error('Error with Google auth:', err);
    res.status(500).json({ error: err.message });
  }
});

// GET /api/auth/session - who is signed in on this device?
router.get('/session', async (req, res) => {
  try {
    if (!req.session) return res.status(401).json({ error: 'No active session' });

    const accRes = await db.execute({
      sql: 'SELECT id, name, household_name, household_code FROM accounts WHERE id = ?',
      args: [req.session.account_id]
    });
    const account = accRes.rows[0] || { id: req.session.account_id };
    const userRes = req.session.role === 'parent'
      ? await db.execute({
          sql: `SELECT id, name, email, is_admin FROM users WHERE account_id = ? ORDER BY is_admin DESC, created_at ASC LIMIT 1`,
          args: [req.session.account_id]
        })
      : { rows: [] };
    const user = userRes.rows[0] || null;

    let profile = null;
    if (req.session.profile_id) {
      const profRes = await db.execute({
        sql: 'SELECT id, account_id, name, avatar, type, role, age_band, status FROM profiles WHERE id = ?',
        args: [req.session.profile_id]
      });
      profile = profRes.rows[0] || null;
    }

    res.json({
      success: true,
      session: {
        role: req.session.role,
        expires_at: req.session.expires_at,
        created_at: req.session.created_at
      },
      account,
      profile,
      user: user ? { ...user, is_admin: Number(user.is_admin) || 0 } : null
    });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/logout - revoke this device's session
router.post('/logout', async (req, res) => {
  try {
    await revokeSession(tokenFromRequest(req));
    res.json({ success: true, message: 'Signed out of this device.' });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// POST /api/auth/end-elevation - drop a tab-scoped parent unlock without
// touching the long-lived kid session on the same device.
router.post('/end-elevation', async (req, res) => {
  try {
    const session = req.session;
    if (session?.role === 'parent' && session.device_label === 'parent-elevation') {
      await revokeSession(tokenFromRequest(req));
    }
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Password recovery uses a parent profile PIN and is rate-limited per email/IP.
router.post('/reset-password', async (req, res) => {
  try {
    const email = String(req.body.email || '').trim().toLowerCase();
    const profilePin = String(req.body.profile_pin || '');
    const password = String(req.body.new_password || '');
    if (!/^\d{4,8}$/.test(password)) {
      return res.status(400).json({ error: 'PIN must be 4 to 8 digits.' });
    }
    if (!email || !profilePin) {
      return res.status(400).json({ error: 'Email and parent profile PIN are required.' });
    }

    const key = `${req.ip || req.socket?.remoteAddress || 'unknown'}:${email}`;
    const now = Date.now();
    let attempt = passwordResetAttempts.get(key);
    if (!attempt || now - attempt.startedAt >= 15 * 60 * 1000) {
      attempt = { startedAt: now, failures: 0 };
      passwordResetAttempts.set(key, attempt);
    }
    if (attempt.failures >= 5) {
      return res.status(429).json({ error: 'Too many reset attempts. Try again in 15 minutes.' });
    }

    const userResult = await db.execute({
      sql: 'SELECT * FROM users WHERE LOWER(email) = LOWER(?)',
      args: [email]
    });
    const user = userResult.rows[0];
    let pinMatches = false;
    if (user) {
      const adults = await db.execute({
        sql: `SELECT pin_hash FROM profiles WHERE account_id = ? AND type = 'adult'`,
        args: [user.account_id]
      });
      for (const adult of adults.rows) {
        if (adult.pin_hash && await bcrypt.compare(profilePin, adult.pin_hash)) {
          pinMatches = true;
          break;
        }
      }
    }
    if (!user || !pinMatches) {
      attempt.failures += 1;
      return res.status(401).json({ error: 'Email or parent profile PIN is incorrect.' });
    }

    const hash = await bcrypt.hash(password, 12);
    await db.execute({ sql: 'UPDATE users SET password_hash = ? WHERE id = ?', args: [hash, user.id] });
    passwordResetAttempts.delete(key);
    res.json({ success: true, message: 'Password updated. Sign in with your new password.', email: user.email });
  } catch (err) {
    console.error('Error resetting password:', err);
    res.status(500).json({ error: 'Could not reset the password. Please try again.' });
  }
});

// Complete a root-issued, one-use, expiring password-reset link.
router.post('/complete-password-reset', async (req, res) => {
  try {
    const token = String(req.body.token || '');
    const password = String(req.body.new_password || '');
    if (!/^\d{4,8}$/.test(password)) {
      return res.status(400).json({ error: 'PIN must be 4 to 8 digits.' });
    }
    if (!token || token.length > 128) {
      return res.status(400).json({ error: 'This reset link is invalid or expired.' });
    }

    const tokenHash = crypto.createHash('sha256').update(token).digest('hex');
    const tokenResult = await db.execute({
      sql: `SELECT id, user_id, account_id FROM password_reset_tokens
            WHERE token_hash = ? AND used_at IS NULL AND datetime(expires_at) > CURRENT_TIMESTAMP`,
      args: [tokenHash]
    });
    const reset = tokenResult.rows[0];
    if (!reset) return res.status(400).json({ error: 'This reset link is invalid or expired.' });

    const consumed = await db.execute({
      sql: `UPDATE password_reset_tokens SET used_at = CURRENT_TIMESTAMP WHERE id = ? AND used_at IS NULL`,
      args: [reset.id]
    });
    if (Number(consumed.rowsAffected) !== 1) {
      return res.status(400).json({ error: 'This reset link has already been used.' });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    await db.execute({
      sql: `UPDATE users SET password_hash = ? WHERE id = ? AND account_id = ?`,
      args: [passwordHash, reset.user_id, reset.account_id]
    });
    // Sessions are account-scoped, so revoke all parent devices for this household.
    await db.execute({
      sql: `UPDATE sessions SET revoked_at = CURRENT_TIMESTAMP WHERE account_id = ? AND role = 'parent' AND revoked_at IS NULL`,
      args: [reset.account_id]
    });
    await db.execute({
      sql: `INSERT INTO admin_audit_logs (id, admin_user_id, target_account_id, action, details)
            VALUES (?, 'client_reset', ?, 'complete_password_reset', ?)`,
      args: [`log_${crypto.randomUUID()}`, reset.account_id, JSON.stringify({ user_id: reset.user_id })]
    });
    res.json({ success: true, message: 'Password updated. You can now sign in.' });
  } catch (err) {
    console.error('Error completing password reset:', err);
    res.status(500).json({ error: 'Could not reset the password. Please try again.' });
  }
});

// POST /api/auth/set-pin - set or reset the account sign-in PIN.
// Two ways to prove ownership:
//   1. A valid device session (already signed in) + new_pin.
//   2. Recovery: email + an adult profile PIN of that household + new_pin.
// This is how an account like david@tunza.app gets its first sign-in PIN.
router.post('/set-pin', async (req, res) => {
  try {
    const { new_pin, email, profile_pin } = req.body;
    if (!/^\d{4,8}$/.test(String(new_pin ?? ''))) {
      return res.status(400).json({ error: 'PIN must be 4 to 8 digits.' });
    }

    let user = null;

    if (req.session?.account_id) {
      const r = await db.execute({
        sql: `SELECT * FROM users WHERE account_id = ?
              ORDER BY CASE WHEN is_admin = 1 THEN 0 ELSE 1 END, created_at ASC LIMIT 1`,
        args: [req.session.account_id]
      });
      user = r.rows[0] || null;
    } else if (email && profile_pin) {
      const u = await db.execute({
        sql: `SELECT * FROM users WHERE LOWER(email) = LOWER(?)`,
        args: [String(email).trim()]
      });
      user = u.rows[0] || null;
      if (!user) return res.status(404).json({ error: 'No account found with that email.' });

      const adults = await db.execute({
        sql: `SELECT id, pin_hash FROM profiles WHERE account_id = ? AND type = 'adult'`,
        args: [user.account_id]
      });
      let ok = false;
      for (const adult of adults.rows) {
        if (adult.pin_hash && await bcrypt.compare(String(profile_pin), adult.pin_hash)) { ok = true; break; }
      }
      if (!ok) return res.status(401).json({ error: 'That parent profile PIN is not correct.' });
    } else {
      return res.status(401).json({ error: 'Sign in first, or provide your email and a parent profile PIN.' });
    }

    if (!user) return res.status(404).json({ error: 'No sign-in account exists for this household yet.' });

    const hash = await bcrypt.hash(String(new_pin), 10);
    await db.execute({ sql: `UPDATE users SET password_hash = ? WHERE id = ?`, args: [hash, user.id] });

    res.json({
      success: true,
      message: 'PIN saved. Sign in with your email and the new PIN.',
      email: user.email
    });
  } catch (err) {
    console.error('Error setting PIN:', err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
